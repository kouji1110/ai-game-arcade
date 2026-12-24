import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import * as L from '../public/play/monkiri-gata/logic.js';

type Pt = [number, number];
type Crest = { id: string; name: string; n: number; off?: { d: number; at: number }; to: string; cuts: { line: unknown[]; keep: Pt }[] };
const crests = L.STAGES as unknown as Crest[];

/** Cuts a crest with a hand that shakes by `shake` (paper = 1), through the same steps as the game. */
function byHand(d: Crest, shake: number, seed = 5) {
  const rnd = L.mulberry(seed);
  const p = L.fold(d.n, d.off) as ReturnType<typeof L.fold> & { s?: number };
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
    expect(L.compare(want, L.fold(c.n, c.off)).score).toBeLessThan(40);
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
    for (const id of ['yuki', 'kiku', 'hanabi', 'suzu', 'kikko', 'haguruma', 'ichiban']) {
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

  it('keeps the first twelve where they were, and adds four after them', () => {
    expect(crests.map((c) => c.id).join()).toBe('hoshi,ume,kokoro,yotsuba,sakura,kuruma,yuki,neko,kiku,kagome,hanabi,bucho,suzu,kikko,haguruma,ichiban');
    // 型紙が刷るのは、まん中で折る紋だけ
    expect((L.CRESTS as unknown as Crest[]).every((c) => !c.off)).toBe(true);
  });

  it('gives the same 今日の紋 as before the new crests', () => {
    const got = ['2026-12-24', '2026-12-25', '2026-12-26', '2026-12-27', '2026-12-30', '2027-01-01', '2027-01-03', '2027-02-14', '2027-07-07', '2027-12-31'].map((day) => {
      const c = L.dailyCrest(day) as unknown as Crest;
      const cuts = c.cuts.map((q) => ({ line: L.lineOf(c.n, q.line) as Pt[], keep: L.polar(c.n, ...q.keep) as Pt }));
      return createHash('sha1').update(JSON.stringify([c.n, c.cuts, L.pack(c.n, cuts)])).update(Buffer.from(L.made(c).m)).digest('hex').slice(0, 12);
    });
    expect(got.join()).toBe('431a60efa2fe,16f2152b9261,f1941889966c,69c1be8d9981,55fc021cb35c,4ba818e069f7,8a6608035a22,a352c41a8506,cce19ac63225,b09606a06838');
  });

  describe('a sheet folded off centre', () => {
    const d = crests.find((c) => c.id === 'ichiban')!;
    const p = L.fold(d.n, d.off) as ReturnType<typeof L.fold> & { s?: number };

    it('has layers that stick out by different amounts, each ending on the round edge', () => {
      const [ax, ay] = L.apex(p) as Pt;
      const reaches = new Set<number>();
      for (let k = 0; k < 2 * d.n; k++) {
        const theta = p.angle * 0.3;
        const r = L.edge(p, k, theta) as number;
        reaches.add(Math.round(r * 1000));
        // そのふちの点を開いた紙の上にもどすと、丸の上にのる
        const phi = k % 2 ? (k + 1) * p.angle - theta : k * p.angle + theta;
        expect(Math.hypot(ax + (r / p.s!) * Math.sin(phi), ay - (r / p.s!) * Math.cos(phi))).toBeCloseTo(1, 6);
        const back = L.folded(p, ax + 0.5 * Math.sin(phi), ay - 0.5 * Math.cos(phi)) as { r: number; q: number };
        expect(back.q).toBeCloseTo(theta, 6);
        expect(back.r).toBeCloseTo(0.5 * p.s!, 6);
      }
      expect(reaches.size).toBeGreaterThan(5);
    });

    it('counts the pieces on the opened sheet, not on the folded one', () => {
      expect(L.hold(L.made(d))).toMatchObject({ whole: true, pieces: 1 });
      // かたほうの折り目を切りおとすと、ばらばら
      const q = L.made(d);
      const { label, parts } = L.cut(q, [L.polar(d.n, -0.2, 0.15), L.polar(d.n, 1.2, 0.15)] as Pt[]);
      L.keepOnly(q, label, L.partAt(q, label, parts, ...(L.polar(d.n, 0.6, 0.6) as Pt))!);
      expect(L.hold(q)).toMatchObject({ whole: false, pieces: 5 });
    });

    it('is kept and cut again with its fold where it was', () => {
      const cuts = d.cuts.map((q) => ({ line: L.lineOf(d.n, q.line) as Pt[], keep: L.polar(d.n, ...q.keep) as Pt }));
      const again = L.unpack(JSON.parse(JSON.stringify(L.pack(d.n, cuts, d.off))))!;
      expect((again as { off?: unknown }).off).toEqual(d.off);
      expect(L.compare(L.made(d), again).score).toBe(100);
      expect(L.unpack({ n: 5, o: [2, 0], c: [] })).toBeNull();
    });
  });
});
