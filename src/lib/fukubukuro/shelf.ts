import { BESTS } from '../best-away';

/** One work on the shelf from which a bag is packed (/tools/fukubukuro.json). */
export interface Ware {
  r: string;
  /** Its kind, as in 「ことばでさがす」. */
  k: string;
  t: string;
  y?: string;
  p: string;
  /** What it is, in one sentence. */
  s: string;
  /** Its place in the list from which the bag of the day takes one (the ten of each entrance). */
  d?: number;
}
export const KINDS = ['ゲーム', '小説', '絵', 'ツール', 'ミステリー'] as const;

/** 「おすすめ」: what testers liked best, by address, then a few that are not games or stories. (Not the one about Christmas.) */
export const LIKED: readonly string[] = [
  ...BESTS.filter((b) => b.id !== 'g:santa-no-shitami').map((b) => `${b.id.startsWith('g:') ? 'games' : 'stories'}/${b.id.slice(2)}`),
  'gallery/mizutamari',
  'tools/yokokujou',
  'tools/tegami',
  'gallery/madogawa-no-seki',
  'mysteries/uso/jitensha',
];

const flat = (s: string) => s.normalize('NFKC').toLowerCase().replace(/[ァ-ヶ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60)).replace(/\s+/g, '');
/** The shelf for a kind, a word, or both. */
export function find(wares: readonly Ware[], kind: string, word: string): Ware[] {
  const w = flat(word);
  return wares.filter((x) => (!kind || x.k === kind) && (!w || flat(`${x.t}${x.y ?? ''}${x.s}`).includes(w)));
}
/** The works among `paths` (addresses as this site keeps them), in that order, each once. */
export function known(wares: readonly Ware[], paths: readonly string[]): Ware[] {
  const by = new Map(wares.map((w) => [w.r, w]));
  return [...new Set(paths.map((p) => p.replace(/^\/|\/$/g, '')))].flatMap((r) => by.get(r) ?? []);
}
/** Three to begin with: one to play, one to read, one of the rest, none that is in the bag already. */
export function three(wares: readonly Ware[], taken: readonly string[], random: () => number): Ware[] {
  const liked = known(wares, LIKED).filter((w) => !taken.includes(w.r));
  const pick = (list: Ware[]) => list[Math.floor(random() * list.length)];
  return [liked.filter(isGame), liked.filter(isStory), liked.filter((w) => !isGame(w) && !isStory(w))].flatMap((l) => pick(l) ?? []);
}

const isGame = (w: Ware) => w.k === 'ゲーム';
const isStory = (w: Ware) => w.k === '小説';
/** How far each of the three lists goes on in a day: no factor in common with its length, so that the same two do not meet again soon. */
const STRIDES = [1, 3, 7] as const;
/** What the shop gives on a day (YYYY-MM-DD, Japan): one to play, one to read, one of the rest; what was not opened yet comes first. */
export function ofDay(wares: readonly Ware[], ymd: string, been: readonly string[]): Ware[] {
  const day = Math.round(Date.parse(ymd) / 86_400_000);
  const pool = wares.filter((w) => w.d !== undefined).sort((a, b) => a.d! - b.d!);
  return [pool.filter(isGame), pool.filter(isStory), pool.filter((w) => !isGame(w) && !isStory(w))].flatMap((list, i) => {
    const turned = list.map((_, j) => list[(day * STRIDES[i]! + j) % list.length]!);
    return turned.find((w) => !been.includes(w.r)) ?? turned[0] ?? [];
  });
}
/** The bag of the day as the browser keeps it: what was in it must stay, also when one of them has been opened since. */
export interface DayBag {
  day: string;
  refs: string[];
  out: number;
}
export function parseDayBag(raw: string | null, today: string): DayBag | undefined {
  try {
    const d = JSON.parse(raw ?? 'null') as Partial<DayBag> | null;
    if (d?.day !== today || !Array.isArray(d.refs) || d.refs.length !== 3 || !d.refs.every((r) => typeof r === 'string')) return undefined;
    return { day: today, refs: d.refs, out: Math.min(4, Math.max(0, Math.floor(Number(d.out)) || 0)) };
  } catch {
    return undefined;
  }
}
