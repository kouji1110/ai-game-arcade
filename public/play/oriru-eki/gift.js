/*
 * 「別の車両」の6日め。画面のことは何も知らない。
 * となりに立った人が、つぎに降りる人を聞いてくる。5日間で見た人が1人、まだ見ていないかもしれない人が1人。
 * 教えると、その人は言われた席の前へ行く。当たれば、お礼にもう1人を教えてくれる。
 * どう終わるかは、どのページにも書かない。
 */
import { SEATS, mulberry } from './logic.js';

export const GUEST = 'r4';
/** seen: 5日間に、降りるのを見た { 人: 駅 }。物を持っていた日は入っていない */
export function makeGift(cast, seen, seed) {
  const r = mulberry(seed * 7919 + 6);
  const mix = (list) => list.map((p) => [r(), p]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
  const known = (p) => (seen[p.id] === p.to ? 0 : 1);
  const at = [2, 3, 1, 4, 5];
  // 見た人を先に。同じなら、早く降りる人ではなく at の順
  const a = mix(cast.filter((p) => p.to <= 5)).sort((p, q) => known(p) - known(q) || at.indexOf(p.to) - at.indexOf(q.to))[0];
  // つぎの駅で降りる人。できれば、まだ見ていない人
  const b = mix(cast.filter((p) => p.to === a.to + 1)).sort((p, q) => known(q) - known(p))[0];
  const far = cast.filter((p) => p.to > 7);
  const rest = [...far, ...mix(cast.filter((p) => p.to > b.to && p.to < 8))].slice(0, 4);
  while (rest.length < 4) rest.push({ id: 'new', to: 8 });
  const seats = mix([a, b, ...rest]).map((p) => ({ id: p.id, to: p.to, way: 'sleep' }));
  const ends = far.map((p) => seats.findIndex((q) => q.id === p.id)).sort((p, q) => p - q);
  return {
    a: a.id, b: b.id, leg: a.to,
    plan: { seats, me: ends[0], others: [{ id: GUEST, at: ends[1], wait: 999, calm: true }], board: { [a.to]: [{ id: 'new', to: 8, way: 'stay' }], [b.to]: [{ id: 'new', to: 8, way: 'stay' }] } },
  };
}
/** 教えた席から、終わり方を決める */
export const answer = (gift, id) => (id === gift.a ? 'right' : id === gift.b ? 'early' : 'wrong');
/** 押した席の人を教える。だめなら '' */
export function tellGuest(s, gift, i) {
  if (i < 0 || i >= SEATS || i === s.me.to || !s.seats[i]) return '';
  s.others[0].to = i;
  return answer(gift, s.seats[i].id);
}
export const ENDS = {
  right: ['2人とも、すわれた', '教わった席は、よくねむれる。'],
  early: ['1駅、早かった', 'あの人は1駅待って、すわった。こちらは中央まで立っていた。'],
  wrong: ['1人だけ、すわれた', 'あの人は中央まで立っていた。なかなか、ねむれない。'],
};
