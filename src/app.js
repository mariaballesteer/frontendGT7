import { ALGORITHM_LABELS, clearResults, renderResults } from './table.js';
import { validateAlgorithm, validateSize } from './validation.js';

function getRequiredElement(document, id) {
  const element = document.getElementById(id);

  if (!element) {
    throw new Error(`No se encontró el elemento #${id}`);
  }

  return element;
}

function getRequiredTbody(document, resultsTable) {
  const element = resultsTable.querySelector('tbody');

  if (!element) {
    throw new Error('La tabla de resultados no tiene tbody');
  }

  return element;
}

export function createApp({ document, algorithms, runBenchmark }) {
  if (!document) {
    throw new Error('createApp requiere un document');
  }

  if (!Array.isArray(algorithms)) {
    throw new Error('createApp requiere una lista de algoritmos');
  }

  if (typeof runBenchmark !== 'function') {
    throw new Error('createApp requiere una función runBenchmark');
  }

  const form = getRequiredElement(document, 'benchmark-form');
  const algorithmSelect = getRequiredElement(document, 'algorithm');
  const sizeInput = getRequiredElement(document, 'size');
  const runButton = getRequiredElement(document, 'run');
  const status = getRequiredElement(document, 'status');
  const resultsTable = getRequiredElement(document, 'results');
  const tbody = getRequiredTbody(document, resultsTable);

  for (const algorithm of algorithms) {
    const option = document.createElement('option');
    option.value = algorithm;
    option.textContent = ALGORITHM_LABELS[algorithm] ?? algorithm;
    algorithmSelect.append(option);
  }

  if (algorithms.includes('mergesort')) {
    algorithmSelect.value = 'mergesort';
  }

  function setStatus(message, state) {
    status.textContent = message;
    status.dataset.state = state;
  }

  async function executeBenchmark() {
    const sizeResult = validateSize(sizeInput.value);

    if (!sizeResult.ok) {
      clearResults(tbody);
      setStatus(sizeResult.error, 'error');
      return;
    }

    const algorithmResult = validateAlgorithm(algorithmSelect.value, algorithms);

    if (!algorithmResult.ok) {
      clearResults(tbody);
      setStatus(algorithmResult.error, 'error');
      return;
    }

    const { size } = sizeResult;
    const { algorithm } = algorithmResult;

    runButton.disabled = true;
    clearResults(tbody);
    setStatus('Ejecutando los 6 servicios...', 'loading');

    try {
      const results = await runBenchmark({ algorithm, size });
      renderResults(tbody, results);
      setStatus(
        `Resultados de ${ALGORITHM_LABELS[algorithm] ?? algorithm} con tamaño ${size}, ordenados por tiempo.`,
        'ok',
      );
    } catch (error) {
      clearResults(tbody);
      setStatus(`Error: ${error instanceof Error ? error.message : String(error)}`, 'error');
    } finally {
      runButton.disabled = false;
    }
  }

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    void executeBenchmark();
  });
}
