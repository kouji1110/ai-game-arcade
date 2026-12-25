import { describe, expect, it } from 'vitest';
import { PAGE_COUNT, answer, moonAge, openPage, parseBook, platformDay, sunsetWords, turnsAt, waiting, type Answer, type Book } from '../src/lib/nikki';
import { KAKUSHI, PAGES, THINGS, pageOf } from '../src/lib/nikki-pages';
import { doodle } from '../src/lib/nikki-draw';
import { darkness, platform, skyOf } from '../src/lib/nikki-platform';
import cut from '../scripts/lib/nikki-letters.json';
import { nikkiLetters } from '../scripts/lib/nikki-letters.mjs';

const at = (s: string) => Date.parse(`${s}+09:00`);
const drawing = [[300, 100, 320, 200], [200, 150, 380, 160]];
const some = (i: number, k = 0): Answer => {
  const { ask } = PAGES[i];
  return ask.type === 'pick' ? k % ask.options.length : ask.type === 'write' ? 'ねこが鳴いた' : drawing;
};
const day = (n: number) => new Date(Date.UTC(2026, 11, 23 + n)).toISOString().slice(0, 10);
const full = (k = 0): Book => PAGES.reduce<Book>((b, _p, i) => answer(openPage(b, day(i)), day(i), some(i, k)), []);

describe('あしたの人と、交換日記', () => {
  it('changes hands at 23:57', () => {
    expect(platformDay(at('2026-12-23T23:56:59'))).toBe('2026-12-23');
    expect(platformDay(at('2026-12-23T23:57:00'))).toBe('2026-12-24');
    expect(turnsAt(at('2026-12-23T12:00:00'))).toBe(at('2026-12-23T23:57:00'));
    expect(turnsAt(at('2026-12-23T23:58:00'))).toBe(at('2026-12-24T23:57:00'));
  });

  it('gives one page a day, and waits for the answer', () => {
    let b = openPage([], day(0));
    expect(waiting(b, day(0))).toBe('open');
    expect(openPage(b, day(5))).toBe(b);
    b = answer(b, day(5), 1);
    expect(waiting(b, day(5))).toBe('later');
    expect(openPage(b, day(5))).toBe(b);
    expect(waiting(b, day(9))).toBe('new');
    b = openPage(b, day(9));
    expect(b).toHaveLength(2);
    expect(pageOf(b, 1).gap).toBe(3);
    expect(waiting(full(), day(40))).toBe('done');
    expect(openPage(full(), day(40))).toHaveLength(PAGE_COUNT);
  });

  it('keeps a sound book and drops what is not one', () => {
    const b = full(1);
    expect(parseBook(JSON.stringify(b))).toEqual(b);
    expect(parseBook('{')).toEqual([]);
    expect(parseBook(null)).toEqual([]);
    expect(parseBook('[{"d":"x"}]')).toEqual([]);
    expect(parseBook('[{"d":"2026-12-23","on":"2026-12-23","a":[[1,2,"<b>",4]]},{"d":"2026-12-24"}]')).toEqual([{ d: '2026-12-23' }]);
  });

  it('has every guess of page 6 written pages ago, in the first letters', () => {
    THINGS.forEach((thing, i) => {
      const [page, from] = KAKUSHI[i];
      const lines = PAGES[page].lines({ d: '2026-12-23' });
      expect([...thing].map((_c, k) => lines[from + k][0]).join('')).toBe(thing);
      expect(PAGES[5].after?.(i)).toContain(`${page + 1}日目`);
    });
  });

  it('answers every choice, and draws every page', () => {
    expect(PAGES).toHaveLength(PAGE_COUNT);
    for (let k = 0; k < 7; k++) {
      const b = full(k);
      expect(b).toHaveLength(PAGE_COUNT);
      b.forEach((_p, i) => {
        const p = pageOf(b, i);
        if (i) expect(p.reply.length).toBeGreaterThan(0);
        for (const line of [...p.reply, ...p.lines]) expect(line).not.toMatch(/undefined|NaN/);
        expect(doodle(b, i)).not.toMatch(/undefined|NaN/);
      });
    }
  });

  it('has every letter of the handwriting (else: node scripts/nikki-font.mjs)', () => {
    const has = new Set(cut);
    expect([...nikkiLetters()].filter((ch) => !has.has(ch)).join('')).toBe('');
  });

  it('draws the platform at every hour, and leaves there what happened on the pages', () => {
    for (let min = 0; min < 1440; min += 37) {
      expect(skyOf(min)).toMatch(/^#[0-9a-f]{6}$/);
      for (const tall of [false, true]) expect(platform({ tall, min, day: day(3), book: full() })).not.toMatch(/undefined|NaN/);
    }
    expect([darkness(0), darkness(720), darkness(1300)]).toEqual([1, 0, 1]);
    const seen = (n: number) => platform({ min: 720, day: day(3), book: full().slice(0, n) }).length;
    // The boots after the second page, the animal once the fourth has come, the sign after the ninth.
    expect(seen(2)).toBeGreaterThan(seen(1));
    expect(seen(10)).toBeGreaterThan(seen(9));
    // The second notebook: not on the evening of the last page, but from the next day on.
    const on = (d: string, book = full()) => platform({ min: 720, day: d, book }).length;
    expect(on(day(14))).toBeGreaterThan(on(day(13)) + 500);
    expect(Math.abs(on(day(14), full().slice(0, 13)) - on(day(13), full().slice(0, 13)))).toBeLessThan(200);
  });

  it('tells the truth about the sky', () => {
    // Full moons and a new moon of the almanac.
    for (const d of ['2026-12-24', '2027-01-22', '2027-03-22']) expect(Math.abs(moonAge(d) - 14.8), d).toBeLessThan(1.2);
    expect(Math.min(moonAge('2027-01-08'), 29.53 - moonAge('2027-01-08'))).toBeLessThan(1.2);
    expect(sunsetWords('2026-12-23')).toMatch(/^4時3[1-3]分$/);
    expect(sunsetWords('2027-06-21')).toMatch(/^(6時59分|7時[01]分)$/);
  });
});
