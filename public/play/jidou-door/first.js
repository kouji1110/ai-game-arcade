'use strict';
/* はじめての勤務先では、決まりを先に読ませず、来た相手のそばで1回ずつ言う（言葉は places.js の hints）。
 * いちばんはじめのお客さんだけは、開くまでドアの前で待っている。その人が入るまで、時計は動かない。
 * 言っていないことは jidou-door:todo に残る。前に決まりを読んだ勤務先（jidou-door:rules）では、何も言わない。 */

let todo = []; // この勤務先で、まだ言っていないこと
let guide = null; // いま言っている相手 { e, key, left }
let note = null; // 点や温度のところに出す1行 { text, at, left }
let byKey = false; // キーボードで遊んでいる

function learn() {
  const seen = load('rules', []);
  const all = load('todo', {});
  if (!seen.includes(place.id)) {
    save('rules', [...seen, place.id]);
    all[place.id] = [...Object.keys(place.hints), 'waste', ...(place.id === 'mart' || place.bumpWord ? ['bump'] : [])];
    save('todo', all);
  }
  todo = all[place.id] || [];
}
function told(key) {
  todo = todo.filter((k) => k !== key);
  save('todo', { ...load('todo', {}), [place.id]: todo });
}
const hintKey = (e) => (e.lost ? 'lost' : e.kind);

/* 来た人に、しるしを付ける */
function meetFirst(kind, e) {
  if (place.id !== 'mart') return;
  if (kind === 'enter' && todo.includes('enter')) e.patient = true;
  if (kind === 'pass' && todo.includes('pass')) e.feint = false; // はじめて見る通りすがりの人は、ドアを見ない
}
const isWaiting = () => entities.some((e) => e.patient && !e.crossed);

function updateHints(dt) {
  if (note && (note.left -= dt) <= 0) note = null;
  if (!note && bumps && todo.includes('bump')) {
    told('bump');
    note = { text: `3人${place.bumpWord ? 'しめ出す' : 'ぶつける'}と、そこで終わり`, at: 'bump', left: 3.4 };
  }
  if (!note && waste > 1.2 && todo.includes('waste')) {
    told('waste');
    note = { text: place.waste, at: 'gauge', left: 3.4 };
  }
  for (const e of entities) {
    if (!e.patient || !e.crossed) continue;
    e.patient = false;
    told('enter');
  }
  if (guide && (guide.e.dead || guide.e.crossed || guide.e.woke || (guide.left -= dt) <= 0)) guide = null;
  if (guide) return;
  const e = entities.find((q) => todo.includes(hintKey(q)) && !q.crossed && !q.woke && !(q.wait > 0) && (q.kind !== 'called' || q.line) && (q.kind !== 'enter' || q.patient) && q.x > 24 && q.x < W - 24);
  if (!e) return;
  guide = { e, key: hintKey(e), left: e.patient ? Infinity : 4 };
  if (!e.patient) told(guide.key);
}

/** いま言う1行。{ text, x, y（画面の論理座標）, under, hand } */
function tip() {
  if (state !== 'playing') return null;
  if (note) return { text: note.text, under: true, ...(note.at === 'bump' ? { x: W - 74, y: 84 } : { x: 240, y: 74 }) };
  if (!guide) return null;
  const { e, key } = guide;
  const under = e.y > DOOR_Y;
  const where = { x: e.x, y: e.y + OY + (under ? 1 : -1) * (TALL ? 46 : 38), under };
  if (!e.patient) return { ...where, text: place.hints[key] };
  if (e.idx < 2 || e.y > 545) return { ...where, text: place.hints.enter };
  if (holding) return { ...where, text: '通るまで、そのまま' };
  return { ...where, text: byKey ? 'スペースキーを押して、開ける' : '押しているあいだ、開く', hand: !byKey };
}
const HAND = 'M-6.5 7a6.5 6.5 0 0 1 13 0v15a5.4 5.4 0 0 1 10.6 1a5.2 5.2 0 0 1 10 2.4a4.8 4.8 0 0 1 8.9 3.2V42c0 11-7.5 17.5-18.5 17.5H9c-8.5 0-13-4-17-10.5L-17.6 35c-3-5.4 3.4-9.8 7.3-5.6l3.8 4z';
/* ドアを、押したままにする手 */
function drawHand(g) {
  const k = 1 / (scale / (window.devicePixelRatio || 1)); // 画面の1px
  const u = (performance.now() / 2400) % 1;
  const down = Math.max(0, Math.min(1, (u - 0.12) * 9, (0.96 - u) * 12));
  g.save();
  g.translate(DOOR_X + 78, DOOR_Y + OY + 8);
  g.scale(k, k);
  g.strokeStyle = '#ffe500';
  g.lineWidth = 4;
  g.globalAlpha = down;
  g.beginPath();
  g.arc(0, 0, 13 + 9 * Math.max(0, u - 0.2), 0, Math.PI * 2);
  g.stroke();
  g.globalAlpha = 1;
  g.translate(9 * (1 - down), 13 * (1 - down));
  g.rotate(-0.42);
  const p = new Path2D(HAND);
  g.lineWidth = 3;
  g.lineJoin = 'round';
  g.strokeStyle = '#0f1014';
  g.fillStyle = '#fff';
  g.fill(p);
  g.stroke(p);
  g.restore();
}
function drawTip() {
  const el = document.getElementById('tip');
  const q = tip();
  const text = q ? q.text : '';
  if (el.textContent !== text) {
    el.textContent = text;
    if (text) document.getElementById('live').textContent = text;
  }
  if (!q) return;
  if (guide && !note) {
    ctx.strokeStyle = '#ffe500';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(guide.e.x, guide.e.y + OY, (TALL ? 36 : 30) + Math.sin(performance.now() / 160) * 3, 0, Math.PI * 2);
    ctx.stroke();
  }
  if (q.hand) drawHand(ctx);
  const dpr = window.devicePixelRatio || 1;
  const half = el.offsetWidth / 2 + 8;
  const x = (q.x * scale + offsetX) / dpr;
  const left = Math.max(half, Math.min(window.innerWidth - half, x));
  const y = (q.y * scale + offsetY) / dpr + (q.under ? 9 : -9 - el.offsetHeight);
  el.classList.toggle('under', q.under);
  el.style.setProperty('--tail', Math.max(26 - half, Math.min(half - 26, x - left)) + 'px');
  el.style.transform = `translate(${Math.round(left)}px, ${Math.round(y)}px) translateX(-50%)`;
}
