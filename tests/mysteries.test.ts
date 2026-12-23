import { readdirSync, readFileSync, existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { handoutsOf, mysteryFormat, publishedMysteries, splitHandoutId } from '../src/lib/mysteries';
import { USO_CASES } from '../src/data/uso';
import { handoutPath, mysteriesPath, mysteryCoverPath, mysteryPath, sectionOf } from '../src/lib/paths';

const mystery = (id: string, publishedAt: string, draft = false) => ({
  id,
  data: { title: id, publishedAt: new Date(publishedAt), draft },
});
const handout = (id: string, kind: 'character' | 'gm', order: number, name = id) => ({
  id,
  data: { kind, order, name },
});

describe('publishedMysteries', () => {
  it('drops drafts and sorts newest first, then by title', () => {
    const input = [mystery('b', '2026-12-10'), mystery('c', '2026-12-11'), mystery('a', '2026-12-11'), mystery('d', '2026-12-12', true)];
    expect(publishedMysteries(input).map((m) => m.id)).toEqual(['a', 'c', 'b']);
  });
});

describe('mysteryFormat', () => {
  it('says whether a game master is needed', () => {
    expect(mysteryFormat({ players: 4, playTime: '約2時間', gameMaster: true })).toBe('4人＋進行役・約2時間');
    expect(mysteryFormat({ players: 3, playTime: '約1時間', gameMaster: false })).toBe('3人・進行役なし・約1時間');
  });
});

describe('handouts', () => {
  it('splits ids and rejects malformed ones', () => {
    expect(splitHandoutId('case/toko')).toEqual({ mystery: 'case', part: 'toko' });
    for (const bad of ['case', '/x', 'case/', 'a/b/c']) expect(() => splitHandoutId(bad)).toThrow();
  });

  it('keeps one mystery, characters by order and the GM guide last', () => {
    const all = [
      handout('case/gm', 'gm', 0),
      handout('case/b', 'character', 2),
      handout('other/x', 'character', 1),
      handout('case/a', 'character', 1),
    ];
    expect(handoutsOf('case', all).map((h) => h.id)).toEqual(['case/a', 'case/b', 'case/gm']);
  });

  it('builds paths and the nav section', () => {
    expect(mysteriesPath('/base/')).toBe('/base/mysteries/');
    expect(mysteryPath('/base', 'case')).toBe('/base/mysteries/case/');
    expect(handoutPath('/base/', 'case', 'gm')).toBe('/base/mysteries/case/gm/');
    expect(sectionOf('/base/', '/base/mysteries/case/gm/')).toBe('mysteries');
    expect(mysteryCoverPath('/base', 'case')).toBe('/base/covers/mysteries/case.jpg');
  });
});

describe('mystery content', () => {
  const dir = 'src/content/mysteries';
  const slugs = readdirSync(dir)
    .filter((f) => f.endsWith('.md'))
    .map((f) => f.slice(0, -3));

  it.each(slugs)('%s has one GM guide and as many character sheets as players', (slug) => {
    const intro = readFileSync(`${dir}/${slug}.md`, 'utf8');
    const players = Number(/^players:\s*(\d+)/m.exec(intro)?.[1]);
    expect(existsSync(`${dir}/${slug}`)).toBe(true);
    const kinds = readdirSync(`${dir}/${slug}`).map((f) => /^kind:\s*(\w+)/m.exec(readFileSync(`${dir}/${slug}/${f}`, 'utf8'))?.[1]);
    expect(kinds.filter((k) => k === 'gm')).toHaveLength(1);
    expect(kinds.filter((k) => k === 'character')).toHaveLength(players);
  });

  // Scripts to play and うそさがし hang on the same page, each by a poster of its own.
  it.each([...slugs, ...USO_CASES.map((c) => c.slug)])('%s has a poster, its sheet and a share card', (slug) => {
    const card = slugs.includes(slug) ? slug : `uso-${slug}`;
    for (const file of [
      `mystery-posters/${slug}.html`,
      `public/covers/mysteries/${slug}.jpg`,
      `public/og/pages/mysteries-${card}.png`,
    ]) expect(existsSync(file), file).toBe(true);
  });
});
