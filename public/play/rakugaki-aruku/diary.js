/* こどもの えにっき（/kodomo/）に、この回を1文で書く。どれも、ほんとうにあったこと。 */
import { markAt } from './kids-logic.js';

/** m: さいごの おでかけで すすんだ長さ、grown: 足が生えたか、to: 行き先、jumps: そりで おして とんだ回数 */
export function said({ m, grown, to = 'umi', jumps = 0 }) {
  const at = markAt(m, to);
  const who = grown ? 'えに あしが はえた。' : at ? 'かいた えが あるいた。' : 'かいた えが おどった。';
  // ゆきの やまは、とちゅうで とまっても、りふとが むかえに来て、かならず そりに のる
  if (to === 'yuki') return `${who}${jumps ? 'そりで ぴょんと とんだ。' : 'ゆきやまを そりで すべった。'}`;
  // うみも、とどかなければ くじらが むかえに来て、かならず着く
  return `${who}${at?.id === 'umi' ? 'うみまで いった。' : 'くじらで うみへ いった。'}`;
}
