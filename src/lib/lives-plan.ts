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

/** One year line that names someone after the line where they died. */
export interface AfterDeath {
  who: string;
  diedAt: number;
  age: number;
  line: string;
}

/** Words that mean the line is about someone who is gone (a memory, a grave, a keepsake). */
const GONE = /亡くな|死ん|死な|墓|葬|命日|形見|遺|生きていたら|思い出|言っていた|だった|ていた|残した|もらった|のこと/;
/** Family words in front of a name: 「祖母キヨ」→「キヨ」, 「祖父の甚八」→「甚八」. */
const KIN = /^(?:.*?の)?(?:祖父|祖母|曾祖母|曾祖父|父|母|兄|姉|弟|妹|夫|妻|おじ|おば|叔父|叔母|伯父|伯母|いとこ)の?/;

/**
 * People who die in a life's year lines (「冬、父メオが亡くなる。」), and later lines that name them
 * without a word of memory, so a writer can check they are not alive again. Family words alone
 * (「祖母が亡くなる」) are skipped: they cannot be told apart from another grandmother.
 */
export function afterDeath(text: string): { deaths: { who: string; age: number }[]; suspects: AfterDeath[] } {
  const block = /^---\r?\n([\s\S]*?)\r?\n---/.exec(text)?.[1] ?? '';
  const lines: { age: number; line: string }[] = [];
  let age = -1;
  for (const raw of block.split(/\r?\n/)) {
    const m = /^\s*- age: (\d+)\s*$/.exec(raw);
    if (m) age = Number(m[1]);
    else if (age >= 0 && /^\s*- "/.test(raw)) lines.push({ age, line: raw.trim().replace(/^- "|"$/g, '') });
  }
  const deaths: { who: string; age: number }[] = [];
  for (const { age: a, line } of lines) {
    for (const m of line.matchAll(/(?:^|[、。」])([^、。「」]{1,14}?)が(?:[^、。]{0,12}で)?亡くなる/g)) {
      const who = m[1].replace(KIN, '').replace(/^\d+月、?/, '').trim();
      if (who.length >= 2 && !deaths.some((d) => d.who === who)) deaths.push({ who, age: a });
    }
  }
  const suspects: AfterDeath[] = [];
  for (const d of deaths) {
    for (const { age: a, line } of lines) {
      if (a > d.age && line.includes(d.who) && !GONE.test(line)) suspects.push({ who: d.who, diedAt: d.age, age: a, line });
    }
  }
  return { deaths, suspects };
}

/** School years in Japan start in April: the year someone born in `month` turns this age, by step. */
const JAPAN_STEPS: { step: string; pattern: RegExp; at: number }[] = [
  { step: '小学校の入学', pattern: /小学校に(?:入る|入学|上がる)/, at: 6 },
  { step: '中学の入学', pattern: /中学(?:校)?に(?:入る|入学|上がる|進む)/, at: 12 },
  { step: '高校の入学', pattern: /高校に(?:入る|入学|上がる|進む)/, at: 15 },
];

/**
 * Year lines of a life whose date does not add up, for a writer to fix:
 * - in Japan, a school entry or 成人式 in the wrong year for the birth month (only the person's own
 *   lines: ones that start with someone else are skipped);
 * - months that run backwards inside one year.
 * `birthMonth` comes from the private note (「生まれ: 1968年6月3日」).
 */
export function yearSuspects(text: string, country: string, birthMonth?: number): string[] {
  const block = /^---\r?\n([\s\S]*?)\r?\n---/.exec(text)?.[1] ?? '';
  const out: string[] = [];
  let age = -1;
  let month = 0;
  for (const raw of block.split(/\r?\n/)) {
    const m = /^\s*- age: (\d+)\s*$/.exec(raw);
    if (m) {
      age = Number(m[1]);
      month = 0;
      continue;
    }
    if (age < 0 || !/^\s*- "/.test(raw)) continue;
    const line = raw.trim().replace(/^- "|"$/g, '');
    const now = Number(/^(\d{1,2})月/.exec(line)?.[1] ?? 0);
    if (now && now < month) out.push(`${age}歳: ${month}月の行のあとに${now}月の行「${line.slice(0, 24)}」`);
    if (now) month = now;
    if (country !== '日本' || !birthMonth) continue;
    // Born January to March: a school year ahead of the rest of the same calendar year.
    const late = birthMonth <= 3 ? 0 : 1;
    const own = line.replace(/^(?:\d{1,2}月|春|秋|冬|夏)、/, '');
    for (const s of JAPAN_STEPS) {
      const at = s.at + late;
      if (age !== at && age <= 20 && new RegExp(`^(?:島の|町の|地元の|近くの|市立の|県立の)?${s.pattern.source}`).test(own))
        out.push(`${age}歳: ${birthMonth}月生まれの${s.step}は${at}歳の年「${line.slice(0, 24)}」`);
    }
    // From 1949 to 1999 the ceremony was on 15 January, for those who had turned 20 by then.
    if (/成人式/.test(own) && age !== 21 && age < 25) out.push(`${age}歳: 成人式は1月なので21歳の年「${line.slice(0, 24)}」`);
  }
  return out;
}

/** The birth month in a private note: 「- 生まれ: 1968年6月3日、…」. */
export function birthMonth(note: string): number | undefined {
  const m = /生まれ[:：]\s*\d{4}年(\d{1,2})月/.exec(note);
  return m ? Number(m[1]) : undefined;
}

/** The last sentence of each of the newest years: read together they show when every year ends the same way. */
export function closers(text: string, years: number): string[] {
  const block = /^---\r?\n([\s\S]*?)\r?\n---/.exec(text)?.[1] ?? '';
  const last = new Map<number, string>();
  let age = -1;
  for (const raw of block.split(/\r?\n/)) {
    const m = /^\s*- age: (\d+)\s*$/.exec(raw);
    if (m) age = Number(m[1]);
    else if (age >= 0 && /^\s*- "/.test(raw)) last.set(age, raw.trim().replace(/^- "|"$/g, ''));
  }
  return [...last].slice(-years).map(([a, line]) => `${a}歳「${line.match(/[^。]*。?」?$/)?.[0] || line}」`);
}
