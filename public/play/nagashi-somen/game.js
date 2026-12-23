// 流しそうめん: 画面の動きと保存。問題づくりと流れの計算は logic.js。
import { DAILY_LEVELS, SETTINGS, bowls, dailyBase, dailyPuzzle, endlessPuzzle, firstPuzzle, flow, hash32, isSolved, split } from './logic.js';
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
// { date, done: [{ t: 秒, m: 手数 }], finished }
function loadDaily(ymd) {
  const o = readJson(SLUG + ':daily');
  if (o && o.date === ymd && Array.isArray(o.done)) {
    const done = o.done.filter((r) => r && typeof r === 'object').slice(0, 3).map((r) => ({ t: r.t | 0, m: r.m | 0 }));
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
  if (!label) return;
  const st = currentStreak();
  if (st >= 2) label += '・' + st + '日続けています';
  try {
    localStorage.setItem('arcade:record:' + SLUG, JSON.stringify({ label: label.slice(0, 40), updatedAt: Date.now() }));
  } catch (e) {}
}
/** 1回終わるごとに、ページの「いまの結果を送る」へ知らせる（200字・4行まで）。 */
function postResult(text) {
  try {
    parent.postMessage({ type: 'arcade:result', slug: SLUG, text: text }, location.origin);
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
  if (pace === 'keep') $('endlessSub').textContent = 'レベル' + lv + 'のまま、次々に出てくる';
  else $('endlessSub').textContent = best > 0 ? 'さいこう Lv.' + best : 'レベルがどんどん上がる';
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
function startPuzzle(p) {
  clearTimeout(doneTimer);
  cur = { p, settings: p.start.slice(), hist: [], moves: 0, elapsed: 0, solved: false, sel: -1 };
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
  if (g.mode === 'first') {
    $('modeLabel').textContent = 'まず、1つだけ分ける';
    $('subLabel').textContent = g.then === startDaily ? 'このあと、今日の問題' : g.then === startEndless ? 'このあと、どんどん遊ぶ' : '';
    return;
  }
  if (g.mode === 'daily') {
    $('modeLabel').textContent = '今日の問題 ' + (g.idx + 1) + '/3';
    $('subLabel').textContent = 'Lv.' + cur.p.level;
  } else {
    $('modeLabel').textContent = 'どんどん遊ぶ Lv.' + g.level + (g.keep ? '・' + (g.cleared + 1) + '問目' : '');
    $('subLabel').textContent = g.keep ? 'このレベルのまま、次々に出ます' : '解くたびにレベルが上がります';
  }
}

// ---------- 盤の絵 ----------
const W = 360;
const PADX = 8;
const TOP = 40;
let H = 600;
const refs = { edges: [], jn: [], tot: [], bowl: [], mg: [], pos: [] };

function buildBoard() {
  const p = cur.p;
  const rowsN = p.nodes[p.nodes.length - 1].layer + 1;
  const low = $('boardwrap').clientHeight < 300; // スマホの横向き
  const rowH = rowsN <= 3 ? (low ? 92 : 132) : rowsN >= 7 ? 80 : rowsN >= 6 ? 88 : 96;
  H = TOP + (rowsN - 1) * rowH + 54;
  board.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
  board.innerHTML = '';
  refs.edges = [];
  refs.jn = [];
  refs.tot = [];
  refs.bowl = [];
  refs.mg = [];
  refs.pos = p.nodes.map((nd) => ({ x: PADX + nd.x * (W - PADX * 2), y: TOP + nd.layer * rowH }));
  const gEdge = el('g', {}, board);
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
      // 竹の樋: 外の皮・節・内側・水・そうめん3本（流れていないときは乾いた竹）
      const tube = el('g', { class: 'tube empty' }, gEdge);
      const path = el('path', { class: 'edge', d }, tube);
      const knots = el('path', { class: 'knots', d }, tube);
      const inner = el('path', { class: 'inner', d }, tube);
      const water = el('path', { class: 'water', d }, tube);
      const noodle = el('g', { class: 'noodle off' }, tube);
      const strands = [-1, 0, 1].map((k) =>
        el('path', { class: 's' + (k + 1), d, transform: 'translate(' + k * 2.6 + ' 0)' }, noodle),
      );
      const lbl = el('g', { class: 'lbl off', transform: 'translate(' + (a.x + b.x) / 2 + ' ' + (y1 + y2) / 2 + ')' }, gLbl);
      const rect = el('rect', { x: -13, y: -10, width: 26, height: 20, rx: 10 }, lbl);
      const text = el('text', { y: 4.5 }, lbl);
      refs.edges.push({ id: nd.id, side, cx: (a.x + b.x) / 2, cy: (y1 + y2) / 2, tube, path, knots, inner, water, noodle, strands, lbl, rect, text });
    });
  });
  // 流し口・分かれ目・合流点・お椀
  p.nodes.forEach((nd) => {
    const { x, y } = refs.pos[nd.id];
    if (nd.kind === 's') {
      const g = el('g', { class: 'src', transform: 'translate(' + x + ' ' + y + ')' }, gNode);
      el('rect', { x: -66, y: -18, width: 132, height: 36, rx: 18 }, g);
      const t = el('text', { y: 7 }, g);
      t.innerHTML = '<tspan class="n">' + p.n + '</tspan><tspan dx="1">本が流れる</tspan>';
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
      const g = el('g', { class: 'bowl', transform: 'translate(' + x + ' ' + y + ')' }, gNode);
      el('path', { class: 'foot', d: 'M-12 41H12' }, g);
      el('path', { class: 'body', d: 'M-31 -22H31V4A31 33 0 0 1 -31 4Z' }, g);
      // お椀の口: 水の面と、届いたそうめんのとぐろ
      el('ellipse', { class: 'mouth', cx: 0, cy: -22, rx: 31, ry: 6 }, g);
      const coil = el('g', { class: 'coil' }, g);
      el('path', { class: 'rim', d: 'M-31 -22H31' }, g);
      const now = el('text', { class: 'now', y: 3 }, g);
      const want = el('text', { y: 20 }, g);
      want.innerHTML = '<tspan>ほしい</tspan><tspan class="mid" dx="2">' + nd.order + '</tspan>';
      refs.bowl[nd.id] = { g, now, coil, shown: -1 };
    }
    // 2本以上が合わさるノードには、合計を出す
    if (indeg[nd.id] >= 2 && nd.kind !== 'b') {
      const t = el('g', { class: 'tot off', transform: 'translate(' + (x + (nd.kind === 'j' ? 27 : 17)) + ' ' + (y - (nd.kind === 'j' ? 24 : 16)) + ')' }, gNode);
      el('rect', { x: -22, y: -10, width: 44, height: 20, rx: 10 }, t);
      const text = el('text', { y: 4 }, t);
      refs.tot[nd.id] = { g: t, text };
    }
  });
}

// お椀の口に見える、そうめんのすじ。本数が多いほど重なる（多すぎるときは5すじまで）
function coilFor(n, order) {
  if (n <= 0) return '';
  const k = Math.min(5, n);
  let out = '';
  for (let i = 0; i < k; i++) {
    const x = -20 + (40 * (i + 0.5)) / k;
    const dy = i % 2 ? 1.5 : -1.5;
    out += '<path d="M' + (x - 9).toFixed(1) + ' ' + (-22 + dy) + 'q4.5 -4 9 0t9 0"/>';
  }
  return out + (n > order ? '<path class="over" d="M22 -30l4 -5M26 -28l5 -3"/>' : '');
}

function iconFor(setting) {
  // 上から入って、下に左・右の2本へ出ていく形。使う側が太く、使わない側はうすい
  const stem = '<path d="M0 -13V0"/>';
  const l = '<path class="' + (setting === 1 ? 'dim' : '') + '" d="M0 0L-10 11"/>';
  const r = '<path class="' + (setting === 0 ? 'dim' : '') + '" d="M0 0L10 11"/>';
  return stem + l + r;
}

function update(quiet) {
  const p = cur.p;
  const f = flow(p, cur.settings);
  let liveEdges = 0;
  refs.edges.forEach((e) => {
    const c = f.out[e.id][e.side];
    const live = c > 0;
    if (live) liveEdges++;
    e.tube.setAttribute('class', 'tube ' + (live ? 'live' : 'empty'));
    // 本数が多いほど太い樋に見える（外の皮・節・内側を同じ割合で）
    const w = live ? 11 + 9 * Math.sqrt(c / p.n) : 10;
    e.path.setAttribute('stroke-width', w.toFixed(1));
    e.knots.setAttribute('stroke-width', (w + 3).toFixed(1));
    e.inner.setAttribute('stroke-width', (w - 5).toFixed(1));
    e.water.setAttribute('stroke-width', Math.max(2, w - 8).toFixed(1));
    // そうめんは本数に合わせて1〜3すじ
    e.strands.forEach((sp, k) => sp.classList.toggle('off', !live || k >= Math.min(3, c)));
    e.noodle.setAttribute('class', 'noodle' + (live ? '' : ' off'));
    e.lbl.setAttribute('class', 'lbl' + (live ? '' : ' off'));
    if (live) {
      e.text.textContent = c;
      const w = 14 + 8 * String(c).length;
      e.rect.setAttribute('width', w);
      e.rect.setAttribute('x', -w / 2);
    }
  });
  refs.jn.forEach((j, k) => {
    j.ico.innerHTML = iconFor(cur.settings[k]);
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
    r.now.innerHTML = '<tspan>いま </tspan><tspan class="big">' + n + '</tspan>';
    if (r.shown !== n) {
      // 最初の絵では鳴らさない。変わったお椀だけ、左から順に「ぽちゃ」
      if (r.shown !== undefined) {
        snd.plop(heard, n > r.shown);
        if (ok) snd.fit(heard);
        heard++;
      }
      r.shown = n;
      r.coil.innerHTML = coilFor(n, b.order);
    }
    r.g.setAttribute('aria-label', 'お椀、いま' + n + '本、ほしい' + b.order + '本');
  });
  const st = $('status');
  st.classList.toggle('done', wrong === 0);
  $('statusText').textContent = wrong === 0 ? 'そろいました' : 'あとお椀' + wrong + 'つ';
  $('btnUndo').classList.toggle('off', !cur.hist.length || cur.solved);
  $('btnReset').classList.toggle('off', cur.solved || cur.settings.every((s, i) => s === p.start[i]));
  renderInfo(f);
  teach(f);
  if (wrong === 0 && !cur.solved && !quiet) solve();
}
function renderInfo(f) {
  const info = $('info');
  const p = cur.p;
  if (cur.solved) {
    info.textContent = 'どのお椀もぴったり届きました';
    return;
  }
  if (game.mode === 'first' && !cur.moves) {
    info.textContent = 'お椀の「ほしい」本数に、そうめんを分けます';
    return;
  }
  if (cur.sel < 0) {
    info.textContent = '分かれ目をタップして、流す向きを切りかえます';
    return;
  }
  const j = refs.jn[cur.sel];
  const n = f.inflow[j.id];
  const s = cur.settings[cur.sel];
  const [a, b] = split(n, s);
  info.textContent = '分かれ目' + (cur.sel + 1) + '：' + SETTINGS[s] + (n ? '（' + n + '本が 左' + a + '・右' + b + '）' : '（まだ、ここには流れてきません）');
  void p;
}

// ---------- 手びき（はじめての人だけ） ----------
let told = null; // 起きたときに1回だけ言うこと { at: ノード, text }
/** 黒い札の1行。left のときは、x から右へ */
function word(x, y, text, parent, left) {
  const w = [...text].reduce((n, c) => n + (c < '\u0100' ? 9.5 : 16), 0) + 24;
  if (left) x += w / 2;
  const cx = Math.max(w / 2 + 2, Math.min(W - w / 2 - 2, x));
  const g = el('g', { class: 'word', transform: 'translate(' + cx + ' ' + y + ')' }, parent);
  el('rect', { x: -w / 2, y: -17, width: w, height: 34, rx: 17 }, g);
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
  if (cur.solved) return word(x, y - 48, '半分ずつ。左が1本多い', g);
  word(x + 36, y, keys ? 'Space を押す' : cur.moves ? 'もう一度' : '押してみる', g, true);
  if (keys) return;
  const h = el('g', { class: 'hand', transform: 'translate(' + (x + 11) + ' ' + (y + 11) + ')' }, g);
  h.innerHTML = '<g><circle class="tap" r="13"/><g class="fin">' + HAND.replace(/<rect/g, '<rect class="back"') + HAND + '</g></g>';
}
const HAND = '<rect x="-5.4" y="0" width="10.8" height="27" rx="5.4"/><rect x="-12.6" y="17" width="25.2" height="22" rx="8"/>';

// ---------- 操作 ----------
function tapJunction(k) {
  if (!cur || cur.solved) return;
  cur.hist.push(cur.settings.slice());
  if (cur.hist.length > 300) cur.hist.shift();
  cur.settings[k] = (cur.settings[k] + 1) % 3;
  cur.moves++;
  cur.sel = k;
  snd.knock();
  update();
}
function undo() {
  if (!cur || cur.solved || !cur.hist.length) return;
  cur.settings = cur.hist.pop();
  update(true);
}
function resetAll() {
  if (!cur || cur.solved || cur.settings.every((s, i) => s === cur.p.start[i])) return;
  cur.hist.push(cur.settings.slice());
  cur.settings = cur.p.start.slice();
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
  const result = { t, m: cur.moves };
  const g = game;
  if (g.mode === 'daily') {
    g.results.push(result);
    if (!g.replay) {
      const fin = g.results.length >= 3;
      lsSet(SLUG + ':daily', JSON.stringify({ date: g.date, done: g.results.slice(), finished: fin }));
      if (fin) addDay(g.date);
      publishRecord();
    }
  } else if (g.mode === 'endless') {
    g.cleared++;
    if (g.level > loadBest()) upLvChosen = false;
    saveBest(g.level);
    publishRecord();
    postResult('流しそうめん ' + (g.keep ? 'Lv.' + g.level + 'のまま' : 'どんどん遊ぶ Lv.' + g.level + 'まで') + '\n' + g.cleared + '問、ぴったり分けました');
  }
  update(true);
  snd.chime();
  doneTimer = setTimeout(() => showSolved(result), g.mode === 'first' ? 1900 : 1100);
}
function next() {
  const g = game;
  closeSheet();
  if (g.mode === 'first') return g.then();
  if (g.mode === 'daily') {
    g.idx++;
    return startPuzzle(dailyPuzzle(g.date, g.idx));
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
  sheet.className = 'sheet' + (o.clear ? ' clear' : '');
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
const statLine = (r) => '<p><span class="num">' + fmtClock(r.t) + '</span>　' + r.m + '回タップ</p>';
function showSolved(result) {
  const g = game;
  if (g.mode === 'first') {
    const to = g.then === startDaily ? '今日の問題へ' : g.then === startEndless ? 'どんどん遊ぶへ' : 'タイトルへ';
    return show(
      '<h2 id="sheetTitle">そろいました</h2><p>どのお椀も「ほしい」本数なら、完成です。</p><div class="btns"><button class="btn primary" data-act="next">' + to + '</button></div>',
      { next },
      { clear: true },
    );
  }
  if (g.mode === 'daily') {
    if (g.results.length >= 3) return dailyDone();
    return show(
      '<h2 id="sheetTitle">そろいました</h2>' + statLine(result) +
        '<div class="btns"><button class="btn primary" data-act="next">次の問題へ（Lv.' + DAILY_LEVELS[g.results.length] + '）</button></div>',
      { next },
      { clear: true },
    );
  }
  if (g.keep) {
    return show(
      '<h2 id="sheetTitle">そろいました</h2>' + statLine(result) + '<p class="strong">レベル' + g.level + 'で ' + g.cleared + '問目</p>' +
        '<div class="btns"><button class="btn primary" data-act="next">次の問題へ（レベル' + g.level + 'のまま）</button>' +
        '<button class="btn plain" data-act="title">ここでやめる</button></div>',
      { next, title: goTitle },
      { clear: true },
    );
  }
  const fresh = g.level > g.prevBest;
  show(
    '<h2 id="sheetTitle">Lv.' + g.level + ' そろいました</h2>' + statLine(result) + (fresh ? '<p class="strong">さいこう記録です</p>' : '') +
      '<div class="btns"><button class="btn primary" data-act="next">Lv.' + (g.level + 1) + ' へ</button>' +
      '<button class="btn plain" data-act="title">ここでやめる</button></div>',
    { next, title: goTitle },
    { clear: true },
  );
}
function dailyDone() {
  const g = game;
  const official = loadDaily(g.date);
  const shown = g.results;
  const rec = official.finished ? official.done : shown;
  const sum = (list, key) => list.reduce((a, r) => a + r[key], 0);
  const streak = currentStreak();
  const md = parseInt(g.date.slice(5, 7), 10) + '/' + parseInt(g.date.slice(8, 10), 10);
  postResult('流しそうめん ' + md + ' 今日の問題\n3問そろいました・' + fmtClock(sum(rec, 't')) + '・' + sum(rec, 'm') + '回タップ' + (streak >= 2 ? '\n' + streak + '日続けています' : ''));
  const tiles = shown.map((r, i) => '<div class="tile">Lv.' + DAILY_LEVELS[i] + '<b>' + fmtClock(r.t) + '</b>' + r.m + '回タップ</div>').join('');
  show(
    '<h2 id="sheetTitle">今日の3問、そろいました</h2><div class="tiles">' + tiles + '</div><p class="strong">合計 ' + fmtClock(sum(shown, 't')) + '</p>' +
      (g.replay ? '<p>もう一度遊んだ結果です。記録は最初の1回のままです。</p>' : '') +
      '<p class="strong">' + streakLine(streak) + '</p><p>あしたの問題は0時にかわります</p>' +
      '<div class="btns"><button class="btn primary" data-act="endless">どんどん遊ぶ</button><button class="btn plain" data-act="title">タイトルへ</button></div>',
    { endless: startEndless, title: goTitle },
  );
}
function confirmLeave() {
  show(
    '<h2 id="sheetTitle">ここでやめますか</h2><p>解いたレベルの記録は残ります。この問題のつづきは残りません。</p>' +
      '<div class="btns row"><button class="btn" data-act="yes">やめる</button><button class="btn primary" data-act="no">つづける</button></div>',
    { no: closeSheet, yes: () => { closeSheet(); goTitle(); } },
    { dismiss: () => {} },
  );
}
function help(fromTitle) {
  show(
    '<h2 id="sheetTitle">遊び方</h2><ul class="words">' +
      '<li><b>丸い分かれ目</b>を押すたびに、<b>左へ全部 → 右へ全部 → 半分ずつ</b>と切りかわります。</li>' +
      '<li>半分に割りきれないときは、<b>左に1本多く</b>流れます。</li>' +
      '<li>流れが合わさると、本数は<b>足し算</b>（「計」の数字）。</li>' +
      '<li>お椀の「いま」が「ほしい」と同じになると、黄色くなります。<b>全部のお椀がそろえば、完成</b>です。</li>' +
      '<li>キーボード：Tab か ←→↑↓ で分かれ目をえらぶ、Space か Enter で切りかえ、Z もどす、R 最初から、M 音を消す・出す。</li>' +
      '<li>上のスピーカーの印で、水とお椀の音を消せます。</li>' +
      '</ul><div class="btns"><button class="btn primary" data-act="ok">とじる</button>' +
      (fromTitle ? '<button class="btn plain" data-act="first">小さい問題で、ためす</button>' : '') + '</div>',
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
