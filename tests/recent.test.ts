import { describe, expect, it } from 'vitest';
import { newestWorks, shortDate } from '../src/lib/recent';

const item = (title: string, date: string) => ({ kind: 'ゲーム', title, href: `/${title}/`, at: new Date(date) });

describe('newestWorks', () => {
  it('returns the newest first and keeps the given order within a day', () => {
    const list = [item('a', '2026-12-12'), item('b', '2026-12-14'), item('c', '2026-12-13'), item('d', '2026-12-14')];
    expect(newestWorks(list, 3).map((x) => x.title)).toEqual(['b', 'd', 'c']);
  });

  it('handles short lists and non-positive counts', () => {
    expect(newestWorks([item('a', '2026-12-12')], 5)).toHaveLength(1);
    expect(newestWorks([item('a', '2026-12-12')], 0)).toEqual([]);
  });
});

describe('shortDate', () => {
  it('formats the date in Japan time', () => {
    expect(shortDate(new Date('2026-12-13T16:00:00Z'))).toBe('12/14');
    expect(shortDate(new Date('2026-01-05T00:00:00Z'))).toBe('1/5');
  });
});
