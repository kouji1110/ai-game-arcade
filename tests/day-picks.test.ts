import { describe, expect, it } from 'vitest';
import { existsSync } from 'node:fs';
import picks from '../src/data/day-picks.json';

/** The page of a day drops a pick silently when its work did not appear that day, so its page must at least exist. */
const FOLDERS: Record<string, (slug: string) => string> = {
  games: (s) => `public/play/${s}/poster.jpg`,
  stories: (s) => `src/content/stories/${s}.md`,
  gallery: (s) => `public/art/${s}/work.json`,
  tools: (s) => `src/pages/tools/${s}.astro`,
  'mysteries/uso': (s) => `src/data/uso/${s}.ts`,
};

describe('この日の作品から3つ', () => {
  it.each(Object.entries(picks))('%s names three works that exist, each with a short reason', (_, list) => {
    expect(list).toHaveLength(3);
    for (const { href, why } of list) {
      const [, kind, slug] = /^\/(.+)\/([a-z0-9-]+)\/$/.exec(href)!;
      expect(existsSync(FOLDERS[kind!]!(slug!)), href).toBe(true);
      expect([...why].length, why).toBeLessThanOrEqual(20);
    }
  });
});
