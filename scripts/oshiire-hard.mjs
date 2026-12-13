// 押し入れにしまう: 「今日の5問」の5問目（むずかしい押し入れ）の表を作る。
// 日ごとに候補の押し入れをいくつか作り、最初の1手の「わな」がいちばん多いものをえらんで
// public/play/oshiire/hard.js に書く。えらぶのに1日あたり数秒かかるので、ゲームの中ではなく前もって計算する。
//   node scripts/oshiire-hard.mjs 2026-12-14 2027-12-31
import { fork } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { cpus } from 'node:os';
import { fileURLToPath } from 'node:url';

const here = fileURLToPath(import.meta.url);
const genPath = new URL('../public/play/oshiire/gen.js', import.meta.url);
const outPath = fileURLToPath(new URL('../public/play/oshiire/hard.js', import.meta.url));

function dates(from, to) {
  const out = [];
  const d = new Date(from + 'T00:00:00Z');
  const end = new Date(to + 'T00:00:00Z');
  for (; d <= end; d.setUTCDate(d.getUTCDate() + 1)) out.push(d.toISOString().slice(0, 10));
  return out;
}

async function pick(dateStr) {
  const G = globalThis.OshiireGen;
  let best = null;
  for (const seed of G.hardSeeds(dateStr)) {
    const d = G.difficulty(G.generate(11, seed));
    // わなの割合が同じなら、うまくいく最初の1手が少ないほうをえらぶ
    if (!best || d.trap > best.trap || (d.trap === best.trap && d.good < best.good)) best = { seed, ...d };
  }
  return [best.seed, best.good, best.traps];
}

if (process.argv[2] === '--worker') {
  await import(genPath.href);
  process.on('message', async (list) => {
    const rows = [];
    for (const day of list) rows.push(await pick(day));
    process.send(rows);
    process.exit(0);
  });
} else {
  const [from, to] = process.argv.slice(2);
  if (!from || !to) {
    console.error('usage: node scripts/oshiire-hard.mjs <from YYYY-MM-DD> <to YYYY-MM-DD>');
    process.exit(1);
  }
  const all = dates(from, to);
  const n = Math.max(1, cpus().length);
  const size = Math.ceil(all.length / n);
  const parts = [];
  for (let i = 0; i < all.length; i += size) parts.push(all.slice(i, i + size));
  const results = await Promise.all(
    parts.map(
      (list) =>
        new Promise((resolve, reject) => {
          const child = fork(here, ['--worker']);
          child.on('message', resolve);
          child.on('error', reject);
          child.send(list);
        }),
    ),
  );
  const rows = results.flat();
  const body = rows.map((r) => JSON.stringify(r)).join(',\n    ');
  writeFileSync(
    outPath,
    `// 押し入れにしまう: 今日の5問の5問目（むずかしい押し入れ）。scripts/oshiire-hard.mjs で作った表。\n` +
      `// days[i] = [番号, 全部しまえる最初の1手の数, わなになる最初の1手の数]（start から i 日目）\n` +
      `(function (root) {\n  root.OshiireHard = {\n    start: '${from}',\n    days: [\n    ${body},\n    ],\n  };\n})(typeof window !== 'undefined' ? window : globalThis);\n`,
  );
  console.log(`wrote ${rows.length} days to public/play/oshiire/hard.js`);
}
