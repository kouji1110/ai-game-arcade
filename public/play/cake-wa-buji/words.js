/* 画面に出る言葉。箱の中で何が起きたかは、logic.js の記録から */
import { worst } from './logic.js';
export const GRADE = ['味は おなじ', '無事では ない', 'ちょっと 寄った', 'だいたい 無事', '無事！'];
export const TO = {
  home: { name: 'うち', who: 'うちの人に', say: ['「スプーンで すくって 食べよう」', '「こっちから 食べれば、わからないよ」', '「わあ。お店で 見たのと おなじだ」'] },
  oba: { name: 'おばあちゃんち', who: 'おばあちゃんに', say: ['「おなかに 入れば いっしょ。お茶に しよう」', '「ころがっても、丸太は 丸太だよ」', '「まあ。食べるの、もったいないねえ」'] },
  office: { name: '会社', who: '残業の 3人に', say: ['「1人1こ、ひろって 食べよう」', '「うちの 売り上げの グラフに 似てる」', '「今日いちばんの、いい仕事」'] },
  cat: { name: 'ねこの まつ部屋', who: 'ねこに 見せる', say: ['とけた所を、じっと ねらっている。', 'ペンギンの ほうを、じっと 見ている。', 'ひげが、ぴんと 立った。'] },
  kame: { name: '部長の いる 役場', who: 'カメの 部長に', say: ['気がつくと、いちごが 1つ なくなっていた。', '部長は、いちばん下の段を 見ている。', '部長は、3段とも、長いこと 見ていた。'] },
};
const WHEN = { stop: '急に 止まったとき', signal: '信号の前で、急に 止まったとき', red: '赤信号で、急に 止まったとき', start: '急に 歩きだしたとき', rush: '急に 足を はやめたとき', turn: '急に まがったとき', ice: 'こおった所を 歩いたとき', walk: '歩いている とちゅう', wall: '道の はしに ぶつかったとき', sway: 'よっぱらいに ぶつかったとき', kid: '走る子に ぶつかったとき', owner: '犬の 飼い主に ぶつかったとき', dog: '犬に ぶつかったとき', kanban: '看板に ぶつかったとき', bike: '自転車に ぶつかったとき', yuki: '雪だるまに ぶつかったとき', hachi: '植木ばちに ぶつかったとき', person: '人に ぶつかったとき' };
const NAME = { berry: 'いちご', santa: 'サンタ', star: '星', penguin: 'ペンギン', mush: 'きのこ', scoop: 'アイスの玉', plate: 'チョコの板', cream: '上の段', puffs: '塔の 上', log: '丸太' };
/** 歩いているあいだに、箱からする音 */
export function sound(l) {
  if (l.k === 'slip') return l.what === 'base' ? 'ずっ' : l.what === 'log' ? 'ごろっ' : 'つるっ';
  return { wall: l.size > 30 ? 'べちゃ' : 'ぺた', drop: l.what === 'cream' || l.what === 'puffs' ? 'どさっ' : 'ころん', tip: 'こてん', flat: 'ぷちっ' }[l.k] ?? '';
}
function happened(l) {
  if (l.k === 'tip') return [9, `${NAME[l.what]}が たおれた`];
  if (l.k === 'drop') return [l.what === 'cream' || l.what === 'puffs' ? 15 : 8, `${NAME[l.what]}が 落ちた`];
  if (l.k === 'flat') return [8, `${NAME[l.what]}が つぶれた`];
  if (l.k === 'wall') return [5 + l.size * 0.1, l.size > 30 ? 'かべに べちゃ' : 'かべに ぺた'];
  return [Math.min(4, l.size * 0.05) + (l.what === 'log' ? 2 : 0), l.what === 'log' ? '丸太が ころがった' : l.what === 'base' ? 'ケーキが ずれた' : `${NAME[l.what]}が ずれた`];
}
/** いちばん こわした瞬間を、短い1文に。y は 道のりの どこか（なければ null） */
export function moment(g, score) {
  const s = worst(g);
  const warm = g.warm * 18;
  if (warm > 1 && warm > (s?.harm ?? 0)) return { y: null, why: 'warm', text: '保冷剤が 切れて、とけた', what: '' };
  // ぶつかっても 平気だったときは、なぜかを言う: 力は、腕のたわみのぶん おくれて届く（logic.js の GIVE）
  if (g.bumps > 0 && (score >= 97 || !s)) return { y: null, why: null, text: `${g.bumps}回 ぶつかったのに、中は 無事`, what: '腕が たわんで、力を 受けとめた' };
  if (score >= 97 || !s) return { y: null, why: null, text: '箱の中は、ほとんど 動かなかった', what: '' };
  const what = [];
  for (const l of g.log) {
    if (l.k === 'bump' || l.k === 'red' || l.to < s.t - 0.1 || l.t > s.to + 0.1) continue;
    const e = happened(l);
    if (!what.some((q) => q[1] === e[1])) what.push(e);
  }
  return { y: s.y, why: s.why, text: WHEN[s.why] ?? WHEN.walk, what: what.sort((a, b) => b[0] - a[0]).slice(0, 2).map((q) => q[1]).join('、') };
}
