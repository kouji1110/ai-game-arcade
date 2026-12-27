/*
 * 友だちと勝負の記録。新しい順に8つまで、このブラウザにだけ残す（名前は持たず、どこにも送らない）。
 * ポスターの字の切り出しに入らないように、ここの言葉はふつうの字で出す。
 */
import { pack } from './tomo.js';

export const KEEP = 8;
/** これだけちがえば、運ではない（500回のうち）。結果の見出しと記録で、同じ線 */
export const CLEAR = 30;
const KEY = 'ore-kantoku:duels';

/** 2つの11人で、1つの勝負。どちらの側から見ても、置いた順がちがっても同じ */
export const duelId = (a, b) => [a, b].map((board) => pack(board).match(/.{3}/g).sort().join('')).sort().join('.');
/** 同じ勝負は、はじめの1行を残す */
export const addDuel = (list, duel) => (list.some((d) => d.id === duel.id) ? list : [duel, ...list].slice(0, KEEP));
/** 1: かち、-1: まけ、0: ひきわけ */
export const upOf = ({ win, lose }) => (win - lose >= CLEAR ? 1 : lose - win >= CLEAR ? -1 : 0);
export function totals(list) {
  const n = (up) => list.filter((d) => upOf(d) === up).length;
  return `${n(1)}勝${n(-1)}敗${n(0) ? `${n(0)}分` : ''}`;
}
/** 日本の日付（12/27） */
export const day = (t) => { const d = new Date(t + 9 * 3600e3); return `${d.getUTCMonth() + 1}/${d.getUTCDate()}`; };
const count = (v) => Number.isInteger(v) && v >= 0 && v <= 500;
const fine = (d) => d && typeof d.id === 'string' && Number.isFinite(d.t) && d.t > 0 && d.t < 4e12 && count(d.win) && count(d.lose) && d.win + d.lose <= 500;
/** こわれていたら、なし */
export function readDuels(text) {
  try {
    const list = JSON.parse(text);
    return Array.isArray(list) && list.every(fine) ? list.slice(0, KEEP) : [];
  } catch { return []; }
}

export function duels() {
  try { return readDuels(localStorage.getItem(KEY)); } catch { return []; }
}
/** mine と foe の勝負を残す。win と lose は、俺と友だちが500回のうち勝った数 */
export function record(mine, foe, { win, lose }) {
  try { localStorage.setItem(KEY, JSON.stringify(addDuel(duels(), { id: duelId(mine, foe), t: Date.now(), win, lose }))); } catch { /* 記録なしで遊べる */ }
}
export function recordHtml(list = duels()) {
  if (!list.length) return '';
  const rows = list.map((d) => `<li class="${['lost', 'even', 'won'][upOf(d) + 1]}"><span>${day(d.t)}</span><span>${d.win}−${d.lose}</span><b>${['まけ', 'ひきわけ', 'かち'][upOf(d) + 1]}</b></li>`).join('');
  return `<div class="past"><p><b>これまでの勝負　${totals(list)}</b><small>俺−友だち（500回中の勝ち）</small></p><ol style="--rows:${Math.ceil(list.length / 2)}">${rows}</ol></div>`;
}
