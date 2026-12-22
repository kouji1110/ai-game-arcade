import { plainLine, type LifeYear } from './lives';
import { shiftYmd } from './daily';

/**
 * 「今日の1人」: one year of one life a day, with the person named, and three things that happened to
 * that same person. The visitor picks the one that came the very next year. The first version hid the
 * name and asked "who is this?", but one clue to the country gave it away. Here all three are true and
 * belong to one life, so the only thing to go on is how the story goes, and a miss is a peek ahead.
 *
 * Everything follows from the Japan date, so everyone meets the same person, and adding years or
 * people during the day hardly ever moves the pick (highest hash wins, instead of "day mod n").
 */
export const TODAY_LIFE_KEY = 'aga-today-life';

/** The first day the page had a 今日の1人; the run of people is worked out from here. */
export const TODAY_LIFE_START = '2026-12-22';
/** A person does not come back within this many days. */
export const REST_DAYS = 5;
/** Below this age a life has too little of its own to go on. */
const MIN_AGE = 5;
/** Characters a year needs to be worth a question, and may have to stay a short read. */
const YEAR_MIN = 40;
const YEAR_MAX = 170;
/** Longest line offered as an answer. */
const CHOICE_MAX = 80;
/** The two other answers come from years this close to the right one, but never next to it. */
const NEAR = 8;

export interface TodayPerson {
  id: string;
  data: { short: string; born: number; publishedAt: Date; draft: boolean; ended?: boolean; years: LifeYear[] };
}

export interface TodayChoice {
  age: number;
  line: string;
  right: boolean;
}

export interface TodayLife<P> {
  ymd: string;
  person: P;
  /** The year that is told; the answer is what happened at `age + 1`. */
  age: number;
  lines: string[];
  /** The three things to choose from, in the order they are shown. */
  choices: TodayChoice[];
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

/** A later line of a year stands on its own only when it opens with its own date. */
const DATED = /^(?:\d+月|春|夏|秋|冬|正月|暮れ|大みそか)/;
/** Openings that point back at something the reader has not seen. */
const POINTS_BACK = /^(?:結果|数日|翌|次の|\d+日目|帰り)|^.{0,12}(?:その|それ|この|同じ日)/;

/** Starting school says how old they are: no question left. */
const SCHOOL = /(?:幼稚園|小学校|国民学校|中学校?|高校|大学).{0,8}(?:入る|入学|出る|出て)/;

/** Lines that make sense away from their year: nothing pointed back at, no other life, no calendar year or age, no death. */
export function answerLines(events: readonly string[]): string[] {
  return events.filter(
    (line, i) =>
      (i === 0 || DATED.test(line)) &&
      [...line].length <= CHOICE_MAX &&
      !line.includes('{{') &&
      !POINTS_BACK.test(line) &&
      !SCHOOL.test(line) &&
      !/\d{4}年|[\d一二三四五六七八九十]+歳|亡くな/.test(line),
  );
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

/** The question a year of `person` can carry, or undefined when the years around it are too thin. */
function questionAt<P extends TodayPerson>(person: P, age: number, key: string, name: (id: string) => string | undefined) {
  const at = (n: number) => person.data.years.find((y) => y.age === n)?.events ?? [];
  const lines = at(age).map((l) => plainLine(l, name));
  const told = lines.join('');
  const size = [...told].length;
  if (size < YEAR_MIN || size > YEAR_MAX) return undefined;
  // Of the next year's lines, the one that picks up the most from this year.
  const next = byHash(answerLines(at(age + 1)), (l) => `${key}:next:${l}`).toSorted((a, b) => sharedWords(b, told) - sharedWords(a, told))[0];
  if (!next) return undefined;
  const last = Math.max(...person.data.years.map((y) => y.age));
  const others = byHash(
    person.data.years
      .filter((y) => Math.abs(y.age - age - 1) >= 2 && Math.abs(y.age - age - 1) <= NEAR && y.age !== age && y.age >= MIN_AGE)
      // How a finished life ends is not given away here.
      .filter((y) => !(person.data.ended && y.age === last))
      .flatMap((y) => byHash(answerLines(y.events), (l) => `${key}:${l}`).slice(0, 1).map((line) => ({ age: y.age, line, right: false }))),
    (c) => `${key}:other:${c.age}`,
  ).slice(0, 2);
  if (others.length < 2 || (person.data.ended && age + 1 === last)) return undefined;
  const choices: TodayChoice[] = byHash([{ age: age + 1, line: next, right: true }, ...others], (c) => `${key}:order:${c.age}`);
  return { lines, choices, thread: sharedWords(next, told) };
}

/** The day's person, year and choices, or undefined while no life is long enough. */
export function todayLife<P extends TodayPerson>(people: readonly P[], ymd: string): TodayLife<P> | undefined {
  const live = people.filter((p) => !p.data.draft);
  const name = (id: string) => live.find((p) => p.id === id)?.data.short;
  for (const person of peopleFor(live, ymd)) {
    const ages = byHash(
      person.data.years.map((y) => y.age).filter((age) => age >= MIN_AGE),
      (a) => `${ymd}:${person.id}:${a}`,
    );
    const questions = ages.flatMap((age) => {
      const q = questionAt(person, age, `${ymd}:${person.id}:${age}`, name);
      return q ? [{ age, ...q }] : [];
    });
    // Years whose story visibly goes on into the next one come first: there is something to work out.
    const q = questions.find((x) => x.thread > 0) ?? questions[0];
    if (q) return { ymd, person, age: q.age, lines: q.lines, choices: q.choices };
  }
  return undefined;
}

/** `aga-today-life` holds "<ymd>:<age chosen>"; the age when it is for this day. */
export function chosenToday(raw: string | null | undefined, ymd: string): number | undefined {
  const m = /^(\d{4}-\d{2}-\d{2}):(\d{1,3})$/.exec(raw ?? '');
  return m && m[1] === ymd ? Number(m[2]) : undefined;
}
