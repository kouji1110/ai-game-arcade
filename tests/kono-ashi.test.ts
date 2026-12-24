import { describe, expect, it } from 'vitest';
import * as L from '../public/play/kono-ashi/logic.js';
import { HOUSES, family } from '../public/play/kono-ashi/days.js';
import { WAYS, YEARS } from '../public/play/kono-ashi/words.js';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
const NIGHTS: { name: string; people: Any[]; strokes: number; first: number }[] = [
  ...(YEARS as Any[]).map((y) => ({ name: `${y.year}年め`, people: y.people, strokes: y.strokes, first: y.first })),
  ...(HOUSES as Any[]).map(([code, strokes, first]) => ({ name: code, people: family(code) as Any[], strokes, first })),
];
/** Plays a night with the strokes the hint gives (or `pick`), and says for whom one is certain at the end. */
function play(people: Any[], strokes: number, seed: number, pick?: (feet: number[][], random: () => number) => number[], first?: number) {
  const random = L.mulberry(seed);
  const owner = L.lay(people, random);
  let feet: number[][] = owner.map(() => []);
  const seen: boolean[][] = [];
  for (let s = 0; s < strokes; s++) {
    let take: number[] = [];
    if (pick) take = pick(feet, random);
    else {
      const plan = s === 0 ? [{ key: '', take: first }] : L.safeStrokes(people, feet, seen, strokes)[0];
      if (!plan) return null;
      for (const c of plan as Any[]) take.push(...feet.flatMap((h, f) => (h.join('') === c.key ? [f] : [])).slice(0, c.take));
    }
    feet = feet.map((h, f) => [...h, take.includes(f) ? 1 : 0]);
    seen.push(L.twitches(people, people.map((_, i) => L.felt(feet.filter((_, f) => owner[f] === i))), s));
  }
  const sure = L.certain(people, feet, seen) as (number[] | null)[];
  sure.forEach((fs, i) => fs?.forEach((f) => expect(owner[f]).toBe(i)));
  return sure.every(Boolean);
}

describe('この足、だれの？', () => {
  it('can be told for certain every night, whoever lies where, beginning with the hint as it is written down', () => {
    for (const n of NIGHTS) {
      for (let seed = 1; seed <= 6; seed++) expect(play(n.people, n.strokes, seed, undefined, n.first), `${n.name} ${seed}`).toBe(true);
    }
  });
  it('is lost by whoever tickles one foot after another, from the second year on', () => {
    // The snowed-in year is a rest, on purpose.
    for (const n of NIGHTS.slice(1).filter((q) => q.name !== '36年め')) {
      const wins = Array.from({ length: 20 }, (_, i) => play(n.people, n.strokes, i + 1, (feet) => [feet.findIndex((h) => !h.includes(1))].filter((f) => f >= 0))).filter(Boolean).length;
      expect(wins, n.name).toBeLessThan(18);
    }
  });
  it('lets everybody sleep in their own way', () => {
    const row = (way: string, felt: number[]) => felt.map((_, s) => (L.twitches([{ id: 'a', way }], [felt], s)[0] ? 1 : 0));
    expect(row('futsu', [1, 0, 1])).toEqual([1, 0, 1]);
    expect(row('okure', [1, 0, 1])).toEqual([0, 1, 0]);
    expect(row('nibui', [1, 0, 1])).toEqual([0, 0, 1]);
    expect(row('ichido', [1, 0, 1])).toEqual([1, 0, 0]);
    expect(row('ugokanai', [1, 1, 1])).toEqual([0, 0, 0]);
    expect(row('gyaku', [1, 0, 1])).toEqual([0, 1, 0]);
    const two = [{ id: 'a', way: 'futsu' }, { id: 'b', way: 'tsurare', with: 'a' }];
    expect(L.twitches(two, [[1], [0]], 0)).toEqual([true, true]);
    for (const n of NIGHTS) for (const p of n.people) expect(WAYS).toHaveProperty(p.way);
  });
});
