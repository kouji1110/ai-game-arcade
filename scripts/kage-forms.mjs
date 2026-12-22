// Gathers the JSON lines of scripts/kage-solve.mjs into public/play/mae-neko-yoko-sakana/forms.js.
//   node scripts/kage-forms.mjs <folder with *.json> <stages, one "front:side" a line, then the daily ones> <number of stages>
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const [dir, order, n] = process.argv.slice(2);
const found = new Map(
  readdirSync(dir)
    .flatMap((f) => readFileSync(join(dir, f), 'utf8').trim().split('\n').filter(Boolean))
    .map((l) => JSON.parse(l))
    .map((s) => [`${s.front}:${s.side}`, s]),
);
const pairs = readFileSync(order, 'utf8').trim().split('\n').filter((p) => found.has(p));
const lines = (list) => list.map((p) => found.get(p)).map((s) => `  w('${s.front}', '${s.side}', ${s.best}, '${s.form}'),`).join('\n');
writeFileSync(
  new URL('../public/play/mae-neko-yoko-sakana/forms.js', import.meta.url),
  `// The lightest solid the AI found for each pair of pictures (scripts/kage-solve.mjs). Made by a script.
const w = (front, side, best, form) => ({ front, side, best, form });
export const STAGES = [
${lines(pairs.slice(0, Number(n)))}
];
/** One a day, the same for everyone. Append only: the day picks by number. */
export const DAILY = [
${lines(pairs.slice(Number(n)))}
];
`,
);
