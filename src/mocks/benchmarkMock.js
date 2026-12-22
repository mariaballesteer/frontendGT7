export const ALGORITHMS = [
  'mergesort',
  'quicksort',
  'insertionsort',
  'selectionsort',
  'fibonacci',
  'matmul',
];

export const LANGUAGES = [
  { id: 'cpp', factor: 0.6 },
  { id: 'java', factor: 1 },
  { id: 'typescript', factor: 1.8 },
  { id: 'php', factor: 2.1 },
  { id: 'javascript', factor: 1.6 },
  { id: 'python', factor: 3 },
];

export const RUNS = 5;

function hashText(text) {
  let value = 2166136261;
  for (let index = 0; index < text.length; index += 1) {
    value ^= text.charCodeAt(index);
    value = Math.imul(value, 16777619);
  }
  return Math.abs(value);
}

function seededRandom(seed) {
  const value = Math.sin(seed * 12.9898) * 43758.5453;
  return value - Math.floor(value);
}

function estimateBaseTime(algorithm, size) {
  const n = Math.max(1, size);

  switch (algorithm) {
    case 'mergesort':
    case 'quicksort':
      return n * Math.log2(n) * 0.0005;
    case 'insertionsort':
    case 'selectionsort':
      return n * n * 0.00002;
    case 'fibonacci':
      return n * 0.001;
    case 'matmul':
      return n * n * n * 0.000001;
    default:
      return n * 0.001;
  }
}

export function median(values) {
  if (!Array.isArray(values) || values.length === 0) {
    throw new Error('No se pudo calcular la mediana');
  }

  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);

  if (sorted.length % 2 === 1) {
    return sorted[middle];
  }

  return (sorted[middle - 1] + sorted[middle]) / 2;
}

export function mockGetHealth() {
  return { status: 'UP' };
}

export function mockGetAlgorithms() {
  return { algorithms: [...ALGORITHMS] };
}

export function mockPostBenchmark(request, language) {
  const service = LANGUAGES.find((item) => item.id === language);

  if (!service) {
    throw new Error(`Lenguaje no soportado: ${language}`);
  }

  const baseTime = estimateBaseTime(request.algorithm, request.size) * service.factor;
  const samples = Array.from({ length: RUNS }, (_, index) => {
    const seed = hashText(`${language}-${request.algorithm}-${request.size}-${index}`);
    const jitter = 0.85 + seededRandom(seed) * 0.3;
    return baseTime * jitter;
  });

  const timeMs = Math.max(0.01, Math.round(median(samples) * 100) / 100);

  return {
    language,
    algorithm: request.algorithm,
    size: request.size,
    timeMs,
    runs: RUNS,
  };
}

export async function mockRunBenchmark(request) {
  const results = LANGUAGES.map((service) => mockPostBenchmark(request, service.id));

  await new Promise((resolve) => {
    setTimeout(resolve, 300);
  });

  return results.sort((a, b) => a.timeMs - b.timeMs);
}
