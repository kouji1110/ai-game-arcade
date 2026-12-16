/**
 * 「いくつもの一生」: many fictional lives in one shared world. Each year of a life is a few short
 * lines; some years also have a longer scene. Pure helpers for the list, the person pages and the
 * 年表 (the same year seen through every life).
 */

export interface LifeYear {
  age: number;
  events: string[];
}

export interface PersonLike {
  id: string;
  data: { short: string; born: number; ended: boolean; draft: boolean; years: LifeYear[] };
}

export interface ChapterLike {
  id: string;
  body?: string;
  data: { age: number; title: string; draft: boolean };
}

/**
 * People in the order they joined the project (publish date, then id). This order never
 * changes for people already there, so anything derived from the position stays the same.
 */
export function peopleInOrder<T extends { id: string; data: { publishedAt: Date } }>(people: readonly T[]): T[] {
  return people.toSorted((a, b) => +a.data.publishedAt - +b.data.publishedAt || a.id.localeCompare(b.id));
}

/** A hue (0–359) for the n-th person: the golden angle keeps neighbours far apart. */
export function lifeHue(index: number): number {
  return Math.round((index * 137.508 + 18) % 360);
}

/** Every person's hue by id, from the order they joined. */
export function lifeHues<T extends { id: string; data: { publishedAt: Date } }>(people: readonly T[]): Map<string, number> {
  return new Map(peopleInOrder(people).map((p, i) => [p.id, lifeHue(i)]));
}

/** Ages to jump to on a person's page: the first written age of every ten years of their life. */
export function ageStops(ages: readonly number[]): number[] {
  const firstOf = new Map<number, number>();
  for (const age of ages.toSorted((a, b) => a - b)) {
    const ten = Math.floor(age / 10);
    if (!firstOf.has(ten)) firstOf.set(ten, age);
  }
  return [...firstOf.values()];
}

/** "lucia-berti/03" → "lucia-berti" */
export function chapterPerson(id: string): string {
  return id.split('/')[0] ?? id;
}

/** The year someone born in `born` turns `age`. */
export function chapterYear(born: number, age: number): number {
  return born + age;
}

/** The decade a year belongs to (1936 → 1930); the 年表 has one page per decade. */
export function decadeOf(year: number): number {
  return Math.floor(year / 10) * 10;
}

/** The year it is now in Japan. */
export function jstYear(now: Date): number {
  return Number(now.toLocaleDateString('en-CA', { timeZone: 'Asia/Tokyo' }).slice(0, 4));
}

/** Years after this one are the author's guess at the future. */
export function isFuture(year: number, now: Date): boolean {
  return year > jstYear(now);
}

export function publishedPeople<T extends PersonLike>(people: readonly T[]): T[] {
  return people
    .filter((p) => !p.data.draft)
    .toSorted((a, b) => a.data.born - b.data.born || a.id.localeCompare(b.id));
}

/** Published scenes of one person, youngest first. */
export function chaptersOf<T extends ChapterLike>(chapters: readonly T[], personId: string): T[] {
  return chapters
    .filter((c) => !c.data.draft && chapterPerson(c.id) === personId)
    .toSorted((a, b) => a.data.age - b.data.age);
}

export interface Entry<C> {
  age: number;
  year: number;
  events: string[];
  scene?: C;
}

/** Every written year of one life, youngest first, with its scene when there is one. */
export function lifeEntries<C extends ChapterLike>(person: PersonLike, chapters: readonly C[]): Entry<C>[] {
  const scenes = chaptersOf(chapters, person.id);
  const ages = new Set([...person.data.years.map((y) => y.age), ...scenes.map((s) => s.data.age)]);
  return [...ages]
    .toSorted((a, b) => a - b)
    .map((age) => ({
      age,
      year: chapterYear(person.data.born, age),
      events: person.data.years.filter((y) => y.age === age).flatMap((y) => y.events),
      scene: scenes.find((s) => s.data.age === age),
    }));
}

/** The oldest age written so far, or -1 when nothing is written yet. */
export function writtenUpTo(entries: readonly { age: number }[]): number {
  return entries.reduce((max, e) => Math.max(max, e.age), -1);
}

const MENTION = /\{\{([a-z0-9-]+)\}\}/g;
/** {{灯島@mumeito-sokuryozu/311}}: a place from the gallery, linked to that work at that seed. */
const PLACE = /\{\{([^{}@]{1,20})@([a-z0-9-]+)\/(\d{1,4})\}\}/g;
const ANY = /\{\{(?:([a-z0-9-]+)|([^{}@]{1,20})@([a-z0-9-]+)\/(\d{1,4}))\}\}/g;

export interface PlacePiece {
  label: string;
  art: string;
  seed: number;
}

export type Piece = string | { slug: string } | PlacePiece;

/** Splits a line into text, {{slug}} mentions of other people and {{label@work/seed}} places. */
export function splitMentions(text: string): Piece[] {
  const out: Piece[] = [];
  let last = 0;
  for (const m of text.matchAll(ANY)) {
    if (m.index > last) out.push(text.slice(last, m.index));
    out.push(m[1] ? { slug: m[1] } : { label: m[2], art: m[3], seed: Number(m[4]) });
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

/** The people a line mentions. */
export function mentionsIn(text: string): string[] {
  return [...text.matchAll(MENTION)].map((m) => m[1]);
}

/** The gallery places a line mentions. */
export function placesIn(text: string): PlacePiece[] {
  return [...text.matchAll(PLACE)].map((m) => ({ label: m[1], art: m[2], seed: Number(m[3]) }));
}

/** A line as plain text, mentions replaced by names and places by their labels (for feeds and previews). */
export function plainLine(text: string, nameOf: (slug: string) => string | undefined): string {
  return text.replace(PLACE, (_, label: string) => label).replace(MENTION, (_, slug: string) => nameOf(slug) ?? '');
}

export interface PlaceVisit<P> {
  person: P;
  age: number;
  label: string;
  seed: number;
}

/**
 * The lives that mention a place in one gallery work, first mention per person and seed,
 * ordered by seed and then by year. Shown on the work's page (「この島が出てくる一生」).
 */
export function placeVisits<P extends PersonLike>(people: readonly P[], art: string): PlaceVisit<P>[] {
  const seen = new Set<string>();
  const out: PlaceVisit<P>[] = [];
  for (const person of people) {
    for (const y of [...person.data.years].sort((a, b) => a.age - b.age)) {
      for (const line of y.events) {
        for (const place of placesIn(line)) {
          const key = `${person.id}:${place.seed}`;
          if (place.art !== art || seen.has(key)) continue;
          seen.add(key);
          out.push({ person, age: y.age, label: place.label, seed: place.seed });
        }
      }
    }
  }
  return out.sort((a, b) => a.seed - b.seed || a.person.data.born + a.age - (b.person.data.born + b.age));
}

export interface Backlink<P> {
  from: P;
  age: number;
}

/**
 * Who mentions whom, by year: key `${slug}:${year}` → the people whose lines that year name
 * {{slug}}. Shown on the mentioned person's page (「この年、ルシアの一生にも出てきます」).
 */
export function backlinks<P extends PersonLike>(people: readonly P[]): Map<string, Backlink<P>[]> {
  const map = new Map<string, Backlink<P>[]>();
  for (const from of people) {
    for (const y of from.data.years) {
      const year = chapterYear(from.data.born, y.age);
      for (const slug of new Set(y.events.flatMap(mentionsIn))) {
        if (slug === from.id) continue;
        const key = `${slug}:${year}`;
        const list = map.get(key) ?? [];
        if (!list.some((b) => b.from.id === from.id)) list.push({ from, age: y.age });
        map.set(key, list);
      }
    }
  }
  return map;
}

/** How many links between two different lives there are (each pair and year once). */
export function crossingCount(people: readonly PersonLike[]): number {
  const seen = new Set<string>();
  for (const p of people) {
    for (const y of p.data.years) {
      const year = chapterYear(p.data.born, y.age);
      for (const slug of y.events.flatMap(mentionsIn)) {
        if (slug !== p.id) seen.add(`${[p.id, slug].toSorted().join('+')}:${year}`);
      }
    }
  }
  return seen.size;
}

/** The first sentence of a scene, cut to `max` characters. */
export function opening(body: string, max = 70): string {
  const text = body
    .replace(/^#.*$/gm, '')
    .replace(/[*_`>]/g, '')
    .replace(/\s+/g, '');
  // Stop at the first 。 outside 「」, or where an opening quoted line closes.
  const quoted = text.startsWith('「');
  let depth = 0;
  let end = text.length;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (ch === '「') depth++;
    else if (ch === '」') depth = Math.max(0, depth - 1);
    if (depth === 0 && (ch === '。' || (quoted && ch === '」'))) {
      end = i + 1;
      break;
    }
  }
  const first = text.slice(0, end);
  return first.length > max ? `${first.slice(0, max - 1)}…` : first;
}

export type Cell<C> =
  | { kind: 'entry'; entry: Entry<C> }
  | { kind: 'unborn'; yearsUntil: number }
  | { kind: 'unwritten'; age: number }
  | { kind: 'gone' };

export interface Row<P, C> {
  year: number;
  cells: { person: P; cell: Cell<C> }[];
}

/**
 * The 年表: every year that someone has written, oldest first, with what each person was doing
 * that year (their lines, not born yet, not written yet, or no longer alive).
 */
export function timelineRows<P extends PersonLike, C extends ChapterLike>(
  people: readonly P[],
  chapters: readonly C[],
): Row<P, C>[] {
  const live = publishedPeople(people);
  const byPerson = new Map(live.map((p) => [p.id, lifeEntries(p, chapters)]));
  const years = new Set<number>();
  for (const list of byPerson.values()) for (const e of list) years.add(e.year);
  return [...years]
    .toSorted((a, b) => a - b)
    .map((year) => ({
      year,
      cells: live.map((person) => {
        const own = byPerson.get(person.id) ?? [];
        const age = year - person.data.born;
        const entry = own.find((e) => e.year === year);
        let cell: Cell<C>;
        if (entry) cell = { kind: 'entry', entry };
        else if (age < 0) cell = { kind: 'unborn', yearsUntil: -age };
        else if (person.data.ended && age > writtenUpTo(own)) cell = { kind: 'gone' };
        else cell = { kind: 'unwritten', age };
        return { person, cell };
      }),
    }));
}

/** Rows grouped by decade, oldest first (one 年表 page each). */
export function byDecade<R extends { year: number }>(rows: readonly R[]): { decade: number; rows: R[] }[] {
  const groups = new Map<number, R[]>();
  for (const row of rows) {
    const d = decadeOf(row.year);
    groups.set(d, [...(groups.get(d) ?? []), row]);
  }
  return [...groups.entries()].toSorted((a, b) => a[0] - b[0]).map(([decade, list]) => ({ decade, rows: list }));
}

/**
 * The quiet part of a 年表 row in short lines: who is not written for that year, who was not
 * born yet, who is gone.
 */
export function quietLines<P extends PersonLike, C>(cells: readonly { person: P; cell: Cell<C> }[]): string[] {
  const unborn = cells.flatMap(({ person, cell }) =>
    cell.kind === 'unborn' ? [`${person.data.short}（${cell.yearsUntil}年後）`] : [],
  );
  const unwritten = cells.flatMap(({ person, cell }) =>
    cell.kind === 'unwritten' ? [`${person.data.short}（${cell.age}歳）`] : [],
  );
  const gone = cells.flatMap(({ person, cell }) => (cell.kind === 'gone' ? [person.data.short] : []));
  return [
    unwritten.length ? `この年はまだ書いていない: ${unwritten.join('・')}` : '',
    unborn.length ? `まだ生まれていない: ${unborn.join('・')}` : '',
    gone.length ? `もういない: ${gone.join('・')}` : '',
  ].filter(Boolean);
}

/** A one-line status for a person, e.g. 「いま12歳まで（1946年）」. */
export function progressLabel(born: number, upTo: number, ended: boolean): string {
  if (upTo < 0) return 'まだ書いていません';
  const year = chapterYear(born, upTo);
  return ended ? `${upTo}歳まで・完結（${year}年）` : `${upTo}歳まで書きました（${year}年）`;
}

/**
 * The newest published scenes across every published life, newest first (publish date, then the
 * older person's scene first so the order is stable). Readers come back to find what was added.
 */
export function newestScenes<C extends ChapterLike & { data: { publishedAt: Date } }>(
  chapters: readonly C[],
  personIds: ReadonlySet<string>,
  count = 4,
): C[] {
  return chapters
    .filter((c) => !c.data.draft && personIds.has(chapterPerson(c.id)))
    .toSorted((a, b) => +b.data.publishedAt - +a.data.publishedAt || b.id.localeCompare(a.id))
    .slice(0, count);
}
