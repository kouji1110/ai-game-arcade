/** 「鍵しめたっけ？をなくす」: who minds the house, and what the browser remembers of the last time out. */
export { KAGI_KEY } from './storage-keys';

export interface Sitter {
  id: string;
  name: string;
  /** Colours of its house: the wall, the door, the hall behind the door, and the letters on the wall. */
  wall: string;
  door: string;
  inside: string;
  ink: string;
  /** How it is in the house right now. */
  now: string;
  /** What to say aloud while turning the key. */
  say: string;
  /** How the hidden sitter shows, for those who cannot see the picture. */
  peek: string;
  /** What it reports when you are home again. */
  back: string;
}

const INK = '#1d1c2a';
const CREAM = '#fff8ea';

const sitter = (id: string, name: string, [wall, door, inside, ink]: string[], now: string, peek: string, back: string): Sitter => ({
  id, name, wall: wall!, door: door!, inside: inside!, ink: ink!, now, say: `${name}さん、よろしく`, peek, back,
});

export const SITTERS: readonly Sitter[] = [
  sitter('penguin', 'ペンギン', ['#b93524', '#20325c', '#f6dcae', CREAM], '玄関の床が冷たくて、ごきげんです。', 'ドアの下から、黄色い足が出ています。', '冷蔵庫は、3回しかあけていません。'),
  sitter('dachou', 'だちょう', ['#8fbcd6', '#cf3f2b', '#f6dcae', INK], '頭が天井につかえています。', '郵便受けから、目がこちらを見ています。', 'だれも来ませんでした。天井は、少しへこみました。'),
  sitter('tako', 'たこ', ['#20325c', '#2f8a86', '#f3d9b1', CREAM], '8本の足で、くつを全部はいています。', '郵便受けから、足が1本出ています。', '鍵は8本とも、もとの場所です。'),
  sitter('kujira', 'くじら', ['#ecd7ab', '#8c3b2e', '#20325c', INK], '玄関にはまって、出られません。', 'ドアの上で、潮がふいています。', 'だれも入れませんでした。私がつまっていたので。'),
  sitter('gorilla', 'ゴリラ', ['#24634d', '#d9874f', '#f6dcae', CREAM], 'エプロンをしめて、くつを磨いています。', '郵便受けに、指がかかっています。', 'くつは、ぜんぶ光っています。スリッパも。'),
  sitter('rakuda', 'ラクダ', ['#5b3a78', '#cf6a3a', '#f4dfb6', CREAM], 'こぶに、傘が2本かかっています。', '郵便受けから、口がもぐもぐしています。', '水は、ひと口も飲んでいません。'),
  sitter('flamingo', 'フラミンゴ', ['#1d6169', '#e8dcc0', '#f9e7c4', CREAM], '片足で立って、もう片足はスリッパです。', '2階の窓から、首を出しています。', 'ずっと片足でした。交代はいませんでした。'),
  sitter('namakemono', 'なまけもの', ['#d98f78', '#2f5d50', '#f4e3c1', INK], 'ドアの上から、ぶら下がったままです。', 'ドアの上に、つめが見えています。', 'まだ「いってらっしゃい」の途中です。'),
  sitter('hitsuji', 'ひつじ', ['#8f2f3b', '#8fbcd6', '#4a3550', CREAM], '毛がふくらんで、すきまがありません。', 'ドアのまわりから、毛がはみ出しています。', 'すきま風は、1回も入りませんでした。'),
  sitter('kuwagata', 'クワガタ', ['#a9cf8c', '#6a4a9c', '#f7e6bd', INK], '角で、かぎ置きをはさんでいます。', '郵便受けから、角が2本出ています。', 'かぎ置きは、ずっとはさんでいました。'),
  sitter('wani', 'ワニ', ['#e9a3b2', '#20325c', '#f8e4bf', INK], '口をあけて、かさ立ての代わりをしています。', 'ドアに、しっぽがはさまっています。', 'だれも、かんでいません。だれも来なかったので。'),
  sitter('fukurou', 'フクロウ', ['#2b2a4a', '#b5542f', '#f3d69c', CREAM], 'まばたきを、左右べつべつにしています。', 'のぞき窓に、目が2つあります。', '一睡もしていません。昼なので、ねます。'),
];

export const sitterOf = (id: string): Sitter => SITTERS.find((s) => s.id === id) ?? SITTERS[0]!;

export const CHECKS = [
  { id: 'konro', name: 'コンロ' },
  { id: 'stove', name: 'ストーブ' },
  { id: 'mado', name: '窓' },
  { id: 'iron', name: 'アイロン' },
  { id: 'aircon', name: 'エアコン' },
  { id: 'denki', name: '電気' },
] as const;

/** How many of the last sitters may not come again. */
export const REST = 6;

/** Somebody who was not among the last six; `r` in [0, 1) chooses. */
export function nextSitter(recent: readonly string[], r: number): string {
  const last = recent.slice(-REST);
  const free = SITTERS.filter((s) => !last.includes(s.id));
  return free[Math.min(free.length - 1, Math.max(0, Math.floor(r * free.length)))]!.id;
}

export interface Kagi {
  phase: 'ready' | 'out' | 'home';
  sitter: string;
  /** The last sitters, the present one at the end. */
  recent: string[];
  /** The day the sitter of `ready` was chosen (this device's date). */
  day: string;
  /** The checks this person wants. */
  checks: string[];
  /** When each was pressed. */
  done: Record<string, number>;
  lockedAt: number;
  backAt: number;
}

export function dayOf(at: number): string {
  const d = new Date(at);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** A new sitter for the next time out: checks stay chosen, nothing stays pressed. */
export function another(k: Kagi, now: number, r: number): Kagi {
  const id = nextSitter(k.recent, r);
  return { ...k, phase: 'ready', sitter: id, recent: [...k.recent, id].slice(-REST), day: dayOf(now), done: {}, lockedAt: 0, backAt: 0 };
}

const EMPTY: Kagi = { phase: 'ready', sitter: '', recent: [], day: '', checks: [], done: {}, lockedAt: 0, backAt: 0 };
const time = (v: unknown): number => (typeof v === 'number' && Number.isFinite(v) && v > 0 && v < 8.6e15 ? v : 0);
const known = (v: unknown, ids: readonly string[]): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string' && ids.includes(x)) : []);

/** What is stored, whatever it is; `null` when there is nothing to go by. */
export function parseKagi(raw: string | null): Kagi | null {
  let v: unknown;
  try {
    v = JSON.parse(raw ?? 'null');
  } catch {
    return null;
  }
  if (typeof v !== 'object' || v === null) return null;
  const o = v as Record<string, unknown>;
  const ids = SITTERS.map((s) => s.id);
  const checkIds = CHECKS.map((c) => c.id as string);
  if (typeof o.sitter !== 'string' || !ids.includes(o.sitter)) return null;
  const lockedAt = time(o.lockedAt);
  const backAt = time(o.backAt);
  const done: Record<string, number> = {};
  if (typeof o.done === 'object' && o.done !== null) {
    for (const [id, at] of Object.entries(o.done)) if (checkIds.includes(id) && time(at)) done[id] = time(at);
  }
  const phase = o.phase === 'out' && lockedAt ? 'out' : o.phase === 'home' && backAt ? 'home' : 'ready';
  return {
    phase,
    sitter: o.sitter,
    recent: [...known(o.recent, ids).filter((id) => id !== o.sitter), o.sitter].slice(-REST),
    day: typeof o.day === 'string' ? o.day : '',
    checks: [...new Set(known(o.checks, checkIds))],
    done,
    lockedAt,
    backAt,
  };
}

const HOUR = 3_600_000;

/**
 * What the page shows when it is opened or looked at again. Out stays out however long it takes. A report
 * of an hour ago is over; another day has another sitter; a ✓ of three hours ago says nothing about now.
 */
export function settle(k: Kagi | null, now: number, r: number): Kagi {
  if (!k) return another(EMPTY, now, r);
  if (k.phase === 'out') return k;
  if (k.phase === 'home') return now - k.backAt > HOUR ? another(k, now, r) : k;
  if (k.day !== dayOf(now)) return another(k, now, r);
  return { ...k, done: Object.fromEntries(Object.entries(k.done).filter(([, at]) => now - at < 3 * HOUR)) };
}

export const clock = (at: number): string => `${new Date(at).getHours()}:${String(new Date(at).getMinutes()).padStart(2, '0')}`;

/** The button was pressed by mistake: one step back, with the same sitter and the same times. */
export const undo = (k: Kagi): Kagi => (k.phase === 'out' ? { ...k, phase: 'ready', lockedAt: 0 } : k.phase === 'home' ? { ...k, phase: 'out', backAt: 0 } : k);

/** 「」 today, 「きのう」, or the date. */
export function whichDay(at: number, now: number): string {
  if (dayOf(at) === dayOf(now)) return '';
  const y = new Date(now);
  y.setDate(y.getDate() - 1);
  if (dayOf(at) === dayOf(y.getTime())) return 'きのう';
  return `${new Date(at).getMonth() + 1}月${new Date(at).getDate()}日`;
}

export function ago(at: number, now: number): string {
  const min = Math.floor((now - at) / 60_000);
  if (min < 1) return 'たった今';
  if (min < 60) return `${min}分前`;
  const hours = Math.floor(min / 60);
  if (hours < 24) return min % 60 ? `${hours}時間${min % 60}分前` : `${hours}時間前`;
  return `${Math.floor(hours / 24)}日前`;
}
