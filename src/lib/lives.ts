/**
 * 「いくつもの一生」: many fictional lives in one shared world, one year per chapter.
 * Pure helpers for the list, the person pages and the 年表 (the same year seen through every life).
 */

export interface PersonLike {
  id: string;
  data: { short: string; born: number; ended: boolean; draft: boolean; publishedAt: Date };
}

export interface ChapterLike {
  id: string;
  body?: string;
  data: { age: number; title: string; draft: boolean };
}

/** "lucia-berti/03" → "lucia-berti" */
export function chapterPerson(id: string): string {
  return id.split('/')[0] ?? id;
}

/** A person's life is split into pages of ten years (0〜9歳, 10〜19歳, ...); this is the page's first age. */
export function lifePage(age: number): number {
  return Math.floor(age / 10) * 10;
}

/** The decade a year belongs to (1936 → 1930); the 年表 has one page per decade. */
export function decadeOf(year: number): number {
  return Math.floor(year / 10) * 10;
}

/** The year a chapter is set in. */
export function chapterYear(born: number, age: number): number {
  return born + age;
}

/** The year it is now in Japan. */
export function jstYear(now: Date): number {
  return Number(now.toLocaleDateString('en-CA', { timeZone: 'Asia/Tokyo' }).slice(0, 4));
}

/** Chapters set after this year are the author's guess at the future. */
export function isFuture(year: number, now: Date): boolean {
  return year > jstYear(now);
}

export function publishedPeople<T extends PersonLike>(people: readonly T[]): T[] {
  return people
    .filter((p) => !p.data.draft)
    .toSorted((a, b) => a.data.born - b.data.born || a.id.localeCompare(b.id));
}

/** Published chapters of one person, youngest first. */
export function chaptersOf<T extends ChapterLike>(chapters: readonly T[], personId: string): T[] {
  return chapters
    .filter((c) => !c.data.draft && chapterPerson(c.id) === personId)
    .toSorted((a, b) => a.data.age - b.data.age);
}

/** The oldest age written so far, or -1 when nothing is written yet. */
export function writtenUpTo(chapters: readonly ChapterLike[]): number {
  return chapters.reduce((max, c) => Math.max(max, c.data.age), -1);
}

/** The first sentence of a chapter, cut to `max` characters, for the 年表. */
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
  | { kind: 'chapter'; age: number; chapter: C }
  | { kind: 'unborn'; yearsUntil: number }
  | { kind: 'unwritten'; age: number }
  | { kind: 'gone' };

export interface Row<P, C> {
  year: number;
  cells: { person: P; cell: Cell<C> }[];
}

/**
 * The 年表: every year that has at least one chapter, oldest first, with what each person was
 * doing that year (a chapter, not born yet, not written yet, or no longer alive).
 */
export function timelineRows<P extends PersonLike, C extends ChapterLike>(
  people: readonly P[],
  chapters: readonly C[],
): Row<P, C>[] {
  const live = publishedPeople(people);
  const byPerson = new Map(live.map((p) => [p.id, chaptersOf(chapters, p.id)]));
  const years = new Set<number>();
  for (const p of live) for (const c of byPerson.get(p.id) ?? []) years.add(chapterYear(p.data.born, c.data.age));
  return [...years]
    .toSorted((a, b) => a - b)
    .map((year) => ({
      year,
      cells: live.map((person) => {
        const own = byPerson.get(person.id) ?? [];
        const age = year - person.data.born;
        const chapter = own.find((c) => c.data.age === age);
        let cell: Cell<C>;
        if (chapter) cell = { kind: 'chapter', age, chapter };
        else if (age < 0) cell = { kind: 'unborn', yearsUntil: -age };
        else if (person.data.ended && age > writtenUpTo(own)) cell = { kind: 'gone' };
        else cell = { kind: 'unwritten', age };
        return { person, cell };
      }),
    }));
}

/** A one-line status for a person, e.g. 「いま3歳まで（1936年）」. */
export function progressLabel(born: number, upTo: number, ended: boolean): string {
  if (upTo < 0) return 'まだ書いていません';
  const year = chapterYear(born, upTo);
  return ended ? `${upTo}歳まで・完結（${year}年）` : `いま${upTo}歳まで（${year}年）`;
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

/** The pages (first ages) one person's chapters fill; there is always at least the first one. */
export function lifePages(chapters: readonly ChapterLike[]): number[] {
  return [...new Set([0, ...chapters.map((c) => lifePage(c.data.age))])].toSorted((a, b) => a - b);
}

/**
 * The quiet part of a 年表 row in one line: who was not born yet, who is not written for that
 * year, who is gone. e.g. 「まだ生まれていない: 葉子（34年後）・トゥー（72年後）」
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
