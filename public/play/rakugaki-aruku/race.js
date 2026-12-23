/* 今日のかけっこ: 日づけから、道と3人の相手を決める。相手は、おそい・ふつう・はやい、を1人ずつ。 */
import { RESIDENTS, genesOf } from './residents.js';
import { buildRig } from './rig.js';
import { COURSES, run } from './sim.js';
import { random } from './learn.js';

export const dayNumber = (ymd) => Math.floor(Date.parse(`${ymd}T00:00:00Z`) / 86400e3);
/** 6つめの道「山ひとつ」が、初めてかけっこに出る日。それより前の日の道は、5つで回していたときのまま。 */
const SIX = dayNumber('2026-12-26');
const roadOf = (day) => COURSES[day < SIX ? (day + 2) % 5 : (day - SIX + 5) % 6];
export function raceOf(ymd) {
  const day = dayNumber(ymd);
  const course = roadOf(day);
  const order = RESIDENTS.map((r) => ({ id: r.id, m: run(buildRig(r.strokes), genesOf(r.id, course.id), course).m })).sort((a, b) => a.m - b.m);
  const rnd = random(day * 7919);
  const from = (list) => list[Math.floor(rnd() * list.length)].id;
  return { course, rivals: [from(order.slice(0, 3)), from(order.slice(3, 6)), from(order.slice(6))] };
}
