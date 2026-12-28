import { describe, expect, it } from 'vitest';
import { CURATED, FIRST_TIMERS, HOME_PICKS, nextPicks, shelfOf, unseenFirst, type Ref } from '../src/lib/next-picks';
import { luminance, wallFrom } from '../src/lib/picture-wall';

const all: Ref[] = [
  'game:oshiire', 'game:mannaka-no-ji', 'game:tateyomi', 'game:jidou-door', 'game:yosoku-henkan',
  'game:zzz-a', 'game:zzz-b', 'story:yoku-aru-goshitsumon', 'story:nijuuyojikan-eigyou',
  'art:danchi-monohoshi', 'art:shiranai-teiryujo', 'tool:kuji',
];

describe('nextPicks', () => {
  it('returns curated picks in order', () => {
    expect(nextPicks('game:oshiire', all)).toEqual(CURATED['game:oshiire']);
  });

  it('skips picks that are missing or the current page, and fills up', () => {
    const picks = nextPicks('game:mannaka-no-ji', all.filter((r) => r !== 'game:tateyomi'));
    expect(picks).toHaveLength(3);
    expect(picks).not.toContain('game:tateyomi');
    expect(picks).not.toContain('game:mannaka-no-ji');
    expect(picks.slice(0, 2)).toEqual(['game:oshiire', 'story:nijuuyojikan-eigyou']);
  });

  it('is deterministic, has no duplicates, and goes to shelves not seen yet', () => {
    const a = nextPicks('game:zzz-a', all);
    expect(nextPicks('game:zzz-a', new Set(all))).toEqual(a);
    expect(new Set(a).size).toBe(a.length);
    expect(a.map(shelfOf).toSorted()).toEqual(['game', 'story', 'tool']);
  });

  it('offers another game first after a game', async () => {
    const { readdirSync, readFileSync } = await import('node:fs');
    const games = readdirSync('public/play').filter((g) => !JSON.parse(readFileSync(`public/play/${g}/game.json`, 'utf8')).draft).map((g): Ref => `game:${g}`);
    for (const g of games) expect(shelfOf(nextPicks(g, [...games, ...all])[0]!), g).toBe('game');
    expect(nextPicks('game:zzz-a', all)[0]).toMatch(/^game:/);
    // The same after a story; a story further down among the chosen ones comes forward.
    expect(nextPicks('story:tonari-no-wifi', ['story:tonari-no-wifi', ...all]).map(shelfOf)[0]).toBe('story');
    expect(nextPicks('story:zzz', ['story:zzz', ...all])[0]).toMatch(/^story:/);
  });

  it('puts the next one of a row first', () => {
    const labs: Ref[] = [...all, 'lab:a', 'lab:b', 'trick:tama'];
    const picks = nextPicks('lab:a', labs, 3, 'lab:b');
    expect(picks[0]).toBe('lab:b');
    expect(picks.slice(1).map(shelfOf)).not.toContain('lab');
    expect(nextPicks('lab:a', all, 3, 'lab:gone')).not.toContain('lab:gone');
  });

  it('names only things that exist', async () => {
    const { existsSync } = await import('node:fs');
    const { EXPERIMENTS } = await import('../src/lib/lab/list');
    const { TRICKS } = await import('../src/lib/damashie/list');
    const { USO_CASES } = await import('../src/data/uso');
    const { TOOLS } = await import('../src/lib/tools');
    const there = (ref: Ref) => {
      const slug = ref.slice(ref.indexOf(':') + 1);
      switch (shelfOf(ref)) {
        case 'game': return existsSync(`public/play/${slug}/game.json`);
        case 'story': return existsSync(`src/content/stories/${slug}.md`);
        case 'art': return existsSync(`public/art/${slug}/work.json`) || existsSync(`src/pages/gallery/${slug}.astro`);
        case 'tool': return TOOLS.some((t) => t.slug === slug);
        case 'lab': return EXPERIMENTS.some((e) => e.slug === slug);
        case 'trick': return TRICKS.some((t) => t.slug === slug);
        case 'uso': return USO_CASES.some((c) => c.slug === slug);
        case 'zukan': return ['uchu', 'umi', 'mikuro', 'musubi', 'jikan', 'ana'].includes(slug);
        case 'film': return existsSync(`public/films/${slug}.jpg`);
        case 'life': return slug === 'tanpen';
      }
    };
    for (const ref of [...FIRST_TIMERS, ...Object.keys(CURATED) as Ref[], ...Object.values(CURATED).flat()]) expect(there(ref), ref).toBe(true);
  });

  it('returns fewer picks when little is available', () => {
    expect(nextPicks('tool:kuji', ['tool:kuji', 'game:oshiire'])).toEqual(['game:oshiire']);
  });
});

describe('HOME_PICKS', () => {
  it('only lists games that exist', async () => {
    const { existsSync } = await import('node:fs');
    for (const { slug } of HOME_PICKS) expect(existsSync(`public/play/${slug}/game.json`), slug).toBe(true);
  });
});

describe('the large one of 「次はこれ」', () => {
  it('is one that has not been opened yet; the order stays otherwise', () => {
    expect(unseenFirst(['a', 'b', 'c', 'd'], (x) => x === 'a' || x === 'c')).toEqual(['b', 'd', 'a', 'c']);
    expect(unseenFirst(['a', 'b'], () => false)).toEqual(['a', 'b']);
    expect(unseenFirst([], () => false)).toEqual([]);
    // After a game it is still a game, when one is left.
    const shelf = (x: string) => x.split(':')[0]!;
    expect(unseenFirst(['game:a', 'story:b', 'game:c'], (x) => x === 'game:a', shelf)).toEqual(['game:c', 'story:b', 'game:a']);
  });

  it('can be read on any colour a picture may have', () => {
    const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
    for (let r = 0; r < 256; r += 51) for (let g = 0; g < 256; g += 51) for (let b = 0; b < 256; b += 51) {
      const { wall, ink } = wallFrom([r, g, b]);
      const [x, y] = [luminance(rgb(wall)), luminance(rgb(ink))].toSorted((p, q) => q - p) as [number, number];
      expect((x + 0.05) / (y + 0.05), wall).toBeGreaterThan(4.5);
    }
  });
});
