#!/usr/bin/env node
// Usage: node scripts/norimaki-ways.mjs [id ...]
// のり巻きがこっちを見ている: where every ingredient has to lie so that the slice comes out like the sketch below (cm from the
// middle, y up). Prints the `way` for public/play/norimaki/stages.js; look at the picture before pasting it. A few seconds each.
import { LONG, THINGS, compare, roll, settle, spots } from '../public/play/norimaki/logic.js';

const E = (x, y) => [['me', -x, y], ['me', x, y]];
export const SKETCH = {
  chichi: { a: [...E(1.15, 0.85), ['kani', 0, -1.6]] },
  imouto: { a: [...E(0.8, 1.0), ['kani', 0, -1.1]] },
  baachan: { a: [...E(1.3, 0.8), ['kyuri', 0, -0.35], ['kani', 0, -1.7]] },
  bucho: { a: [...E(1.75, 0.3), ['kyuri', -0.45, -0.75], ['kyuri', 0.45, -0.75], ['horenso', 0, 1.9]] },
  ekicho: { a: [...E(1.05, 1.15), ['ume', 0, 0], ['kanpyo', -1.0, -1.2], ['kanpyo', 1.0, -1.2]] },
  hiyoko: { a: [...E(1.35, 0.7), ['tamago', 0, -0.9], ['denbu', -1.7, -0.7], ['denbu', 1.7, -0.7]] },
  ani: { a: [['konbu', 0, 2.0], ...E(1.1, 0.6), ['kani', 0, -1.6]] },
  tonakai: { a: [...E(1.1, 0.4), ['ume', 0, -1.2], ['kanpyo', -1.5, 1.7], ['kanpyo', 1.5, 1.7]] },
  mitsume: { a: [['me', -1.7, 0.4], ['me', 0, 1.3], ['me', 1.7, 0.4], ['kani', 0, -1.6]] },
  kocho: { a: [['mayu', -1.1, 1.85], ['mayu', 1.1, 1.85], ...E(1.05, 0.7), ['kyuri', 0, -0.4], ['kani', 0, -1.8]] },
  mogu: { a: [...E(1.15, 0.9), ['kani', -0.9, -1.4]], b: [...E(1.15, 0.9), ['kani', 0.9, -1.4]] },
  yoru: { a: [...E(1.75, 0.6), ['kani', 0, -1.7]], b: [...E(0.6, 1.3), ['kani', 0, -1.7]] },
  zura: { a: [['konbu', 0, 2.1], ...E(1.05, 0.6), ['kani', 0, -1.7]], b: [['konbu', 2.0, 0.7], ...E(1.05, 0.6), ['kani', 0, -1.7]] },
  neru: { a: [['neme', -1.05, 0.7], ['neme', 1.05, 0.7], ['denbu', -1.6, -0.9], ['denbu', 1.6, -0.9], ['kani', 0, -1.8]] },
  uinku: { a: [['me', -1.1, 0.75], ['neme', 1.1, 0.75], ['kyuri', 0, -0.3], ['kani', 0, -1.65]] },
  kyoro: { a: [['me', -2.0, 0.5], ['me', 0.1, 0.9], ['kani', -0.8, -1.5]], b: [['me', -0.1, 0.9], ['me', 2.0, 0.5], ['kani', 0.8, -1.5]] },
  oni: { a: [['kanpyo', -1.3, 1.9], ['kanpyo', 1.3, 1.9], ['mayu', -1.0, 1.3], ['mayu', 1.0, 1.3], ...E(1.0, 0.4), ['kani', 0, -1.6]] },
  ushiro: { a: [['konbu', 0, 1.9], ['konbu', -1.7, 0.3], ['konbu', 1.7, 0.3], ['ume', 0, 0.3]] },
};

function lot(seed) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
/** The best places for one picture. `near`: begin there (the other end of slanted bars stays close to the first). */
export function find(points, near, tries = 160) {
  const want = points.map(([id, x, y]) => ({ id, x, y }));
  const rnd = lot(11);
  const cost = (l) => {
    const c = compare(spots(roll(l)), want);
    // Without the last bit of rice being pressed: bars that leave the sheet or lie on each other are moved apart first.
    return c.sum + (near ? l.reduce((n, o, i) => n + 0.004 * (o.s - near[i].s) ** 2, 0) : 0);
  };
  let best = null;
  for (let t = 0; t < (near ? 24 : tries); t++) {
    let l = settle(want.map((w, i) => ({ id: w.id, s: near ? near[i].s + (rnd() - 0.5) * 3 : THINGS[w.id].w / 2 + rnd() * (LONG - THINGS[w.id].w) })));
    let c = cost(l);
    for (let step = 2; step > 0.04; step *= 0.72) for (let i = 0; i < l.length; i++) for (const d of [-step, step]) {
      const m = settle(l.map((o, k) => (k === i ? { ...o, s: o.s + d } : o)), i);
      const cm = cost(m);
      if (cm < c) { c = cm; l = m; }
    }
    if (!best || c < best.c) best = { c, l };
  }
  return best;
}

if (process.argv[1]?.endsWith('norimaki-ways.mjs')) {
  const ids = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(SKETCH);
  for (const id of ids) {
    const a = find(SKETCH[id].a);
    const b = SKETCH[id].b && find(SKETCH[id].b, a.l);
    const way = a.l.map((o, i) => [o.id, +o.s.toFixed(1), ...(b ? [+b.l[i].s.toFixed(1)] : [])]);
    console.log(`${id}: ${JSON.stringify(way).replaceAll('"', "'")}, // ${a.c.toFixed(2)}${b ? ` ${b.c.toFixed(2)}` : ''}`);
  }
}
