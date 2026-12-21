import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  LANGUAGES,
  RUNS,
  median,
  mockPostBenchmark,
  mockRunBenchmark,
} from '../../src/mocks/benchmarkMock.js';

const CONTRACT_LANGUAGES = ['cpp', 'java', 'typescript', 'php', 'javascript', 'python'];

afterEach(() => {
  vi.useRealTimers();
});

describe('median', () => {
  it('devuelve el valor central con una cantidad impar de muestras', () => {
    expect(median([7, 1, 5, 3, 9])).toBe(5);
  });

  it('promedia los dos valores centrales con una cantidad par de muestras', () => {
    expect(median([10, 2, 8, 4])).toBe(6);
  });

  it('no modifica el array original', () => {
    const values = [3, 1, 2];
    median(values);
    expect(values).toEqual([3, 1, 2]);
  });

  it.each([[], undefined, null])('lanza error con una entrada vacía o no válida', (values) => {
    expect(() => median(values)).toThrow('No se pudo calcular la mediana');
  });
});

describe('mocks de los servicios', () => {
  it('mantiene los seis lenguajes del contrato', () => {
    expect(LANGUAGES.map((language) => language.id)).toEqual(CONTRACT_LANGUAGES);
  });

  it('realiza cinco ejecuciones por medición', () => {
    expect(RUNS).toBe(5);

    for (const language of CONTRACT_LANGUAGES) {
      const result = mockPostBenchmark({ algorithm: 'mergesort', size: 1000 }, language);
      expect(result.runs).toBe(5);
    }
  });

  it('devuelve siempre el mismo resultado para la misma petición', () => {
    const request = { algorithm: 'quicksort', size: 1000 };
    const first = mockPostBenchmark(request, 'java');
    const second = mockPostBenchmark(request, 'java');

    expect(second).toEqual(first);
  });

  it('rechaza un lenguaje no soportado', () => {
    expect(() => mockPostBenchmark({ algorithm: 'mergesort', size: 1000 }, 'cobol')).toThrow(
      'Lenguaje no soportado: cobol',
    );
  });

  it('ordena los seis resultados por tiempo ascendente', async () => {
    vi.useFakeTimers();

    const pending = mockRunBenchmark({ algorithm: 'mergesort', size: 1000 });
    await vi.advanceTimersByTimeAsync(300);
    const results = await pending;

    expect(results).toHaveLength(CONTRACT_LANGUAGES.length);
    expect(new Set(results.map((result) => result.language))).toEqual(new Set(CONTRACT_LANGUAGES));

    for (let index = 1; index < results.length; index += 1) {
      expect(results[index - 1].timeMs).toBeLessThanOrEqual(results[index].timeMs);
    }
  });
});
