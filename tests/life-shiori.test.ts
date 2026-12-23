import { describe, expect, it } from 'vitest';
import { lifeNews, markLife, newsBadge, newsLabel, nextAge, parseLifeShiori } from '../src/lib/life-shiori';

describe('parseLifeShiori', () => {
  it('reads good entries and drops broken ones', () => {
    const raw = JSON.stringify({
      a: { read: 3, seen: 12, at: 5 },
      b: { seen: 4 },
      c: { read: 2 },
      d: 'x',
      e: { read: 1.5, seen: 999, at: 'no' },
    });
    expect(parseLifeShiori(raw)).toEqual({ a: { read: 3, seen: 12, at: 5 }, b: { read: -1, seen: 4, at: 0 } });
  });
  it('never throws', () => {
    expect(parseLifeShiori(null)).toEqual({});
    expect(parseLifeShiori('{')).toEqual({});
    expect(parseLifeShiori('[1]')).toEqual({});
  });
});

describe('markLife', () => {
  it('only moves forward', () => {
    let s = markLife({}, 'a', { seen: 10 }, 1);
    s = markLife(s, 'a', { read: 4 }, 2);
    s = markLife(s, 'a', { read: 2, seen: 8 }, 3);
    expect(s.a).toEqual({ read: 4, seen: 10, at: 3 });
  });
  it('keeps the newest entries when there are too many', () => {
    let s = {};
    for (let i = 0; i < 305; i++) s = markLife(s, `p${i}`, { seen: 1 }, i);
    expect(Object.keys(s)).toHaveLength(300);
    expect(s).not.toHaveProperty('p0');
    expect(s).toHaveProperty('p304');
  });
});

describe('lifeNews', () => {
  const ages = [0, 1, 3, 5, 7, 8, 10, 12, 13, 14];
  it('says nothing to a first-time reader', () => {
    const n = lifeNews(undefined, ages);
    expect(n).toEqual({ added: [] });
    expect(newsLabel(n)).toBe('');
    expect(newsBadge(n)).toBe('');
    expect(nextAge(n)).toBeUndefined();
  });
  it('lists years added since the last visit and resumes where reading stopped', () => {
    const n = lifeNews({ read: 5, seen: 12, at: 0 }, ages);
    expect(n).toEqual({ added: [13, 14], resume: 7 });
    expect(newsLabel(n)).toBe('前に来たときから 2年ぶん増えました');
    expect(newsBadge(n)).toBe('2年ぶん増えた');
    expect(nextAge(n)).toBe(7);
  });
  it('opens the first new year when everything else was read, or nothing was', () => {
    expect(nextAge(lifeNews({ read: 12, seen: 12, at: 0 }, ages))).toBe(13);
    expect(nextAge(lifeNews({ read: -1, seen: 12, at: 0 }, ages))).toBe(13);
  });
  it('points to the rest when nothing was added', () => {
    const n = lifeNews({ read: 8, seen: 14, at: 0 }, ages);
    expect(newsLabel(n)).toBe('10歳から続きがあります');
    expect(newsBadge(n)).toBe('10歳から続き');
    expect(newsLabel(lifeNews({ read: 14, seen: 14, at: 0 }, ages))).toBe('');
  });
});
