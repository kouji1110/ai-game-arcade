/*
 * 友だちと勝負: 自分の11人をリンクに入れて送る。サーバーは使わない。
 * リンクに入るのは、だれをどこに置いたかだけ。勝ち負けの数は入れず、開いた電話で数えなおす（同じ計算なので、同じ数になる）。
 * 1人3字（だれか × たて × よこ）、11人で33字。返事には、挑んだ側の11人のあとに、挑まれた側の11人もつく。
 */
import { ALL, USUAL, who } from './teams.js';

export const HASH = '#kantoku-shoubu=';
const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
const W = 69, H = 101, MEN = 11;

/** 場所を、送れる形（整数）に。数えるのも、かならずこの場所で */
export const even = (board) => Object.fromEntries(Object.entries(board).map(([id, [x, y]]) => [id, [Math.round(x), Math.round(y)]]));
/** 置いてよい所。湯はゴールの前だけ */
export const inside = (id, [x, y]) => (id === '湯' ? [Math.max(24, Math.min(44, x)), Math.max(90, Math.min(97, y))] : [Math.max(3, Math.min(65, x)), Math.max(6, Math.min(94, y))]);

export function pack(board) {
  return Object.entries(even(board)).map(([id, [x, y]]) => {
    const n = (ALL.findIndex((p) => p.id === id) * W + x) * H + y;
    return ABC[n >> 12] + ABC[(n >> 6) & 63] + ABC[n & 63];
  }).join('');
}
function unpack(text) {
  const out = {};
  for (let i = 0; i < MEN * 3; i += 3) {
    const [a, b, c] = [0, 1, 2].map((k) => ABC.indexOf(text[i + k]));
    if (a < 0 || b < 0 || c < 0) return null;
    const n = a * 4096 + b * 64 + c, p = ALL[Math.floor(n / H / W)], at = [Math.floor(n / H) % W, n % H];
    if (!p || out[p.id] || inside(p.id, at).join() !== at.join()) return null;
    out[p.id] = at;
  }
  return out['湯'] ? out : null;
}
/** mine 送る人の11人、foe それが挑んだ相手の11人（はじめて送るときは、なし） */
/** @param {Record<string, number[]>} mine @param {Record<string, number[]> | null} [foe] */
export const toHash = (mine, foe = null) => HASH + pack(mine) + (foe ? pack(foe) : '');
/** { from: 送った人の11人, to: あなたが前に送った11人 か null } か null */
export function fromHash(hash) {
  const s = String(hash ?? '');
  if (!s.startsWith(HASH)) return null;
  const code = s.slice(HASH.length);
  if (code.length !== MEN * 3 && code.length !== MEN * 6) return null;
  const from = unpack(code), to = code.length > MEN * 3 ? unpack(code.slice(MEN * 3)) : null;
  return from && (to || code.length === MEN * 3) ? { from, to } : null;
}

export const TOMO = { id: 'tomo', tomo: true, mirror: 'tomo', name: '友だち', score: [0, 0], aim: 'win', board: USUAL, them: [], style: {} };

/** 結果の見出し。up: 500回でどちらがはっきり多いか、ok: この1試合に勝ったか */
export function headline({ up, ok, draft = false, news = false }) {
  if (news) return up > 0 ? '俺の11人が、負けました' : up < 0 ? '俺の11人が、勝ちました' : 'ほとんど同じ強さでした';
  if (draft) return up > 0 ? (ok ? 'これは強い。送りましょう' : 'いまのは運が悪いだけ。強い11人です') : up < 0 ? 'ふだんの形のほうが、強い' : 'ふだんの形と、同じくらいです';
  if (up > 0) return ok ? '友だちの11人に、勝ちました' : '勝てなかったけれど、強いのは俺です';
  if (up < 0) return ok ? 'この試合は勝ち。でも、強いのは友だちです' : '友だちの11人のほうが、強い';
  return 'ほとんど同じ強さです';
}
/** 相手のボタンを押したとき */
export const tomoLine = (id, draft) => { const p = who(id.slice(1)); return [`${draft ? '相手' : '友だち'}の${p.job}`, p.say]; };
