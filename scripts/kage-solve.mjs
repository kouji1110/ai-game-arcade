// Looks for the lightest solid for pairs of pictures in 「前はねこ、横はさかな」 (simulated
// annealing), and prints JSON lines: {front, side, best, form}.
//   node scripts/kage-solve.mjs neko:sakana ie:ki …      (STEPS=2000000 TRIES=4)
import { makeBlock, neighbours, cellOf, count, pack, pieces, holes } from '../public/play/mae-neko-yoko-sakana/logic.js';

const STEPS = Number(process.env.STEPS ?? 2_000_000);
const TRIES = Number(process.env.TRIES ?? 4);

function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function solve(b, seed) {
  const rand = rng(seed);
  const near = Array.from({ length: b.size }, (_, i) => neighbours(b, i));
  const spot = Array.from({ length: b.size }, (_, i) => {
    const { x, y, z } = cellOf(b, i);
    return [z * b.w + x, z * b.d + y];
  });
  const solid = new Uint8Array(b.hull);
  const nf = new Int32Array(b.front.length);
  const ns = new Int32Array(b.side.length);
  const list = [];
  const at = new Int32Array(b.size).fill(-1);
  const add = (i) => {
    solid[i] = 1;
    at[i] = list.push(i) - 1;
    nf[spot[i][0]]++;
    ns[spot[i][1]]++;
  };
  const take = (i) => {
    solid[i] = 0;
    const last = list.pop();
    if (last !== i) {
      list[at[i]] = last;
      at[last] = at[i];
    }
    at[i] = -1;
    nf[spot[i][0]]--;
    ns[spot[i][1]]--;
  };
  for (let i = 0; i < b.size; i++) if (b.hull[i]) add(i);
  const mark = new Int32Array(b.size);
  let stamp = 0;
  const stack = new Int32Array(b.size);
  const joined = (without) => {
    const ns0 = near[without].filter((n) => solid[n]);
    if (ns0.length < 2) return true;
    stamp++;
    mark[without] = stamp;
    let top = 0;
    stack[top++] = ns0[0];
    mark[ns0[0]] = stamp;
    let left = ns0.length - 1;
    while (top) {
      for (const n of near[stack[--top]])
        if (solid[n] && mark[n] !== stamp) {
          mark[n] = stamp;
          if (ns0.includes(n) && --left === 0) return true;
          stack[top++] = n;
        }
    }
    return false;
  };
  let best = new Uint8Array(solid);
  let bestN = list.length;
  for (let s = 0; s < STEPS; s++) {
    const T = 0.75 * Math.pow(0.18 / 0.75, s / STEPS);
    const from = list[(rand() * list.length) | 0];
    if (rand() < 0.5) {
      const [f, g] = spot[from];
      if (nf[f] > 1 && ns[g] > 1 && joined(from)) take(from);
    } else {
      const n = near[from][(rand() * near[from].length) | 0];
      if (!solid[n] && b.hull[n] && rand() < Math.exp(-1 / T)) add(n);
    }
    if (list.length < bestN) {
      bestN = list.length;
      best = new Uint8Array(solid);
    }
  }
  return best;
}

for (const pair of process.argv.slice(2)) {
  const [front, side] = pair.split(':');
  const b = makeBlock(front, side);
  if (holes(b, b.hull).total || pieces(b, b.hull).length !== 1) {
    console.error(`skip ${pair}: the block itself does not work`);
    continue;
  }
  const found = Array.from({ length: TRIES }, (_, t) => solve(b, 1000 + t * 7919));
  const ns = found.map(count);
  const best = found[ns.indexOf(Math.min(...ns))];
  if (process.env.SHOW) console.error(pair, 'block', count(b.hull), 'found', ns.join(' '));
  console.log(JSON.stringify({ front, side, best: count(best), form: pack(best) }));
}
