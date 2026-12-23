/* こどもの えにっき（/kodomo/）に、この夜を1文で書く。どれも、ほんとうにあったこと。 */
const WHO = { neko: 'ねこ', kodomo: 'こども', jii: 'おじいさん', baa: 'おばあさん', juken: 'おにいさん', haha: 'おかあさん' };

/** g: 終わった夜。yawns は押した回数、order は眠った順 */
export function said(g) {
  const last = WHO[g.rooms[g.order.at(-1)?.i]?.who];
  const n = g.yawns.length;
  return `${n === 1 ? '１かい おしただけで、' : `あくび ${n}かいで、`}みんな ねた。${last ? `さいごは ${last}。` : ''}`;
}
