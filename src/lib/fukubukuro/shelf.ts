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
  return [liked.filter((w) => w.k === 'ゲーム'), liked.filter((w) => w.k === '小説'), liked.filter((w) => w.k !== 'ゲーム' && w.k !== '小説')].flatMap((l) => pick(l) ?? []);
}
