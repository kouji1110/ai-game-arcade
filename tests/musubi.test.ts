import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { KNOTS, knotCode, knotOf, knotPath, ropeText } from '../src/lib/zukan/musubi';
import { SCENES } from '../src/lib/zukan/musubi-scenes';
import { crossings, isPlain, jones, lengthOf, overUnder, word, writhe } from '../src/lib/zukan/himo/knot';
import { LAY, draw, sheetOf, smooth, type Line } from '../src/lib/zukan/himo/draw';
import { WIDE, between, open, pack, swung, unpack, type Kept } from '../src/lib/zukan/himo/sheet';
import { HEAD, STAGES, START, head, logline, piece, quipu, type Cords, type Cut, type Data } from '../src/lib/zukan/himo/stage';
import { Rope, type P3 } from '../src/lib/zukan/himo/pull';
import { lying, toss, verdict } from '../src/lib/zukan/himo/shake';
import long from '../src/data/musubi/long.json';

const json = <T>(name: string) => JSON.parse(readFileSync(`src/data/musubi/${name}.json`, 'utf8')) as T;
const frames = (name: string) => open(json<Kept>(name)).frames.map((f) => f.p);
const kinds = (name: string) => [...new Set(frames(name).map((p) => word(jones(crossings(p)))))];
const cords = json<Cords[]>('cords');
const RIGHT = '1:1 3:1 4:-1';
const LEFT = '-4:-1 -3:1 -1:1';
type Poly = Map<number, number>;
const read = (w: string): Poly => new Map(w.split(' ').map((s) => s.split(':').map(Number) as [number, number]));
const times = (a: Poly, b: Poly): Poly => {
  const out: Poly = new Map();
  for (const [i, x] of a) for (const [j, y] of b) out.set(i + j, (out.get(i + j) ?? 0) + x * y);
  return new Map([...out].filter(([, v]) => v));
};
/** The knot of two strands twisted 2n+1 times (n = 1: 三葉), left-handed: t⁻ⁿ (1 − t⁻³ … ) in full. */
const twisted = (n: number) => {
  const v: Poly = new Map([[-n, 1]]);
  for (let k = 2; k <= 2 * n + 1; k++) v.set(-n - k, k % 2 ? -1 : 1);
  return word(v);
};
const dataOf = ({ main, other, cords: c, cut }: (typeof STAGES)[string]['needs']): Data => ({ ...(main && { main: open(json<Kept>(main)) }), ...(other && { other: open(json<Kept>(other)) }), ...(c && { cords }), ...(cut && { cut: json<Cut>('gordian-cut') }) });

describe('マニアック図鑑 第4巻「結び目」', () => {
  it('has a sheet of rope, a ground, pictures and sources for every knot', () => {
    expect(KNOTS.length).toBe(14);
    for (const k of [STAGES, SCENES]) expect(Object.keys(k).toSorted()).toEqual(KNOTS.map((i) => i.slug).toSorted());
    for (const k of KNOTS) {
      for (const kind of ['webp', 'jpg']) expect(existsSync(`public/zukan/musubi/${k.slug}.${kind}`), `${k.slug}: node scripts/musubi-thumbs.mjs`).toBe(true);
      for (const s of [k.source, ...(k.more ?? [])]) expect(s.url).toMatch(/^https:\/\//);
      expect(k.drawn.length).toBeGreaterThan(20);
      expect(k.act || k.grip || k.slug === 'kiipu', k.slug).toBeTruthy();
      expect(long[k.slug as keyof typeof long]![0]).toBeGreaterThan(10);
      expect(knotOf(k.slug)).toBe(k);
      // The nails and the grip are where the rope is
      const { yb, high, nails } = STAGES[k.slug]!;
      if (k.grip) expect(yb).toBeGreaterThan(5);
      for (const [x, y] of nails) expect(x > 0 && x < WIDE && y > 0 && y < high).toBe(true);
    }
    expect([knotCode(KNOTS[1]!), knotPath('/', 'awaji')]).toEqual(['H-02', '/zukan/musubi/awaji/']);
    expect([ropeText(44.1), ropeText(400)]).toEqual(['35cm', '3.2m']);
  });

  it('knows a knot from a plain rope, and right from left', () => {
    const torus = (q: number, hand: number) => Array.from({ length: 401 }, (_, i) => (i / 400) * Math.PI * 2 * 0.985 + 0.02).flatMap((t) => [(3 + Math.cos(q * t)) * Math.cos(2 * t), (3 + Math.cos(q * t)) * Math.sin(2 * t), hand * Math.sin(q * t)]);
    expect(word(jones(crossings(torus(3, 1))))).toBe(RIGHT);
    expect(word(jones(crossings(torus(3, -1))))).toBe(LEFT);
    expect(writhe(crossings(torus(5, 1)))).toBe(5);
    expect(word(jones(crossings(torus(5, -1))))).toBe(twisted(2));
    expect(isPlain(crossings([0, 0, 0, 1, 0, 0, 2, 1, 0]))).toBe(true);
    expect(lengthOf([0, 0, 0, 3, 4, 0])).toBe(5);
  });

  it('ties 蝶結び, 本結び and たて結び as they are: pulled out, a bow leaves the first half', () => {
    expect(kinds('bow')).toEqual([RIGHT]);
    const [first, last] = [frames('bow')[0]!, frames('bow').at(-1)!];
    expect(lengthOf(first)).toBeGreaterThan(90);
    expect(lengthOf(last)).toBeLessThan(35);
    // 本結び: one right, one left. たて結び: twice the same. They are not each other, however they are moved
    expect(kinds('reef')).toEqual([word(new Map([...times(read(RIGHT), read(LEFT))].toSorted((a, b) => a[0] - b[0])))]);
    expect(kinds('granny')).toEqual([word(times(read(RIGHT), read(RIGHT)))]);
  });

  it('ties もやい結び round its post, and the loop stays as large as it is', () => {
    expect(kinds('bowline')).toHaveLength(1);
    expect(kinds('bowline')[0]).not.toBe('0:1');
    const { posts, frames: f } = open(json<Kept>('bowline'));
    const [x, y, r] = posts[0]!;
    for (const { p } of f) for (let i = 0; i < p.length; i += 3) expect(Math.hypot(p[i]! - x, p[i + 1]! - y)).toBeGreaterThan(r + 0.3);
  });

  it('weaves あわじ結び over and under by turns, seven times', () => {
    const list = crossings(frames('awaji')[0]!);
    expect(list).toHaveLength(7);
    expect(overUnder(list)).toMatch(/^(ou){7}$|^(uo){7}$/);
    expect(kinds('awaji')).toHaveLength(1);
  });

  it('shows 口 in front and 十 behind on 叶結び', () => {
    const p = frames('kanou').at(-1)!;
    // The middle of the square: round it all four sides pass in front, in it nothing does
    const list = crossings(p).filter((c) => Math.hypot(c.x - 8, c.y - 7.4) < 1);
    expect(list).toHaveLength(1);
    let front = -9;
    for (let i = 0; i < p.length; i += 3) if (Math.hypot(p[i]! - list[0]!.x, p[i + 1]! - list[0]!.y) < 0.6) front = Math.max(front, p[i + 2]!);
    let sides = 0;
    for (let i = 0; i < p.length; i += 3) if (p[i + 2]! > front + 0.5 && Math.hypot(p[i]! - 8, p[i + 1]! - 7.4) < 2.6) sides++;
    expect(sides).toBeGreaterThan(6);
    expect(front).toBeLessThan(0.3);
  });

  it('never ties くさり編み at all, and it comes out straight', () => {
    expect(kinds('chain')).toEqual(['0:1']);
    expect(crossings(frames('chain')[0]!).length).toBeGreaterThan(8);
    expect(lengthOf(frames('chain').at(-1)!)).toBeLessThan(11.8);
  });

  it('keeps the right 三葉 right from every side; only the mirror makes it left', () => {
    const p = frames('three')[2]!;
    for (const a of [0, 0.4, 1.1, 2.2, Math.PI, 4.4, 5.9]) {
      const q = p.map((_, i) => (i % 3 === 0 ? p[i]! : i % 3 === 1 ? (p[i]! - 6.6) * Math.cos(a) - p[i + 1]! * Math.sin(a) : p[i]! * Math.cos(a) + (p[i - 1]! - 6.6) * Math.sin(a)));
      expect(word(jones(crossings(q))), `turned ${a}`).toBe(RIGHT);
    }
    expect(word(jones(crossings(p.map((v, i) => (i % 3 === 2 ? -v : v)))))).toBe(LEFT);
    expect(kinds('three')).toEqual([RIGHT]);
  });

  it('undoes it at one single place, as the enzyme does', () => {
    const [a, b] = [crossings(frames('three')[0]!), crossings(frames('passed')[0]!)];
    expect([a.length, b.length]).toEqual([3, 3]);
    expect(a.filter((c, i) => c.over !== b[i]!.over)).toHaveLength(1);
    expect(kinds('passed')).toEqual(['0:1']);
    expect(lengthOf(frames('passed').at(-1)!)).toBeLessThan(11.8);
  });

  it('counts with the knots of the Incas', () => {
    for (const { n, p } of cords) expect(word(jones(crossings(unpack(p)))), `${n}`).toBe(n === 1 ? RIGHT : n === 10 ? '-2:1 -1:-1 0:1 1:-1 2:1' : twisted(n));
    const all = (n: number) => jones(crossings(quipu(cords, n).flat()));
    const three = read(RIGHT);
    expect(word(all(0))).toBe('0:1');
    expect(word(all(20))).toBe(word(times(three, three)));
    // Rows that go left are turned round, not mirrored
    const sorted = (v: Poly) => word(new Map([...v].toSorted((x, y) => x[0] - y[0])));
    expect(sorted(all(43))).toBe(sorted(times(times(times(three, three), times(three, three)), read(twisted(3)))));
    expect(sorted(all(1))).toBe('-2:1 -1:-1 0:1 1:-1 2:1');
  });

  it('gives ゴルディアス seventeen crossings and no way out but the cut', () => {
    expect(crossings(frames('gordian')[0]!)).toHaveLength(17);
    expect(kinds('gordian')).toHaveLength(1);
    expect(isPlain(crossings(frames('gordian')[0]!))).toBe(false);
    const cut = json<Cut>('gordian-cut');
    const [left, right] = cut.frames.at(-1)!.map((f) => unpack(f));
    // The two halves hang from their nails and no longer touch
    expect(Math.max(...[...left!].filter((_, i) => i % 3 === 0))).toBeLessThan(Math.min(...[...right!].filter((_, i) => i % 3 === 0)));
  });

  it('never lets a rope into itself while it is pulled', () => {
    for (const name of ['bow', 'reef', 'granny', 'bowline', 'awaji', 'kanou', 'chain', 'three', 'passed', 'gordian'])
      for (const p of frames(name)) {
        const line = smooth(p, 4);
        let near = 9;
        for (let i = 0; i < line.n; i += 3) for (let j = i + 3; j < line.n; j += 3) if (line.s[j]! - line.s[i]! > 1.9) near = Math.min(near, Math.hypot(line.p[i * 3]! - line.p[j * 3]!, line.p[i * 3 + 1]! - line.p[j * 3 + 1]!, line.p[i * 3 + 2]! - line.p[j * 3 + 2]!));
        expect(near, name).toBeGreaterThan(0.8);
      }
  });

  it('knots a shaken cord about as often as in the box, and pulling tells the same as the sum', () => {
    let seed = 3;
    const rnd = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
    expect(verdict(lying([], 3, 7.6)).knot).toBe(false);
    let knots = 0;
    let checked = 0;
    for (let i = 0; i < 90; i++) {
      const points = lying(toss(2 + Math.floor(rnd() * 4), rnd), 3, 7.6);
      const { knot } = verdict(points);
      if (knot) knots++;
      if (i > 2) continue;
      const rope = new Rope(points, { yc: 3, h: 0.45 });
      rope.settle(60);
      const now = verdict(rope.shot().points).knot;
      while (rope.haul(0.1, 18) && rope.shot().length > 11.5);
      expect(rope.shot().length < 12.2).toBe(!now);
      checked++;
    }
    expect(knots / 90).toBeGreaterThan(0.35);
    expect(knots / 90).toBeLessThan(0.7);
    expect(checked).toBe(3);
    expect(verdict([[0, 0, 0], [1, 0, 0]] as P3[])).toMatchObject({ knot: false, name: '' });
  }, 30_000);

  it('is one rope from the top of the page to the bottom: no seam between two sheets', () => {
    const turn = (line: Line, i: number) => {
      const x = (line.s[i]! + swung({ p: line.p.slice(0, (i + 2) * 3), s: line.s, n: i + 2 })) / LAY;
      return Math.abs(x - Math.round(x));
    };
    for (const [slug, stage] of Object.entries(STAGES)) {
      const line = stage.lines(START, dataOf(stage.needs), 30)[0]!;
      let i = 0;
      while (line.p[i * 3 + 1]! < 0) i++;
      expect(line.p[i * 3], slug).toBeCloseTo(1.2, 2);
      expect(turn(line, i), `${slug}, above`).toBeLessThan(0.03);
      if (slug === 'hashi') continue;
      let j = line.n - 1;
      while (line.p[j * 3 + 1]! > stage.high) j--;
      expect(line.p[j * 3], slug).toBeCloseTo(1.2, 2);
      expect(turn(line, j), `${slug}, below`).toBeLessThan(0.03);
    }
    const top = head(30)[0]!;
    let j = top.n - 1;
    while (top.p[j * 3 + 1]! > HEAD.high) j--;
    expect(turn(top, j)).toBeLessThan(0.03);
    expect(piece(20, LAY)[0]!.s.at(-1)! - piece(20, LAY)[0]!.s[0]!).toBeGreaterThan(LAY);
    expect(logline(cords, 20)[0]!.n).toBeGreaterThan(100);
  });

  it('shows what is higher, whichever is drawn first', () => {
    const bar = (z: number, of: 0 | 1, way: 'x' | 'y'): Line => ({ ...smooth(way === 'x' ? [0, 2, z, 2, 2, z, 4, 2, z] : [2, 0, z, 2, 2, z, 2, 4, z], 20), one: { of, thick: 1 } });
    const sheet = sheetOf(80, 80);
    for (const [low, high] of [[0, 1], [1, 0]] as const)
      for (const turned of [false, true]) {
        const lines = [bar(-0.6, low, 'x'), bar(0.6, high, 'y')];
        draw(sheet, turned ? lines.toReversed() : lines, { scale: 20 });
        expect(sheet.mat[40 * 80 + 40]).toBe(high);
        expect(sheet.rgba[(40 * 80 + 40) * 4 + 3]).toBe(255);
        expect(sheet.rgba[(4 * 80 + 4) * 4 + 3]).toBe(0);
      }
    // Turned over, it is the other one
    draw(sheet, [bar(-0.6, 0, 'x'), bar(0.6, 1, 'y')], { scale: 20, turn: 0, cy: 2 });
    expect(Math.max(...sheet.shade)).toBeGreaterThan(40);
  });

  it('draws every sheet in every state', () => {
    for (const [slug, stage] of Object.entries(STAGES)) {
      const data = dataOf(stage.needs);
      const sheet = sheetOf(16 * 8, Math.round(stage.high * 8));
      for (const s of [{ t: 0.5 }, { t: 1, on: 1 }, { on: 0.55, n: 79 }]) {
        const now = { ...START, ...s };
        const lines = stage.lines(now, data, 8);
        for (const l of lines) expect(l.p.every(Number.isFinite) && l.s.every(Number.isFinite), slug).toBe(true);
        draw(sheet, lines, { scale: 8, cy: stage.yc, turn: stage.turn?.(now) ?? 0 });
        expect(sheet.z.some((z) => z > -9)).toBe(true);
      }
    }
  });

  it('keeps the rope small', () => {
    const p: P3[] = [[2.4, 3, 0], [3.01, 3.2, -0.4], [2.62, 3.71, 0.38]];
    expect([...unpack(pack(p))].map((v) => +v.toFixed(2))).toEqual([2.4, 3, 0, 3.02, 3.2, -0.4, 2.62, 3.72, 0.38]);
    expect(() => pack([[0, 0, 0], [3, 0, 0]])).toThrow();
    const f = open(json<Kept>('three'));
    expect(between(f, 0).p).toEqual(f.frames[0]!.p);
    expect(between(f, 0.5).length).toBeLessThan(f.frames[0]!.length);
  });

  it('says only numbers that are so', () => {
    // 14.4 m in 28 seconds is one sea mile an hour
    expect((14.4 / 28) * 3600).toBeCloseTo(1852, -1);
    expect(knotOf('mitsuba')!.facts.map(([, v]) => v)).toEqual(['1種類', '1種類', '2種類', '3種類', '7種類', '165種類', '2億9413万458種類']);
  });

  it('draws nothing before somebody pulls or scrolls, and leaves every swipe to the page', () => {
    const script = readFileSync('src/scripts/zukan/rope.ts', 'utf8');
    // The drawing itself comes only when it is asked for, and never through WebGL
    expect(script).not.toMatch(/^import (?!type).*himo/m);
    expect(script.match(/getContext\('[^']+'\)/g)).toEqual(["getContext('2d')", "getContext('2d')"]);
    const css = readFileSync('src/styles/zukan-musubi.css', 'utf8');
    expect(css.match(/touch-action:[^;]+/g)).toEqual(['touch-action: pan-y']);
    expect(css).toMatch(/\.mu-grip \{[^}]*height: 48px[^}]*touch-action: pan-y/);
  });
});
