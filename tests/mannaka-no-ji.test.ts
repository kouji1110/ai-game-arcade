/** まんなかの字: one character showing is a wager, all four leave no doubt. */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

interface Puzzle {
  c: string;
  order: string;
  decoys: string[];
  fits: Record<string, string>;
}
const box: { PUZZLES?: Puzzle[] } = {};
new Function('window', readFileSync('public/play/mannaka-no-ji/puzzles.js', 'utf8'))(box);
const puzzles = box.PUZZLES!;
/** Decoys that still make a word with the first `n` characters uncovered. */
const left = (p: Puzzle, n: number) => p.decoys.filter((d) => [...p.order].slice(0, n).every((k) => p.fits[d]!.includes(k)));

describe('まんなかの字', () => {
  it('has five wrong characters a puzzle, and no second answer', () => {
    for (const p of puzzles) {
      expect([...p.order].sort().join('')).toBe('blrt');
      expect(new Set([p.c, ...p.decoys]).size, p.c).toBe(6);
      expect(left(p, 3), p.c).toEqual([]);
    }
  });
  it('cannot be read off the first character: three wrong ones make a word there', () => {
    for (const p of puzzles) expect(left(p, 1).length, p.c).toBeGreaterThanOrEqual(3);
    expect(puzzles.filter((p) => left(p, 2).length === 1).length).toBeGreaterThan(puzzles.length * 0.9);
  });
});
