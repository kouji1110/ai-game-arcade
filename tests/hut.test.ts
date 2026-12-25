import { describe, expect, it } from 'vitest';
import { CORNER, drawCoat, drawCorner, drawDesk, drawLamp, drawWriting } from '../src/lib/hut/desk';
import { DRAWER, drawDrawer, heap } from '../src/lib/hut/drawer';
import { drawMound, moundOf } from '../src/lib/hut/heap';
import picks from '../src/data/mistake-picks.json';
import plain from '../src/data/mistakes.json';
import { BACKS_COUNT, DAY_BOOKS, SHELF, drawDay, drawShelf, standBooks } from '../src/lib/hut/shelf';
import { WALL, drawSlips, pinSlips, slipDefs, slipId } from '../src/lib/hut/slips';
import { FRAME, drawLetters, drawTown } from '../src/lib/hut/wall';
import { dayNumber, hands, hourOf, shiftAt } from '../src/lib/hut/state';
import { luck } from '../src/lib/hut/cut';
import type { PromiseResult } from '../src/lib/promises';

const many = (what: RegExp, svg: string) => svg.match(what)?.length ?? 0;
/** Runs over the days as they really came: a few, then dozens. */
const books = (n: number) => Array.from({ length: n }, (_, i) => ({ day: Math.floor(i / 19) }));

describe('運営の小屋: as much of everything as there is', () => {
  it.each([2, 40, 272, 296, 450, 1000, 2600])('a shelf for %i notebooks holds all but the open one', (n) => {
    const shelf = standBooks(books(n));
    expect(shelf.books).toHaveLength(n - 1);
    for (const b of shelf.books) {
      expect(b.x).toBeGreaterThanOrEqual(11);
      expect(b.x + shelf.w).toBeLessThanOrEqual(SHELF.w - 8);
      expect(b.y).toBeGreaterThan(0);
      expect(b.y + b.h).toBeLessThanOrEqual(SHELF.h);
    }
    // There is always room for the next few.
    const last = shelf.books.at(-1)!;
    expect(last.x + shelf.w * 6 < SHELF.w || last.y + last.h < SHELF.h - shelf.high / 2).toBe(true);
  });

  it('notebooks do not change their place in a row when one is added', () => {
    const [before, after] = [standBooks(books(272)).books, standBooks(books(273)).books];
    expect(after.slice(0, before.length)).toEqual(before);
  });

  it('draws one house a work, one letter a voice, one slip an open promise', () => {
    for (const works of [1, 184, 700, 1600]) expect(many(/z/g, drawTown(works)) - 2).toBe(works);
    expect(many(/<path[^>]*fill="none"/g, drawLetters(['visitor', 'review', 'visitor']))).toBe(3);
    expect(many(/hut-loose/g, drawSlips(['守った'], 11))).toBe(11);
    expect(drawSlips([], 0)).toContain('<path');
    expect(FRAME.w).toBeGreaterThan(FRAME.h);
  });

  it.each([1, 280, 900, 2000])('%i settled promises hang on the wall, each as it ended', (n) => {
    const { at, cw, ch } = pinSlips(n);
    const [x, y] = at(n - 1);
    expect(x + cw).toBeLessThanOrEqual(WALL.w + 0.01);
    // Above the string with the open ones.
    expect(y + ch).toBeLessThanOrEqual(WALL.h - 61);
    const results = Array.from({ length: n }, (_, i): PromiseResult => (i % 5 === 1 ? 'ずれた' : i % 5 === 2 ? '破った' : '守った'));
    expect(many(/h\.01/g, drawSlips(results, 3))).toBe(results.filter((r) => r === '守った').length);
  });

  it.each([1, 23, 195, 600, 1500])('a drawer with %i mistakes', (n) => {
    const sheets = heap(n);
    expect(sheets).toHaveLength(n);
    expect(many(/<use /g, drawDrawer(n))).toBe(n);
    for (const s of sheets) {
      expect(s.y).toBeGreaterThan(-6);
      expect(s.y).toBeLessThan(DRAWER.h);
      expect(s.x).toBeGreaterThan(-4);
      expect(s.x).toBeLessThan(DRAWER.w + 4);
    }
  });

  it.each([1, 24, 302, 900])('a mound of %i sheets stays where it is drawn', (n) => {
    const m = moundOf(n, 500, 112);
    expect(many(/<use /g, drawMound(m))).toBe(n);
    for (const s of m.slips) {
      expect(s.x).toBeGreaterThan(0);
      expect(s.x).toBeLessThan(500);
      expect(s.y).toBeGreaterThan(-4);
      expect(s.y).toBeLessThan(112);
    }
  });

  it('the sheets chosen to be pulled first are really there', () => {
    expect(picks.filter((no) => !(String(no) in plain))).toEqual([]);
    expect(new Set(picks).size).toBe(picks.length);
  });

  it('a day of the log is a piece of the shelf with that many notebooks', () => {
    expect(many(/h-3\.4z/gi, drawDay(3, 73))).toBe(73);
    expect(DAY_BOOKS.wide(73)).toBeGreaterThan(73 * 3);
    // The same colour as on the shelf, also after the colours have gone round.
    const back = (day: number) => /fill="(#\w+)"/.exec(drawDay(day, 1))![1];
    expect(back(0)).toBe(back(BACKS_COUNT));
    expect(back(0)).not.toBe(back(1));
  });

  it('writes a line for a line, as many as a page takes', () => {
    expect(many(/M10 /g, drawWriting(7))).toBe(7);
    expect(many(/M10 /g, drawWriting(60))).toBe(13);
  });

  it('the pieces for other pages', () => {
    expect(many(/<g id="slip-/g, slipDefs())).toBe(4);
    expect(slipId(null)).toBe('slip-open');
    expect(drawCorner(books(30))).toContain('hut-coat-work');
    expect(CORNER.w).toBeGreaterThan(CORNER.h);
    for (const svg of [drawCoat(), drawLamp(), drawDesk(), drawShelf(books(30))]) expect(svg).not.toMatch(/NaN|undefined/);
    expect(luck(5)()).toBe(luck(5)());
  });
});

describe('the clock of the room', () => {
  const due = Date.parse('2026-12-24T09:23:00+09:00');
  const min = 60_000;

  it('waits, works for an hour, and waits for the next one', () => {
    // An ordinary day: the last week of December has a run every twenty minutes (tests/promises.test.ts).
    const due = Date.parse('2027-01-05T09:23:00+09:00');
    expect(shiftAt(due - 53 * min, due)).toEqual({ state: 'rest', left: 'あと53分', at: due });
    expect(shiftAt(due + 5 * min, due)).toEqual({ state: 'work', left: '', at: due });
    expect(shiftAt(due + 61 * min, due)).toEqual({ state: 'rest', left: 'あと1時間59分', at: due + 180 * min });
  });

  it('shows the right time in Japan', () => {
    expect(hands(due)).toEqual({ hour: 281.5, minute: 138 });
    expect(hands(Date.parse('2026-12-24T00:00:00+09:00'))).toEqual({ hour: 0, minute: 0 });
  });

  it('counts the days from the first, by the calendar of Japan', () => {
    expect(dayNumber(Date.parse('2026-12-11T00:01:00+09:00'), '2026-12-11')).toBe(1);
    expect(dayNumber(Date.parse('2026-12-24T23:59:00+09:00'), '2026-12-11')).toBe(14);
    expect(dayNumber(Date.parse('2026-12-25T00:00:00+09:00'), '2026-12-11')).toBe(15);
    expect(hourOf(due)).toBe(Math.floor(due / 3_600_000));
  });
});
