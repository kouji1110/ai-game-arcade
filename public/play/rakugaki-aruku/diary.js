/* こどもの えにっき（/kodomo/）に、この回を1文で書く。どれも、ほんとうにあったこと。 */
import { markAt } from './kids-logic.js';

/** m: さいごの おでかけで すすんだ長さ、grown: 足が生えたか */
export function said({ m, grown }) {
  const at = markAt(m);
  const who = grown ? 'えに あしが はえた。' : 'かいた えが あるいた。';
  if (!at) return `${who}その ばで おどった。`;
  if (at.id === 'umi') return `${who}うみまで いった。`;
  return `${who}${at.name}の ところまで いった。`;
}
