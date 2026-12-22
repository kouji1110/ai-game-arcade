// Runs a TypeScript script that shares code with the site: node scripts/ts.mjs scripts/<name>.mts [options]
import { resolve } from 'node:path';
import { runnerImport } from 'vite';

await runnerImport(resolve(process.argv[2]), { configFile: false, logLevel: 'error' });
