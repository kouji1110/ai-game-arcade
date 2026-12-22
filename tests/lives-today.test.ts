import { describe, expect, it } from 'vitest';
import { shiftYmd } from '../src/lib/daily';
import { REST_DAYS, TODAY_LIFE_START, answerLines, chosenToday, sharedWords, todayLife, type TodayPerson } from '../src/lib/lives-today';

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

describe('answerLines', () => {
  it('keeps only lines that make sense on their own', () => {
    expect(answerLines(['店を開く。', '丸は四十一個。', '4月、橋がかかる。'])).toEqual(['店を開く。', '4月、橋がかかる。']);
    for (const line of ['{{b}}に会う。', '1993年のこと。', '50歳の誕生日。', '祖父が亡くなる。', 'その夜、雨。', '4月、中学に入る。', '結果は二週間後に来た。', 'ナはそれをまねる。', 'あ'.repeat(81)])
      expect(answerLines([line]), line).toEqual([]);
  });
});

describe('todayLife', () => {
  it('offers three years of the same life, one of them the next year', () => {
    for (const ymd of days) {
      const t = todayLife(cast, ymd)!;
      expect(t.choices.filter((c) => c.right).map((c) => c.age)).toEqual([t.age + 1]);
      expect(new Set(t.choices.map((c) => c.age)).size).toBe(3);
      for (const c of t.choices) {
        expect(t.person.data.years[c.age].events).toContain(c.line);
        expect(c.age).not.toBe(t.age);
        if (!c.right) expect(Math.abs(c.age - t.age - 1)).toBeGreaterThanOrEqual(2);
      }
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

  it('prefers a year whose story goes on into the next', () => {
    const told = cast.map((p) => ({
      ...p,
      data: { ...p.data, years: p.data.years.map((y) => (y.age === 20 || y.age === 21 ? { age: y.age, events: [`灯台の話。${'ながい文。'.repeat(8)}${y.age}`] } : y)) },
    }));
    for (const ymd of days.slice(0, 5)) expect(todayLife(told, ymd)!.age).toBe(20);
  });

  it('does not give away how a finished life ends', () => {
    const ended = [person('a', { ended: true })];
    for (const ymd of days) expect(todayLife(ended, ymd)!.choices.map((c) => c.age)).not.toContain(29);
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

describe('chosenToday', () => {
  it('reads only an answer given on the same day', () => {
    expect(chosenToday('2026-12-22:27', '2026-12-22')).toBe(27);
    expect(chosenToday('2026-12-21:27', '2026-12-22')).toBeUndefined();
    expect(chosenToday('2026-12-22:lucia-berti', '2026-12-22')).toBeUndefined();
    expect(chosenToday(null, '2026-12-22')).toBeUndefined();
  });
});
