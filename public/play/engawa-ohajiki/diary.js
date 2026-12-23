/* こどもの えにっき（/kodomo/）に、とったおはじきを1文で書く。どれも、ほんとうにあったこと。 */
const COLORS = ['みずいろ', 'あか', 'きいろ', 'みどり', 'むらさき', 'とうめい']; // draw.js の GLASS と同じ順

/** got: とったおはじきの色の番号、left: 残ったおはじきの色、best: 1回でいちばん多く当てた数 */
export function said({ got, left, best }) {
  const more = best > 2 ? `いっぺんに ${best}こ あたった。` : left.length === 1 ? `さいごに ${COLORS[left[0]]}が のこった。` : 'いたの うえが、からっぽに なった。';
  return `おはじきを ${got.length}こ とった。${more}`;
}
