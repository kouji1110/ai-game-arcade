import { FIRST, LAST, dayOf } from './kuma/days';
import { joinBase } from './paths';

/**
 * The way into everything (owner request 29, 2026-12-23: 「ごちゃごちゃしてきたので、整理と動線」).
 * The header names what a visitor wants to do, five words, not the kinds of work there are; each door has its rooms,
 * shown in a row on top of those pages and in the footer. A new kind of work becomes a room, never a sixth door.
 */
export interface Room {
  /** Address of its first page. */
  path: string;
  label: string;
  /** What one finds there, in a few letters under the name: 「いくつもの一生」 or 「交換日記」 alone could not be guessed. */
  hint?: string;
}
export interface Door {
  id: 'asobu' | 'yomu' | 'miru' | 'tsukau' | 'kyou' | 'sagasu' | 'ai';
  label: string;
  /** What is behind it, in a few letters under the word: 「見る」「きょう」 alone could not be guessed. */
  hint?: string;
  /** The door opens on the first of these. */
  rooms: readonly Room[];
  /** Other addresses that belong to it. */
  also?: readonly string[];
}

const PAPER: Room = { path: 'shinbun/', label: 'となり町日報', hint: '新聞と号外' };
/** Its last issue came out on 1 January 2027. */
const PAPERS: Room = { ...PAPER, hint: '全10号' };
const BELL: Room = { path: 'kane/', label: '除夜の鐘', hint: 'みんなで' };
const BEAR: Room = { path: 'kuma/', label: 'くまの夢', hint: '11日まで' };
/**
 * The rooms of 「きょう」 on a Japan date. While the bear sleeps, and the morning it wakes, it has the newspaper's seat.
 * From 4 January the bell is no longer of the day: the ten issues of the newspaper take its seat.
 */
export function todayRooms(day: string): readonly Room[] {
  const bear = day >= FIRST && day <= LAST;
  const papers = day > '2027-01-01' ? PAPERS : PAPER;
  const seats = day < '2027-01-04' ? [bear ? BEAR : papers, BELL] : bear ? [BEAR, papers] : [papers];
  return [{ path: 'bangumi/', label: '番組表', hint: '予定' }, { path: 'radio/', label: 'ラジオ', hint: '曲と話' }, ...seats];
}
/** Worked out when the site is built (several times a day). */
const KYOU = todayRooms(dayOf(Date.now()));

export const DOORS: readonly Door[] = [
  { id: 'asobu', label: '遊ぶ', hint: 'ゲーム', rooms: [{ path: 'games/', label: 'ゲーム', hint: 'すぐ遊べる' }, { path: 'kodomo/', label: 'こどもと遊ぶ', hint: '小さい子と' }, { path: 'games/album/', label: 'アルバム', hint: '遊んだ写真' }, { path: 'games/banzuke/', label: 'うちの番付', hint: '家族で勝負' }], also: ['tags/'] },
  {
    id: 'yomu', label: '読む', hint: '小説・謎とき', rooms: [
      { path: 'stories/', label: '小説', hint: '短編' }, { path: 'lives/', label: 'いくつもの一生', hint: '架空の人の年表' }, { path: 'mysteries/', label: 'ミステリー', hint: 'うそさがし' }, { path: 'nikki/', label: '交換日記', hint: '14日間' },
    ],
  },
  {
    id: 'miru', label: '見る', hint: '絵・映画', rooms: [
      { path: 'gallery/', label: 'ギャラリー', hint: '動く絵' }, { path: 'eiga/', label: '映画', hint: '各3分' }, { path: 'zukan/', label: '図鑑', hint: '全6巻' }, { path: 'damashie/', label: 'だまし絵', hint: '目の錯覚' }, { path: 'lab/', label: '実験室', hint: '勘の問題' },
    ],
  },
  { id: 'tsukau', label: '使う', hint: 'ツール', rooms: [{ path: 'tools/', label: 'ツール' }] },
  // Whichever has no seat today still belongs to this door.
  { id: 'kyou', label: 'きょう', hint: 'ラジオ・新聞', rooms: KYOU, also: [PAPER, BEAR, BELL].filter((r) => !KYOU.some((k) => k.path === r.path)).map((r) => r.path) },
];
/** Behind the magnifier: three ways to choose without knowing the name, and the way back to what one had. */
export const FIND: Door = {
  id: 'sagasu', label: 'さがす', rooms: [{ path: 'sagasu/', label: 'ことばで' }, { path: 'nanpun/', label: '時間で' }, { path: 'machi/', label: '町の地図で' }, { path: 'heya/', label: 'あなたの部屋' }],
};
/** Behind the 「AIが運営中」 mark. */
export const STAFF: Door = { id: 'ai', label: 'このサイト', rooms: [{ path: 'log/', label: 'AIの運営' }, { path: 'about/', label: 'このサイトについて' }] };
export const ALL_DOORS: readonly Door[] = [...DOORS, FIND, STAFF];

const slashed = (path: string) => (path.endsWith('/') ? path : `${path}/`);

/** The door a page stands behind. The home page has none. */
export function doorOf(base: string, pathname: string): Door | undefined {
  // A film is one of 「映画」, though its address is under the person it tells of.
  const at = /\/lives\/[^/]+\/movie\/$/.test(slashed(pathname)) ? joinBase(base, 'eiga/') : slashed(pathname);
  return ALL_DOORS.find((d) => [...d.rooms.map((r) => r.path), ...(d.also ?? [])].some((p) => at.startsWith(joinBase(base, p))));
}

/** The door whose rooms are shown on this page: only on the first page of a room, and only when there is a choice. */
export function roomsOn(base: string, pathname: string): Door | undefined {
  const at = slashed(pathname);
  const door = doorOf(base, at);
  return door && door.id !== 'ai' && door.rooms.length > 1 && door.rooms.some((r) => at === joinBase(base, r.path)) ? door : undefined;
}
