import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { PAGE_SEARCH, dataText, gameSearch, pageData, searchWords } from '../src/lib/search-words';

const page = { site: 'https://ai.degucha.com/', siteName: 'となり町', description: '説明。', image: 'https://ai.degucha.com/og.png' };

describe('what a search engine is told', () => {
  it('has words for entrances that exist, short enough for a result', () => {
    for (const [path, words] of Object.entries(PAGE_SEARCH)) {
      const file = `src/pages/${path.slice(0, -1)}`;
      expect(existsSync(`${file}.astro`) || existsSync(`${file}/index.astro`), path).toBe(true);
      expect([...words].length, path).toBeLessThanOrEqual(26);
    }
    expect(searchWords('games/')).toContain('無料');
    expect(searchWords('tools/warikan/')).toContain('割り勘');
    expect(searchWords('about/')).toBeUndefined();
  });
  it('names the kind of a game and for how many it is', () => {
    expect(gameSearch(['puzzle', 'word', 'touch'])).toBe('無料のことばのパズル');
    expect(gameSearch(['minna', 'strategy'], [1, 2])).toBe('2人で遊べる無料の作戦ゲーム');
    expect(gameSearch(['minna', 'word'], [3, 8])).toBe('3〜8人で遊べる無料のパーティーゲーム');
    expect(gameSearch(['rhythm', 'word'])).toBe('無料のリズムゲーム');
    expect(gameSearch(['touch'])).toBe('無料のブラウザゲーム');
  });
  it('tells the way to a page, and the work on it', () => {
    const [crumbs, game] = pageData({ ...page, path: 'games/daiya/', title: 'ダイヤ', work: { type: 'VideoGame', published: new Date('2026-12-12T00:00:00Z') } }) as any[];
    expect(crumbs.itemListElement.map((s: any) => [s.position, s.name, s.item])).toEqual([
      [1, 'となり町', 'https://ai.degucha.com/'], [2, 'ゲーム', 'https://ai.degucha.com/games/'], [3, 'ダイヤ', 'https://ai.degucha.com/games/daiya/'],
    ]);
    expect(game).toMatchObject({ '@type': ['VideoGame', 'WebApplication'], name: 'ダイヤ', offers: { price: '0' }, datePublished: '2026-12-12T00:00:00.000Z' });
    expect(pageData({ ...page, path: 'games/', title: 'ゲーム' })).toHaveLength(1);
    expect((pageData({ ...page, path: 'games/', title: 'ゲーム' })[0] as any).itemListElement).toHaveLength(2);
    expect((pageData({ ...page, path: '' })[0] as any)['@type']).toBe('WebSite');
  });
  it('cannot end the script it stands in', () => {
    expect(dataText({ name: '</script><b>' })).not.toContain('<');
    expect(JSON.parse(dataText({ name: '</script>' })).name).toBe('</script>');
  });
});
