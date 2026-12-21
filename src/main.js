import { createApp } from './app.js';
import { createBenchmarkClient } from './api/benchmarkClient.js';
import { readConfig } from './config.js';
import { ALGORITHMS } from './mocks/benchmarkMock.js';

const client = createBenchmarkClient({ config: readConfig() });

createApp({ document, algorithms: ALGORITHMS, runBenchmark: client.runBenchmark });
