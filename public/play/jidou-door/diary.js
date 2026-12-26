/* こどもの えにっき（/kodomo/）に、この回を1文で書く。どれも、ほんとうにあったこと。 */
const NAME = { neko: 'ねこ', kaiju: 'かいじゅう', noppo: 'たぬき', negi: 'おじいさん', hebi: 'へび', ahiru: 'あひる', zou: 'ぞう', kirin: 'きりん', ari: 'あり', fuusen: 'ふうせん', kaeru: 'かえる', hitsuji: 'ひつじ' };
const SEEN = {
  kaiju: 'かげは かいじゅう。あけたら こどもだった。',
  noppo: 'のっぽの おじさんは、たぬき ３びきだった。',
  negi: 'うさぎの かげは、ねぎの おじいさんだった。',
  hebi: 'へびが きた。とっても ながかった。',
  ahiru: 'あひるが、こどもを ５わ つれてきた。',
  zou: 'どあが まっくら。あけたら ぞうだった。',
  kirin: 'きが はえたと おもったら、きりんだった。',
  obake: 'だれも いないのに、だれか はいった。',
  ari: 'ありが、おさとうを もって はいった。',
  fuusen: 'ぶどうの かげは、ふうせんだった。',
  kaeru: 'きのこの かげは、かさの かえるだった。',
  hitsuji: 'ゆきだるまの かげは、ひつじだった。',
};
/** order: 来た順、pinched: はさんだ回数、seed: どの人のことを書くか */
export function said({ order, pinched = {}, seed = 0 }) {
  const oops = Object.entries(pinched).filter(([id]) => NAME[id]).sort((a, b) => b[1] - a[1])[0];
  if (oops && oops[1] > 1) return `${NAME[oops[0]]}を ${oops[1]}かい はさんだ。ごめんね。`;
  const list = order.filter((id) => SEEN[id]);
  return SEEN[list[seed % list.length]];
}
