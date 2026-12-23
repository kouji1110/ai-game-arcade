import { describe, expect, it } from 'vitest';
import { CURATED, HOME_PICKS, nextPicks, shelfOf, type Ref } from '../src/lib/next-picks';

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

  it('is deterministic, has no duplicates and mixes shelves when filling', () => {
    const a = nextPicks('game:zzz-a', all);
    expect(nextPicks('game:zzz-a', new Set(all))).toEqual(a);
    expect(new Set(a).size).toBe(a.length);
    expect(a).not.toContain('game:zzz-a');
    expect(new Set(a.map(shelfOf)).size).toBeGreaterThanOrEqual(2);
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
