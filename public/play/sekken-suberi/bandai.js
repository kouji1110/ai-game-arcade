/*
 * 「番台になる」: 石けんの向きは決まっている。変えられるのは、何人かの立つ所だけ。
 * 計算は sim.js のまま。動く人がいないので、同じ立ち方なら、いつも同じ結果になる。
 * keep: すべらせてはいけない人の番号（なければ -1）
 */
import { KINDS, L, W, open, over, shoot, step } from './sim.js';

export const GRID = 5;
export const TOP = 82; // 湯船のふち
export const FOOT = 396;

/** 動かせる人を at の所に立たせた銭湯。 */
export function bathOf(level, at) {
  return { ...level, people: level.people.map((p, i) => ({ ...p, at: level.move.includes(i) ? at[level.move.indexOf(i)] : p.at })) };
}

/** at[k] の人が、(x, y) に立てるか。人・桶・柱・しきり・石けんの前には立てない。 */
export function canStand(level, at, k, x, y) {
  const people = bathOf(level, at).people;
  const me = level.move[k];
  const r = KINDS[people[me].kind].r;
  if (x < r + 2 || x > W - r - 2 || y < TOP || y > FOOT) return false;
  const far = (a, b, d) => (a - x) * (a - x) + (b - y) * (b - y) >= d * d;
  if (!far(level.start[0], level.start[1], r + 34)) return false;
  for (const [i, p] of people.entries()) if (i !== me && !far(p.at[0], p.at[1], r + KINDS[p.kind].r + 1)) return false;
  for (const q of level.piles ?? []) if (!far(q[0], q[1], r + 17)) return false;
  for (const q of level.posts ?? []) if (!far(q[0], q[1], r + q[2] + 1)) return false;
  for (const s of level.shikiri ?? []) if (!far(Math.max(s[0], Math.min(s[0] + s[2], x)), Math.max(s[1], Math.min(s[1] + s[3], y)), r + 1)) return false;
  return true;
}

export const isUp = (p) => p.st === 'stand' || p.st === 'sit' || p.st === 'walk';
/** 終わった床が、クリアか。keep の人だけが立っていれば、よい。 */
export const isWon = (level, w) => w.people.every((p, i) => isUp(p) === (i === level.keep));
/** すべらせたい人の数と、そのうちすべった数。 */
export const need = (level) => level.people.length - (level.keep >= 0 ? 1 : 0);
export const got = (level, w) => w.people.filter((p, i) => i !== level.keep && !isUp(p)).length;

export function drop(level, at) {
  const w = open(bathOf(level, at));
  shoot(w, level.shot[0], level.shot[1]);
  while (w.t < 7200 && !over(w)) step(w);
  return w;
}

/** いまの立ち方で、はじめの n 人がどうすべるか。石けんの道と、1人ずつの道。はじめは3人、石けんを落とすたびに1人先まで。最後の1人は見せない。 */
export const AHEAD = 3;
export const seenAhead = (level, soaps) => Math.min(need(level) - 1, AHEAD + soaps);
export function foretell(level, at, n = AHEAD) {
  const w = open(bathOf(level, at));
  shoot(w, level.shot[0], level.shot[1]);
  const soap = [[level.start[0], level.start[1]]];
  const slides = [];
  let after = 0;
  while (w.t < 1800 && !over(w)) {
    step(w);
    for (const e of w.events) if (e.k === 'slip' && slides.length < n) slides.push({ p: e.p, path: [[e.x, e.y]] });
    if (w.soaps[0]?.live && slides.length < n) soap.push([w.soaps[0].x, w.soaps[0].y]);
    for (const s of slides) if (s.p.st === 'slide') s.path.push([s.p.x, s.p.y]);
    if (slides.length === n && (after++ > 36 || slides[n - 1].p.st !== 'slide')) break;
  }
  return { soap, slides: slides.map((s) => s.path) };
}
