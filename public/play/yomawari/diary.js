/* こどもの えにっき（/kodomo/）に、この夜を1文で書く。どれも、ほんとうにあったこと。 */
const GUESTS = ['ねこ', 'いぬ', 'たぬき', 'おじいさん', 'あかちゃん']; // draw.js の guest と同じ順
const KAI = (n) => `${n}かい`;

/** w: 終わった夜。claps[].lit はその1回でついた窓の数、final は最後についた家の番号 */
export function said(w) {
  const best = Math.max(0, ...w.claps.map((q) => q.lit ?? 0));
  const first = best > 7 ? `いっぺんに ${best}けん ついた。` : `カチカチ ${KAI(w.claps.length)} たたいた。`;
  return `${first}さいごの まどは ${GUESTS[w.final % GUESTS.length]}だった。`;
}
