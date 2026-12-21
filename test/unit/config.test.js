import { afterEach, describe, expect, it } from 'vitest';

import { DEFAULT_TIMEOUT_MS, LANGUAGE_IDS, readConfig } from '../../src/config.js';

afterEach(() => {
  delete globalThis.__BENCHMARK_CONFIG__;
});

describe('readConfig', () => {
  it('devuelve la configuración por defecto en modo mocks', () => {
    const config = readConfig();

    expect(config.useMocks).toBe(true);
    expect(config.timeoutMs).toBe(DEFAULT_TIMEOUT_MS);
    expect(config.services).toEqual(Object.fromEntries(LANGUAGE_IDS.map((id) => [id, ''])));
  });

  it('normaliza las URLs y descarta servicios desconocidos o valores no válidos', () => {
    const config = readConfig({
      useMocks: false,
      timeoutMs: '2500',
      services: {
        cpp: ' http://localhost:8001/ ',
        java: 'http://localhost:8002///',
        python: 'http://localhost:8006',
        typescript: 123,
        unknown: 'http://localhost:9999',
      },
    });

    expect(config).toEqual({
      useMocks: false,
      timeoutMs: 2500,
      services: {
        cpp: 'http://localhost:8001',
        java: 'http://localhost:8002',
        typescript: '',
        php: '',
        javascript: '',
        python: 'http://localhost:8006',
      },
    });
  });

  it.each([
    [{ useMocks: 'false' }, true],
    [{ useMocks: undefined }, true],
  ])('usa mocks salvo que useMocks sea booleano false', (source, expected) => {
    expect(readConfig(source).useMocks).toBe(expected);
  });

  it.each([0, -10, 'abc', Infinity, null, undefined])(
    'usa el timeout por defecto si el valor %j no es válido',
    (timeoutMs) => {
      expect(readConfig({ timeoutMs }).timeoutMs).toBe(DEFAULT_TIMEOUT_MS);
    },
  );

  it('tolera fuentes vacías o servicios no válidos', () => {
    expect(readConfig(null).services).toEqual(
      Object.fromEntries(LANGUAGE_IDS.map((id) => [id, ''])),
    );
    expect(readConfig({ services: null }).services).toEqual(
      Object.fromEntries(LANGUAGE_IDS.map((id) => [id, ''])),
    );
  });

  it('lee la configuración global cuando no se pasa fuente', () => {
    globalThis.__BENCHMARK_CONFIG__ = {
      useMocks: false,
      timeoutMs: 1000,
      services: { java: 'http://localhost:9000' },
    };

    const config = readConfig();

    expect(config.useMocks).toBe(false);
    expect(config.timeoutMs).toBe(1000);
    expect(config.services.java).toBe('http://localhost:9000');
  });
});
