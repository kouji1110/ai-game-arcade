#!/usr/bin/env node
// Usage: node scripts/jutai-ue-days.mjs   (about half an hour, on all processors)
// 「渋滞を消す1台」, 上から消す: searches the 今日の夜 of 53 weeks and writes them down (public/play/jutai-wo-kesu/ue-days.js).
// A night is fair when looking wins it, and neither doing nothing nor ringing blindly does. Run it again after changing
// ue.js, sim.js or dailyUe; the nights that are already out change with it, so think first.
import { writeFileSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { fair } from './lib/jutai-fair.mjs';

const WEEKS = 53;
if (isMainThread) {
  const out = Array(WEEKS * 7).fill('');
  let next = 0;
  let left = out.length;
  for (let n = 0; n < availableParallelism(); n++) {
    const w = new Worker(new URL(import.meta.url), { workerData: 1 });
    const give = () => (next < out.length ? w.postMessage(next++) : w.terminate());
    w.on('message', ([i, seed, most, tried]) => {
      out[i] = `${seed.toString(36)}${most.toString(36)}`;
      if (--left % 30 === 0) console.log(`${left} left (day ${i}: ${tried} tried)`);
      if (!left) write(out);
      give();
    });
    give();
  }
} else {
  parentPort.on('message', (i) => {
    // The first day is a Monday; every day looks through numbers of its own.
    for (let k = 0; ; k++) {
      const seed = 1 + i + k * WEEKS * 7;
      const most = fair((i + 1) % 7, seed);
      if (most) return parentPort.postMessage([i, seed, most, k + 1]);
    }
  });
}
function write(out) {
  const lines = Array.from({ length: Math.ceil(out.length / 28) }, (_, k) => `  '${out.slice(k * 28, k * 28 + 28).join(' ')}'`);
  writeFileSync(
    'public/play/jutai-wo-kesu/ue-days.js',
    `/** 今日の夜: for every day from FIRST (a Monday) on, the number of its road and, as the last sign, how many cars may stop.\n * After 53 weeks they begin again. Written by scripts/jutai-ue-days.mjs. */\nimport { dailyUe } from './ue.js';\n\nexport const FIRST = '2026-12-21';\nexport const NIGHTS = (\n${lines.join(" + ' ' +\n")}\n).split(' ');\n\n/** day: 'YYYY-MM-DD'. */\nexport function nightOf(day) {\n  const n = Math.max(0, Math.round((Date.parse(\`\${day}T00:00:00Z\`) - Date.parse(\`\${FIRST}T00:00:00Z\`)) / 86400e3)) % NIGHTS.length;\n  const s = NIGHTS[n];\n  return dailyUe((n + 1) % 7, parseInt(s.slice(0, -1), 36), parseInt(s.at(-1), 36));\n}\n`,
  );
  console.log(`${out.length} nights`);
}
