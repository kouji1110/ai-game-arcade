/*
 * 同じ札の順で、AIが詰めた重箱。見えているのは遊ぶ人と同じ（いまの札・つぎの札・取り皿）で、先の札は知らない。
 * 1手ごとに、置ける所ぜんぶを「その列がこれから何点になりそうか」でくらべて、いちばんよい所に置く。
 * judge は game.js の evalLine、lines は LINES。
 */
'use strict';

/** 途中の列の見こみ: 残りの札で作れる点の、上のほうの平均に、来ないかもしれないぶんを引いたもの。 */
function jubakoHope(line, board, rest, judge) {
  const own = line.map((i) => board[i]).filter(Boolean);
  const left = 4 - own.length;
  if (left === 0) return judge(own).total;
  if (left === 4) return 0;
  if (left === 3) return 6;
  const can = [];
  if (left === 1) for (const a of rest) can.push(judge([...own, a]).total);
  else for (let i = 0; i < rest.length; i++) for (let k = i + 1; k < rest.length; k++) can.push(judge([...own, rest[i], rest[k]]).total);
  can.sort((a, b) => b - a);
  const n = Math.max(1, Math.ceil(can.length * (left === 1 ? 0.3 : 0.1)));
  let sum = 0;
  for (let i = 0; i < n; i++) sum += can[i];
  return (left === 1 ? 0.75 : 0.55) * (sum / n);
}

/** deck を頭から引いて16マスうめる。返すのは { board, total }。 */
function jubakoAi(deck, lines, judge) {
  const board = Array(16).fill(null);
  let at = 0;
  let cur = deck[at++];
  let hold = null;
  for (let placed = 0; placed < 16; placed++) {
    const rest = deck.filter((c) => c !== cur && c !== hold && !board.includes(c));
    const now = lines.map((l) => jubakoHope(l, board, rest, judge));
    let best = null;
    for (const swap of [false, true]) {
      const card = swap ? hold || deck[at] : cur;
      for (let cell = 0; cell < 16; cell++) {
        if (board[cell]) continue;
        const then = board.slice();
        then[cell] = card;
        let v = swap ? -0.5 : 0;
        for (const li of [cell >> 2, 4 + (cell & 3)]) v += jubakoHope(lines[li], then, rest, judge) - now[li];
        if (!best || v > best.v) best = { v, cell, swap };
      }
    }
    if (best.swap) {
      if (hold) [cur, hold] = [hold, cur];
      else [cur, hold] = [deck[at++], cur];
    }
    board[best.cell] = cur;
    cur = deck[at++];
  }
  return { board, total: lines.reduce((s, l) => s + judge(l.map((i) => board[i])).total, 0) };
}
