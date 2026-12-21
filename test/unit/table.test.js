import { beforeEach, describe, expect, it } from 'vitest';

import { ALGORITHM_LABELS, LANGUAGE_LABELS, clearResults, renderResults } from '../../src/table.js';

const RESULTS = [
  { language: 'cpp', algorithm: 'mergesort', size: 1000, timeMs: 1.2, runs: 5 },
  { language: 'java', algorithm: 'quicksort', size: 1000, timeMs: 12.345, runs: 5 },
  { language: 'typescript', algorithm: 'fibonacci', size: 1000, timeMs: 30, runs: 5 },
  { language: 'php', algorithm: 'matmul', size: 1000, timeMs: 40.5, runs: 5 },
  { language: 'javascript', algorithm: 'selectionsort', size: 1000, timeMs: 55.556, runs: 5 },
  { language: 'python', algorithm: 'insertionsort', size: 1000, timeMs: 99.9, runs: 5 },
];

function createTbody() {
  document.body.innerHTML = '<table><tbody></tbody></table>';
  return document.querySelector('tbody');
}

describe('etiquetas de la tabla', () => {
  it('incluye los seis lenguajes y los seis algoritmos', () => {
    expect(Object.keys(LANGUAGE_LABELS)).toEqual([
      'cpp',
      'java',
      'typescript',
      'php',
      'javascript',
      'python',
    ]);
    expect(Object.keys(ALGORITHM_LABELS)).toEqual([
      'mergesort',
      'quicksort',
      'insertionsort',
      'selectionsort',
      'fibonacci',
      'matmul',
    ]);
  });
});

describe('renderResults', () => {
  let tbody;

  beforeEach(() => {
    tbody = createTbody();
  });

  it('renderiza una fila por resultado con las cinco columnas en orden', () => {
    renderResults(tbody, RESULTS);

    const rows = [...tbody.querySelectorAll('tr')];
    expect(rows).toHaveLength(6);

    const cells = [...rows[1].querySelectorAll('td')].map((cell) => cell.textContent);
    expect(cells).toEqual(['Java', 'QuickSort', '1000', '12.35', '5']);
  });

  it('respeta el orden recibido de los resultados', () => {
    renderResults(tbody, RESULTS);

    const languages = [...tbody.querySelectorAll('tr')].map(
      (row) => row.querySelector('td').textContent,
    );
    expect(languages).toEqual(['C++', 'Java', 'TypeScript', 'PHP', 'JavaScript', 'Python']);
  });

  it('formatea todos los tiempos con dos decimales', () => {
    renderResults(tbody, RESULTS);

    const times = [...tbody.querySelectorAll('tr')].map(
      (row) => row.querySelectorAll('td')[3].textContent,
    );
    expect(times).toEqual(['1.20', '12.35', '30.00', '40.50', '55.56', '99.90']);
  });

  it('sustituye las filas anteriores en lugar de acumularlas', () => {
    renderResults(tbody, RESULTS);
    renderResults(tbody, RESULTS.slice(0, 2));

    const rows = [...tbody.querySelectorAll('tr')];
    expect(rows).toHaveLength(2);
    expect(rows[0].querySelector('td').textContent).toBe('C++');
  });

  it('usa el texto plano como contenido y escapa posibles etiquetas', () => {
    renderResults(tbody, [
      {
        language: '<img src=x onerror=alert(1)>',
        algorithm: '<script>alert(1)</script>',
        size: 10,
        timeMs: 1,
        runs: 5,
      },
    ]);

    expect(tbody.querySelector('img')).toBeNull();
    expect(tbody.querySelector('script')).toBeNull();
    expect(tbody.querySelector('tr td').textContent).toBe('<img src=x onerror=alert(1)>');
  });
});

describe('clearResults', () => {
  it('elimina todas las filas', () => {
    const tbody = createTbody();
    renderResults(tbody, RESULTS);

    clearResults(tbody);

    expect(tbody.querySelectorAll('tr')).toHaveLength(0);
  });
});
