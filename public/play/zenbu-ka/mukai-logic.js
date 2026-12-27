// むかいあって（ふたりで1台）の決まり。画面のことは、ここには何もない。
// ふたりの手もとに同じ絵がある。だれが押したかは、どちらの手もとかで決まるので、聞かなくていい。
import { choose, decides, heard, shuffle } from './logic.js';

export const DECK = 16; // 読まれる歌の数
export const HAND = 8; // いちどに手もとにならぶ数
export const SIDES = [0, 1]; // 0 手前（右）、1 むこう（左）
/** これより多くは裏返さない */
export const MOST_DOWN = 5;
/** 取られたあと、相手の手をこの秒数だけ待って、差を記録に残す */
export const CATCH = 0.7;

export function newTable(rnd = Math.random) {
  const all = choose(DECK, rnd);
  const deck = shuffle(all, rnd);
  const field = deck.splice(0, HAND);
  return {
    deck,
    field,
    seats: SIDES.map(() => shuffle(field, rnd)),
    down: SIDES.map(() => new Set()),
    points: [0, 0],
    out: [false, false],
    fresh: null,
    reading: null,
    read: 0,
    log: [],
  };
}
/** つぎに読む歌。いつも、いま場にある絵から出る。置いたばかりの1枚は、つぎには出さない。 */
export function call(t, rnd = Math.random) {
  const pool = t.field.length > 1 ? t.field.filter((id) => id !== t.fresh) : t.field;
  t.reading = pool[Math.floor(rnd() * pool.length)] ?? null;
  t.out = [false, false];
  t.read++;
  return t.reading;
}
/** 場にある絵だけを見れば、何文字めで決まるか */
export const settledAt = (t) => decides(t.reading, t.field);

/** 手もとの絵を押した。right: 当たり。gave: お手つきで相手へ1枚わたしたか。null: 休みなので、何も起きない。 */
export function press(t, side, id, at) {
  if (t.out[side] || !t.reading || !t.field.includes(id)) return null;
  if (id !== t.reading) {
    t.out[side] = true;
    const gave = t.points[side] > 0;
    if (gave) (t.points[side]--, t.points[1 - side]++);
    return { right: false, gave };
  }
  t.points[side]++;
  const blind = t.down[side].has(id);
  t.log.push({ id, side, at, blind, k: heard(id, at), need: settledAt(t) });
  return { right: true, blind };
}
/** 取られた直後に、相手も当たりの絵を押した。間に合えば、差（秒）を残して返す。 */
export function chase(t, side, id, at) {
  const last = t.log.at(-1);
  if (!last || last.id !== id || id !== t.reading || last.side === side || t.out[side] || last.late !== undefined) return null;
  const late = at - last.at;
  if (late > CATCH) return null;
  return (last.late = late);
}
/**
 * 勝負が終わったら見せる1枚。near: 手の差がいちばん小さかった。どれも相手が間に合わなかったときは、
 * early: 決まるより何文字も早く取られた、few: いちばん少ない字で取られた。だれも取っていなければ null。
 */
export function closest(log) {
  const least = (list, score) => list.reduce((best, x) => (!best || score(x) < score(best) ? x : best), null);
  const near = least(log.filter((x) => x.late !== undefined), (x) => x.late);
  if (near) return { kind: 'near', ...near };
  const early = least(log.filter((x) => x.k < x.need), (x) => (x.k - x.need) * 100 + x.k);
  if (early) return { kind: 'early', ...early };
  // 場に1枚しかなければ1文字で決まる。それは、ほかになければ出す
  const few = least(log.filter((x) => x.need > 1), (x) => x.k) ?? least(log, (x) => x.k);
  return few && { kind: 'few', ...few };
}
/** 秒の差の書き方。小さい差は、けたをふやして、そのまま出す。 */
export const gapText = (sec) => (sec < 0.095 ? Math.max(0.001, sec).toFixed(sec < 0.0095 ? 3 : 2) : sec.toFixed(1));
/** 読んだ歌をかたづけて、あいた所に新しい絵を置く（ふたりの手もとで、置く場所はちがう）。終わりなら false。 */
export function clear(t) {
  const id = t.reading;
  const next = t.deck.shift() ?? null;
  t.field = t.field.filter((x) => x !== id);
  if (next) t.field.push(next);
  for (const s of SIDES) {
    t.seats[s] = t.seats[s].map((x) => (x === id ? next : x));
    t.down[s].delete(id);
  }
  t.fresh = next;
  t.reading = null;
  return t.field.length > 0;
}
/** 勝っているほうは、リードした枚数だけ、自分の絵が裏返る。追いつかれると、表にもどる。 */
export function turn(t, rnd = Math.random) {
  for (const s of SIDES) {
    const want = Math.max(0, Math.min(MOST_DOWN, t.points[s] - t.points[1 - s], t.field.length));
    const down = t.down[s];
    while (down.size > want) down.delete([...down][Math.floor(rnd() * down.size)]);
    const up = t.field.filter((id) => !down.has(id) && id !== t.fresh);
    while (down.size < want && up.length) down.add(up.splice(Math.floor(rnd() * up.length), 1)[0]);
  }
}
