import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { HEN, henOrder } from '../src/lib/hen';

/** Where the source of a page of the site lies. */
const source = (path: string): string => {
  const [, kind, slug] = /^(\w+)\/([\w-]+)\/$/.exec(path)!;
  return { games: `public/play/${slug}/game.json`, stories: `src/content/stories/${slug}.md`, gallery: slug === 'kanban' ? 'src/pages/gallery/kanban.astro' : `public/art/${slug}/work.json`, log: `src/pages/log/${slug}.astro` }[kind!]!;
};

describe('変なのを1つだけ', () => {
  it('leads to ten works that exist', () => {
    expect(new Set(HEN).size).toBe(10);
    for (const path of HEN) expect(existsSync(source(path)), path).toBe(true);
  });
  it('gives each of the ten once', () => {
    expect(henOrder(() => 0.3).toSorted()).toEqual([...HEN].toSorted());
  });
});
