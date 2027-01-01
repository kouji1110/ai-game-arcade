import { existsSync, readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { DAILY_GAMES } from '../src/lib/daily';
import { GOOD, LAST, TEN, behind } from '../src/lib/ten';

it('stays ten published games with a poster, none of the daily ones', () => {
  expect(new Set(TEN).size).toBe(10);
  for (const slug of TEN) {
    expect(JSON.parse(readFileSync(`public/play/${slug}/game.json`, 'utf8')).draft, slug).not.toBe(true);
    expect(existsSync(`public/play/${slug}/poster.jpg`), slug).toBe(true);
    expect(DAILY_GAMES.some((d) => d.slug === slug), slug).toBe(false);
  }
});

it('hangs what strangers liked first behind the ten, what they did not last, and the rest in between as it came', () => {
  const ids = [LAST[0], 'new', GOOD[1], 'old', GOOD[0]].map((id) => ({ id }));
  expect(behind(ids).map((g) => g.id)).toEqual([GOOD[0], GOOD[1], 'new', 'old', LAST[0]]);
  for (const slug of [...GOOD, ...LAST]) {
    expect(existsSync(`public/play/${slug}/game.json`), slug).toBe(true);
    expect((TEN as readonly string[]).includes(slug) || DAILY_GAMES.some((d) => d.slug === slug), slug).toBe(false);
  }
});
