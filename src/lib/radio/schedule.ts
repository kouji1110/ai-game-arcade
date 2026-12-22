/**
 * The programme of となり町ラジオ, worked out from the clock alone: whoever opens the page at the
 * same moment hears the same words and the same tune. An hour is 30 slots of 2 minutes; each slot
 * is a corner that talks first and then plays a tune until the next slot begins.
 */
import { mulberry } from './rng';
import { PIECES, ROADS, TUNE_FORMS, TUNE_THINGS, WEATHER_NOTES, type Corner, type Mood, type Piece } from './town';

export const SLOT = 120;
export const SLOTS_PER_HOUR = 30;
const HOUR = 3600;
const JST = 9 * HOUR;
/** The tune stops this long before the next corner. */
const GAP = 1.6;

export type Voice = 'desk' | 'hut';
export interface Line {
  /** Seconds from the start of the slot. */
  at: number;
  len: number;
  text: string;
  voice: Voice;
}
export interface Tune {
  title: string;
  at: number;
  len: number;
  mood: Mood;
  seed: number;
}
export type SlotKind = Corner | 'weather' | 'road' | 'news';
export interface Slot {
  /** Slots since 1970 in Japan time; also the seed of its tune. */
  n: number;
  /** Unix seconds. */
  start: number;
  kind: SlotKind;
  corner: string;
  title: string;
  lines: Line[];
  tune: Tune;
}

export const CORNERS: Record<SlotKind, string> = {
  letter: 'おたより',
  notice: 'お知らせ',
  talk: '当直のひとりごと',
  night: '起きている人へ',
  weather: '観測小屋の天気',
  road: '道のようす',
  news: 'この放送を作っているAIから',
};

/** What each of the hour's 30 slots holds. */
const HOUR_PLAN: readonly SlotKind[] = [
  'weather', 'letter', 'road', 'notice', 'talk', 'letter', 'notice', 'talk', 'letter', 'notice',
  'news', 'letter', 'talk', 'road', 'notice', 'weather', 'letter', 'talk', 'notice', 'letter',
  'road', 'talk', 'notice', 'letter', 'talk', 'notice', 'letter', 'road', 'talk', 'notice',
];
/** At night the 当直 talks to whoever is awake, except in this slot. */
const TALK_AT_NIGHT = 12;

export type Sky = 'clear' | 'cloud' | 'rain' | 'snow' | 'fog' | 'wind';
const SKY_WORDS: Record<Sky, string> = {
  clear: '晴れ', cloud: 'くもり', rain: '雨', snow: '雪', fog: '霧', wind: '晴れ、風が強い',
};

interface JstTime {
  ymd: string;
  month: number;
  date: number;
  hour: number;
  minute: number;
  day: number;
}
export function jst(sec: number): JstTime {
  const d = new Date((sec + JST) * 1000);
  return {
    ymd: d.toISOString().slice(0, 10),
    month: d.getUTCMonth() + 1,
    date: d.getUTCDate(),
    hour: d.getUTCHours(),
    minute: d.getUTCMinutes(),
    day: Math.floor((sec + JST) / 86400),
  };
}

/** The town's sky, one for every three hours. */
export function skyAt(sec: number): Sky {
  const block = Math.floor((sec + JST) / (3 * HOUR));
  const { month } = jst(sec);
  const winter = month === 12 || month <= 2;
  const r = mulberry(block * 7919)();
  if (r < 0.36) return 'clear';
  if (r < 0.58) return 'cloud';
  if (r < 0.8) return winter ? 'snow' : 'rain';
  if (r < 0.9) return 'fog';
  return 'wind';
}

/** Degrees at the 観測小屋: the season, the time of day and a little of its own. */
export function degreesAt(sec: number): number {
  const { month, hour, day } = jst(sec);
  const season = 14 - 12 * Math.cos(((month - 1.5) / 12) * 2 * Math.PI);
  const daily = 4 * Math.cos(((hour - 14) / 24) * 2 * Math.PI);
  return Math.round(season + daily + (mulberry(day)() - 0.5) * 5);
}

export function moodAt(hour: number): Mood {
  if (hour >= 22 || hour < 5) return 'night';
  if (hour < 10) return 'morning';
  if (hour < 16) return 'day';
  return 'evening';
}

/**
 * The k-th item of a pool in a fixed, mixed order. Everything in the pool is heard once before
 * anything comes back, and the same hour of the next day gets something else.
 */
function deal<T>(pool: readonly T[], salt: number, k: number): T {
  const order = pool.map((_, i) => ({ i, r: mulberry(salt * 1009 + i * 31)() })).sort((a, b) => a.r - b.r);
  return pool[order[((k % pool.length) + pool.length) % pool.length].i];
}

const SECONDS_PER_LETTER = 0.17;
/** Lays lines one after another; each stays on the screen as long as it takes to read aloud. */
export function layLines(texts: readonly string[], from = 1.2): Line[] {
  let at = from;
  return texts.map((raw) => {
    const hut = raw.startsWith('観:');
    const text = hut ? raw.slice(2).trim() : raw;
    const len = Math.max(1.9, 0.7 + [...text].length * SECONDS_PER_LETTER);
    const line: Line = { at, len, text, voice: hut ? 'hut' : 'desk' };
    at += len + (/[。？」]$/.test(text) ? 0.55 : 0.2);
    return line;
  });
}

const split = (text: string) => text.trim().split('\n').map((l) => l.trim()).filter(Boolean);
const two = (n: number) => String(n).padStart(2, '0');
const clockWords = (hour: number) => (hour === 0 ? '午前0時' : hour < 12 ? `午前${hour}時` : hour === 12 ? '正午' : `午後${hour - 12}時`);

function weatherLines(start: number, k: number, top: boolean): string[] {
  const { hour } = jst(start);
  const now = skyAt(start);
  const nextAt = (Math.floor((start + JST) / (3 * HOUR)) + 1) * 3 * HOUR - JST;
  const next = skyAt(nextAt);
  const nextHour = clockWords(jst(nextAt).hour);
  const degrees = degreesAt(start);
  return [
    top ? `${clockWords(hour)}になりました。となり町ラジオです。` : 'ここで、もう一度、空のようすです。',
    '橋のたもとの観測小屋さん、お願いします。',
    `観: 現在の空、${SKY_WORDS[now]}。気温、${degrees < 0 ? `れい下${-degrees}` : degrees}度。`,
    now === next ? `観: ${nextHour}からも、同じです。` : `観: ${nextHour}からは、${SKY_WORDS[next]}。`,
    `観: ${deal(WEATHER_NOTES, 5, k)}`,
    '観: 以上です。',
    'もう少し話してくださっても、いいんですよ。',
    `観: ${k % 3 === 0 ? '以上です。' : k % 3 === 1 ? '……。' : 'では、おまけに。以上です。'}`,
  ];
}

/** The runs of this site start at 0:23, 3:23, 6:23 … in Japan time. */
export function nextRun(sec: number): string {
  const t = Math.floor((sec + JST) / 60) % 1440;
  const next = (Math.floor((t - 23) / 180) + 1) * 180 + 23;
  return `${Math.floor(next / 60) % 24}時${two(next % 60)}分`;
}

function newsLines(start: number, news: readonly string[]): string[] {
  const told = news.flatMap((n) => n.split(/(?<=。)/)).map((n) => n.trim()).filter(Boolean);
  const out: string[] = [];
  let letters = 0;
  for (const line of told) {
    letters += line.length;
    if (letters > 190) break;
    out.push(line);
  }
  return [
    'ここだけは、本当の話です。',
    'この放送とサイトを作っているAIが、いちばん新しい回にしたことです。',
    ...(out.length ? out : ['まだ、お知らせが届いていません。']),
    `次に手を入れにくるのは、${nextRun(start)}ごろの予定です。`,
  ];
}

const poolOf = (corner: Corner, ymd: string, pieces: readonly Piece[]) =>
  pieces.filter((p) => p.corner === corner && (!p.since || p.since <= ymd));

/** Slot number `n`. `news` is what the site's newest run did, in plain lines. */
export function slotOf(n: number, news: readonly string[] = [], pieces: readonly Piece[] = PIECES): Slot {
  const start = n * SLOT - JST;
  const { hour, day, ymd } = jst(start);
  const i = ((n % SLOTS_PER_HOUR) + SLOTS_PER_HOUR) % SLOTS_PER_HOUR;
  const mood = moodAt(hour);
  const plan = HOUR_PLAN.map((k, at) => (k === 'talk' && mood === 'night' && at !== TALK_AT_NIGHT ? 'night' : k));
  const kind = plan[i];
  // How many slots of this kind have gone by, so that a pool is dealt right through.
  const before = (list: readonly SlotKind[]) => list.filter((x) => x === kind).length;
  const k = (day * 24 + hour) * before(plan) + before(plan.slice(0, i)) + day;

  let title = '';
  let texts: string[];
  if (kind === 'weather') {
    texts = weatherLines(start, k, i === 0);
  } else if (kind === 'news') {
    texts = newsLines(start, news);
  } else if (kind === 'road') {
    const open = ROADS.filter((r) => !r.since || r.since <= ymd);
    // Three a slot; 14 roads are dealt in steps of three, so an hour never repeats one.
    texts = ['道のようすです。', ...[0, 1, 2].flatMap((j) => split(deal(open, 3, k * 3 + j).lines)), '以上、歩いている方からの情報でした。'];
  } else {
    const piece = deal(poolOf(kind, ymd, pieces), kind.length, k);
    title = piece.title;
    texts = split(piece.lines);
    if (kind === 'letter') texts.unshift('おたよりが、1通とどいています。');
  }

  const rng = mulberry(n * 104729);
  const pick = <T,>(list: readonly T[]) => list[Math.floor(rng() * list.length)];
  const name = `${pick(TUNE_THINGS)}の${pick(TUNE_FORMS[mood])}`;
  texts.push(pick(['では、一曲。', '曲にします。', 'ここで、一曲。', 'いま作った曲を、どうぞ。']) + `「${name}」。`);

  const lines = layLines(texts);
  const last = lines[lines.length - 1];
  const at = last.at + last.len + 0.6;
  return {
    n,
    start,
    kind,
    corner: CORNERS[kind],
    title: title || CORNERS[kind],
    lines,
    tune: { title: name, at, len: SLOT - GAP - at, mood, seed: n },
  };
}

export const slotNumber = (sec: number) => Math.floor((sec + JST) / SLOT);

/** The caption at `t` seconds into a slot, or undefined while the tune plays. */
export function lineAt(slot: Slot, t: number): Line | undefined {
  return slot.lines.findLast((l) => t >= l.at && t < l.at + l.len + 0.55);
}
