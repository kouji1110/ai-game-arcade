/* 画面に出る言葉。箱の中で何が起きたかは、logic.js の記録から */
export const GRADE = ['味は おなじ', '無事では ない', 'ちょっと 寄った', 'だいたい 無事', '無事！'];
export const TO = {
  home: { name: 'うち', who: 'うちの人に', say: ['「スプーンで すくって 食べよう」', '「こっちから 食べれば、わからないよ」', '「わあ。お店で 見たのと おなじだ」'] },
  oba: { name: 'おばあちゃんち', who: 'おばあちゃんに', say: ['「おなかに 入れば いっしょ。お茶に しよう」', '「ころがっても、丸太は 丸太だよ」', '「まあ。食べるの、もったいないねえ」'] },
  office: { name: '会社', who: '残業の 3人に', say: ['「1人1こ、ひろって 食べよう」', '「うちの 売り上げの グラフに 似てる」', '「今日いちばんの、いい仕事」'] },
  cat: { name: 'ねこの まつ部屋', who: 'ねこに 見せる', say: ['とけた所を、じっと ねらっている。', 'ペンギンの ほうを、じっと 見ている。', 'ひげが、ぴんと 立った。'] },
  kame: { name: '部長の いる 役場', who: 'カメの 部長に', say: ['気がつくと、いちごが 1つ なくなっていた。', '部長は、いちばん下の段を 見ている。', '部長は、3段とも、長いこと 見ていた。'] },
};
const WHY = { stop: '急に 止まって', start: '急に 歩きだして', turn: '急に まがって', red: '赤信号で 急に 止まって', walk: '人に ぶつかって', sway: 'よっぱらいに ぶつかって', kid: '走る子に ぶつかって', owner: '犬の 飼い主に ぶつかって', dog: '犬に ぶつかって', kanban: '看板に ぶつかって', bike: '自転車に ぶつかって', yuki: '雪だるまに ぶつかって', hachi: '植木ばちに ぶつかって', wall: '道の はしに ぶつかって' };
const NAME = { berry: 'いちご', santa: 'サンタ', star: '星', penguin: 'ペンギン', mush: 'きのこ', scoop: 'アイスの玉', plate: 'チョコの板', cream: '上の段', puffs: '塔の 上', log: '丸太' };
/** 歩いているあいだに、箱からする音 */
export function sound(l) {
  if (l.k === 'slip') return l.what === 'base' ? 'ずっ' : l.what === 'log' ? 'ごろっ' : 'つるっ';
  return { wall: l.size > 30 ? 'べちゃ' : 'ぺた', drop: l.what === 'cream' || l.what === 'puffs' ? 'どさっ' : 'ころん', tip: 'こてん', flat: 'ぷちっ' }[l.k] ?? '';
}
/** 何をしたとき、中で何が起きたか。大きいものから3つ、起きた順に */
export function story(g) {
  const list = [];
  for (const l of g.log) {
    if (l.k === 'bump' || l.k === 'red') continue;
    let e = list.at(-1);
    if (!e || l.t - e.to > 1.3) list.push((e = { why: l.why, y: l.y, t: l.t, to: l.to, w: 0, what: [] }));
    e.to = Math.max(e.to, l.to);
    const [w, text] = l.k === 'tip' ? [9, `${NAME[l.what]}が たおれた`]
      : l.k === 'drop' ? [l.what === 'cream' || l.what === 'puffs' ? 15 : 8, `${NAME[l.what]}が 落ちた`]
        : l.k === 'flat' ? [8, `${NAME[l.what]}が つぶれた`]
          : l.k === 'wall' ? [5 + l.size * 0.1, `${l.size > 30 ? 'かべに べちゃ' : 'かべに ぺた'}`]
            : [Math.min(4, l.size * 0.05) + (l.what === 'log' ? 2 : 0), l.what === 'log' ? '丸太が ころがった' : l.what === 'base' ? 'ケーキが ずれた' : `${NAME[l.what]}が ずれた`];
    if (!e.what.some((q) => q[1] === text)) e.what.push([w, text]);
    e.w += w;
  }
  const top = [...list].sort((a, b) => b.w - a.w).slice(0, 3).filter((e) => e.w > 0.8).sort((a, b) => a.t - b.t);
  return top.map((e) => ({ y: e.y, why: WHY[e.why] ?? '歩きだして', what: e.what.sort((a, b) => b[0] - a[0]).slice(0, 2).map((q) => q[1]).join('、') }));
}
