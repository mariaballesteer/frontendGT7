export const LANGUAGE_IDS = Object.freeze([
  'cpp',
  'java',
  'typescript',
  'php',
  'javascript',
  'python',
]);

export const DEFAULT_TIMEOUT_MS = 5000;

function normalizeServices(services) {
  const normalized = {};

  for (const language of LANGUAGE_IDS) {
    const value = services && typeof services === 'object' ? services[language] : undefined;
    normalized[language] = typeof value === 'string' ? value.trim().replace(/\/+$/, '') : '';
  }

  return normalized;
}

export function readConfig(source = globalThis.__BENCHMARK_CONFIG__) {
  const raw = source && typeof source === 'object' ? source : {};
  const timeoutMs = Number(raw.timeoutMs);

  return {
    useMocks: typeof raw.useMocks === 'boolean' ? raw.useMocks : true,
    timeoutMs: Number.isFinite(timeoutMs) && timeoutMs > 0 ? timeoutMs : DEFAULT_TIMEOUT_MS,
    services: normalizeServices(raw.services),
  };
}
