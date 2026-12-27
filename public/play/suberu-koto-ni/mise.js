/*
 * 友だちに送る店: 自由な店に置いた看板を、リンクに入れる。同じ5人が1人ずつ来て、何人が出口に着くかを当ててもらう。
 * 歩きかたは毎回同じなので、答えは sim.js が出す。サーバーは使わない。
 */
import { WORDS, places, run } from './sim.js';
import { FREE } from './levels.js';

export const HASH = '#suberu-mise=';
/** 来る順。1人ごとに、こわれた床や箱は元にもどる */
export const FIVE = ['hito', 'baba', 'sumo', 'ko', 'doro'];
/** 出口に着いた（どろぼうの away も、着いたうち） */
export const arrived = (how) => how === 'out' || how === 'away';
export const answers = (signs) => FIVE.map((k) => run({ ...FREE, guests: [k] }, signs).ends[0] ?? 'lost');

const SPOTS = places(FREE);
const KINDS = ['', ...WORDS, ...WORDS.flatMap((a, i) => WORDS.slice(i + 1).map((b) => `${a}+${b}`))];
const ABC = 'bcdfghjkmnpqrstv'; // KINDS と同じ16
const sum = (code) => ABC[[...code].reduce((a, c, i) => a + ABC.indexOf(c) * (i + 1), 7) % 16];
export function toHash(signs) {
  const code = SPOTS.map((k) => ABC[KINDS.indexOf((signs[k] ?? []).join('+'))]).join('');
  return HASH + code + sum(code);
}
/** { signs } か null。看板は、1つの言葉につき2枚まで */
export function fromHash(hash) {
  const h = String(hash ?? '');
  if (!h.startsWith(HASH)) return null;
  const code = h.slice(HASH.length, -1);
  if (code.length !== SPOTS.length || [...code].some((c) => !ABC.includes(c)) || sum(code) !== h.at(-1)) return null;
  const signs = {};
  SPOTS.forEach((k, i) => {
    const words = KINDS[ABC.indexOf(code[i])];
    if (words) signs[k] = words.split('+');
  });
  const all = Object.values(signs).flat();
  if (!all.length || WORDS.some((w) => all.filter((x) => x === w).length > 2)) return null;
  return signs;
}
