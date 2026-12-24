import { describe, expect, it } from 'vitest';
import * as L from '../public/play/monkiri-gata/logic.js';

type Pt = [number, number];
type Crest = { id: string; name: string; n: number; to: string; cuts: { line: unknown[]; keep: Pt }[] };
const crests = L.CRESTS as unknown as Crest[];

/** Cuts a crest with a hand that shakes by `shake` (paper = 1), through the same steps as the game. */
function byHand(d: Crest, shake: number, seed = 5) {
  const rnd = L.mulberry(seed);
  const p = L.fold(d.n);
  for (const c of d.cuts) {
    const way = L.lineOf(d.n, c.line) as Pt[];
    const raw: Pt[] = [];
    for (let i = 1; i < way.length; i++)
      for (let f = 0; f < 8; f++) raw.push([0, 1].map((k) => way[i - 1]![k]! + ((way[i]![k]! - way[i - 1]![k]!) * f) / 8 + (rnd() - 0.5) * 2 * shake) as Pt);
    raw.push(way[way.length - 1]!);
    const { label, parts } = L.cut(p, L.reach(p, L.tidy(raw)));
    const [x, y] = L.polar(d.n, ...c.keep) as Pt;
    L.keepOnly(p, label, L.partAt(p, label, parts, x, y) ?? parts[0]!.id);
  }
  return p;
}

describe('紋切り型', () => {
  it('folds a round sheet into a fan of the right size', () => {
    for (const n of [1, 2, 3, 5, 8]) expect(L.area(L.fold(n).m) / L.RES ** 2).toBeCloseTo(Math.PI / n / 2, 1);
  });

  it('makes a five-pointed star with one straight cut', () => {
    const star = crests[0]!;
    expect(star.cuts).toHaveLength(1);
    expect(star.cuts[0]!.line).toHaveLength(2);
    expect(L.hold(L.made(star)).whole).toBe(true);
  });

  it.each(crests.map((c) => [c.name, c] as const))('%s holds together and can be cut by an ordinary hand', (_, c) => {
    const want = L.made(c);
    expect(L.hold(want).whole).toBe(true);
    expect(L.compare(want, want).score).toBe(100);
    expect(L.compare(want, L.fold(c.n)).score).toBeLessThan(40);
    expect(L.compare(want, byHand(c, 0.006)).score).toBeGreaterThanOrEqual(85);
  });

  it('takes the mirrored cut as the same crest, because it only turns it', () => {
    const c = crests.find((d) => d.id === 'yuki')!;
    const want = L.made(c);
    const flip = (v: unknown[]): unknown[] => (v[0] === 'q' ? ['q', v[1], 1 - (v[2] as number), v[3], 1 - (v[4] as number)] : [v[0], 1 - (v[1] as number)]);
    const got = L.made({ ...c, cuts: c.cuts.map((q) => ({ line: q.line.map((v) => flip(v as unknown[])), keep: flip(q.keep) as Pt })) });
    expect(L.compare(want, got)).toMatchObject({ score: 100, turned: true });
  });

  it('is not done while a window is missing, however small', () => {
    for (const id of ['yuki', 'kiku', 'hanabi']) {
      const c = crests.find((d) => d.id === id)!;
      const got = L.compare(L.made(c), L.made({ ...c, cuts: c.cuts.slice(0, -1) }));
      expect(got.score, id).toBeLessThan(L.PASS);
      expect(got.gap, id).toBe(-1);
    }
  });

  it('falls apart when a fold is cut away', () => {
    const p = L.fold(5);
    const { label, parts } = L.cut(p, [L.polar(5, 0.05, 5.5), L.polar(5, 1.1, 0.5)] as Pt[]);
    const left = parts.find((q: { id: number }) => L.partAt(p, label, parts, ...(L.polar(5, 0.8, 0.1) as Pt)) === q.id)!;
    L.keepOnly(p, label, left.id);
    expect(L.hold(p)).toMatchObject({ whole: false });
  });

  it('gives every day a crest that holds, and a different one from the day before', () => {
    let last = '';
    for (let i = 0; i < 40; i++) {
      const day = new Date(Date.UTC(2026, 11, 24 + i)).toISOString().slice(0, 10);
      const c = L.dailyCrest(day) as unknown as Crest;
      expect(c.id, day).toBe('kyou');
      const p = L.made(c);
      expect(L.hold(p).whole, day).toBe(true);
      const now = JSON.stringify(c.cuts);
      expect(now).not.toBe(last);
      last = now;
    }
  });

  it('keeps a cut crest in a few numbers and cuts it again from them', () => {
    const c = crests.find((d) => d.id === 'kiku')!;
    const cuts = c.cuts.map((q) => ({ line: L.lineOf(c.n, q.line) as Pt[], keep: L.polar(c.n, ...q.keep) as Pt }));
    expect(L.compare(L.made(c), L.unpack(JSON.parse(JSON.stringify(L.pack(c.n, cuts))))!).score).toBe(100);
    expect(L.unpack({ n: 7, c: [] })).toBeNull();
    expect(L.unpack({ n: 5, c: [{ l: ['x'], k: [0, 0] }] })).toBeNull();
  });
});
