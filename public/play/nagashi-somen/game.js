// 流しそうめん: 画面の動きと保存。問題づくりと流れの計算は logic.js。
import { DAILY_LEVELS, SETTINGS, bowls, dailyBase, dailyPuzzle, endlessPuzzle, firstPinkPuzzle, firstPuzzle, flow, hash32, minMoves, pinkPath, pinkPuzzle, split } from './logic.js';
import { fall, picture, thread, threads } from './noodles.js';
import * as snd from './sound.js';

const SLUG = 'nagashi-somen';
const $ = (id) => document.getElementById(id);
const app = $('app');
const board = $('board');
const NS = 'http://www.w3.org/2000/svg';

// ---------- 保存（かならず try/catch の中） ----------
function lsGet(key) {
  try {
    return localStorage.getItem(key);
  } catch (e) {
    return null;
  }
}
function lsSet(key, value) {
  try {
    localStorage.setItem(key, value);
  } catch (e) {}
}
function readJson(key) {
  try {
    return JSON.parse(lsGet(key) || 'null');
  } catch (e) {
    return null;
  }
}
const DAILY_KEY = 'arcade:daily:' + SLUG;
function jstYmd() {
  return new Date(Date.now() + 9 * 3600 * 1000).toISOString().slice(0, 10);
}
function shiftYmd(ymd, n) {
  return new Date(Date.parse(ymd + 'T00:00:00Z') + n * 86400e3).toISOString().slice(0, 10);
}
function loadDays() {
  const a = readJson(DAILY_KEY);
  if (!Array.isArray(a)) return [];
  return Array.from(new Set(a.filter((x) => typeof x === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(x)))).sort().slice(-400);
}
function addDay(ymd) {
  lsSet(DAILY_KEY, JSON.stringify(Array.from(new Set(loadDays().concat(ymd))).sort().slice(-400)));
}
// 1日休んでもつながる（休んだ日は数えない）。2日続けて休むと終わり（src/lib/daily.ts と同じ数え方）
function currentStreak() {
  const set = new Set(loadDays());
  const today = jstYmd();
  let d = today;
  if (!set.has(d)) d = shiftYmd(today, -1);
  if (!set.has(d)) d = shiftYmd(today, -2);
  let n = 0;
  while (set.has(d)) {
    n++;
    const prev = shiftYmd(d, -1);
    d = set.has(prev) ? prev : shiftYmd(d, -2);
  }
  return n;
}
const streakLine = (n) => (n >= 2 ? n + '日続けています' : '今日が1日目。あしたも来ると2日続きます');
// { date, done: [{ t: 秒, m: 手数, least: 最少の手か }], finished }
function loadDaily(ymd) {
  const o = readJson(SLUG + ':daily');
  if (o && o.date === ymd && Array.isArray(o.done)) {
    const done = o.done.filter((r) => r && typeof r === 'object').slice(0, 3).map((r) => ({ t: r.t | 0, m: r.m | 0, least: !!r.least }));
    return { date: ymd, done, finished: done.length >= 3 };
  }
  return { date: ymd, done: [], finished: false };
}
function loadBest() {
  const n = parseInt(lsGet(SLUG + ':best') || '0', 10);
  return n > 0 && n < 100000 ? n : 0;
}
function saveBest(level) {
  if (level > loadBest()) lsSet(SLUG + ':best', String(level));
}
/** サイトの「あなたの記録」に出す短い文（40字まで）。 */
function publishRecord() {
  const best = loadBest();
  const today = loadDaily(jstYmd());
  let label = '';
  if (best > 0) label = 'さいこう Lv.' + best;
  else if (today.finished) label = '今日の問題 3問そろいました';
  else if (loadDays().length) label = '今日の問題を' + loadDays().length + '日';
  else if (pinkLv > 1) label = 'ピンクの1本 Lv.' + (pinkLv - 1);
  if (!label) return;
  const st = currentStreak();
  if (st >= 2) label += '・' + st + '日続けています';
  try {
    localStorage.setItem('arcade:record:' + SLUG, JSON.stringify({ label: label.slice(0, 40), updatedAt: Date.now() }));
  } catch (e) {}
}
/** 1回終わるごとに、ページの「いまの結果を送る」へ知らせる（200字・4行まで）。 */
function postResult(text, image, day) {
  try {
    parent.postMessage({ type: 'arcade:result', slug: SLUG, text, image, day }, location.origin);
  } catch (e) {}
}
const fmtClock = (sec) => Math.floor(Math.max(0, sec) / 60) + ':' + String(Math.floor(Math.max(0, sec)) % 60).padStart(2, '0');

// ---------- 状態 ----------
let game = null;
let cur = null;
let pace = lsGet(SLUG + ':pace') === 'keep' ? 'keep' : 'up';
let upLv = 1;
let upLvChosen = false; // 自分で選ぶまでは、たどり着いた一番上のレベルから始める
let keepLv = Math.max(1, parseInt(lsGet(SLUG + ':keeplv') || '1', 10) || 1);
let pinkLv = Math.max(1, Math.min(9999, parseInt(lsGet(SLUG + ':pinklv') || '1', 10) || 1)); // ピンクの1本の、次に出すレベル
let doneTimer = 0;
let keys = false; // さいごにさわったのがキーボードか（手びきの言葉を変える）
window.addEventListener('keydown', () => (keys = true), true);
window.addEventListener('pointerdown', () => (keys = false), true);

// ---------- 小さな道具 ----------
const setScreen = (name) => {
  app.dataset.screen = name;
  if (name !== 'play') snd.setFlow(0);
};
function el(tag, attrs, parent) {
  const e = document.createElementNS(NS, tag);
  for (const k in attrs || {}) e.setAttribute(k, attrs[k]);
  if (parent) parent.appendChild(e);
  return e;
}

// ---------- タイトル ----------
function levelOptions() {
  const best = loadBest();
  const opts = [1, 3, 6, 8, 10].filter((lv) => lv === 1 || best >= lv);
  if (best > opts[opts.length - 1]) opts.push(best); // さいこう記録のレベルも選べる
  return opts;
}
function renderTitle() {
  const ymd = jstYmd();
  const d = loadDaily(ymd);
  const best = loadBest();
  let sub = '3問・だれでも同じ問題';
  if (d.finished) sub = '今日は済み・' + fmtClock(d.done.reduce((a, r) => a + r.t, 0)) ;
  else if (d.done.length) sub = 'つづきから（' + (d.done.length + 1) + '問目）';
  $('dailySub').textContent = sub;
  $('goDaily').classList.toggle('main', !d.finished);
  $('goEndless').classList.toggle('main', d.finished);
  const opts = levelOptions();
  if (!upLvChosen || opts.indexOf(upLv) < 0) upLv = opts[opts.length - 1];
  if (opts.indexOf(keepLv) < 0) keepLv = 1;
  const lv = pace === 'keep' ? keepLv : upLv;
  if (pace === 'keep') $('endlessSub').textContent = 'レベル' + lv + 'のまま次々';
  else $('endlessSub').textContent = best > 0 ? 'さいこう Lv.' + best : 'レベルがどんどん上がる';
  $('pinkSub').textContent = pinkLv > 1 ? 'つづきのレベル' + pinkLv + 'から' : 'ねらいのお椀へ届ける';
  for (const b of $('paceSeg').querySelectorAll('button')) b.setAttribute('aria-pressed', String(b.dataset.pace === pace));
  $('fromLabel').textContent = 'レベル';
  $('fromRow').hidden = opts.length < 2;
  $('fromSeg').innerHTML = opts
    .map((n) => '<button data-lv="' + n + '" aria-pressed="' + (n === lv) + '" aria-label="レベル' + n + (pace === 'keep' ? '' : 'から') + '">' + n + '</button>')
    .join('');
  const days = loadDays();
  const st = currentStreak();
  const line = $('streakLine');
  line.hidden = !days.length;
  if (days.indexOf(ymd) >= 0) line.textContent = st >= 2 ? st + '日続けています' : '今日が1日目';
  else if (st > 0) line.textContent = st + '日続けています';
  else line.hidden = true;
}
function goTitle() {
  clearTimeout(doneTimer);
  game = null;
  cur = null;
  closeSheet();
  renderTitle();
  setScreen('title');
}

// ---------- 音 ----------
function renderSound() {
  const b = $('btnSound');
  const v = snd.soundOn();
  b.setAttribute('aria-pressed', String(v));
  b.setAttribute('aria-label', v ? '音を消す' : '音を出す');
  b.classList.toggle('muted', !v);
}
function toggleSound() {
  snd.setSound(!snd.soundOn());
  renderSound();
  if (snd.soundOn()) snd.knock();
}
renderSound();

// ---------- 遊びはじめ ----------
/** はじめての人には、同じ画面で、分かれ目が1つだけの問題を先に。きまりは、押して起きることで伝える。 */
function begin(go) {
  const seen = lsGet(SLUG + ':rules') === '1' || loadDays().length > 0 || loadBest() > 0 || lsGet(SLUG + ':daily') !== null || lsGet('arcade:record:' + SLUG) !== null;
  lsSet(SLUG + ':rules', '1');
  if (seen) return go();
  lsSet(SLUG + ':learn', 'add');
  startFirst(go);
}
function startFirst(go) {
  snd.wake();
  game = { mode: 'first', then: go };
  closeSheet();
  startPuzzle(firstPuzzle());
  if (keys) refs.jn[0].g.focus({ preventScroll: true });
}
/** はじめての人にだけ、それが初めて起きたときに1回言う。 */
function learn(what) {
  if (lsGet(SLUG + ':learn') !== what) return false;
  lsSet(SLUG + ':learn', '');
  return true;
}
function startDaily() {
  snd.wake();
  const ymd = jstYmd();
  const d = loadDaily(ymd);
  game = { mode: 'daily', date: ymd, idx: d.finished ? 0 : d.done.length, results: d.finished ? [] : d.done.slice(), replay: d.finished };
  closeSheet();
  startPuzzle(dailyPuzzle(ymd, game.idx));
}
function startEndless() {
  snd.wake();
  const lv = pace === 'keep' ? keepLv : upLv;
  game = { mode: 'endless', keep: pace === 'keep', base: hash32((Date.now() / 1000) | 0), level: lv, cleared: 0, prevBest: loadBest() };
  closeSheet();
  startPuzzle(endlessPuzzle(game.base, lv, 0));
}
/** ピンクの1本。はじめての人には、1回か2回押すだけの問題を先に。 */
function startPink() {
  snd.wake();
  if (lsGet(SLUG + ':pinkrule') !== '1') {
    lsSet(SLUG + ':pinkrule', '1');
    lsSet(SLUG + ':rules', '1');
    game = { mode: 'first', pink: true, then: startPink };
    closeSheet();
    startPuzzle(firstPinkPuzzle());
    if (keys) refs.jn[0].g.focus({ preventScroll: true });
    return;
  }
  game = { mode: 'pink', keep: pace === 'keep', base: hash32((Date.now() / 1000) | 0), level: pinkLv, cleared: 0 };
  closeSheet();
  startPuzzle(pinkPuzzle(game.base, pinkLv, 0));
}
function startPuzzle(p) {
  clearTimeout(doneTimer);
  cur = { p, settings: p.start.slice(), hist: [], moves: 0, elapsed: 0, solved: false, sel: -1, least: minMoves(p).presses };
  $('timeBox').textContent = '0:00';
  renderBar();
  closeSheet();
  setScreen('play');
  buildBoard();
  layout();
  update(true);
}
function renderBar() {
  const g = game;
  $('timeBox').hidden = g.mode === 'first';
  if (g.mode === 'first') $('modeLabel').textContent = g.pink ? 'まずピンクを1本' : 'まず、1つだけ分ける';
  else $('modeLabel').textContent = g.mode === 'daily' ? '今日の問題 ' + (g.idx + 1) + '/3' : (g.mode === 'pink' ? 'ピンク Lv.' : 'レベル') + g.level;
  $('subLabel').textContent = g.mode === 'daily' ? 'Lv.' + cur.p.level : g.keep ? g.cleared + 1 + '問目' : '';
}

// ---------- 盤の絵 ----------
const W = 360;
const PADX = 8;
const TOP = 40;
let H = 600;
const refs = { edges: [], jn: [], tot: [], bowl: [], mg: [], pos: [], kid: null };
const KID_ROOM = 50; // ピンクをほしがる子の場所（お椀の下）

function buildBoard() {
  const p = cur.p;
  const rowsN = p.nodes[p.nodes.length - 1].layer + 1;
  const low = $('boardwrap').clientHeight < 300; // スマホの横向き
  const rowH = rowsN <= 3 ? (low ? 92 : 132) : rowsN >= 7 ? 80 : rowsN >= 6 ? 88 : 96;
  const pinky = p.pink !== undefined;
  H = TOP + (rowsN - 1) * rowH + 54 + (pinky ? KID_ROOM : 0);
  board.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
  board.innerHTML = '';
  board.classList.remove('solved');
  board.style.transform = '';
  refs.edges = [];
  refs.jn = [];
  refs.tot = [];
  refs.bowl = [];
  refs.mg = [];
  refs.kid = null;
  refs.pos = p.nodes.map((nd) => ({ x: PADX + nd.x * (W - PADX * 2), y: TOP + nd.layer * rowH }));
  // 重なる所で、となりの流れの線をけさないように、ふち・みぞ・線の順に重ねる
  const layers = [el('g', {}, board), el('g', {}, board), el('g', {}, board)];
  const gLbl = el('g', {}, board);
  const gNode = el('g', {}, board);
  const indeg = p.nodes.map(() => 0);
  p.nodes.forEach((nd) => {
    if (nd.l >= 0) indeg[nd.l]++;
    if (nd.r >= 0) indeg[nd.r]++;
  });
  // 流れの管（親ごとに、左・右）
  p.nodes.forEach((nd) => {
    [nd.l, nd.r].forEach((c, side) => {
      if (c < 0) return;
      const a = refs.pos[nd.id];
      const b = refs.pos[c];
      const y1 = a.y + (nd.kind === 's' ? 14 : 0);
      const y2 = b.y - (p.nodes[c].kind === 'b' ? 24 : 0);
      const ym = (y1 + y2) / 2;
      const d = 'M' + a.x + ' ' + y1 + 'C' + a.x + ' ' + ym + ' ' + b.x + ' ' + ym + ' ' + b.x + ' ' + y2;
      // 樋: 水のふち・みぞ・そうめん（1本ずつの線）・桃色の1本・水のひかり
      const tube = layers.map((g) => el('g', {}, g));
      const path = (cls, i) => el('path', { class: cls, d }, tube[Math.min(2, i)]);
      const [bank, bed, white, rim, pink, glint] = ['bank', 'bed', 'thread', 'rim', 'pink', 'glint'].map((cls, i) => path(cls, i < 3 ? i : 2));
      const lbl = el('g', { class: 'lbl off', transform: 'translate(' + (a.x + b.x) / 2 + ' ' + (y1 + y2) / 2 + ')' }, gLbl);
      const rect = el('rect', { x: -13, y: -11, width: 26, height: 22, rx: 11 }, lbl);
      const text = el('text', { y: 5.4 }, lbl);
      refs.edges.push({ id: nd.id, side, a: { x: a.x, y: y1 }, b: { x: b.x, y: y2 }, cx: (a.x + b.x) / 2, cy: (y1 + y2) / 2, tube, bank, bed, white, rim, pink, glint, lbl, rect, text });
    });
  });
  // 2本が交わる所では、本数もおなじ場所に重なって、どちらのものか読めない。それぞれの出どころのほうへ寄せる
  const [t, inv] = [0.36, 0.64];
  const [ax, ay] = [t * t * (3 * inv + t), 1.5 * t * inv + t * t * t];
  for (const e of refs.edges) {
    if (!refs.edges.some((o) => o !== e && Math.hypot(o.cx - e.cx, o.cy - e.cy) < 24)) continue;
    e.lbl.setAttribute('transform', 'translate(' + (e.a.x + (e.b.x - e.a.x) * ax).toFixed(1) + ' ' + (e.a.y + (e.b.y - e.a.y) * ay).toFixed(1) + ')');
  }
  // 流し口・分かれ目・合流点・お椀
  p.nodes.forEach((nd) => {
    const { x, y } = refs.pos[nd.id];
    if (nd.kind === 's') {
      const g = el('g', { class: 'src', transform: 'translate(' + x + ' ' + y + ')' }, gNode);
      // 本数だけの線が、画面の上から流れてくる
      const { pitch, width } = thread(p.n);
      const k = Math.floor(p.n * 0.7);
      let lines = '';
      for (let i = 0; i < p.n; i++) {
        const lx = ((i - (p.n - 1) / 2) * pitch).toFixed(1);
        if (i === k && pinky) continue;
        lines += '<path d="M' + lx + ' -600V20" stroke="' + (i === k ? 'var(--rose)' : '#fff') + '" stroke-width="' + width.toFixed(2) + '"/>';
      }
      if (pinky) {
        const lx = ((k - (p.n - 1) / 2) * pitch).toFixed(1);
        const wide = pinkWidth(width);
        lines += '<path d="M' + lx + ' -600V20" stroke="var(--deep)" stroke-width="' + (wide + 2.4) + '"/><path d="M' + lx + ' -600V20" stroke="var(--rose)" stroke-width="' + wide + '"/>';
      }
      const w = p.n * pitch + 6;
      g.innerHTML = '<path d="M0 -600V20" stroke="var(--water)" stroke-width="' + (w + 4) + '"/><path d="M0 -600V20" stroke="var(--gutter)" stroke-width="' + w + '"/>' + lines;
      el('rect', { x: -38, y: -18, width: 76, height: 36, rx: 18 }, g);
      const t = el('text', { y: 9 }, g);
      t.innerHTML = '<tspan class="n">' + p.n + '</tspan><tspan dx="1">本</tspan>';
    } else if (nd.kind === 'j') {
      const g = el('g', { class: 'jn', tabindex: 0, role: 'button', transform: 'translate(' + x + ' ' + y + ')', 'data-j': nd.j }, gNode);
      el('circle', { class: 'hit', r: 32 }, g);
      el('circle', { class: 'ring', r: 28 }, g);
      el('circle', { class: 'disc', r: 23 }, g);
      const ico = el('g', { class: 'ico' }, g);
      refs.jn[nd.j] = { g, ico, id: nd.id };
      g.addEventListener('click', () => tapJunction(nd.j));
      g.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          tapJunction(nd.j);
        }
      });
      g.addEventListener('focus', () => {
        if (cur && !cur.solved && cur.sel !== nd.j) {
          cur.sel = nd.j;
          update(true);
        }
      });
    } else if (nd.kind === 'm') {
      const g = el('g', { class: 'mg', transform: 'translate(' + x + ' ' + y + ')' }, gNode);
      refs.mg[nd.id] = g;
      el('circle', { r: 7 }, g);
    } else {
      const g = el('g', { class: 'bowl' + (p.pink === nd.id ? ' wants' : ''), transform: 'translate(' + x + ' ' + y + ')' }, gNode);
      el('path', { class: 'body', d: 'M-33 -22H33C32.5 8 23 26 14 29V34H-14V29C-23 26 -32.5 8 -33 -22Z' }, g);
      el('path', { class: 'band', d: 'M-32 -17.5H32' }, g);
      // お椀の口と、届いたそうめん
      el('ellipse', { class: 'mouth', cx: 0, cy: -22, rx: 33, ry: 5.4 }, g);
      const coil = el('g', { class: 'coil' }, g);
      el('path', { class: 'stick', d: 'M-20 -31L37 -24M-22 -27L38 -20' }, g);
      const want = el('text', { class: 'want', y: 3 }, g);
      want.innerHTML = '<tspan>ほしい</tspan><tspan class="big" dx="1">' + nd.order + '</tspan>';
      const now = el('text', { class: 'now', y: 21 }, g);
      refs.bowl[nd.id] = { g, now, coil, shown: -1 };
    }
    // 2本以上が合わさるノードには、合計を出す
    if (indeg[nd.id] >= 2 && nd.kind !== 'b') {
      const t = el('g', { class: 'tot off', transform: 'translate(' + (x + (nd.kind === 'j' ? 27 : 17)) + ' ' + (y - (nd.kind === 'j' ? 24 : 16)) + ')' }, gNode);
      el('rect', { x: -25, y: -11, width: 50, height: 22, rx: 11 }, t);
      const text = el('text', { y: 5 }, t);
      refs.tot[nd.id] = { g: t, text };
    }
  });
  if (pinky) buildKid(refs.pos[p.pink], gNode);
}
const pinkWidth = (width) => Math.max(3.6, width * 1.9);

/** ピンクをほしがる子。おかっぱ頭で、お箸をかまえている。吹き出しは、広いほうの側へ。 */
function buildKid(at, parent) {
  const g = el('g', { class: 'kid', transform: 'translate(' + at.x + ' ' + (at.y + 58) + ')' }, parent);
  const side = at.x > W / 2 ? -1 : 1;
  const body = el('g', { class: 'kid-body' }, g);
  body.innerHTML =
    '<path class="sticks" d="M' + -side * 14 + ' 16L' + -side * 27 + ' -9M' + -side * 9 + ' 17L' + -side * 19 + ' -12"/>' +
    '<path class="hair" d="M-18 10C-23 -25 23 -25 18 10Z"/>' +
    '<path class="face" d="M-12.5 -5H12.5V5C12.5 22 -12.5 22 -12.5 5Z"/>' +
    // 目は3とおり: ねらっている（ぱっちり）、取られた（ぎゅっ）、届いた（にっこり）
    '<path class="eyes wait" d="M-6 -0.5v4.5M6 -0.5v4.5"/>' +
    '<path class="eyes lost" d="M-8.5 -1l4.5 2.6l-4.5 2.6M8.5 -1l-4.5 2.6l4.5 2.6"/>' +
    '<path class="eyes got" d="M-9 3q3 -5 6 0M3 3q3 -5 6 0"/>' +
    '<ellipse class="mouth" cx="0" cy="11.5" rx="4.6" ry="4"/>';
  const bubble = el('g', { class: 'bubble' }, g);
  const tail = el('path', { d: '' }, bubble);
  const rect = el('rect', { y: -16, height: 32, rx: 16 }, bubble);
  const text = el('text', { y: 5 }, bubble);
  refs.kid = {
    g,
    said: '',
    say(words) {
      if (this.said === words) return;
      this.said = words;
      text.textContent = words;
      const w = [...words].length * 14 + 22;
      // となりの画面の外へ出ないように
      const cx = Math.max(w / 2 + 2 - at.x, Math.min(W - w / 2 - 2 - at.x, side * (29 + w / 2)));
      rect.setAttribute('x', cx - w / 2);
      rect.setAttribute('width', w);
      text.setAttribute('x', cx);
      tail.setAttribute('d', 'M' + side * 18 + ' 8L' + side * 36 + ' -4L' + side * 36 + ' 8Z');
    },
  };
  refs.kid.say('ピンクはわたしの！');
}

// お椀にもり上がる、そうめん。本数が多いほど高い（12すじまで）。桃色の1本が来たお椀には、桃色が1すじ
function coilFor(n, pink) {
  let out = '';
  const k = Math.min(12, n);
  for (let i = 0; i < k; i++) {
    const row = i < 5 ? 0 : i < 9 ? 1 : 2;
    const inRow = Math.min([5, 4, 3][row], k - [0, 5, 9][row]);
    const x = (i - [0, 5, 9][row] - (inRow - 1) / 2) * 11;
    out += '<path' + (pink && i === k - 1 ? ' class="p"' : '') + ' d="M' + (x - 7).toFixed(1) + ' ' + (-21 - row * 4.4) + 'q3.5 -6 7 -1t7 -1"/>';
  }
  return out;
}

/** s: ピンクの1本の問題では、分かれ目の絵の中にも、ピンクが行く側を描く（-1 左、1 右、0 は描かない）。 */
function iconFor(setting, s) {
  // 上から3すじ入って、下の左・右へ出ていく形。使わない側は暗い
  const stem = '<path d="M-3.6 -15V-4M0 -15V-3M3.6 -15V-4"/>';
  const side = (s, off) => '<path class="' + (off ? 'dim' : '') + '" d="M' + s * 3.6 + ' -4C' + s * 4 + ' 2 ' + s * 8 + ' 5 ' + s * 13 + ' 9M0 -3C' + s * 1.5 + ' 6 ' + s * 6 + ' 9 ' + s * 10 + ' 13"/>';
  const l = side(-1, setting === 1);
  const r = side(1, setting === 0);
  const way = s ? '<path class="pk" d="M0 -15V-3C' + s * 1.5 + ' 6 ' + s * 6 + ' 9 ' + s * 10 + ' 13"/>' : '';
  return (setting === 1 ? l + r : r + l) + stem + way;
}

function update(quiet) {
  const p = cur.p;
  const f = flow(p, cur.settings);
  let liveEdges = 0;
  const { pitch, width } = thread(p.n);
  const pinky = p.pink !== undefined;
  const way = pinky ? pinkPath(p, cur.settings) : undefined;
  const line = threads(p, f, refs.edges, pitch, way);
  refs.edges.forEach((e, i) => {
    const c = f.out[e.id][e.side];
    const live = c > 0;
    if (live) liveEdges++;
    e.tube.forEach((g) => g.setAttribute('class', 'tube ' + (live ? 'live' : 'empty')));
    // 樋の幅は、流れている本数のぶん
    const w = live ? c * pitch + 6 : 9;
    e.bank.setAttribute('stroke-width', (w + 4).toFixed(1));
    e.bed.setAttribute('stroke-width', w.toFixed(1));
    e.glint.setAttribute('stroke-width', Math.max(1, w - 4).toFixed(1));
    e.white.setAttribute('d', line.out[i].white || 'M0 0');
    e.pink.setAttribute('d', line.out[i].pink || 'M0 0');
    e.white.setAttribute('stroke-width', width.toFixed(2));
    e.pink.setAttribute('stroke-width', (pinky ? pinkWidth(width) : width * 1.25).toFixed(2));
    e.rim.setAttribute('d', (pinky && line.out[i].pink) || 'M0 0');
    e.rim.setAttribute('stroke-width', (pinkWidth(width) + 2.4).toFixed(2));
    e.lbl.setAttribute('class', 'lbl' + (live ? '' : ' off'));
    if (live) {
      e.text.textContent = c;
      const w = 13 + 9 * String(c).length;
      e.rect.setAttribute('width', w);
      e.rect.setAttribute('x', -w / 2);
    }
  });
  refs.jn.forEach((j, k) => {
    // ピンクが行く側（通らない分かれ目には描かない）。1本しか来ていない「半分ずつ」では、その1本の行く左へ
    j.ico.innerHTML = iconFor(cur.settings[k], pinky && way.includes(j.id) ? (cur.settings[k] === 0 || (cur.settings[k] === 2 && f.inflow[j.id] === 1) ? -1 : 1) : 0);
    j.g.classList.toggle('sel', cur.sel === k);
    j.g.classList.toggle('dead', f.inflow[j.id] === 0);
    j.g.setAttribute('aria-label', '分かれ目' + (k + 1) + '、いまは' + SETTINGS[cur.settings[k]] + '。押すと切りかわります');
  });
  refs.mg.forEach((g, id) => g && g.classList.toggle('live', f.inflow[id] > 0));
  refs.tot.forEach((t, id) => {
    if (!t) return;
    t.g.classList.toggle('off', f.inflow[id] === 0);
    t.text.textContent = '計 ' + f.inflow[id];
  });
  snd.setFlow(refs.edges.length ? liveEdges / refs.edges.length : 0);
  let wrong = 0;
  let heard = 0;
  bowls(p).forEach((b) => {
    const r = refs.bowl[b.id];
    const n = f.inflow[b.id];
    const ok = n === b.order;
    if (!ok) wrong++;
    r.g.classList.toggle('ok', ok);
    r.now.innerHTML = '<tspan>いま</tspan><tspan class="big" dx="1">' + n + '</tspan>';
    const pink = line.at === b.id;
    if (r.shown !== n || r.pink !== pink) r.coil.innerHTML = coilFor(n, pink && !pinky) + (pink && pinky ? NOODLE : '');
    r.pink = pink;
    if (r.shown !== n) {
      // 最初の絵では鳴らさない。変わったお椀だけ、左から順に「ぽちゃ」
      if (r.shown !== undefined) {
        snd.plop(heard, n > r.shown);
        if (ok) snd.fit(heard);
        heard++;
      }
      r.shown = n;
    }
    r.g.setAttribute('aria-label', 'お椀、いま' + n + '本、ほしい' + b.order + '本' + (pinky ? (p.pink === b.id ? '、ピンクをほしがる子のお椀' : '') + (pink ? '、ピンクが入っている' : '') : ''));
  });
  const lost = pinky && wrong === 0 && line.at !== p.pink; // 本数は合ったのに、ピンクがよそへ
  const done = wrong === 0 && !lost;
  if (refs.kid) {
    refs.kid.g.classList.toggle('cry', lost);
    refs.kid.g.classList.toggle('glad', done);
    refs.kid.say(done ? 'やったー！' : lost ? 'それ、わたしの！' : 'ピンクはわたしの！');
  }
  const st = $('status');
  st.classList.toggle('done', done);
  $('statusText').textContent = done ? 'そろいました' : lost ? 'ピンクがまだ' : 'あと' + wrong + '椀';
  // 押した回数は、いまの形までの回数。もどすと1回ぶん、最初からなら0にもどる
  $('count').hidden = game.mode === 'first' || cur.solved;
  $('count').innerHTML = '<b>' + cur.moves + '</b>回／最少 ' + cur.least + '回';
  $('count').classList.toggle('over', cur.moves > cur.least);
  $('btnUndo').classList.toggle('off', !cur.hist.length || cur.solved);
  $('btnReset').classList.toggle('off', cur.solved || cur.settings.every((s, i) => s === p.start[i]));
  renderInfo(f, lost);
  teach(f);
  if (done && !cur.solved && !quiet) solve();
}
// お椀のふちからはみ出した、ピンクの1本
// （お椀の字にかからないように、ふちの上を通って、右の外へたれる）
const NOODLE = ['rim', 'p'].map((c) => '<path class="noodle ' + c + '" d="M-22 -24q6 -10 12 -3t12 -1t12 0q15 -7 19 5q3 9 -1 17q-2 6 3 9"/>').join('');
// 本数は合ったのに、ピンクがよそのお椀へ行ったときの言葉
const OOPS = ['本数はぴったり。でもピンクはよその子の口へ', '全部ぴったり。ピンクのほかは', '数は満点なのに、あの子が泣いています', '本数は合っています。ピンクの恨みは深い'];
function renderInfo(f, lost) {
  const info = $('info');
  info.classList.toggle('oops', !!lost);
  if (cur.solved) {
    info.textContent = '';
    return;
  }
  const pinky = cur.p.pink !== undefined;
  // ピンクの1本では、きまりの1行をいつも下に出しておく
  const say = (text) => {
    info.textContent = text;
    if (pinky) {
      const rule = document.createElement('small');
      rule.textContent = 'ピンクは「半分ずつ」だと右へ行く';
      info.append(rule);
    }
  };
  if (lost) return say(OOPS[cur.moves % OOPS.length]);
  if (game.mode === 'first' && !cur.moves) return say(pinky ? '本数を合わせて、ピンクをあの子へ' : 'お椀の「ほしい」本数に分ける');
  if (cur.sel < 0) return say('丸い分かれ目を押すと、流れがかわる');
  const j = refs.jn[cur.sel];
  const n = f.inflow[j.id];
  const s = cur.settings[cur.sel];
  const [a, b] = split(n, s);
  say(n ? SETTINGS[s] + '：左' + a + '・右' + b : SETTINGS[s] + '（まだ流れてこない）');
}

// ---------- 手びき（はじめての人だけ） ----------
let told = null; // 起きたときに1回だけ言うこと { at: ノード, text }
/** 黒い札の1行。left のときは、x から右へ */
function word(x, y, text, parent, left) {
  const w = [...text].reduce((n, c) => n + (c < '\u0100' ? 9.5 : 16), 0) + 24;
  if (left) x += w / 2;
  const cx = Math.max(w / 2 + 2, Math.min(W - w / 2 - 2, x));
  const g = el('g', { class: 'word', transform: 'translate(' + cx + ' ' + y + ')' }, parent);
  el('rect', { x: -w / 2, y: -17, width: w, height: 34, rx: 8 }, g);
  el('text', { y: 5.6 }, g).textContent = text;
}
function teach(f) {
  let g = board.querySelector('#guide');
  if (g) g.remove();
  if (game.mode !== 'first') {
    // 流れが初めて合わさったとき
    if (told && told.cur === cur && !cur.solved) told = null;
    if (!told && cur.moves && !cur.solved) {
      const at = refs.tot.findIndex((t, id) => t && refs.edges.filter((e) => cur.p.nodes[e.id][e.side ? 'r' : 'l'] === id && f.out[e.id][e.side] > 0).length > 1);
      if (at >= 0 && learn('add')) told = { cur, at, text: '合わさると、足し算' };
    }
    if (!told || told.cur !== cur) return;
    // 流れの本数の札にかからない高さに出す
    const p = refs.pos[told.at];
    const half = told.text.length * 8 + 26;
    const cx = Math.max(half, Math.min(W - half, p.x));
    const hits = (dy) => refs.edges.filter((e) => Math.abs(e.cx - cx) < half && Math.abs(e.cy - p.y - dy) < 28).length;
    const dy = [-50, 34, -66, 46, -80, 60].reduce((a, b) => (hits(b) < hits(a) ? b : a));
    word(p.x, p.y + dy, told.text, el('g', { id: 'guide' }, board));
    return;
  }
  g = el('g', { id: 'guide' }, board);
  const { x, y } = refs.pos[refs.jn[0].id];
  if (cur.solved) return word(x, y - 48, game.pink ? '半分ずつだと、ピンクは右' : '半分ずつ。左が1本多い', g);
  word(x + 36, y, keys ? 'Space を押す' : cur.moves ? 'もう一度' : '押してみる', g, true);
  if (keys) return;
  const h = el('g', { class: 'hand', transform: 'translate(' + (x + 11) + ' ' + (y + 11) + ')' }, g);
  h.innerHTML = '<g><circle class="tap" r="13"/><g class="fin">' + HAND.replace(/<rect/g, '<rect class="back"') + HAND + '</g></g>';
}
const HAND = '<rect x="-5.4" y="0" width="10.8" height="27" rx="5.4"/><rect x="-12.6" y="17" width="25.2" height="22" rx="8"/>';

// ---------- 操作 ----------
function tapJunction(k) {
  if (!cur || cur.solved) return;
  cur.hist.push({ s: cur.settings.slice(), m: cur.moves });
  if (cur.hist.length > 300) cur.hist.shift();
  cur.settings[k] = (cur.settings[k] + 1) % 3;
  cur.moves++;
  cur.sel = k;
  snd.knock();
  update();
}
function undo() {
  if (!cur || cur.solved || !cur.hist.length) return;
  const back = cur.hist.pop();
  cur.settings = back.s;
  cur.moves = back.m;
  update(true);
}
function resetAll() {
  if (!cur || cur.solved || cur.settings.every((s, i) => s === cur.p.start[i])) return;
  cur.hist.push({ s: cur.settings.slice(), m: cur.moves });
  cur.settings = cur.p.start.slice();
  cur.moves = 0;
  update(true);
}
function moveFocus(d) {
  const n = refs.jn.length;
  if (!n || !cur || cur.solved) return;
  const at = cur.sel < 0 ? (d > 0 ? -1 : 0) : cur.sel;
  const k = (at + d + n) % n;
  refs.jn[k].g.focus({ preventScroll: true });
  cur.sel = k;
  update(true);
}

// ---------- 解けたとき ----------
function solve() {
  cur.solved = true;
  board.classList.add('solved');
  const t = Math.round(cur.elapsed / 1000);
  const result = { t, m: cur.moves, least: cur.moves <= cur.least };
  const g = game;
  if (cur.again) {
    // もう一度といた問題は、記録に数えない
  } else if (g.mode === 'daily') {
    g.results.push(result);
    if (!g.replay) {
      const fin = g.results.length >= 3;
      lsSet(SLUG + ':daily', JSON.stringify({ date: g.date, done: g.results.slice(), finished: fin }));
      if (fin) addDay(g.date);
      publishRecord();
    }
  } else if (g.mode === 'endless') {
    g.cleared++;
    if (result.least) g.least = (g.least || 0) + 1;
    if (g.level > loadBest()) upLvChosen = false;
    saveBest(g.level);
    publishRecord();
    g.time = (g.time || 0) + t;
    postResult('流しそうめん ' + (g.keep ? 'Lv.' + g.level + 'のまま' : 'どんどん遊ぶ Lv.' + g.level + 'まで') + '\n' + g.cleared + '問、ぴったり分けました' + (g.least ? '（最少の手で' + g.least + '問）' : ''), picture('Lv.' + g.level, [g.cleared + '問 ぴったり', fmtClock(g.time)]));
  } else if (g.mode === 'pink') {
    g.cleared++;
    if (result.least) g.least = (g.least || 0) + 1;
    g.time = (g.time || 0) + t;
    if (!g.keep) {
      pinkLv = g.level + 1;
      lsSet(SLUG + ':pinklv', String(pinkLv));
    }
    publishRecord();
    postResult('流しそうめん ピンクの1本 Lv.' + g.level + (g.keep ? 'のまま' : 'まで') + '\n' + g.cleared + '問、ピンクを届けました' + (g.least ? '（最少の手で' + g.least + '問）' : ''), picture('Lv.' + g.level, ['ピンクも ぴったり', g.cleared + '問・' + fmtClock(g.time)]));
  }
  update(true);
  snd.chime();
  doneTimer = setTimeout(() => showSolved(result), g.mode === 'first' ? 1900 : 1100);
}
/** 同じ問題を、こんどは最少の手で。 */
function again() {
  startPuzzle(cur.p);
  cur.again = true;
}
function next() {
  const g = game;
  closeSheet();
  if (g.mode === 'first') return g.then();
  if (g.mode === 'daily') {
    if (g.results.length >= 3) return dailyDone();
    g.idx++;
    return startPuzzle(dailyPuzzle(g.date, g.idx));
  }
  if (g.mode === 'pink') {
    if (!g.keep) g.level++;
    return startPuzzle(pinkPuzzle(g.base, g.level, g.cleared));
  }
  if (g.keep) return startPuzzle(endlessPuzzle(g.base, g.level, g.cleared));
  g.level++;
  g.prevBest = Math.max(g.prevBest, g.level - 1);
  startPuzzle(endlessPuzzle(g.base, g.level, 0));
}
function leave() {
  if (game.mode === 'endless' && !cur.solved && game.cleared > 0 && cur.hist.length) return confirmLeave();
  goTitle();
}

// ---------- 紙（結果・確認・遊び方） ----------
const sheet = $('sheet');
const card = $('sheetCard');
let sheetOpen = false;
let openedAt = 0;
let onDismiss = null;
function closeSheet() {
  sheetOpen = false;
  onDismiss = null;
  sheet.hidden = true;
  card.innerHTML = '';
  $('title').inert = false;
  $('play').inert = false;
}
function show(html, acts, opts) {
  const o = opts || {};
  card.innerHTML = html;
  sheet.className = 'sheet' + (o.clear ? ' clear' : '') + (o.page ? ' page' : '');
  sheet.hidden = false;
  card.scrollTop = 0;
  sheetOpen = true;
  openedAt = performance.now();
  onDismiss = o.dismiss || null;
  $('title').inert = true;
  $('play').inert = !o.clear ? true : false;
  card.querySelectorAll('[data-act]').forEach((b) => {
    b.addEventListener('click', () => {
      if (performance.now() - openedAt < 350) return;
      const f = acts[b.dataset.act];
      if (f) f();
    });
  });
  const first = card.querySelector('.primary') || card.querySelector('button');
  if (first) first.focus({ preventScroll: true });
}
function dismiss() {
  if (!sheetOpen || !onDismiss) return;
  const f = onDismiss;
  closeSheet();
  f();
}
const statLine = (r) => '<p><span class="num">' + fmtClock(r.t) + '</span>' + (r.least ? '<b class="least">最少の' + r.m + '回</b>' : r.m + '回（最少は' + cur.least + '回）') + '</p>';
function showSolved(result) {
  const g = game;
  const go = (label, more) => '<div class="btns"><button class="btn primary" data-act="next">' + label + '</button>' + (more || '') + '</div>';
  const retry = result.least ? '' : '<button class="btn plain" data-act="again">' + cur.least + '回でとく</button>';
  const stop = retry || '<button class="btn plain" data-act="title">やめる</button>';
  const put = (title, body, buttons) => {
    show('<h2 id="sheetTitle">' + title + '</h2>' + body + buttons, { next, again, title: goTitle }, { clear: true });
    // そろったお椀が紙にかくれるぶんだけ、盤を上へ
    const over = board.getBoundingClientRect().bottom - card.getBoundingClientRect().top + 6;
    if (over > 0 && innerHeight > 460) board.style.transform = 'translateY(' + -Math.ceil(over) + 'px)';
  };
  if (g.mode === 'first') {
    const to = g.then === startDaily ? '今日の問題へ' : g.then === startEndless ? 'どんどん遊ぶへ' : g.then === startPink ? '本番へ' : 'タイトルへ';
    return put('そろいました', g.pink ? '<p>本数がぴったりで、<br />ピンクがあの子に届けば完成。</p>' : '<p>どのお椀も「ほしい」本数なら完成。</p>', go(to));
  }
  if (g.mode === 'pink') return put('レベル' + g.level + ' そろいました', statLine(result), go(g.keep ? '次の問題へ' : 'レベル' + (g.level + 1) + 'へ', stop));
  if (g.mode === 'daily') {
    if (g.results.length >= 3) return retry ? put('そろいました', statLine(result), go('3問の結果へ', retry)) : dailyDone();
    return put('そろいました', statLine(result), go('次の問題へ', retry));
  }
  if (g.keep) return put(g.cleared + '問目 そろいました', statLine(result), go('次の問題へ', stop));
  put('レベル' + g.level + ' そろいました', statLine(result) + (g.prevBest > 0 && g.level === g.prevBest + 1 ? '<p>さいこう記録です</p>' : ''), go('レベル' + (g.level + 1) + 'へ', stop));
}
/** 今日の3問が終わったとき。流れてくるそうめんが、3問の時間の字になる。 */
function dailyDone() {
  const g = game;
  const official = loadDaily(g.date);
  const shown = g.results;
  const rec = official.finished ? official.done : shown;
  const sum = (list, key) => list.reduce((a, r) => a + r[key], 0);
  const streak = currentStreak();
  const md = parseInt(g.date.slice(5, 7), 10) + '/' + parseInt(g.date.slice(8, 10), 10);
  postResult(
    '流しそうめん ' + md + ' 今日の問題\n3問そろいました・' + fmtClock(sum(rec, 't')) + '・' + sum(rec, 'm') + '回' + (rec.filter((r) => r.least).length ? '（最少の手で' + rec.filter((r) => r.least).length + '問）' : '') + (streak >= 2 ? '\n' + streak + '日続けています' : ''),
    picture(fmtClock(sum(rec, 't')), ['3問 ぴったり', sum(rec, 'm') + '回']),
    { date: g.date, value: sum(rec, 't'), unit: '秒', hints: 0 },
  );
  const total = fmtClock(sum(shown, 't'));
  show(
    '<canvas aria-hidden="true"></canvas><p class="sr">合計 ' + total + '</p><div class="big-bowl"><h2 id="sheetTitle">今日の3問 ぴったり</h2>' +
      '<div class="each">' + shown.map((r, i) => '<span>Lv.' + DAILY_LEVELS[i] + '<b>' + fmtClock(r.t) + '</b>' + (r.least ? '最少の' : '') + r.m + '回</span>').join('') + '</div>' +
      '<p>' + (g.replay ? '記録は最初の1回のまま' : streakLine(streak).replace('。', '<br />')) + '</p></div>' +
      '<div class="btns row"><button class="btn plain" data-act="title">タイトルへ</button><button class="btn primary" data-act="endless">どんどん遊ぶ</button></div>',
    { endless: startEndless, title: goTitle },
    { page: true },
  );
  // 縦長では「分」と「秒」を2段に、横長では1行に
  fall(card.querySelector('canvas'), card.querySelector('.big-bowl'), (W, bottom) => {
    const [m, sec] = total.split(':');
    if (innerHeight < 460) return [{ t: total, x: W * 0.24, y: bottom * 0.5, size: bottom * 0.7, max: W * 0.42 }];
    if (W > 600 && bottom < W) return [{ t: total, x: W / 2, y: bottom * 0.5, size: bottom * 0.9, max: W * 0.8 }];
    if (m === '0') return [{ t: Number(sec) + '秒', x: W / 2, y: bottom * 0.5, size: bottom * 0.8, max: W * 0.86 }];
    const row = { x: W / 2, size: bottom * 0.4, max: W * 0.86 };
    return [{ ...row, t: m + '分', y: bottom * 0.27 }, { ...row, t: Number(sec) + '秒', y: bottom * 0.74 }];
  });
}
function confirmLeave() {
  show(
    '<h2 id="sheetTitle">ここでやめますか</h2><p>この問題のつづきは残りません。レベルの記録は残ります。</p>' +
      '<div class="btns row"><button class="btn" data-act="yes">やめる</button><button class="btn primary" data-act="no">つづける</button></div>',
    { no: closeSheet, yes: () => { closeSheet(); goTitle(); } },
    { dismiss: () => {} },
  );
}
/** 遊び方の絵: 5本が、左へ全部・右へ全部・半分ずつ */
function ways() {
  return [0, 1, 2].map((s) => {
    const [a, b] = split(5, s);
    const lines = Array.from({ length: 5 }, (_, i) => {
      const left = i < a;
      const x = 50 + (i - 2) * 5;
      const to = left ? 24 + (i - (a - 1) / 2) * 5 : 76 + (i - a - (b - 1) / 2) * 5;
      return '<path d="M' + x + ' 0V30C' + x + ' 52 ' + to + ' 48 ' + to + ' 74" fill="none" stroke="' + (i === 3 ? '#ff6f86' : '#fff') + '" stroke-width="3"/>';
    }).join('');
    return '<figure><svg viewBox="0 0 100 74" aria-hidden="true">' + lines + '</svg>' + SETTINGS[s] + '</figure>';
  }).join('');
}
function help(fromTitle) {
  show(
    '<h2 id="sheetTitle">遊び方</h2><div class="ways">' + ways() + '</div><ul class="words">' +
      '<li>丸い分かれ目を押すたびにこの3つがかわる。割りきれないときは、左が1本多い。</li>' +
      '<li>合わさると足し算。</li>' +
      '<li>どのお椀も「ほしい」本数になれば完成。押す前に頭の中で流して、最少の回数をねらう。</li>' +
      '</ul><details><summary style="padding:12px 0;font-weight:700;cursor:pointer">くわしく</summary><ul class="words"><li>「ピンクの1本」では、ピンクもほしがる子のお椀へ。ピンクは「半分ずつ」だと、いつも右（少ないほう）へ。1本しか来ないときは、その1本の行く左へ。</li>' +
      '<li class="keys">キー：←→ 分かれ目をえらぶ、Space 切りかえ、Z もどす、R 最初から、M 音</li>' +
      '</ul></details><div class="btns"><button class="btn primary" data-act="ok">とじる</button>' +
      (fromTitle ? '<button class="btn plain" data-act="first">小さい問題でためす</button>' : '') + '</div>',
    { ok: closeSheet, first: () => startFirst(goTitle) },
    { dismiss: () => {} },
  );
}

// ---------- ボタンとキーボード ----------
$('btnUndo').addEventListener('click', undo);
$('btnReset').addEventListener('click', resetAll);
$('btnHome').addEventListener('click', leave);
$('btnHelp').addEventListener('click', () => help(false));
$('btnSound').addEventListener('click', toggleSound);
$('goHelp').addEventListener('click', () => help(true));
$('goDaily').addEventListener('click', () => begin(startDaily));
$('goEndless').addEventListener('click', () => begin(startEndless));
$('goPink').addEventListener('click', startPink);
$('paceSeg').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  pace = b.dataset.pace === 'keep' ? 'keep' : 'up';
  lsSet(SLUG + ':pace', pace);
  renderTitle();
  const again = $('paceSeg').querySelector('[data-pace="' + pace + '"]');
  if (again) again.focus();
});
$('fromSeg').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  const lv = +b.dataset.lv;
  if (pace === 'keep') {
    keepLv = lv;
    lsSet(SLUG + ':keeplv', String(lv));
  } else {
    upLv = lv;
    upLvChosen = true;
  }
  renderTitle();
  const again = $('fromSeg').querySelector('[data-lv="' + lv + '"]');
  if (again) again.focus();
});
window.addEventListener('keydown', (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  const key = e.key;
  const arrows = key === 'ArrowLeft' || key === 'ArrowRight' || key === 'ArrowUp' || key === 'ArrowDown';
  const onButton = e.target.closest && e.target.closest('button');
  if (app.dataset.screen === 'play' && (arrows || (key === ' ' && !onButton))) e.preventDefault();
  if (sheetOpen) {
    if (key === 'Escape') dismiss();
    return;
  }
  if (app.dataset.screen !== 'play' || !cur) return;
  if (key === 'ArrowRight' || key === 'ArrowDown') moveFocus(1);
  else if (key === 'ArrowLeft' || key === 'ArrowUp') moveFocus(-1);
  else if (key === 'z' || key === 'Z' || key === 'Backspace') undo();
  else if (key === 'r' || key === 'R') resetAll();
  else if (key === 'm' || key === 'M') toggleSound();
  else if (key === 'Escape') leave();
});

// ---------- 時間 ----------
let lastTick = performance.now();
setInterval(() => {
  const now = performance.now();
  const dt = now - lastTick;
  lastTick = now;
  if (!cur || cur.solved || document.hidden || sheetOpen || app.dataset.screen !== 'play') return;
  cur.elapsed += Math.min(dt, 1000);
  $('timeBox').textContent = fmtClock(cur.elapsed / 1000);
}, 250);
document.addEventListener('visibilitychange', () => {
  lastTick = performance.now();
  snd.pause(document.hidden);
});

// ---------- 大きさを窓に合わせる ----------
function layout() {
  if (!cur) return;
  const wrap = $('boardwrap');
  const w = wrap.clientWidth;
  const h = wrap.clientHeight;
  if (!w || !h) return;
  const s = Math.min(w / W, h / H, 1.6);
  board.style.width = Math.floor(W * s) + 'px';
  board.style.height = Math.floor(H * s) + 'px';
}
window.addEventListener('resize', layout);
document.addEventListener('contextmenu', (e) => e.preventDefault());

renderTitle();
