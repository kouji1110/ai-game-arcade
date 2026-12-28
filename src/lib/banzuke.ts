/**
 * うちの番付 (/games/banzuke/): two to eight people and one phone. Three games of the site, chosen by whoever is last; everybody
 * plays each once, from an empty save (src/pages/games/banzuke/[game].html.ts). A round counts as in sumo: one white star for
 * every other person one has beaten. At the end stands a ranking sheet, with a ring name for each from what they did best.
 * Nothing here touches the page or the network: the names stay in this browser.
 */
import { RESULT_MESSAGE } from './share';

export interface Event {
  slug: string;
  /** What one does, for whoever has never seen it. At most 24 letters. */
  how: string;
  unit: string;
  /** The number in the text the game sends when a round ends. */
  of: RegExp;
  /** Fewer is better. */
  low?: true;
  /** The button of its poster that begins this event. */
  start: string;
  /** What its address says besides, where a shorter round than the game's first one is wanted. */
  ask?: string;
  /** Not for the first bout: people who are not quick may all come away with nothing. */
  later?: true;
  /** The winning move, all but two of them real ones of sumo. */
  move: string;
  /** The beginning of a ring name. */
  ring: string;
}

export const EVENTS: readonly Event[] = [
  { slug: 'poi-ichimai', how: '紙1枚で金魚を何匹？ もう無理なら「ここまでにする」。', unit: '匹', of: /1枚で、(\d+)匹/, start: 'go', move: 'すくい投げ', ring: '金魚' },
  { slug: 'juubyou-damatte', how: '頭の中で10秒。まわりの人も話しかけてよし。', unit: '秒', low: true, of: /ずれは合わせて([\d.]+)秒/, start: 'go', move: '待ったなし', ring: '腹時計' },
  { slug: 'mochi-wo-kaesu', how: 'きねをよけて、もちをのばす。', unit: 'cm', of: /もちが (-?\d+)cm/, start: 'go', move: '突き出し', ring: 'のし餅' },
  { slug: 'takoage', how: '凧で、空に「ひつじ」と書く。', unit: '点', of: /」 (\d+)点/, start: 'go', ask: '?hi=1', move: 'つり出し', ring: '大凧' },
  { slug: 'shikisha-kame', how: '指を振って、カメの合唱団をまとめる。', unit: '点', of: /歌声(\d+)点/, start: 'go', move: '上手投げ', ring: '亀' },
  { slug: 'atodashi', how: 'じゃんけん。すこしおくれて出せば勝てる。', unit: '人', of: /かちぬきで (\d+)人/, start: 'goRush', later: true, move: '出し投げ', ring: '後出' },
  { slug: 'fukuwarai', how: '目かくしした人に、右！左！と教える。', unit: '点', of: /そっくり (\d+)点/, start: 'go', move: 'はたき込み', ring: '福顔' },
  { slug: 'cake-wa-buji', how: 'ケーキの箱を、ゆらさず持って帰る。', unit: '%', of: /無事の度合い (\d+)%/, start: 'go', move: '寄り倒し', ring: '苺' },
  { slug: 'ugoitenaimon', how: '鬼になって数え、ふり向いて、うごいた子を押す。', unit: '人', of: /(?:うち |つかまえたのは )(\d+)人/, start: 'go', later: true, move: '押し出し', ring: '達磨' },
  { slug: 'kagefumi', how: 'まわりの影をふんで、鬼でいる時間を短く。', unit: '秒', low: true, of: /鬼だったのは ([\d.]+)秒/, start: 'go', move: 'けたぐり', ring: '夕影' },
  { slug: 'yomawari', how: '拍子木で町を起こす。だまるほど遠くまで響く。', unit: '点', of: /の夜 (\d+)点/, start: 'go', move: 'ねこだまし', ring: '夜回' },
];
export const eventOf = (slug: string): Event | undefined => EVENTS.find((e) => e.slug === slug);

export const FEWEST = 2;
export const MOST = 8;
export const BOUTS = 3;
/** How many games this contest has. */
export const boutsOf = (c: Pick<Contest, 'one'>): number => (c.one ? 1 : BOUTS);
export const NAME_MAX = 6;
/** Names to press, as a family calls one another. */
export const CALLED = ['お父さん', 'お母さん', 'おじいちゃん', 'おばあちゃん', 'お兄ちゃん', 'お姉ちゃん', '弟', '妹', '息子', '娘', '姪', '甥', 'いとこ', 'おじさん', 'おばさん', '友だち'] as const;
export const ME = 'わたし';

export interface Player {
  name: string;
  /** A small child: the number counts half as much again. */
  small?: boolean;
}
export interface Bout {
  slug: string;
  /** One for each player; null for whoever sat it out. Missing while somebody still has to play. */
  got: (number | null)[];
}
export interface Contest {
  /** The Japan day it began on. */
  day: string;
  players: Player[];
  bouts: Bout[];
  seed: number;
  /** 「1番だけ」 was chosen at the start: the sheet comes after the first bout. Missing means three. */
  one?: true;
  /** They stopped before the third bout and hung the sheet: with eight people one bout is long enough. */
  ended?: true;
}

/** The name without what is no name; numbered when somebody is already called so. */
export function calledAs(name: string, taken: readonly string[]): string {
  const said = [...name.replace(/[\s\u0000-\u001f\u200b-\u200f\u2028-\u202e]+/g, '')].slice(0, NAME_MAX).join('');
  if (!said || !taken.includes(said)) return said;
  const short = [...said].slice(0, NAME_MAX - 1).join('');
  for (let n = 2; ; n++) if (!taken.includes(short + n)) return short + n;
}

/** The number of a finished round, from the message of the game; null when it is another message. */
export function gotOf(data: unknown, slug: string): number | null {
  const { type, slug: from, text } = (data ?? {}) as Record<string, unknown>;
  if (type !== RESULT_MESSAGE || from !== slug || typeof text !== 'string') return null;
  const m = eventOf(slug)?.of.exec(text);
  const n = m ? Number(m[1]) : NaN;
  return Number.isFinite(n) ? n : null;
}
export const sayGot = (n: number | null | undefined, e: Event): string => (n === null || n === undefined ? '休み' : `${e.low ? n.toFixed(2) : n}${e.unit}`);

/** What the number is worth: larger is better in every event, and half as much again for a small child. */
function worth(n: number | null | undefined, e: Event, small?: boolean): number {
  if (n === null || n === undefined) return -Infinity;
  if (e.low) return -(small ? n / 1.5 : n);
  return small && n > 0 ? n * 1.5 : n;
}
export type Star = 'win' | 'lose' | 'even';
/** `stars[i][j]`: how i did against j in this bout; undefined against oneself. Two who both sat out both lose. */
export function starsOf(bout: Bout, players: readonly Player[]): (Star | undefined)[][] {
  const e = eventOf(bout.slug)!;
  const w = players.map((p, i) => worth(bout.got[i], e, p.small));
  return w.map((a, i) => w.map((b, j) => (i === j ? undefined : a === b ? (a === -Infinity ? 'lose' : 'even') : a > b ? 'win' : 'lose')));
}
export interface Standing {
  /** Index in `players`. */
  i: number;
  win: number;
  lose: number;
  even: number;
  /** 0 is the first; the same for those who cannot be told apart. */
  place: number;
}
const done = (b: Bout, n: number) => b.got.length === n && b.got.every((g) => g !== undefined);
/** Everybody, the best first. An even bout counts a little: it parts two with the same number of wins. */
export function standings(bouts: readonly Bout[], players: readonly Player[]): Standing[] {
  const rows = players.map((_, i) => ({ i, win: 0, lose: 0, even: 0, place: 0 }));
  for (const b of bouts) if (done(b, players.length)) for (const [i, row] of starsOf(b, players).entries()) for (const s of row) if (s) rows[i]![s]++;
  const stars = (r: Standing) => r.win * 1e4 + r.even * 100;
  const all = rows.map(stars);
  // The same number of stars: who beat the others in question; then who came out on top of a bout more often. (A bout to part them, without one.)
  const more = rows.map((r) => {
    let n = 0;
    for (const b of bouts) {
      if (!done(b, players.length)) continue;
      const row = starsOf(b, players)[r.i]!;
      n += 10 * row.filter((s, j) => s === 'win' && all[j] === all[r.i]).length;
      if (row.every((s) => s !== 'lose')) n++;
    }
    return n;
  });
  const by = (r: Standing) => stars(r) + Math.min(99, more[r.i]!);
  rows.sort((a, b) => by(b) - by(a) || a.i - b.i);
  for (const [k, r] of rows.entries()) r.place = k && by(rows[k - 1]!) === by(r) ? rows[k - 1]!.place : k;
  return rows;
}

/** A shuffle that stays the same for one contest: a page loaded again offers the same three. */
function shuffled<T>(list: readonly T[], seed: number): T[] {
  const out = [...list];
  let s = (seed >>> 0) || 1;
  for (let i = out.length - 1; i > 0; i--) {
    s = (Math.imul(s, 1103515245) + 12345) >>> 0;
    const j = Math.floor((s / 2 ** 32) * (i + 1));
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
}
/** Three to choose from, none of them played already. */
export function offers(c: Contest): Event[] {
  const played = new Set(c.bouts.map((b) => b.slug));
  return shuffled(EVENTS.filter((e) => !played.has(e.slug) && !(e.later && !c.bouts.length)), c.seed + c.bouts.length * 7919).slice(0, 3);
}
/** Who chooses the next game: the last one; null before the first bout (the youngest, whom only the family knows) and when nobody is alone at the bottom. */
export function chooser(c: Contest): number | null {
  const table = standings(c.bouts, c.players);
  const last = table.at(-1)!;
  return c.bouts.length && table.filter((r) => r.place === last.place).length === 1 ? last.i : null;
}
/** In what order a bout is played: the leader first, because the others learn by looking on. */
export const turnOrder = (c: Contest): number[] => {
  const before = c.bouts.filter((b) => done(b, c.players.length));
  return before.length ? standings(before, c.players).map((r) => r.i) : c.players.map((_, i) => i);
};
/** Whose turn it is in the open bout, or null when all have played. */
export function next(c: Contest): number | null {
  const bout = c.bouts.at(-1);
  if (!bout) return null;
  return turnOrder({ ...c, bouts: c.bouts.slice(0, -1) }).find((i) => bout.got[i] === undefined) ?? null;
}
export const isOver = (c: Contest): boolean => (c.bouts.length >= boutsOf(c) || !!c.ended) && c.bouts.length > 0 && next(c) === null;

const RANKS = ['横綱', '大関', '関脇', '小結', '前頭', '前頭', '前頭', '前頭'] as const;
/** One ending for each, so that no two people get the same name. */
const ENDS = ['富士', '乃海', '錦', '乃山', '乃里', '乃花', '乃月', '乃星'] as const;
export interface Ringed extends Standing {
  name: string;
  rank: string;
  /** The name in the ring: 金魚富士. */
  ring: string;
  /** What it comes from. */
  best: Event;
  got: number | null;
}
/** The ranking sheet. The name comes from the bout in which one beat the most others; among equals, from the one nobody else has yet. */
export function banzuke(c: Contest): Ringed[] {
  const used = new Set<string>();
  return standings(c.bouts, c.players).map((r, k) => {
    const wins = c.bouts.map((b) => ({ b, n: starsOf(b, c.players)[r.i]!.filter((s) => s === 'win').length }));
    wins.sort((x, y) => y.n - x.n || Number(used.has(x.b.slug)) - Number(used.has(y.b.slug)));
    const { slug, got } = wins[0]!.b;
    used.add(slug);
    const best = eventOf(slug)!;
    return { ...r, name: c.players[r.i]!.name, rank: RANKS[r.place]!, ring: best.ring + ENDS[k]!, best, got: got[r.i] ?? null };
  });
}
/** Every letter the sheet may need besides people's own names, for the font (scripts/banzuke-font.mjs). */
export const SHEET_LETTERS = [...new Set([...RANKS, ...ENDS, ...EVENTS.map((e) => e.ring + e.move + e.unit), ...CALLED, ME, '「」一二四五六七八九十引回星取表さいこうめうちの番付行司カメの部長年月日三番勝負勝敗分休全番東西同じく―・。、％0123456789.-ー%cm'].join(''))].join('');

/** From storage: anything that does not fit is no contest. */
export function parseContest(raw: string | null): Contest | null {
  try {
    const c = JSON.parse(raw ?? 'null') as Contest | null;
    if (!c || !/^\d{4}-\d\d-\d\d$/.test(c.day) || !Number.isFinite(c.seed) || !Array.isArray(c.players) || !Array.isArray(c.bouts)) return null;
    if (c.players.length < FEWEST || c.players.length > MOST || c.bouts.length > boutsOf(c)) return null;
    const players = c.players.map((p) => ({ name: String(p.name).slice(0, NAME_MAX * 2), ...(p.small === true && { small: true }) }));
    const bouts = c.bouts.map((b) => {
      if (!eventOf(b.slug) || !Array.isArray(b.got)) throw new Error('no such game');
      // JSON has no holes: `false` stands for somebody who has not played yet.
      return { slug: b.slug, got: players.map((_, i) => { const g: unknown = b.got[i]; return g === null || typeof g === 'number' ? g : undefined; }) as (number | null)[] };
    });
    return { day: c.day, seed: c.seed, players, bouts, ...(c.one === true && { one: true }), ...(c.ended === true && { ended: true }) };
  } catch {
    return null;
  }
}
export const keepContest = (c: Contest): string => JSON.stringify({ ...c, bouts: c.bouts.map((b) => ({ ...b, got: c.players.map((_, i) => (b.got[i] === undefined ? false : b.got[i])) })) });
