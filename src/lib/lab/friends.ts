import type { Rnd } from './rng';

export interface Town {
  /** Friends of each person. */
  of: number[][];
  links: [number, number][];
}
/** One more person, who makes up to two friends. pull 0: anybody; 1: popular people more often. */
export function join(town: Town, rnd: Rnd, pull: number): number {
  const me = town.of.length;
  const picked = new Set<number>();
  for (let k = 0; k < Math.min(2, me); k++) {
    const weight = town.of.map((f, i) => (picked.has(i) ? 0 : (f.length + 0.5) ** pull));
    let at = rnd() * weight.reduce((a, b) => a + b, 0);
    let i = 0;
    while (i < me - 1 && (at -= weight[i]!) > 0) i++;
    while (picked.has(i)) i = (i + 1) % me;
    picked.add(i);
  }
  town.of.push([...picked]);
  for (const i of picked) {
    town.of[i]!.push(me);
    town.links.push([i, me]);
  }
  return me;
}
export function grow(rnd: Rnd, people: number, pull: number): Town {
  const town: Town = { of: [], links: [] };
  for (let i = 0; i < people; i++) join(town, rnd, pull);
  return town;
}
/** How many friends this person's friends have on average. */
export const around = (town: Town, i: number) => {
  const mine = town.of[i]!;
  return mine.length ? mine.reduce((sum, f) => sum + town.of[f]!.length, 0) / mine.length : 0;
};
export const isLess = (town: Town, i: number) => around(town, i) > town.of[i]!.length;
export function report(town: Town) {
  const n = town.of.length;
  const all = town.of.map((_, i) => i);
  return {
    less: all.filter((i) => isLess(town, i)).length / n,
    mine: town.of.reduce((sum, f) => sum + f.length, 0) / n,
    theirs: all.reduce((sum, i) => sum + around(town, i), 0) / n,
  };
}
