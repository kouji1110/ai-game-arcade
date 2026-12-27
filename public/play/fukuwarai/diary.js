/* こどもの えにっき（/kodomo/）に、できた顔を1文で書く。どれも、ほんとうにあったこと。 */
const FACE = { otafuku: 'おたふく', oni: 'おに', daruma: 'だるま', neko: 'ねこ', hitsuji: 'ひつじ', kame: 'かめ', hyottoko: 'ひょっとこ' };
const NAME = { el: 'めが', er: 'めが', no: 'はなが', mo: 'くちが', bl: 'まゆげが', br: 'まゆげが' };

/** 顔の形から、いちばん おかしい所を1つ。上から順に見る。 */
function funny(p) {
  const eyes = [p.el, p.er];
  const brows = [p.bl, p.br];
  const top = Math.min(...eyes.map((e) => e.y));
  const low = Math.max(...eyes.map((e) => e.y));
  if (p.mo.y < top - 14) return 'おでこに くちが ある。';
  if (p.no.y < top - 16) return 'めの うえに はなが ある。';
  if (p.mo.y < p.no.y - 14) return 'はなの うえに くちが ある。';
  if (low > p.mo.y + 14) return 'めが くちより したに ある。';
  if (Math.max(...brows.map((b) => b.y)) > p.no.y + 12) return 'まゆげが ひげに なった。';
  if (p.el.x > p.er.x + 14) return 'みぎと ひだりの めが ぎゃく。';
  if (Math.hypot(p.el.x - p.er.x, p.el.y - p.er.y) < 58) return 'めと めが くっついた。';
  if (low - top > 34) return 'めが ななめに なった。';
  return null;
}
/** put: 置いた紙、far: いちばん ずれた紙（なければ、そっくり） */
export function said({ face, put, far }) {
  const more = funny(put) ?? (far ? `${NAME[far]} ちょっと ずれた。` : 'おてほんと そっくり。');
  return `${FACE[face]}の かおを つくった。${more}`;
}
/** 日ごとに ちがう顔から はじまる。 */
export const firstOf = (ms, n) => Math.floor((ms + 9 * 3600e3) / 864e5) % n;
