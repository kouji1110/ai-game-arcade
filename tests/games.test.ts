import { describe, expect, it } from 'vitest';
import { cardTags, collectTags, narrowingTags, publishedGames, tagLabel, tagNote, firstSentence } from '../src/lib/games';

const entry = (id: string, publishedAt: string, tags: string[], draft = false) => ({
  id,
  data: { title: id, publishedAt: new Date(publishedAt), tags, draft },
});

describe('publishedGames', () => {
  it('drops drafts and sorts newest first, then by title', () => {
    const input = [
      entry('b', '2026-12-10', ['x']),
      entry('a', '2026-12-11', ['x']),
      entry('d', '2026-12-12', ['x'], true),
      entry('c', '2026-12-11', ['x']),
    ];
    expect(publishedGames(input).map((g) => g.id)).toEqual(['a', 'c', 'b']);
  });

  it('does not mutate the input array', () => {
    const input = [entry('b', '2026-12-10', ['x']), entry('a', '2026-12-11', ['x'])];
    const snapshot = input.map((g) => g.id);
    publishedGames(input);
    expect(input.map((g) => g.id)).toEqual(snapshot);
  });
});

describe('collectTags', () => {
  it('counts tags and sorts by count then name', () => {
    const input = [
      entry('a', '2026-12-10', ['puzzle', 'action']),
      entry('b', '2026-12-10', ['action']),
      entry('c', '2026-12-10', ['casual']),
    ];
    expect(collectTags(input)).toEqual([
      { tag: 'action', count: 2 },
      { tag: 'casual', count: 1 },
      { tag: 'puzzle', count: 1 },
    ]);
  });
});

describe('tagLabel', () => {
  it('returns a Japanese label for known tags', () => {
    expect(tagLabel('action')).toBe('アクション');
  });

  it('falls back to the raw tag', () => {
    expect(tagLabel('unknown-tag')).toBe('unknown-tag');
  });
});

describe('tagNote', () => {
  it('explains tags whose label is not self-evident', () => {
    expect(tagNote('screen-reader')).toContain('画面読み上げ');
    expect(tagNote('action')).toBeUndefined();
  });
});

describe('cardTags', () => {
  it('leaves off tags that nearly every game has', () => {
    expect(cardTags(['puzzle', 'touch', 'kodomo'])).toEqual(['puzzle', 'kodomo']);
  });
});

describe('narrowingTags', () => {
  it('drops tags that every game has', () => {
    const tags = [
      { tag: 'touch', count: 3 },
      { tag: 'puzzle', count: 1 },
    ];
    expect(narrowingTags(tags, 3)).toEqual([{ tag: 'puzzle', count: 1 }]);
  });
});

describe('firstSentence', () => {
  it('keeps the text up to the first 「。」', () => {
    expect(firstSentence('夜店の金魚すくい。紙が弱る。')).toBe('夜店の金魚すくい。');
  });
  it('returns text without 「。」 unchanged', () => {
    expect(firstSentence('短い説明')).toBe('短い説明');
  });
});
