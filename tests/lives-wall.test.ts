import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { hereAt, lastSpan, lifeLines, openingYear, tellOf, tellers, wallCaption, wallColumns, wallYears, yearAt, yearFrom, type WallPerson } from '../src/lib/lives-wall';
import { shiftYmd } from '../src/lib/daily';

const person = (id: string, born: number, ages: number[], ended = false): WallPerson => ({ id, short: id, born, country: '国', ended, ages });
const a = person('a', 1934, [0, 2, 10, 40], true);
const b = person('b', 1960, [0, 5, 14, 20]);

/** The people as they are written now. */
const real: WallPerson[] = readdirSync('src/content/lives').filter((f) => f.endsWith('.md')).map((f) => {
  const [, top] = readFileSync(`src/content/lives/${f}`, 'utf8').split(/^---$/m);
  const get = (key: string) => new RegExp(`^${key}: (.+)$`, 'm').exec(top!)?.[1] ?? '';
  return { id: f.slice(0, -3), short: get('short'), born: Number(get('born')), country: get('country'), ended: get('ended') === 'true', ages: [...top!.matchAll(/^\s+- age: (\d+)$/gm)].map((m) => Number(m[1])).toSorted((x, y) => x - y) };
});

describe('the wall of いくつもの一生', () => {
  it('knows who is there in a year', () => {
    expect([1933, 1934, 1935, 1974, 1975].map((y) => hereAt(a, y))).toEqual(['unborn', 'told', 'quiet', 'told', 'done']);
    // A life that is still being written does not end.
    expect(hereAt(b, 2020)).toBe('quiet');
    expect([wallCaption(b, 1950), wallCaption(b, 1965), wallCaption(a, 1990)]).toEqual(['1960年生まれ', '5歳', '40歳で完結']);
    expect(wallCaption({ born: 1960, ended: false, ages: [0, 1] }, 1970)).toBe('10歳 執筆中');
    expect(wallCaption({ born: 1960, ended: true, ages: [0, 1, 40] }, 1970)).toBe('10歳');
  });

  it('never says of a finished life that somebody died', () => {
    for (const y of [1974, 1975, 2020]) {
      const { head, text } = tellOf(a, y, '線');
      expect(`${head}${text}${wallCaption(a, y)}`).not.toMatch(/死|亡|いない|最期|最後/);
    }
    expect(tellOf(b, 1965, '川で泳ぐ。')).toEqual({ head: '1965年、bは5歳。', text: '川で泳ぐ。' });
    expect(tellOf(b, 1950).text).toContain('10年後に国で生まれます');
    expect(tellOf(b, 1966).text).toContain('まだ書いていません');
  });

  it('opens on a year with most of them alive, another one from day to day', () => {
    const days = Array.from({ length: 60 }, (_, i) => shiftYmd('2026-12-24', i));
    const years = days.map((d) => openingYear(real, d));
    for (const year of new Set(years)) {
      expect(real.filter((p) => ['told', 'quiet'].includes(hereAt(p, year))).length).toBeGreaterThanOrEqual(real.length * 0.7);
      expect(tellers(real, year).length).toBeGreaterThanOrEqual(5);
    }
    expect(new Set(years).size).toBeGreaterThan(5);
    expect(openingYear(real, days[0]!)).toBe(years[0]);
    // Two people who never lived at once still get a wall.
    expect(openingYear([person('x', 1800, [0], true), person('y', 1900, [0])], '2026-12-24')).toBeGreaterThanOrEqual(1800);
  });

  it('has something to tell in every year it can be moved to', () => {
    const { from, to } = wallYears(real);
    const empty = Array.from({ length: to - from + 1 }, (_, i) => from + i).filter((y) => tellers(real, y).length === 0);
    expect(empty.length).toBeLessThan((to - from) * 0.1);
  });

  it('draws every life from birth to the last written year, and a thread where two meet', () => {
    const s = lifeLines([{ ...a, scenes: [10] }, { ...b, scenes: [] }], [{ a: 'b', b: 'a', year: 1974 }, { a: 'a', b: 'nobody', year: 1974 }, { a: 'a', b: 'b', year: 1979 }]);
    expect([s.from, s.to, s.w, s.h]).toEqual([1934, 1980, 47, 3]);
    expect(s.lines[0]).toEqual({ id: 'a', y: 0.5, x0: 0.5, x1: 40.5, scenes: [10.5] });
    expect(s.meets).toEqual([{ x: 40.5, y0: 0.5, y1: 1.5 }]);
  });

  it('a finger on the ruler and the year above it agree', () => {
    for (let y = 1934; y <= 2044; y++) expect(yearFrom(yearAt(y, 1934, 2044) / 100, 1934, 2044)).toBe(y);
    expect([yearFrom(-1, 1934, 2044), yearFrom(2, 1934, 2044)]).toEqual([1934, 2044]);
  });

  it('ends every row full, however many people there are', () => {
    for (let n = 1; n < 60; n++) for (const cols of [3, 5, wallColumns(n)]) expect((n + lastSpan(n, cols)) % cols).toBe(0);
    expect([wallColumns(15), wallColumns(17), wallColumns(40)]).toEqual([8, 9, 12]);
    // Twenty-one and the visitor make two rows.
    expect(wallColumns(21)).toBe(11);
  });
});
