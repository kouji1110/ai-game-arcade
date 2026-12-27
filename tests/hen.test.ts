import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { HEN, addHen, nextHen, parseHen } from '../src/lib/hen';

/** Where the source of a page of the site lies. */
const source = (path: string): string => {
  if (path === 'machi/#ana') return 'src/scripts/machi/ana.ts';
  const [, kind, slug] = /^(\w+)\/([\w-]+)\/$/.exec(path)!;
  return { games: `public/play/${slug}/game.json`, stories: `src/content/stories/${slug}.md`, gallery: slug === 'kanban' ? 'src/pages/gallery/kanban.astro' : `public/art/${slug}/work.json`, log: `src/pages/log/${slug}.astro` }[kind!]!;
};

describe('変なのを1つだけ', () => {
  it('leads to ten works that exist', () => {
    expect(new Set(HEN).size).toBe(10);
    for (const path of HEN) expect(existsSync(source(path)), path).toBe(true);
  });
  it('gives each of the ten once, over many openings of the home page, those to touch first', () => {
    let opened: string[] = [];
    const got: string[] = [];
    for (let i = 0; i < 20; i++) {
      // As kept between visits: written and read again.
      const next = nextHen(parseHen(JSON.stringify(opened)), () => 0.7);
      got.push(next);
      opened = addHen(opened, next);
    }
    expect(got.slice(0, 10).toSorted()).toEqual([...HEN].toSorted());
    expect(got.slice(10).toSorted()).toEqual([...HEN].toSorted());
    expect(got[9]).toBe('stories/tate-wa-otto/');
    expect(got[10]).not.toBe(got[9]);
  });
  it('takes nonsense in the store for nothing', () => {
    expect(parseHen('{')).toEqual([]);
    expect(parseHen('["x", 3, "games/norimaki/"]')).toEqual(['games/norimaki/']);
  });
});
