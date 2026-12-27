'use strict';
// 重箱づめ: 4x4 の重箱に36枚のおせち札を詰める、1人用カード配置パズル。
const SLUG = 'jubako-zume';
// 2つの画面: 3:4 の固定の絵（PC など）と、縦長のスマホ用（幅420・高さは画面に合わせる）
let W = 720;
let H = 960;
let tall = false;
const TALL_W = 420;
const TALL_MIN_H = 680;
const touchOnly = !!(window.matchMedia && window.matchMedia('(hover: none)').matches);
// 盤と手元の置き場所。layout() が画面の形に合わせて決める
let CELL, PITCH, GX, GY, CUR, NXT, HOLD, BTN_HELP, BTN_SND, ROW_X, ROW_W, COL_Y, TAG_H, TRAY_Y;
function layout() {
  if (!tall) {
    CELL = 118; PITCH = 126; GX = 46; GY = 144; TRAY_Y = 742;
    CUR = { x: 40, y: 772, s: 160 };
    NXT = { x: 236, y: 808, s: 100 };
    HOLD = { cx: 420, cy: 868, r: 62, s: 82 };
    BTN_HELP = { x: 520, y: 800, w: 170, h: 60 };
    BTN_SND = { x: 520, y: 868, w: 170, h: 60 };
    return;
  }
  CELL = 77; PITCH = 82; GX = 14; ROW_X = 348; ROW_W = 66; TAG_H = 74;
  const cur = Math.max(130, Math.min(170, H - 546));
  TRAY_Y = H - cur - 66;
  // 余った高さは、盤の上と下に分ける
  GY = 74 + Math.max(0, Math.min(90, (TRAY_Y - 480) * 0.45));
  COL_Y = GY + PITCH * 4 + 3 + TAG_H / 2;
  const cy = TRAY_Y + 26;
  CUR = { x: 210 - cur / 2, y: cy, s: cur };
  NXT = { x: 22, y: cy + (cur - 84) / 2, s: 84 };
  HOLD = { cx: 355, cy: cy + cur / 2, r: 57, s: 80 };
  BTN_HELP = { x: 168, y: 9, w: 86, h: 50 };
  BTN_SND = { x: 260, y: 9, w: 56, h: 50 };
}
const SANS = '-apple-system, BlinkMacSystemFont, "Hiragino Sans", "Hiragino Kaku Gothic ProN", "Noto Sans JP", "Yu Gothic UI", Meiryo, sans-serif';
// 黒と朱の漆、金、白木の紙。見た目の道具は urushi.js
const C = {
  bg: '#140d0c', card: '#f3e4c3', ink: '#f3e4c3', sub: '#d8c49a', onInk: '#140d0c', soft: '#2a1a17', soft2: '#3b2420',
  hi: '#e2ae49', hiSoft: '#e2ae49', onHi: '#140d0c', dim: 'rgba(13,8,7,0.72)', red: '#a8161c', gold: '#d9a441',
};
const canvas = document.getElementById('game');
let ctx = canvas.getContext('2d'); // photo.js が絵をかく間だけ差しかえる
let scale = 1;
let offsetX = 0;
let offsetY = 0;
let bgCache = null;

function resize() {
  const dpr = window.devicePixelRatio || 1;
  canvas.width = Math.max(1, Math.round(window.innerWidth * dpr));
  canvas.height = Math.max(1, Math.round(window.innerHeight * dpr));
  tall = window.innerHeight > window.innerWidth * 1.4;
  if (tall) {
    W = TALL_W;
    scale = Math.min(canvas.width / W, canvas.height / TALL_MIN_H);
    H = canvas.height / scale;
  } else {
    W = 720;
    H = 960;
    scale = Math.min(canvas.width / W, canvas.height / H);
  }
  layout();
  offsetX = (canvas.width - W * scale) / 2;
  offsetY = (canvas.height - H * scale) / 2;
  bgCache = null;
}
window.addEventListener('resize', resize);
resize();

// ---------- storage ----------
function lsGet(k) {
  try {
    return localStorage.getItem(k);
  } catch (e) {
    return null;
  }
}
function lsSet(k, v) {
  try {
    localStorage.setItem(k, v);
  } catch (e) {}
}

// ---------- scoring ----------
const SUITS = [
  { kanji: '紅' },
  { kanji: '金' },
  { kanji: '黒' },
  { kanji: '緑' },
];
const NUM = ['', '一', '二', '三', '四', '五', '六', '七', '八', '九'];
// 色は4つしかなく、1つの列に同じ色を入れるだけなら考えなくてもできるので、安い。
// 前は同じ色が60点で、横の列にも四色の15点がつき、色で分けるだけの人（まん中245点）が、よく考える人（235点）に勝っていた
const HANDS = [
  { name: '四つぞろい', pts: 160, desc: '同じ数が4つ' },
  { name: '彩りの順', pts: 150, desc: '同じ色で4つ連続（並びは自由）' },
  { name: '順', pts: 60, desc: '4つ連続の数（並びは自由）' },
  { name: '三つぞろい', pts: 50, desc: '同じ数が3つ' },
  { name: '二つぞろい×2', pts: 35, desc: '同じ数のペアが2組' },
  { name: '同じ色', pts: 20, desc: '4つとも同じ色' },
  { name: 'ひと組', pts: 10, desc: '同じ数のペアが1組' },
];
function evalLine(c) {
  const ns = c.map((x) => x.n).sort((a, b) => a - b);
  const cnt = {};
  ns.forEach((n) => (cnt[n] = (cnt[n] || 0) + 1));
  const m = Object.values(cnt).sort((a, b) => b - a);
  const straight = m[0] === 1 && ns[3] - ns[0] === 3;
  const flush = c.every((x) => x.s === c[0].s);
  const four = new Set(c.map((x) => x.s)).size === 4;
  let name = 'そろわず';
  let pts = 0;
  if (m[0] === 4) [name, pts] = ['四つぞろい', 160];
  else if (straight && flush) [name, pts] = ['彩りの順', 150];
  else if (flush) [name, pts] = ['同じ色', 20];
  else if (straight) [name, pts] = ['順', 60];
  else if (m[0] === 3) [name, pts] = ['三つぞろい', 50];
  else if (m[0] === 2 && m[1] === 2) [name, pts] = ['二つぞろい×2', 35];
  else if (m[0] === 2) [name, pts] = ['ひと組', 10];
  const bonus = four && pts ? 10 : 0; // 四色は数で役ができた列にだけ
  return { name, pts, bonus, total: pts + bonus };
}
const LINES = [];
for (let i = 0; i < 4; i++) LINES.push([0, 1, 2, 3].map((c) => i * 4 + c)); // rows 0-3
for (let i = 0; i < 4; i++) LINES.push([0, 1, 2, 3].map((r) => r * 4 + i)); // cols 4-7
const RANKS = [
  { min: 0, name: 'ふだんのお弁当' },
  { min: 130, name: 'まずまずのおせち' },
  { min: 190, name: 'なかなかのおせち' },
  { min: 250, name: '料亭のおせち' },
  { min: 330, name: '家宝の重箱' },
];
function rankOf(score) {
  let r = 0;
  RANKS.forEach((x, i) => {
    if (score >= x.min) r = i;
  });
  return r;
}

// ---------- random ----------
function mulberry32(a) {
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function hash(n) {
  n = Math.imul(n ^ 0x9e3779b9, 0x85ebca6b);
  n ^= n >>> 13;
  n = Math.imul(n, 0xc2b2ae35);
  return (n ^ (n >>> 16)) >>> 0;
}
function jstToday() {
  const d = new Date(Date.now() + 9 * 3600 * 1000);
  const y = d.getUTCFullYear();
  const m = d.getUTCMonth() + 1;
  const day = d.getUTCDate();
  return { ymd: y * 10000 + m * 100 + day, m, day };
}
// ---------- daily days / streak (shared protocol: arcade:daily:<slug>) ----------
const DAILY_KEY = 'arcade:daily:' + SLUG;
function ymdStr(n) {
  const s = String(n);
  return s.slice(0, 4) + '-' + s.slice(4, 6) + '-' + s.slice(6, 8);
}
function shiftYmd(ymd, n) {
  return new Date(Date.parse(ymd + 'T00:00:00Z') + n * 86400e3).toISOString().slice(0, 10);
}
function streakOf(days, today) {
  const s = new Set(days);
  // 1日休んでもつながる（休んだ日は数えない）。2日続けて休むと終わり。src/lib/daily.ts と同じ
  let d = today;
  if (!s.has(d)) d = shiftYmd(today, -1);
  if (!s.has(d)) d = shiftYmd(today, -2);
  let n = 0;
  while (s.has(d)) {
    n++;
    const prev = shiftYmd(d, -1);
    d = s.has(prev) ? prev : shiftYmd(d, -2);
  }
  return n;
}
function loadDays() {
  try {
    const a = JSON.parse(lsGet(DAILY_KEY) || '[]');
    return Array.isArray(a) ? a.filter((x) => typeof x === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(x)) : [];
  } catch (e) {
    return [];
  }
}
function markDailyDone(ymdNum) {
  const days = Array.from(new Set(loadDays().concat(ymdStr(ymdNum)))).sort().slice(-400);
  lsSet(DAILY_KEY, JSON.stringify(days));
}
function currentStreak() {
  return streakOf(loadDays(), ymdStr(jstToday().ymd));
}
// 遊びに来られるよう、コピーする文の最後にゲームのページの URL を付ける（サイトの「いまの結果をコピー」と同じ形）
function postResult(text, day) {
  const msg = { type: 'arcade:result', slug: SLUG, text };
  if (day) msg.day = day;
  try {
    msg.image = jubakoPhoto();
  } catch (e) {
    /* 絵が描けなくても、文は送る */
  }
  try {
    parent.postMessage(msg, location.origin);
  } catch (e) {}
}
function makeDeck(rand) {
  const d = [];
  for (let s = 0; s < 4; s++) for (let n = 1; n <= 9; n++) d.push({ n, s });
  for (let i = d.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [d[i], d[j]] = [d[j], d[i]];
  }
  return d;
}

// ---------- records ----------
// 2026-12-24 に点のつけ方を替えたので、前の「さいこう」とは別に数える
let best = parseInt(lsGet('jubako-zume:best2') || '0', 10) || 0;
const oldBest = parseInt(lsGet('jubako-zume:best') || '0', 10) || 0;
function dailyBest(ymd) {
  try {
    const o = JSON.parse(lsGet('jubako-zume:daily2') || 'null');
    if (o && o.date === ymd) return o.best | 0;
  } catch (e) {}
  return 0;
}
function publishRecord() {
  if (best <= 0) return;
  try {
    localStorage.setItem(
      'arcade:record:' + SLUG,
      JSON.stringify({ label: 'さいこう ' + best + '点' + (currentStreak() >= 2 ? '・' + currentStreak() + '日続けています' : ''), updatedAt: Date.now() }),
    );
  } catch (e) {}
}
let sound = lsGet('jubako-zume:sound') !== '0';

// ---------- audio ----------
let actx = null;
let master = null;
let noiseBuf = null;
function ensureAudio() {
  if (!sound) return;
  try {
    if (!actx) {
      actx = new (window.AudioContext || window.webkitAudioContext)();
      master = actx.createGain();
      master.gain.value = 0.55;
      master.connect(actx.destination);
      noiseBuf = actx.createBuffer(1, Math.floor(actx.sampleRate * 0.08), actx.sampleRate);
      const ch = noiseBuf.getChannelData(0);
      for (let i = 0; i < ch.length; i++) ch[i] = Math.random() * 2 - 1;
    }
    if (actx.state === 'suspended') actx.resume();
  } catch (e) {
    actx = null;
  }
}
const SCALE = [293.66, 329.63, 392, 440, 493.88, 587.33, 659.25, 783.99, 880, 987.77];
function pluck(freq, when, vol, dur) {
  if (!actx || !sound) return;
  const t0 = actx.currentTime + when;
  const g = actx.createGain();
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.linearRampToValueAtTime(vol, t0 + 0.006);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  g.connect(master);
  const o = actx.createOscillator();
  o.type = 'triangle';
  o.frequency.setValueAtTime(freq * 1.01, t0);
  o.frequency.exponentialRampToValueAtTime(freq, t0 + 0.05);
  o.connect(g);
  o.start(t0);
  o.stop(t0 + dur + 0.05);
  const g2 = actx.createGain();
  g2.gain.setValueAtTime(vol * 0.35, t0);
  g2.gain.exponentialRampToValueAtTime(0.0001, t0 + dur * 0.4);
  g2.connect(master);
  const o2 = actx.createOscillator();
  o2.type = 'sine';
  o2.frequency.value = freq * 2;
  o2.connect(g2);
  o2.start(t0);
  o2.stop(t0 + dur * 0.5);
}
function sfxPlace() {
  if (!actx || !sound) return;
  const t0 = actx.currentTime;
  const src = actx.createBufferSource();
  src.buffer = noiseBuf;
  const bp = actx.createBiquadFilter();
  bp.type = 'bandpass';
  bp.frequency.value = 950;
  bp.Q.value = 3;
  const g = actx.createGain();
  g.gain.setValueAtTime(0.5, t0);
  g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.07);
  src.connect(bp);
  bp.connect(g);
  g.connect(master);
  src.start(t0);
  const o = actx.createOscillator();
  o.type = 'sine';
  o.frequency.setValueAtTime(230, t0);
  o.frequency.exponentialRampToValueAtTime(110, t0 + 0.09);
  const g2 = actx.createGain();
  g2.gain.setValueAtTime(0.35, t0);
  g2.gain.exponentialRampToValueAtTime(0.001, t0 + 0.12);
  o.connect(g2);
  g2.connect(master);
  o.start(t0);
  o.stop(t0 + 0.15);
}
function sfxSwap() {
  pluck(SCALE[3], 0, 0.12, 0.25);
  pluck(SCALE[5], 0.07, 0.1, 0.3);
}
function tierOf(total) {
  return total >= 150 ? 4 : total >= 50 ? 3 : total >= 25 ? 2 : total >= 10 ? 1 : 0;
}
function sfxChime(total) {
  if (total <= 0) {
    pluck(196, 0, 0.12, 0.4);
    return;
  }
  const tier = tierOf(total);
  const seq = SCALE.slice(tier, tier + 1 + tier);
  seq.forEach((f, i) => pluck(f, i * 0.09, 0.2, 1.1));
}
function sfxFinal(rank) {
  const n = 4 + rank * 1;
  for (let i = 0; i < n; i++) pluck(SCALE[Math.min(i, 9)], i * 0.11, 0.2, 1.4);
  const t = n * 0.11 + 0.1;
  [0, 2, 4].forEach((k) => pluck(SCALE[k + 2] * (rank > 2 ? 1 : 0.5), t, 0.16, 1.8));
  if (rank >= 3) pluck(SCALE[9], t + 0.15, 0.14, 2);
}

// ---------- geometry ----------
const cellXY = (i) => ({ x: GX + (i & 3) * PITCH, y: GY + (i >> 2) * PITCH });

// ---------- text / shape helpers ----------
function rr(x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
function txt(str, x, y, size, color, align, weight, maxW) {
  const wt = weight === 'normal' ? '500' : '800';
  ctx.font = `${wt} ${size}px ${SANS}`;
  ctx.textAlign = align || 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = color;
  if (maxW && ctx.measureText(str).width > maxW) {
    const s2 = Math.floor((size * maxW) / ctx.measureText(str).width);
    ctx.font = `${wt} ${s2}px ${SANS}`;
  }
  ctx.fillText(str, x, y);
}
function ease(t) {
  return 1 - Math.pow(1 - Math.min(1, Math.max(0, t)), 3);
}
function easeBack(t) {
  t = Math.min(1, Math.max(0, t));
  const c = 1.9;
  return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2);
}
const inRect = (p, x, y, w, h) => p.x >= x && p.x <= x + w && p.y >= y && p.y <= y + h;

function drawCard(card, x, y, s, o) {
  o = o || {};
  ctx.save();
  ctx.translate(x + s / 2, y + s / 2);
  if (o.rot) ctx.rotate(o.rot);
  if (o.sc) ctx.scale(o.sc, o.sc);
  ctx.translate(-s / 2, -s / 2);
  if (o.alpha != null) ctx.globalAlpha = o.alpha;
  ctx.save();
  rr(0, 0, s, s, s * 0.07);
  ctx.clip();
  ctx.drawImage(uruPicture(card), 0, 0, s, s);
  ctx.restore();
  ctx.strokeStyle = C.gold;
  ctx.lineWidth = Math.max(1.4, s * 0.014);
  rr(0, 0, s, s, s * 0.07);
  ctx.stroke();
  // 色の名は、すみの小さな漆の板に
  const kf = Math.max(s * 0.115, tall ? 14 : 13);
  const b = kf * 1.36;
  ctx.fillStyle = '#0d0807';
  const nb = Math.max(s * 0.36, b * 1.3);
  ctx.beginPath();
  ctx.roundRect(1, 1, nb, nb, [s * 0.06, 0, nb * 0.25, 0]);
  ctx.fill();
  kai(NUM[card.n], 1 + nb / 2, 1 + nb * 0.82, nb * 0.88, '#ffe7ad', 'center');
  ctx.fillStyle = '#0d0807';
  ctx.beginPath();
  ctx.roundRect(s - b - 1, 1, b, b, [0, s * 0.06, 0, b * 0.35]);
  ctx.fill();
  kai(SUITS[card.s].kanji, s - b / 2 - 1, 1 + b / 2 + kf * 0.36, kf, '#f3e4c3', 'center');
  ctx.restore();
}

// ---------- static background ----------
function buildBg() {
  const c = document.createElement('canvas');
  c.width = canvas.width;
  c.height = canvas.height;
  const bctx = c.getContext('2d');
  bctx.fillStyle = C.bg;
  bctx.fillRect(0, 0, c.width, c.height);
  bctx.setTransform(scale, 0, 0, scale, offsetX, offsetY);
  paintBg(bctx);
  return c;
}
function paintBg(c) {
  c.fillStyle = C.bg;
  c.fillRect(0, 0, W, H);
  // 下の、朱の盆
  if (tall) lacquer(c, 6, TRAY_Y + 3, W - 12, H - TRAY_Y - 9, 10, '#7d1015', 5);
  else lacquer(c, 16, 740, 688, 200, 12, '#7d1015', 6);
  // 重箱。外は黒、中は朱、仕切りは金
  if (tall) lacquer(c, GX - 7, GY - 7, PITCH * 4 + 9, PITCH * 4 + 9, 10, '#0d0807');
  else lacquer(c, 18, 116, 552, 552, 14, '#0d0807', 7);
  for (let i = 0; i < 16; i++) {
    const p = cellXY(i);
    lacquer(c, p.x, p.y, CELL, CELL, 6, C.red);
    c.fillStyle = 'rgba(13,8,7,0.34)';
    c.fillRect(p.x + 2, p.y + 2, CELL - 4, CELL * 0.07);
    c.fillRect(p.x + 2, p.y + 2, CELL * 0.055, CELL - 4);
  }
}
function sub(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
}

// ---------- game state ----------
let state = 'title'; // title | playing | ending | over | taught（はじめての3枚が終わった）
let t = 0;
let mode = 'daily'; // daily | free | first（はじめての人のさいごの3枚だけ）
let dayInfo = jstToday();
let deck = [];
let di = 0;
let curCard = null;
let nxtCard = null;
let holdCard = null;
let board = [];
let placedN = 0;
let swapped = false;
let anims = {}; // cell -> {t0, fx, fy, fs}
let lineRes = []; // 8 entries
let pending = [];
let scoreTarget = 0;
let scoreShown = 0;
let finishAt = 0;
let resultAt = 0;
let final = null; // {total, newBest}
let curPopAt = 0;
let holdPopAt = -9;
let showHelp = false;
let cursor = 5;
let kbActive = false;
let hover = -1;
let drag = null;
let pick = -1; // 指で遊ぶとき: 1回目のタップで仮に置く仕切り
let pickTold = false;
let particles = [];
let toast = { text: '', until: 0 };
let ui = [];
let pressedId = null;

function startGame(m, cards) {
  mode = m;
  dayInfo = jstToday();
  const rand = m === 'daily' ? mulberry32(dayInfo.ymd) : mulberry32((Math.random() * 4294967296) >>> 0);
  deck = cards || makeDeck(rand);
  jubakoRibbons = [];
  di = 0;
  curCard = deck[di++];
  nxtCard = deck[di++];
  holdCard = null;
  board = Array(16).fill(null);
  placedN = 0;
  swapped = false;
  anims = {};
  lineRes = Array(8).fill(null);
  pending = [];
  scoreTarget = 0;
  scoreShown = 0;
  final = null;
  particles = [];
  showHelp = false;
  drag = null;
  pick = -1;
  cursor = 5;
  curPopAt = t;
  state = 'playing';
}

// 持ち上げた札の場所。縦長の画面では小さくして指の上に出し、置く仕切りが隠れないようにする
function dragRect(p) {
  if (tall) return { x: p.x - 46, y: p.y - 116, s: 92 };
  return { x: p.x - CUR.s / 2, y: p.y - CUR.s / 2, s: CUR.s };
}
function fromRect(o) {
  return o || { x: CUR.x, y: CUR.y, s: CUR.s };
}
function place(cell, from) {
  if (state !== 'playing' || !curCard || board[cell]) return;
  pick = -1;
  board[cell] = curCard;
  anims[cell] = { t0: t, f: fromRect(from) };
  placedN++;
  sfxPlace();
  let k = 0;
  let lastAt = t + 0.3;
  for (const li of [cell >> 2, 4 + (cell & 3)]) {
    if (LINES[li].every((i) => board[i])) {
      // わけを出すあいだは、つぎの列を待たせる
      const at = t + 0.38 + k * (mode === 'first' || jubakoLearn.read().length > 2 ? 2.4 : 0.55);
      pending.push({ li, at });
      lastAt = at;
      k++;
    }
  }
  swapped = false;
  if (placedN >= 16) {
    curCard = null;
    nxtCard = null;
    state = 'ending';
    if (mode === 'first') {
      // はじめからうまっていた列も、さいごに1つずつ数える
      jubakoLead.rest = LINES.map((_, li) => li).filter((li) => jubakoHidden(li) && !pending.some((q) => q.li === li));
      jubakoLead.rest.forEach((li, i) => pending.push({ li, at: (lastAt += i ? 0.35 : 2.6) }));
    }
    finishAt = lastAt + (mode === 'first' ? 1.2 : 1.7);
  } else {
    curCard = nxtCard;
    nxtCard = deck[di++];
    curPopAt = t;
    for (let n = 1; n <= 16; n++) {
      const i = (cell + n) % 16;
      if (!board[i]) {
        cursor = i;
        break;
      }
    }
  }
}
function doSwap() {
  if (mode === 'first' || state !== 'playing' || swapped || !curCard) return;
  if (holdCard) {
    [holdCard, curCard] = [curCard, holdCard];
  } else {
    holdCard = curCard;
    curCard = nxtCard;
    nxtCard = deck[di++];
  }
  swapped = true;
  curPopAt = t;
  holdPopAt = t;
  sfxSwap();
  jubakoSwapped();
}
function lineCenter(li) {
  if (tall) {
    if (li < 4) return { x: ROW_X + ROW_W / 2, y: GY + li * PITCH + CELL / 2 };
    return { x: GX + (li - 4) * PITCH + CELL / 2, y: COL_Y };
  }
  if (li < 4) return { x: 640, y: GY + li * PITCH + CELL / 2 };
  return { x: GX + (li - 4) * PITCH + CELL / 2, y: 702 };
}
function revealLine(li) {
  const res = evalLine(LINES[li].map((i) => board[i]));
  lineRes[li] = { res, t0: t };
  jubakoLight(li, res);
  scoreTarget += res.total;
  sfxChime(res.total);
  const c = lineCenter(li);
  const n = res.total >= 50 ? 18 : res.total > 0 ? 9 : 0;
  for (let i = 0; i < n; i++) {
    particles.push({
      x: c.x + (Math.random() - 0.5) * 80,
      y: c.y + (Math.random() - 0.5) * 20,
      vx: (Math.random() - 0.5) * 90,
      vy: -30 - Math.random() * 80,
      t0: t,
      life: 0.9 + Math.random() * 0.6,
      sz: 3 + Math.random() * 4,
    });
  }
}
function finishGame() {
  if (mode === 'first') {
    state = 'taught';
    jubakoTell(`8つの列で${scoreTarget}点。`);
    return;
  }
  const total = LINES.reduce((s, l) => s + evalLine(l.map((i) => board[i])).total, 0);
  const dayBest = dailyBest(dayInfo.ymd);
  const prevBest = best;
  let newBest = total > prevBest;
  if (total > best) {
    best = total;
    lsSet('jubako-zume:best2', String(best));
  }
  if (mode === 'daily' && total > dayBest) {
    lsSet('jubako-zume:daily2', JSON.stringify({ date: dayInfo.ymd, best: total }));
  }
  // きのうの自分とくらべるのは、その日の1回目だけ（2回目からはカードの順を知っている）
  const firstToday = mode === 'daily' && !loadDays().includes(ymdStr(dayInfo.ymd));
  if (mode === 'daily') markDailyDone(dayInfo.ymd);
  publishRecord();
  const ai = jubakoAi(deck, LINES, evalLine);
  final = { total, newBest, rank: rankOf(total), ai, mine: { board, lineRes } };
  if (mode === 'daily') postResult(dailyBody(), firstToday ? { date: ymdStr(dayInfo.ymd), value: total, unit: '点', hints: 0 } : null);
  state = 'over';
  resultAt = t;
  sfxFinal(final.rank);
}
/** できあがりの画面で、箱の中を AIの詰めかた・自分の詰めかた に入れかえる。 */
function showAi(on) {
  const { ai, mine } = final;
  if (on && !ai.lineRes) ai.lineRes = LINES.map((l) => ({ res: evalLine(l.map((i) => ai.board[i])), t0: 0 }));
  ai.lineRes?.forEach((lr) => (lr.t0 = t));
  anims = {};
  board = on ? ai.board : mine.board;
  lineRes = on ? ai.lineRes : mine.lineRes;
  scoreTarget = on ? ai.total : final.total;
  sfxSwap();
  jubakoTell(on ? `AIの重箱、${ai.total}点。` : `あなたの重箱、${final.total}点。`);
}
function dailyBody() {
  return `重箱づめ ${dayInfo.m}/${dayInfo.day} 今日の重箱 ${final.total}点「${RANKS[final.rank].name}」\n同じカードでAIは${final.ai.total}点` + (currentStreak() >= 2 ? `\n${currentStreak()}日続けています` : '');
}
// ---------- input ----------
function toLogical(e) {
  const rect = canvas.getBoundingClientRect();
  const dpr = canvas.width / rect.width;
  return { x: ((e.clientX - rect.left) * dpr - offsetX) / scale, y: ((e.clientY - rect.top) * dpr - offsetY) / scale };
}
function cellAt(p) {
  for (let i = 0; i < 16; i++) {
    const c = cellXY(i);
    if (inRect(p, c.x - 4, c.y - 4, PITCH, PITCH)) return i;
  }
  return -1;
}
function act(id) {
  switch (id) {
    case 'daily':
      return startGame('daily');
    case 'free':
      return startGame('free');
    case 'help':
      showHelp = !showHelp;
      return;
    case 'closehelp':
      showHelp = false;
      return;
    case 'sound':
      sound = !sound;
      lsSet('jubako-zume:sound', sound ? '1' : '0');
      ensureAudio();
      if (sound) sfxSwap();
      return;
    case 'swap':
      return doSwap();
    case 'firstdone':
      return jubakoFirstDone();
    case 'restart':
      return startGame(mode);
    case 'ai':
      return showAi(final.mine.board === board);
    case 'title':
      state = 'title';
      return;
  }
}
canvas.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  ensureAudio();
  const p = toLogical(e);
  kbActive = false;
  try {
    canvas.setPointerCapture(e.pointerId);
  } catch (err) {}
  for (let i = ui.length - 1; i >= 0; i--) {
    const b = ui[i];
    if (inRect(p, b.x, b.y, b.w, b.h)) {
      pressedId = b.id;
      return;
    }
  }
  if (state === 'playing' && !showHelp) {
    const c = cellAt(p);
    if (c >= 0) {
      if (board[c]) return;
      if (e.pointerType === 'mouse' || pick === c) {
        place(c);
      } else {
        // 指は1回目で仮に置き、同じ仕切りをもう一度さわると置く（さわった瞬間に置かれないように）
        pick = c;
        if (!pickTold && !tall && mode !== 'first') {
          pickTold = true;
          toast = { text: 'もう一度タップで置く', until: t + 1.6 };
        }
      }
      return;
    }
    if (curCard && inRect(p, CUR.x, CUR.y, CUR.s, CUR.s)) drag = { x: p.x, y: p.y, sx: p.x, sy: p.y, moved: false };
  }
});
canvas.addEventListener('pointermove', (e) => {
  const p = toLogical(e);
  if (drag) {
    drag.x = p.x;
    drag.y = p.y;
    if (Math.hypot(p.x - drag.sx, p.y - drag.sy) > 10) drag.moved = true;
  }
  hover = e.pointerType === 'mouse' && state === 'playing' ? cellAt(p) : -1;
});
window.addEventListener('pointerup', (e) => {
  const p = toLogical(e);
  if (pressedId) {
    const id = pressedId;
    pressedId = null;
    const b = ui.find((u) => u.id === id);
    if (b && inRect(p, b.x, b.y, b.w, b.h)) act(id);
    return;
  }
  if (drag) {
    const d = drag;
    drag = null;
    if (d.moved) {
      const c = cellAt(p);
      if (c >= 0 && !board[c]) place(c, dragRect(p));
    }
  }
});
window.addEventListener('pointercancel', () => {
  pressedId = null;
  drag = null;
});
window.addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const k = e.code;
  const onButton = state === 'title' && k === 'Space' && e.target instanceof HTMLButtonElement;
  if (!onButton && ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(k)) e.preventDefault();
  if (e.repeat && (k === 'Enter' || k === 'Space')) return;
  if (!howBox.hidden) return;
  // はじめの画面のボタンは、Enter・Space を自分で受ける
  if (state === 'title' && !showHelp && (k === 'Enter' || k === 'Space') && e.target instanceof HTMLButtonElement) return;
  ensureAudio();
  if (k === 'KeyM') return act('sound');
  if (k === 'KeyY') {
    if (state !== 'ending') showHelp = !showHelp;
    return;
  }
  if (showHelp) {
    if (k === 'Escape' || k === 'Enter' || k === 'Space') showHelp = false;
    return;
  }
  if (state === 'title') {
    if (k === 'Enter' || k === 'Space' || k === 'KeyD') {
      kbActive = true;
      begin('daily');
    } else if (k === 'KeyN' || k === 'KeyF') {
      kbActive = true;
      begin('free');
    }
    return;
  }
  if (state === 'playing') {
    // The first Enter/Space after mouse/touch play only shows the cursor, never places blindly.
    if (!kbActive && (k === 'Enter' || k === 'Space')) {
      kbActive = true;
      return;
    }
    kbActive = true;
    let r = cursor >> 2;
    let c = cursor & 3;
    if (k === 'ArrowUp') r = (r + 3) % 4;
    else if (k === 'ArrowDown') r = (r + 1) % 4;
    else if (k === 'ArrowLeft') c = (c + 3) % 4;
    else if (k === 'ArrowRight') c = (c + 1) % 4;
    else if (k === 'Enter' || k === 'Space') {
      if (!board[cursor]) place(cursor);
      return;
    } else if (k === 'KeyH' || k === 'KeyX') return doSwap();
    else return;
    cursor = r * 4 + c;
    return;
  }
  if (state === 'taught') {
    if (k === 'Enter' || k === 'Space') jubakoFirstDone();
    else if (k === 'Escape') state = 'title';
    return;
  }
  if (state === 'over') {
    if (k === 'KeyR') startGame(mode);
    else if (k === 'Escape') state = 'title';
    else if (k === 'Enter' || k === 'Space') {
      startGame(mode);
    }
  }
});
window.addEventListener('keyup', () => {});

// ---------- drawing ----------
function btn(id, x, y, w, h, label, o) {
  o = o || {};
  // 小さなボタンは、指で押しやすいよう、さわれる範囲を少し広げる
  const pad = h < 70 ? 4 : 0;
  ui.push({ id, x: x - pad, y: y - pad, w: w + pad * 2, h: h + pad * 2 });
  const pressed = pressedId === id;
  ctx.save();
  if (pressed) ctx.translate(0, 2);
  ctx.fillStyle = o.primary ? '#c21c22' : pressed ? C.soft2 : '#0d0807';
  rr(x, y, w, h, 6);
  ctx.fill();
  ctx.strokeStyle = C.gold;
  ctx.lineWidth = o.primary ? 2.4 : 1.6;
  rr(x + 1, y + 1, w - 2, h - 2, 5);
  ctx.stroke();
  const col = o.primary ? '#ffffff' : C.ink;
  kai(label, x + w / 2, y + h / 2 + (o.size || 26) * 0.35, o.size || 26, col, 'center', w - (o.inner || 24));
  ctx.restore();
}
function paper(x, y, w, h) {
  ctx.fillStyle = '#f3e4c3';
  ctx.fillRect(x, y, w, h);
}
// 縦長の画面の役の札: 名前は切れ目のよいところで2行にする
const NAME_LINES = { '四つぞろい': ['四つ', 'ぞろい'], '三つぞろい': ['三つ', 'ぞろい'], '二つぞろい×2': ['二つ', 'ぞろい×2'] };
/** 役のついた列の札。上の役は朱に金、つぎは金、ほかは白木 */
function tagLook(total) {
  return total >= 150 ? ['#c21c22', '#ffffff', C.gold] : total >= 50 ? [C.hi, '#140d0c', null] : total ? ['#f3e4c3', '#140d0c', null] : ['#140d0c', '#a08d6a', '#4a332b'];
}
function drawTallTag(cx, cy, w, lr) {
  const sc = easeBack((t - lr.t0) / 0.5);
  if (sc <= 0) return;
  const res = lr.res;
  const h = TAG_H;
  const lines = [...(NAME_LINES[res.name] || [res.name])];
  const [back, fg, edge] = tagLook(res.total);
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(sc, sc);
  ctx.fillStyle = back;
  rr(-w / 2, -h / 2, w, h, 4);
  ctx.fill();
  if (edge) {
    ctx.strokeStyle = edge;
    ctx.lineWidth = 1.6;
    ctx.stroke();
  }
  if (res.bonus) lines.push('四色');
  const size = lines.length > 2 ? 14 : 15;
  let y = -(lines.length * 17) / 2 + 3;
  lines.forEach((l) => {
    txt(l, 0, y, size, fg, 'center', 'bold');
    y += 17;
  });
  kai(`${res.total}`, 0, y + 5, 21, fg, 'center');
  ctx.restore();
}
function drawTag(cx, cy, w, h, lr, row) {
  const sc = easeBack((t - lr.t0) / 0.5);
  if (sc <= 0) return;
  const res = lr.res;
  const [back, fg, edge] = tagLook(res.total);
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(sc, sc);
  ctx.fillStyle = back;
  rr(-w / 2, -h / 2, w, h, 5);
  ctx.fill();
  if (edge) {
    ctx.strokeStyle = edge;
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  txt(res.name + (res.bonus ? '・四色' : ''), 0, -h * 0.1, row ? 18 : 17, fg, 'center', 'bold', w - 12);
  kai(`${res.total}`, 0, h * 0.38, row ? 26 : 23, fg, 'center');
  ctx.restore();
}
// うまっていない列の札: いま置いてある札（と、置こうとしている札）で、まだ何になれるか
const nerai = { key: '', list: [] };
function neraiOf(at) {
  const key = [mode, placedN, at, curCard && curCard.s * 9 + curCard.n, deck[0].s * 9 + deck[0].n, deck[1].s * 9 + deck[1].n].join();
  if (nerai.key === key) return nerai.list;
  const on = (i) => (i === at ? curCard : board[i]);
  const rest = deck.filter((c) => !board.includes(c) && !(at >= 0 && c === curCard));
  nerai.key = key;
  nerai.list = LINES.map((l) => {
    const cards = l.map(on).filter(Boolean);
    return cards.length ? jubakoNerai(cards, rest, evalLine) : null;
  });
  return nerai.list;
}
function drawNerai(c, w, h, look, hot) {
  const dead = look && look.name && !look.pts;
  // これからなれる役は、うすい金の線だけの札に
  if (hot && !dead) {
    ctx.fillStyle = C.hi;
    rr(c.x - w / 2, c.y - h / 2, w, h, 4);
    ctx.fill();
  } else {
    ctx.strokeStyle = look ? '#7a5a26' : '#3d2a22';
    ctx.lineWidth = 1.4;
    rr(c.x - w / 2 + 1, c.y - h / 2 + 1, w - 2, h - 2, 4);
    ctx.stroke();
  }
  if (!look) return;
  const fg = hot ? (dead ? C.ink : C.onHi) : C.sub;
  const wait = look.left ? `あと${look.left}枚` : '';
  const pts = look.name && `${look.pts}点`;
  if (tall) {
    const lines = [wait, ...(look.name ? [...(NAME_LINES[look.name] || [look.name]), pts] : [])].filter(Boolean);
    let y = c.y - ((lines.length - 1) * 17) / 2 + 5.5;
    for (const l of lines) {
      txt(l, c.x, y, 15, fg, 'center', l === wait ? 'normal' : 'bold', w - 2);
      y += 17;
    }
    return;
  }
  if (!look.name) return txt(wait, c.x, c.y + 6, 17, fg, 'center', 'bold');
  txt(look.name, c.x, c.y - h * 0.08, w > 120 ? 19 : 17, fg, 'center', 'bold', w - 12);
  txt([wait, pts].filter(Boolean).join('・'), c.x, c.y + h * 0.33, 16, fg, 'center', 'bold', w - 12);
}
/** 仮に置いた札で、いちばんよくなる列の役を、ひとことで。 */
function neraiSay() {
  const [a, b] = [pick >> 2, 4 + (pick & 3)].map((li) => nerai.list[li]).sort((x, y) => (y ? y.pts : 0) - (x ? x.pts : 0));
  const look = a && a.pts ? a : b;
  const hand = look && HANDS.find((x) => x.name === look.name);
  return hand ? `${look.name}＝${hand.desc.replace(/（.*）/, '')}。` : '';
}
function drawHeader() {
  if (state === 'over' && board === final.ai.board) {
    kai(`AIの重箱 ${final.ai.total}点`, tall ? 14 : 28, tall ? 32 : 62, tall ? 24 : 44, C.hi, 'left');
    txt('先のカードは知らずに同じ順で詰めた', tall ? 14 : 30, tall ? 56 : 98, tall ? 15 : 20, C.sub, 'left', 'bold');
    return;
  }
  if (tall) {
    kai(mode === 'first' ? 'まず3枚だけ' : mode === 'daily' ? '今日の重箱' : 'ふだんの重箱', 14, 32, 22, C.ink, 'left', 148);
    txt(state === 'over' ? (mode === 'daily' ? `${dayInfo.m}月${dayInfo.day}日` : 'できあがり') : `あと${16 - placedN}か所`, 14, 55, 15, C.sub, 'left', 'bold');
    if (state === 'over') return;
    kai(`${Math.round(scoreShown)}`, 390, 50, 40, C.hi, 'right', 66);
    txt('点', 411, 50, 15, C.sub, 'right', 'bold');
    if (state !== 'over') {
      btn('help', BTN_HELP.x, BTN_HELP.y, BTN_HELP.w, BTN_HELP.h, restKnown() ? '点と残り' : '得点表', { size: 18, inner: 8 });
      btn('sound', BTN_SND.x, BTN_SND.y, BTN_SND.w, BTN_SND.h, sound ? '音 入' : '音 切', { size: 16, inner: 6 });
    }
    return;
  }
  kai('重箱づめ', 28, 62, 46, C.ink, 'left');
  const mtxt = mode === 'first' ? 'まず3枚だけ' : mode === 'daily' ? `今日の重箱  ${dayInfo.m}月${dayInfo.day}日` : 'ふだんの重箱';
  txt(mtxt, 30, 98, 20, C.sub, 'left', 'normal');
  if (state === 'over') return;
  kai(`${Math.round(scoreShown)}`, 650, 74, 62, C.hi, 'right');
  txt('点', 692, 74, 24, C.sub, 'right', 'bold');
  txt(`あと${16 - placedN}か所`, 400, 72, 20, C.ink, 'center', 'bold');
}
function drawBoard() {
  for (let i = 0; i < 16; i++) {
    const c = cellXY(i);
    const card = board[i];
    if (card) {
      const a = anims[i];
      const m = 5;
      const s = CELL - m * 2;
      if (a && t - a.t0 < 0.3) {
        const p = ease((t - a.t0) / 0.3);
        const x = a.f.x + (c.x + m - a.f.x) * p;
        const y = a.f.y + (c.y + m - a.f.y) * p;
        const sz = a.f.s + (s - a.f.s) * p;
        drawCard(card, x, y, sz, {});
      } else {
        const land = a ? Math.max(0, 1 - (t - a.t0 - 0.3) / 0.2) : 0;
        drawCard(card, c.x + m, c.y + m, s, { sc: 1 + land * 0.05 * Math.sin(land * 3.14) });
      }
    }
  }
  // カーソル・指を置いた仕切り: 空いたマスを金の面にする
  const dc = tall && drag && drag.moved ? cellAt(drag) : -1;
  const hi = dc >= 0 ? dc : kbActive && state === 'playing' ? cursor : pick >= 0 ? pick : hover;
  if (hi >= 0 && state === 'playing' && !board[hi]) {
    const c = cellXY(hi);
    ctx.fillStyle = C.hi;
    rr(c.x, c.y, CELL, CELL, 6);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    ctx.stroke();
  }
  // 指で仮に置いた札（うすく）
  if (pick >= 0 && state === 'playing' && curCard && !board[pick] && !showHelp) {
    const c = cellXY(pick);
    const m = 6;
    ctx.save();
    ctx.globalAlpha = 0.55 + 0.1 * Math.sin(t * 5);
    drawCard(curCard, c.x + m, c.y + m, CELL - m * 2, {});
    ctx.restore();
  }
  if (kbActive && state === 'playing' && hi >= 0 && board[hi]) {
    const c = cellXY(hi);
    ctx.strokeStyle = C.ink;
    ctx.lineWidth = 3;
    ctx.setLineDash([8, 6]);
    rr(c.x + 2, c.y + 2, CELL - 4, CELL - 4, 14);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  // line flash
  for (let li = 0; li < 8; li++) {
    const lr = lineRes[li];
    if (!lr) continue;
    const p = (t - lr.t0) / 1.0;
    if (p < 0 || p > 1 || lr.res.total === 0) continue;
    const row = li < 4;
    ctx.save();
    ctx.globalAlpha = (1 - p) * 0.55;
    ctx.fillStyle = C.hi;
    if (row) rr(GX - 4, GY + li * PITCH - 4, PITCH * 4 + (tall ? 3 : -4), CELL + 8, tall ? 16 : 20);
    else rr(GX + (li - 4) * PITCH - 4, GY - 4, CELL + 8, PITCH * 4 + (tall ? 3 : -4), tall ? 16 : 20);
    ctx.fill();
    ctx.restore();
  }
  // labels
  const at = hi >= 0 && state === 'playing' && curCard && !board[hi] ? hi : -1;
  const looks = state === 'playing' || state === 'ending' ? neraiOf(at) : [];
  for (let li = 0; li < 8; li++) {
    const lr = lineRes[li];
    const row = li < 4;
    const c = lineCenter(li);
    const w = tall ? (row ? ROW_W : CELL) : row ? 128 : 118;
    const h = tall ? (row ? CELL : TAG_H) : row ? 62 : 52;
    if (lr) {
      if (tall) drawTallTag(c.x, c.y, w, lr);
      else drawTag(c.x, c.y, w, h, lr, row);
    } else {
      drawNerai(c, w, h, jubakoHidden(li) ? null : looks[li], at >= 0 && LINES[li].includes(at));
    }
  }
}
function drawPlateRing(cx, cy, r) {
  ctx.fillStyle = '#f7efdf';
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#2b4c8c';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(cx, cy, r - 5, 0, Math.PI * 2);
  ctx.stroke();
}
function drawBottom() {
  if (state === 'taught') return drawJubakoTaught();
  if (state === 'over') return;
  const lab = C.ink;
  if (tall) {
    if (state !== 'over') {
      txt(curCard ? `いまの品 ${dishOf(curCard)}` : 'いまの品', CUR.x + CUR.s / 2, TRAY_Y + 18, 16, C.ink, 'center', 'bold');
      txt(nxtCard ? `つぎ ${dishOf(nxtCard)}` : 'つぎの品', NXT.x + NXT.s / 2, NXT.y - 9, 15, lab, 'center', 'bold');
      if (mode !== 'first') txt('取り皿・1手1回', HOLD.cx, HOLD.cy - HOLD.r - 8, 15, C.ink, 'center', 'bold', HOLD.r * 2 + 6);
    }
  } else {
    txt(curCard ? `いまの品 ${dishOf(curCard)}` : 'いまの品', CUR.x + CUR.s / 2, 764, 20, lab, 'center', 'bold');
    txt(nxtCard ? `つぎ ${dishOf(nxtCard)}` : 'つぎの品', NXT.x + NXT.s / 2, 792, 18, lab, 'center', 'bold');
    if (mode !== 'first') txt('取り皿・1手1回', HOLD.cx, 792, 18, lab, 'center', 'bold');
  }
  // current
  if (curCard) {
    const dragging = drag && drag.moved;
    const pop = ease((t - curPopAt) / 0.25);
    if (dragging) {
      ctx.save();
      ctx.globalAlpha = 0.25;
      drawCard(curCard, CUR.x, CUR.y, CUR.s, {});
      ctx.restore();
      const d = dragRect(drag);
      drawCard(curCard, d.x, d.y, d.s, { rot: 0.04 });
    } else {
      drawCard(curCard, CUR.x, CUR.y, CUR.s, { sc: 0.9 + pop * 0.1, alpha: 0.4 + 0.6 * pop });
    }
  } else if (state !== 'over') lacquer(ctx, CUR.x, CUR.y, CUR.s, CUR.s, 9, C.red);
  if (nxtCard) drawCard(nxtCard, NXT.x, NXT.y, NXT.s, {});
  // hold plate（はじめの3枚では使わない。本番で、いるときに出てくる）
  if (mode === 'first') return drawBottomButtons();
  const hp = easeBack((t - holdPopAt) / 0.3);
  drawPlateRing(HOLD.cx, HOLD.cy, HOLD.r);
  if (holdCard) drawCard(holdCard, HOLD.cx - HOLD.s / 2, HOLD.cy - HOLD.s / 2, HOLD.s, { sc: 0.8 + 0.2 * Math.min(1.1, hp) });
  else if (tall) {
    txt('ここに', HOLD.cx, HOLD.cy - 4, 16, '#4a332b', 'center', 'bold');
    txt('よける', HOLD.cx, HOLD.cy + 18, 16, '#4a332b', 'center', 'bold');
  } else txt('空', HOLD.cx, HOLD.cy + 8, 24, '#4a332b', 'center', 'normal');
  if (state === 'playing' && !showHelp) {
    ui.push({ id: 'swap', x: HOLD.cx - HOLD.r, y: HOLD.cy - HOLD.r, w: HOLD.r * 2, h: HOLD.r * 2 });
    if (swapped) {
      ctx.fillStyle = C.dim;
      ctx.beginPath();
      ctx.arc(HOLD.cx, HOLD.cy, HOLD.r, 0, Math.PI * 2);
      ctx.fill();
      txt('置いたら', HOLD.cx, HOLD.cy - 4, 17, '#ffffff', 'center', 'bold');
      txt('また使える', HOLD.cx, HOLD.cy + 18, 17, '#ffffff', 'center', 'bold');
    }
  }
  drawBottomButtons();
}
function drawBottomButtons() {
  if (mode === 'first' && tall) return;
  if (tall) {
    if (state === 'playing' && t - jubakoLead.line > 0.1) txt(pick >= 0 ? neraiSay() + 'もう一度タップで置く' : '空いたマスをタップ、もう一度タップで置く', 210, H - 18, 16, C.ink, 'center', 'bold', 396);
    return;
  }
  btn('help', BTN_HELP.x, BTN_HELP.y, BTN_HELP.w, BTN_HELP.h, restKnown() ? '点と残り' : '得点表', { size: 22, onSoft: true });
  btn('sound', BTN_SND.x, BTN_SND.y, BTN_SND.w, BTN_SND.h, sound ? '音 入' : '音 切', { size: 22 });
  if (mode !== 'first') txt(pick >= 0 ? neraiSay() + 'もう一度タップで置く' : '空いたマスを選ぶ（指は2回タップで置く）', 360, 955, 16, C.sub, 'center', 'normal');
}
/** 詰めているあいだの得点表には、まだ出ていない品も出す（36品のうち、いま見えていないもの） */
const restKnown = () => state === 'playing' && mode !== 'first';
function drawRest(x, y, w, h) {
  const seen = new Set(deck.slice(0, di));
  const cw = w / 10.2;
  const ch = h / 5;
  txt(`まだ出ていない品（${deck.length - di}品）`, x, y + ch * 0.62, tall ? 15 : 20, '#140d0c', 'left', 'bold');
  SUITS.forEach((su, s) => {
    const yy = y + ch * (s + 1);
    const ink = ['#b3151b', '#8a5a00', '#140d0c', '#1f6a3f'][s];
    txt(su.kanji, x + cw * 0.5, yy + ch * 0.72, tall ? 16 : 20, ink, 'center', 'bold');
    for (let n = 1; n <= 9; n++) {
      const cx = x + cw * (n + 0.2);
      const out = deck.some((c) => c.s === s && c.n === n && seen.has(c));
      if (!out) {
        ctx.fillStyle = ink;
        ctx.fillRect(cx + 1.5, yy + 1.5, cw - 3, ch - 3);
      }
      txt('一二三四五六七八九'[n - 1], cx + cw / 2, yy + ch * 0.72, tall ? 16 : 20, out ? '#c4b48f' : '#fff3df', 'center', out ? 'normal' : 'bold');
    }
  });
}
/** 得点表は、画面いっぱいのお品書き */
function drawHelp() {
  ui.length = 0;
  ui.push({ id: 'closehelp', x: -W, y: 0, w: W * 3, h: H });
  ctx.fillStyle = C.bg;
  const m = offsetX / scale + 1;
  ctx.fillRect(-m, 0, W + m * 2, H + 1);
  const k = tall ? 1 : 1.42;
  const w = tall ? 396 : 590;
  const x = (W - w) / 2;
  const h = tall ? Math.min(H - 24, 760) : 920;
  const y = (H - h) / 2;
  paper(x, y, w, h);
  ctx.strokeStyle = '#c21c22';
  ctx.lineWidth = 3;
  ctx.strokeRect(x + 8, y + 8, w - 16, h - 16);
  const L = x + 26;
  const R = x + w - 26;
  const ink = '#140d0c';
  kai('得点表', L, y + 26 + 34 * k, 34 * k, ink, 'left');
  txt('縦4本と横4本、8つの列で', R, y + 26 + 32 * k, tall ? 15 : 19, ink, 'right', 'bold');
  const top = y + 26 + 50 * k;
  const rest = restKnown() ? (tall ? 124 : 170) : 0;
  const step = (h - (top - y) - (tall ? 112 : 126) - rest) / 8;
  const row = (i, name, desc, pts, strong) => {
    const yy = top + i * step;
    ctx.fillStyle = '#c9b68c';
    ctx.fillRect(L, yy, R - L, 1.5);
    kai(name, L, yy + step * 0.44, 20 * k, strong ? '#b3151b' : ink, 'left');
    txt(desc, L, yy + step * 0.83, tall ? 15 : 19, '#4a332b', 'left', 'normal');
    kai(pts, R, yy + step * 0.7, 32 * k, strong ? '#b3151b' : ink, 'right');
  };
  HANDS.forEach((d, i) => row(i, d.name, d.desc, `${d.pts}`, d.pts >= 150));
  row(7, '四色', '数の役に色が4つとも入ると', '+10', false);
  txt('順は9から1へつながりません。ななめは数えません。', W / 2, y + h - (tall ? 88 : 96) - rest, tall ? 15 : 18, '#4a332b', 'center', 'normal', w - 48);
  if (rest) drawRest(L, y + h - (tall ? 82 : 86) - rest, R - L, rest);
  btn('closehelp', x + 30, y + h - (tall ? 74 : 78), w - 60, tall ? 54 : 58, 'とじる', { primary: true, size: tall ? 21 : 26 });
}
function dimAll() {
  ctx.fillStyle = C.dim;
  const m = tall ? offsetX / scale + 1 : 0;
  ctx.fillRect(-m, 0, W + m * 2, H + 1);
}
// ---- はじめの画面（HTML） ----
// ---- 遊び方 ----
const howBox = document.getElementById('how');
const howGo = document.getElementById('howGo');
function openHow() {
  howBox.hidden = false;
  howPicture();
  howGo.focus({ preventScroll: true });
}
/** 遊び方の絵: 同じ数がそろった1列と、その札 */
function howPicture() {
  const c = $('howPic').getContext('2d');
  c.setTransform(3, 0, 0, 3, 0, 0);
  c.clearRect(0, 0, 350, 110);
  const keep = ctx;
  ctx = c;
  try {
    lacquer(c, 0, 14, 276, 74, 6, '#0d0807');
    [[5, 0], [5, 2], [5, 1], [8, 3]].forEach(([n, su], i) => drawCard({ n, s: su }, 5 + i * 67, 19, 64, {}));
    drawTallTag(316, 51, 66, { t0: -9, res: { name: '三つぞろい', pts: 50, bonus: 0, total: 50 } });
  } finally {
    ctx = keep;
  }
}
function closeHow() {
  howBox.hidden = true;
  if (document.activeElement) document.activeElement.blur();
}
howGo.addEventListener('click', closeHow);
document.getElementById('howTry').addEventListener('click', () => {
  closeHow();
  startJubakoFirst(null);
});
howBox.addEventListener('click', (e) => {
  if (e.target === howBox) closeHow();
});
howBox.addEventListener('keydown', (e) => {
  e.stopPropagation();
  if (e.key === 'Escape') closeHow();
});
/** はじめる。はじめての人には、読ませるかわりに、さいごの3枚だけを詰める小さな1回を先に。 */
function begin(m) {
  let seen = best > 0 || oldBest > 0 || loadDays().length > 0 || dailyBest(jstToday().ymd) > 0;
  try {
    seen = seen || localStorage.getItem('jubako-zume:rules') === '1';
    localStorage.setItem('jubako-zume:rules', '1');
  } catch (e) {}
  if (seen) startGame(m);
  else startJubakoFirst(m);
}
const app = document.getElementById('app');
const $ = (id) => document.getElementById(id);
let titleAt = -1000; // 出た直後の押し間違い（前の画面のボタンを押した指）は受けない
function renderTitle() {
  const dd = dailyBest(jstToday().ymd);
  const st = currentStreak();
  $('dailySub').textContent = dd ? `今日 ${dd}点` : 'みんな同じカードの順';
  $('freeSub').textContent = best ? `さいこう ${best}点` : oldBest ? `前の点のつけ方で ${oldBest}点` : '毎回ちがうカードの順';
  $('titleSound').setAttribute('aria-pressed', String(sound));
  $('titleSound').textContent = sound ? '音 入' : '音 切';
  $('streakLine').hidden = st < 2;
  $('streakLine').textContent = st >= 2 ? `${st}日続けています` : '';
}
function syncScreen() {
  // 得点表は canvas に描くので、その間ははじめの画面をしまう
  const s = state === 'title' && showHelp ? 'help' : state;
  if (app.dataset.screen === s && titleAt !== -1000) return;
  app.dataset.screen = s;
  if (s === 'title') {
    titleAt = titleAt === -1000 ? -999 : performance.now();
    renderTitle();
  }
}
$('title').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b || performance.now() - titleAt < 300) return;
  ensureAudio();
  kbActive = e.detail === 0; // Enter や Space で押したときは、はじめからカーソルを出す
  if (b.id === 'goDaily') begin('daily');
  else if (b.id === 'goFree') begin('free');
  else if (b.id === 'goHelp') openHow();
  else if (b.id === 'goScores') showHelp = true;
  else if (b.id === 'titleSound') {
    act('sound');
    renderTitle();
  }
});

/** できあがり。詰めた重箱はそのまま、手もとの盆があった所に、のし紙をかける */
function drawResult() {
  const p = ease((t - resultAt) / 0.5);
  const top = tall ? COL_Y + TAG_H / 2 + 12 : 742;
  const bh = tall ? 54 : 60;
  const by = H - bh - (tall ? 14 : 18);
  const room = by - top;
  const st = mode === 'daily' ? currentStreak() : 0;
  const d = final.total - final.ai.total;
  const lines = [
    `同じカードで、AIは${final.ai.total}点。${d > 0 ? 'あなたの勝ち！' : d ? `あと${-d}点` : '引き分け'}`,
    [`さいこう ${best}点${final.newBest ? '（新記録）' : ''}`, st >= 2 && `${st}日続けています`].filter(Boolean).join('・'),
  ];
  const gap = tall ? 23 : 28;
  const one = room < 150;
  const nh = Math.min(tall ? 190 : 150, room - (one ? 1 : lines.length) * gap - 14);
  const x = tall ? 8 : 24;
  const w = W - x * 2;
  const m = offsetX / scale + 1;
  ctx.fillStyle = C.bg;
  ctx.fillRect(-m, top - 8, W + m * 2, H - top + 9);
  ctx.save();
  ctx.translate(0, (1 - p) * 60);
  ctx.globalAlpha = p;
  // 紙の上のまん中が水引。上に格、下に点
  const cord = ease((t - resultAt - 0.5) / 0.6);
  const flat = nh < 170; // 低い画面では、格と点を水引の上に横に並べる
  drawNoshi(x, top, w, nh, final.rank, cord, flat ? 0.74 : 0.8);
  const shown = Math.round(final.total * ease((t - resultAt - 0.3) / 1.0));
  const big = Math.min(tall ? 32 : 38, nh * (flat ? 0.4 : 0.19));
  if (cord > 0.6) kai(RANKS[final.rank].name, x + w * (flat ? 0.3 : 0.5), top + nh * (flat ? 0.38 : 0.08) + big * (flat ? 0.35 : 0.86), big, '#140d0c', 'center', w * (flat ? 0.52 : 1) - 24);
  const score = Math.min(66, nh * (flat ? 0.56 : 0.36));
  kai(`${shown}`, x + w * (flat ? 0.79 : 0.5), top + nh * (flat ? 0.38 : 0.45) + score * 0.36, score, '#b3151b', 'center');
  ctx.restore();
  ctx.globalAlpha = p;
  const cut = one ? lines.slice(0, 1) : lines;
  cut.forEach((l, i) => txt(l, W / 2, top + nh + gap * (i + 1) - 1, tall ? 16 : 19, i ? C.sub : C.ink, 'center', 'bold', W - 24));
  const n = 3;
  const g = 8;
  const bw = (w - g * (n - 1)) / n;
  const size = tall ? 18 : 23;
  btn('title', x, by, bw, bh, 'タイトルへ', { size, inner: 10 });
  btn('ai', x + bw + g, by, bw, bh, board === final.mine.board ? 'AIの重箱' : '自分の重箱', { size, inner: 10 });
  btn('restart', x + (bw + g) * (n - 1), by, bw, bh, 'もう一度', { primary: true, size: size + 2, inner: 10 });
  ctx.globalAlpha = 1;
}
function drawParticles() {
  particles = particles.filter((q) => t - q.t0 < q.life);
  for (const q of particles) {
    const a = t - q.t0;
    const x = q.x + q.vx * a;
    const y = q.y + q.vy * a + 60 * a * a;
    ctx.save();
    ctx.globalAlpha = Math.max(0, 1 - a / q.life);
    ctx.translate(x, y);
    ctx.rotate(a * 3);
    ctx.fillStyle = C.hi;
    ctx.beginPath();
    const s = q.sz;
    ctx.moveTo(0, -s);
    ctx.quadraticCurveTo(0, 0, s, 0);
    ctx.quadraticCurveTo(0, 0, 0, s);
    ctx.quadraticCurveTo(0, 0, -s, 0);
    ctx.quadraticCurveTo(0, 0, 0, -s);
    ctx.fill();
    ctx.restore();
  }
}

function update(dt) {
  t += dt;
  scoreShown += (scoreTarget - scoreShown) * Math.min(1, dt * 8);
  if (Math.abs(scoreTarget - scoreShown) < 0.5) scoreShown = scoreTarget;
  if (pending.length) {
    const rest = [];
    for (const q of pending) {
      if (t >= q.at) revealLine(q.li);
      else rest.push(q);
    }
    pending = rest;
  }
  if (state === 'ending' && t >= finishAt && !pending.length) finishGame();
}

function draw() {
  ui = [];
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  syncScreen();
  ctx.fillStyle = C.bg;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  if (state !== 'title') {
    if (!bgCache) bgCache = buildBg();
    ctx.drawImage(bgCache, 0, 0);
  }
  ctx.setTransform(scale, 0, 0, scale, offsetX, offsetY);
  ctx.save();
  ctx.beginPath();
  if (tall) ctx.rect(-offsetX / scale, 0, canvas.width / scale, H + 1);
  else ctx.rect(0, 0, W, H);
  ctx.clip();
  if (state !== 'title') {
    drawHeader();
    drawBoard();
    drawJubakoMarks();
    drawBottom();
    drawParticles();
    drawJubakoRibbons();
    drawJubakoLead();
    if (state === 'over') drawResult();
  }
  if (showHelp) drawHelp();
  if (t < toast.until && !(tall && state === 'over')) {
    const a = Math.min(1, (toast.until - t) * 3);
    ctx.globalAlpha = a;
    ctx.fillStyle = C.ink;
    const ty = tall ? H * 0.42 : 450;
    rr(W / 2 - (tall ? 140 : 180), ty, tall ? 280 : 360, 56, 5);
    ctx.fill();
    txt(toast.text, W / 2, ty + 36, tall ? 18 : 22, C.onInk, 'center', 'bold', tall ? 260 : 330);
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}

let last = performance.now();
function loop(now) {
  const dt = Math.min((now - last) / 1000, 1 / 20);
  last = now;
  update(dt);
  draw();
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
publishRecord();
