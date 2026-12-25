import { describe, expect, it } from 'vitest';
import { LEFT, SNAP, STAGES, TENT, W, begin, lengthOf, passed, strain, tick } from '../public/play/maigo-kakari/logic.js';
import { FLOW_SAY, HOME_SAY, KIND_SAY, SCARF_SAY } from '../public/play/maigo-kakari/words.js';

type G = any;
const go = (g: G, at: { x: number; y: number }, k = 1) => {
  const [dx, dy] = [at.x - g.you.x, at.y - g.you.y];
  const d = Math.hypot(dx, dy) || 1;
  return { x: (dx / d) * k, y: (dy / d) * k };
};
/** Walks straight to the nearest lost child and back to the tent with `most` of them; `careful` stops for a red hand. */
const walker = (most: number, careful: boolean) => (g: G) => {
  const near = g.lost.flat().sort((a: any, b: any) => Math.hypot(a.x - g.you.x, a.y - g.you.y) - Math.hypot(b.x - g.you.x, b.y - g.you.y))[0];
  const late = g.line.length > 0 && lengthOf(g.st) - g.t < Math.hypot(g.you.x - TENT.x, g.you.y - TENT.y) / 3 + 4;
  const s = careful ? strain(g) : 0;
  return go(g, g.line.length >= most || late || !near ? TENT : near, s > 0.55 ? 0 : s > 0.15 ? 0.55 : 1);
};
function play(n: number, seed: number, how: (g: G) => { x: number; y: number }, look?: (g: G) => void): G {
  const g: G = begin(n, seed);
  while (!g.over) {
    tick(g, 1 / 30, how(g));
    look?.(g);
    g.events.length = 0;
  }
  return g;
}
const mean = (n: number, how: (g: G) => { x: number; y: number }, of: (g: G) => number, seeds = 3) => Array.from({ length: seeds }, (_, i) => of(play(n, i + 1, how))).reduce((a, b) => a + b) / seeds;

describe('まいご、7人つれてます', () => {
  it('needs somebody who walks, and a line is worth more than one child at a time', () => {
    for (const n of [0, 4]) expect(passed(play(n, 1, () => ({ x: 0, y: 0 }))), STAGES[n].name).toBe(false);
    for (const n of [1, 5]) {
      const one = mean(n, walker(1, true), (g) => g.home);
      const some = mean(n, walker(4, true), (g) => g.home);
      expect(some, STAGES[n].name).toBeGreaterThan(one * 1.25);
      expect(some).toBeGreaterThanOrEqual(STAGES[n].need);
    }
  }, 20_000);

  it('tears a long line that crosses the crowd more often than a short one', () => {
    const torn = (most: number) => mean(3, walker(most, false), (g) => g.broke);
    expect(torn(8)).toBeGreaterThan(torn(2));
  }, 20_000);

  it('loses nobody: every child is in the line, lost, on the way into the tent, or home', () => {
    const g = play(4, 5, walker(5, false), (s) => {
      expect(s.line.length + s.lost.flat().length + s.going.length + s.home).toBe(s.made);
      expect(s.safe).toHaveLength(s.home);
      for (const k of [...s.line, ...s.lost.flat(), s.you]) {
        expect(Number.isFinite(k.x + k.y)).toBe(true);
        expect(k.x).toBeGreaterThan(LEFT - 1);
        expect(k.x).toBeLessThan(W - LEFT + 1);
      }
      for (const k of s.line) if (k.grace <= 0) expect(k.pull).toBeLessThanOrEqual(SNAP + 0.01);
    });
    expect(g.home).toBeGreaterThan(5);
  });

  it('stops everybody at midnight, except the one who leads the children', () => {
    const g: G = begin(5, 2);
    let bell = 0;
    while (!g.over) {
      tick(g, 1 / 30, g.frozen ? { x: 0, y: -1 } : { x: 0, y: 0 });
      bell += g.events.splice(0).filter((e: any) => e.type === 'midnight').length;
      // (a crying child still has room made for it)
      const calm = g.folk.filter((p: any) => g.lost.flat().every((k: any) => Math.hypot(k.x - p.x, k.y - p.y) > 3));
      if (g.t > STAGES[5].time + 2) expect(Math.max(...calm.map((p: any) => Math.hypot(p.vx, p.vy)))).toBeLessThan(0.1);
    }
    expect(bell).toBe(1);
    expect(g.you.y).toBeLessThan(12);
  });

  it('keeps twins together, and lets a sleepy child fall asleep only while the line stands still', () => {
    const g: G = begin(3, 1);
    expect(g.lost[0].map((k: any) => k.kind)).toEqual(['futago', 'futago']);
    const naps = (go: (t: number) => { x: number; y: number }) => {
      const s: G = begin(4, 1);
      s.folk = s.folk.slice(-1);
      const kid = s.lost.flat().find((k: any) => k.kind === 'nemui');
      s.lost = [];
      s.line = [Object.assign(kid, { x: s.you.x, y: s.you.y - 1 })];
      s.you.y -= 6;
      kid.y = s.you.y - 1;
      let n = 0;
      for (let i = 0; i < 120; i++) tick(s, 1 / 30, go(i / 30)), (n += s.events.splice(0).filter((e: any) => e.type === 'nap').length);
      return n;
    };
    expect(naps(() => ({ x: 0, y: 0 }))).toBeGreaterThan(0);
    expect(naps((t) => ({ x: 0, y: t % 2 < 1 ? -1 : 1 }))).toBe(0);
  });

  it('has a word for every habit, every stream and every hour', () => {
    const kinds = new Set(STAGES.flatMap((s) => s.kinds));
    for (const k of kinds) if (k !== 'futsu') expect(KIND_SAY[k as keyof typeof KIND_SAY]).toBeTruthy();
    for (const s of STAGES) if (s.flow !== 'sparse') expect(FLOW_SAY[s.flow as keyof typeof FLOW_SAY]).toBeTruthy();
    expect([HOME_SAY.length, SCARF_SAY.length]).toEqual([STAGES.length, STAGES.length]);
    // in every round somebody in the same scarf walks about, once
    for (const n of STAGES.keys()) expect(begin(n, 9).folk.filter((p: any) => p.mother)).toHaveLength(1);
  });
});
