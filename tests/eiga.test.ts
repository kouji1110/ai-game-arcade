import { existsSync } from 'node:fs';
import { expect, it } from 'vitest';
import { showings } from '../src/lib/eiga';
import { FILMS } from '../src/lib/film';

it('every film stands in 「映画」 with a still of its own and a line about whom it is', () => {
  const all = showings();
  expect(all.map((f) => f.slug).toSorted()).toEqual(Object.keys(FILMS).toSorted());
  for (const f of all) {
    expect(existsSync(`public${f.still}`), f.slug).toBe(true);
    expect([...f.say].length, f.slug).toBeGreaterThan(15);
    expect([...f.say].length, f.slug).toBeLessThanOrEqual(40);
  }
});
