/* 端末に取っておくもの。何が入っていても、こわれない。 */
import { STAGES } from './stages.js';
import { IDS } from './words.js';
import { parseRun } from './nagasu.js';

export const SLUG = 'sonna-koto';
const KEY = `${SLUG}:save`;
const RUN = `${SLUG}:nagare`;
export const ymd = () => new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);

const read = (key) => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};
const write = (key, value) => {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  } catch {
    /* 記録なしで遊べる */
  }
};
const parsed = (raw) => {
  try {
    const d = JSON.parse(raw);
    return d && typeof d === 'object' ? d : {};
  } catch {
    return {};
  }
};

const d = parsed(read(KEY));
const count = (v) => (Number.isInteger(v) && v > 0 && v <= 20 ? v : 0);
/** best は、解いた人数（0 は、まだ）。met は、くせを見たことのある人。told は、一度言った決まり。 */
export const save = {
  best: STAGES.map((_, i) => count(d.best?.[i])),
  met: IDS.filter((id) => Array.isArray(d.met) && d.met.includes(id)),
  told: Array.isArray(d.told) ? d.told.filter((t) => typeof t === 'string').slice(0, 9) : [],
  day: { on: typeof d.day?.on === 'string' ? d.day.on : '', n: count(d.day?.n) },
  mute: d.mute === true,
};
/** 前より長い問題に入れかわることがあるので、「いちばん短い人数より少ない」も金歯のまま。 */
export const isGold = (i) => save.best[i] > 0 && save.best[i] <= STAGES[i].best;
export const solved = () => save.best.filter(Boolean).length;
export const golds = () => STAGES.filter((_, i) => isGold(i)).length;
/** つぎに解く番号。全部解いていたら -1。 */
export const nextStage = () => save.best.indexOf(0);
export const keep = () => {
  write(KEY, JSON.stringify(save));
  if (solved()) write(`arcade:record:${SLUG}`, JSON.stringify({ label: `歯 ${solved()}/${STAGES.length}本・金歯 ${golds()}本`, updatedAt: Date.now() }));
};
/** 一度だけ言うこと。初めてなら true。 */
export function once(word) {
  if (save.told.includes(word)) return false;
  save.told.push(word);
  keep();
  return true;
}
export function markDaily() {
  const key = `arcade:daily:${SLUG}`;
  let list = [];
  try {
    list = JSON.parse(read(key) ?? '[]');
  } catch {
    /* はじめから */
  }
  write(key, JSON.stringify([...new Set([...(Array.isArray(list) ? list : []), ymd()])].sort().slice(-400)));
}
export const readRun = () => parseRun(read(RUN));
export const writeRun = (run) => write(RUN, run && JSON.stringify(run));
/** 結果を、ゲームのページの「結果を送る」に渡す。 */
export function report(text, image) {
  try {
    parent.postMessage({ type: 'arcade:result', slug: SLUG, text, ...(image ? { image } : {}) }, location.origin);
  } catch {
    /* 単独で開いているとき */
  }
}
