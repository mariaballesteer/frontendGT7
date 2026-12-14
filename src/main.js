import { ALGORITHMS, mockRunBenchmark } from './mocks/benchmarkMock.js';

const LANGUAGE_LABELS = {
  cpp: 'C++',
  java: 'Java',
  typescript: 'TypeScript',
  php: 'PHP',
  javascript: 'JavaScript',
  python: 'Python',
};

const ALGORITHM_LABELS = {
  mergesort: 'MergeSort',
  quicksort: 'QuickSort',
  insertionsort: 'InsertionSort',
  selectionsort: 'SelectionSort',
  fibonacci: 'Fibonacci',
  matmul: 'Multiplicación de matrices',
};

function getElement(id) {
  const element = document.getElementById(id);

  if (!element) {
    throw new Error(`No se encontró el elemento #${id}`);
  }

  return element;
}

const form = getElement('benchmark-form');
const algorithmSelect = getElement('algorithm');
const sizeInput = getElement('size');
const runButton = getElement('run');
const status = getElement('status');
const resultsTable = getElement('results');

function getTbody() {
  const element = resultsTable.querySelector('tbody');

  if (!element) {
    throw new Error('La tabla de resultados no tiene tbody');
  }

  return element;
}

const tbody = getTbody();

for (const algorithm of ALGORITHMS) {
  const option = document.createElement('option');
  option.value = algorithm;
  option.textContent = ALGORITHM_LABELS[algorithm];
  algorithmSelect.append(option);
}

algorithmSelect.value = 'mergesort';

function isAlgorithm(value) {
  return ALGORITHMS.includes(value);
}

function setStatus(message, state) {
  status.textContent = message;
  status.dataset.state = state;
}

function createCell(text) {
  const cell = document.createElement('td');
  cell.textContent = text;
  return cell;
}

function renderResults(results) {
  const rows = results.map((result) => {
    const row = document.createElement('tr');
    row.append(
      createCell(LANGUAGE_LABELS[result.language]),
      createCell(ALGORITHM_LABELS[result.algorithm]),
      createCell(String(result.size)),
      createCell(result.timeMs.toFixed(2)),
      createCell(String(result.runs)),
    );
    return row;
  });

  tbody.replaceChildren(...rows);
}

async function runBenchmark() {
  const size = Number(sizeInput.value);

  if (!Number.isSafeInteger(size) || size <= 0) {
    tbody.replaceChildren();
    setStatus('Introduce un tamaño entero mayor que 0.', 'error');
    return;
  }

  const algorithm = algorithmSelect.value;

  if (!isAlgorithm(algorithm)) {
    tbody.replaceChildren();
    setStatus('Selecciona un algoritmo válido.', 'error');
    return;
  }

  runButton.disabled = true;
  tbody.replaceChildren();
  setStatus('Ejecutando los 6 servicios...', 'loading');

  try {
    const results = await mockRunBenchmark({ algorithm, size });
    renderResults(results);
    setStatus(
      `Resultados de ${ALGORITHM_LABELS[algorithm]} con tamaño ${size}, ordenados por tiempo.`,
      'ok',
    );
  } catch (error) {
    setStatus(`Error: ${error instanceof Error ? error.message : String(error)}`, 'error');
  } finally {
    runButton.disabled = false;
  }
}

form.addEventListener('submit', (event) => {
  event.preventDefault();
  void runBenchmark();
});
