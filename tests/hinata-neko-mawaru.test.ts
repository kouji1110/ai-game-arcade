/** ひなたねこ「日がまわる」: the light slides over cats that stay; both lights together, and only together, have one answer. */
import { describe, expect, it } from 'vitest';
import { conflicts, dailyBase, hash32 } from '../public/play/hinata-neko/logic.js';
import { besideHtml, besideSize } from '../public/play/hinata-neko/narabe.js';
import { onlyHere, wakeOf } from '../public/play/hinata-neko/wake.js';
import { NOON_FROM, SUN_ALL_FROM, SUN_FIRST, SUN_LEVELS, countAnswers, dailySun, isNoon, stepOf, sunLevelOf, sunPuzzle, thinkThrough, viewsOf, whenNames, type SunPuzzle } from '../public/play/hinata-neko/mawaru.js';

const good = (p: SunPuzzle) => {
  expect(p.strip).toHaveLength(p.n * (p.n + p.shift * (p.views.length - 1)));
  expect(p.views).toEqual(viewsOf(p.n, p.shift, p.strip, p.views.length - 1));
  // what lies on a square in the evening lay `shift` squares to the left in the morning
  for (let i = 0; i < p.n * p.n; i++) if (i % p.n >= p.shift) expect(p.views[1]![i]).toBe(p.views[0]![i - p.shift]);
  for (const v of p.views) {
    expect(new Set(v).size).toBe(p.n);
    expect(conflicts({ n: p.n, regions: v }, p.solution).size).toBe(0);
  }
  expect(countAnswers(p.n, p.views, 2)).toBe(1);
};

describe('日がまわる', () => {
  it('needs both lights at every level, and thinking is enough', () => {
    SUN_LEVELS.forEach((_, i) => {
      for (const seed of [5, 812]) {
        const p = sunPuzzle(seed, i + 1);
        good(p);
        for (const v of p.views) expect(countAnswers(p.n, [v], 2)).toBe(2);
        expect(thinkThrough(p)).toMatchObject({ solved: true, sun: p.views.length });
        expect(Math.max(...p.strip)).toBeLessThan(10); // ten colours
      }
    });
  });
  it('has a noon at level 4, and no two of its three lights decide it', () => {
    expect([1, 2, 3, 4, 5, 6, 7, 8, 11, 12, 13].filter(isNoon)).toEqual([4, 8, 11, 13]);
    for (const level of [4, 8, 11]) for (const seed of [21, 7]) {
      const p = sunPuzzle(seed, level);
      good(p);
      expect(p.views).toHaveLength(3);
      for (let k = 0; k < 3; k++) expect(countAnswers(p.n, p.views.filter((_, j) => j !== k), 2)).toBe(2);
    }
  });
  it('is the same for everybody on one day, and another the next day', () => {
    for (let d = 1; d <= 14; d++) good(dailySun(`2027-01-${String(d).padStart(2, '0')}`));
    expect(dailySun('2026-12-29')).toEqual(dailySun('2026-12-29'));
    expect(dailySun('2026-12-30').strip).not.toEqual(dailySun('2026-12-29').strip);
  });
  it('has the sun in all three of a day from 2 January 2027, a little larger each time, and leaves the days before as they were', () => {
    expect([0, 1, 2].map((i) => sunLevelOf('2027-01-01', i))).toEqual([0, 0, 6]);
    expect(dailySun('2027-01-01')).toEqual(sunPuzzle(hash32(dailyBase('2027-01-01') + 0x5a17) % 1000003, 6));
    for (const day of [SUN_ALL_FROM, '2027-01-20', '2027-03-03']) {
      const three = [0, 1, 2].map((i) => dailySun(day, i));
      three.forEach(good);
      expect(three.map((p) => p.n)).toEqual([5, 6, 7]);
    }
  });
  it('has three lights in the third of a day from 3 January 2027, on a board no larger', () => {
    expect([0, 1, 2].map((i) => sunLevelOf('2027-01-02', i))).toEqual([2, 3, 5]);
    for (const day of [NOON_FROM, '2027-01-20', '2027-03-03']) {
      expect([0, 1, 2].map((i) => dailySun(day, i).views.length)).toEqual([2, 2, 3]);
      good(dailySun(day));
    }
  });
  it('begins with four cats: two ways in the morning, one by the evening', () => {
    good(SUN_FIRST);
    expect(SUN_FIRST.views.map((v) => countAnswers(4, [v], 3))).toEqual([2, 1]);
  });
  it('gives hints that lead to the end and say which light to look at', () => {
    const p = sunPuzzle(33, 6);
    const marks = new Array<number>(p.n * p.n).fill(0);
    const seen = new Set<number>();
    for (let s = stepOf(p, marks); s; s = stepOf(p, marks)) {
      expect(p.solution.includes(s.cell)).toBe(s.put === 'cat');
      if (s.when >= 0) expect(s.why).toContain(s.when ? '夕方' : '朝');
      seen.add(s.when);
      marks[s.cell] = s.put === 'cat' ? 2 : 1;
    }
    expect(marks.filter((m) => m === 2)).toHaveLength(p.n);
    expect(seen.has(0) && seen.has(1)).toBe(true);
  });
});

describe('「ここだけです」のわけ', () => {
  it('always names why every other square of the row, column or patch is out', () => {
    let told = 0;
    for (const p of [1, 2, 3, 4, 5, 6].flatMap((seed) => [2, 3, 4, 5].map((level) => sunPuzzle(seed, level)))) {
      const marks = new Array<number>(p.n * p.n).fill(0);
      const suns = p.views.map((view, k) => ({ name: whenNames(p)[k] + 'に', view }));
      for (let s = stepOf(p, marks); s; s = stepOf(p, marks)) {
        if (s.put === 'cat') {
          const wake = wakeOf(p.n, marks, s.area, s.cell, suns)!;
          expect(wake).not.toBeNull();
          expect(wake.words.length > 0).toBe(s.area.length > 1);
          expect(wake.from.every((c) => marks[c] === 2)).toBe(true);
          expect(onlyHere(wake).length).toBeLessThanOrEqual(48);
          told += wake.from.length;
        }
        marks[s.cell] = s.put === 'cat' ? 2 : 1;
      }
    }
    expect(told).toBeGreaterThan(20);
  });
  it('says it in one plain sentence', () => {
    // A cat in the corner: the rest of the row is out by the row itself, whatever the colours are
    const suns = [{ name: '', view: [0, 0, 1, 1, 2, 2, 3, 3, 3] }];
    const wake = wakeOf(3, [2, 0, 0, 0, 0, 0, 0, 0, 0], [3, 4, 5], 5, suns)!;
    expect(onlyHere(wake)).toBe('囲んだほかのマスは、ねこのとなり。だからここです');
    expect(wake.from).toEqual([0]);
    expect(onlyHere(wakeOf(3, new Array(9).fill(0), [5], 5, suns))).toBe('このひなたは1マスだけ。だからここです');
  });
});

describe('となりの小さい盤', () => {
  const p = sunPuzzle(5, 4); // morning, noon, evening
  const none = p.regions.map(() => false);
  it('shows the lights one does not see, with the same cats, and wakes those that meet there', () => {
    const marks = p.regions.map((_, i) => (p.solution.includes(i) ? 2 : 0));
    const html = besideHtml(p, 0, marks, none);
    expect([...html.matchAll(/data-when="(\d)"/g)].map((m) => m[1])).toEqual(['1', '2']);
    expect(html.match(/#neko"/g)).toHaveLength(p.n * 2);
    expect(html).not.toContain('#neko-up');
    const two = p.views[2]!.flatMap((g, i) => (g === p.views[2]![0] ? [i] : [])).slice(0, 2);
    expect(besideHtml(p, 0, marks.map((_, i) => (two.includes(i) ? 2 : 0)), none)).toContain('#neko-up');
  });
  it('is left out where it would be too small to read', () => {
    expect(besideSize(1, 236, 104)).toBe(104);
    expect(besideSize(1, 236, 80)).toBe(0);
    expect(besideSize(2, 180, 200)).toBe(0);
    expect(besideSize(1, 900, 900)).toBe(210);
  });
});
