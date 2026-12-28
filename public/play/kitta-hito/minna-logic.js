/**
 * みんなで切る（2〜6人、1台）。画面のことは知らない。
 * だれもが「ほしい1切れ」のカードを1枚、ないしょで持つ。切った人は、さいごに取る。
 * 取った1切れが、自分の望みでそのケーキのいちばんなら3点、2番めなら1点。点は、おわりまで言わない（言うと、カードがばれる）。
 */
import { PEOPLE, THIN, look, cutAll, outline } from './logic.js';

export const MOST = 6;
/** カード。選び方は1人用の人たちと同じ（who）。同じカードが2人に行くこともある。 */
export const WISHES = [
  { id: 'omoi', who: 'chichi', text: '大きいの', tell: 'いちばん重い1切れ' },
  { id: 'ichigo', who: 'ane', text: 'いちごが多いの', tell: 'いちごがいちばん多い1切れ' },
  { id: 'ita', who: 'otouto', text: 'チョコの板', tell: 'チョコの板がいちばん多くのった1切れ' },
  { id: 'nashi', who: 'baa', text: 'いちごのないの', tell: 'いちごがいちばん少ない1切れ' },
  { id: 'togari', who: 'imouto', text: 'とがってるの', tell: 'いちばんとがった角のある1切れ' },
  { id: 'fuchi', who: 'itoko', text: 'はしのクリーム', tell: 'はしのクリームがいちばん長い1切れ' },
];
/** どのケーキにも、板といちごがある（どのカードの人にも、ねらうものがある）。 */
export const TABLE = [
  { shape: 'maru', berries: [[-84, 20], [84, 20], [-52, 84], [52, 84], [0, 20]], plate: [0, -72, 0] },
  { shape: 'shikaku', berries: [[-84, -84], [-40, -84], [84, 84], [40, 84], [84, 0]], plate: [-50, 40, -30] },
  { shape: 'ie', berries: [[0, -100], [-70, 96], [-24, 96], [22, 96], [68, 96]], plate: [0, 0, 0] },
  { shape: 'heart', berries: [[-90, -60], [-60, -10], [90, -60], [0, 100], [20, 60]], plate: [22, 0, 20] },
  { shape: 'naga', berries: [[-118, -40], [-118, 40], [-70, 0], [40, 40], [118, 40]], plate: [62, -34, 0] },
  { shape: 'hoshi', berries: [[0, -100], [-96, -20], [96, -20], [-60, 90], [60, 90]], plate: [0, 16, 0] },
];
/** 何個切るか。みんなが1回ずつ切る。2人なら2回ずつ。 */
export const rounds = (n) => (n === 2 ? 4 : n);
/** n 人にカードを配る。同じカードは2枚まで。2人だけなら、かならずちがうもの。 */
export function deal(n, random = Math.random) {
  const deck = WISHES.flatMap((w, i) => (n === 2 ? [i] : [i, i]));
  return Array.from({ length: n }, () => deck.splice(Math.floor(random() * deck.length), 1)[0]);
}
/** at 個めのケーキの順番。さいごが、切った人。 */
export const orderOf = (at, n) => Array.from({ length: n }, (_, i) => (at + 1 + i) % n);
/** その望みで見た、何番めの1切れか（0 がいちばん）。 */
export function rankOf(wish, piece, pieces) {
  const left = [...pieces];
  for (let i = 0; left.length; i++) {
    const p = PEOPLE[WISHES[wish].who].take(left);
    if (p === piece) return i;
    left.splice(left.indexOf(p), 1);
  }
  return -1;
}
/** 点。2人のときの2番めは、残りものなので0点。 */
export const pointOf = (rank, n) => (rank === 0 ? 3 : rank === 1 && n > 2 ? 1 : 0);
/** history は [{ pieces, taken }]（taken[人] = その人の1切れ）。人ごとの、ケーキ1個ずつの点。 */
export const scores = (history, hands) => hands.map((w, i) => history.map(({ pieces, taken }) => pointOf(rankOf(w, taken[i], pieces), hands.length)));
/** いちばん重いのは何番めの人か、など。同点は、みんな1位。 */
export const winners = (sums) => sums.flatMap((s, i) => (s === Math.max(...sums) ? [i] : []));
export const whole = (cake) => [look(outline(cake.shape), cake)];
export { cutAll, THIN };
