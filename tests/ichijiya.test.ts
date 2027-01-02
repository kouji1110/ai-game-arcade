import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { DICT, FIRST, GUESTS, LEVELS, WANTED, daily, luck, make, met, solve, swap } from '../public/play/ichijiya/logic.js';
import { WORDS } from '../public/play/ichijiya/words.js';

type State = { items: string[]; hand: string };
const play = (start: State, path: number[][]) =>
  path.reduce<State>((s, [i, p]) => {
    const next = swap(s, i, p);
    if (!next) throw new Error('not a move');
    return next;
  }, start);

describe('一字屋の言葉', () => {
  it('are two letters each, once each, and no clue says its own word', () => {
    expect(DICT.size).toBe(WORDS.length);
    for (const [word, clue, art] of WORDS) {
      expect([...word], word).toHaveLength(2);
      expect(clue, word).not.toContain(word);
      expect(art, word).not.toMatch(/undefined|NaN/);
    }
    for (const g of GUESTS) expect(DICT.has(g), g).toBe(true);
  });
});

describe('一字屋の入れかえ', () => {
  it('trades one letter and refuses what is not a word or is already on the shelf', () => {
    expect(swap({ items: ['ねこ', 'かに'], hand: 'た' }, 0, 0)).toEqual({ items: ['たこ', 'かに'], hand: 'ね' });
    expect(swap({ items: ['ねこ', 'かに'], hand: 'た' }, 0, 1)).toBeNull();
    expect(swap({ items: ['ねこ', 'たこ'], hand: 'た' }, 0, 0)).toBeNull();
  });

  it('opens with three guests who need 1, 2 and 2 trades', () => {
    expect(FIRST.map((f: State & { wants: string[] }) => solve(f, f.wants)?.length)).toEqual([1, 2, 2]);
  });
});

describe('一字屋の問題', () => {
  it.each([0, 1, 2, 3])('level %i can always be sold in the number of moves it says, and in no fewer', (level) => {
    for (let seed = 1; seed <= 30; seed++) {
      const g = make(seed * 131, level);
      const path = solve(g, g.wants);
      expect(path).toHaveLength(g.best);
      expect(g.best).toBeGreaterThanOrEqual(LEVELS[level].min);
      expect(g.best).toBeLessThanOrEqual(LEVELS[level].max);
      expect(met(g, g.wants)).toBe(false);
      expect(met(play(g, path!), g.wants)).toBe(true);
    }
  });

  it('gives everybody the same guest on the same day, and a new want every day', () => {
    expect(daily('2026-12-24')).toEqual(daily('2026-12-24'));
    const wants = Array.from({ length: 30 }, (_, i) => daily(`2027-01-${String(i + 1).padStart(2, '0')}`).wants[0]);
    // The order is dealt again once in a while, so one repeat may slip in there.
    expect(new Set(wants).size).toBeGreaterThan(24);
  });
});

describe('でたらめに押す人', () => {
  // Until 2026-12-24 six puzzles of ten had one road only: whoever pressed the raised letters sold it.
  it.each([0, 1, 2, 3])('seldom sells at level %i before the legs are used up', (level) => {
    for (let seed = 1; seed <= 20; seed++) {
      const g = make(seed * 53, level);
      expect(g.legs).toBe(level === 3 ? g.best : 8);
      expect(luck(g, g.wants, g.legs)).toBeLessThanOrEqual(LEVELS[level].luck!);
    }
  });

  it('keeps the guest of 24 December as people met him, and asks for thought from the 25th', () => {
    expect(daily('2026-12-24').items).toHaveLength(3);
    for (let d = 25; d <= 31; d++) {
      const g = daily(`2026-12-${d}`);
      expect(g.items).toHaveLength(4);
      expect(luck(g, g.wants)).toBeLessThanOrEqual(0.15);
    }
  });
});

describe('一字屋の見せ方', () => {
  const file = (name: string) => readFileSync(new URL(`../public/play/ichijiya/${name}`, import.meta.url), 'utf8');

  it('always has a letter that stands out, and never all of them: what can be traded is seen before it is pressed', () => {
    // Six presses of ten used to end in 「この店にありません」 (2026-12-24)
    let open = 0;
    let shut = 0;
    for (const level of [0, 1, 2])
      for (let seed = 1; seed <= 25; seed++) {
        const g = make(seed * 77, level);
        for (const state of [g, ...solve(g, g.wants)!.map((_, k, path) => play(g, path.slice(0, k + 1)))]) {
          const fits = state.items.flatMap((_: string, i: number) => [swap(state, i, 0), swap(state, i, 1)]).filter(Boolean).length;
          expect(fits).toBeGreaterThan(0);
          open += fits;
          shut += state.items.length * 2 - fits;
        }
      }
    expect(shut / (open + shut)).toBeGreaterThan(0.4);
    expect(file('game.js')).toMatch(/const fits = Boolean\(swap\(state, i, p\)\);/);
  });

  it('has a place for every ware on the one screen of the 品書き', () => {
    // Fourteen wares more (2027-01-02) fell into rows that the grid did not have, and one row was squeezed flat
    const grids = [...file('style.css').matchAll(/#goodsList \{[^}]*grid: repeat\((\d+),[^/]*\/ repeat\((\d+),/g)];
    expect(grids).toHaveLength(2);
    for (const [, rows, columns] of grids) expect(Number(rows) * Number(columns)).toBeGreaterThanOrEqual(WANTED.length);
  });

  it('shows the hint where the face of the guest was, so that the shelf stays where it is', () => {
    const html = file('index.html');
    expect(html.indexOf('id="slots"')).toBeGreaterThan(html.indexOf('id="face"'));
    expect(html.indexOf('id="slots"')).toBeLessThan(html.indexOf('id="bubble"'));
  });
});
