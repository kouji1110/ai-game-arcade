/* 1000回の数え方。画面には触らない。 */
import { dice, shuffle } from './table.js';
import { forTop, keyOf, kind, options, table } from './stages.js';
import { THOUSAND } from './thousand.js';

export const proKey = (stage) => keyOf({ t: kind(stage.pro.t), riichi: stage.pro.riichi });
const listOf = (stage, key) => THOUSAND[stage.id].all[key];
/** 1局あたりの点。さいごの局は、1000回のうち優勝した回数 */
export function worthOf(stage, key) {
  const l = listOf(stage, key);
  let n = 0, sum = 0;
  for (let i = 0; i < l.length; i += 2) { n += l[i + 1]; sum += l[i] * l[i + 1]; }
  return Math.round((sum / n) * (forTop(stage) ? 1000 : 100));
}
/** 1000回の結果を、1つずつの並びに（点。さいごの局は 0 か 1） */
export function run(stage, key) {
  const l = listOf(stage, key), out = [];
  for (let i = 0; i < l.length; i += 2) for (let k = 0; k < l[i + 1]; k++) out.push(l[i] * (forTop(stage) ? 1 : 100));
  return shuffle(out, dice([...key].reduce((a, c) => a * 31 + c.charCodeAt(0), 7)));
}
/** 得な順の、一打ぜんぶ */
export const ranking = (stage) => [...(forTop(stage) ? [{ win: true }] : []), ...options(table(stage))].map((o) => ({ ...o, key: keyOf(o), mean: worthOf(stage, keyOf(o)) })).sort((a, b) => b.mean - a.mean);
/** これより小さい差は、1000回では運かもしれない */
export const near = (stage) => (forTop(stage) ? 30 : 250);

/** 自分の一打の判定。one: この1局で、プロより上だったか */
export function verdict(stage, key, one) {
  const all = ranking(stage), pro = proKey(stage), me = worthOf(stage, key), them = worthOf(stage, pro), best = all[0].mean, eps = near(stage), top = me >= best - eps, same = key === pro;
  const even = !same && Math.abs(me - them) < eps, win = same ? top : me >= them + eps || (even && top);
  const head = same ? (top ? '文句を言わないのが正解だった' : 'プロといっしょに、まちがえた')
    : even ? 'どっちでも同じだった' : win ? (top ? '言うだけのことはあった' : '口だけではなかった')
      : one ? '1局だけの天才だった' : '口だけだった';
  // 同じ一打なら、くらべる相手は、ほかの中でいちばん得なもの
  const rival = same ? all.find((o) => o.key.replace('r', '') !== key.replace('r', '')).key : pro;
  return { me, them, best, top, same, win, even, head, rival, place: all.findIndex((o) => o.key === key) + 1, of: all.length };
}
