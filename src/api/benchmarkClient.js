import { LANGUAGE_IDS, readConfig } from '../config.js';
import { mockPostBenchmark } from '../mocks/benchmarkMock.js';

const BENCHMARK_PATH = '/api/v1/benchmark';
const RESPONSE_KEYS = ['algorithm', 'language', 'runs', 'size', 'timeMs'];
const EXPECTED_RUNS = 5;

function invalidResponse(reason) {
  return new Error(`Respuesta inválida: ${reason}`);
}

export function validateBenchmarkResponse(response, expected) {
  if (!response || typeof response !== 'object' || Array.isArray(response)) {
    throw invalidResponse('se esperaba un objeto JSON');
  }

  if (JSON.stringify(Object.keys(response).sort()) !== JSON.stringify(RESPONSE_KEYS)) {
    throw invalidResponse('las claves no coinciden con el contrato');
  }

  if (typeof response.language !== 'string' || response.language !== expected.language) {
    throw invalidResponse(`language debe ser ${expected.language}`);
  }

  if (typeof response.algorithm !== 'string' || response.algorithm !== expected.algorithm) {
    throw invalidResponse(`algorithm debe ser ${expected.algorithm}`);
  }

  if (!Number.isInteger(response.size) || response.size !== expected.size) {
    throw invalidResponse(`size debe ser ${expected.size}`);
  }

  if (
    typeof response.timeMs !== 'number' ||
    !Number.isFinite(response.timeMs) ||
    response.timeMs <= 0
  ) {
    throw invalidResponse('timeMs debe ser un número positivo');
  }

  if (!Number.isInteger(response.runs) || response.runs !== EXPECTED_RUNS) {
    throw invalidResponse(`runs debe ser ${EXPECTED_RUNS}`);
  }

  return response;
}

function errorMessage(error) {
  return error instanceof Error ? error.message : String(error);
}

function buildBenchmarkUrl(baseUrl) {
  return `${baseUrl.replace(/\/+$/, '')}${BENCHMARK_PATH}`;
}

async function fetchWithTimeout(fetchImpl, url, options, timeoutMs) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    return await fetchImpl(url, { ...options, signal: controller.signal });
  } catch (error) {
    if (controller.signal.aborted) {
      throw new Error(`Tiempo de espera agotado (${timeoutMs} ms)`, { cause: error });
    }

    throw error;
  } finally {
    clearTimeout(timer);
  }
}

async function requestBenchmark({ fetchImpl, baseUrl, request, language, timeoutMs }) {
  if (typeof fetchImpl !== 'function') {
    throw new Error('fetch no está disponible');
  }

  const response = await fetchWithTimeout(
    fetchImpl,
    buildBenchmarkUrl(baseUrl),
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ algorithm: request.algorithm, size: request.size }),
    },
    timeoutMs,
  );

  if (!response || typeof response.ok !== 'boolean') {
    throw new Error('Respuesta HTTP inválida');
  }

  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }

  let payload;

  try {
    payload = await response.json();
  } catch (error) {
    throw new Error('Respuesta JSON inválida', { cause: error });
  }

  return validateBenchmarkResponse(payload, {
    language,
    algorithm: request.algorithm,
    size: request.size,
  });
}

export function createBenchmarkClient({
  config = globalThis.__BENCHMARK_CONFIG__,
  fetchImpl = globalThis.fetch,
  mockPostBenchmark: mockPost = mockPostBenchmark,
  languages = LANGUAGE_IDS,
} = {}) {
  const clientConfig = readConfig(config);

  async function runService(language, request) {
    if (clientConfig.useMocks || !clientConfig.services[language]) {
      const result = mockPost(request, language);

      return validateBenchmarkResponse(result, {
        language,
        algorithm: request.algorithm,
        size: request.size,
      });
    }

    return requestBenchmark({
      fetchImpl,
      baseUrl: clientConfig.services[language],
      request,
      language,
      timeoutMs: clientConfig.timeoutMs,
    });
  }

  async function runBenchmark(request) {
    const settled = await Promise.allSettled(
      languages.map((language) => runService(language, request)),
    );

    const results = [];
    const failures = [];

    settled.forEach((outcome, index) => {
      if (outcome.status === 'fulfilled') {
        results.push(outcome.value);
      } else {
        failures.push({
          language: languages[index],
          message: errorMessage(outcome.reason),
        });
      }
    });

    results.sort((first, second) => first.timeMs - second.timeMs);

    return { results, failures };
  }

  return { runBenchmark };
}
