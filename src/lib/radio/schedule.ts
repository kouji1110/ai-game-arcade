/**
 * The programme of となり町ラジオ, worked out from the clock alone: whoever opens the page at the
 * same moment hears the same words and the same tune. An hour is 30 slots of 2 minutes; each slot
 * is a corner that talks first and then plays a tune until the next slot begins.
 */
import { BOX_TITLE, PARTS, boxPartAt, boxScript } from './box';
import { CALL_AT, REST_CALLS, SEAT_CALLS, cafeAt, cafeCall, cafeWords, sideAt, sideTitle, type Cafe } from './cafe';
import { CAST, recordedLength, type Actors, type Voice } from './cast';
import { EYES_SHUT, LIVE_FROM, LIVE_SLOT, liveAt, liveLines, type Live } from './live';
import { JST, jst, type Sky } from './clock';
import { everyHallLine } from './hall/words';
import { everyKadenLine, kadenAt, type Kaden } from './kaden/plan';
import { soundLength } from './kaden/sound';
import { SHOWS } from './kaden/words';
import { everyHalfLine } from './hanbun/plan';
import { mulberry } from './rng';
import { KASA, herScript, type KasaSky } from './kasa/script';
import { KNOCK_EVERY, SERIAL_SLOT, isKnock, knocksIn, type SerialId } from './serial';
import { SERIALS, airing } from './serials';
import { SONG_TITLE, isSongSlot, songLines } from './song';
import { spotAt, wordsAt, type Spot } from './sounds';
import { PIECES, ROADS, TUNE_FORMS, TUNE_THINGS, WEATHER_NOTES, type Corner, type Mood, type Piece } from './town';

export const SLOT = 120;
export const SLOTS_PER_HOUR = 30;
const HOUR = 3600;
/** The tune stops this long before the next corner. */
const GAP = 1.6;

export interface Line {
  /** Seconds from the start of the slot. */
  at: number;
  len: number;
  text: string;
  voice: Voice;
  /** A line of 「町の歌」: on the screen while the band plays, and said by nobody. */
  sung?: true;
}
export interface Tune {
  title: string;
  at: number;
  len: number;
  mood: Mood;
  seed: number;
}
export type SlotKind = Corner | 'weather' | 'road' | 'news' | 'live' | 'serial' | 'box' | 'music' | 'sound' | 'cafe' | 'kaden';
export interface Slot {
  /** Slots since 1970 in Japan time; also the seed of its tune. */
  n: number;
  /** Unix seconds. */
  start: number;
  kind: SlotKind;
  corner: string;
  title: string;
  /** The town's weather; it never changes within a slot. */
  sky: Sky;
  lines: Line[];
  tune: Tune;
  /** The tortoise's broadcast, when this slot is one. */
  live?: Live;
  /** The episode of つづきの電話, when this slot is one, and of which story. */
  episode?: number;
  serial?: SerialId;
  /** The part of the long programme, when this slot is one. */
  part?: number;
  /** Where the microphone of 「町の音」 stands, and what is written there. */
  spot?: Spot;
  note?: string;
  /** The seat belt sign of 「喫茶」. */
  cafe?: Cafe;
  /** What the things of the house broadcast to each other. */
  kaden?: Kaden;
}

export { jst, type Sky } from './clock';

export const CORNERS: Record<SlotKind, string> = {
  letter: 'おたより',
  notice: 'お知らせ',
  talk: '当直のひとりごと',
  night: '起きている人へ',
  call: '電話がつながっています',
  weather: '観測小屋の天気',
  road: '道のようす',
  news: 'この放送を作っているAIから',
  live: '部長の実況中継',
  serial: 'つづきの電話',
  box: '長い番組',
  music: '曲だけの放送',
  sound: '町の音',
  cafe: '喫茶「飛ばない飛行機」',
  kaden: '家電の局',
};

/** What each of the hour's 30 slots holds. */
const HOUR_PLAN: readonly SlotKind[] = [
  'weather', 'letter', 'road', 'notice', 'talk', 'call', 'notice', 'talk', 'letter', 'notice',
  'news', 'letter', 'talk', 'road', 'call', 'weather', 'letter', 'talk', 'notice', 'letter',
  'road', 'call', 'notice', 'letter', 'talk', 'notice', 'call', 'road', 'talk', 'letter',
];
const planOf = (ymd: string) =>
  HOUR_PLAN.map((k, i): SlotKind => (i === LIVE_SLOT && ymd >= LIVE_FROM ? 'live' : i === SERIAL_SLOT && airing(ymd) ? 'serial' : k));
/** At night the 当直 talks to whoever is awake, except in this slot. */
const TALK_AT_NIGHT = 12;

const SKY_WORDS: Record<Sky, string> = {
  clear: '晴れ', cloud: 'くもり', rain: '雨', snow: '雪', fog: '霧', wind: '晴れ、風が強い',
};

/** While 「傘を、お返しします」 is told, the town has the weather of its story. */
const STORY_SKY: Record<KasaSky, Sky> = { clear: 'clear', cloud: 'cloud', snow: 'snow', wind: 'wind', sleet: 'snow' };
/** The town's sky, one for every three hours. */
export function skyAt(sec: number): Sky {
  const block = Math.floor((sec + JST) / (3 * HOUR));
  const { month, ymd } = jst(sec);
  const told = KASA.on(ymd);
  if (told) return STORY_SKY[KASA.episodes[told - 1].sky];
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
/** How long everybody's eyes stay shut in the tortoise's broadcast. */
const SHUT_FOR = 2.8;
const NAMED = new RegExp(`^(${Object.keys(CAST).join('|')}|ai):\\s*`);
/** Who says a line of the script, and the words themselves. */
export function whoSays(raw: string, usual: Actors = 'desk'): Pick<Line, 'voice' | 'text'> {
  const name = NAMED.exec(raw);
  return name ? { voice: name[1] as Voice, text: raw.slice(name[0].length) } : { voice: usual, text: raw };
}
const TUNE_CALLS = ['では、一曲。', '曲にします。', 'ここで一曲。', 'いま作った曲をどうぞ。'] as const;
/** A breath before somebody lost for words answers, and time to laugh before the tune. */
function breathBefore(next: string | undefined): number {
  if (!next) return 0;
  if ((TUNE_CALLS as readonly string[]).includes(next)) return 1.3;
  return whoSays(next).text.startsWith('……') ? 0.5 : 0;
}
/** Lays lines one after another; each stays on the screen as long as it takes to say it. */
export function layLines(texts: readonly string[], from = 1.2): Line[] {
  let at = from;
  return texts.map((raw, i) => {
    const { voice, text } = whoSays(raw);
    const len = soundLength(text) ?? (text === EYES_SHUT ? SHUT_FOR : isKnock(text) ? knocksIn(text) * KNOCK_EVERY + 0.3 : recordedLength(voice, text) ?? Math.max(1.9, 0.7 + [...text].length * SECONDS_PER_LETTER));
    const line: Line = { at, len, text, voice };
    at += len + (/[。？」]$/.test(text) ? 0.55 : 0.25) + breathBefore(texts[i + 1]);
    return line;
  });
}

const sungLines = (at: number, len: number): Line[] => songLines(at, len).map((l) => ({ ...l, voice: 'desk', sung: true }));

const split = (text: string) => text.trim().split('\n').map((l) => l.trim()).filter(Boolean);
const two = (n: number) => String(n).padStart(2, '0');
const clockWords = (hour: number) => (hour === 0 ? '午前0時' : hour < 12 ? `午前${hour}時` : hour === 12 ? '正午' : `午後${hour - 12}時`);

const WEATHER_AGAIN = 'ここでもう一度、空のようすです。';
const WEATHER_IN = '橋のたもとの観測小屋さん、お願いします。';
const WEATHER_OUT = 'もう少し話してくださっても、いいんですよ。';
const NEWS_IN = ['ここだけは本当の話です。', 'この放送とサイトを作っているAIが、いちばん新しい回にしたことです。'] as const;
const NO_NEWS = 'まだお知らせが届いていません。';
const LETTER_IN = 'おたよりが、1通とどいています。';
const ROAD_IN = '道のようすです。';
const ROAD_OUT = '以上、歩いている方からの情報でした。';
const skyWords = (sky: Sky) => `現在の空、${SKY_WORDS[sky]}。`;
const degreeWords = (d: number) => `気温、${d < 0 ? `れい下${-d}` : d}度。`;
const openingWords = (hour: number) => `${clockWords(hour)}になりました。となり町ラジオです。`;
function weatherLines(start: number, k: number, top: boolean): string[] {
  const { hour } = jst(start);
  const now = skyAt(start);
  const nextAt = (Math.floor((start + JST) / (3 * HOUR)) + 1) * 3 * HOUR - JST;
  const next = skyAt(nextAt);
  const nextHour = clockWords(jst(nextAt).hour);
  const degrees = degreesAt(start);
  return [
    top ? openingWords(hour) : WEATHER_AGAIN,
    WEATHER_IN,
    `hut: ${skyWords(now)}`,
    `hut: ${degreeWords(degrees)}`,
    now === next ? `hut: ${nextHour}からも同じです。` : `hut: ${nextHour}からは${SKY_WORDS[next]}。`,
    `hut: ${deal(WEATHER_NOTES, 5, k)}`,
    'hut: 以上です。',
    WEATHER_OUT,
    `hut: ${k % 3 === 0 ? '以上です。' : k % 3 === 1 ? '……。' : 'では、おまけに。以上です。'}`,
  ];
}

/** The runs of this site start at 0:23, 3:23, 6:23 … in Japan time. */
export function nextRun(sec: number): string {
  const t = Math.floor((sec + JST) / 60) % 1440;
  const next = (Math.floor((t - 23) / 180) + 1) * 180 + 23;
  return `${Math.floor(next / 60) % 24}時${two(next % 60)}分`;
}

const runWords = (time: string) => `次に手を入れにくるのは、${time}ごろの予定です。`;
function newsLines(start: number, news: readonly string[]): string[] {
  const told = news.flatMap((n) => n.split(/(?<=。)/)).map((n) => n.trim()).filter(Boolean);
  const out: string[] = [];
  let letters = 0;
  for (const line of told) {
    letters += line.length;
    if (letters > 190) break;
    out.push(`ai: ${line}`);
  }
  return [
    NEWS_IN[0],
    NEWS_IN[1],
    ...(out.length ? out : [NO_NEWS]),
    runWords(nextRun(start)),
  ];
}

/** The lines of a piece with their speakers: the sender reads the letter, the town hall its notices. */
export const scriptOf = (piece: Piece): string[] =>
  split(piece.lines).map((l) => {
    const usual = piece.corner === 'notice' ? 'hall' : piece.by && l.startsWith('「') ? piece.by : undefined;
    return usual && !NAMED.test(l) ? `${usual}: ${l}` : l;
  });

const poolOf = (corner: Corner, ymd: string, pieces: readonly Piece[]) =>
  pieces.filter((p) => p.corner === corner && (!p.since || p.since <= ymd) && (!p.until || ymd <= p.until));

const tuneWords = (name: string) => `「${name}」。`;

/** Slot number `n`. `news` is what the site's newest run did, in plain lines. */
export function slotOf(n: number, news: readonly string[] = [], pieces: readonly Piece[] = PIECES): Slot {
  const start = n * SLOT - JST;
  const { hour, day, ymd } = jst(start);
  const i = ((n % SLOTS_PER_HOUR) + SLOTS_PER_HOUR) % SLOTS_PER_HOUR;
  const mood = moodAt(hour);
  const plan = planOf(ymd).map((k, at): SlotKind => (k === 'talk' && mood === 'night' && at !== TALK_AT_NIGHT ? 'night' : k));
  const part = boxPartAt(ymd, hour, i);
  const kind = (part ? 'box' : plan[i]) as Exclude<SlotKind, 'music' | 'sound' | 'cafe' | 'kaden'>;
  // How many slots of this kind have gone by, so that a pool is dealt right through.
  const before = (list: readonly SlotKind[]) => list.filter((x) => x === kind).length;
  const k = (day * 24 + hour) * before(plan) + before(plan.slice(0, i)) + day;

  let title = '';
  let texts: string[];
  let live: Live | undefined;
  let today: ReturnType<typeof airing>;
  if (kind === 'weather') {
    texts = weatherLines(start, k, i === 0);
  } else if (kind === 'live') {
    live = liveAt(start - i * SLOT, skyAt(start));
    texts = [...live.script];
  } else if (kind === 'serial') {
    today = airing(ymd)!;
    title = `${today.serial.title}（${today.n}）`;
    texts = today.serial.script(today.n);
  } else if (kind === 'box') {
    title = `${BOX_TITLE}（${part}）`;
    texts = boxScript(part);
  } else if (kind === 'news') {
    texts = newsLines(start, news);
  } else if (kind === 'road') {
    const open = ROADS.filter((r) => !r.since || r.since <= ymd);
    // Three a slot; 14 roads are dealt in steps of three, so an hour never repeats one.
    texts = [ROAD_IN, ...[0, 1, 2].flatMap((j) => split(deal(open, 3, k * 3 + j).lines).map((l) => `road: ${l}`)), ROAD_OUT];
  } else {
    const piece = deal(poolOf(kind, ymd, pieces), kind.length, k);
    title = piece.title;
    texts = scriptOf(piece);
    if (kind === 'letter') texts.unshift(LETTER_IN);
  }

  const rng = mulberry(n * 104729);
  const pick = <T,>(list: readonly T[]) => list[Math.floor(rng() * list.length)];
  // 「町の歌」 takes the place of the tune; 「いま作った曲」 would not be true of it.
  const song = !part && isSongSlot(start);
  const name = song ? SONG_TITLE : `${pick(TUNE_THINGS)}の${pick(TUNE_FORMS[mood])}`;
  const call = song ? TUNE_CALLS[0] : pick(TUNE_CALLS);
  // The long programme only breathes between its parts.
  if (!part) texts.push(call, tuneWords(name));

  const lines = layLines(texts);
  const last = lines[lines.length - 1];
  const at = last.at + last.len + 0.6;
  if (song) lines.push(...sungLines(at, SLOT - GAP - at));
  return {
    n,
    start,
    kind,
    corner: CORNERS[kind],
    title: title || CORNERS[kind],
    sky: skyAt(start),
    lines,
    tune: { title: name, at, len: SLOT - GAP - at, mood, seed: n },
    ...(live && { live }),
    ...(today && { episode: today.n, serial: today.serial.id }),
    ...(part && { part }),
  };
}

/** The second channel: the same clock, and nothing but tunes, one every two minutes. */
export function musicSlotOf(n: number): Slot {
  const start = n * SLOT - JST;
  const mood = moodAt(jst(start).hour);
  // Its own numbers, so that the two channels never play the same tune.
  const seed = n + 500_000_000;
  const rng = mulberry(seed * 7);
  const pick = <T,>(list: readonly T[]) => list[Math.floor(rng() * list.length)];
  // The four bands of the hour take turns.
  const forms = TUNE_FORMS[mood];
  const title = isSongSlot(start) ? SONG_TITLE : `${pick(TUNE_THINGS)}の${forms[((n % forms.length) + forms.length) % forms.length]}`;
  const len = SLOT - GAP - 0.8;
  const lines = title === SONG_TITLE ? sungLines(0.8, len) : [];
  return { n, start, kind: 'music', corner: CORNERS.music, title, sky: skyAt(start), lines, tune: { title, at: 0.8, len, mood, seed } };
}
/** The third channel: the same clock, and what is to be heard in the town just there. */
export function soundSlotOf(n: number): Slot {
  const start = n * SLOT - JST;
  const spot = spotAt(n);
  return { n, start, kind: 'sound', corner: CORNERS.sound, title: spot.name, sky: skyAt(start), lines: [], tune: { title: spot.name, at: SLOT, len: 0, mood: moodAt(jst(start).hour), seed: n }, spot, note: wordsAt(n) };
}
/** The fourth channel: records that run on without a gap, and a rest of six minutes in every half hour (cafe.ts). */
export function cafeSlotOf(n: number): Slot {
  const start = n * SLOT - JST;
  const sky = skyAt(start);
  const call = cafeCall(n);
  const title = sideTitle(sideAt(n), TUNE_THINGS);
  return {
    n, start, kind: 'cafe', corner: CORNERS.cafe, title, sky, lines: call ? layLines([`${CAFE_OWNER}: ${call}`], CALL_AT) : [],
    tune: { title, at: 0, len: SLOT, mood: moodAt(jst(start).hour), seed: n }, note: cafeWords(n, sky), cafe: cafeAt(n),
  };
}
/** The fifth channel: the things of one house, in every form a programme can have (kaden/). */
export function kadenSlotOf(n: number): Slot {
  const start = n * SLOT - JST;
  const kaden = kadenAt(n);
  const lines = layLines(kaden.script);
  const last = lines.at(-1);
  const at = last ? last.at + last.len + 1 : 0.8;
  return {
    n, start, kind: 'kaden', corner: kaden.show === 'right' ? '時報' : SHOWS[kaden.show], title: kaden.title, sky: skyAt(start), lines,
    tune: { title: kaden.tune, at, len: SLOT - GAP - at, mood: moodAt(jst(start).hour), seed: n }, kaden,
  };
}
const CAFE_OWNER: Actors = 'cul';
/** Slots until the sign of the café changes, in minutes from `sec`. */
export const cafeLeft = (slot: Slot, sec: number): number => Math.max(1, Math.ceil(((slot.cafe?.left ?? 0) * SLOT - (sec - slot.start)) / 60));
/** 1: talk and tunes, 2: tunes only, 3: the sounds of the town, 4: the café, 5: the things of the house. */
export type Channel = 1 | 2 | 3 | 4 | 5;
export const onChannel = (channel: Channel, n: number, news: readonly string[] = []): Slot => (channel === 5 ? kadenSlotOf(n) : channel === 4 ? cafeSlotOf(n) : channel === 3 ? soundSlotOf(n) : channel === 2 ? musicSlotOf(n) : slotOf(n, news));

export const slotNumber = (sec: number) => Math.floor((sec + JST) / SLOT);

/**
 * When each letter, notice and talk is heard next, by title: Unix seconds of the start of its
 * slot. One that is on the air at `sec` counts as next. Titles not heard in time are left out.
 */
export function nextAirings(sec: number, hours = 48, pieces: readonly Piece[] = PIECES): Map<string, number> {
  const titles = new Set(pieces.map((p) => p.title));
  const next = new Map<string, number>();
  const first = slotNumber(sec);
  for (let n = first; n < first + hours * SLOTS_PER_HOUR && next.size < titles.size; n++) {
    const { title, start } = slotOf(n, [], pieces);
    if (titles.has(title) && !next.has(title)) next.set(title, start);
  }
  return next;
}
/** 「いま流れています」「5時34分に流れます」「あすの5時34分に流れます」 */
export function airingWords(start: number, sec: number): string {
  if (start <= sec) return 'いま、ラジオで流れています';
  const at = jst(start);
  const days = at.day - jst(sec).day;
  return `${days === 0 ? 'きょうの' : days === 1 ? 'あすの' : 'あさっての'}${at.hour}時${two(at.minute)}分にラジオで流れます`;
}

/** The caption at `t` seconds into a slot, or undefined while the tune plays. */
export function lineAt(slot: Slot, t: number): Line | undefined {
  return slot.lines.findLast((l) => t >= l.at && t < l.at + l.len + 0.55);
}

/** Every line the programme can say, so that all of them can be recorded. The AI's own news is not here. */
export function everyLine(): Pick<Line, 'voice' | 'text'>[] {
  const hours = Array.from({ length: 24 }, (_, h) => h);
  const skies = Object.keys(SKY_WORDS) as Sky[];
  const raw = [
    ...PIECES.flatMap(scriptOf),
    ...liveLines(),
    ...SERIALS.flatMap((s) => s.episodes.flatMap((_, i) => s.script(i + 1))),
    ...KASA.episodes.flatMap((_, i) => herScript(i + 1)),
    ...PARTS.flatMap((_, i) => boxScript(i + 1)),
    ...ROADS.flatMap((r) => split(r.lines).map((l) => `road: ${l}`)),
    ...everyHallLine(),
    ...everyKadenLine(),
    ...everyHalfLine(),
    LETTER_IN, ROAD_IN, ROAD_OUT, WEATHER_AGAIN, WEATHER_IN, WEATHER_OUT, ...NEWS_IN, NO_NEWS,
    ...hours.map(openingWords),
    ...skies.map((s) => `hut: ${skyWords(s)}`),
    ...Array.from({ length: 46 }, (_, i) => `hut: ${degreeWords(i - 8)}`),
    ...hours.filter((h) => h % 3 === 0).flatMap((h) => [`${clockWords(h)}からも同じです。`, ...skies.map((s) => `${clockWords(h)}からは${SKY_WORDS[s]}。`)]).map((l) => `hut: ${l}`),
    ...[...WEATHER_NOTES, '以上です。', '……。', 'では、おまけに。以上です。'].map((l) => `hut: ${l}`),
    ...hours.filter((h) => h % 3 === 0).map((h) => runWords(`${h}時23分`)),
    ...TUNE_CALLS,
    ...[...REST_CALLS, ...SEAT_CALLS].map((l) => `${CAFE_OWNER}: ${l}`),
    tuneWords(SONG_TITLE),
    ...TUNE_THINGS.flatMap((t) => Object.values(TUNE_FORMS).flatMap((forms) => forms.map((f) => tuneWords(`${t}の${f}`)))),
  ];
  const seen = new Map(raw.map((l) => whoSays(l)).map((l) => [`${l.voice}|${l.text}`, l]));
  return [...seen.values()];
}
