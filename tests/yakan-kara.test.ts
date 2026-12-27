import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

/** The page says there is one single line in this picture. So there must be. */
type Pen = { xs: number[]; ys: number[]; papers: { color: string; pts?: number[] }[]; from(x: number): Pen };
type Kit = { Pen: new (x: number, y: number) => Pen; STOPS: [string, (p: Pen, v: number) => number, string][] };
const box: { HITOFUDE?: Kit } = {};
for (const file of ['pen.js', 'land.js']) new Function('globalThis', readFileSync(`public/art/yakan-kara/${file}`, 'utf8'))(box);
const { Pen, STOPS } = box.HITOFUDE!;

describe('やかんから、やかんまで', () => {
  it.each([0, 1, 2])('is one line that is never lifted (journey %i)', (v) => {
    const pen = new Pen(-80, 330);
    let edge = 0;
    for (const [, draw] of [...STOPS, ...STOPS]) {
      pen.from(edge);
      edge += draw(pen, v);
      // every place hands the line over near its own edge
      expect(Math.abs(pen.xs.at(-1)! - edge)).toBeLessThan(130);
    }
    const step = pen.xs.map((x, i) => (i ? Math.hypot(x - pen.xs[i - 1]!, pen.ys[i]! - pen.ys[i - 1]!) : 0));
    expect(step.every(Number.isFinite)).toBe(true);
    expect(Math.max(...step)).toBeLessThan(26);
    expect(Math.min(...pen.ys)).toBeGreaterThan(60);
    expect(Math.max(...pen.ys)).toBeLessThan(840);
  });
  it('goes from steam to the sea, snow, river water and electricity', () => {
    expect([...new Set(STOPS.map(([, , word]) => word))]).toEqual(['電気', '湯気', '海の水', '雪', '川の水']);
  });
});
