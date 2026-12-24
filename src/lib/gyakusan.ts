/** 「何時に始めればいい？」の計算。画面にも保存にも触らない。 */

export const MAX_STEPS = 12;
export const MAX_MINS = 600;
export const MAX_NAME = 30;
/** ひとつの手順につき、覚えておく回数。 */
export const KEEP = 5;
/** これより短い計測は、押しまちがいとして覚えない。 */
const MIN_MS = 30_000;
/** これより遅い出発は、次の日の同じ時刻をめざしていると考える。 */
const GRACE_MS = 6 * 3_600_000;
const MINUTE = 60_000;
const DAY_MIN = 1440;

export interface Step {
  name: string;
  mins: number;
}

export interface PresetList {
  time: string;
  steps: Step[];
}

export const PRESET_IDS = ['go', 'cook', 'clean'] as const;
export type PresetId = (typeof PRESET_IDS)[number];

export interface Preset extends PresetList {
  label: string;
  /** 「何時に○○？」 */
  ask: string;
  /** 「9:30 に○○には」 */
  toBe: string;
  /** 「このままだと 10:33 に○○」 */
  done: string;
}

const steps = (list: [string, number][]): Step[] => list.map(([name, mins]) => ({ name, mins }));

export const PRESETS: Record<PresetId, Preset> = {
  go: {
    label: '出かける',
    ask: '何時に着く？',
    toBe: '着くには',
    done: '着く',
    time: '08:30',
    steps: steps([
      ['起きてから動きだすまで', 10],
      ['身じたく', 25],
      ['朝ごはん', 15],
      ['駅まで歩く', 12],
      ['電車', 34],
      ['乗りかえや信号などの余裕', 10],
    ]),
  },
  cook: {
    label: '夕ごはんを作る',
    ask: '何時に食べる？',
    toBe: '食べるには',
    done: '食べられる',
    time: '19:00',
    steps: steps([
      ['買いもの', 30],
      ['お米をとぐ', 5],
      ['材料を切る', 20],
      ['煮る・焼く', 30],
      ['味をととのえて盛りつける', 10],
      ['テーブルを用意する', 5],
    ]),
  },
  clean: {
    label: '大そうじ・お客さんが来る前',
    ask: '何時にお客さんが来る？',
    toBe: 'まにあわせるには',
    done: '終わる',
    time: '14:00',
    steps: steps([
      ['床の物をかたづける', 20],
      ['そうじ機をかける', 15],
      ['トイレと洗面所', 25],
      ['台所をかたづける', 20],
      ['お茶とおかしを用意する', 10],
      ['自分の身じたく', 15],
    ]),
  },
};

export const isPresetId = (v: unknown): v is PresetId => PRESET_IDS.includes(v as PresetId);

export const clampMins = (n: number): number => (Number.isFinite(n) ? Math.min(MAX_MINS, Math.max(0, Math.round(n))) : 0);

/** 分の欄に打たれた文字。数字（全角も、うしろの「分」も可）でなければ null。 */
export function parseMins(text: string): number | null {
  const t = text.normalize('NFKC').trim().replace(/\s*分$/, '');
  return /^\d+$/.test(t) ? clampMins(Number(t)) : null;
}

/** "09:30" → 570。読めなければ null。 */
export function parseClock(text: string): number | null {
  const m = /^(\d{1,2}):(\d{2})/.exec(text);
  if (!m) return null;
  const h = Number(m[1]);
  const min = Number(m[2]);
  return h < 24 && min < 60 ? h * 60 + min : null;
}

export const totalMins = (list: readonly Step[]): number => list.reduce((sum, s) => sum + s.mins, 0);

/** 着く時刻から逆に数える。返す値は「着く日の0時」からの分で、前の日ならマイナス。 */
export function schedule(target: number, list: readonly Step[]): number[] {
  let at = target;
  const starts: number[] = [];
  for (let i = list.length - 1; i >= 0; i--) {
    at -= list[i]!.mins;
    starts[i] = at;
  }
  return starts;
}

export function clockText(min: number): { day: string; time: string } {
  const back = -Math.floor(min / DAY_MIN);
  const rest = ((min % DAY_MIN) + DAY_MIN) % DAY_MIN;
  const time = `${Math.floor(rest / 60)}:${String(rest % 60).padStart(2, '0')}`;
  const day = back <= 0 ? '' : back === 1 ? '前の日の' : `${back}日前の`;
  return { day, time };
}

export function spanText(mins: number): string {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  if (!h) return `${m}分`;
  return m ? `${h}時間${m}分` : `${h}時間`;
}

/** 最初の手順が「起き…」なら「起きる」。 */
export const startVerb = (list: readonly Step[]): string => (list[0]?.name.startsWith('起き') ? '起きる' : '始める');

export function move<T>(list: readonly T[], from: number, by: -1 | 1): T[] {
  const to = from + by;
  const next = [...list];
  if (to < 0 || to >= next.length || from < 0 || from >= next.length) return next;
  [next[from], next[to]] = [next[to]!, next[from]!];
  return next;
}

// ---- 計る ----

export type History = Record<string, number[]>;

export interface Run {
  preset: PresetId;
  steps: Step[];
  startedAt: number;
  /** 着かないといけない時刻（epoch ms）。 */
  deadline: number;
  /** 手順が終わった時刻。長さが手順の数になったら終わり。 */
  stamps: number[];
  /** 終わる前の記録。「1つもどる」で元にもどすために持つ。 */
  before?: History;
}

/** いま始めたとき、目標の時刻がどの日のことか。6時間までの遅れは今日のぶんとする。 */
export function deadlineFor(now: number, target: number, total: number): number {
  const earliest = now + total * MINUTE - GRACE_MS;
  const d = new Date(now);
  for (let offset = -1; ; offset++) {
    const at = new Date(d.getFullYear(), d.getMonth(), d.getDate() + offset, 0, target).getTime();
    if (at >= earliest || offset > 8) return at;
  }
}

export interface Now {
  index: number;
  finished: boolean;
  /** いまの手順の残り。すぎていればマイナス。 */
  leftMs: number;
  arriveAt: number;
  /** 目標より何分おそいか。早ければマイナス。分の単位は時計の表示に合わせる。 */
  lateMin: number;
}

/** 着く時刻まで3時間より多く余るのに始めたのは、時間を計ってみる練習。余裕や「○時間早い」は言わない。 */
export const isPractice = (run: Run): boolean => run.deadline - run.startedAt - totalMins(run.steps) * MINUTE > 3 * 3_600_000;

export function progress(run: Run, now: number): Now {
  const index = run.stamps.length;
  const finished = index >= run.steps.length;
  let leftMs = 0;
  let arriveAt = run.stamps[index - 1] ?? run.startedAt;
  if (!finished) {
    leftMs = arriveAt + run.steps[index]!.mins * MINUTE - now;
    arriveAt = now + Math.max(0, leftMs) + totalMins(run.steps.slice(index + 1)) * MINUTE;
  }
  const lateMin = Math.floor(arriveAt / MINUTE) - Math.floor(run.deadline / MINUTE);
  return { index, finished, leftMs, arriveAt, lateMin };
}

export interface Actual {
  name: string;
  planned: number;
  actual: number;
  /** 短すぎる・長すぎる計測は、くせの話や記録に使わない。 */
  counted: boolean;
}

export function actuals(run: Run): Actual[] {
  return run.stamps.slice(0, run.steps.length).map((end, i) => {
    const ms = end - (run.stamps[i - 1] ?? run.startedAt);
    const counted = ms >= MIN_MS && ms <= MAX_MINS * MINUTE;
    const step = run.steps[i]!;
    return { name: step.name, planned: step.mins, actual: Math.max(counted ? 1 : 0, Math.round(ms / MINUTE)), counted };
  });
}

export function remember(history: History, list: readonly Actual[]): History {
  const next: History = { ...history };
  for (const a of list) {
    const name = a.name.trim();
    if (!name || !a.counted) continue;
    next[name] = [...(Object.hasOwn(next, name) ? next[name]! : []), a.actual].slice(-KEEP);
  }
  return next;
}

/** いつもの時間（直近の中央値）。記録がなければ null。 */
export function usual(history: History, name: string): number | null {
  const key = name.trim();
  const list = Object.hasOwn(history, key) ? history[key]! : [];
  if (!list.length) return null;
  const sorted = [...list].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return Math.round(sorted.length % 2 ? sorted[mid]! : (sorted[mid - 1]! + sorted[mid]!) / 2);
}

export function observation(list: readonly Actual[]): string {
  const counted = list.filter((a) => a.counted);
  if (!counted.length) return '計った時間が短すぎて、くせはまだ分かりません';
  const top = counted.reduce((best, a) => (Math.abs(a.actual - a.planned) > Math.abs(best.actual - best.planned) ? a : best));
  const gap = top.actual - top.planned;
  if (Math.abs(gap) <= 1) return '見積もりが、ほぼぴったりの人です';
  const name = top.name.trim() || '名前のないこと';
  return `「${name}」は、思ったより${Math.abs(gap)}分${gap > 0 ? '長い' : '早い'}人です`;
}

// ---- 保存したものを読む（こわれていても落ちないように） ----

const record = (v: unknown): Record<string, unknown> => (v && typeof v === 'object' ? (v as Record<string, unknown>) : {});

export function readSteps(v: unknown): Step[] | null {
  if (!Array.isArray(v)) return null;
  return v.slice(0, MAX_STEPS).map((s) => {
    const r = record(s);
    return { name: typeof r.name === 'string' ? r.name.slice(0, MAX_NAME) : '', mins: clampMins(Number(r.mins)) };
  });
}

export function readHistory(v: unknown): History {
  const out: History = {};
  for (const [name, list] of Object.entries(record(v))) {
    if (name === '__proto__' || !Array.isArray(list)) continue;
    const nums = list.filter((n): n is number => typeof n === 'number' && Number.isFinite(n)).slice(-KEEP);
    if (nums.length) out[name] = nums;
  }
  return out;
}

export function readRun(v: unknown, now: number): Run | null {
  const r = record(v);
  const list = readSteps(r.steps);
  const { startedAt, deadline, stamps, preset } = r;
  if (!list?.length || !isPresetId(preset) || typeof startedAt !== 'number' || typeof deadline !== 'number') return null;
  if (!Array.isArray(stamps) || !stamps.every((n) => typeof n === 'number') || stamps.length > list.length) return null;
  // まる1日たった計測は、もう続きではない。
  if (now - ((stamps.at(-1) as number | undefined) ?? startedAt) > 24 * 3_600_000) return null;
  return { preset, steps: list, startedAt, deadline, stamps: stamps as number[], before: r.before ? readHistory(r.before) : undefined };
}
