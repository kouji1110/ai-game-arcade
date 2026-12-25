/** 「お年玉は全部でいくら？」の計算。画面にも保存にも触らない。 */

/** いちばん近いお正月。入れてもらう学年は、この年の1月1日の学年。 */
export const YEAR = 2027;
export const MAX_KIDS = 12;
export const MAX_NAME = 10;
export const MAX_AMOUNT = 50_000;
export const MAX_PER_AGE = 3_000;

/**
 * 学年は数で持つ。小1が1、高3が12。年長が0で、そこから下がって0歳児が-5。
 * 高校のあとは 13 が19歳、14 が20歳の年度。
 */
export const MIN_LEVEL = -5;
export const MAX_LEVEL = 14;

export const GRADE_GROUPS: { label: string; grades: { level: number; label: string }[] }[] = [
  { label: '未就学', grades: ['0歳児', '1歳児', '2歳児', '年少', '年中', '年長'].map((label, i) => ({ level: i - 5, label })) },
  { label: '小学生', grades: [1, 2, 3, 4, 5, 6].map((n) => ({ level: n, label: `小${n}` })) },
  { label: '中学生', grades: [1, 2, 3].map((n) => ({ level: n + 6, label: `中${n}` })) },
  { label: '高校生', grades: [1, 2, 3].map((n) => ({ level: n + 9, label: `高${n}` })) },
  { label: '大学など', grades: [19, 20].map((n) => ({ level: n - 6, label: `${n}歳` })) },
];

export function gradeLabel(level: number): string {
  return GRADE_GROUPS.flatMap((g) => g.grades).find((g) => g.level === level)?.label ?? '';
}

/** その学年の年度にむかえる年（小1なら7）。 */
export const ageOf = (level: number): number => level + 6;

/** 打ちこまれた金額を読む。全角の数字や「,」「円」もよい。読めなければ null。0〜max、100円きざみにする。 */
export function parseAmount(text: string, max: number): number | null {
  const digits = text.normalize('NFKC').replace(/[\s,、円]/g, '');
  if (!/^\d+$/.test(digits)) return null;
  return Math.min(max, Math.round(Number(digits) / 100) * 100);
}

/** 学年の段。sample は見本の金額で、相場ではない。 */
export const TIERS = [
  { label: '未就学', upTo: 0, sample: 500 },
  { label: '小1〜小3', upTo: 3, sample: 1000 },
  { label: '小4〜小6', upTo: 6, sample: 3000 },
  { label: '中学生', upTo: 9, sample: 5000 },
  { label: '高校生', upTo: 12, sample: 10_000 },
  { label: '大学など', upTo: MAX_LEVEL, sample: 10_000 },
] as const;

export type Mode = 'grade' | 'same' | 'age';
export type Limit = 'school' | 'twenty';
const LAST_LEVEL: Record<Limit, number> = { school: 12, twenty: 14 };

export interface Kid {
  name: string;
  level: number;
  /** この子だけ、決め方の金額にいくら足すか（へらすならマイナス）。 */
  extra?: number;
}

export interface State {
  kids: Kid[];
  mode: Mode;
  tiers: number[];
  same: number;
  perAge: number;
  thousandOnly: boolean;
  limit: Limit;
}

export function sampleState(): State {
  return {
    kids: [
      { name: 'ソウタ', level: 8 },
      { name: 'ミオ', level: 4 },
      { name: 'ハル', level: 0 },
    ],
    mode: 'grade',
    tiers: TIERS.map((t) => t.sample),
    same: 3000,
    perAge: 500,
    thousandOnly: false,
    limit: 'school',
  };
}

/** 保存してあったものを読む。おかしい所は見本の値にする。何もなければ見本。 */
export function readState(raw: unknown): State {
  const s = sampleState();
  if (!raw || typeof raw !== 'object') return s;
  const r = raw as Record<string, unknown>;
  const int = (v: unknown, min: number, max: number, or: number) =>
    typeof v === 'number' && Number.isInteger(v) && v >= min && v <= max ? v : or;
  if (Array.isArray(r.kids)) {
    s.kids = r.kids.slice(0, MAX_KIDS).map((k: Partial<Kid> | null) => ({
      name: typeof k?.name === 'string' ? k.name.slice(0, MAX_NAME) : '',
      level: int(k?.level, MIN_LEVEL, MAX_LEVEL, 1),
      ...(int(k?.extra, -MAX_AMOUNT, MAX_AMOUNT, 0) ? { extra: k!.extra! } : {}),
    }));
  }
  if (r.mode === 'same' || r.mode === 'age') s.mode = r.mode;
  const tiers = Array.isArray(r.tiers) ? r.tiers : [];
  s.tiers = s.tiers.map((v, i) => int(tiers[i], 0, MAX_AMOUNT, v));
  s.same = int(r.same, 0, MAX_AMOUNT, s.same);
  s.perAge = int(r.perAge, 0, MAX_PER_AGE, s.perAge);
  s.thousandOnly = r.thousandOnly === true;
  if (r.limit === 'twenty') s.limit = 'twenty';
  return s;
}

/** その学年の子の金額を決めている所。学年の段、みんな同じ額、年齢にかける額のどれか。 */
export type Knob = number | 'same' | 'perAge';

export const knobFor = (level: number, s: State): Knob =>
  s.mode === 'same' ? 'same' : s.mode === 'age' ? 'perAge' : TIERS.findIndex((t) => level <= t.upTo);

export const knobMax = (knob: Knob): number => (knob === 'perAge' ? MAX_PER_AGE : MAX_AMOUNT);
export const knobStep = (knob: Knob): number => (knob === 'perAge' ? 100 : 500);

export const readKnob = (knob: Knob, s: State): number => (knob === 'same' ? s.same : knob === 'perAge' ? s.perAge : (s.tiers[knob] ?? 0));

export function turnKnob(knob: Knob, value: number, s: State): State {
  const v = Math.min(knobMax(knob), Math.max(0, value));
  if (knob === 'same') return { ...s, same: v };
  if (knob === 'perAge') return { ...s, perAge: v };
  return { ...s, tiers: s.tiers.map((t, i) => (i === knob ? v : t)) };
}

export function amountFor(level: number, s: State): number {
  if (s.mode === 'same') return s.same;
  if (s.mode === 'age') return ageOf(level) * s.perAge;
  return s.tiers[TIERS.findIndex((t) => level <= t.upTo)] ?? 0;
}

/**
 * その子の金額。多くした子は、上の学年でもその金額のままで、決め方の金額が追いこしたらそちらになる（1万円にした小1が、
 * 高3で1万9千円にはならない）。少なくした子は、ほかの子との差のまま。
 */
export function amountOf(kid: Kid, level: number, s: State): number {
  const extra = kid.extra ?? 0;
  const usual = amountFor(level, s);
  const v = extra > 0 ? Math.max(usual, amountFor(kid.level, s) + extra) : usual + extra;
  return Math.min(MAX_AMOUNT, Math.max(0, v));
}

/** この子だけの金額にする。決め方と同じになったら、差は持たない。 */
export function setOwn(index: number, amount: number, s: State): State {
  const v = Math.min(MAX_AMOUNT, Math.max(0, amount));
  return {
    ...s,
    kids: s.kids.map((k, i) => {
      if (i !== index) return k;
      const extra = v - amountFor(k.level, s);
      return { name: k.name, level: k.level, ...(extra ? { extra } : {}) };
    }),
  };
}

/** この子の金額を、同じ決め方の子みんなの金額にする。年齢にかける決め方では、できない。 */
export function forAll(index: number, s: State): State {
  const kid = s.kids[index]!;
  const knob = knobFor(kid.level, s);
  if (knob === 'perAge') return s;
  const next = turnKnob(knob, amountOf(kid, kid.level, s), s);
  return { ...next, kids: s.kids.map((k) => (knobFor(k.level, s) === knob ? { name: k.name, level: k.level } : k)) };
}

export const MONEY = [10_000, 5000, 1000, 500, 100] as const;
export type Counts = Record<(typeof MONEY)[number], number>;

/** ひとつの袋に入れる額を、なるべく少ない枚数に分ける（100円単位まで）。 */
export function split(amount: number, thousandOnly = false): Counts {
  const counts: Counts = { 10000: 0, 5000: 0, 1000: 0, 500: 0, 100: 0 };
  let rest = amount;
  for (const m of MONEY) {
    if (thousandOnly && m > 1000) continue;
    counts[m] = Math.floor(rest / m);
    rest %= m;
  }
  return counts;
}

export const moneyName = (m: number): string => `${m.toLocaleString('ja-JP')}円${m >= 1000 ? '札' : '玉'}`;
export const yen = (n: number): string => `${n.toLocaleString('ja-JP')}円`;
export const kidName = (kid: Kid, index: number): string => kid.name.trim() || `${index + 1}人目`;

export interface Share {
  index: number;
  name: string;
  level: number;
  amount: number;
}

const sum = (list: Share[]) => list.reduce((n, s) => n + s.amount, 0);

/** YEAR から after 年後のお正月。2年目からは、決めた学年をこえた子は入らない。 */
function sharesAfter(s: State, after: number): Share[] {
  return s.kids
    .map((k, index) => ({ index, name: kidName(k, index), level: k.level + after, amount: amountOf(k, k.level + after, s) }))
    .filter((x) => after === 0 || x.level <= LAST_LEVEL[s.limit]);
}

/** YEAR から after 年後のお正月に、いくら要るか。 */
export function newYear(s: State, after = 0) {
  const shares = sharesAfter(s, after);
  const counts: Counts = split(0);
  for (const x of shares) {
    const c = split(x.amount, s.thousandOnly);
    for (const m of MONEY) counts[m] += c[m];
  }
  return { shares, counts, total: sum(shares), bags: shares.filter((x) => x.amount > 0).length };
}

export interface YearRow {
  year: number;
  total: number;
  shares: Share[];
}

export function future(s: State) {
  const years: YearRow[] = [];
  for (let after = 0; after <= MAX_LEVEL - MIN_LEVEL; after++) {
    const all = sharesAfter(s, after);
    if (!all.length) break;
    const shares = all.filter((x) => x.amount > 0);
    years.push({ year: YEAR + after, total: sum(shares), shares });
  }
  while (years.length && years.at(-1)!.total === 0) years.pop();
  // 同じ金額の年が並んだら、早いほう。
  const max = years.reduce<YearRow | null>((best, y) => (best && best.total >= y.total ? best : y), null);
  const last = years.at(-1) ?? null;
  return { years, total: years.reduce((n, y) => n + y.total, 0), max, last };
}

/** 買いものに持っていくメモ。 */
export function memo(s: State): string {
  const now = newYear(s);
  const money = MONEY.filter((m) => now.counts[m]).map((m) => `${moneyName(m)} ${now.counts[m]}枚`);
  return [
    `${YEAR}年のお年玉`,
    `合計 ${yen(now.total)}（ポチ袋 ${now.bags}枚）`,
    ...(money.length ? [`用意するお金: ${money.join('、')}`] : []),
    ...now.shares.map((x) => `・${x.name}（${gradeLabel(x.level)}） ${yen(x.amount)}`),
  ].join('\n');
}
