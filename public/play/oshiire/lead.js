/*
 * 押し入れにしまう: はじめての人への手びき。
 * 3つだけの小さな押し入れを、本番と同じ画面で先に出し、いま押す所を指でさす。
 * どんな置き方をしても、そこから先の手を実際に調べてさすので、言うとおりにしなくてもよい。
 * index.html の変数（P・board・sel・L など）をそのまま使う。
 */
'use strict';

/** 3×3 の押し入れ。四角・2つ・3つ。1回は回さないと入らない。 */
function oshiireFirst() {
  const box = [[0, 0], [1, 0], [0, 1], [1, 1]];
  const two = [[0, 0], [1, 0]];
  const bar = [[0, 0], [1, 0], [2, 0]];
  const pieces = [box, two, bar].map((shape, id) => ({ id, shape, solution: shape }));
  return { level: 0, seed: 0, code: '', w: 3, h: 3, pieces, order: [0, 1, 2], tray: [0, 1, 2], hooks: 0 };
}

const oshiireLead = { key: '', next: null, at: 0, told: {} };

/** つぎの一手。drop＝影の所へ落とす、aim＝影をそこへ動かす、turn＝回す、undo＝もどす。 */
function oshiireNext() {
  const rest = tray.filter((id) => id !== sel).map((id) => ({ id, shape: shapes[id] }));
  const goodAt = (shape, x) => {
    const y = G.dropY(board, shape, x);
    if (y === null) return null;
    const b = { w: board.w, h: board.h, cells: board.cells.slice() };
    G.place(b, shape, x, y, sel);
    return G.solve(b, rest) ? { x, y } : null;
  };
  const best = (shape) => {
    let found = null;
    for (let x = 0; x + G.width(shape) <= P.w; x++) {
      const g = goodAt(shape, x);
      if (g && (!found || Math.abs(x - cursorX) < Math.abs(found.x - cursorX))) found = g;
    }
    return found;
  };
  const shape = shapes[sel];
  const now = best(shape);
  if (now) return { kind: now.x === cursorX ? 'drop' : 'aim', ...now, shape };
  let s = shape;
  for (let k = 0; k < 3; k++) {
    s = G.rotate(s);
    if (best(s)) return { kind: 'turn' };
  }
  return { kind: 'undo' };
}

const OSHIIRE_WORDS = {
  drop: { touch: 'さわると、落ちる', mouse: 'クリックで、落とす', keys: '↓ で、落とす' },
  aim: { touch: 'ここをさわる', mouse: 'ここで、クリック', keys: '← → で、ここへ' },
  turn: { touch: '回すと、入る', mouse: '回すと、入る', keys: '↑ で回すと、入る' },
  undo: { touch: 'もどせます', mouse: 'もどせます', keys: 'Z で、もどせます' },
};

/** 指。先が (x, y)。 */
function oshiireHand(x, y, now, calm) {
  const u = calm ? 0.5 : (now / 1150) % 1;
  const down = u > 0.4 && u < 0.72;
  const k = (TALL ? 2.5 : 2) * (down ? 0.96 : 1);
  ctx.save();
  ctx.translate(x, y + (down ? 0 : 16));
  ctx.scale(k, k);
  if (down) {
    ctx.strokeStyle = '#0f1014';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 10, 0, 7);
    ctx.stroke();
  }
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#0f1014';
  ctx.lineWidth = 3.4;
  ctx.beginPath();
  ctx.roundRect(-3.6, 0, 7.2, 18, 3.6);
  ctx.roundRect(-8.4, 11.5, 16.8, 14.5, 5.4);
  ctx.stroke();
  ctx.fill();
  ctx.restore();
}
/** 黒い札の1行。まんなかが (x, y)。 */
function oshiireWord(s, x, y) {
  const size = TALL ? 27 : 22;
  ctx.font = '800 ' + size + 'px ' + SANS;
  const w = ctx.measureText(s).width + size * 1.5;
  const cx = Math.max(w / 2 + 8, Math.min(W - w / 2 - 8, x));
  rrect(cx - w / 2, y - size, w, size * 2, size, C.ink);
  text(s, cx, y + 1, size, C.onInk, 'center', SANS, '800');
}

/** 毎こま。押し入れと荷物の上に重ねて描く。 */
function drawOshiireLead(now) {
  if (mode !== 'first' || screen !== 'play' || sel === null || press) return;
  const key = [placed.length, sel, cursorX, G.shapeKey(shapes[sel])].join('/');
  if (key !== oshiireLead.key) {
    const next = oshiireNext();
    // はじめて要るものは、すぐに。もう知っているものは、少し迷ってから
    const known = oshiireLead.told[next.kind] && !(next.kind === 'drop' && oshiireLead.next && oshiireLead.next.kind === 'aim');
    Object.assign(oshiireLead, { key, next, at: now + (known ? 2200 : 260) });
    const line = OSHIIRE_WORDS[next.kind][touched];
    if (!known) document.getElementById('live').textContent = (placed.length ? '' : '荷物3つを、すきまなくしまいます。') + line;
  }
  if (now < oshiireLead.at) return;
  const { next } = oshiireLead;
  const words = OSHIIRE_WORDS[next.kind][touched];
  oshiireLead.told[next.kind] = true;
  const hand = touched !== 'keys';
  if (next.kind === 'turn' || next.kind === 'undo') {
    const b = next.kind === 'turn' ? { x: 312, y: L.btnY, h: L.btnH || 64 } : { x: (W - (TALL ? 564 : 548)) / 2 + 66, y: 70, h: L.hbH || 52 };
    const up = next.kind === 'turn';
    if (hand) oshiireHand(b.x + (up ? 50 : 40), b.y + b.h * (up ? 0.12 : 0.55), now, oshiireCalm);
    oshiireWord(words, up || !hand ? b.x : b.x + (TALL ? 176 : 150), up ? b.y - 34 : b.y + b.h + 34);
    return;
  }
  const { cell, left, bottom } = L;
  const x = left + (next.x + G.width(next.shape) / 2) * cell;
  const y = bottom - (next.y + G.height(next.shape) / 2) * cell;
  if (next.kind === 'aim') ghost(next.shape, left + next.x * cell, bottom - next.y * cell, cell, C.ink, true);
  if (hand) oshiireHand(x, y, now, oshiireCalm);
  const top = bottom - (next.y + G.height(next.shape)) * cell;
  oshiireWord(words, x, Math.max(L.top + 30, top - (TALL ? 34 : 28)));
}
const oshiireCalm = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
