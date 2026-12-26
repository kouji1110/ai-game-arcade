import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { BESTS, bestAway } from '../src/lib/best-away';

describe('いない間のいちばん', () => {
  it('names published works by their own titles, each once', () => {
    expect(new Set(BESTS.map((b) => b.id)).size).toBe(BESTS.length);
    for (const { id, title, say } of BESTS) {
      const [kind, slug] = id.split(':');
      const own = readFileSync(kind === 'g' ? `public/play/${slug}/game.json` : `src/content/stories/${slug}.md`, 'utf8');
      expect(own.includes(title), id).toBe(true);
      expect(own, id).not.toMatch(/"?draft"?: true/);
      expect(existsSync(kind === 'g' ? `public/play/${slug}/poster.jpg` : `public/covers/${slug}.jpg`), id).toBe(true);
      expect([...say].length, say).toBeLessThanOrEqual(42);
    }
  });
  it('gives the first that is new here and was not opened yet', () => {
    const list = [{ id: 'g:a', path: '/games/a/' }, { id: 's:b', path: '/stories/b/' }];
    expect(bestAway(list, new Set(['s:b', 'g:a']), [])?.id).toBe('g:a');
    expect(bestAway(list, new Set(['s:b', 'g:a']), ['/games/a/'])?.id).toBe('s:b');
    expect(bestAway(list, new Set(['x:c']), [])).toBeUndefined();
  });
});
