import { describe, expect, it } from 'vitest';
import { shiftYmd } from '../src/lib/daily';
import { REST_DAYS, TODAY_LIFE_START, sharedWords, todayLife, type TodayPerson } from '../src/lib/lives-today';

const person = (id: string, over: Partial<TodayPerson['data']> = {}): TodayPerson => ({
  id,
  data: {
    short: `名${id}`,
    born: 1950,
    publishedAt: new Date('2026-12-14'),
    draft: false,
    years: Array.from({ length: 30 }, (_, age) => ({ age, events: [`${id}のはなし。${'ながい文。'.repeat(8)}${String.fromCharCode(0x3041 + age)}`] })),
    ...over,
  },
});
const cast = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'].map((id) => person(id));
const days = Array.from({ length: 60 }, (_, i) => shiftYmd(TODAY_LIFE_START, i));

describe('todayLife', () => {
  it('tells one written year that has a next year', () => {
    for (const ymd of days) {
      const t = todayLife(cast, ymd)!;
      expect(t.lines).toEqual(t.person.data.years[t.age].events);
      expect(t.person.data.years[t.age + 1]).toBeDefined();
    }
  });

  it('gives the same answer for the same day and rests a person before they return', () => {
    const run = days.map((ymd) => todayLife(cast, ymd)!.person.id);
    expect(days.map((ymd) => todayLife([...cast].reverse(), ymd)!.person.id)).toEqual(run);
    run.forEach((id, i) => expect(run.slice(Math.max(0, i - REST_DAYS), i)).not.toContain(id));
    expect(new Set(run).size).toBe(cast.length);
  });

  it('does not change past days when someone joins later', () => {
    const joined = [...cast, person('z', { publishedAt: new Date(shiftYmd(TODAY_LIFE_START, 10)) })];
    for (const ymd of days.slice(0, 10)) expect(todayLife(joined, ymd)!.person.id).toBe(todayLife(cast, ymd)!.person.id);
  });

  it('prefers a year whose story goes on into the next', () => {
    const told = cast.map((p) => ({
      ...p,
      data: { ...p.data, years: p.data.years.map((y) => (y.age === 20 || y.age === 21 ? { age: y.age, events: [`灯台の話。${'ながい文。'.repeat(8)}${y.age}`] } : y)) },
    }));
    for (const ymd of days.slice(0, 5)) expect(todayLife(told, ymd)!.age).toBe(20);
  });

  it('does not give away how a finished life ends', () => {
    const ended = [person('a', { ended: true })];
    for (const ymd of days) expect(todayLife(ended, ymd)!.age).toBeLessThan(28);
  });

  it('is absent when no life is long enough', () => {
    expect(todayLife([person('a', { years: [{ age: 6, events: ['ながい文。'.repeat(9)] }] })], days[0])).toBeUndefined();
    expect(todayLife(cast.map((p) => ({ ...p, data: { ...p.data, draft: true } })), days[0])).toBeUndefined();
  });
});

describe('sharedWords', () => {
  it('counts words of two characters or more that both texts use', () => {
    expect(sharedWords('正職員の試験を受ける', '4月、正職員になる')).toBe(1);
    expect(sharedWords('雨がふる', '雨の日')).toBe(0);
  });
});
