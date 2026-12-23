/* 練習1回ぶん（30回）。とちゅうの何回かの、がんばりを返す。 */
import { createSchool } from './learn.js';
import { buildRig } from './rig.js';
import { courseOf, praiseOf } from './sim.js';

export const ROUNDS = 30;
/** 画面で見せる回。はじめのころを多めに。 */
export const SHOWN = [1, 3, 6, 10, 16, 23, 30];

export async function* practice({ strokes, course, praise, seed, from }, rest = null) {
  const school = createSchool(buildRig(strokes), courseOf(course), seed, from, praiseOf(praise));
  while (school.round < ROUNDS) {
    const ended = school.tryOne();
    if (rest) await rest();
    if (!ended || !SHOWN.includes(school.round)) continue;
    const r = school.last;
    // はじめて歩く日の1回目は、まん中くらいの子を見せる（たまたまうまくいった子ではなく）
    const hero = school.round === 1 && !from ? r[9] : r[0];
    yield { round: school.round, hero, ghosts: [r[3], r[7], r[12]].map((k) => k.genes), best: school.best, all: r.map((k) => ({ state: k.state, x: k.x })) };
  }
}
