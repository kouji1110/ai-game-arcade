/**
 * 「おかえりなさい」 on the home page: what happened to the visitor's own things while they were away
 * (a page of the diary arrived, the paper they voted on came out, a promise they guessed about was settled,
 * a life they read went on, the word they sent round the town came home,
 * the card they sent is still walking, somebody thanks them for a thing they brought back). Worked out in the browser from what the browser kept; nothing is sent.
 */
import { FIRST, LAST, dayAfter, nameOf, type ThingId } from './kuma/days';
import { cleanRows, clockSec, kindOf, markOf, nextRow, nextYear, pressAt } from './reiji';
import type { NoteStatus } from './notes';
import type { Choice } from './predictions';
import type { PromiseResult } from './promises';
import type { Pick } from './shinbun/issues';

export { RUSU_BASE_KEY, RUSU_KEY } from './storage-keys';

export interface Row {
  /** What it is about: also picks the picture. */
  about: 'note' | 'diary' | 'paper' | 'promise' | 'phone' | 'life' | 'uwasa' | 'card' | 'island' | 'lost' | 'relay' | 'kuma' | 'kanji' | 'reiji' | 'techo' | 'itte' | 'kome' | 'sen' | 'kao';
  kind: string;
  line: string;
  more: string;
  /** News is told once: its name goes on the list of what has been told. Things to do have none, they stay until done. */
  told?: string;
  /** Which one, when the row leads to one of many. */
  id?: number;
}
/** More than this is a list to work through, not a welcome. */
export const MOST = 4;
const KEEP = 80;

export function parseTold(raw: string | null | undefined): string[] {
  try {
    const list: unknown = JSON.parse(raw ?? '[]');
    return Array.isArray(list) ? list.filter((x): x is string => typeof x === 'string').slice(-KEEP) : [];
  } catch {
    return [];
  }
}
export const addTold = (raw: string | null | undefined, rows: readonly Row[]): string =>
  JSON.stringify([...new Set([...parseTold(raw), ...rows.flatMap((r) => r.told ?? [])])].slice(-KEEP));

export function diaryRow(state: 'none' | 'new' | 'open' | 'later' | 'done', pages: number, since?: { last?: string; today: string; told: readonly string[] }): Row | undefined {
  if (state === 'new') return { about: 'diary', kind: '交換日記', line: `${pages + 1}日目のページが来ています`, more: 'あしたの人から' };
  if (state === 'open') return { about: 'diary', kind: '交換日記', line: 'あしたの人が答えを待っています', more: `${pages}日目のページ` };
  // The morning after the last page something stands on the bench that was not there. What it is, the platform shows.
  if (state === 'done' && since?.last && since.today > since.last && !since.told.includes('diary:bench')) return { about: 'diary', kind: '交換日記', line: '駅のベンチに何か置いてあります', more: 'ホームへ', told: 'diary:bench' };
  return undefined;
}

/** What this browser laid beside the bear yesterday is in its dream this morning. */
export function kumaRow(mine: Readonly<Record<string, ThingId>>, today: string, told: readonly string[]): Row | undefined {
  const thing = mine[dayAfter(today, -1)];
  const key = `kuma:${today}`;
  if (!thing || today <= FIRST || today > LAST || told.includes(key)) return undefined;
  return { about: 'kuma', kind: 'くまの夢', line: today === LAST ? 'くまが起きました' : `「${nameOf(thing)}」が、くまの夢に出ました`, more: '夢を読む', told: key };
}

/** 今年の漢字 in あなたの部屋, once in its days, for somebody the town knows a little (src/lib/kotoshi-no-kanji.ts). */
export function kanjiRow(year: number | undefined, opened: number, told: readonly string[]): Row | undefined {
  const key = `kanji:${year}`;
  if (!year || opened < 6 || told.includes(key)) return undefined;
  return { about: 'kanji', kind: `あなたの${year}年の漢字`, line: '候補の3文字がとどいています', more: 'カメの部長が1つ選びます', told: key };
}

/** On the last day of the year, for somebody who worked out a time with 「0時ちょうどに、サビ」: a thing to do, so it stays. */
export function reijiRow(raw: string | null, now: Date): Row | undefined {
  if (!raw || now.getMonth() !== 11 || now.getDate() !== 31) return undefined;
  let rows: ReturnType<typeof cleanRows> = [];
  try {
    rows = cleanRows((JSON.parse(raw) as { rows?: unknown } | null)?.rows);
  } catch {
    return undefined;
  }
  const next = nextRow(nextYear(now.getTime()), rows, now.getTime());
  if (!next) return undefined;
  return { about: 'reiji', kind: '0時ちょうどに、サビ', line: `今夜${clockSec(pressAt(nextYear(now.getTime()), next))}に${kindOf(next.kind).act}`, more: `${markOf(next)}が0時に来ます` };
}

/** The numbers of a list kept in the browser. */
export function parseIds(raw: string | null): number[] | undefined {
  try {
    const list: unknown = JSON.parse(raw ?? 'null');
    return Array.isArray(list) ? list.filter((x): x is number => Number.isInteger(x) && x > 0) : undefined;
  } catch {
    return undefined;
  }
}
export interface Reply {
  status: NoteStatus;
  /** The note in the AI's own short words. */
  body: string;
}
const REPLIES: Record<NoteStatus, string> = { fixed: 'あなたの伝言で直しました', partly: 'あなたの伝言で一部を直しました', declined: 'あなたの伝言に返事があります' };
/** A note of this visitor's that a run has answered: one a visit, the newest first. */
export function noteRow(mine: readonly number[], replies: Readonly<Record<string, Reply>>, told: readonly string[]): Row | undefined {
  const id = mine.filter((n) => replies[n] && !told.includes(`note:${n}`)).sort((a, b) => b - a)[0];
  if (!id) return undefined;
  return { about: 'note', kind: '運営のAIから', line: REPLIES[replies[id].status], more: replies[id].body, told: `note:${id}`, id };
}

/** The newest question this visitor voted on that has been decided. */
export function paperRow(
  mine: Readonly<Record<string, Pick>>,
  decided: readonly { pick: Pick; byBucho: boolean }[],
  /** How many issues are out: question n is decided when issue n + 1 is. */
  out: number,
  asks: readonly ({ a: string; b: string } | undefined)[],
  told: readonly string[],
): Row | undefined {
  for (let n = Math.min(out - 1, decided.length); n >= 1; n--) {
    const [vote, d, ask] = [mine[n], decided[n - 1], asks[n - 1]];
    if (!vote || !ask) continue;
    if (told.includes(`paper:${n}`)) return undefined;
    const same = vote === d.pick ? 'あなたが選んだほうです' : 'あなたが選んだのはもう片方でした';
    return {
      about: 'paper',
      kind: 'となり町日報の投票',
      line: `「${ask[d.pick].replaceAll('、', '')}」に決まりました`,
      more: d.byBucho ? `同じ票数でカメの部長が決定。${same}` : same,
      told: `paper:${n}`,
    };
  }
  return undefined;
}

export interface Settled {
  result: PromiseResult;
  text: string;
}
/** 「第257回までに、」 says nothing to a visitor once it is over. */
export const promiseWords = (text: string): string => text.replace(/^第\d+回(までに|まで|に)、?/, '');
export function promiseRow(votes: Readonly<Record<string, Choice>>, settled: Readonly<Record<string, Settled>>, told: readonly string[]): Row | undefined {
  const key = Object.keys(settled).filter((k) => votes[k] && !told.includes(`promise:${k}`)).at(-1);
  if (!key) return undefined;
  const { result, text } = settled[key];
  const hit = result === 'ずれた' ? '' : (result === '守った') === (votes[key] === 'keep') ? '当たり' : 'はずれ';
  return {
    about: 'promise',
    kind: 'AIの約束の結果',
    line: text,
    more: `${result === '守った' ? '守れました' : result === '破った' ? '守れませんでした' : '半分だけ守れました'}。予想は${hit || '引き分け'}`,
    told: `promise:${key}`,
  };
}

/** Lines of 「三時間おきに生きています」 that came since this visitor read it. */
export function relayRow(read: string | null, lines: number): (Row & { fresh: number }) | undefined {
  const n = Number(read);
  if (!Number.isInteger(n) || n < 1 || n >= lines) return undefined;
  return { about: 'relay', kind: '三時間おきに生きています', line: `知らせが、${lines - n}つ届いています`, more: '歩いている人から', fresh: lines - n };
}

export function phoneRow(heard: string | null, out: number, title: string): Row | undefined {
  const n = Number(heard);
  if (!Number.isInteger(n) || n < 1 || n >= out) return undefined;
  return { about: 'phone', kind: 'つづきの電話', line: `第${n + 1}回が出ています`, more: `「${title}」。いまは第${out}回まで` };
}

/** The visitor's own island of 「らくがきの、1万年後」, which goes on while nobody looks: once a day, for as long as it waits. */
export function islandRow(isle: { gens: number; name: string } | undefined, now: number, told: readonly string[]): Row | undefined {
  const key = `island:${Math.floor((now + 9 * 3600_000) / 86400_000)}`;
  if (!isle || isle.gens < 1 || told.includes(key)) return undefined;
  return { about: 'island', kind: 'らくがきの、1万年後', line: `あなたの島で${(isle.gens * 100).toLocaleString('en-US')}年たちました`, more: `「${isle.name.slice(0, 10)}」の子孫はどうなったでしょう`, told: key };
}

/** The letters this browser sent with 「歩いてとどく年賀状」 (written by public/play/rakugaki-aruku/nenga.js). */
export const CARDS_KEY = 'tool:aruku-nenga:sent';
const JST = 9 * 3600_000;
/** How far a card has come, once a day; and that it has arrived. `code` is the letter itself, for the link. */
export function cardRow(raw: string | null | undefined, now: number, told: readonly string[]): (Row & { code: string }) | undefined {
  try {
    const list = JSON.parse(raw ?? '[]') as { to?: unknown; name?: unknown; depart?: unknown; due?: unknown; pace?: unknown; code?: unknown }[];
    for (const q of list.toReversed()) {
      const { depart, due, pace, code } = q;
      if (typeof depart !== 'number' || typeof due !== 'number' || typeof pace !== 'number' || typeof code !== 'string' || due <= depart || now < depart + 3600_000 || now > due + 7 * 86400_000) continue;
      const home = now >= due;
      const key = `card:${depart}:${home ? 'home' : Math.floor((now + JST) / 86400_000)}`;
      if (told.includes(key)) continue;
      const km = ((Math.min(now, due) - depart) / 60_000) * pace / 1000;
      const far = km < 1 ? `${Math.round(km * 1000)}m` : `${km < 100 ? km.toFixed(1) : Math.round(km).toLocaleString('en-US')}km`;
      const to = typeof q.to === 'string' && q.to ? `${q.to}への` : '';
      const name = typeof q.name === 'string' && q.name ? q.name : 'らくがき';
      return { about: 'card', kind: '歩いてとどく年賀状', line: home ? `${to}はがきが着きました` : `${to}はがきは、いま ${far}`, more: home ? `${name}が${far}歩きました` : `あと${Math.ceil((due - now) / 86400_000)}日で着きます。${name}はまだ歩いています`, told: key, code };
    }
  } catch {
    /* somebody else's writing */
  }
  return undefined;
}

/** What the game 「そんなこと、言ってない」 keeps of a word sent round the town, and how long one person takes to tell the next. */
export const UWASA_KEY = 'sonna-koto:nagare';
export const UWASA_STEP = 20 * 60_000;
/** The word has come home and has not been listened to yet. Only read: the game itself writes that it was heard. */
export function uwasaRow(raw: string | null | undefined, now: number, told: readonly string[]): Row | undefined {
  try {
    const run = JSON.parse(raw ?? 'null') as { at?: unknown; route?: unknown; heard?: unknown; from?: { what?: unknown } } | null;
    const { at, route, heard } = run ?? {};
    if (heard || typeof at !== 'number' || !Array.isArray(route) || !route.length || now < at + route.length * UWASA_STEP || told.includes(`uwasa:${at}`)) return undefined;
    const what = typeof run?.from?.what === 'string' ? [...run.from.what].slice(0, 10).join('') : '';
    return { about: 'uwasa', kind: 'そんなこと、言ってない', line: 'あなたの一言が町をまわって帰ってきました', more: what ? `「${what}」が、${route.length}人あとにどうなったか` : '', told: `uwasa:${at}` };
  } catch {
    return undefined;
  }
}
