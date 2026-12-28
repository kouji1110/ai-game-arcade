/*
 * 友だちに送る: あなたが勝ったときの投げかたを、リンクに入れる。サーバーは使わない。
 * 1つのボタンが2字（前のボタンからの間 × どのボタン）。友だちが勝つと、その投げかたを投げ返せる。
 */
import { PAUSE } from './sim.js';

export const HASH = '#makura=';
const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
const KEYS = ['left', 'right', 'pillow', 'futon', 'lamp'];
/** リンクが長くなりすぎないように。まねは、終わるとはじめから */
export const MOST = 90;

/** turn: 何回め（1〜63） */
export function toHash(record, turn) {
  let last = 0;
  const code = record.slice(0, MOST).map(([at, k]) => {
    const n = Math.min(PAUSE, at - last) * KEYS.length + KEYS.indexOf(k);
    last = at;
    return ABC[n >> 6] + ABC[n & 63];
  });
  return HASH + ABC[Math.max(1, Math.min(63, turn))] + code.join('');
}
/** { turn, record } か null */
export function fromHash(hash) {
  const s = String(hash ?? '');
  if (!s.startsWith(HASH)) return null;
  const code = s.slice(HASH.length);
  const turn = ABC.indexOf(code[0] ?? '?');
  if (turn < 1 || code.length < 3 || code.length % 2 === 0 || code.length > MOST * 2 + 1) return null;
  const record = [];
  let at = 0;
  for (let i = 1; i < code.length; i += 2) {
    const [a, b] = [ABC.indexOf(code[i]), ABC.indexOf(code[i + 1])];
    const n = a * 64 + b;
    if (a < 0 || b < 0 || n > PAUSE * KEYS.length + KEYS.length - 1) return null;
    at += Math.floor(n / KEYS.length);
    record.push([at, KEYS[n % KEYS.length]]);
  }
  return record.some((r) => r[1] === 'pillow' || r[1] === 'futon') ? { turn, record } : null;
}
export const friendRoom = (record) => ({ name: '友だちの間', foes: [{ who: 5, hp: 11, record }], peeks: [540] });

/** 1手ずつのほうのリンク。手の1つが、1字 */
export const TE = '#te=';
export const teHash = (list, turn) => TE + ABC[Math.max(1, Math.min(63, turn))] + list.join('');
export function fromTe(hash) {
  const m = /^#te=(.)([LRPFZD]{1,15})$/.exec(String(hash ?? ''));
  const turn = m ? ABC.indexOf(m[1]) : 0;
  return turn > 0 && /[PF]/.test(m[2]) ? { turn, list: [...m[2]] } : null;
}
export const teRoom = (list) => ({ name: '友だちの間', foes: () => [{ who: 5, hp: 5, list }] });
