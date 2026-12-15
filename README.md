# Frontend GT7

Frontend del proyecto global (Grupo 7). Permite elegir un algoritmo clásico y un tamaño de entrada y muestra el tiempo de ejecución en los seis lenguajes soportados: C++, Java, TypeScript, PHP, JavaScript y Python.

En esta primera versión los microservicios se simulan con mocks dentro del navegador. La interfaz y el contrato están preparados para sustituirlos por llamadas HTTP reales.

## Requisitos

- Node.js 20 o superior (recomendado 24, ver `.nvmrc`).

## Puesta en marcha

```bash
npm install
npm start
```

Después abre <http://localhost:3000>.

`npm start` levanta un servidor estático con `scripts/serve.mjs`. No abras `index.html` directamente con el navegador: los módulos de JavaScript necesitan servirse por HTTP.

Si el puerto 3000 está ocupado: `PORT=3001 npm start`.

## Scripts

| Script           | Descripción                         |
| ---------------- | ----------------------------------- |
| `npm start`      | Sirve el frontend en el puerto 3000 |
| `npm run lint`   | Ejecuta ESLint                      |
| `npm run format` | Formatea con Prettier               |
| `npm test`       | Tests de contrato de los mocks      |
| `npm run build`  | Build (no necesario todavía)        |

## Uso

1. Elige un algoritmo: MergeSort, QuickSort, InsertionSort, SelectionSort, Fibonacci o Multiplicación de matrices.
2. Introduce un tamaño de entrada entero mayor que 0.
3. Pulsa **Ejecutar**.
4. La tabla muestra un resultado por lenguaje, ordenado de menor a mayor tiempo.

Cada resultado simula 5 mediciones y devuelve la mediana (`runs: 5`).

## Contrato previsto de la API

Cada microservicio expondrá:

```http
POST /api/v1/benchmark
Content-Type: application/json

{
  "algorithm": "mergesort",
  "size": 10000
}
```

Respuesta `200 OK`:

```json
{
  "language": "java",
  "algorithm": "mergesort",
  "size": 10000,
  "timeMs": 12.34,
  "runs": 5
}
```

Identificadores de lenguaje acordados: `cpp`, `java`, `typescript`, `php`, `javascript`, `python`.

## Tests

Los tests de contrato comprueban con `node:test` que los mocks devuelven el JSON acordado para los 6 lenguajes y los 6 algoritmos: claves exactas, tipos, `language` en minúsculas, `size` entero, `timeMs` numérico positivo y `runs: 5`. También verifican que `mockRunBenchmark` devuelve los 6 resultados ordenados por tiempo.

```bash
npm test
```

Estos tests se ejecutan en el job `test` del workflow de CI.

## Estructura

```text
index.html                   Formulario y tabla
style.css                    Estilos
src/main.js                  Lógica de la interfaz
src/mocks/benchmarkMock.js   Mocks de los 6 microservicios
scripts/serve.mjs            Servidor estático para desarrollo
test/benchmarkMock.contract.test.js   Tests de contrato de los mocks
```

## Estado y siguientes pasos

- [x] UI funcional con mocks de los 6 lenguajes
- [x] Servidor local para desarrollo
- [x] Tests de contrato de los mocks
- [ ] Tests unitarios de la web
- [ ] Sustituir el mock por peticiones HTTP reales a los microservicios
- [ ] Tests de integración de la aplicación completa
- [ ] Docker y despliegue conjunto

Consulta [CONTRIBUTING.md](CONTRIBUTING.md) para el flujo de ramas, commits y Pull Requests.
