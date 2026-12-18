/** 同じ年の4人: 問題づくり（決まった問題・年れいのはなれ・同じ年がつづかない）と、data.js が古くないこと。 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { GAP, NO_REPEAT_DAYS, SCHEDULE_GAP, candidates, countRight, cycleOrder, dailyPuzzle, dayIndex, dayNumber, extendSchedule, fromEntry, findCrossings, hideSelf, practicePuzzle } from '../public/play/onaji-toshi/logic.js';
import type { OnajiData, OnajiDay } from '../public/play/onaji-toshi/logic.js';
import { FIRST_DAY, buildData, readSchedule, render, renderSchedule } from '../scripts/onaji-toshi-data.mjs';

const dataFile = 'public/play/onaji-toshi/data.js';
const committed = readFileSync(dataFile, 'utf-8');
const data = JSON.parse(committed.slice(committed.indexOf('{', committed.indexOf('ONAJI_TOSHI_DATA')), committed.lastIndexOf('}') + 1)) as OnajiData;
const shift = (ymd: string, n: number) => new Date(Date.parse(`${ymd}T00:00:00Z`) + n * 86400e3).toISOString().slice(0, 10);

const person = (slug: string, born: number, country: string, ages: number[]) => ({
  slug, name: slug, short: slug, born, bornPlace: 'x', country, hue: 0,
  years: ages.map((age) => ({ age, events: [`${slug}の${age}才`] })),
});
/** n 個の出題年がある、作りもののデータ（2000年からの n 年、4人がそろう）。 */
function fake(n: number): OnajiData {
  const ages = [0, 10, 20, 30];
  const people = ages.map((a, i) => person(`p${i}`, 2000 - a, i % 2 ? 'A国' : 'B国', Array.from({ length: n }, (_, k) => a + k)));
  return { people };
}

describe('data.js', () => {
  it('人物の文章と同じ内容（古ければ npm run onaji-data）', () => {
    expect(committed === render(buildData()), 'public/play/onaji-toshi/data.js が古い。npm run onaji-data を実行してください').toBe(true);
  });
});

describe('出題できる年', () => {
  const cs = candidates(data);
  it('年がある', () => expect(cs.length).toBeGreaterThan(0));
  it('どの年も、4人の年れいが GAP 以上はなれていて、その年の文がある', () => {
    for (const c of cs) {
      expect(c.set).toHaveLength(4);
      const ages = c.set.map((e) => e.age).sort((a, b) => a - b);
      for (let i = 1; i < 4; i++) expect(ages[i] - ages[i - 1]).toBeGreaterThanOrEqual(GAP);
      for (const e of c.set) {
        expect(e.person.born + e.age).toBe(c.year);
        expect(e.events.length).toBeGreaterThan(0);
      }
      expect(new Set(c.set.map((e) => e.person.slug)).size).toBe(4);
    }
  });
  it('4人がそろわない年は出さない', () => {
    const lone = candidates({ people: [person('a', 1990, 'A', [0, 1]), person('b', 1991, 'B', [0])] });
    expect(lone).toEqual([]);
    const close = candidates({ people: [0, 2, 4, 6].map((a, i) => person(`p${i}`, 2000 - a, 'A', [a])) });
    expect(close).toEqual([]);
  });
  it('国が多い組、年れいがはなれた組をえらぶ', () => {
    const people = [0, 6, 12, 18, 40].map((a, i) => person(`p${i}`, 2000 - a, i === 2 ? 'X' : 'Y', [a]));
    const c = candidates({ people })[0];
    const ages = c.set.map((e) => e.age);
    expect(ages).toContain(12);
    expect(Math.max(...ages) - Math.min(...ages)).toBe(40);
  });
  it('ほかの人の名前が文に出る組は、さける', () => {
    const people = [0, 10, 20, 30, 40].map((a, i) => person(`p${i}`, 2000 - a, 'Y', [a]));
    people[0].years[0].events = ['{{p1}} {{p2}} {{p3}} {{p4}}'];
    const c = candidates({ people })[0];
    expect(c.set.map((e) => e.person.slug)).not.toContain('p0');
  });
});

describe('日がわりの問題', () => {
  it('同じ日付なら同じ問題', () => {
    for (const d of ['2026-12-18', '2027-01-01', '2030-06-15']) {
      expect(dailyPuzzle(data, d)).toEqual(dailyPuzzle(data, d));
    }
  });
  it('出来事の {{...}} は名前になり、答えの番号は4人を指す', () => {
    const p = dailyPuzzle(data, '2026-12-18')!;
    expect(JSON.stringify(p)).not.toContain('{{');
    expect(p.entries.map((e) => e.answer).sort()).toEqual([0, 1, 2, 3]);
    expect(p.people.map((x) => x.age)).toEqual(p.people.map((x) => x.age).sort((a, b) => a - b));
    expect(countRight(p, p.entries.map((e) => e.answer))).toBe(4);
    expect(countRight(p, [-1, -1, -1, -1])).toBe(0);
  });
  it('出来事の並びは日によってかわる', () => {
    const orders = new Set<string>();
    for (let i = 0; i < 30; i++) orders.add(dailyPuzzle(data, shift('2026-12-18', i))!.entries.map((e) => e.answer).join(''));
    expect(orders.size).toBeGreaterThan(5);
  });
  it('つづく7日に、同じ年が出ない（年が7つ以上あるとき）', () => {
    for (const n of [7, 8, 11, 13, 26, 40]) {
      const d = fake(n);
      expect(candidates(d).length).toBe(Math.min(n, candidates(d).length));
      const cn = candidates(d).length;
      const years: number[] = [];
      for (let i = 0; i < cn * 12; i++) years.push(candidates(d)[dayIndex(cn, shift('2026-12-01', i))].year);
      for (let i = 0; i + NO_REPEAT_DAYS <= years.length; i++) {
        expect(new Set(years.slice(i, i + NO_REPEAT_DAYS)).size, `n=${n} day ${i}`).toBe(NO_REPEAT_DAYS);
      }
    }
  });
  it('いまのデータでも、つづく7日に同じ年が出ない', () => {
    const cs = candidates(data);
    expect(cs.length).toBeGreaterThanOrEqual(NO_REPEAT_DAYS);
    const years: number[] = [];
    for (let i = 0; i < 400; i++) years.push(cs[dayIndex(cs.length, shift('2026-12-01', i))].year);
    for (let i = 0; i + NO_REPEAT_DAYS <= years.length; i++) expect(new Set(years.slice(i, i + NO_REPEAT_DAYS)).size).toBe(NO_REPEAT_DAYS);
  });
  it('1周のうちは、すべての年が1回ずつ出る', () => {
    const n = 26;
    expect([...cycleOrder(n, 3)].sort((a, b) => a - b)).toEqual(Array.from({ length: n }, (_, i) => i));
  });
  it('年が少ないときも、あるものだけで回る', () => {
    expect(dayIndex(1, '2026-12-20')).toBe(0);
    expect(dailyPuzzle({ people: [] }, '2026-12-18')).toBeNull();
    for (let i = 0; i < 20; i++) expect([0, 1, 2]).toContain(dayIndex(3, shift('2026-12-01', i)));
  });
  it('日付の数え方', () => {
    expect(dayNumber('2020-01-02') - dayNumber('2020-01-01')).toBe(1);
  });
});

describe('れんしゅう', () => {
  it('種が同じなら同じ問題、ちがえばいろいろな年が出る', () => {
    expect(practicePuzzle(data, 5)).toEqual(practicePuzzle(data, 5));
    const years = new Set<number>();
    for (let s = 0; s < 40; s++) years.add(practicePuzzle(data, s)!.year);
    expect(years.size).toBeGreaterThan(3);
    expect(practicePuzzle({ people: [] }, 1)).toBeNull();
  });
});

describe('日わりの表（schedule.js）', () => {
  const text = readFileSync('public/play/onaji-toshi/schedule.js', 'utf-8');
  const table = readSchedule(text) as OnajiDay[];
  it('書きだした形のまま（手で書きかえていない）', () => {
    expect(renderSchedule(table)).toBe(text);
  });
  it('12/18 から1日ずつ、すき間なく並び、どの行も今のデータで4人がそろう', () => {
    expect(table[0]).toEqual(FIRST_DAY);
    table.forEach((e, i) => {
      expect(e.day).toBe(shift(FIRST_DAY.day, i));
      expect(fromEntry(data, e), e.day).not.toBeNull();
      expect(new Set(e.slugs).size).toBe(4);
    });
  });
  it('表にある日は、表の年と4人で出す', () => {
    for (const e of table.slice(0, 10)) {
      const p = dailyPuzzle(data, e.day, table)!;
      expect(p.year).toBe(e.year);
      expect(p.people.map((x) => x.slug)).toEqual(e.slugs);
    }
  });
  it('のばしても、今日までの行は変わらない。データがふえても同じ', () => {
    const d = fake(30);
    const first = extendSchedule([], d, '2027-01-01', 10);
    expect(first[0].day).toBe('2027-01-01');
    expect(first).toHaveLength(11);
    const more = fake(40);
    const again = extendSchedule(first, more, '2027-01-05', 10);
    expect(again.slice(0, 5)).toEqual(first.slice(0, 5));
    expect(again[again.length - 1].day).toBe('2027-01-15');
    for (let i = 1; i < again.length; i++) expect(again[i].day).toBe(shift(again[i - 1].day, 1));
  });
  it(`${SCHEDULE_GAP}日のうちに同じ年は出ず、まだ出ていない年が先に出る`, () => {
    const t = extendSchedule([], fake(40), '2027-01-01', 60);
    for (let i = 0; i + SCHEDULE_GAP <= t.length; i++) expect(new Set(t.slice(i, i + SCHEDULE_GAP).map((e) => e.year)).size).toBe(SCHEDULE_GAP);
    expect(new Set(t.slice(0, 40).map((e) => e.year)).size).toBe(40);
  });
  it('表の行の文が足りなければ、計算で出す', () => {
    const bad = [{ day: '2026-12-18', year: 1700, slugs: ['a', 'b', 'c', 'd'] }];
    expect(dailyPuzzle(data, '2026-12-18', bad)).toEqual(dailyPuzzle(data, '2026-12-18'));
  });
});

describe('本人の名前', () => {
  it('文の中の本人の名前は「この人」になる', () => {
    expect(hideSelf('ルシア・ベルティは局に入る。ルシアの兄。', { name: 'ルシア・ベルティ', short: 'ルシア' })).toBe('この人は局に入る。この人の兄。');
    const p = dailyPuzzle(data, '2026-12-18')!;
    for (const x of p.people) for (const l of x.lines) expect(l).not.toContain(x.short);
  });
});

describe('すれちがいの発見', () => {
  const p = (slug: string, born: number, years: { age: number; events: string[] }[]) => ({ slug, name: slug, short: slug, born, bornPlace: '', country: '', hue: 0, years });
  const data: OnajiData = {
    people: [
      p('a', 1900, [{ age: 30, events: ['{{b}}に会う'] }, { age: 40, events: ['{{b}}と{{x}}'] }]),
      p('b', 1910, [{ age: 25, events: ['{{c}}の手紙'] }]),
      p('c', 1920, []),
      p('d', 1930, [{ age: 5, events: ['{{d}}は自分'] }]),
      p('x', 1940, []),
    ],
  };
  const puzzle = { year: 1935, people: ['a', 'b', 'c', 'd'].map((slug) => ({ slug })), entries: [] } as never;
  it('同じ年を先に、同じ組は年の近い1つだけ、4人の外の人と本人は数えない', () => {
    expect(findCrossings(data, puzzle)).toEqual([
      { from: 'b', to: 'c', year: 1935, age: 25, same: true },
      { from: 'a', to: 'b', year: 1930, age: 30, same: false },
    ]);
  });
  it('本物のデータでも、出てくる人は4人のうちのだれか', () => {
    const real = buildData() as OnajiData;
    const pz = dailyPuzzle(real, '2026-12-18', readSchedule(readFileSync('public/play/onaji-toshi/schedule.js', 'utf-8')))!;
    const slugs = pz.people.map((x) => x.slug);
    for (const c of findCrossings(real, pz)) expect(slugs).toContain(c.to);
  });
});
