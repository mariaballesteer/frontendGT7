import { createApp } from './app.js';
import { ALGORITHMS, mockRunBenchmark } from './mocks/benchmarkMock.js';

createApp({ document, algorithms: ALGORITHMS, runBenchmark: mockRunBenchmark });
