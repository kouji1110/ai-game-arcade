import { expect, it } from 'vitest';
import { showings } from '../src/lib/eiga';
import { PAUSE, SLOT, nextShowing, onScreen, wallClock } from '../src/lib/eiga-now';
import { ALL_FILMS } from '../src/lib/film';
import { LOAD } from '../src/lib/film/load';

const at = (iso: string) => Date.parse(iso) / 1000;

it('leaves time for the curtain after every film', () => {
  for (const f of showings()) expect(f.secs, f.slug).toBeLessThanOrEqual(SLOT - PAUSE);
});

it('shows the films one after another, each from its first second', () => {
  const lengths = [200, 210, 190];
  const zero = SLOT * 3 * 1000;
  expect(onScreen(zero, lengths)).toMatchObject({ index: 0, at: 0, running: true, next: { index: 1, start: zero + SLOT } });
  expect(onScreen(zero + 205, lengths)).toMatchObject({ index: 0, running: false });
  expect(onScreen(zero + SLOT * 2 + 5, lengths)).toMatchObject({ index: 2, at: 5, running: true, next: { index: 0 } });
});

it('says when each film begins next, never a time that has gone by', () => {
  const now = at('2026-12-27T03:01:30+09:00');
  const all = [0, 1, 2, 3, 4, 5, 6].map((i) => nextShowing(i, now, 7));
  expect(new Set(all).size).toBe(7);
  for (const [i, t] of all.entries()) {
    expect(t).toBeGreaterThan(now);
    expect(onScreen(t, Array(7).fill(200)).index).toBe(i);
  }
});

it('begins at whole minutes of the clock in Japan', () => {
  expect(wallClock(at('2026-12-27T00:04:00+09:00'))).toBe('0:04');
  expect(wallClock(nextShowing(0, at('2026-12-27T23:59:00+09:00'), 1))).toBe('0:00');
});

it('can fetch every film by itself', async () => {
  expect(Object.keys(LOAD).toSorted()).toEqual(Object.keys(ALL_FILMS).toSorted());
  for (const [slug, load] of Object.entries(LOAD)) expect((await load()).slug).toBe(slug);
});
