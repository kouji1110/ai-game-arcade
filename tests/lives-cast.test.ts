import { describe, expect, it } from 'vitest';
import { castOf, knotsIn, meetsOf } from '../src/lib/lives-cast';

const line = (age: number, ...events: string[]) => ({ age, events });
const person = (id: string, born: number, years: { age: number; events: string[] }[], day = '2026-12-01', draft = false) => ({
  id,
  data: { name: `${id}・姓`, short: id.toUpperCase(), born, country: '国', ended: false, draft, publishedAt: new Date(day), years },
});
const people = [
  person('b', 1960, [line(0, '生まれる。'), line(10, '{{a}}に道を聞く。')], '2026-12-02'),
  person('a', 1934, [line(36, '子どもに道を教える。{{b}}という子だった。'), line(2, '歩く。')]),
  person('c', 1950, [line(20, '{{b}}とぶつかる。')], '2026-12-03'),
  person('d', 1900, [line(1, '{{a}}')], '2026-12-04', true),
];

describe('the cast of the wall and the 年表', () => {
  it('has everybody who is published, the oldest first, with first lines in plain words', () => {
    const cast = castOf(people, [{ id: 'a/02', data: { age: 2, title: '場面', draft: false } }]);
    expect(cast.map((p) => p.id)).toEqual(['a', 'c', 'b']);
    expect(cast[0]).toMatchObject({ short: 'A', ages: [2, 36], scenes: [2], lines: { 2: '歩く。', 36: '子どもに道を教える。Bという子だった。' } });
    expect(new Set(cast.map((p) => p.hue)).size).toBe(3);
  });

  it('counts a meeting once a year, also when both tell of it', () => {
    expect(meetsOf(people)).toHaveLength(2);
    expect(meetsOf(people).every((m) => m.year === 1970)).toBe(true);
  });

  it('puts together all who are joined in a year, through a third as well', () => {
    expect(knotsIn(meetsOf(people), 1970).map((k) => k.toSorted())).toEqual([['a', 'b', 'c']]);
    expect(knotsIn(meetsOf(people), 1971)).toEqual([]);
    const two = [{ a: 'a', b: 'b', year: 1 }, { a: 'c', b: 'd', year: 1 }];
    expect(knotsIn(two, 1)).toHaveLength(2);
    expect(knotsIn([...two, { a: 'b', b: 'c', year: 1 }], 1).map((k) => k.toSorted())).toEqual([['a', 'b', 'c', 'd']]);
  });
});
