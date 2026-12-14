/**
 * Bookkeeping for 「いくつもの一生」 (used by `npm run lives` and the content tests): reads the
 * private notes under docs/lives/ and says who to write next and what does not add up.
 */

/** `key: value` lines of a front matter block (numbers become numbers, true/false booleans). */
export function frontMatter(text: string): Record<string, string | number | boolean> {
  const block = /^---\r?\n([\s\S]*?)\r?\n---/.exec(text)?.[1] ?? '';
  const out: Record<string, string | number | boolean> = {};
  for (const line of block.split(/\r?\n/)) {
    const m = /^([A-Za-z]+):\s*(.*)$/.exec(line);
    if (!m) continue;
    const raw = m[2].trim().replace(/^["']|["']$/g, '');
    out[m[1]] = raw === 'true' ? true : raw === 'false' ? false : /^-?\d+$/.test(raw) ? Number(raw) : raw;
  }
  return out;
}

/** The ages listed under `years:` in a person's front matter (lines such as 「  - age: 3」). */
export function yearAges(text: string): number[] {
  const block = /^---\r?\n([\s\S]*?)\r?\n---/.exec(text)?.[1] ?? '';
  return [...block.matchAll(/^\s*- age: (\d+)\s*$/gm)].map((m) => Number(m[1]));
}

/** Every {{slug}} mention in a person's front matter, with the age of the year it is in. */
export function yearMentions(text: string): { age: number; slug: string }[] {
  const block = /^---\r?\n([\s\S]*?)\r?\n---/.exec(text)?.[1] ?? '';
  const out: { age: number; slug: string }[] = [];
  let age = -1;
  for (const line of block.split(/\r?\n/)) {
    const m = /^\s*- age: (\d+)\s*$/.exec(line);
    if (m) age = Number(m[1]);
    for (const x of line.matchAll(/\{\{([a-z0-9-]+)\}\}/g)) out.push({ age, slug: x[1] });
  }
  return out;
}

export interface Crossing {
  a: string;
  b: string;
  year: number;
  where: string;
  status: string;
}

/** The table in docs/lives/crossings.md: 人1 | 人2 | 年 | どこで | 状態. */
export function parseCrossings(md: string): Crossing[] {
  return md
    .split(/\r?\n/)
    .map((line) => line.split('|').map((c) => c.trim()))
    .filter((c) => c.length >= 7 && /^\d{4}$/.test(c[3]))
    .map((c) => ({ a: c[1], b: c[2], year: Number(c[3]), where: c[4], status: c[5] }));
}

export interface LifeState {
  slug: string;
  short: string;
  born: number;
  diesAt: number;
  /** Oldest age written, -1 when none. */
  upTo: number;
  /** When the newest chapter came out. */
  lastAt?: Date;
  ended: boolean;
}

export interface PlanRow extends LifeState {
  nextAge: number;
  nextYear: number;
  /** Chapters left including the last one; 0 when the life is finished. */
  left: number;
}

export interface Plan {
  /** Alive (not finished) lives, the one to write next first. */
  queue: PlanRow[];
  finished: PlanRow[];
  /** Crossings not written yet whose year is the next chapter of one of the two people. */
  due: Crossing[];
  warnings: string[];
}

export function plan(lives: readonly LifeState[], crossings: readonly Crossing[], thisYear: number): Plan {
  const rows: PlanRow[] = lives.map((l) => ({
    ...l,
    nextAge: l.upTo + 1,
    nextYear: l.born + l.upTo + 1,
    left: l.ended ? 0 : Math.max(0, l.diesAt - l.upTo),
  }));
  const warnings: string[] = [];
  for (const r of rows) {
    if (r.upTo > r.diesAt) warnings.push(`${r.short}: ${r.diesAt}歳で亡くなるはずが、${r.upTo}歳まで書いている`);
    if (r.ended && r.upTo !== r.diesAt) warnings.push(`${r.short}: 完結にしているが、最後の章が${r.diesAt}歳ではない`);
    if (!r.ended && r.upTo === r.diesAt) warnings.push(`${r.short}: 最後の章を書いたので ended: true にする`);
    if (!r.ended && r.nextAge === r.diesAt) warnings.push(`${r.short}: 次の章（${r.nextAge}歳）が最後の章`);
    if (!r.ended && r.nextYear === thisYear + 1) warnings.push(`${r.short}: 次の章（${r.nextYear}年）から未来になる`);
  }
  const bySlug = new Map(rows.map((r) => [r.slug, r]));
  for (const c of crossings) {
    for (const s of [c.a, c.b]) if (!bySlug.has(s)) warnings.push(`crossings.md: ${s} という人はいない`);
  }
  const due = crossings.filter(
    (c) =>
      c.status !== '書いた' &&
      [c.a, c.b].some((s) => {
        const r = bySlug.get(s);
        return r !== undefined && !r.ended && r.nextYear === c.year;
      }),
  );
  const alive = rows.filter((r) => !r.ended);
  const queue = alive.toSorted(
    (x, y) => (x.lastAt?.getTime() ?? 0) - (y.lastAt?.getTime() ?? 0) || x.upTo - y.upTo || x.slug.localeCompare(y.slug),
  );
  return { queue, finished: rows.filter((r) => r.ended), due, warnings };
}
