/** 何歳のときの話？: 年のえらび方（答えが文に出ない・一生の全体から）、点、日わりの表、data.js が古くないこと。 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  MIN_YEARS, NO_REPEAT_DAYS, ROUNDS, dailyPuzzle, extendSchedule, makePuzzle, markOf, pickAges, practicePuzzle, scoreOf, shareText, totalOf, usablePeople, usableYears,
} from '../public/play/nansai-no-toki/logic.js';
import type { NansaiData, NansaiDay } from '../public/play/nansai-no-toki/logic.js';
import { buildData, readNansaiSchedule, renderNansai } from '../scripts/onaji-toshi-data.mjs';

const committed = readFileSync('public/play/nansai-no-toki/data.js', 'utf-8');
const data = JSON.parse(committed.slice(committed.indexOf('{'), committed.lastIndexOf('}') + 1)) as NansaiData;
const schedule = readNansaiSchedule(readFileSync('public/play/nansai-no-toki/schedule.js', 'utf-8')) as NansaiDay[];

const fakePerson = (slug: string, n: number) => ({
  slug, name: slug, short: slug, born: 1950, bornPlace: 'x', country: 'A国', hue: 0,
  years: Array.from({ length: n }, (_, age) => ({ age, events: [`${slug}の年。台所の窓から川が見えた。夕方には船の汽笛がきこえた。`] })),
});

describe('data.js', () => {
  it('人物の文章と同じ内容（古ければ npm run onaji-data）', () => {
    expect(committed === renderNansai(buildData()), 'public/play/nansai-no-toki/data.js が古い。npm run onaji-data を実行してください').toBe(true);
  });
});

describe('出せる年', () => {
  it('本人の年齢や西暦が書いてある年・短すぎる年は出さない', () => {
    const p = fakePerson('a', 3);
    p.years[1].events = ['12歳の春、引っ越す。荷物は少なかった。台所の窓が大きかった。'];
    p.years[2].events = ['短い。'];
    expect(usableYears(p).map((y) => y.age)).toEqual([0]);
    const q = fakePerson('b', 1);
    q.years[0].events = ['1986年の4月、学校で水を飲む。茶色い水だった。紙のコップをつぶした。'];
    expect(usableYears(q)).toHaveLength(0);
  });
  it('出せる人は、出せる年が MIN_YEARS 以上ある人', () => {
    expect(usablePeople({ people: [fakePerson('a', MIN_YEARS - 1), fakePerson('b', MIN_YEARS)] }).map((p) => p.slug)).toEqual(['b']);
    expect(usablePeople(data).length).toBeGreaterThanOrEqual(6);
  });
  it('5つの年は、一生を5つに分けた区間から1つずつ（同じ seed なら同じ）', () => {
    const p = fakePerson('a', 50);
    const ages = pickAges(p, 42)!;
    expect(ages).toHaveLength(ROUNDS);
    ages.forEach((a, k) => {
      expect(a).toBeGreaterThanOrEqual(k * 10);
      expect(a).toBeLessThan((k + 1) * 10);
    });
    expect(pickAges(p, 42)).toEqual(ages);
    expect(pickAges(fakePerson('c', 4), 1)).toBeNull();
  });
});

describe('点', () => {
  it('ぴったり100点、1年ごとに7点へり、0点より下がらない', () => {
    expect(scoreOf(30, 30)).toBe(100);
    expect(scoreOf(27, 30)).toBe(79);
    expect(scoreOf(0, 80)).toBe(0);
  });
  it('印は ◎ ○ △ ×', () => {
    expect([0, 2, 5, 6].map((d) => markOf(10 + d, 10))).toEqual(['◎', '○', '△', '×']);
  });
  it('合計と送る文（4行まで）', () => {
    const pz = makePuzzle({ people: [fakePerson('a', 50)] }, 'a', [1, 11, 21, 31, 41], 7)!;
    const guesses = pz.rounds.map((r) => r.age);
    expect(totalOf(pz, guesses)).toBe(500);
    const text = shareText(pz, guesses, '12/21');
    expect(text.split('\n').length).toBeLessThanOrEqual(4);
    expect(text).toContain('500点');
    expect(text).toContain('◎◎◎◎◎');
  });
  it('出す順は年齢の順とはかぎらず、ほかの人の名前は短い名前になる', () => {
    const d: NansaiData = { people: [fakePerson('a', 50), { ...fakePerson('b', 1), short: 'ビー' }] };
    d.people[0].years[3].events = ['{{b}}と会う。駅のホームで、長い話をした。帰りの電車は混んでいた。'];
    const pz = makePuzzle(d, 'a', [1, 3, 21, 31, 41], 99)!;
    expect(pz.rounds.find((r) => r.age === 3)!.lines[0]).toContain('ビーと会う');
    const orders = new Set([1, 2, 3, 4, 5, 6].map((s) => makePuzzle(d, 'a', [1, 3, 21, 31, 41], s)!.rounds.map((r) => r.age).join()));
    expect(orders.size).toBeGreaterThan(1);
  });
});

describe('今日の問題', () => {
  it('表の日は表どおりの人と年', () => {
    const row = schedule[0];
    const pz = dailyPuzzle(data, row.day, schedule)!;
    expect(pz.person.slug).toBe(row.slug);
    expect(pz.rounds.map((r) => r.age).sort((a, b) => a - b)).toEqual([...row.ages].sort((a, b) => a - b));
    expect(pz.person.last).toBeGreaterThanOrEqual(Math.max(...row.ages));
  });
  it('表にない日も、同じ日なら同じ問題', () => {
    const a = dailyPuzzle(data, '2031-05-05');
    expect(a).toEqual(dailyPuzzle(data, '2031-05-05'));
    expect(a!.rounds).toHaveLength(ROUNDS);
  });
  it('表をのばしても今日までの行は変わらず、同じ人は近い日にくり返さない', () => {
    const next = extendSchedule(schedule, data, schedule[2].day, 30);
    expect(next.slice(0, 3)).toEqual(schedule.slice(0, 3));
    const gap = Math.min(NO_REPEAT_DAYS, usablePeople(data).length - 1);
    for (let i = 1; i < next.length; i++) {
      const recent = next.slice(Math.max(0, i - gap), i).map((e) => e.slug);
      expect(recent).not.toContain(next[i].slug);
      expect(next[i].ages).toHaveLength(ROUNDS);
    }
  });
  it('れんしゅうは、直前の人を出さない', () => {
    for (let s = 0; s < 20; s++) expect(practicePuzzle(data, s, 'lucia-berti')!.person.slug).not.toBe('lucia-berti');
  });
});
