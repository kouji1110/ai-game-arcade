// After the build: every page, script and style once more as Brotli beside it (x.html.br), which the server sends to
// browsers that take it. Slower and smaller than what a server can do while somebody waits.
import { readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { brotliCompress, constants } from 'node:zlib';

const compress = promisify(brotliCompress);
const files = [];
const walk = (dir) => {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p);
    else if (/\.(html|js|css|json|svg|xml|txt)$/.test(name) && statSync(p).size > 600) files.push(p);
  }
};
const dist = process.argv[2] ?? 'dist';
walk(dist);
let [before, after] = [0, 0];
await Promise.all([0, 1, 2, 3].map(async () => {
  while (files.length) {
    const p = files.pop();
    const data = readFileSync(p);
    const small = await compress(data, { params: { [constants.BROTLI_PARAM_QUALITY]: 10, [constants.BROTLI_PARAM_SIZE_HINT]: data.length } });
    writeFileSync(`${p}.br`, small);
    before += data.length;
    after += small.length;
  }
}));
console.log(`brotli: ${Math.round(before / 1e6)}MB → ${(after / 1e6).toFixed(1)}MB`);
