import { describe, expect, it } from 'vitest';
import { shiftYmd } from '../src/lib/daily';
import { REST_DAYS, TODAY_LIFE_START, chosenToday, hiddenLines, todayLife, type TodayPerson } from '../src/lib/lives-today';

const person = (id: string, over: Partial<TodayPerson['data']> = {}): TodayPerson => ({
  id,
  data: {
    short: `名${id}`,
    born: 1950,
    country: `国${id}`,
    publishedAt: new Date('2026-12-14'),
    draft: false,
    years: Array.from({ length: 30 }, (_, age) => ({ age, events: [`${id}の${age}つめのできごと。`] })),
    ...over,
  },
});
const cast = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'].map((id) => person(id));
const days = Array.from({ length: 60 }, (_, i) => shiftYmd(TODAY_LIFE_START, i));

describe('hiddenLines', () => {
  it('drops lines that give the answer away', () => {
    expect(hiddenLines(['{{b}}に会う。', 'ルシアが笑う。', '1993年のこと。', '雨がふる。'], ['ルシア'])).toEqual(['雨がふる。']);
  });
});

describe('todayLife', () => {
  it('offers three people of three countries, all written at that age, one of them right', () => {
    for (const ymd of days) {
      const t = todayLife(cast, ymd)!;
      expect(t.choices.filter((c) => c.right).map((c) => c.person.id)).toEqual([t.person.id]);
      expect(new Set(t.choices.map((c) => c.person.data.country)).size).toBe(3);
      for (const c of t.choices) expect(c.lines).toHaveLength(1);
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

  it('puts the right answer in every place over the days', () => {
    expect(new Set(days.map((ymd) => todayLife(cast, ymd)!.choices.findIndex((c) => c.right))).size).toBe(3);
  });

  it('prefers a year with enough told in it', () => {
    const long = '長いできごと。'.repeat(12);
    const told = cast.map((p) => ({ ...p, data: { ...p.data, years: p.data.years.map((y) => (y.age === 20 ? { age: 20, events: [long] } : y)) } }));
    for (const ymd of days.slice(0, 5)) expect(todayLife(told, ymd)!.age).toBe(20);
  });

  it('is absent when there are not three lives to choose from', () => {
    expect(todayLife(cast.slice(0, 2), days[0])).toBeUndefined();
    expect(todayLife(cast.map((p) => ({ ...p, data: { ...p.data, country: '同じ国' } })), days[0])).toBeUndefined();
    expect(todayLife(cast.map((p) => ({ ...p, data: { ...p.data, draft: true } })), days[0])).toBeUndefined();
  });
});

describe('chosenToday', () => {
  it('reads only a choice made on the same day', () => {
    expect(chosenToday('2026-12-22:lucia-berti', '2026-12-22')).toBe('lucia-berti');
    expect(chosenToday('2026-12-21:lucia-berti', '2026-12-22')).toBeUndefined();
    expect(chosenToday(null, '2026-12-22')).toBeUndefined();
    expect(chosenToday('x', '2026-12-22')).toBeUndefined();
  });
});
