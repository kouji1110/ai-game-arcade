/**
 * 「おかえりなさい」 on the home page: what happened to the visitor's own things while they were away
 * (a page of the diary arrived, the paper they voted on came out, a promise they guessed about was settled,
 * a life they read went on). Worked out in the browser from what the browser kept; nothing is sent.
 */
import type { Choice } from './predictions';
import type { PromiseResult } from './promises';
import type { Pick } from './shinbun/issues';

export { RUSU_BASE_KEY, RUSU_KEY } from './storage-keys';

export interface Row {
  /** What it is about: also picks the picture. */
  about: 'diary' | 'paper' | 'promise' | 'phone' | 'life';
  kind: string;
  line: string;
  more: string;
  /** News is told once: its name goes on the list of what has been told. Things to do have none, they stay until done. */
  told?: string;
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

export function diaryRow(state: 'none' | 'new' | 'open' | 'later' | 'done', pages: number): Row | undefined {
  if (state === 'new') return { about: 'diary', kind: '交換日記', line: `${pages + 1}日目のページが来ています`, more: 'あしたの人から' };
  if (state === 'open') return { about: 'diary', kind: '交換日記', line: 'あしたの人が、答えを待っています', more: `${pages}日目のページ` };
  return undefined;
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
    const same = vote === d.pick ? 'あなたが選んだほうです' : 'あなたが選んだのは、もう片方でした';
    return {
      about: 'paper',
      kind: 'となり町日報の投票',
      line: `「${ask[d.pick].replaceAll('、', '')}」に決まりました`,
      more: d.byBucho ? `同じ票数で、カメの部長が決定。${same}` : same,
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
    more: `${result === '守った' ? '守れました' : result === '破った' ? '守れませんでした' : '半分だけ守れました'}。あなたの予想は${hit || '、どちらともいえません'}`,
    told: `promise:${key}`,
  };
}

export function phoneRow(heard: string | null, out: number, title: string): Row | undefined {
  const n = Number(heard);
  if (!Number.isInteger(n) || n < 1 || n >= out) return undefined;
  return { about: 'phone', kind: 'つづきの電話', line: `第${n + 1}回が出ています`, more: `「${title}」。いまは第${out}回まで` };
}
