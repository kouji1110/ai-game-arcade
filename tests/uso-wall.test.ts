import { describe, expect, it } from 'vitest';
import { publishedCases } from '../src/data/uso';
import { claimsOf, letters, type Poster } from '../src/lib/uso-wall';

/** Reads a line as a visitor does and checks it against the titles, knowing nothing of how it was made. */
function holds(text: string, i: number, posters: readonly Poster[], liar: number): boolean {
  const titles = posters.map((p) => p.title);
  const own = letters(titles[i]!);
  const n = Number(/(\d+)(?:文字|つです|枚(?:です|あります))/.exec(text)?.[1]);
  if (text.startsWith('うそつきは')) return posters[liar]!.nick === /「(.+)」/.exec(text)![1];
  if (text.includes('文字です')) return own.length === n;
  if (text.includes('漢字は')) return own.filter((c) => /\p{Script=Han}/u.test(c)).length === n;
  if (text.startsWith('数字')) return titles.filter((t) => /\d/.test(t)).length === n;
  if (text.includes('で終わる')) {
    const end = /「(.)」で終わる/.exec(text)![1];
    const others = titles.filter((t, k) => k !== i && letters(t).at(-1) === end).length;
    return own.at(-1) === end && (text.includes('だけ') ? others === 0 : Number.isNaN(n) ? others > 0 : others === n);
  }
  const other = letters(posters.find((p) => p.nick === /「(.+)」/.exec(text)![1])!.title).length;
  return text.includes('長い') ? own.length > other : own.length < other;
}

describe('きょうのうそつき (/mysteries/)', () => {
  const posters = publishedCases().map(({ title, nick }) => ({ title, nick }));
  it('has exactly one liar every day for three years, whoever else joins', () => {
    for (const wall of [posters, [...posters, { title: '3番バスは、来なかった', nick: 'バス' }]]) {
      const liars = new Set<number>();
      for (let day = 20_800; day < 21_900; day++) {
        const claims = claimsOf(wall, day);
        const liar = claims.findIndex((c) => !c.honest);
        liars.add(liar);
        claims.forEach((c, i) => expect(holds(c.text, i, wall, liar), `${day} ${c.text}`).toBe(c.honest));
        expect(claims.filter((c) => !c.honest)).toHaveLength(1);
        const truth = claims[liar]!.truth!;
        if (!truth.includes('わたしでした')) expect(holds(truth, liar, wall, liar), truth).toBe(true);
        for (const c of claims) expect([...c.text].length, c.text).toBeLessThanOrEqual(32);
      }
      expect(liars.size).toBe(wall.length);
    }
  });
  it('calls every case by a short name of its own', () => {
    expect(new Set(posters.map((p) => p.nick)).size).toBe(posters.length);
    for (const p of posters) expect([...p.nick].length).toBeLessThanOrEqual(5);
  });
});
