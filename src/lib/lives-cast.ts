/** The people of いくつもの一生 as the wall and the 年表 need them, worked out when the site is built. */
import { backlinks, lifeEntries, lifeHues, plainLine, publishedPeople, type ChapterLike, type PersonLike } from './lives';
import { MOMENTS } from './futari/moments';
import type { WallPerson } from './lives-wall';

export interface Cast extends WallPerson {
  name: string;
  /** In one line, who this is. */
  who: string;
  hue: number;
  /** Ages with a longer scene. */
  scenes: readonly number[];
  /** The first line of every written year, by age. */
  lines: Readonly<Record<string, string>>;
}
/** A year in which one life turns up in another (`a` in the lines of `b`), or in which 「ふたりの目で」 shows both. */
export interface Meet {
  a: string;
  b: string;
  year: number;
}

type Someone = PersonLike & { data: { name: string; short: string; who?: string; country: string; ended: boolean; publishedAt: Date } };

/** Everybody, the oldest first. */
export function castOf<P extends Someone>(all: readonly P[], chapters: readonly ChapterLike[]): Cast[] {
  const people = publishedPeople(all);
  const hues = lifeHues(people);
  const names = new Map(people.map((p) => [p.id, p.data.short]));
  return people
    .map((p) => {
      const entries = lifeEntries(p, chapters);
      return {
        id: p.id,
        short: p.data.short,
        name: p.data.name,
        who: p.data.who ?? '',
        born: p.data.born,
        country: p.data.country,
        ended: p.data.ended,
        hue: hues.get(p.id) ?? 0,
        ages: entries.map((e) => e.age).toSorted((a, b) => a - b),
        scenes: entries.filter((e) => e.scene).map((e) => e.age),
        lines: Object.fromEntries(entries.filter((e) => e.events.length > 0).map((e) => [String(e.age), plainLine(e.events[0]!, (s) => names.get(s))])),
      };
    })
    .toSorted((a, b) => a.born - b.born || a.id.localeCompare(b.id));
}

/** Every year in which two lives touch, each pair once a year. */
export function meetsOf(all: readonly PersonLike[]): Meet[] {
  const people = publishedPeople(all);
  const found = [
    ...[...backlinks(people)].flatMap(([key, list]) => {
      const [slug, year] = key.split(':') as [string, string];
      return list.map(({ from }) => ({ a: slug, b: from.id, year: Number(year) }));
    }),
    ...MOMENTS.map((m) => ({ a: m.left.slug, b: m.right.slug, year: m.year })),
  ].filter((m) => people.some((p) => p.id === m.a) && people.some((p) => p.id === m.b));
  const seen = new Set<string>();
  return found.filter((m) => {
    const key = `${[m.a, m.b].toSorted().join('+')}:${m.year}`;
    return !seen.has(key) && seen.add(key);
  }).toSorted((x, y) => x.year - y.year);
}

/** Who belongs together in one year: everybody joined by a meeting, directly or through a third. */
export function knotsIn(meets: readonly Meet[], year: number): string[][] {
  const knots: Set<string>[] = [];
  for (const { a, b } of meets.filter((m) => m.year === year)) {
    const mine = knots.filter((k) => k.has(a) || k.has(b));
    const all = new Set([...mine.flatMap((k) => [...k]), a, b]);
    for (const k of mine) knots.splice(knots.indexOf(k), 1);
    knots.push(all);
  }
  return knots.map((k) => [...k]);
}
