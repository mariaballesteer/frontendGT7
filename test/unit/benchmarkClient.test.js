import { afterEach, describe, expect, it, vi } from 'vitest';

import { createBenchmarkClient, validateBenchmarkResponse } from '../../src/api/benchmarkClient.js';
import { LANGUAGE_IDS } from '../../src/config.js';

const REQUEST = { algorithm: 'mergesort', size: 1000 };
const TIMES = {
  cpp: 1,
  java: 5,
  typescript: 7,
  php: 9,
  javascript: 11,
  python: 15,
};
const BASE_URLS = Object.fromEntries(
  LANGUAGE_IDS.map((language, index) => [language, `http://localhost:${8000 + index}`]),
);

function createResponse(language, overrides = {}) {
  return {
    language,
    algorithm: REQUEST.algorithm,
    size: REQUEST.size,
    timeMs: TIMES[language],
    runs: 5,
    ...overrides,
  };
}

function jsonResponse(body, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  };
}

function createHttpConfig(overrides = {}) {
  return {
    useMocks: false,
    timeoutMs: 5000,
    services: { ...BASE_URLS, ...overrides },
  };
}

function createFetchMock(behaviors = {}) {
  return vi.fn(async (url) => {
    const language = LANGUAGE_IDS.find((id) => url.startsWith(BASE_URLS[id]));

    if (!language) {
      throw new Error(`URL inesperada: ${url}`);
    }

    const behavior = behaviors[language];

    if (typeof behavior === 'function') {
      return behavior(url, language);
    }

    return jsonResponse(createResponse(language));
  });
}

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('validateBenchmarkResponse', () => {
  const expected = { language: 'java', algorithm: 'mergesort', size: 1000 };

  it('acepta una respuesta que cumple el contrato', () => {
    const response = createResponse('java');

    expect(validateBenchmarkResponse(response, expected)).toBe(response);
  });

  it.each([
    ['no objeto', null, 'se esperaba un objeto JSON'],
    ['array', [], 'se esperaba un objeto JSON'],
    ['clave extra', { ...createResponse('java'), extra: true }, 'las claves no coinciden'],
    ['clave ausente', { language: 'java' }, 'las claves no coinciden'],
    ['lenguaje incorrecto', createResponse('python'), 'language debe ser java'],
    ['algoritmo incorrecto', createResponse('java', { algorithm: 'quicksort' }), 'algorithm'],
    ['tamaño incorrecto', createResponse('java', { size: 999 }), 'size debe ser 1000'],
    ['tamaño decimal', createResponse('java', { size: 1000.5 }), 'size debe ser 1000'],
    ['timeMs cero', createResponse('java', { timeMs: 0 }), 'timeMs debe ser un número positivo'],
    [
      'timeMs NaN',
      createResponse('java', { timeMs: Number.NaN }),
      'timeMs debe ser un número positivo',
    ],
    ['runs distinto de 5', createResponse('java', { runs: 4 }), 'runs debe ser 5'],
  ])('rechaza una respuesta inválida por %s', (_label, response, message) => {
    expect(() => validateBenchmarkResponse(response, expected)).toThrow(
      `Respuesta inválida: ${message}`,
    );
  });
});

describe('createBenchmarkClient', () => {
  it('usa los mocks por defecto aunque haya URLs configuradas', async () => {
    const fetchImpl = vi.fn(() => {
      throw new Error('fetch no debería llamarse en modo mock');
    });
    const client = createBenchmarkClient({
      config: { useMocks: true, timeoutMs: 5000, services: BASE_URLS },
      fetchImpl,
    });

    const outcome = await client.runBenchmark(REQUEST);

    expect(fetchImpl).not.toHaveBeenCalled();
    expect(outcome.failures).toEqual([]);
    expect(outcome.results).toHaveLength(6);
    expect(new Set(outcome.results.map((result) => result.language))).toEqual(
      new Set(LANGUAGE_IDS),
    );
  });

  it('manda POST /api/v1/benchmark a cada servicio y ordena los resultados por tiempo', async () => {
    const fetchImpl = createFetchMock();
    const client = createBenchmarkClient({ config: createHttpConfig(), fetchImpl });

    const outcome = await client.runBenchmark(REQUEST);

    expect(fetchImpl).toHaveBeenCalledTimes(6);
    expect(outcome.failures).toEqual([]);
    expect(outcome.results.map((result) => result.language)).toEqual([
      'cpp',
      'java',
      'typescript',
      'php',
      'javascript',
      'python',
    ]);

    fetchImpl.mock.calls.forEach(([url], index) => {
      const language = LANGUAGE_IDS[index];
      expect(url).toBe(`${BASE_URLS[language]}/api/v1/benchmark`);
    });

    const [, options] = fetchImpl.mock.calls[0];
    expect(options.method).toBe('POST');
    expect(options.headers).toEqual({ 'Content-Type': 'application/json' });
    expect(JSON.parse(options.body)).toEqual(REQUEST);
    expect(options.signal).toBeDefined();
    expect(options.signal.aborted).toBe(false);
  });

  it('devuelve fallos parciales cuando un servicio responde HTTP 500', async () => {
    const fetchImpl = createFetchMock({
      php: () => jsonResponse({}, 500),
    });
    const client = createBenchmarkClient({ config: createHttpConfig(), fetchImpl });

    const outcome = await client.runBenchmark(REQUEST);

    expect(outcome.results).toHaveLength(5);
    expect(outcome.results.some((result) => result.language === 'php')).toBe(false);
    expect(outcome.failures).toEqual([{ language: 'php', message: 'HTTP 500' }]);
  });

  it('registra fallos de red, JSON inválido y respuestas fuera de contrato sin romper el resto', async () => {
    const fetchImpl = createFetchMock({
      cpp: () => {
        throw new Error('fallo de red');
      },
      java: () => ({
        ok: true,
        status: 200,
        json: async () => {
          throw new Error('JSON roto');
        },
      }),
      python: () => jsonResponse(createResponse('python', { runs: 4 })),
    });
    const client = createBenchmarkClient({ config: createHttpConfig(), fetchImpl });

    const outcome = await client.runBenchmark(REQUEST);

    expect(outcome.results).toHaveLength(3);
    expect(outcome.failures).toEqual([
      { language: 'cpp', message: 'fallo de red' },
      { language: 'java', message: 'Respuesta JSON inválida' },
      { language: 'python', message: 'Respuesta inválida: runs debe ser 5' },
    ]);
  });

  it('devuelve cero resultados y seis fallos si fallan todos los servicios', async () => {
    const fetchImpl = createFetchMock(
      Object.fromEntries(LANGUAGE_IDS.map((language) => [language, () => jsonResponse({}, 503)])),
    );
    const client = createBenchmarkClient({ config: createHttpConfig(), fetchImpl });

    const outcome = await client.runBenchmark(REQUEST);

    expect(outcome.results).toEqual([]);
    expect(outcome.failures).toHaveLength(6);
    expect(outcome.failures.every((failure) => failure.message === 'HTTP 503')).toBe(true);
  });

  it('marca un timeout cuando el servicio no responde a tiempo', async () => {
    vi.useFakeTimers();
    const fetchImpl = vi.fn(
      (_url, { signal }) =>
        new Promise((_resolve, reject) => {
          signal.addEventListener('abort', () => reject(new Error('abortado')));
        }),
    );
    const client = createBenchmarkClient({
      config: createHttpConfig(),
      fetchImpl,
      languages: ['java'],
    });

    const pending = client.runBenchmark(REQUEST);
    await vi.advanceTimersByTimeAsync(5000);
    const outcome = await pending;

    expect(outcome.results).toEqual([]);
    expect(outcome.failures).toEqual([
      { language: 'java', message: 'Tiempo de espera agotado (5000 ms)' },
    ]);
  });

  it('usa el mock para los lenguajes sin URL cuando useMocks es false', async () => {
    const services = Object.fromEntries(LANGUAGE_IDS.map((language) => [language, '']));
    services.java = BASE_URLS.java;
    const fetchImpl = createFetchMock();
    const client = createBenchmarkClient({
      config: { useMocks: false, timeoutMs: 5000, services },
      fetchImpl,
    });

    const outcome = await client.runBenchmark(REQUEST);

    expect(fetchImpl).toHaveBeenCalledTimes(1);
    expect(outcome.failures).toEqual([]);
    expect(outcome.results).toHaveLength(6);
  });

  it('trata la falta de fetch como fallo de los servicios HTTP', async () => {
    const client = createBenchmarkClient({
      config: createHttpConfig(),
      fetchImpl: null,
      languages: ['java'],
    });

    const outcome = await client.runBenchmark(REQUEST);

    expect(outcome.results).toEqual([]);
    expect(outcome.failures).toEqual([{ language: 'java', message: 'fetch no está disponible' }]);
  });
});
