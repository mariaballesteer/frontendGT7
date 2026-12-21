import { describe, expect, it } from 'vitest';

import { ALGORITHMS } from '../../src/mocks/benchmarkMock.js';
import { validateAlgorithm, validateSize } from '../../src/validation.js';

describe('validateSize', () => {
  it.each([
    ['1000', 1000],
    [1000, 1000],
    [' 42 ', 42],
    [1, 1],
    [Number.MAX_SAFE_INTEGER, Number.MAX_SAFE_INTEGER],
  ])('acepta el tamaño válido %j', (input, expected) => {
    expect(validateSize(input)).toEqual({ ok: true, size: expected });
  });

  it.each(['', '   ', '0', '-1', '1.5', 'abc', 'Infinity', '9007199254740992', undefined, null])(
    'rechaza el tamaño inválido %j',
    (input) => {
      expect(validateSize(input)).toEqual({
        ok: false,
        error: 'Introduce un tamaño entero mayor que 0.',
      });
    },
  );
});

describe('validateAlgorithm', () => {
  it.each(ALGORITHMS)('acepta el algoritmo del contrato %s', (algorithm) => {
    expect(validateAlgorithm(algorithm, ALGORITHMS)).toEqual({ ok: true, algorithm });
  });

  it.each(['', 'unknown', 'MergeSort', undefined, null])(
    'rechaza el algoritmo inválido %j',
    (algorithm) => {
      expect(validateAlgorithm(algorithm, ALGORITHMS)).toEqual({
        ok: false,
        error: 'Selecciona un algoritmo válido.',
      });
    },
  );
});
