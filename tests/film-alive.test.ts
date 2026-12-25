import { describe, expect, it } from 'vitest';
import { alive } from '../src/lib/film/figures';

describe('a person who stands still in a film', () => {
  const at = Array.from({ length: 600 }, (_, i) => i / 20);
  it('blinks at a time of their own: two people almost never together', () => {
    const [a, b] = ['#a1#b2wrap', '#c3#d4bun'].map((who) => at.map((t) => alive(who, t).blink));
    expect(a.filter(Boolean).length).toBeGreaterThan(5);
    expect(at.filter((_, i) => a[i] && b[i]).length).toBeLessThan(a.filter(Boolean).length / 3);
  });
  it('moves a little, never enough to look like a gesture', () => {
    for (const t of at) {
      const { lean, nod, look } = alive('#a1#b2wrap', t);
      expect(Math.abs(lean)).toBeLessThan(0.03);
      expect(Math.abs(nod)).toBeLessThan(0.06);
      expect(Math.abs(look)).toBeLessThanOrEqual(1);
    }
  });
});
