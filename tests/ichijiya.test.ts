import { describe, expect, it } from 'vitest';
import { DICT, FIRST, GUESTS, LEVELS, daily, make, met, solve, swap } from '../public/play/ichijiya/logic.js';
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
  it.each([0, 1, 2])('level %i can always be sold in the number of moves it says, and in no fewer', (level) => {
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
