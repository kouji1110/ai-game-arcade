/*
 * まだうまっていない列が、このあと何になれるか。
 * cards はその列の札（1〜4枚）、rest はほかの列に置いていない札ぜんぶ、judge は index.html の evalLine。
 * いちばん点の高い役を返す。rest の札が、ほんとうに来るとはかぎらない。
 */
'use strict';

function jubakoNerai(cards, rest, judge) {
  const left = 4 - cards.length;
  if (left > 2) return { left, name: '', pts: 0 };
  let best = { pts: -1 };
  const look = (four) => {
    const r = judge(four);
    const pts = left ? r.pts || r.bonus : r.total; // これから先のぶんは、得点表に書いてある点で
    if (pts > best.pts) best = { name: r.pts ? r.name : r.bonus ? '四色' : r.name, pts };
  };
  if (left === 0) look(cards);
  if (left === 1) for (const a of rest) look([...cards, a]);
  if (left === 2) for (let i = 0; i < rest.length; i++) for (let k = i + 1; k < rest.length; k++) look([...cards, rest[i], rest[k]]);
  return { left, ...best };
}
