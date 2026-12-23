import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { WHO, gameFeel } from '../src/lib/nanpun';
import { IDEAS } from '../src/lib/nanpun-ideas';

describe('the two rows of buttons over the wall of games', () => {
  const games = readdirSync('public/play').filter((s) => JSON.parse(readFileSync(`public/play/${s}/game.json`, 'utf8')).draft === false);
  const ideas = IDEAS.filter((i) => i.ref.startsWith('game:'));

  it('know every game', () => {
    // A game left out of nanpun-ideas.ts would vanish from the wall at the first press.
    expect(games.filter((g) => !ideas.some((i) => i.ref === `game:${g}`))).toEqual([]);
  });

  it('leave something to play for every pair of answers', () => {
    for (const w of WHO) for (const f of ['action', 'think', 'word']) expect(ideas.filter((i) => i.say[w] && gameFeel(i.feel) === f).length, `${w} ${f}`).toBeGreaterThan(0);
  });
});
