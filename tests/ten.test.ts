import { existsSync, readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { DAILY_GAMES } from '../src/lib/daily';
import { TEN } from '../src/lib/ten';

it('stays ten published games with a poster, none of the daily ones', () => {
  expect(new Set(TEN).size).toBe(10);
  for (const slug of TEN) {
    expect(JSON.parse(readFileSync(`public/play/${slug}/game.json`, 'utf8')).draft, slug).not.toBe(true);
    expect(existsSync(`public/play/${slug}/poster.jpg`), slug).toBe(true);
    expect(DAILY_GAMES.some((d) => d.slug === slug), slug).toBe(false);
  }
});
