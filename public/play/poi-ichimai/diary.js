/* こどもの えにっき（/kodomo/）に、すくった金魚を1文で書く。どれも、ほんとうにあったこと。 */
const HIKI = ['', 'ぴき', 'ひき', 'びき', 'ひき', 'ひき', 'ぴき', 'ひき', 'ぴき', 'ひき', 'ぴき'];
export const hiki = (n) => `${n}${HIKI[n] ?? 'ひき'}`;

/** g: 終わった回。got は すくった金魚 { kind }、scoops は 1回ごとの記録 { n } */
export function said(g) {
  const best = Math.max(0, ...g.scoops.map((q) => q.n ?? 0));
  const has = (kind) => g.got.some((q) => q.kind === kind);
  const more = best > 2 ? `いっぺんに ${hiki(best)} のった。` : has('demekin') ? 'くろい でめきんも いた。' : has('ryukin') ? 'おおきいのが いた。' : has('kin') ? 'きいろいのも いた。' : `${g.scoops.length}かいで すくえた。`;
  return `きんぎょを ${hiki(g.got.length)} すくった。${more}`;
}
