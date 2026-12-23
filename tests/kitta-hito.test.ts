import { describe, expect, it } from 'vitest';
import { DAILY, MORE, STAGES } from '../public/play/kitta-hito/cakes.js';
import { FACES } from '../public/play/kitta-hito/draw.js';
import { CAKES, PEOPLE, THIN, WHOLE, area, cutAll, dailyOf, lineOf, look, outline, play, serve, split, stars } from '../public/play/kitta-hito/logic.js';

type Cake = { shape: string; berries: number[][]; plate: number[] | null; seat?: number; who: string[]; best: number; cuts: [number, number][] };
const ALL = [...STAGES, ...DAILY, ...MORE] as Cake[];
const plain = { shape: 'shikaku', berries: [[-80, 0], [80, 0]], plate: null, who: [] as string[] };

describe('ケーキを切る', () => {
  it('loses no cake to the knife, whatever the shape and the line', () => {
    for (const shape of Object.keys(CAKES)) {
      const whole = outline(shape);
      for (let i = 0; i < 60; i++) {
        const parts = split(whole, { a: i * 7.3, d: ((i * 37) % 280) - 140 });
        expect(parts.every((p: number[][]) => area(p) > 0), shape).toBe(true);
        expect(parts.reduce((n: number, p: number[][]) => n + area(p), 0), shape).toBeCloseTo(area(whole), 3);
      }
    }
  });

  it('makes three pieces of a crescent with one cut', () => {
    expect(split(outline('tsuki'), { a: 90, d: 40 })).toHaveLength(3);
  });

  it('refuses a miss, a sliver and one piece too many', () => {
    const one = [look(outline('shikaku'), plain)];
    expect(cutAll(one, { a: 0, d: 170 }, plain, 2).why).toBe('miss');
    expect(cutAll(one, { a: 0, d: 122 }, plain, 2).why).toBe('thin');
    const two = cutAll(one, { a: 0, d: 0 }, plain, 3).pieces;
    expect(two.map((p: { g: number }) => p.g)).toEqual([expect.closeTo(WHOLE / 2, 3), expect.closeTo(WHOLE / 2, 3)]);
    expect(cutAll(two, { a: 90, d: 0 }, plain, 3).why).toBe('many');
  });

  it('shares a cut strawberry between its two pieces', () => {
    const [a, b] = cutAll([look(outline('shikaku'), plain)], lineOf(-80, -100, -80, 100), plain, 2).pieces;
    expect(a.berries + b.berries).toBeCloseTo(2, 0);
    expect(Math.min(a.berries, b.berries)).toBeGreaterThan(0.3);
  });
});

describe('みんなの選び方', () => {
  const p = (g: number, berries = 0, plate = 0, angle = 90, far = 0) => ({ g, berries, plate, angle, far });
  it('takes what each person says they take', () => {
    const list = [p(100, 3, 0, 80, 5), p(300, 0, 0, 60, 9), p(200, 1, 1, 20, 7)];
    const first = (id: string) => serve(list, [id]).taken[0].g;
    expect(Object.fromEntries(Object.keys(PEOPLE).map((id) => [id, first(id)]))).toEqual({ chichi: 300, jii: 100, ane: 100, otouto: 200, baa: 300, ren: 200, imouto: 200, bucho: 100 });
    expect(serve(list, ['chichi', 'jii']).mine.g).toBe(200);
  });
  it('has a face for everybody', () => {
    for (const id of [...Object.keys(PEOPLE), 'you']) expect((FACES as Record<string, string>)[id], id).toMatch(/^</);
  });
});

describe('用意したケーキ', () => {
  it('can be cut the way the AI did, for the weight it says', () => {
    for (const c of ALL) {
      const g = play(c, c.cuts.map(([a, d]) => ({ a, d })));
      expect(Math.abs(g - c.best), `${c.shape} ${c.who}`).toBeLessThan(3);
      expect(stars(g, c)).toBe(3);
      expect(c.best).toBeGreaterThan(THIN);
    }
  });
  it('gives a new cake every day', () => {
    const week = ['2026-12-23', '2026-12-24', '2026-12-31', '2027-01-01'].map((d) => dailyOf(d, DAILY));
    expect(week[0]).toBe(DAILY[0]);
    expect(new Set(week).size).toBe(4);
  });
});
