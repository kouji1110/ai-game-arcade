/* テレビの中の人と部屋。どの絵も 400×300。k=0,1 の2こまで動き、c=見つかった（こちらを見て止まる） */
const r = (x, y, w, h, f, q = 0, more = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${q}" fill="${f}" ${more}/>`;
const o = (x, y, a, f, b = a) => `<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${f}"/>`;
const p = (d, f, more = '') => `<path d="${d}" fill="${f}" ${more}/>`;
const l = (d, s, w = 3) => `<path d="${d}" fill="none" stroke="${s}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const g = (x, y, inner, deg = 0, s = 1) => `<g transform="translate(${x} ${y}) rotate(${deg}) scale(${s})">${inner}</g>`;
const INK = '#2a1f2d';
const CREAM = '#fff1cf';

/* ---- 人。1人ずつ、頭の形も鼻もちがう ---- */
const collar = (c) => l('M-13 -3L6 34M13 -3L-3 18', c, 7);
/** 浪人のかつら（まげ） */
const WIG = 'M-23 -28Q-30 -68 -10 -70L-6 -76Q-14 -96 2 -94Q14 -92 6 -76L10 -70Q30 -68 23 -28L18 -52Q8 -62 0 -54Q-8 -62 -18 -52Z';
const WHO = {
  nabe: { skin: '#eab58a', top: '#fbf4e2', leg: '#5b6c8c', eye: [8, -38], head: (s) => o(0, -36, 20, s, 26) + p('M-20 -52Q-34 -60 -28 -76Q-18 -90 -4 -82Q8 -94 20 -82Q34 -72 20 -52Z', '#fffdf4') + r(-20, -58, 40, 9, '#e9dfc4', 2), nose: p('M-3 -36L5 -30H-4Z', '#cf8f63') + l('M-13 -25Q-6 -30 0 -25Q6 -30 13 -25', '#6a4630', 5) },
  jo: { skin: '#f3c9a0', top: '#e2573d', leg: '#2f5f5b', eye: [10, -33], head: (s) => o(0, -32, 24, s, 21) + p('M-25 -36Q-22 -62 0 -62Q22 -62 25 -36Q0 -50 -25 -36Z', '#f4b62e') + p('M22 -44l15 -5l-2 14Z', '#f4b62e'), nose: o(0, -28, 3, '#d9966a') + o(-15, -25, 1.6, '#d08a5e') + o(-11, -22, 1.6, '#d08a5e') + o(15, -25, 1.6, '#d08a5e') },
  kumo: { skin: '#d99a6c', top: '#f2c230', leg: '#6d3d63', eye: [8, -42], head: (s) => p('M-24 -14V-56Q-24 -76 0 -76Q24 -76 24 -56V-14Z', INK) + r(-16, -66, 32, 56, s, 14) + p('M-18 -52Q0 -58 18 -70Q10 -78 -6 -75Q-18 -70 -18 -52Z', INK), nose: l('M0 -38V-29H4', '#a8663e', 2.6), over: `<circle cx="-8" cy="-42" r="8.5" fill="none" stroke="#e2573d" stroke-width="2.6"/><circle cx="8" cy="-42" r="8.5" fill="none" stroke="#e2573d" stroke-width="2.6"/>` },
  ame: { skin: '#f0c49c', top: '#3c7fb0', leg: '#30435c', eye: [9, -36], head: (s) => r(-21, -56, 42, 44, s, 7) + r(-21, -20, 42, 9, '#cfa382', 5) + p('M-23 -48V-58Q-22 -68 0 -68Q22 -68 23 -58V-48Z', '#1f4668') + r(-34, -52, 36, 6, '#1f4668', 3), nose: r(-4, -34, 8, 7, '#d99c70', 3) },
  news: { skin: '#e2ab82', top: '#34507c', leg: '#f2a7a0', eye: [9, -40], head: (s) => p('M-22 -62H22L20 -28L9 -11H-9L-20 -28Z', s) + p('M-24 -42V-62Q-20 -80 8 -76Q26 -74 24 -42L18 -58Q0 -56 -10 -66Q-12 -56 -19 -54Z', '#4b2f2a'), nose: p('M0 -40L6 -27H-2Z', '#c5865c'), over: p('M-9 0L0 12L9 0V-6H-9Z', '#fff') + p('M-4 6H4L6 36L0 42L-6 36Z', '#e2573d') },
  taka: { skin: '#eebd92', top: '#e2573d', leg: '#e2573d', eye: [6, -56], head: (s) => r(-7, -32, 14, 36, s) + p('M0 -84Q17 -80 15 -54Q12 -36 0 -36Q-12 -36 -15 -54Q-17 -80 0 -84Z', s) + p('M-15 -62Q-14 -90 0 -90Q14 -90 15 -62Q8 -74 -4 -72Q-10 -70 -15 -62Z', '#3a2a3a') + r(-16, -70, 32, 6, '#fff'), nose: p('M-2 -54h4v8h-4Z', '#cf9264'), up: -18 },
  hira: { skin: '#c98a5f', top: '#3f8f8a', leg: '#3f8f8a', eye: [13, -30], head: (s) => o(0, -28, 32, s, 20) + p('M-32 -32Q-26 -56 0 -54Q26 -56 32 -32Q14 -44 0 -42Q-14 -44 -32 -32Z', '#2a1f2d') + r(-31, -42, 62, 6, '#fff'), nose: o(0, -25, 5, '#a86a42', 3.5) },
  ko: { skin: '#f7d2ac', top: '#f2c230', leg: '#f2c230', eye: [7, -26], head: (s) => o(0, -26, 18, s) + p('M-18 -30Q-14 -46 0 -45Q14 -46 18 -30Q0 -38 -18 -30Z', '#7a4a2c') + l('M0 -44Q2 -54 9 -54', '#7a4a2c', 4), nose: o(0, -21, 2, '#dfa077') },
  ani: { skin: '#f7d2ac', top: '#8bb7c9', leg: '#e2573d', eye: [7, -26], head: (s) => o(0, -26, 19, s, 17) + p('M-19 -28Q-18 -46 0 -45Q18 -46 19 -28Q8 -36 -19 -28Z', '#7a4a2c'), nose: o(0, -21, 2.4, '#dfa077') },
  piano: { skin: '#dba27a', top: '#4a3550', leg: '#4a3550', eye: [8, -42], head: (s) => o(0, -42, 21, s, 22) + p('M-22 -40Q-26 -8 0 -4Q26 -8 22 -40Q16 -26 0 -28Q-16 -26 -22 -40Z', '#c9c3c0') + o(-22, -44, 6, '#c9c3c0', 9) + o(22, -44, 6, '#c9c3c0', 9), nose: o(0, -34, 5, '#c07f55', 6) },
  /* 時代劇の人たち。目の形も自分のもの（look） */
  ronin: { skin: '#f0c090', top: '#3f8f8a', leg: '#6d3d63', eye: [9, -38], look: (x, y) => l(`M${x - 6} ${y - 2}H${x + 6}`, INK, 3) + o(x, y + 1.5, 2.4, INK), head: (s) => p('M-20 -58H20L17 -26L4 -10H-4L-17 -26Z', s) + p(WIG, '#17131f') + l('M-4 -77H4', '#e2573d', 4), nose: l('M1 -37L5 -26L-1 -25', '#b97a50', 2.6), body: () => collar('#fff1cf') + r(-27, 52, 54, 13, '#2a1f2d', 3) },
  teki: { skin: '#d8946a', top: '#d9a441', leg: '#452843', eye: [11, -34], look: (x, y) => o(x, y, 4.6, '#fff', 3.4) + o(x, y, 1.8, INK) + l(x < 0 ? `M${x - 8} ${y - 13}L${x + 7} ${y - 6}` : `M${x + 8} ${y - 13}L${x - 7} ${y - 6}`, INK, 4.5), head: (s) => r(-28, -54, 56, 44, s, 13) + p('M-29 -30Q-34 -66 0 -66Q34 -66 29 -30L22 -50Q0 -44 -22 -50Z', '#2a1f2d') + l('M14 -28l9 9M22 -28l-7 9', '#a5543a', 2), nose: p('M-7 -32Q-6 -22 0 -23Q6 -22 7 -32L0 -28Z', '#a86a48'), body: () => collar('#e2573d') + r(-27, 52, 54, 13, '#8c2f2f', 3) },
  kirare: { skin: '#f3cfae', top: '#8c5a7e', leg: '#30435c', eye: [8, -34], look: (x, y) => o(x, y, 4, INK, 4) + o(x + 1.4, y - 1.4, 1.3, '#fff'), head: (s) => p('M0 -62Q19 -60 21 -34Q22 -8 0 -8Q-22 -8 -21 -34Q-19 -60 0 -62Z', s) + p('M-21 -40Q-22 -66 0 -64Q22 -66 21 -40Q12 -54 6 -50L2 -58L-4 -49Q-14 -54 -21 -40Z', '#4b2f2a') + o(0, -68, 7, '#4b2f2a', 6), nose: o(0, -27, 4.5, '#e58f7a', 3.6), body: () => collar('#f4dcae') },
  umamae: { skin: '#f3c9a0', top: '#f4dcae', leg: '#a8683a', eye: [9, -36], look: (x, y) => o(x, y, 3, INK, 5), head: (s) => o(0, -34, 23, s, 23) + p('M-26 -16Q-32 -62 0 -62Q32 -62 26 -16L19 -18V-44Q0 -40 -19 -44V-18Z', '#2a1f2d'), nose: l('M-2 -30Q2 -27 4 -31', '#c5865c', 2.6) },
  umaato: { skin: '#e2ab82', top: '#8bb7c9', leg: '#a8683a', eye: [8, -34], look: (x, y) => l(`M${x - 4} ${y + 1}Q${x} ${y - 4} ${x + 4} ${y + 1}`, INK, 2.8), head: (s) => o(0, -34, 22, s, 27) + o(-21, -40, 6, '#e9e4dd', 11) + o(21, -40, 6, '#e9e4dd', 11) + l('M-6 -58Q0 -68 7 -61', '#e9e4dd', 3), nose: o(0, -27, 6, '#c98a62', 4.5) + l('M-13 -19Q-6 -25 0 -19Q6 -25 13 -19', '#e9e4dd', 5) },
  yuki: { skin: '#dba27a', top: '#34507c', leg: '#30435c', eye: [10, -30], look: (x, y) => o(x, y, 6, '#fff', 6) + o(x, y + 2, 2.6, INK), head: (s) => p('M-14 -54Q0 -62 14 -54L27 -24Q30 -8 0 -8Q-30 -8 -27 -24Z', s) + p('M-17 -48Q0 -68 17 -48L20 -42H-20Z', '#e2573d') + o(17, -52, 6, '#e2573d'), nose: l('M0 -26v4', '#a86a42', 5), body: () => collar('#fff1cf') },
};
function eyes(kind, [dx, y], look) {
  if (look && (kind === 'air' || kind === 'side' || kind === 'see')) return [-dx, dx].map((x) => (kind === 'see' ? o(x, y, 6.6, '#fff', 7.4) + o(x, y, 2.6, INK, 3) + l(`M${x - 5} ${y - 13}Q${x} ${y - 16} ${x + 5} ${y - 13}`, INK, 2.4) : look(x + (kind === 'side' ? 2 : 0), y))).join('');
  if (kind === 'see') return [-dx, dx].map((x) => o(x, y, 6.6, '#fff', 7.4) + o(x, y, 2.6, INK, 3) + l(`M${x - 5} ${y - 13}Q${x} ${y - 16} ${x + 5} ${y - 13}`, INK, 2.4)).join('');
  if (kind === 'air') return [-dx, dx].map((x) => l(`M${x - 4.5} ${y + 1.5}Q${x} ${y - 6} ${x + 4.5} ${y + 1.5}`, INK, 3)).join('');
  if (kind === 'shut') return [-dx, dx].map((x) => l(`M${x - 4.5} ${y}Q${x} ${y + 4.5} ${x + 4.5} ${y}`, INK, 2.8)).join('');
  if (kind === 'side') return [-dx, dx].map((x) => o(x + 2, y + 1, 2.7, INK, 3.4)).join('');
  if (kind === 'dark') return [-dx, dx].map((x) => o(x, y, 7, '#17131f', 6)).join('') + l(`M${-dx + 6} ${y - 2}H${dx - 6}`, '#17131f', 3);
  return [-dx, dx].map((x) => o(x, y + 2, 2.7, INK, 3.4)).join('');
}
const MOUTH = { air: (y) => p(`M-7 ${y}H7Q5 ${y + 9} 0 ${y + 9}Q-5 ${y + 9} -7 ${y}Z`, '#8c2f2f'), flat: (y) => l(`M-4 ${y + 2}H4`, INK, 2.4), oh: (y) => o(0, y + 3, 3.4, '#8c2f2f', 4.2), full: () => '' };
/** 肩が (x, y)。腕は肩から [ひじx, ひじy, 手x, 手y]、脚は腰から同じように */
export function man(who, x, y, { eye = 'air', mouth = eye === 'see' ? 'oh' : eye === 'air' ? 'air' : 'flat', L = [-10, 30, -8, 58], R = [10, 30, 8, 58], legs = null, deg = 0, s = 1, nod = 0, legC = null, top = null, hold = '' } = {}) {
  const w = WHO[who];
  const up = who === 'taka' ? w.eye[1] + 14 : w.eye[1] + 18;
  const c = top ?? w.top;
  const arm = (side, [ex, ey, hx, hy]) => l(`M${side * 21} 9L${side * 21 + ex} ${9 + ey}L${side * 21 + hx} ${9 + hy}`, c, 14) + o(side * 21 + hx, 9 + hy, 7.6, w.skin);
  const leg = legs ? [0, 1].map((i) => { const [kx, ky, fx, fy] = legs[i]; const sx = i ? 11 : -11; return l(`M${sx} 70L${sx + kx} ${70 + ky}L${sx + fx} ${70 + fy}`, legC ?? w.leg, 17) + p(`M${sx + fx - 9} ${70 + fy + 9}h${i ? 24 : -8}q0 -13 -13 -14h${i ? -11 : 8}Z`, 'none'); }).join('') : '';
  const cheeks = mouth === 'full' ? o(-15, up - 4, 8, w.skin, 7) + o(15, up - 4, 8, w.skin, 7) + l(`M-3 ${up}Q0 ${up + 3} 3 ${up}`, INK, 2.4) : '';
  const face = g(0, 0, (who === 'taka' ? '' : r(-7, -16, 14, 20, w.skin)) + w.head(w.skin) + cheeks + w.nose + eyes(eye, w.eye, w.look) + (who === 'nabe' && mouth === 'air' ? '' : MOUTH[mouth](up - 2)) + (w.over && who === 'kumo' ? w.over : ''), nod);
  return g(x, y, leg + p(`M-28 6Q-28 -4 -14 -5H14Q28 -4 28 6L25 ${legs ? 76 : 94}H-25Z`, c) + (who === 'news' ? w.over : '') + (w.body ? w.body() : '') + (who === 'nabe' ? l('M-6 22v1M-6 40v1M8 22v1M8 40v1', '#c9b98e', 5) : '') + face + arm(-1, L) + arm(1, R) + hold, deg, s);
}
const sweat = (x, y) => p(`M${x} ${y}q-6 9 0 12q7 -3 0 -12Z`, '#9fd8ef');
export const zz = (x, y, k) => `<g fill="none" stroke="${CREAM}" stroke-width="3.4" stroke-linejoin="round" transform="translate(${x} ${y - k * 5})"><path d="M0 0h10l-10 12h10"/><path d="M16 -18h14l-14 16h14"/></g>`;
export const cat = (x, y, c, s = 1) => g(x, y, p('M-22 0Q-26 -24 -14 -26L-14 -38L-5 -30H5L14 -38L14 -26Q26 -24 22 0Z', '#f4a13a') + eyes(c ? 'see' : 'shut', [7, -20]) + p('M-3 -14h6l-3 4Z', '#8c2f2f') + l('M-6 -34v5M0 -31v4M6 -34v5', '#c4701c', 2.6), 0, s);
const text = (x, y, size, t, f = INK, more = '') => `<text x="${x}" y="${y}" font-size="${size}" fill="${f}" text-anchor="middle" font-family="Telop, sans-serif" font-weight="700" ${more}>${t}</text>`;

/* ---- 三分で肉じゃが ---- */
const sunny = r(-58, -46, 116, 92, CREAM, 3) + r(-51, -39, 102, 78, '#8ed0e6') + o(24, -14, 13, '#f7c832') + p('M-51 39V18Q-24 0 0 18Q24 4 51 20V39Z', '#6aa65a') + r(-3, -39, 6, 78, CREAM) + r(-51, -3, 102, 5, CREAM);
function kitchen(win = 'ok', c = false) {
  let tiles = '';
  for (let y = 0; y < 6; y += 1) for (let x = 0; x < 11; x += 1) tiles += r(x * 38 - 6, y * 38 - 8, 36, 36, (x * 3 + y * 5) % 7 ? '#4a9c94' : '#55a89f', 3);
  const w = win === 'ok' ? g(300, 74, sunny) : win === 'crook' ? g(300, 78, sunny + r(-70, -52, 30, 11, '#efe6bf', 0, 'transform="rotate(-38 -58 -48)"') + r(42, -54, 30, 11, '#efe6bf', 0, 'transform="rotate(34 56 -48)"'), 9) : r(236, 26, 128, 100, '#7a4a2c') + r(242, 32, 116, 88, '#5e3356') + `<g clip-path="url(#ana)">${man('kumo', 300, 118, { eye: c ? 'see' : 'air', R: [16, -18, 12, -52], L: [-8, 26, 0, 40] })}</g><clipPath id="ana"><rect x="242" y="32" width="116" height="88"/></clipPath>`;
  return r(0, 0, 400, 300, '#3f8f8a') + tiles + r(22, 62, 92, 7, '#7a4a2c') + r(30, 34, 17, 28, '#e2573d', 3) + r(52, 40, 15, 22, '#f2c230', 3) + r(74, 30, 13, 32, CREAM, 3) + r(92, 44, 15, 18, '#8c5a7e', 3) + w;
}
const counter = () => r(-4, 214, 408, 14, '#f4dcae') + r(-4, 228, 408, 80, '#d9713a') + [30, 130, 230, 330].map((x) => r(x, 240, 70, 60, '#c65f2b', 4)).join('') ;
const pot = (x, k = 0, steam = true) => (steam ? l(`M${x - 12} 156q${k ? 8 : -8} -10 0 -20M${x + 12} 152q${k ? -8 : 8} -10 0 -20`, '#ffffffaa', 5) : '') + r(x - 40, 176, 80, 40, '#33405e', 8) + r(x - 46, 170, 92, 9, '#4d5d82', 4) + r(x - 56, 184, 14, 8, '#33405e', 4) + r(x + 42, 184, 14, 8, '#33405e', 4);
const imo = (x, y = 208, a = 12) => o(x, y, a, '#e3b765', a * 0.76) + o(x - 4, y - 2, 1.4, '#a97a34') + o(x + 4, y + 2, 1.4, '#a97a34');
const carrot = (x, y, deg = 0) => g(x, y, p('M-9 0Q0 -8 9 0L2 40Q0 44 -2 40Z', '#ef7a28') + l('M-4 -3L-9 -16M0 -4V-19M4 -3L9 -16', '#4f8a3c', 4), deg);
const negi = (x, y, deg = 0) => g(x, y, r(-6, -46, 12, 46, '#fbf6e4', 5) + p('M-6 -44L-12 -76L-3 -56L0 -82L4 -56L12 -74L6 -44Z', '#4f8a3c'), deg);
const cabbage = (x, y) => o(x, y, 21, '#8dbd55') + l(`M${x - 14} ${y + 8}Q${x - 4} ${y - 2} ${x} ${y - 18}M${x} ${y + 18}Q${x + 2} ${y} ${x + 14} ${y - 10}M${x - 18} ${y - 6}Q${x - 6} ${y - 8} ${x - 2} ${y - 2}`, '#5f9438', 3);
const daikon = (x, y, deg = 0) => g(x, y, r(-44, -13, 84, 26, '#fdf9ea', 13) + p('M36 -10L66 -22L56 -6L72 0L56 6L64 20L36 10Z', '#4f8a3c'), deg);
const ladle = (hx, hy, tx, ty) => l(`M${hx} ${hy}L${tx} ${ty}`, '#d8d3c8', 5) + o(tx, ty, 11, '#d8d3c8', 8);
const ryouri = {
  on(k, seen, idle, blink) {
    const has = (i) => seen.includes(i);
    return kitchen(has(1) ? 'crook' : 'ok') +
      man('nabe', 128, 128, { eye: idle ? 'side' : 'air', mouth: has(0) ? 'full' : undefined, R: idle ? undefined : [14, 24, k ? 2 : 20, 32], L: idle ? undefined : [-22, 16, -16, 40], nod: has(3) ? -9 : 0 }) +
      man('jo', 306, 140, { eye: blink ? 'shut' : idle ? 'side' : 'air', L: idle ? undefined : [-24, 14, -40, k ? 4 : 10] }) +
      (idle ? '' : ladle(k ? 150 : 170, 166, k ? 158 : 178, 178)) + counter() + pot(168, k, !idle) + (idle ? '' : carrot(245, 146 - (k ? 6 : 0), 12)) + (has(0) ? '' : imo(232) + imo(252, 209, 10)) + imo(346, 208, 11) +
      (has(2) ? g(60, 206, r(-34, -10, 68, 20, '#fffdf4', 3) + text(0, 6, 15, '20円引き', '#d6322a')) : '') + (has(4) ? cabbage(382, 195) + negi(210, 226, 72) : '');
  },
  rest: [
    (k, c) => kitchen() + man('nabe', 128, 128, { eye: c ? 'see' : 'shut', mouth: 'full', R: [30, 14, 0, -28], L: [-22, 16, -8, 36] }) + ladle(149, 109, 144, 116) + man('jo', 296, 140, { eye: c ? 'see' : 'shut', mouth: 'full', L: [-24, 20, 4, k && !c ? -18 : -14], R: [20, 26, -2, -10] }) + imo(279, 134, 11) + imo(315, 138, 10) + counter() + pot(168, k, false) + imo(236) + (c ? sweat(160, 72) + sweat(336, 92) : ''),
    (k, c) => kitchen('off', c) + man('nabe', 96, 128, { eye: c ? 'see' : 'side', L: [-14, 30, -6, 50], R: [26, 20, 42, k ? 2 : 6] }) + man('jo', 216, 142, { eye: c ? 'see' : 'side', L: [-18, 24, -4, 34], R: [18, 24, 10, 32] }) + g(208, 186, sunny, k && !c ? -10 : -7, 0.78) + counter() + pot(60, k, false) + imo(330) + (c ? sweat(128, 72) : ''),
    (k, c) => kitchen() + man('nabe', 106, 132, { eye: c ? 'see' : 'side', nod: c ? 0 : 10, R: [20, 30, 30, 58] }) + man('jo', 304, 142, { eye: c ? 'see' : 'side', nod: c ? 0 : -10, L: [-18, 30, -28, 50] }) + counter() + r(144, 144, 126, 72, '#e8e2d2', 7) + r(152, 152, 80, 56, k || c ? '#ffd257' : '#ffbf2e', 4) + p('M168 200Q170 178 192 178Q214 178 216 200Z', '#8a5230') + imo(184, 190, 9) + imo(200, 192, 8) + r(240, 154, 22, 14, '#2b3a34', 2) + text(251, 165, 11, c ? '0' : k ? '1' : '2', '#8dffb0') + o(251, 184, 6, '#c9c1ad') + r(36, 196, 76, 20, '#f7f3e8', 3) + r(36, 196, 76, 7, '#d6322a', 3) + text(74, 214, 11, 'おかず') + (c ? sweat(136, 74) : l('M160 134v-10M206 132v-12M250 134v-10', CREAM, 4)),
    (k, c) => kitchen() + man('jo', 326, 158, { eye: c ? 'see' : 'shut', nod: c ? 0 : 16, L: [-26, 34, -8, 48], R: [12, 34, -8, 48] }) + counter() + daikon(92, 198) + g(154, 190, man('nabe', 0, 0, { eye: c ? 'see' : 'shut', L: [16, 16, 34, 30], R: [14, 26, 6, 50], legs: [[0, 36, 0, 62], [2, 36, 6, 62]] }), -90) + (c ? sweat(120, 146) : zz(126, 128, k) + zz(344, 78, 1 - k)),
    (k, c) => kitchen() + man('nabe', 82, 124, { eye: c ? 'see' : 'side', R: [32, 6, 58, k && !c ? 24 : 16], L: [-26, 6, -44, -10] }) + man('jo', 366, 146, { eye: c ? 'see' : 'air', L: [-20, -10, -14, -44], R: [10, -14, 0, -40] }) + counter() + [230, 254, 278, 302, 326].map((x, i) => negi(x, 216, k && !c && i > 2 ? 24 : 0)).join('') + cabbage(k && !c ? 186 : 176, 160) + r(328, 62, 62, 34, '#fffdf4', 4) + text(359, 86, 21, '7本', '#d6322a') + (c ? sweat(114, 66) : ''),
  ],
};

/* ---- あしたの天気 ---- */
const SIGN = { sun: (x, y, s = 1) => g(x, y, o(0, 0, 14, '#ef7a28') + l('M0 -22v-5M0 22v5M-22 0h-5M22 0h5M-16 -16l-3 -3M16 16l3 3M16 -16l3 -3M-16 16l-3 3', '#ef7a28', 5), 0, s), cloud: (x, y, s = 1) => g(x, y, o(-10, 4, 13, '#fff', 11) + o(8, 2, 15, '#fff', 14) + r(-20, 4, 42, 12, '#fff', 6), 0, s), rain: (x, y, s = 1) => g(x, y, p('M-20 2Q-18 -18 0 -18Q18 -18 20 2Z', '#3565a8') + l('M0 2v14q0 6 -7 5', '#3565a8', 4), 0, s), geta: (x, y, s = 1, deg = 0) => g(x, y, r(-22, -7, 44, 11, '#a8683a', 5) + r(-14, 4, 7, 12, '#8a5230') + r(8, 4, 7, 12, '#8a5230') + l('M-14 -7Q0 -20 14 -7M-2 -16V-7', '#d6322a', 4.5), deg, s) };
const land = p('M150 176Q140 146 172 138Q176 104 214 108Q224 72 262 80Q276 46 316 54Q352 48 356 80Q362 104 330 112Q336 140 298 146Q286 176 246 172Q216 200 186 188Q164 194 150 176Z', '#8dbd55');
const wall = (panel = true) => r(0, 0, 400, 300, '#6d3d63') + [0, 1, 2, 3, 4, 5].map((i) => r(i * 72, 0, 36, 300, '#77456d')).join('') + (panel ? r(122, 26, 262, 190, '#f7ead0', 8) + r(130, 34, 246, 174, '#8ed0e6', 4) + land : '') + r(0, 252, 400, 48, '#452843');
const tenki = {
  on(k, seen, idle, blink) {
    const has = (i) => seen.includes(i);
    return wall() + (has(0) ? SIGN.geta(316, 78) : SIGN.sun(316, 78)) + (has(1) ? o(236, 118, 15, INK) : SIGN.cloud(236, 118)) + SIGN.rain(184, 160) + (has(2) ? l('M196 208v20M230 208v32M300 208v16M340 208v28', '#8ed0e6', 6) + p('M176 252q40 -12 90 0Z', '#8ed0e6') : '') +
      man('kumo', 78, 136, { eye: idle ? 'side' : blink ? 'shut' : 'air', R: idle ? undefined : [26, 4, 46, k ? -16 : -10], legs: [[0, 40, 0, 82], [0, 40, 0, 82]] }) + (idle ? '' : l(`M${145} ${k ? 129 : 135}L${k ? 206 : 196} ${k ? 108 : 122}`, CREAM, 5)) + (has(3) ? r(58, 84, 40, 5, INK, 2) + g(78, 72, r(-20, -5, 40, 12, INK, 5)) : '') + (has(4) ? l('M40 208Q20 190 32 168', INK, 3) + r(18, 156, 24, 11, '#e2573d', 5) : '');
  },
  rest: [
    (k, c) => wall() + SIGN.cloud(236, 118) + SIGN.rain(184, 160) + man('kumo', 96, 128, { eye: c ? 'see' : 'side', nod: c ? 0 : -8, L: [-24, 6, -40, -8], R: [24, 8, 40, -4], legs: [[-2, 40, -4, 86], [30, 14, 62, -6]] }) + SIGN.geta(k && !c ? 232 : 214, k && !c ? 44 : 66, 1.15, k && !c ? 160 : 60) + man('ame', 326, 146, { eye: c ? 'see' : 'side', nod: c ? 0 : 6, L: [-18, 26, 6, 30], R: [14, 28, -14, 34], legs: [[0, 40, 0, 76], [0, 40, 0, 76]] }) + r(306, 178, 40, 30, CREAM, 2) + l('M313 187h26M313 196h18', INK, 2.4) + (c ? sweat(124, 58) : l('M190 78l-14 10M200 88l-10 14', CREAM, 3)),
    (k, c) => wall(false) + r(52, 30, 296, 60, '#5a3052', 4) + text(200, 70, 24, '張りかえ中', '#a77a9f') + man('kumo', 74, 142, { eye: c ? 'see' : 'side', legs: [[0, 30, 0, 68], [0, 30, 0, 68]], R: [28, 22, k && !c ? 66 : 58, k && !c ? 20 : 34], L: [-10, 32, 6, 50] }) + man('ame', 330, 148, { eye: c ? 'see' : 'shut', legs: [[0, 30, 0, 62], [0, 30, 0, 62]], L: [-18, 10, 6, -10], R: [10, 30, -4, 40] }) + p('M96 212H306L340 262H62Z', '#8ed0e6') + p('M128 252Q124 226 176 222Q240 214 270 230Q290 252 240 254Z', '#8dbd55') + SIGN.sun(156, 224, 0.62) + SIGN.rain(206, 232, 0.8) + SIGN.rain(246, 246, 0.8) + SIGN.rain(276, 226, 0.8) + SIGN.rain(220, 252, 0.7) + SIGN.sun(k && !c ? 158 : 152, k && !c ? 168 : 182, 0.62) + r(62, 262, 278, 12, '#f7ead0') + (c ? sweat(104, 74) : ''),
    (k, c) => wall() + SIGN.sun(316, 78) + SIGN.rain(196, 150) + SIGN.rain(246, 164, 0.8) + l('M250 40V292M300 40V292M250 90h50M250 140h50M250 190h50M250 240h50', '#d9a441', 7) + man('ame', 270, 54, { eye: c ? 'see' : 'side', L: [-28, 14, -46, 8], R: [12, 24, 6, 42], legs: [[-4, 26, -4, 50], [4, 40, 4, 66]] }) + g(192, 66, r(-18, -14, 34, 28, '#e2573d', 5) + l('M-18 4L-42 -10', '#e2573d', 7) + l('M-8 -14Q0 -30 12 -14', '#e2573d', 5), c ? 0 : -14) + (c ? '' : l(`M150 ${k ? 74 : 82}v14M160 ${k ? 96 : 88}v14M144 ${k ? 116 : 108}v14M156 ${k ? 136 : 128}v14`, '#d5f0fb', 4)) + man('kumo', 92, 158, { eye: c ? 'see' : 'air', R: [16, 8, 16, -20], legs: [[0, 30, 0, 60], [0, 30, 0, 60]] }) + l('M129 148V96', INK, 4) + p('M78 100Q84 62 129 60Q174 62 180 100Q129 86 78 100Z', '#f2c230') + (c ? sweat(300, -4 + 20) : ''),
    (k, c) => wall() + SIGN.sun(270, 104, 2.1) + p('M196 152L120 252H330L300 152Z', '#ffd25744') + l('M96 262L150 196L286 236M130 220L112 262M262 230L276 262', '#fff1cf', 8) + g(136, 192, man('kumo', 0, 0, { eye: c ? 'see' : 'dark', L: [-20, -10, -2, -34], R: [18, 24, 10, 48], legs: [[2, 40, 4, 74], [2, 40, 2, 74]] }), -73) + r(306, 214, 24, 32, '#ef7a28', 4) + l('M320 214L330 192', '#fff', 4) + (c ? sweat(78, 148) + g(112, 146, r(-14, -5, 34, 11, INK, 5), 30) : zz(70, 122, k)),
    (k, c) => wall() + SIGN.rain(184, 150) + SIGN.rain(236, 112) + SIGN.rain(316, 78) + man('kumo', 100, 140, { eye: c ? 'see' : 'shut', nod: c ? 0 : k ? 26 : 16, deg: c ? 0 : k ? 14 : 8, L: [-20, 14, -2, -28], R: [12, 28, -2, 48], legs: [[0, 36, 0, 78], [0, 36, 0, 78]] }) + (c ? r(70, 86, 13, 38, '#e2573d', 6) : r(k ? 92 : 84, k ? 84 : 84, 13, 38, '#e2573d', 6)) + l('M78 124Q40 170 46 222', '#e2573d', 3) + r(22, 222, 52, 24, '#e2573d', 6) + o(48, 234, 8, CREAM) + (c ? sweat(134, 78) : g(196, 218, r(-6, -20, 196, 42, '#fffdf4', 10) + p('M0 -6L-26 -12L0 8Z', '#fffdf4') + text(92, 8, 20, '遠足、ごめんね')))
  ],
};

/* ---- 夜のニュース ---- */
function skyline(paint = 0) {
  const b = [[0, 92, 52], [46, 60, 44], [88, 104, 58], [142, 72, 40], [180, 112, 50], [226, 52, 46], [270, 96, 56], [322, 66, 42], [360, 100, 48]];
  return r(0, 0, 400, 300, '#22305c') + o(338, 38, 17, '#f7dc8a') + b.map(([x, y, w], i) => r(x, y, w, 210 - y, i % 2 ? '#141c3a' : '#1a2448') + [0, 1, 2, 3, 4].map((j) => [0, 1, 2].map((m) => (y + 12 + j * 20 < 190 && (i * 5 + j * 3 + m * 7 + (paint ? 1 : 0)) % 4 < 2 ? r(x + 7 + m * 13, y + 10 + j * 20, 8, 10, '#ffd257') : '')).join('')).join('')).join('');
}
const desk = (y = 192) => r(-4, y, 408, 14, '#f0e2c4') + r(-4, y + 14, 408, 110, '#c9432e') + r(128, y + 32, 144, 50, '#a8321f', 4) + text(200, y + 66, 24, 'NEWS', CREAM);
const paper = (x, y, deg = 0) => g(x, y, r(-26, -17, 52, 34, '#fffdf4', 2) + l('M-18 -8h36M-18 0h36M-18 8h22', '#b9b0a0', 2.4), deg);
const stripes = (x, y, h) => [0, 1, 2, 3, 4].map((i) => l(`M${x - 7} ${y + 8 + (i * h) / 5}h14`, '#fff', 3)).join('');
const slip = (x, y) => p(`M${x - 13} ${y}Q${x - 13} ${y - 13} ${x + 2} ${y - 13}Q${x + 17} ${y - 12} ${x + 18} ${y}Z`, '#8dbd55') + o(x + 5, y - 14, 5, '#fff');
const kuma = (x, y, s = 1) => g(x, y, o(-17, -52, 9, '#a8683a') + o(17, -52, 9, '#a8683a') + o(0, -36, 24, '#b8763f', 21) + o(0, -4, 22, '#a8683a', 20) + o(0, -29, 10, '#e6bd8c', 8) + o(0, -32, 3.4, INK, 2.6) + o(-10, -41, 2.8, INK) + o(10, -41, 2.8, INK) + l('M-22 -8L-34 2M22 -8L34 2', '#a8683a', 12), 0, s);
const cord = '#e9e2d4';
const news = {
  on(k, seen, idle, blink) {
    const has = (i) => seen.includes(i);
    return skyline(has(3)) + (has(3) ? r(62, 62, 26, 18, '#e2573d') : '') + (has(2) ? l('M158 110Q120 130 128 190', cord, 6) : '') +
      man('news', 200, 122, { eye: idle ? 'side' : blink ? 'shut' : 'air', L: idle ? undefined : [-22, 34, 2, 54], R: idle ? undefined : [22, 34, -2, k ? 50 : 54] }) + (has(0) ? r(171, 158, 14, 12, '#f2a7a0', 4) + r(215, 158, 14, 12, '#f2a7a0', 4) : '') + desk() + (idle ? paper(200, 200, 4) : paper(200, 184 - (k ? 3 : 0))) + (has(1) ? l(`M322 196Q340 ${k ? 150 : 160} ${k ? 318 : 334} 146`, '#f4a13a', 10) : '') + (has(4) ? kuma(70, 194, 0.72) : r(52, 160, 7, 34, INK, 3) + o(56, 156, 10, '#8b93a8')) ;
  },
  rest: [
    (k, c) => skyline() + desk(150) + r(0, 262, 400, 40, '#141c3a') + man('news', 200, 96, { eye: c ? 'see' : 'shut', mouth: c ? 'oh' : 'air', L: [-18, -26, k && !c ? 4 : -2, -58], R: [18, -26, k && !c ? -4 : 2, -58], legs: [[-6, 38, -8, 88], [6, 38, 8, 88]] }) + stripes(186, 172, 76) + stripes(214, 172, 76) + slip(180, 268) + slip(216, 268) + (c ? sweat(232, 40) : ''),
    (k, c) => skyline() + r(-4, 252, 408, 60, '#b9a468') + man('news', 200, 164, { eye: c ? 'see' : 'shut', nod: c ? 0 : k ? 6 : 3, L: [-6, 12, 14, 14], R: [6, 12, -14, 14], s: 0.96 }) + p('M66 192H334L392 282H8Z', '#d6496a') + [0, 1, 2, 3, 4, 5, 6].map((i) => o(60 + i * 46, 236 + (i % 2) * 24, 9, '#f4a13a')).join('') + r(52, 180, 296, 14, '#f0e2c4', 3) + cat(112, 182, c) + g(284, 180, r(-30, -9, 60, 9, '#a8683a', 4) + o(-14, -16, 10, '#f29a2e', 9) + o(8, -16, 10, '#f29a2e', 9) + o(-2, -28, 10, '#f29a2e', 9)) + p('M52 194H348L352 204H48Z', '#c03a5a') + (c ? sweat(232, 100) : ''),
    (k, c) => { const up = k && !c ? -26 : 0; return skyline() + desk(150) + r(0, 262, 400, 40, '#141c3a') + (up ? l('M150 150Q60 290 200 282Q340 290 250 150', cord, 5) : l('M150 150Q70 10 200 6Q330 10 250 150', cord, 5)) + man('news', 200, 96 + up, { eye: c ? 'see' : 'air', L: [-22, 26, -30, 44], R: [22, 26, 30, 44], legs: [[-10, 30, -4, up ? 62 : 88], [10, 30, 4, up ? 62 : 88]] }) + stripes(187, 174 + up, up ? 50 : 76) + stripes(213, 174 + up, up ? 50 : 76) + r(148, 142 + up, 10, 30, INK, 4) + o(153, 138 + up, 9, '#8b93a8') + (c ? sweat(232, 40) : l('M160 278h-16M240 278h16', CREAM, 3)); },
    (k, c) => skyline(1) + r(270, 96, 56, 64, '#e8dfca') + r(270, 96, 56, k ? 40 : 34, '#1a2448') + desk(214) + man('news', 226, 116, { eye: c ? 'see' : 'side', R: [20, 6, 40, k && !c ? 6 : -2], L: [-20, 28, -36, 44], legs: [[0, 30, 0, 40], [0, 30, 0, 40]] }) + l(`M286 ${k && !c ? 130 : 122}l16 -12`, '#d9a441', 6) + r(298, k && !c ? 106 : 98, 18, 13, '#33405e', 3) + g(168, 170, r(-17, -10, 34, 34, '#8b93a8', 4) + r(-17, -10, 34, 9, '#1a2448', 3) + l('M-15 -10Q0 -32 15 -10', '#d8d3c8', 3)) + o(236, 84, 5, '#1a2448', 3) + (c ? sweat(258, 58) : ''),
    (k, c) => skyline() + desk() + man('news', 128, 124, { eye: c ? 'see' : 'shut', nod: c ? 0 : 8, R: [26, 26, 44, 40], L: [-16, 32, 14, 52] }) + paper(176, 176, -14) + kuma(276, 194, 1.25) + l('M246 146Q276 92 306 146', INK, 5) + r(240, 140, 11, 20, INK, 4) + r(301, 140, 11, 20, INK, 4) + (c ? sweat(160, 62) : l(`M178 ${k ? 88 : 92}h14M182 ${k ? 104 : 100}h16`, CREAM, 4)),
  ],
};

/* ---- 町の体操 ---- */
const gym = () => { let rays = ''; for (let i = 0; i < 9; i += 1) { const a = Math.PI + (i * Math.PI) / 8.5; const b = a + 0.19; rays += p(`M200 226L${200 + Math.cos(a) * 420} ${226 + Math.sin(a) * 420}L${200 + Math.cos(b) * 420} ${226 + Math.sin(b) * 420}Z`, '#f7d264'); } return r(0, 0, 400, 300, '#f2b52e') + rays + o(200, 226, 66, '#ef7a28') + r(0, 220, 400, 80, '#8f5a3a') + l('M0 246H400M0 274H400', '#7d4c30', 3); };
const grand = (x, y) => g(x, y, p('M-4 -70H70V0H-4Z', INK) + r(-20, -34, 26, 9, '#fffdf4') + l('M-14 -34v9M-8 -34v9M-2 -34v9', INK, 2) + r(-22, -26, 30, 7, INK) + r(-16, -20, 7, 42, INK) + r(54, 0, 8, 22, INK));
const stand = [[0, 26, 0, 52], [0, 26, 0, 52]];
const wideLegs = [[-10, 24, -14, 52], [10, 24, 14, 52]];
const flat = (who, x, y, c, more = {}) => g(x, y, man(who, 0, 0, { eye: c ? 'see' : 'shut', L: [-18, 24, -12, 50], R: [18, 24, 12, 50], legs: [[-3, 30, -4, 58], [3, 30, 4, 58]], ...more }), 90);
const taisou = {
  on(k, seen, idle, blink) {
    const has = (i) => seen.includes(i);
    const e = idle ? 'side' : 'air';
    const arms = idle ? {} : k ? { L: [-16, -24, -6, -54], R: [16, -24, 6, -54] } : { L: [-28, 0, -54, -6], R: [28, 0, 54, -6] };
    return gym() + grand(346, 214) + man('piano', 316, 158, { eye: idle ? 'side' : 'shut', nod: k ? 8 : 0, s: 0.8, R: [18, 26, 36, k ? 24 : 30], L: [10, 30, 40, k ? 30 : 24], legs: [[10, 6, 14, 52], [14, 6, 18, 52]] }) + (has(4) ? r(298, 112, 34, 6, '#fff') : '') +
      man('hira', 74, 142, { eye: blink ? 'shut' : e, legs: wideLegs, ...arms }) + man('taka', 172, 134, { eye: e, legs: wideLegs, ...arms }) + (has(3) ? o(172, 172, 9, INK, 6) + o(168, 172, 2.4, '#fff') + o(176, 172, 2.4, '#fff') : '') + man('ko', 252, 166, { eye: e, s: 0.82, legs: wideLegs, ...arms }) +
      (has(0) ? l('M50 114l10 6M52 120l10 5', '#8c4f30', 2.4) : '') + (has(1) ? g(30, 270, r(-18, -24, 36, 30, '#3c7fb0', 4) + o(2, -8, 8, '#f7d264', 6)) + o(66, 276, 4, '#f7d264') + o(92, 284, 3, '#f7d264') : '') + (has(2) ? l('M146 118q-8 -12 2 -20M152 122q-6 -8 0 -14', '#fff', 3) : '');
  },
  rest: [
    (k, c) => gym() + grand(346, 214) + man('piano', 330, 160, { eye: c ? 'see' : 'shut', nod: c ? 0 : 30, s: 0.8, L: [10, 24, 26, 30], R: [14, 24, 30, 26], legs: [[10, 6, 14, 52], [14, 6, 18, 52]] }) + flat('hira', 116, 214, c) + flat('taka', 210, 246, c, { L: [-20, -10, -14, -40] }) + flat('ko', 96, 280, c, { s: 0.85 }) + (c ? sweat(150, 168) : l(`M${k ? 40 : 34} 190q-10 -8 0 -18M${k ? 250 : 256} 214q10 -8 0 -18`, '#fff', 4)),
    (k, c) => gym() + grand(346, 214) + ['hira', 'taka', 'ko'].map((w, i) => g([150, 176, 128][i], 188 + i * 42, man(w, 0, 0, { eye: c ? 'see' : 'shut', mouth: 'full', s: w === 'ko' ? 0.85 : 0.95, nod: -70, L: [-12, -14, 6, -36], R: [6, 26, 2, k && i === 1 && !c ? 40 : 46], legs: [[8, 26, -6, 56], [0, 30, 0, 60]] }), 88)).join('') + g(250, 252, r(-22, -34, 44, 40, '#3c7fb0', 4) + r(-22, -34, 44, 8, '#e2573d') + o(0, -10, 11, '#f7d264', 8)) + o(212, 262, 5, '#f7d264') + o(290, 256, 5, '#f7d264') + (c ? sweat(210, 178) : ''),
    (k, c) => gym() + ['ko', 'taka', 'hira', 'piano'].map((w, i) => man(w, 66 + i * 86, 150 + (i % 2) * 6, { eye: c ? 'see' : i === 0 ? 'side' : 'shut', s: 0.94, legs: stand, L: i === 0 ? undefined : [-24, 6, -50, (k + i) % 2 && !c ? -12 : 2], R: i === 0 ? undefined : [-24, 16, -72, (k + i) % 2 && !c ? 4 : -8] })).join('') + (c ? sweat(100, 90) : l('M112 124l-6 -10M198 124l-6 -10M284 124l-6 -10', '#fff', 4)),
    (k, c) => gym() + man('hira', 66, 142, { eye: c ? 'see' : 'side', legs: wideLegs, R: [20, 20, 34, 4] }) + man('ko', 196, 82, { legs: [[-12, 14, -11, 44], [12, 14, 11, 44]], legC: '#fbf4e2', eye: c ? 'see' : 'air', s: 1, top: '#fbf4e2', L: [-24, 12, -44, k && !c ? -8 : 0], R: [24, 12, 44, k && !c ? -8 : 0] }) + man('ani', 196, 186, { eye: c ? 'see' : 'shut', legs: [[-6, 14, -8, 30], [6, 14, 8, 30]], s: 1.06, L: [-14, 10, 4, -26], R: [14, 10, -4, -26] }) + p('M160 92Q140 160 148 222H172Q164 150 176 90Z', '#e2573d') + p('M232 92Q252 160 244 222H220Q228 150 216 90Z', '#e2573d') + l('M174 94Q164 150 172 220M218 94Q228 150 220 220', '#fff', 3) + l('M180 150Q172 168 176 190M212 150Q220 168 216 190', '#f7d2ac', 11) + g(196, 26, p('M-15 0Q-14 -26 0 -26Q14 -26 15 0Q0 -8 -15 0Z', '#3a2a3a') + r(-16, -2, 32, 6, '#fff'), k && !c ? 14 : 0) + grand(346, 214) + man('piano', 318, 158, { eye: c ? 'see' : 'side', s: 0.8, legs: [[10, 6, 14, 52], [14, 6, 18, 52]] }) + (c ? sweat(228, 46) : ''),
    (k, c) => gym() + grand(346, 214) + g(206, 246, man('piano', 0, 0, { eye: c ? 'see' : 'air', L: [-10, -26, -4, -50], R: [10, -26, 4, -50], legs: [[-40, k && !c ? 10 : 2, -84, k && !c ? 18 : 4], [40, k && !c ? 10 : 2, 84, k && !c ? 18 : 4]], legC: '#4a3550' }), 180, 0.98) + man('hira', 60, 170, { legs: [[-10, 14, -12, 30], [10, 14, 12, 30]], eye: c ? 'see' : 'air', L: [-4, 26, 22, k ? 16 : 20], R: [4, 26, k ? -16 : -8, k ? 16 : 20] }) + man('ko', 338, 190, { legs: [[-10, 14, -12, 28], [10, 14, 12, 28]], eye: c ? 'see' : 'air', s: 0.9, L: [-4, 22, 20, k ? 12 : 16], R: [4, 22, k ? -16 : -8, k ? 12 : 16] }) + (c ? '' : l('M44 160l-8 -8M78 158l6 -10M322 202l-8 -8M354 200l6 -8', '#fff', 4)),
  ],
};
/* ---- ひとり浪人、雪の橋 ---- */
const SNOW = '#f4f1ff';
/** 紙の雪。四角い紙きれなので、ひろえる */
const flake = (x, y, deg = 0, a = 7) => r(x - a / 2, y - a / 2, a, a, SNOW, 1, `transform="rotate(${deg} ${x} ${y})"`);
const snowfall = (k, n) => Array.from({ length: n }, (_, i) => flake((i * i * 37 + i * 101 + 23) % 400, (i * i * 71 + i * 29 + 11 + (k ? 9 : 0)) % 206, (i * 31) % 90, 6 + (i % 3))).join('');
function bridge() {
  const post = (x) => { const t = x / 400; const y = 240 - 160 * t * (1 - t) / 2; return r(x - 6, y - 46, 12, 46, '#c9432e') + o(x, y - 50, 8, '#d9a441', 7) + o(x, y - 56, 7, SNOW, 3); };
  return r(0, 0, 400, 300, '#16204a') + o(52, 46, 24, '#f7dc8a') + p('M0 168L34 140L70 164L112 132L160 168H0Z', '#22305c') + p('M240 168L288 128L330 160L364 138L400 162V168Z', '#22305c') + p('M34 140l14 9h-28ZM112 132l18 13h-34ZM288 128l18 15h-35ZM364 138l15 10h-29Z', '#8a94c4') + r(0, 168, 400, 132, '#1e2b5a') + l('M20 270h50M300 284h62M150 290h40', '#4d5d82', 4) +
    l('M-10 194Q200 154 410 194', '#c9432e', 9) + [18, 108, 292, 382].map(post).join('') + p('M-10 236Q200 196 410 236V256Q200 218 -10 256Z', '#c9432e') + l('M-10 236Q200 196 410 236', SNOW, 8) + [60, 330].map((x) => r(x, 244, 18, 60, '#a8321f')).join('');
}
const sword = (x, y, deg = 0, len = 74) => g(x, y, r(-4, -2, 8, 24, '#2a1f2d', 3) + p(`M-4 -4Q-5 ${-len * 0.6} 3 ${-len}Q6 ${-len * 0.6} 4 -4Z`, '#e8eef8') + r(-10, -6, 20, 5, '#d9a441', 2), deg);
/** 馬の着ぐるみの足。中の人の足に、ひづめ */
const hoofLeg = (d, x, y) => l(d, '#a8683a', 17) + p(`M${x - 11} ${y + 9}L${x - 8} ${y - 4}H${x + 8}L${x + 11} ${y + 9}Z`, '#17131f');
const horseHead = p('M16 -12Q28 -58 46 -76L72 -54Q52 -38 46 6Z', '#b8763f') + p('M44 -78L46 -98L58 -80Z', '#b8763f') + g(66, -64, o(0, 0, 27, '#b8763f', 17) + o(19, 3, 11, '#e6bd8c', 13) + o(23, 0, 2.4, INK) + o(-4, -5, 6, '#fff') + o(-3, -5, 3, INK), 28) + l('M42 -76Q22 -56 14 -16', '#4b2f2a', 11);
const horseFront = p('M0 -28H26Q48 -26 46 2Q44 24 22 24H0Z', '#b8763f') + horseHead;
const horseRear = p('M0 -28H-30Q-54 -26 -52 0Q-50 24 -26 24H0Z', '#b8763f') + l('M-49 -16Q-70 -8 -66 26', '#4b2f2a', 13);
function horse(x, y, split = false, k = 0) {
  const d = split ? 15 : 0;
  const leg = (dx, bend) => hoofLeg(`M${dx} 14L${dx + bend} 36L${dx} 58`, dx, 58);
  const front = leg(14, 0) + leg(34, 0) + horseFront;
  const back = leg(-36, split ? (k ? 12 : -10) : 0) + leg(-16, split ? (k ? -10 : 12) : 0) + horseRear;
  return g(x, y, g(-d, 0, back) + g(d, 0, front) + (split ? '' : r(-3, -28, 6, 52, '#a8683a')) + r(-8, -31, 26, 9, '#e2573d', 3));
}
const cup = (x, y, k = 0) => l(`M${x - 3} ${y - 14}q${k ? 6 : -6} -8 0 -15M${x + 6} ${y - 13}q${k ? -5 : 5} -7 0 -12`, '#ffffffcc', 3.4) + p(`M${x - 11} ${y - 10}H${x + 11}L${x + 8} ${y + 8}H${x - 8}Z`, '#fffdf4') + r(x - 10, y - 3, 20, 4, '#3565a8');
const apple = (x, y, a = 17) => o(x, y, a, '#e2573d', a * 0.95) + p(`M${x - a * 0.9} ${y - 3}Q${x} ${y - a * 0.5} ${x + a * 0.9} ${y - 3}Q${x + a * 0.7} ${y + a * 1.1} ${x} ${y + a * 0.9}Q${x - a * 0.7} ${y + a * 1.1} ${x - a * 0.9} ${y - 3}Z`, '#fbeaae') + l(`M${x} ${y - a + 2}l3 -9`, '#4b2f2a', 3.4);
const plate = (x, y, full) => o(x, y, 25, '#fffdf4', 7) + o(x, y - 1, 17, '#dfe6f2', 4) + (full ? p(`M${x - 17} ${y - 2}Q${x - 9} ${y - 20} ${x - 1} ${y - 2}Z`, '#fbeaae') + l(`M${x - 17} ${y - 2}Q${x - 9} ${y - 20} ${x - 1} ${y - 2}`, '#e2573d', 3.4) + p(`M${x} ${y - 2}Q${x + 9} ${y - 19} ${x + 18} ${y - 2}Z`, '#fbeaae') + l(`M${x} ${y - 2}Q${x + 9} ${y - 19} ${x + 18} ${y - 2}`, '#e2573d', 3.4) : '');
const blanket = (d) => p(d, '#3f8f8a');
const basket = (x, y) => [[-20, -26], [-8, -31], [6, -27], [18, -30], [-2, -23], [12, -22], [-14, -20]].map(([a, b], i) => flake(x + a, y + b, i * 23, 11)).join('') + p(`M${x - 33} ${y - 22}H${x + 33}L${x + 24} ${y + 18}H${x - 24}Z`, '#b9854a') + l(`M${x - 30} ${y - 9}H${x + 30}M${x - 27} ${y + 5}H${x + 27}M${x - 14} ${y - 20}L${x - 10} ${y + 16}M${x + 14} ${y - 20}L${x + 10} ${y + 16}`, '#8a5230', 3) + r(x - 36, y - 26, 72, 7, '#8a5230', 3);
/** まげの下の頭 */
const afro = (x, y) => [[0, 0, 46], [-40, 6, 22], [40, 6, 22], [-30, -28, 23], [30, -28, 23], [0, -40, 25], [-42, 30, 16], [42, 30, 16]].map(([a, b, c]) => o(x + a, y + b, c, '#4b2f2a')).join('') + l(`M${x - 34} ${y - 28}q6 -10 14 -6M${x + 8} ${y - 46}q10 -6 16 4M${x + 34} ${y - 4}q10 2 8 12M${x - 48} ${y + 8}q2 -10 12 -10`, '#8a5a44', 3.4);
const feet = [[0, 32, -2, 62], [0, 32, 2, 62]];
const apart = [[-8, 30, -16, 60], [8, 30, 16, 60]];
const jidai = {
  on(k, seen, idle, blink) {
    const has = (i) => seen.includes(i);
    const hero = man('ronin', 194, 114, { eye: idle ? 'side' : blink ? 'shut' : 'air', mouth: idle ? undefined : 'flat', s: 0.94, legs: apart, L: idle ? undefined : [4, 24, 34, 22], R: idle ? [12, 30, 10, 56] : [8, 22, 26, k ? 24 : 28], hold: idle ? sword(31, 63, 165) : sword(47, k ? 33 : 37, 40) }) + (has(4) ? g(194, 114, [[-24, -30, 10], [-29, -16, 9], [25, -31, 11], [30, -17, 8]].map(([a, b, c]) => o(a, b, c, '#4b2f2a')).join('') + l('M-34 -26q2 -10 10 -10M28 -40q8 0 9 8', '#8a5a44', 2.6), 0, 0.94) : '');
    const foe = man('teki', 324, 112, { eye: idle ? 'side' : 'air', mouth: idle ? undefined : 'flat', s: 0.94, legs: apart, L: idle ? undefined : has(3) ? [-10, 26, -22, 30] : [-10, 20, -30, 20], R: has(3) ? [6, 20, -6, -12] : [8, 22, -2, 30], hold: has(3) ? sword(15, -3, 20, 66) : sword(-9, 29, -42) }) + (has(3) ? plate(284, 163, true) : '');
    const down = g(262, 236, man('kirare', 0, 0, { eye: idle ? 'side' : 'shut', mouth: idle ? 'flat' : 'oh', L: [-14, 24, -12, 50], R: [14, 20, 20, 44], legs: [[-3, 30, -8, 58], [3, 30, 10, 58]] }), -90, 0.78);
    return bridge() + snowfall(k, has(1) ? 9 : 34) + g(has(0) ? 79 : 60, 193, horse(0, 0, has(0), k) + (has(0) ? cup(-44, -38, k) : ''), 0, 0.88) + hero + foe + down +
      (has(2) ? blanket('M262 214Q300 204 366 216L372 252Q310 258 256 250Z') + l('M284 214l-4 40M320 212l2 42M352 216l6 36', '#f4dcae', 5) : '') + (has(1) ? basket(140, 230) : '');
  },
  rest: [
    (k, c) => {
      const who = (name, x, more) => man(name, x, 128, { eye: c ? 'see' : 'shut', s: 0.9, ...more });
      /* 脱がずに投げ出した、馬の足。ひづめが手前 */
      const legs = (x, dir) => [[-6, -6], [6, 14]].map(([a, b]) => { const d = `M${x + a} ${226 + b}L${x + a + dir * 34} ${214 + b}L${x + a + dir * 62} ${232 + b}`; return l(d, '#4b2f2a', 22) + l(d, '#b8763f', 15) + p(`M${x + a + dir * 62 - 12} ${244 + b}l4 -17h16l4 17Z`, '#17131f') + r(x + a + dir * 62 - 9, 222 + b, 18, 6, '#fff1cf', 2); }).join('');
      const body = (x) => p(`M${x - 40} 180H${x + 40}Q${x + 60} 244 ${x + 22} 244H${x - 22}Q${x - 60} 244 ${x - 40} 180Z`, '#b8763f') + r(x - 42, 175, 84, 10, '#4b2f2a', 5);
      /* 着ぐるみのつりひも */
      const straps = (x) => l(`M${x - 17} 126L${x - 24} 180M${x + 17} 126L${x + 24} 180`, '#8a5230', 6);
      return bridge() + snowfall(k, 14) +
        g(78, 206, horseHead, -46, 1.04) + who('umamae', 108, { L: [-6, 24, 20, 28], R: [6, 26, -14, 28] }) + straps(108) + body(108) + legs(112, 1) + cup(108, 180, k && !c) +
        l('M334 196Q392 180 386 250', '#4b2f2a', 20) + who('umaato', 298, { L: [-6, 26, 14, 28], R: [6, 24, -20, 28] }) + straps(298) + body(298) + l('M326 188q14 26 -8 52', '#8a5230', 4) + legs(292, -1) + cup(298, 180, !k && !c) + (c ? sweat(144, 70) + sweat(334, 70) : '');
    },
    (k, c) => {
      const floor = [[30, 226], [52, 240], [74, 221], [128, 214], [150, 226], [46, 212], [344, 222], [366, 236], [322, 234], [222, 232], [388, 224], [12, 238], [286, 238]].map(([x, y], i) => flake(x, y, i * 37, 10)).join('');
      return bridge() + floor + basket(58, 204) +
        man('ronin', 292, 106, { eye: c ? 'see' : 'side', nod: c ? 0 : -10, legs: [[-30, 16, -30, 44], [8, 32, 14, 66]], L: [-22, 0, -40, k && !c ? -14 : -8], R: [20, 2, 40, -6] }) +
        man('yuki', 152, 160, { eye: c ? 'see' : 'air', mouth: 'flat', deg: c ? 0 : 6, legs: [[-30, 4, -14, 38], [30, 4, 14, 38]], L: [-24, 14, -52, 16], R: [22, 16, 36, 30] }) +
        l(`M209 198L${k && !c ? 246 : 242} ${k && !c ? 214 : 222}M209 190L${k && !c ? 250 : 248} ${k && !c ? 208 : 216}`, '#d9a441', 4) + flake(k && !c ? 249 : 247, k && !c ? 212 : 220, 20, 13) + (c ? sweat(188, 100) : l('M240 196l-6 -9M256 198l2 -11M266 208l9 -7', '#ffd257', 3.4));
    },
    (k, c) => {
      const up = k && !c ? 2 : 0;
      return bridge() + snowfall(k, 22) +
        man('kirare', 118 + up, 148, { eye: c ? 'see' : 'air', mouth: c ? 'oh' : 'flat', L: [-4, 26, 16, 34], R: [4, 26, -16, 34] }) +
        blanket(`M${86 + up} 160Q${96 + up} 142 ${110 + up} 148L${120 + up} 192L${130 + up} 148Q${148 + up} 142 ${152 + up} 162L172 208Q240 204 262 236Q266 250 240 252H62Q44 246 56 224Z`) + l(`M${92 + up} 162L72 250M${148 + up} 162L170 250M208 210L220 250M62 222Q160 206 252 230`, '#f4dcae', 5) + p(`M${106 + up} 149L${120 + up} 194L${134 + up} 149Z`, '#8c5a7e') + l(`M${108 + up} 150L${120 + up} 192L${132 + up} 150`, '#f4dcae', 7) + o(106 + up, 186, 9, WHO.kirare.skin) + o(134 + up, 186, 9, WHO.kirare.skin) +
        man('ronin', 318, 122, { eye: c ? 'see' : 'shut', nod: c ? 0 : -12, deg: -4, legs: [[-24, 24, 2, 56], [8, 28, 24, 58]], L: [-34, 16, -68, 18], R: [-10, 30, -62, 40] }) +
        g(224, 164, r(-9, -44, 18, 16, '#e8a0a0', 3) + r(-13, -52, 26, 11, '#d9a441', 3) + r(-28, -32, 56, 66, '#e2573d', 18) + l('M-18 -14q9 -8 18 0t18 0M-18 2q9 -8 18 0t18 0M-18 18q9 -8 18 0t18 0', '#a8321f', 4.5)) + l(`M208 ${k ? 98 : 102}q-8 -9 0 -17M240 ${k ? 100 : 96}q8 -9 0 -17`, '#ffffffcc', 4) +
        (c ? sweat(158, 80) : l(`M${k ? 74 : 70} 104q-9 8 -2 18M${k ? 62 : 58} 96q-12 14 -3 30M${k ? 160 : 164} 104q9 8 2 18`, '#9fd8ef', 4));
    },
    (k, c) => bridge() + snowfall(k, 22) +
      man('ronin', 128, 110, { eye: c ? 'see' : 'air', mouth: 'flat', nod: c ? 0 : 10, legs: feet, L: [-4, 40, 48, 38], R: [12, 36, 40, k && !c ? 58 : 50] }) +
      g(169, k && !c ? 176 : 168, p('M-5 -10L-13 -104Q-2 -88 5 -10Z', '#e8eef8') + r(-12, -12, 22, 6, '#d9a441', 2) + r(-5, -7, 9, 30, '#2a1f2d', 3), 28) + apple(197, 152, 23) +
      l(`M${k && !c ? 214 : 216} 160q20 16 -8 22q-30 8 -2 20q28 10 -4 20q-26 10 2 18q16 8 36 2`, '#e2573d', 9) +
      man('teki', 324, 148, { eye: c ? 'see' : 'side', mouth: c ? 'oh' : 'air', s: 0.94, legs: [[-30, 2, -22, 30], [30, 2, 22, 30]], L: [-14, 24, -40, 24], R: [6, 30, -26, 34] }) + plate(268, 178, false) + l('M286 184l14 -26', '#d9a441', 3.4) + (c ? sweat(166, 66) : ''),
    (k, c) => {
      const up = k && !c ? -5 : 0;
      return bridge() + snowfall(k, 18) + afro(190, 128) +
        man('ronin', 190, 170, { eye: c ? 'see' : 'shut', mouth: c ? 'oh' : 'air', legs: [[0, 24, -2, 46], [0, 24, 2, 46]], L: [-52, -40, -16, -124 + up], R: [52, -40, 16, -124 + up] }).replace(WIG_PATH, '') +
        [[-22, -60, 13], [-7, -65, 14], [9, -64, 14], [23, -59, 12]].map(([a, b, d]) => o(190 + a, 170 + b, d, '#4b2f2a')).join('') +
        g(190, 96 + up, p(WIG, '#17131f') + l('M-4 -77H4', '#e2573d', 4)) + o(160, 55 + up, 9, WHO.ronin.skin) + o(220, 55 + up, 9, WHO.ronin.skin) +
        /* 空いているかつら台 */
        r(304, 232, 62, 11, '#a8683a', 3) + r(329, 188, 12, 46, '#a8683a') + o(335, 176, 23, '#d9a46a', 27) +
        g(2, 184, horseHead, 0, 0.92) + (c ? sweat(264, 76) : l('M250 40l14 -8M254 62h16M130 40l-14 -8M126 62h-16', '#ffd257', 4));
    },
  ],
};
/** 浪人の頭から、かつらを外す */
const WIG_PATH = p(WIG, '#17131f') + l('M-4 -77H4', '#e2573d', 4);
export const SCENE = { ryouri, tenki, news, taisou, jidai };

/* ---- さいごの番組: むこうがわの居間 ---- */
export function living(k, talk, eat = true) {
  const seat = (x, y, c) => o(x, y, 38, c, 12);
  const who = [['hira', 62, 152], ['kumo', 134, 156], ['nabe', 206, 150], ['taka', 276, 160], ['ame', 344, 156]];
  const front = [['jo', 92, 208], ['news', 170, 206], ['ko', 246, 222], ['piano', 322, 210]];
  const one = ([w, x, y], i) => man(w, x, y, { eye: talk === w ? 'air' : 'see', mouth: talk === w ? (k ? 'oh' : 'air') : 'flat', s: 0.84, nod: ((i * 7) % 5) - 2, L: [-14, 28, 10, 46], R: eat && (i + k) % 3 === 0 ? [16, 18, -10, -14] : [14, 28, -10, 46] });
  return r(0, 0, 400, 300, '#2b3357') + r(0, 196, 400, 104, '#454a55') + r(24, 20, 74, 58, '#8a94c4', 3) + r(30, 26, 62, 46, '#11162d') + o(74, 40, 6, '#f7dc8a') + r(300, 24, 72, 46, '#6a4a5e', 3) + text(336, 53, 15, '休けい室', '#e8dcea') + who.map(one).join('') + front.map(([, x], i) => seat(x, 284, ['#8c5a7e', '#c9432e', '#3f8f8a', '#d9a441'][i])).join('') + front.map(one).join('') + g(212, 290, r(-34, -16, 68, 16, '#a8683a', 5) + o(-16, -18, 10, '#f29a2e', 8) + o(4, -20, 10, '#f29a2e', 8) + o(20, -17, 9, '#f7d264', 6)) + cat(32, 290, true, 0.9) + r(0, 0, 400, 300, '#9fc7ff', 0, 'opacity="0.1"');
}
/** 手がのびてきて、切る */
export const handOff = (k) => living(k, null, false) + p('M150 320Q138 250 156 214H250Q286 236 300 320Z', '#34507c') + p('M152 238Q146 196 170 186H226Q256 192 252 238Z', '#fff') + p('M150 222Q136 176 168 164H232Q262 172 252 222Q200 240 150 222Z', '#e2ab82') + l('M178 200Q174 214 180 224M226 200Q232 212 226 224', '#c5865c', 3) + r(170, 104, 60, 100, '#e2ab82', 30) + r(182, 110, 36, 34, '#f6d3b6', 16) + l('M180 160Q200 168 220 160', '#c5865c', 3);
export const wrap = (inner, more = '') => `<svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" ${more}>${inner}</svg>`;
