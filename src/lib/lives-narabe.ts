/**
 * 「あなたの年と並べる」 on the いくつもの一生 page: a visitor gives the year they were born, and the
 * lives are lined up against theirs — what each person was doing the year the visitor was born, and
 * at the age the visitor is now. The year stays in the visitor's browser (`aga-born`).
 */
export { BORN_KEY } from './storage-keys';

/** One person, as the page's data file ships it: the first line of every written year. */
export interface NarabePerson {
  id: string;
  short: string;
  born: number;
  hue: number;
  /** age → the first line of that year, mentions already turned into names */
  lines: Record<string, string>;
}

export interface NarabeRow {
  id: string;
  short: string;
  hue: number;
  age: number;
  year: number;
  line: string;
}

export interface Narabe {
  /** The year the visitor was born, in the lives already written that far. */
  bornYear: NarabeRow[];
  /** The age the visitor turns this year, in each life written that far. */
  sameAge: NarabeRow[];
  /** The age the visitor turns this year. */
  age: number;
}

/** The earliest year we accept; older than every visitor and every life. */
export const BORN_MIN = 1920;

/** A stored or typed birth year, or undefined when it is not a year a visitor could be born in. */
export function parseBorn(raw: string | null | undefined, thisYear: number): number | undefined {
  if (raw == null) return undefined;
  const t = raw.trim().replace(/[０-９]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xfee0));
  if (!/^\d{4}$/.test(t)) return undefined;
  const n = Number(t);
  return n >= BORN_MIN && n <= thisYear ? n : undefined;
}

function row(p: NarabePerson, age: number): NarabeRow | undefined {
  const line = p.lines[String(age)];
  return age >= 0 && line ? { id: p.id, short: p.short, hue: p.hue, age, year: p.born + age, line } : undefined;
}

/** Lines up the lives against a visitor born in `born`. Rows keep the order of `people`. */
export function alongside(people: readonly NarabePerson[], born: number, thisYear: number): Narabe {
  const age = thisYear - born;
  const pick = (f: (p: NarabePerson) => number) =>
    people.map((p) => row(p, f(p))).filter((r): r is NarabeRow => r !== undefined);
  const bornYear = pick((p) => born - p.born);
  // Someone as old in that year as the visitor is now would show the same line in both lists.
  const sameAge = pick(() => age).filter((r) => !bornYear.some((b) => b.id === r.id && b.age === r.age));
  return { bornYear, sameAge, age };
}

export interface Peer {
  id: string;
  short: string;
  hue: number;
  born: number;
  /** 「同じ年の生まれ」「あなたより3歳上」「あなたより2歳下」 */
  label: string;
}

/**
 * The person born closest to the visitor: the one to start reading from (a stranger becomes
 * someone who is roughly your age). Ties go to the older person, then to the order of `people`.
 */
export function nearestPeer(people: readonly NarabePerson[], born: number): Peer | undefined {
  let best: NarabePerson | undefined;
  for (const p of people) {
    if (!best) {
      best = p;
      continue;
    }
    const d = Math.abs(p.born - born);
    const bd = Math.abs(best.born - born);
    if (d < bd || (d === bd && p.born < best.born)) best = p;
  }
  if (!best) return undefined;
  const diff = born - best.born;
  const label = diff === 0 ? '同じ年の生まれ' : diff > 0 ? `あなたより${diff}歳上` : `あなたより${-diff}歳下`;
  return { id: best.id, short: best.short, hue: best.hue, born: best.born, label };
}
