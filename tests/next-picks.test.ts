import { describe, expect, it } from 'vitest';
import { CURATED, HOME_PICKS, TODAY_PICKS, nextPicks, shelfOf, todayIndex, type Ref } from '../src/lib/next-picks';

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

describe('todayIndex', () => {
  it('moves to the next pick each day and wraps around', () => {
    const n = TODAY_PICKS.length;
    const a = todayIndex('2026-12-14', n);
    expect(todayIndex('2026-12-15', n)).toBe((a + 1) % n);
    const seen = new Set<number>();
    for (let d = 1; d <= n; d++) seen.add(todayIndex(`2027-01-0${d}`, n));
    expect(seen.size).toBe(n);
  });

  it('is safe for empty lists and bad keys', () => {
    expect(todayIndex('2026-12-14', 0)).toBe(0);
    expect(todayIndex('nope', 5)).toBe(0);
  });

  it('only lists works that exist as game folders or story files', async () => {
    const { existsSync } = await import('node:fs');
    for (const ref of [...TODAY_PICKS, ...HOME_PICKS.map((p): Ref => `game:${p.slug}`)]) {
      const slug = ref.slice(ref.indexOf(':') + 1);
      const path = shelfOf(ref) === 'game' ? `public/play/${slug}/game.json` : `src/content/stories/${slug}.md`;
      expect(existsSync(path), ref).toBe(true);
    }
  });
});
