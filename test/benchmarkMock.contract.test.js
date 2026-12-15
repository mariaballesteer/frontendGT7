import assert from 'node:assert/strict';
import test from 'node:test';

import {
  ALGORITHMS,
  LANGUAGES,
  mockPostBenchmark,
  mockRunBenchmark,
} from '../src/mocks/benchmarkMock.js';

const CONTRACT_ALGORITHMS = [
  'mergesort',
  'quicksort',
  'insertionsort',
  'selectionsort',
  'fibonacci',
  'matmul',
];

const CONTRACT_LANGUAGES = ['cpp', 'java', 'typescript', 'php', 'javascript', 'python'];

const RESPONSE_KEYS = ['algorithm', 'language', 'runs', 'size', 'timeMs'];

const VALID_REQUEST = { algorithm: 'mergesort', size: 1000 };

function assertBenchmarkResponse(response, expected) {
  assert.ok(response && typeof response === 'object' && !Array.isArray(response));
  assert.deepEqual(Object.keys(response).sort(), RESPONSE_KEYS);

  assert.equal(typeof response.language, 'string');
  assert.equal(response.language, response.language.toLowerCase());
  assert.equal(response.language, expected.language);

  assert.equal(typeof response.algorithm, 'string');
  assert.equal(response.algorithm, expected.algorithm);

  assert.equal(Number.isInteger(response.size), true);
  assert.equal(response.size, expected.size);

  assert.equal(typeof response.timeMs, 'number');
  assert.equal(Number.isFinite(response.timeMs), true);
  assert.ok(response.timeMs > 0);

  assert.equal(Number.isInteger(response.runs), true);
  assert.equal(response.runs, 5);

  const json = JSON.parse(JSON.stringify(response));
  assert.deepEqual(json, response);
}

test('los lenguajes del mock coinciden con el contrato', () => {
  assert.deepEqual(
    LANGUAGES.map((language) => language.id),
    CONTRACT_LANGUAGES,
  );
});

test('los algoritmos del mock coinciden con el contrato', () => {
  assert.deepEqual(ALGORITHMS, CONTRACT_ALGORITHMS);
});

for (const language of CONTRACT_LANGUAGES) {
  for (const algorithm of ALGORITHMS) {
    test(`mockPostBenchmark devuelve el contrato de ${language} con ${algorithm}`, () => {
      const size = 1000;
      const response = mockPostBenchmark({ algorithm, size }, language);

      assertBenchmarkResponse(response, { language, algorithm, size });
    });
  }
}

test('mockPostBenchmark respeta el tamaño solicitado', () => {
  for (const size of [1, 10, 10000]) {
    const response = mockPostBenchmark({ algorithm: 'quicksort', size }, 'java');

    assertBenchmarkResponse(response, { language: 'java', algorithm: 'quicksort', size });
  }
});

test('mockRunBenchmark devuelve los seis resultados del contrato ordenados por tiempo', async () => {
  const results = await mockRunBenchmark(VALID_REQUEST);

  assert.ok(Array.isArray(results));
  assert.equal(results.length, CONTRACT_LANGUAGES.length);
  assert.deepEqual(results.map((result) => result.language).sort(), [...CONTRACT_LANGUAGES].sort());
  assert.equal(new Set(results.map((result) => result.language)).size, CONTRACT_LANGUAGES.length);

  for (const result of results) {
    assertBenchmarkResponse(result, {
      language: result.language,
      algorithm: VALID_REQUEST.algorithm,
      size: VALID_REQUEST.size,
    });
  }

  for (let index = 1; index < results.length; index += 1) {
    assert.ok(results[index - 1].timeMs <= results[index].timeMs);
  }
});
