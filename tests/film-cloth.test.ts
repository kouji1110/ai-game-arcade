import { describe, expect, it } from 'vitest';
import { bendOf } from '../src/lib/film/cloth';
import { topOf } from '../src/lib/film/figures';

describe('the clothes of the people in the films', () => {
  it('finds no bend in a straight arm, and the inner side of a folded one', () => {
    expect(bendOf([[0, 0], [10, 0], [20, 0]]).much).toBe(0);
    const { much, inside } = bendOf([[0, 0], [10, 0], [10, -10]]);
    expect(much).toBeGreaterThan(0.6);
    expect(inside[0]).toBeLessThan(0);
    expect(inside[1]).toBeLessThan(0);
  });
  it('dresses the same person the same way every time, and a crowd in more than one', () => {
    expect(topOf('#aa3322#ffffffcap')).toBe(topOf('#aa3322#ffffffcap'));
    expect(new Set(Array.from({ length: 12 }, (_, i) => topOf(`#${i}a5b${i}c#fffshort`))).size).toBe(3);
  });
});
