import { describe, expect, it } from 'vitest';
import { collectTags, isNew, publishedGames, tagLabel } from '../src/lib/games';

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

describe('isNew', () => {
  const now = new Date('2026-12-11T12:00:00Z');

  it('is true within the window', () => {
    expect(isNew(new Date('2026-12-06'), now)).toBe(true);
  });

  it('is false outside the window', () => {
    expect(isNew(new Date('2026-12-01'), now)).toBe(false);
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
