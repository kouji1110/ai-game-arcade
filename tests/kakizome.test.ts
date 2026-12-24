import { describe, expect, it } from 'vitest';
import { Brush, Paper, SHEETS } from '../src/lib/kakizome/ink';
import { LONGEST, pack, thin, unpack, type Stroke } from '../src/lib/kakizome/code';
import { GUIDES, RED, report, verdict } from '../src/lib/kakizome/marks';
import { Player } from '../src/lib/kakizome/play';
import { MIRAI } from '../src/lib/kakizome/sample';

/** A line drawn in `t` sixtieths, after `stand` sixtieths on the spot. */
const line = (x0: number, y0: number, x1: number, y1: number, t: number, more: Partial<Stroke> & { stand?: number } = {}): Stroke => {
  const { stand = 0, ...rest } = more;
  const points = Array.from({ length: stand + t + 1 }, (_, k) => {
    const f = Math.max(0, k - stand) / t;
    return { t: k, x: x0 + (x1 - x0) * f, y: y0 + (y1 - y0) * f };
  });
  return { brush: 0, dip: true, wait: 0, points, ...rest };
};
const area = (p: Paper): number => {
  let n = 0;
  for (let i = 0; i < p.w * p.h; i++) if (p.black(i) > 0.12) n++;
  return n;
};
const dot = (ticks: number): number => area(new Player({ sheet: 0, strokes: [line(300, 300, 301, 300, ticks)] }).finish(6));

describe('迷うとにじむ書き初め', () => {
  it('spreads farther the longer the brush stands still', () => {
    const [short, second, long] = [dot(12), dot(60), dot(300)];
    expect(second!).toBeGreaterThan(short! * 1.25);
    expect(long!).toBeGreaterThan(second! * 1.25);
  });

  it('leaves a thinner line behind a quick hand, and paper showing behind a dry brush', () => {
    const slow = area(new Player({ sheet: 0, strokes: [line(80, 300, 560, 300, 120)] }).finish(4));
    const quick = area(new Player({ sheet: 0, strokes: [line(80, 300, 560, 300, 24)] }).finish(4));
    expect(quick).toBeLessThan(slow * 0.85);
    const paper = new Paper(SHEETS[0]!);
    const brush = new Brush(paper, 0);
    brush.ink = 0.2;
    brush.press(80, 300);
    for (let k = 0; k <= 40; k++) brush.move(80 + k * 12, 300);
    let white = 0;
    for (let x = 200; x < 480; x++) for (let y = 296; y < 306; y++) if (paper.black(y * paper.w + x) < 0.2) white++;
    expect(white).toBeGreaterThan(2800 * 0.1);
  });

  it('writes the same sheet again from a link, stop for stop', () => {
    const first = unpack(MIRAI)!;
    expect(first.strokes).toHaveLength(12);
    expect(pack(first)).toBe(MIRAI);
    // Half of it is enough to see that nothing is left to chance.
    const half = { ...first, strokes: first.strokes.slice(0, 3) };
    const sheets = [half, half].map((w) => new Player(w).finish(1).set);
    expect(sheets[0]!.every((v, i) => v === sheets[1]![i])).toBe(true);
  });

  it('keeps places within a few units and times exactly when it leaves points out', () => {
    const s = line(100, 100, 400, 300, 50, { stand: 40, wait: 600 });
    const kept = unpack(pack({ sheet: 1, strokes: [s, { ...s, brush: 1, dip: false }] })!)!;
    expect(kept.sheet).toBe(1);
    expect(kept.strokes[1]).toMatchObject({ brush: 1, dip: false, wait: 600 });
    expect(kept.strokes[0]!.points.length).toBeLessThan(6);
    expect(kept.strokes[0]!.points.at(-1)).toEqual({ t: 90, x: 400, y: 300 });
    expect(thin(s.points, 1).some((p) => Math.abs(p.t - 40) <= 2)).toBe(true);
  });

  it('refuses links that are cut short, changed or made up', () => {
    expect(unpack(MIRAI.slice(0, -5))).toBeNull();
    expect(unpack(MIRAI.replace('K', 'L'))).toBeNull();
    expect(unpack('')).toBeNull();
    expect(unpack('a'.repeat(LONGEST + 1))).toBeNull();
    expect(unpack('<img src=x>')).toBeNull();
  });

  it('marks in red only what happened', () => {
    const calm = report({ sheet: 0, strokes: [line(150, 200, 480, 190, 60), line(320, 90, 320, 420, 60, { wait: 30 })] });
    expect(calm.marks).toEqual([]);
    expect(calm.sure).toBe(true);
    expect(report({ sheet: 0, strokes: [line(150, 200, 480, 190, 60), line(320, 500, 320, 800, 60, { wait: 720 })] }).marks, 'fetching ink').toEqual([]);
    const unsure = report({ sheet: 0, strokes: [line(150, 200, 480, 190, 60, { stand: 90 }), line(320, 500, 320, 800, 60, { wait: 720, dip: false }), line(320, 520, 320, 780, 60, { wait: 20 })] });
    expect(unsure.marks.map((m) => m.kind).sort()).toEqual(['stop', 'twice', 'wait']);
    expect(unsure.marks.find((m) => m.kind === 'stop')!.text).toMatch(/^1\.[56]秒まよった$/);
    expect(unsure.marks.find((m) => m.kind === 'wait')!.text).toBe('書く前に12秒');
    for (const m of unsure.marks) for (const c of m.text) expect(RED).toContain(c);
    expect(verdict(calm, GUIDES[0])).toContain('本当は12画');
  });
});
