import { describe, expect, it } from 'vitest';
import { DAILY, MORE, STAGES } from '../public/play/kitta-hito/cakes.js';
import { FACES } from '../public/play/kitta-hito/draw.js';
import { CAKES, PEOPLE, THIN, WHOLE, area, cutAll, dailyOf, lineOf, look, needs, outline, play, reason, serve, split, stars } from '../public/play/kitta-hito/logic.js';

import { MOST, TABLE, WISHES, cutAll as cutParty, deal, orderOf, pointOf, rankOf, rounds, scores, whole, winners } from '../public/play/kitta-hito/minna-logic.js';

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
  const p = (g: number, berries = 0, plate = 0, angle = 90, far = 0, cream = 0) => ({ g, berries, plate, angle, far, cream });
  it('takes what each person says they take', () => {
    const list = [p(100, 3, 0, 80, 5, 90), p(300, 0, 0, 60, 9, 40), p(200, 1, 1, 20, 7, 60)];
    const first = (id: string) => serve(list, [id]).taken[0].g;
    expect(Object.fromEntries(Object.keys(PEOPLE).map((id) => [id, first(id)]))).toEqual({ chichi: 300, jii: 100, ane: 100, otouto: 200, baa: 300, ren: 200, imouto: 200, bucho: 100, itoko: 100, oba: 300 });
    expect(serve(list, ['chichi', 'jii']).mine.g).toBe(200);
  });
  it('gives the aunt whatever weighs closest to the piece taken just before', () => {
    const list = [p(40, 3), p(300), p(200, 1), p(60)];
    expect(serve(list, ['ane', 'oba']).taken[1].g).toBe(60);
    expect(serve(list, ['chichi', 'oba']).taken[1].g).toBe(200);
    expect(serve(list, ['chichi', 'jii', 'oba']).taken[2].g).toBe(60);
    for (const c of ALL) expect(c.who[0], c.shape).not.toBe('oba');
  });
  it('counts only the cream at the edge, never the cut side', () => {
    const [a, b] = cutAll([look(outline('naga'), plain)], { a: 0, d: 30 }, plain, 2).pieces;
    expect(a.cream + b.cream).toBeCloseTo(888, 3); // まわり 300+144+300+144
    // 長いふちにそった細い1切れは、軽くてもクリームが長い（300+20+20）
    const strip = cutAll([look(outline('naga'), plain)], { a: 0, d: 52 }, plain, 2).pieces.find((q: { g: number }) => q.g < 300);
    expect(strip.cream).toBeCloseTo(340, 3);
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
  it('keeps every stage, and the days already out, where players left them', () => {
    expect(STAGES.map((s: { title: string }) => s.title).slice(0, 20)).toEqual(['まずは2人で', '小さいので、ええ', 'いちごは、こっち', '板のねだん', 'えんりょの、かたまり', 'いちごは、いちれつ', 'とがってるの！', '種が、はさまる', '部長の、となり', 'ハートを、割る', '三日月は、1回で3つ', 'クリスマスの席順', '星の、とがり', '家を、相続する', '雪だるまの、どこ？', 'えんりょが、ふたり', '左の長ぐつ', '大みそかの、8時', '年始の、あいさつ', 'ぜんいん']);
    expect(STAGES.slice(0, 20).map((s: { best: number }) => s.best)).toEqual([300, 569, 509, 485, 423, 284, 368, 391, 454, 385, 284, 286, 269, 268, 283, 508, 199, 222, 161, 208]);
    expect((['2026-12-23', '2026-12-24'].map((d) => dailyOf(d, DAILY)) as unknown as Cake[]).map((c) => [c.shape, c.who.join(), c.best])).toEqual([['hoshi', 'ane,ren', 391], ['heart', 'ren,ane,chichi,imouto', 174]]);
  });
  it('does not give away the early stages for a thin slice off the edge and half of the rest', () => {
    // 2026-12-25: 6・7・9 が、どれもこの切り方だけで星3だった
    // 4・5 も同じだったので、あとで取りかえた
    for (const cake of [STAGES[3], STAGES[4], STAGES[5], STAGES[6], STAGES[8]] as unknown as Cake[]) {
      let top = 0;
      const whole = [look(outline(cake.shape), cake)];
      for (let a = 0; a < 360; a += 15) {
        let d = 150;
        while (d > 60 && !cutAll(whole, { a, d }, cake, 3).pieces) d -= 3;
        top = Math.max(top, play(cake, [{ a, d }]));
        for (let b = 0; b < 180; b += 15) for (let e = -20; e <= 20; e += 10) top = Math.max(top, play(cake, [{ a, d }, { a: b, d: e }]));
      }
      expect(top / cake.best, cake.who.join()).toBeLessThan(0.85);
    }
  });
  it('brings the cousin and the aunt to later stages and every third day', () => {
    const guests = (c: Cake) => c.who.includes('itoko') || c.who.includes('oba');
    expect((STAGES as unknown as Cake[]).map(guests).lastIndexOf(false)).toBe(19);
    expect((DAILY as unknown as Cake[]).map(guests)).toEqual(DAILY.map((_: unknown, i: number) => i % 3 === 2));
  });
  it('gives a new cake every day', () => {
    const week = ['2026-12-23', '2026-12-24', '2026-12-31', '2027-01-01'].map((d) => dailyOf(d, DAILY));
    expect(week[0]).toBe(DAILY[0]);
    expect(new Set(week).size).toBe(4);
  });
});

describe('なぜ、それを取ったのか', () => {
  it('says so when two pieces have the same strawberries and the weight decided', () => {
    const p = (g: number, berries: number) => ({ g, berries });
    const [a, b] = [p(388, 2.4), p(180, 2.4)];
    expect(reason('ane', a, [a, b])).toBe('いちごは同じ2.4個。同じなら重いほうを取ります。');
    expect(reason('ane', a, [a, p(180, 2)])).toContain('2.4個。つぎに多いのは2個');
  });
  it('says the numbers the choice was really made by', () => {
    for (const cake of [...STAGES, ...MORE.slice(0, 20)]) {
      let pieces = [look(outline(cake.shape), cake)];
      for (const [a, d] of cake.cuts) pieces = cutAll(pieces, { a, d }, cake, cake.who.length + 1).pieces!;
      const { taken, mine } = serve(pieces, cake.who);
      taken.forEach((p: (typeof taken)[number], i: number) => {
        const text = reason(cake.who[i], p, [...taken.slice(i), mine]);
        const [own, next] = (text.match(/[\d.]+(?=[個度]|cm)/g) ?? []).map(Number);
        if (next === undefined) return;
        if (['ane', 'itoko'].includes(cake.who[i])) expect(own, text).toBeGreaterThan(next);
        else expect(own, text).toBeLessThan(next);
      });
    }
  });

  it('says truly from how many grams there is one more star', () => {
    for (const c of ALL) for (const n of [1, 2, 3]) {
      expect(stars(needs(n, c), c), c.shape).toBeGreaterThanOrEqual(n);
      expect(stars(needs(n, c) - 0.01, c), c.shape).toBeLessThan(n);
    }
  });
});

describe('みんなで切る', () => {
  it('lets everybody cut equally often, and whoever cuts takes last', () => {
    for (let n = 2; n <= MOST; n++) {
      const cutters = Array.from({ length: rounds(n) }, (_, at) => orderOf(at, n).at(-1));
      const times = Array.from({ length: n }, (_, i) => cutters.filter((c) => c === i).length);
      expect(new Set(times).size).toBe(1);
      expect(rounds(n)).toBeLessThanOrEqual(TABLE.length);
      expect([...orderOf(1, n)].sort()).toEqual(Array.from({ length: n }, (_, i) => i));
    }
  });
  it('deals no wish more than twice, and two people never the same', () => {
    for (let k = 0; k < 40; k++) {
      const six = deal(6);
      expect(Math.max(...six.map((w: number) => six.filter((x: number) => x === w).length))).toBeLessThanOrEqual(2);
      const [a, b] = deal(2);
      expect(a).not.toBe(b);
    }
  });
  it('gives points by the wish of each, and only for the first two', () => {
    const cake = TABLE[1]!;
    let pieces = whole(cake);
    for (const line of [{ a: 0, d: -20 }, { a: 90, d: 30 }]) pieces = cutParty(pieces, line, cake, 4).pieces ?? pieces;
    expect(pieces).toHaveLength(4);
    for (const w of WISHES.keys()) expect(pieces.map((p: unknown) => rankOf(w, p, pieces)).sort()).toEqual([0, 1, 2, 3]);
    const heavy = [...pieces].sort((p: { g: number }, q: { g: number }) => q.g - p.g);
    expect(scores([{ pieces, taken: heavy }], [0, 0, 0, 0])).toEqual([[3], [1], [0], [0]]);
    expect(pointOf(1, 2)).toBe(0);
    expect(winners([4, 7, 7])).toEqual([1, 2]);
  });
  it('has something for every wish on every cake', () => {
    for (const c of TABLE) {
      expect(c.berries.length, c.shape).toBeGreaterThanOrEqual(5);
      const p = whole(c)[0] as unknown as { plate: number; berries: number };
      expect(p.plate, c.shape).toBe(1);
      expect(p.berries, c.shape).toBeCloseTo(c.berries.length, 0);
    }
  });
});
