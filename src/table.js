export const LANGUAGE_LABELS = Object.freeze({
  cpp: 'C++',
  java: 'Java',
  typescript: 'TypeScript',
  php: 'PHP',
  javascript: 'JavaScript',
  python: 'Python',
});

export const ALGORITHM_LABELS = Object.freeze({
  mergesort: 'MergeSort',
  quicksort: 'QuickSort',
  insertionsort: 'InsertionSort',
  selectionsort: 'SelectionSort',
  fibonacci: 'Fibonacci',
  matmul: 'Multiplicación de matrices',
});

function createCell(document, text) {
  const cell = document.createElement('td');
  cell.textContent = text;
  return cell;
}

export function clearResults(tbody) {
  tbody.replaceChildren();
}

export function renderResults(tbody, results) {
  const document = tbody.ownerDocument;
  const rows = results.map((result) => {
    const row = document.createElement('tr');
    row.append(
      createCell(document, LANGUAGE_LABELS[result.language] ?? result.language),
      createCell(document, ALGORITHM_LABELS[result.algorithm] ?? result.algorithm),
      createCell(document, String(result.size)),
      createCell(document, result.timeMs.toFixed(2)),
      createCell(document, String(result.runs)),
    );
    return row;
  });

  tbody.replaceChildren(...rows);
}
