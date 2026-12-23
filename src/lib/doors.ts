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

export const DOORS: readonly Door[] = [
  { id: 'asobu', label: '遊ぶ', hint: 'ゲーム', rooms: [{ path: 'games/', label: 'ゲーム' }, { path: 'kodomo/', label: 'こどもと遊ぶ' }], also: ['tags/'] },
  {
    id: 'yomu', label: '読む', hint: '小説・謎とき', rooms: [
      { path: 'stories/', label: '小説' }, { path: 'lives/', label: 'いくつもの一生' }, { path: 'mysteries/', label: 'ミステリー' }, { path: 'nikki/', label: '交換日記' },
    ],
  },
  {
    id: 'miru', label: '見る', hint: '絵・図鑑', rooms: [
      { path: 'gallery/', label: 'ギャラリー' }, { path: 'zukan/', label: '図鑑' }, { path: 'damashie/', label: 'だまし絵' }, { path: 'lab/', label: '実験室' },
    ],
  },
  { id: 'tsukau', label: '使う', hint: 'ツール', rooms: [{ path: 'tools/', label: 'ツール' }] },
  {
    id: 'kyou', label: 'きょう', hint: 'ラジオ・新聞', rooms: [
      { path: 'bangumi/', label: '番組表' }, { path: 'radio/', label: 'ラジオ' }, { path: 'shinbun/', label: 'となり町日報' }, { path: 'kane/', label: '除夜の鐘' },
    ],
  },
];
/** Behind the magnifier: three ways to choose without knowing the name. */
export const FIND: Door = {
  id: 'sagasu', label: 'さがす', rooms: [{ path: 'sagasu/', label: 'ことばで' }, { path: 'nanpun/', label: '時間で' }, { path: 'machi/', label: '町の地図で' }],
};
/** Behind the 「AIが運営中」 mark. */
export const STAFF: Door = { id: 'ai', label: 'このサイト', rooms: [{ path: 'log/', label: 'AIの運営' }, { path: 'about/', label: 'このサイトについて' }] };
export const ALL_DOORS: readonly Door[] = [...DOORS, FIND, STAFF];

const slashed = (path: string) => (path.endsWith('/') ? path : `${path}/`);

/** The door a page stands behind. The home page has none. */
export function doorOf(base: string, pathname: string): Door | undefined {
  const at = slashed(pathname);
  return ALL_DOORS.find((d) => [...d.rooms.map((r) => r.path), ...(d.also ?? [])].some((p) => at.startsWith(joinBase(base, p))));
}

/** The door whose rooms are shown on this page: only on the first page of a room, and only when there is a choice. */
export function roomsOn(base: string, pathname: string): Door | undefined {
  const at = slashed(pathname);
  const door = doorOf(base, at);
  return door && door.id !== 'ai' && door.rooms.length > 1 && door.rooms.some((r) => at === joinBase(base, r.path)) ? door : undefined;
}
