/* 練習1回ぶん（30回か、まとめて100回）。とちゅうの何回かの、がんばりを返す。 */
import { createSchool } from './learn.js';
import { buildRig } from './rig.js';
import { courseOf, praiseOf } from './sim.js';
import { TRIES, createHunt } from './ways.js';

export const ROUNDS = 30;
export const LOTS = 100;
/** 画面で見せる回。はじめのころを多めに。 */
export const SHOWN = [1, 3, 6, 10, 16, 23, 30];
/** まとめて練習するときは、少しだけ見せる。 */
export const LOTS_SHOWN = [5, 25, 60, 100];

export async function* practice({ strokes, course, praise, seed, from, rounds = ROUNDS, floor = -Infinity, touch = false }, rest = null) {
  const school = createSchool(buildRig(strokes), courseOf(course), seed, from, praiseOf(praise), floor, touch);
  const shown = rounds === ROUNDS ? SHOWN : LOTS_SHOWN;
  while (school.round < rounds) {
    const ended = school.tryOne();
    if (rest) await rest();
    if (!ended || (!shown.includes(school.round) && school.round !== rounds)) continue;
    const r = school.last;
    // はじめて歩く日の1回目は、まん中くらいの子を見せる（たまたまうまくいった子ではなく）
    const hero = school.round === 1 && !from ? r[9] : r[0];
    yield { round: school.round, hero, ghosts: [r[3], r[7], r[12]].map((k) => k.genes), best: school.best, grew: school.grew, all: r.map((k) => ({ state: k.state, x: k.x })) };
  }
}

/** 歩きかた集め。ますに入った子と、いま何とおりめかを返す。 */
export async function* gather({ strokes, seed, found, known, aim }, rest = null) {
  const hunt = createHunt(buildRig(strokes), seed, found, known, aim);
  while (hunt.tried < TRIES) {
    const id = hunt.tryOne();
    if (rest) await rest();
    if (id) yield { id, way: hunt.found[id], tried: hunt.tried };
    else if (hunt.tried % 10 === 0) yield { tried: hunt.tried, near: hunt.near };
    if (aim && hunt.found[aim]) return;
  }
}
/** 頼まれたほうの仕事。 */
export const jobOf = (data, rest = null) => (data.hunt ? gather(data, rest) : practice(data, rest));
