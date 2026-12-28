// The picture: 1000×1000, in the colours of the poster (mustard, ink, paper, red), and people with an inked edge.
// Everybody has a head of their own shape; only わたし is ever yellow.
import { BITE, FIRST, GAP, LION, SPOT, TRUCK, imoAge, lastPose, myPose, nosy, pose, truckX, BIRD } from './logic.js';

const SKIN = { jii: '#dba883', baa: '#f0c8a8', chichi: '#e3b08a', haha: '#f3cdb0', ani: '#eabb96', imo: '#f6d0b4', oji: '#e09a78', mio: '#f8dcc8', aka: '#fbd6c0', me: '#f1c6a4' };
const INK = '#1a1a2b';
const EDGE = 10; // the inked edge round somebody
const C = { wall: '#eeb12f', board: '#c9861f', line: '#a96c14', post: INK, paper: '#fffaf0', old: '#f3e7cc', glass: '#a9bcb4', green: '#5d7a49', red: '#d8261c' };
const LINE = '#7a4a3a';

let g;
// While `edge` is on, every shape is drawn in ink and a little fatter: what sticks out behind the figure is its outline.
let edge = false;
const inked = (fn) => { edge = true; fn(); edge = false; fn(); };
const lay = (path, f) => { g.fillStyle = edge ? INK : f; path ? g.fill(path) : g.fill(); if (edge) { g.strokeStyle = INK; g.lineWidth = EDGE; g.lineJoin = 'round'; path ? g.stroke(path) : g.stroke(); } };
const P = (d, f) => lay(new Path2D(d), f);
const S = (d, c, w) => { g.strokeStyle = edge ? INK : c; g.lineWidth = edge ? w + EDGE : w; g.lineCap = g.lineJoin = 'round'; g.stroke(new Path2D(d)); };
const E = (x, y, rx, ry, f, a = 0) => { g.beginPath(); g.ellipse(x, y, rx, ry, a, 0, 7); lay(null, f); };
const R = (x, y, w, h, f, r = 0) => { g.beginPath(); g.roundRect(x, y, w, h, r); lay(null, f); };
const T = (s, x, y, px, f, w = 800) => { if (edge) return; g.fillStyle = f; g.font = `${w} ${px}px "Hiragino Sans","Noto Sans JP",sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, x, y); };
function at(x, y, s, a, fn) { g.save(); g.translate(x, y); g.rotate(a); g.scale(s, s); fn(); g.restore(); }
const hash = (n) => { const x = Math.sin(n * 127.1) * 43758.5; return x - Math.floor(x); };

/* ---------- 庭と家 ---------- */

const SKY = ['#f6d27a', '#f3e7cc', '#f0c65a', '#f3e7cc', '#e9dfc9', '#f6d27a', '#f0c65a', '#e9dfc9', '#f6d27a', '#f3e7cc'];
function yard(i, t) {
  R(0, 0, 1000, 1000, SKY[i]);
  // となりの空き地に、少しずつ家が建つ
  const up = Math.min(5, Math.floor(i / 1.5));
  if (up > 0) R(-10, 330 - up * 44, 74, up * 44 + 260, '#4c4c60');
  for (let k = 0; k < up; k++) R(12, 306 - k * 44, 30, 22, k === i % 3 ? '#fbd873' : '#77778a', 2);
  // うち
  R(56, 96, 888, 560, C.wall);
  R(56, 470, 888, 190, C.board);
  for (let x = 84; x < 944; x += 34) R(x, 470, 4, 190, C.line);
  for (const x of [56, 372, 604, 928]) R(x, 96, 14, 566, C.post);
  R(56, 186, 888, 12, C.post);
  // 左右の窓
  for (const x of [112, 672]) {
    R(x, 226, 212, 210, INK, 3);
    R(x + 10, 236, 192, 190, x < 200 ? C.paper : C.old);
    for (let k = 1; k < 4; k++) R(x + 10 + k * 48, 236, 5, 190, INK);
    for (let k = 1; k < 3; k++) R(x + 10, 236 + k * 63, 192, 5, INK);
  }
  // まんなかのガラス戸。撮っている人が、うすく写っている
  R(388, 198, 216, 462, INK);
  R(398, 208, 196, 452, '#8fa59f');
  P('M398 208h196v90l-196 170Z', '#a9bcb4');
  P('M398 520l196-170v60l-196 170Z', '#a0b4ad');
  R(398, 208, 196, 452, '#e9f0f01c');
  R(492, 208, 8, 452, INK);
  // しめかざり
  S('M452 214q44 26 88 0', '#c9a95f', 11);
  P('M474 224l-7 30 13-5 7 5-3-30ZM508 224l-3 30 9-5 12 5-7-30Z', '#f7f4ec');
  E(496, 226, 11, 10, '#e2762f');
  P('M496 217l-9-9 9 3 9-5Z', '#4f7a45');
  // 屋根
  P('M-10 70 40 8H960l50 62v40H-10Z', INK);
  for (let x = 20; x < 1000; x += 46) S(`M${x} ${66}l${(500 - x) * 0.03} -56`, '#3a3a50', 6);
  R(-10, 98, 1020, 16, C.red);
  if (i !== 3 && i !== 6) {
    const h = i === 4 ? 46 : 16;
    P(`M-10 80L30 ${6 - h * 0.3}H970L1010 80v${h * 0.5}H-10Z`, C.paper);
    P(`M-10 ${70 + h * 0.4}q500 16 1020 0v30q-40 ${h * 0.8}-85 0t-85 0-85 0-85 0-85 0-85 0-85 0-85 0-85 0-85 0-85 0-85 0Z`, '#efe3c6');
  }
  // 地面
  const snowy = [0.3, 0.55, 0.4, 0.2, 1, 0.5, 0.25, 0.7, 0.45, 0.8][i];
  R(0, 640, 1000, 360, snowy > 0.5 ? '#efe3c6' : '#dcc79a');
  E(500, 1010, 700, 330, snowy > 0.5 ? C.paper : '#e8d8b2');
  for (let k = 0; k < 26; k++) {
    const [x, y] = [hash(k + 1) * 1000, 690 + hash(k + 40) * 300];
    if (snowy > 0.5) E(x, y, 26 + hash(k) * 40, 5, '#efe3c6');
    else if (hash(k + 9) < snowy) E(x, y, 40 + hash(k) * 60, 11, C.paper);
    else E(x, y, 9, 4, '#bfa774');
  }
  // 門松。毎年おなじもの
  for (const x of [352, 640]) {
    for (const [dx, h] of [[-13, 92], [0, 118], [13, 78]]) {
      R(x + dx - 7, 650 - h, 14, h, C.green, 3);
      E(x + dx, 650 - h, 7, 4, C.paper);
    }
    P(`M${x - 34} 616q10-34 26-10 6-34 18-4 16-30 24 14Z`, INK);
    R(x - 24, 612, 48, 46, C.old, 4);
    S(`M${x - 24} 626h48M${x - 24} 642h48`, INK, 4);
  }
  tree(i, t);
}
/** 右の木は、はじめの年に植えた柿の苗。 */
function tree(i, t) {
  const h = 90 + i * 62;
  const x = 962;
  const sway = Math.sin(t * 1.3) * 3;
  P(`M${x - 4 - i * 1.7} 722Q${x - 6 - i} ${720 - h / 2} ${x + sway - 6} ${720 - h}h5Q${x + 2 + i} ${720 - h / 2} ${x + 5 + i * 1.7} 722Z`, '#5a3a22');
  for (let k = 0; k < 2 + i; k++) {
    const y = 720 - h * (0.42 + (k / (2 + i)) * 0.56);
    const side = k % 2 ? 1 : -1;
    const l = 22 + (h - (720 - y)) * 0.22 + i * 3;
    S(`M${x - 4} ${y}q${side * l * 0.5} -4 ${side * l + sway} ${-l * 0.7}`, '#5a3a22', 3 + i * 0.7);
    if (i > 4 && k % 2 === 0) E(x - 4 + side * l + sway, y - l * 0.7 + 10, 10, 9, '#e0782f');
  }
  if (!i) { R(x + 6, 690, 26, 32, '#f7f4ec', 2); S(`M${x + 19} 722v20`, '#8d6a4e', 4); T('柿', x + 19, 706, 20, INK); }
}
/** The one who holds the camera, in the glass of the door. In every picture, for whoever looks. */
function reflection(i) {
  g.save();
  g.beginPath(); g.rect(398, 208, 196, 452); g.clip();
  at(548, 552, 0.62 + i * 0.045, 0, () => {
    P('M-42 150V62Q-38 34-12 32H12Q38 34 42 62V150Z', '#ffe500');
    E(0, -42, 15, 13, '#5a4a45'); E(0, 0, 34, 36, '#5a4a45'); E(0, 6, 27, 29, '#e8bd9d');
    P('M-29 2Q-28-30 0-30T29 2Q14-14 0-13T-29 2Z', '#5a4a45');
    S('M-36 70Q-50 36-22 18M36 70Q50 36 22 18', '#ffe500', 15);
    R(-15, 12, 30, 19, '#3a3c46', 4); E(0, 21, 6.5, 6.5, '#dfecef'); E(-10, 2, 3, 4, '#5a4a45'); E(10, 2, 3, 4, '#5a4a45');
  });
  g.globalAlpha = 0.52;
  R(398, 208, 196, 452, '#8fa59f');
  P('M398 208h196v90l-196 170Z', '#a9bcb4');
  P('M398 520l196-170v60l-196 170Z', '#a0b4ad');
  g.globalAlpha = 1;
  R(492, 208, 8, 452, INK);
  g.restore();
}

/* ---------- 顔 ---------- */

/** Eyes: big enough to be read on a telephone. */
function eyes(x, y, gap, r, p, { iris = INK, tilt = 0, wide = 1, brow = null, lash = false, dot = false } = {}) {
  for (const s of [-1, 1]) {
    const ex = x + s * gap;
    if (dot && p.lid >= 0.08) {
      const [dx, dy] = [ex + p.look[0] * r * 0.95, y + p.look[1] * r * 0.85];
      E(dx, dy, r * 0.72, r * 0.86 * Math.max(0.35, p.lid), iris);
      E(dx - r * 0.2, dy - r * 0.3, r * 0.2, r * 0.2, '#fff');
      if (brow) S(`M${ex - r * 1.05} ${y - brow.up + p.look[1] * 4}q${r} ${-brow.arc} ${r * 2.1} 0`, brow.c, brow.w);
      continue;
    }
    if (p.lid < 0.08) {
      S(`M${ex - r} ${y}q${r} ${r * 0.75} ${r * 2} 0`, INK, 5);
      if (lash) S(`M${ex + s * r} ${y + 1}l${s * 7} ${-3}`, INK, 4);
    } else {
      g.save();
      g.beginPath(); g.ellipse(ex, y, r, r * 1.16 * wide, 0, 0, 7); g.clip();
      g.fillStyle = '#fff'; g.fillRect(ex - 40, y - 40, 80, 80);
      E(ex + p.look[0] * r * 0.52, y + p.look[1] * r * 0.6, r * 0.6, r * 0.68, iris);
      E(ex + p.look[0] * r * 0.52 - 3, y + p.look[1] * r * 0.6 - 4, r * 0.18, r * 0.18, '#fff');
      if (p.lid < 1) { g.fillStyle = p.skin; g.fillRect(ex - 40, y - r * 1.2 - 6, 80, 6 + r * 2.4 * (1 - p.lid)); }
      g.restore();
      const top = y - r * 1.16 * wide + r * 2.3 * (1 - p.lid);
      S(`M${ex - r} ${Math.min(y, top + r * 0.75)}Q${ex} ${top - r * 0.35} ${ex + r} ${Math.min(y, top + r * 0.75)}`, INK, 4.5);
      if (lash) S(`M${ex + s * r * 0.9} ${y - r * 0.5}l${s * 8} -5`, INK, 4);
    }
    if (brow) S(`M${ex - r * 1.05} ${y - brow.up + s * tilt}q${r} ${-brow.arc} ${r * 2.1} ${-s * tilt * 2}`, brow.c, brow.w);
  }
}
function mouth(x, y, w, kind) {
  const h = w / 2;
  if (kind === 'smile') P(`M${x - h} ${y}q${h} 7 ${w} 0q-4 ${w * 0.52}-${h} ${w * 0.52}t-${h} -${w * 0.52}Z`, '#8d2f33'), P(`M${x - h + 2} ${y + 1}q${h - 2} 6 ${w - 4} 0l-4 7q-${h - 6} 5-${w - 12} 0Z`, '#fff');
  else if (kind === 'flat') S(`M${x - h * 0.7} ${y + 5}q${h * 0.7} 4 ${w * 0.7} 0`, LINE, 5);
  else if (kind === 'o') E(x, y + 8, w * 0.2, w * 0.27, '#8d2f33');
  else if (kind === 'open') { E(x, y + 11, w * 0.42, w * 0.44, '#8d2f33'); E(x, y + 20, w * 0.26, w * 0.2, '#e5817d'); P(`M${x - w * 0.36} ${y + 2}q${w * 0.36}-13 ${w * 0.72} 0Z`, '#fff'); }
  else if (kind === 'tongue') { P(`M${x - h} ${y}q${h} 7 ${w} 0q-4 20-${h} 20t-${h} -20Z`, '#8d2f33'); P(`M${x - 12} ${y + 9}h24v18a12 13 0 0 1-24 0Z`, '#ef7f86'); S(`M${x} ${y + 14}v14`, '#c95d68', 3); }
  else if (kind === 'cry') { P(`M${x - h} ${y + 18}q${h}-34 ${w} 0q-${h} 16-${w} 0Z`, '#8d2f33'); }
}
const cheeks = (x, y, gap, r, c = '#e8866f55') => { E(x - gap, y, r, r * 0.7, c); E(x + gap, y, r, r * 0.7, c); };
function mask(x, y, w, c = '#fff', pattern) {
  P(`M${x - w} ${y - 14}Q${x} ${y - 34} ${x + w} ${y - 14}L${x + w * 0.86} ${y + 30}Q${x} ${y + 62} ${x - w * 0.86} ${y + 30}Z`, c);
  S(`M${x - w * 0.8} ${y + 2}q${w * 0.8} 8 ${w * 1.6} 0M${x - w * 0.76} ${y + 18}q${w * 0.76} 10 ${w * 1.52} 0`, '#00000018', 4);
  pattern?.();
}
const hand = (x, y, c, r = 20) => E(x, y, r, r, c);

/* ---------- 家族 ---------- */

const WHO = {
  // 細長い顔、大きな耳、白いまゆ。2024年から走っている
  jii(p, i, m) {
    const c = SKIN.jii;
    const run = i >= 6;
    const coat = run ? '#2f7f86' : '#6b4a3a';
    P('M-92 330V150Q-88 92-26 84H26Q88 92 92 150V330Z', coat);
    if (run) { S('M-88 150V330M88 150V330', '#f4f4f0', 9); R(-42, 128, 84, 70, '#fdfdfb', 4); T(String(70 + i), 0, 164, 46, INK, 900); } else { P('M-26 84 0 150 26 84Z', '#e9e2d2'); S('M-28 86 2 160V330M28 86-2 160', '#4a3329', 11); for (let k = 0; k < 6; k++) S(`M${-78 + (k % 2) * 12} ${170 + k * 24}l14 8`, '#8b6450', 6); }
    R(-20, 50, 40, 50, '#c8926f', 12);
    E(-66, 4, 17, 27, c); E(66, 4, 17, 27, c); E(-66, 5, 8, 15, '#c8926f'); E(66, 5, 8, 15, '#c8926f');
    P('M-62-20Q-60-92 0-92T62-20V22Q58 82 0 88-58 82-62 22Z', c);
    if (run) { P('M-64-30Q-66-100 0-100T64-30Z', '#e4573d'); P('M-10-36h90q8 10-2 12H-8Z', '#b93f2b'); } else { P('M-64-8q-14-34 6-52 0 26 6 40ZM64-8q14-34-6-52 0 26-6 40Z', '#f3f3f0'); S('M-22-74q22-9 44 0', '#c8926f', 4); }
    eyes(0, -4, 27, 14, p, { brow: { up: 27, arc: 14, c: '#f6f6f2', w: 11 }, tilt: 5 });
    if (!m) { mouth(0, 46, 44, p.mouth); P('M-24 41q12-13 24-3 12-10 24 3-12 5-24 1-12 4-24-1Z', '#f3f3f0'); }
    P('M-5-4q-13 34-7 38t24 0q4-6-7-38Z', '#c98f6c');
    S('M-46 18l-10 8M46 18l10 8M-40 34l-6 12M40 34l6 12', '#b97f5f', 3);
    if (m) mask(0, 40, 58);
    if (p.hand === 'ear') { S('M88 170Q142 110 88 28', coat, 38); hand(86, 14, c, 24); S('M70-6q12-12 26-4', '#c8926f', 4); }
  },
  // 小さくて丸い。白いおだんごと、かっぽう着
  baa(p, i, m) {
    const c = SKIN.baa;
    P('M-104 460V150Q-96 78-30 72H30Q96 78 104 150V460Z', '#fbfaf6');
    P('M-34 72Q0 112 34 72L30 62H-30Z', '#8f6a94');
    S('M-70 150q14 30 4 90M70 150q-14 30-4 90', '#dcd8cd', 5);
    R(-44, 180, 88, 62, '#efece2', 8);
    E(0, -88, 34, 30, '#eeeeec'); S('M-22-92q22-18 44 0', '#cfcfcd', 4);
    E(0, -14, 82, 78, '#e7e7e5');
    E(0, 4, 72, 68, c);
    P('M-72-6Q-60-66 0-62T72-6Q44-40 0-40T-72-6Z', '#f0f0ee');
    E(-72, 14, 10, 15, c); E(72, 14, 10, 15, c);
    eyes(0, 4, 29, 11.5, p, { dot: true, brow: { up: 25, arc: 8, c: '#d9d5cd', w: 6 } });
    cheeks(0, 26, 46, 15, '#e8806a77');
    E(0, 18, 9, 7, '#dda27f');
    S('M-54 6l-9-5M-54 12l-10 2M54 6l9-5M54 12l10 2', '#c9977a', 3);
    if (!m) mouth(0, 34, 40, p.mouth); else mask(0, 34, 60, '#f6eef0', () => { for (let k = -2; k < 3; k++) E(k * 21, 34 + (k % 2) * 9, 4, 4, '#cf6d86'); });
    if (p.hand === 'wave') { S('M92 170Q140 120 116 48', '#fbfaf6', 38); hand(114, 32, c, 23); }
  },
  // 四角いあご、めがね、ひげそりあと。髪は少しずつへる
  chichi(p, i, m) {
    const c = SKIN.chichi;
    P('M-122 340V158Q-116 96-34 86H34Q116 96 122 158V340Z', '#33476b');
    for (let y = 150; y < 330; y += 42) S(`M-120 ${y}q120 16 240 0`, '#283a5a', 6);
    R(-3, 96, 6, 240, '#c7ccd6');
    R(-30, 52, 60, 48, '#c68f69', 12);
    P('M-40 80Q0 118 40 80L46 104Q0 134-46 104Z', '#2a3a58');
    E(-78, 4, 13, 20, c); E(78, 4, 13, 20, c);
    P('M-74-40Q-70-88 0-88T74-40V38Q72 70 42 84H-42Q-72 70-74 38Z', c);
    P('M-73 30Q-60 34-44 26 0 12 44 26 60 34 73 30V40Q70 70 42 84H-42Q-70 70-73 40Z', '#8a7d7a44');
    const f = i * 3.4; // the hairline goes back a little every year
    P(`M-78-14Q-86-104 0-106T78-14L70-34Q66-${52 + f * 0.6} 46-${56 + f * 0.7} 16-${50 + f} -6-${60 + f} -40-${56 + f * 0.8} -62-${48 + f * 0.5}L-70-30Z`, i > 6 ? '#4a4748' : '#2b2627');
    eyes(0, -8, 32, 14.5, p, { brow: { up: 31, arc: 5, c: '#2b2627', w: 9 } });
    P('M-6-2q-10 24-14 28 14 14 40 0-6-6-14-28Z', '#cf9871');
    for (const s of [-1, 1]) { g.fillStyle = p.fog ? '#ffffffee' : '#ffffff22'; g.beginPath(); g.roundRect(s * 32 - 25, -31, 50, 45, 9); g.fill(); g.strokeStyle = '#1f2430'; g.lineWidth = 5; g.stroke(); }
    S('M-7-12h14M-57-14l-18-4M57-14l18-4', '#1f2430', 5);
    if (!m) mouth(0, 44, 52, p.mouth); else mask(0, 42, 68, '#bcd4e2');
  },
  // 卵形、まるい短い髪、緑のマフラー
  haha(p, i, m) {
    const c = SKIN.haha;
    P('M-100 330V160Q-92 98-28 88H28Q92 98 100 160V330Z', '#a5695c');
    S('M0 130V330', '#8c5448', 5); for (let y = 170; y < 320; y += 52) E(15, y, 7, 7, '#5f362f');
    E(0, -10, 86, 84, '#6a4030');
    P('M-86-10V34Q-84 62-56 60L-46 0ZM86-10V34Q84 62 56 60L46 0Z', '#6a4030');
    R(-20, 50, 40, 44, '#d9a988', 10);
    P('M-60-30Q-56-70 0-70T60-30V10Q54 66 0 76-54 66-60 10Z', c);
    P('M-64-4Q-66-78 6-80 70-76 66-2 58-34 22-52-10-24-64-4Z', '#6a4030');
    S('M-40-72q30-14 66-4', '#8a5a45', 6);
    P('M-62 74Q0 118 62 74L68 112Q0 146-68 112Z', '#4d7f62'); P('M30 108l38-8 14 96-36 6Z', '#437256'); S('M50 190l2 16M62 188l3 16M74 186l3 16', '#4d7f62', 5);
    eyes(0, 0, 26, 14, p, { lash: true, brow: { up: 25, arc: 9, c: '#6a4030', w: 5 } });
    cheeks(0, 27, 38, 12);
    S('M-3 10q-8 14 5 15', '#c98d6d', 4.5);
    if (!m) mouth(0, 38, 42, p.mouth); else mask(0, 36, 54, '#fdfdfd');
  },
  // 面長、前髪。髪の色が年でかわる
  ani(p, i, m) {
    const c = SKIN.ani;
    const hair = ['#26222a', '#26222a', '#26222a', '#8a5633', '#d9b36a', '#5b3a2b', '#5b3a2b', '#26222a', '#26222a', '#26222a'][i];
    const top = i >= 7 ? '#39424f' : ['#3a3b42', '#3a3b42', '#2f4a44', '#6d7480', '#8a3b42', '#ece6d8', '#4d5a72'][i];
    P('M-100 340V164Q-94 104-30 92H30Q94 104 100 164V340Z', top);
    if (i < 5) { P('M-60 92Q0 150 60 92L50 74H-50Z', '#00000033'); S('M-18 120l-3 56M18 120l3 56', '#f1f1ee', 5); } else { P('M-28 90 0 146 28 90Z', '#f4f2ec'); S('M-34 92 0 156 34 92', '#00000033', 8); }
    R(-19, 50, 38, 50, '#cf9b75', 10);
    E(0, -34, 72, 68, hair);
    E(-62, 8, 11, 19, c); E(62, 8, 11, 19, c);
    P('M-58-36Q-54-78 0-78T58-36V24Q50 76 0 90-50 76-58 24Z', c);
    P('M-68-10Q-84-108 4-106 82-104 68-8L56-34 44-18 30-40 14-14-4-42-20-16-34-40-50-16Z', hair);
    if (i === 2) { R(-70, -52, 140, 19, '#fff', 3); E(0, -43, 9, 9, '#d3392f'); S('M66-42l26 12M66-42l24-6', '#fff', 8); S('M-36 24q9 6 18 0M18 24q9 6 18 0', '#a9826c', 3.5); }
    eyes(0, 4, 26, 13, p, { brow: { up: 23, arc: 2, c: hair === '#d9b36a' ? '#8a6a35' : hair, w: 7 }, tilt: 2 });
    P('M-4 6q-9 28-6 31t20 0q2-5-5-31Z', '#d29d78');
    if (!m) mouth(0, 52, 38, p.mouth); else mask(0, 48, 53, '#2c2e35');
    if (p.phone) {
      const y = p.ok ? 226 : 172;
      S(`M-92 200Q-96 ${y + 64}-28 ${y + 34}`, top, 38);
      R(-36, y - 34, 50, 84, '#17181d', 8); R(-31, y - 28, 40, 70, '#8fc3d6', 4);
      hand(-36, y + 34, c, 17); hand(10, y + 38, c, 9);
    }
  },
  // 4歳から13歳まで。背も髪型もかわる
  imo(p, i, m) {
    const c = SKIN.imo;
    const age = imoAge(i);
    const coat = age < 10 ? '#d8574f' : '#7d8fb8';
    P('M-84 520V140Q-76 84-24 74H24Q76 84 84 140V520Z', coat);
    if (age < 10) { for (let y = 130; y < 300; y += 50) { S(`M-20 ${y}h40`, '#f3e4c6', 6); R(-7, y - 9, 14, 18, '#7a5136', 6); } P('M-54 82Q0 128 54 82L44 66H-44Z', '#b8433d'); } else { P('M-30 76 0 120 30 76Z', '#fff'); S('M0 120V370', '#6577a2', 5); }
    const hair = '#4a2f27';
    if (age < 8) for (const s of [-1, 1]) { P(`M${s * 60}-34Q${s * 118}-54 ${s * 108} 22 ${s * 92} 40 ${s * 80} 6 ${s * 80}-14 ${s * 60}-14Z`, hair); E(s * 64, -26, 10, 10, '#f4f0e8'); }
    else if (age < 11) { P('M30-70Q110-104 104 0 98 50 82 20 84-30 40-50Z', hair); E(52, -66, 11, 11, '#e9728a'); }
    else P('M-76-16V70Q-70 92-46 84V0ZM76-16V70Q70 92 46 84V0Z', hair);
    E(0, -12, 76, 74, hair);
    E(0, 6, 66, 64, c);
    P(age < 11 ? 'M-70-2Q-68-74 0-74T70-2Q56-26 40-28 0-34-40-28-56-26-70-2Z' : 'M-70 6Q-72-74 6-74 72-72 70 6 60-22 30-44-20-20-70 6Z', hair);
    eyes(0, 10, 28, 18, p, { brow: { up: 29, arc: 6, c: hair, w: 5 } });
    cheeks(0, 34, 44, 13, '#ee7f7488');
    E(0, 24, 5.5, 4, '#dc9f82');
    if (!m) mouth(0, 36, 38, p.mouth); else mask(0, 36, 52, '#fbe3e8', () => { E(-20, 36, 5, 5, '#e9728a'); E(20, 40, 5, 5, '#e9728a'); });
    if (p.hand === 'peace' || p.hand === 'hide') {
      const [x, y] = p.hand === 'hide' ? [0, 26] : [92, 60];
      S(`M80 170Q130 ${y + 120} ${x + 12} ${y + 34}`, coat, 34);
      S(`M${x - 8} ${y}l-13-44M${x + 8} ${y}l13-44`, c, 17); hand(x, y + 8, c, 25); S(`M${x - 14} ${y + 14}q14 8 26-4`, '#dba488', 4);
    }
  },
  // とにかく大きい丸顔、ひげ、毛糸の帽子
  oji(p, i, m) {
    const c = SKIN.oji;
    P('M-128 460V170Q-120 92-40 86H40Q120 92 128 170V460Z', '#9c3f3a');
    g.save(); g.clip(new Path2D('M-128 460V170Q-120 92-40 86H40Q120 92 128 170V460Z')); for (let x = -110; x < 130; x += 48) R(x, 80, 13, 400, '#6e2b2b88'); for (let y = 110; y < 460; y += 48) R(-130, y, 260, 13, '#6e2b2b88'); g.restore();
    E(0, 6, 92, 86, c);
    E(-92, 10, 12, 18, c); E(92, 10, 12, 18, c);
    P('M-90 14Q-70 34-52 28 0 8 52 28 70 34 90 14 92 94 0 98-92 94-90 14Z', '#4b3a34');
    P('M-90-18Q-88-98 0-100T90-18Q0-46-90-18Z', '#4c6e8a'); P('M-94-8Q-92-40-84-42 0-66 84-42 92-40 94-8 0-38-94-8Z', '#e9e4d8'); E(0, -102, 19, 18, '#e9e4d8');
    eyes(0, 2, 27, 11, p, { dot: true, brow: { up: 21, arc: 8, c: '#4b3a34', w: 11 } });
    cheeks(0, 22, 56, 16, '#e2533e88');
    E(0, 20, 15, 12, '#d17a5d');
    mouth(0, 44, 46, p.mouth);
    if (p.weep) for (const s of [-1, 1]) P(`M${s * 34 - 7} 18h14l3 26q-10 12-20 0Z`, '#a9dcef');
    const up = p.hand === 'mug';
    const [x, y] = up ? [6, 4] : [98, 200];
    S(`M110 190Q150 ${y + 130} ${x + 26} ${y + 30}`, '#9c3f3a', 44);
    R(x - 36, y - 46, 68, 92, '#f2c56b', 8); R(x - 40, y - 58, 76, 26, '#fffdf6', 13); S(`M${x + 34} ${y - 20}q30 0 26 26t-26 24`, '#e7eef0', 9);
    hand(x + 30, y + 24, c, 24);
  },
  // 細くて背が高い、まっすぐな長い髪、白いとっくり
  mio(p, i) {
    const c = SKIN.mio;
    g.save(); if (p.bow) { g.translate(0, 70 * p.bow); g.scale(1, 1 - 0.3 * p.bow); }
    P('M-64-30Q-70 130-74 190H74Q70 130 64-30Z', '#1f1c25');
    P('M-86 460V160Q-80 104-26 94H26Q80 104 86 160V460Z', i > 6 ? '#8e9a7c' : '#6f7f9a');
    R(-26, 60, 52, 48, '#fbfaf7', 10); S('M-24 78h48M-24 92h48', '#e2dfd8', 3);
    E(0, -20, 66, 72, '#1f1c25');
    P('M-52-26Q-50-68 0-68T52-26V12Q46 66 0 80-46 66-52 12Z', c);
    P('M-60 40Q-68-82 0-86T60 40L50-14Q46-44 0-44T-50-14Z', '#1f1c25');
    if (p.bow > 0.35) P('M-60-40Q0-70 60-40V62Q0 88-60 62Z', '#1f1c25');
    else {
      eyes(0, 6, 23, 11.5, p, { lash: true, wide: p.wide ? 1.45 : 1.2, brow: { up: 29, arc: 5, c: '#1f1c25', w: 4 } });
      E(26, 34, 3.4, 3.4, '#5b3a34'); S('M0 10v18q-5 5 4 6', '#dba890', 4);
      cheeks(0, 34, 34, 10, '#e98f8a66');
      mouth(0, 46, 34, p.mouth);
    }
    g.restore();
    P('M-60 20Q-72 160-66 240L-46 236Q-50 120-48 40Z', '#1f1c25');
  },
  // 毛布にくるまった赤ちゃん。つぎの年は、立っている
  aka(p, i) {
    const c = SKIN.aka;
    if (i === 8) { P('M-62 0Q-76 96 0 124 76 96 62 0Z', '#dfe9d8'); S('M-50 44Q0 92 52 40', '#c5d4bb', 7); S('M-132 110Q-70 126 0 96', '#8e9a7c', 34); } else { P('M-50 150V60Q0 30 50 60V150Z', '#7fb0a4'); S('M-46 84Q-86 70-92 34M46 84Q86 70 92 34', '#7fb0a4', 24); hand(-92, 28, c, 13); hand(92, 28, c, 13); }
    E(-52, 4, 9, 11, c); E(52, 4, 9, 11, c);
    E(0, 0, 54, 50, c); E(-22, 18, 22, 20, c); E(22, 18, 22, 20, c);
    S('M-4-48q-4-20 12-20 14 2 6 13', '#4a3730', 6);
    P('M-26-44Q0-60 26-44 0-36-26-44Z', '#4a3730');
    eyes(0, 4, 24, 10.5, p, { dot: true });
    cheeks(0, 20, 32, 10, '#ee7f7488');
    E(0, 13, 4, 3, '#e3a18a');
    mouth(0, 22, p.mouth === 'cry' ? 40 : 24, p.mouth);
    if (p.mouth === 'cry') for (const s of [-1, 1]) E(s * 44, 14, 9, 14, '#9fd8ee', s * -0.5);
  },
  // 柴犬。子犬から大きくなる
  inu(p) {
    P('M-70 260V110Q-62 50 0 46T70 110V260Z', '#c98a4b'); P('M-38 230V120Q0 84 38 120V230Z', '#fbf3e4');
    P('M-64-22Q-78-96-46-88L-10-52ZM64-22Q78-96 46-88L10-52Z', '#c98a4b'); P('M-54-36Q-62-76-44-70L-26-50ZM54-36Q62-76 44-70L26-50Z', '#8a5530');
    P('M-76 6Q-74-62 0-64T76 6Q70 70 0 74-70 70-76 6Z', '#c98a4b');
    P('M-74 14Q-50-4-26 10 0-30 26 10 50-4 74 14 66 70 0 74-66 70-74 14Z', '#fbf3e4');
    E(-26, -28, 8, 6, '#fbf3e4'); E(26, -28, 8, 6, '#fbf3e4');
    eyes(0, -4, 31, 12.5, p, { dot: true });
    E(0, 20, 15, 11, INK); E(-4, 16, 4, 3, '#777');
    S('M0 30v8M-22 36q11 12 22 2 11 10 22-2', INK, 5);
    if (p.mouth === 'pant') { P('M-10 42h20v16a10 11 0 0 1-20 0Z', '#ef7f86'); }
    P('M-52 66Q0 98 52 66L54 84Q0 114-54 84Z', '#d3392f');
  },
};

function hopOf(p, t) { return p.hop ? Math.abs(Math.sin(t * (p.hop === 1 ? 7 : 3.2))) * 26 * p.hop : 0; }

function person(who, p, i, t, m) {
  let [x, y] = SPOT[who];
  let s = { jii: 1.04, chichi: 1.02, haha: 0.98, ani: 0.94 + Math.min(i, 5) * 0.018, baa: 0.9, oji: 0.98, mio: 0.95, aka: 0.86, inu: 0.62 + Math.min(i - 2, 3) * 0.12, tab: 0.6 }[who] ?? 1;
  if (who === 'imo') { s = 0.8 + i * 0.022; y += 62 - i * 9; }
  if (who === 'ani') y += (5 - Math.min(i, 5)) * 9;
  if (who === 'aka' && i === 9) { x = 900; y = 800; }
  if (who === 'inu') y += (1 - s) * 60;
  if (p.gone) y += p.gone * 480;
  y -= hopOf(p, t);
  const breathe = Math.sin(t * 1.6 + x) * 1.6;
  const lean = (p.look?.[0] ?? 0) * 0.05;
  const legs = { jii: i >= 6 ? '#24545a' : '#4c4a50', chichi: '#4b4a45', haha: '#4a5568', ani: '#2c313c' }[who];
  if (legs) at(x, y, s, 0, () => inked(() => { R(-62, 300, 52, 330, legs); R(10, 300, 52, 330, legs); R(-72, 612, 66, 34, INK, 14); R(6, 612, 66, 34, INK, 14); }));
  at(x, y + breathe, s, lean, () => inked(() => WHO[who]({ ...p, skin: SKIN[who] ?? '#c98a4b' }, i, m)));
  if (p.snow) {
    const k = Math.min(1, p.snow / 0.25);
    g.globalAlpha = Math.min(1, (3.4 - p.snow) / 0.4);
    at(x, y - 260 * (1 - k), s, 0, () => { inked(() => P('M-96-20Q-100-116-40-126 0-154 44-124 104-112 98-18 84 30 52 8 30 44 0 14-30 40-56 6-86 28-96-20Z', '#fdfeff')); P('M-90-20Q-60 6-40-8 0 18 40-8 66 10 92-20 84 28 52 8 30 44 0 14-30 40-56 6-86 28-90-20Z', '#dfe8ee'); });
    g.globalAlpha = 1;
  }
}

/** The uncle of 2021: a face on a tablet that ばあちゃん holds. */
function tablet(p) {
  at(...SPOT.tab, 1, -0.05, () => {
    inked(() => { S('M-150 60Q-100 90-84 40', '#fbfaf6', 34); R(-98, -74, 196, 148, INK, 14); });
    g.save(); g.beginPath(); g.roundRect(-88, -64, 176, 128, 5); g.clip();
    R(-88, -64, 176, 128, '#b8a78e');
    at(0, p.near ? 24 : 4, p.near ? 1.5 : 0.6, 0, () => WHO.oji({ ...p, mouth: p.frozen ? 'open' : p.mouth, lid: p.frozen ? 0.3 : p.lid, look: p.frozen ? [0.8, -0.6] : p.look, skin: SKIN.oji, hand: null }, 3, false));
    if (p.frozen) for (let y = -64; y < 64; y += 21) { R(-88 + ((y * 7) % 40), y, 96, 7, '#ffffff55'); R(20 - ((y * 5) % 50), y + 9, 60, 5, '#00000044'); }
    g.restore();
    hand(-92, 34, SKIN.baa, 17);
  });
}
function truck(d) {
  const x = truckX(d);
  at(x, 700, 1, Math.sin(d * 30) * 0.003, () => {
    E(0, 262, 560, 22, '#00000030');
    inked(() => { R(-520, -300, 720, 470, C.paper, 14); P('M206 170V-190H372Q412-186 436-110L470 10 520 40V170Z', C.red); }); R(-520, 100, 720, 70, C.red);
    T('灯油', -200, -90, 190, C.red, 900); T('いかがですか', -200, 50, 62, '#4a4a50', 800);
    P('M250-150H360Q386-146 402-96L424-6H250Z', '#a9c6d2');
    E(330, -40, 40, 46, '#e3b08a'); P('M288-50q0-46 42-46t44 40Z', '#3d5a45');
    R(-530, 160, 1060, 34, '#3b3d45');
    for (const w of [-380, -190, 380]) { E(w, 200, 74, 74, '#24252b'); E(w, 200, 34, 34, '#b8bcc4'); }
    R(500, 70, 26, 34, '#ffe9a8', 5);
  });
}

/* ---------- 本当の元日の獅子舞 ---------- */

/** Comes in from the nearer side, takes a head in its mouth, chews, and goes home. `s`: seconds since it came in. */
function lion(on, i, s) {
  const [fx, fy] = faceAt(on, i);
  const side = fx < 500 ? -1 : 1;
  const away = s < BITE[0] ? 1 - s / BITE[0] : s > BITE[1] ? (s - BITE[1]) / (LION - BITE[1]) : 0;
  const k = away * away;
  const chew = away ? 26 : Math.abs(Math.sin(s * 9)) * 12;
  const x = fx + side * k * (side > 0 ? 1200 - fx : fx + 200), y = fy - 112 - k * 60 - chew;
  // 唐草の体: かまれている人の上を通って、端の外へ
  const cloth = `M${x} ${y - 66}Q${x + side * 190} ${y - 120} ${x + side * 640} ${y - 10}L${x + side * 640} ${y + 190}Q${x + side * 330} ${y + 120} ${x + side * 200} ${y + 170}Q${x + side * 130} ${y + 60} ${x + side * 40} ${y + 40}Z`;
  inked(() => P(cloth, '#2f7a4c'));
  g.save(); g.clip(new Path2D(cloth));
  for (let n = 0; n < 24; n++) { const cx = x + side * (60 + (n % 8) * 78 + Math.floor(n / 8) * 30), cy = y - 60 + Math.floor(n / 8) * 86 + (n % 2) * 26; S(`M${cx} ${cy}a22 22 0 1 1 -16 -21a13 13 0 1 1 -4 22a6 6 0 1 1 5 -8`, '#f4ecd2', 6); }
  g.restore();
  at(x, y, 1, side * 0.1, () => inked(() => {
    for (const d of [-1, 1]) { E(d * 104, -34, 30, 40, '#b81f18', d * 0.6); E(d * 104, -34, 13, 21, '#eeb12f', d * 0.6); }
    P('M-104-46Q-100-106 0-108T104-46L116 50Q110 74 84 72H-84Q-110 74-116 50Z', '#d8261c');
    for (let n = -3; n <= 3; n++) E(n * 27, -100 + Math.abs(n) * 5, 22, 20, '#fffaf0');
    for (const d of [-1, 1]) {
      P(`M${d * 8}-50Q${d * 50}-96 ${d * 100}-56Q${d * 74}-62 ${d * 72}-44Q${d * 40}-60 ${d * 8}-50Z`, '#fffaf0');
      E(d * 46, -26, 29, 27, '#eeb12f'); E(d * 46, -24, 15, 15, INK); E(d * 41, -30, 5, 5, '#fff');
      E(d * 30, 22, 30, 26, '#d8261c'); E(d * 30, 28, 9, 7, INK);
      S(`M${d * 62} 24q${d * 26}-4 ${d * 32}-26`, '#eeb12f', 9);
    }
    R(-112, 52, 224, 30, '#eeb12f', 8);
    for (let n = -3; n <= 3; n++) S(`M${n * 30} 54v26`, '#8a5a10', 4);
    P('M-112 80l8 30 16-28ZM112 80l-8 30-16-28Z', '#fffaf0');
  }));
}

/* ---------- 1枚ぶん ---------- */

/**
 * Draws one moment on `ctx` (already sized to `px` square).
 * `run`: the last year's runner; `calls`: when somebody was called; returns nothing.
 * `snap`: a picture kept for good (real.js): how everybody looked is read from it, not worked out again.
 */
export function scene(ctx, px, y, t, calls = [], run = null, snap = null) {
  g = ctx;
  const { i, def } = y;
  g.save();
  g.scale(px / 1000, px / 1000);
  g.beginPath(); g.rect(0, 0, 1000, 1000); g.clip();
  yard(i, t);
  if (!run || run.p < 0.02) reflection(i);
  const look = (w) => (snap ? { ...snap.poses[w] } : run ? lastPose(y, w, t, run) : pose(y, w, t, calls));
  const m = y.mask;
  const back = def.who.filter((w) => ['jii', 'chichi', 'haha', 'ani'].includes(w));
  const dog = snap ? snap.dog : !run && nosy(y, t, calls) ? t - calls.filter((c) => c <= t).at(-1) - 2.1 - y.slow : null;
  const near = dog !== null;
  for (const w of back) person(w, look(w), i, t, m);
  if (run && run.p >= 0.5) me(run, i, t);
  for (const w of ['baa', 'oji', 'mio', 'imo', 'aka']) if (def.who.includes(w)) { const p = look(w); if (w === 'oji' && i === 7) p.weep = true; person(w, p, i, t, m); }
  if (def.who.includes('tab')) tablet(look('tab'));
  if (def.who.includes('inu') && !near) person('inu', look('inu'), i, t, m);
  if (run && run.p < 0.5) { E(500, 968, 250, 24, '#a9cfe0'); S('M360 962l110-6M520 976l130-7', '#eef8fc', 7); me(run, i, t); }
  for (const e of snap ? snap.events : y.events) {
    const s = snap ? e.s : t - e.at;
    if (e.kind === 'shishi' && s > 0 && s < LION) lion(e.on, i, s);
    if (e.kind === 'bird' && s > 0 && s < BIRD) { const x = 960 - (s / BIRD) * 940, f = Math.sin(s * 22) * 24; at(x, 168 - Math.sin((s / BIRD) * 3) * 50, 1.2, 0, () => { P(`M-34 0Q0-18 34 6 0 16-34 0Z`, '#3a3f4a'); P(`M-8-4Q4 ${-30 - f} 34 ${-34 - f} 22-6 10 2Z`, '#565d6b'); P('M-34 0l-12-3 12-4Z', '#e09a3a'); }); }
    if (e.kind === 'snow' && s > -1.1 && s < 0.3) { const [x] = SPOT[e.on]; for (let k = 0; k < 9; k++) E(x - 50 + hash(k) * 100, 110 + ((s + 1.1) * 190 * (0.5 + hash(k + 5))) % 200, 4 + hash(k + 3) * 6, 4 + hash(k + 3) * 5, '#fff'); }
    if (e.kind === 'truck' && s > 0 && s < TRUCK) truck(s);
  }
  if (def.heavy || i === 7 || i === 9) for (let k = 0; k < (def.heavy ? 90 : 36); k++) { const v = 60 + hash(k) * 90; E((hash(k + 7) * 1100 + Math.sin(t + k) * 26) % 1000, (hash(k + 3) * 1000 + t * v) % 1000, 3 + hash(k + 11) * 5, 3 + hash(k + 11) * 5, '#ffffffdd'); }
  if (near) {
    const d = dog;
    const k = Math.min(1, d / 0.35, Math.max(0, (1.6 - d) / 0.3));
    at(520, 1330 - 560 * k, 3.5, Math.sin(d * 9) * 0.04, () => inked(() => WHO.inu({ look: [0, 0.4], lid: 1, mouth: 'flat', skin: '#c98a4b' })));
  }
  g.restore();
}

/** From in front of the camera to the gap: x, y of the head, and size. */
function way(p) {
  const k = 1 - (1 - p) ** 1.5;
  return [GAP[0] + 40 * (1 - k), 850 + (GAP[1] - 850) * k, 1.9 - 0.93 * k];
}
function me(run, i, t) {
  const [x, y, s] = way(run.p);
  const p = { ...myPose(run), skin: SKIN.me };
  const coat = '#ffe500', hair = '#3a2c2a';
  if (run.phase === 'slip') {
    const k = Math.min(1, run.since / 0.22);
    at(x, y + 200 * s * k, s, 1.35 * k, () => inked(() => backView(coat, hair, 0, true)));
    return;
  }
  if (p.back && run.phase !== 'turn') { at(x, y + Math.abs(Math.sin(run.p * 46)) * -14, s, Math.sin(run.p * 46) * 0.05, () => inked(() => backView(coat, hair, Math.sin(run.p * 46)))); return; }
  at(x, y + Math.sin(t * 1.6) * 1.6, s, 0, () => inked(() => {
    P('M-96 330V160Q-90 100-28 88H28Q90 100 96 160V330Z', coat);
    S('M0 130V330', '#d9c200', 6); P('M-44 84Q0 122 44 84L50 108Q0 140-50 108Z', '#f7f4ec');
    E(0, -78, 27, 25, hair);
    E(0, -12, 72, 72, hair);
    P('M-56-26Q-54-66 0-66T56-26V14Q50 64 0 76-50 64-56 14Z', SKIN.me);
    P('M-62 0Q-66-76 0-78T62 0Q50-30 34-36 14-20-10-38-40-30-62 0Z', hair);
    const q = run.phase === 'turn' ? { ...p, look: [0.9, 0], lid: 1 } : p;
    eyes(run.phase === 'turn' ? 18 : 0, 2, 26, 14, q, { brow: { up: 24, arc: 7, c: hair, w: 6 } });
    cheeks(0, 27, 38, 12, '#ee7f7488'); E(0, 20, 6, 5, '#d79c7b'); E(-30, 40, 3, 3, '#8a5a45');
    mouth(0, 38, 44, 'smile');
  }));
}
function backView(coat, hair, sw, down) {
  S(`M-34 300l${-10 - sw * 14} 130M34 300l${10 - sw * 14} 130`, '#3d4a63', 42);
  P('M-96 330V160Q-90 100-28 88H28Q90 100 96 160V330Z', coat); S('M0 150V326', '#d9c200', 5);
  S(`M-88 170Q-130 ${230 + sw * 26}-${116} ${280 - sw * 40}M88 170Q130 ${230 - sw * 26} 116 ${280 + sw * 40}`, coat, 38);
  if (down) S('M-88 170Q-150 120-150 60M88 170Q150 120 150 60', coat, 38);
  R(-19, 44, 38, 50, SKIN.me, 10); P('M-46 82Q0 112 46 82L50 108Q0 134-50 108Z', '#f7f4ec');
  E(-62, 6, 11, 17, SKIN.me); E(62, 6, 11, 17, SKIN.me);
  E(0, -12, 68, 74, hair); E(0, -80, 28, 26, hair); S('M-40-20q40 34 80 0', '#54413c', 5);
}

/** Where a face is, for the marks on a developed picture. */
export function faceAt(who, i) {
  if (who === 'me') return GAP;
  let [x, y] = SPOT[who];
  if (who === 'imo') y += 62 - i * 9;
  if (who === 'ani') y += (5 - Math.min(i, 5)) * 9;
  if (who === 'aka' && i === 9) [x, y] = [900, 800];
  return [x, y];
}
export const yearName = (i) => `${FIRST + i}年`;

/* ---------- 現像: 撮れた写真は、版画のように、ふちが少しゆれる ---------- */

let field = null;
/** Smooth wobble of ±3 px, worked out once. */
function wobble(n) {
  if (field?.n === n) return field;
  const cell = 17, w = Math.ceil(n / cell) + 2;
  const make = (seed) => {
    const v = Float32Array.from({ length: w * w }, (_, k) => hash(k * 1.37 + seed) * 2 - 1);
    const out = new Float32Array(n * n);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const [a, b] = [x / cell, y / cell], [c, d] = [a | 0, b | 0], u = a - c, q = b - d, k = d * w + c;
      const [e, f] = [u * u * (3 - 2 * u), q * q * (3 - 2 * q)];
      out[y * n + x] = ((v[k] * (1 - e) + v[k + 1] * e) * (1 - f) + (v[k + w] * (1 - e) + v[k + w + 1] * e) * f) * 2.7;
    }
    return out;
  };
  return (field = { n, dx: make(3), dy: make(71) });
}
export function develop(cv) {
  try {
    const n = cv.width, c = cv.getContext('2d'), { dx, dy } = wobble(n);
    const from = c.getImageData(0, 0, n, n), to = c.createImageData(n, n);
    const [a, b] = [new Uint32Array(from.data.buffer), new Uint32Array(to.data.buffer)];
    const lim = (v) => (v < 0 ? 0 : v >= n ? n - 1 : v | 0);
    for (let k = 0, y = 0; y < n; y++) for (let x = 0; x < n; x++, k++) b[k] = a[lim(y + dy[k]) * n + lim(x + dx[k])];
    c.putImageData(to, 0, 0);
  } catch { /* the picture stays as it is */ }
  return cv;
}
