/**
 * The wall of いくつもの一生 (/lives/): everybody's print, all in one and the same year. Moving the year lets them be born,
 * grow older and turn up beside one another. This file knows who is how old and what the wall says; it has no screen in it.
 */
import { spread } from './lives-today';

export interface WallPerson {
  id: string;
  short: string;
  born: number;
  country: string;
  ended: boolean;
  /** Ages that are written, youngest first. */
  ages: readonly number[];
}

/** `told`: that year is written. `quiet`: alive, but nothing is written about it. `done`: a finished life, after its last page. */
export type Here = 'unborn' | 'told' | 'quiet' | 'done';
export function hereAt(p: Pick<WallPerson, 'born' | 'ended' | 'ages'>, year: number): Here {
  const age = year - p.born;
  if (age < 0) return 'unborn';
  if (p.ages.includes(age)) return 'told';
  return p.ended && age > (p.ages.at(-1) ?? -1) ? 'done' : 'quiet';
}

/** What stands under a print. */
export function wallCaption(p: Pick<WallPerson, 'born' | 'ended' | 'ages'>, year: number): string {
  const here = hereAt(p, year);
  if (here === 'unborn') return `${p.born}年生まれ`;
  if (here === 'done') return `${p.ages.at(-1)}歳で完結`;
  // How far the writing has come. The age in a year nobody has written yet was misread three times: 「111歳 執筆中」, 「108歳 白紙」, 「102歳 まだ」.
  return here === 'quiet' && !p.ended ? `${p.ages.at(-1)}歳まで` : `${year - p.born}歳`;
}

/** The words beside the wall about one person in one year; `line` is what the life itself says about it. */
export function tellOf(p: WallPerson, year: number, line?: string): { head: string; text: string } {
  const here = hereAt(p, year);
  const read = `${p.ages.length}年ぶんを、0歳から読めます。`;
  if (here === 'unborn') return { head: `${year}年、${p.short}はまだ生まれていない。`, text: `${p.born - year}年後に${p.country}で生まれます。${read}` };
  if (here === 'done') return { head: `${p.short}の一生は書き終わっています。`, text: read };
  return { head: `${year}年、${p.short}は${year - p.born}歳。`, text: here === 'told' ? (line ?? '') : `この年のことはまだ書いていません。${read}` };
}

/** From the first birth to the last year anybody has written. */
export function wallYears(people: readonly WallPerson[]): { from: number; to: number } {
  return {
    from: Math.min(...people.map((p) => p.born)),
    to: Math.max(...people.map((p) => p.born + (p.ages.at(-1) ?? 0))),
  };
}

/** Those with something to tell in a year, in an order of that year's own. */
export const tellers = <P extends WallPerson>(people: readonly P[], year: number): P[] =>
  people.filter((p) => hereAt(p, year) === 'told').toSorted((a, b) => spread(`${year}:${b.id}`) - spread(`${year}:${a.id}`) || a.id.localeCompare(b.id));

/**
 * The year the wall opens on: another one every day, among those in which most of the people are alive and many have
 * something to tell. Never a year still to come.
 */
export function openingYear(people: readonly WallPerson[], ymd: string): number {
  const { from, to } = wallYears(people);
  const today = Number(ymd.slice(0, 4));
  const years = Array.from({ length: Math.max(1, Math.min(to, today) - from + 1) }, (_, i) => {
    const year = from + i;
    return { year, told: tellers(people, year).length, there: people.filter((p) => ['told', 'quiet'].includes(hereAt(p, year))).length };
  });
  const full = years.filter((y) => y.there >= people.length * 0.7);
  const open = full.length ? full : years;
  const most = Math.max(...open.map((y) => y.told));
  const rich = open.filter((y) => y.told >= most * 0.7);
  return rich[spread(`wall:${ymd}`) % rich.length]!.year;
}

/** The lives as lines under the wall, in units of one year and one person: who is there from when to when, and where two touch. */
export function lifeLines(
  people: readonly (WallPerson & { scenes: readonly number[] })[],
  meets: readonly { a: string; b: string; year: number }[],
) {
  const { from, to } = wallYears(people);
  const row = new Map(people.map((p, i) => [p.id, i + 0.5]));
  const x = (year: number) => year - from + 0.5;
  return {
    from, to, w: to - from + 1, h: people.length + 1,
    lines: people.map((p) => ({ id: p.id, y: row.get(p.id)!, x0: x(p.born), x1: x(p.born + (p.ages.at(-1) ?? 0)), scenes: p.scenes.map((age) => x(p.born + age)) })),
    // Only where both lines are there: a life may turn up in a year of its own that is not written yet.
    meets: meets.flatMap(({ a, b, year }) => {
      const ends = [a, b].map((id) => people.find((p) => p.id === id));
      if (!ends.every((p) => p && p.born <= year && year <= p.born + (p.ages.at(-1) ?? 0))) return [];
      return [{ x: x(year), y0: Math.min(row.get(a)!, row.get(b)!), y1: Math.max(row.get(a)!, row.get(b)!) }];
    }),
  };
}

/** How far along the ruler a year stands, in per cent. */
export const yearAt = (year: number, from: number, to: number) => ((year - from + 0.5) / (to - from + 1)) * 100;
/** The year under a finger at `part` (0–1) of the ruler. */
export const yearFrom = (part: number, from: number, to: number) => Math.min(to, Math.max(from, from + Math.floor(part * (to - from + 1))));

/** How many places the last tile takes so that a row of `cols` ends full. */
export const lastSpan = (count: number, cols: number) => cols - (count % cols);
/** Prints abreast on a computer: two rows, so that all stand above the ruler; rows of fourteen once that is too many. */
export const wallColumns = (count: number) => Math.min(14, Math.max(6, Math.ceil((count + 1) / 2)));
