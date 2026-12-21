import { mentionsIn, plainLine, type LifeYear } from './lives';
import { shiftYmd } from './daily';

/**
 * 「今日の1人」: one year of one life a day, shown without a name. The visitor guesses whose year it
 * is from three people of the same age born in other times and places, then starts reading there.
 *
 * Everything follows from the Japan date, so everyone meets the same person, and adding years or
 * people during the day hardly ever moves the pick (highest hash wins, instead of "day mod n").
 */
export const TODAY_LIFE_KEY = 'aga-today-life';

/** The first day the page had a 今日の1人; the run of people is worked out from here. */
export const TODAY_LIFE_START = '2026-12-22';
/** A person does not come back within this many days. */
export const REST_DAYS = 5;
/** Below this age a life has too little of its own to guess from. */
const MIN_AGE = 5;
/** Characters of text that make a year worth guessing from. */
const FULL_YEAR = 60;

export interface TodayPerson {
  id: string;
  data: { short: string; born: number; country: string; publishedAt: Date; draft: boolean; years: LifeYear[] };
}

export interface TodayChoice<P> {
  person: P;
  right: boolean;
  /** That person's own lines at the same age. */
  lines: string[];
}

export interface TodayLife<P> {
  ymd: string;
  person: P;
  age: number;
  /** The three people to choose from, in the order they are shown. */
  choices: TodayChoice<P>[];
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

/**
 * The lines of a year that do not give the answer away: no link to another life, no name from the
 * cast, and no calendar year (with a birth year next to it, that would be plain subtraction).
 */
export function hiddenLines(events: readonly string[], shorts: readonly string[]): string[] {
  return events
    .filter((line) => !mentionsIn(line).length && !/\d{4}年/.test(line) && !shorts.some((s) => line.includes(s)))
    .map((line) => plainLine(line, () => undefined));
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

/** The day's person, age and choices, or undefined while there are not enough lives. */
export function todayLife<P extends TodayPerson>(people: readonly P[], ymd: string): TodayLife<P> | undefined {
  const live = people.filter((p) => !p.data.draft);
  const shorts = live.map((p) => p.data.short);
  const linesAt = (p: P, age: number) =>
    hiddenLines(p.data.years.find((y) => y.age === age)?.events ?? [], shorts);
  for (const person of peopleFor(live, ymd)) {
    const shuffled = byHash(
      person.data.years.map((y) => y.age).filter((age) => age >= MIN_AGE && linesAt(person, age).length > 0),
      (a) => `${ymd}:${person.id}:${a}`,
    );
    // A year told in one short line gives nothing to go on: those come last.
    const full = (age: number) => linesAt(person, age).join('').length >= FULL_YEAR;
    for (const age of [...shuffled.filter(full), ...shuffled.filter((a) => !full(a))]) {
      const others: P[] = [];
      for (const p of byHash(live, (q) => `${ymd}:other:${q.id}`)) {
        const taken = [person, ...others].some((q) => q.data.country === p.data.country);
        if (!taken && linesAt(p, age).length) others.push(p);
        if (others.length === 2) break;
      }
      if (others.length < 2) continue;
      return {
        ymd,
        person,
        age,
        choices: byHash([person, ...others], (p) => `${ymd}:order:${p.id}`).map((p) => ({
          person: p,
          right: p.id === person.id,
          lines: linesAt(p, age),
        })),
      };
    }
  }
  return undefined;
}

/** `aga-today-life` holds "<ymd>:<slug chosen>"; the slug when it is for this day. */
export function chosenToday(raw: string | null | undefined, ymd: string): string | undefined {
  const m = /^(\d{4}-\d{2}-\d{2}):([a-z0-9-]+)$/.exec(raw ?? '');
  return m && m[1] === ymd ? m[2] : undefined;
}
