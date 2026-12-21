export function validateSize(rawSize) {
  const size = Number(rawSize);

  if (!Number.isSafeInteger(size) || size <= 0) {
    return { ok: false, error: 'Introduce un tamaño entero mayor que 0.' };
  }

  return { ok: true, size };
}

export function validateAlgorithm(algorithm, algorithms) {
  if (!Array.isArray(algorithms) || !algorithms.includes(algorithm)) {
    return { ok: false, error: 'Selecciona un algoritmo válido.' };
  }

  return { ok: true, algorithm };
}
