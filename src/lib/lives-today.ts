import { plainLine, type LifeYear } from './lives';
import { shiftYmd } from './daily';

/**
 * 「今日の1人」: one year of one life a day, to read, with the way on to the next year. It was a quiz
 * twice (whose year is this? what came next?); real readers said games made from these lives are no
 * fun without knowing the people, so nothing is asked any more.
 *
 * Everything follows from the Japan date, so everyone meets the same person, and adding years or
 * people during the day hardly ever moves the pick (highest hash wins, instead of "day mod n").
 */
/** Kept only so visitors can still clear the answer older versions stored. */
export { TODAY_LIFE_KEY } from './storage-keys';

/** The first day the page had a 今日の1人; the run of people is worked out from here. */
export const TODAY_LIFE_START = '2026-12-22';
/** A person does not come back within this many days. */
export const REST_DAYS = 5;
/** Below this age a life has too little of its own. */
const MIN_AGE = 5;
/** Characters a year needs to be worth reading, and may have to stay a short read. */
const YEAR_MIN = 40;
const YEAR_MAX = 170;
export interface TodayPerson {
  id: string;
  data: { short: string; born: number; publishedAt: Date; draft: boolean; ended?: boolean; years: LifeYear[] };
}

export interface TodayLife<P> {
  ymd: string;
  person: P;
  /** The year that is told; `age + 1` is written too. */
  age: number;
  lines: string[];
}

/** A well-spread 32-bit hash (FNV-1a with a final mix, so near-equal keys land far apart). */
export function spread(key: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < key.length; i++) h = Math.imul(h ^ key.charCodeAt(i), 0x01000193);
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return (h ^ (h >>> 16)) >>> 0;
}

function byHash<T>(items: readonly T[], key: (item: T) => string): T[] {
  return items.toSorted((a, b) => spread(key(b)) - spread(key(a)) || key(a).localeCompare(key(b)));
}

/** Words two texts share (runs of kanji or katakana, two characters or more). */
export function sharedWords(a: string, b: string): number {
  const words = (t: string) => new Set(t.match(/[一-龠々]{2,}|[ァ-ヶー]{2,}/g) ?? []);
  const other = words(b);
  return [...words(a)].filter((w) => other.has(w)).length;
}

/** People in the order they are tried on `ymd`: rested ones first, by the day's hash. */
function peopleFor<P extends TodayPerson>(people: readonly P[], ymd: string): P[] {
  const joined = (day: string) => people.filter((p) => +p.data.publishedAt <= Date.parse(`${day}T00:00:00Z`));
  const recent: string[] = [];
  const order = (day: string) => {
    const all = byHash(joined(day), (p) => `${day}:${p.id}`);
    return [...all.filter((p) => !recent.includes(p.id)), ...all.filter((p) => recent.includes(p.id))];
  };
  for (let day = TODAY_LIFE_START; day < ymd; day = shiftYmd(day, 1)) {
    const pick = order(day)[0];
    if (pick) recent.push(pick.id);
    if (recent.length > REST_DAYS) recent.shift();
  }
  return order(ymd);
}

/** The day's person and year, or undefined while no life is long enough. */
export function todayLife<P extends TodayPerson>(people: readonly P[], ymd: string): TodayLife<P> | undefined {
  const live = people.filter((p) => !p.data.draft);
  const name = (id: string) => live.find((p) => p.id === id)?.data.short;
  for (const person of peopleFor(live, ymd)) {
    const at = (age: number) => (person.data.years.find((y) => y.age === age)?.events ?? []).map((l) => plainLine(l, name));
    const last = Math.max(...person.data.years.map((y) => y.age));
    const years = byHash(
      person.data.years.map((y) => y.age).filter((age) => age >= MIN_AGE),
      (a) => `${ymd}:${person.id}:${a}`,
    ).filter((age) => {
      const size = [...at(age).join('')].length;
      // There is a next year to go on to, and a finished life is not opened at its end.
      return size >= YEAR_MIN && size <= YEAR_MAX && at(age + 1).length > 0 && !(person.data.ended && age + 1 === last);
    });
    // Years whose story visibly goes on into the next one come first.
    const age = years.find((a) => sharedWords(at(a + 1).join(''), at(a).join('')) > 0) ?? years[0];
    if (age !== undefined) return { ymd, person, age, lines: at(age) };
  }
  return undefined;
}
