// ひなたねこ: 画面の動きと保存。問題づくりと答えの確かめは logic.js。
import { FACE, LIGHTS, floor, meltOf } from './hinata.js';
import { photoOfBoard, photoOfDay } from './photo.js';
import { DAILY_LEVELS, conflicts, dailyPuzzle, endlessPuzzle, hash32, nextStep, params } from './logic.js';
import { SUN_FIRST, SUN_LEVELS, dailySun, stepOf, sunLevelOf, sunPuzzle, whenNames } from './mawaru.js';
import { onlyHere, wakeOf } from './wake.js';
import { openSun } from './hi.js';
import { besideHtml, besideSize, edges } from './narabe.js';

const SLUG = 'hinata-neko';
const $ = (id) => document.getElementById(id);
const app = $('app');
const board = $('board');
const NS = 'http://www.w3.org/2000/svg';
const EMPTY = 0;
const MARK = 1;
const CAT = 2;
const CELL = 40;
const HINT_PENALTY = 10; // 今日の問題ではヒント1回で10秒たす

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
// { date, done: [{ t: 秒, h: ヒント }], finished }
function loadDaily(ymd) {
  const o = readJson(SLUG + ':daily');
  if (o && o.date === ymd && Array.isArray(o.done)) {
    const done = o.done.filter((r) => r && typeof r === 'object').slice(0, 3).map((r) => ({ t: r.t | 0, h: r.h | 0 }));
    return { date: ymd, done, finished: done.length >= 3 };
  }
  return { date: ymd, done: [], finished: false };
}
function loadBest() {
  const n = parseInt(lsGet(SLUG + ':best') || '0', 10);
  return n > 0 && n < 100000 ? n : 0;
}
function saveBest(level) {
  if (level > loadBest()) {
    lsSet(SLUG + ':best', String(level));
    upLvChosen = false;
  }
}
/** サイトの「あなたの記録」に出す短い文（40字まで）。 */
function publishRecord() {
  const best = loadBest();
  const today = loadDaily(jstYmd());
  let label = '';
  if (best > 0) label = 'さいこう Lv.' + best;
  else if (today.finished) label = '今日の問題 3問解きました';
  else if (loadDays().length) label = '今日の問題を' + loadDays().length + '日';
  if (!label) return;
  const st = currentStreak();
  if (st >= 2) label += '・' + st + '日続けています';
  try {
    localStorage.setItem('arcade:record:' + SLUG, JSON.stringify({ label: label.slice(0, 40), updatedAt: Date.now() }));
  } catch (e) {}
}
/** 1回終わるごとに、ページの「いまの結果を送る」へ知らせる（200字・4行まで）。 */
function postResult(text, draw, day) {
  let image;
  try {
    image = draw && draw();
  } catch (e) {} // 絵がなくても文は送れる
  try {
    parent.postMessage({ type: 'arcade:result', slug: SLUG, text: text, image: image, day: day }, location.origin);
  } catch (e) {}
}
const fmtClock = (sec) => Math.floor(Math.max(0, sec) / 60) + ':' + String(Math.floor(Math.max(0, sec)) % 60).padStart(2, '0');

// ---------- 音（ファイルは使わず、その場で作る） ----------
let actx = null;
let soundOn = lsGet(SLUG + ':sound') !== 'off';
function wake() {
  if (!soundOn) return;
  try {
    if (!actx) actx = new (window.AudioContext || window.webkitAudioContext)();
    if (actx.state === 'suspended') actx.resume();
  } catch (e) {
    actx = null;
  }
}
function tone(freq, dur, vol, delay, type) {
  if (!soundOn || !actx) return;
  try {
    const t = actx.currentTime + (delay || 0);
    const o = actx.createOscillator();
    const g = actx.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, t);
    o.frequency.exponentialRampToValueAtTime(freq * 0.82, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(actx.destination);
    o.start(t);
    o.stop(t + dur + 0.02);
  } catch (e) {}
}
const sfx = {
  mark: () => tone(520, 0.05, 0.04, 0, 'triangle'),
  cat: () => tone(760, 0.12, 0.08),
  bad: () => tone(200, 0.16, 0.07, 0, 'triangle'),
  done: () => [660, 830, 990, 1320].forEach((f, i) => tone(f, 0.28, 0.07, i * 0.09)),
};

// ---------- 状態 ----------
let game = null;
let cur = null;
let pace = lsGet(SLUG + ':pace') === 'keep' ? 'keep' : 'up';
let upLv = 1;
let upLvChosen = false; // 自分で選ぶまでは、たどり着いた一番上のレベルから始める
let keepLv = Math.max(1, parseInt(lsGet(SLUG + ':keeplv') || '1', 10) || 1);
let autoDots = lsGet(SLUG + ':dots') !== 'off';
let doneTimer = 0;
const setScreen = (name) => {
  app.dataset.screen = name;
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
  const opts = [1, 3, 5, 7, 9].filter((lv) => lv === 1 || best >= lv);
  if (best > opts[opts.length - 1]) opts.push(best); // さいこう記録のレベルも選べる
  return opts;
}
const sizeOf = (lv) => params(lv).n;
/** 今日の問題は、3問とも日がまわる盤（2027-01-02 から。その前は3問めだけ）。 */
const daySun = (ymd, i) => sunLevelOf(ymd, i) > 0;
const daySize = (ymd, i) => (daySun(ymd, i) ? SUN_LEVELS[sunLevelOf(ymd, i) - 1].n : sizeOf(DAILY_LEVELS[i]));
const dayPuzzle = (ymd, i) => (daySun(ymd, i) ? dailySun(ymd, i) : dailyPuzzle(ymd, i));
const sunBest = () => Math.min(9999, Math.max(0, parseInt(lsGet(SLUG + ':sun') || '0', 10) || 0));
function renderTitle() {
  const ymd = jstYmd();
  const d = loadDaily(ymd);
  const best = loadBest();
  let sub = daySun(ymd, 0) ? '3問・窓の光が動く' : '3問・だれでも同じ問題';
  if (d.finished) sub = '今日は済み・' + fmtClock(d.done.reduce((a, r) => a + r.t, 0)) ;
  else if (d.done.length) sub = 'つづきから（' + (d.done.length + 1) + '問目）';
  $('dailySub').textContent = sub;
  $('goDaily').classList.toggle('main', !d.finished);
  $('goEndless').classList.toggle('main', d.finished);
  $('sunSub').textContent = sunBest() ? 'さいこう Lv.' + sunBest() : '窓の光が、とちゅうで動く';
  const opts = levelOptions();
  if (!upLvChosen || opts.indexOf(upLv) < 0) upLv = opts[opts.length - 1];
  if (opts.indexOf(keepLv) < 0) keepLv = 1;
  const lv = pace === 'keep' ? keepLv : upLv;
  if (pace === 'keep') $('endlessSub').textContent = 'レベル' + lv + '（' + sizeOf(lv) + '×' + sizeOf(lv) + '）のまま、次々に出てくる';
  else $('endlessSub').textContent = best > 0 ? 'さいこう Lv.' + best : '盤がだんだん大きくなる';
  for (const b of $('paceSeg').querySelectorAll('button')) b.setAttribute('aria-pressed', String(b.dataset.pace === pace));
  for (const b of $('autoSeg').querySelectorAll('button')) b.setAttribute('aria-pressed', String((b.dataset.auto === 'on') === autoDots));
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

// ---------- 音のボタン ----------
function renderSound() {
  const b = $('btnSound');
  b.setAttribute('aria-pressed', String(soundOn));
  b.setAttribute('aria-label', soundOn ? '音を消す' : '音を出す');
  b.classList.toggle('muted', !soundOn);
}
function toggleSound() {
  soundOn = !soundOn;
  lsSet(SLUG + ':sound', soundOn ? 'on' : 'off');
  renderSound();
  if (soundOn) {
    wake();
    sfx.cat();
  }
}
renderSound();

// ---------- 遊びはじめ ----------
/**
 * はじめての人には、4匹だけの小さな盤を1つ、先に出す。1匹めが決まると、のこりは置けない所が消えていって決まるので、
 * 読まなくても、列・色・となりの3つのきまりが手で分かる。
 */
const FIRST = { seed: 0, level: 0, n: 4, tier: 1, regions: [2, 0, 1, 1, 2, 2, 1, 1, 2, 2, 3, 1, 2, 3, 3, 3], solution: [1, 7, 8, 14] };
function begin(go) {
  const seen = lsGet(SLUG + ':rules') === '1' || loadDays().length > 0 || loadBest() > 0 || lsGet(SLUG + ':daily') !== null || lsGet('arcade:record:' + SLUG) !== null;
  if (seen) return go();
  wake();
  game = { mode: 'first', go };
  closeSheet();
  startPuzzle(FIRST);
}
/** 小さな盤で、いま言うこと（1行）と、指を出すマス。 */
function lead() {
  const at = (i) => cur.marks[i];
  if (cur.solved) return { cell: -1, say: '' };
  if (at(1) !== CAT) return { cell: 1, say: at(1) === MARK ? 'もう1回 おすと、ねこ' : 'この色のひなたは、1マスだけ。2回 おすと、ねこ' };
  if (at(7) !== CAT) return { cell: 7, say: at(7) === MARK ? 'もう1回 おすと、ねこ' : 'ねこの列と、となりは × 。横の列に のこった、ここへ' };
  const rest = [8, 14].filter((i) => at(i) !== CAT);
  return { cell: cur.elapsed - (cur.leadAt || 0) > 9000 ? rest[0] : -1, say: rest.length === 2 ? 'あと2匹。あいている所はどこ？' : 'あと1匹' };
}
function startDaily() {
  wake();
  const ymd = jstYmd();
  const d = loadDaily(ymd);
  game = { mode: 'daily', date: ymd, idx: d.finished ? 0 : d.done.length, results: d.finished ? [] : d.done.slice(), replay: d.finished };
  closeSheet();
  sunFirst(() => startPuzzle(dayPuzzle(ymd, game.idx)), daySun(ymd, game.idx));
}
/** 日がまわる盤のはじめてには、4匹の盤を1つ先に。時間は数えない。 */
function sunFirst(go, isSun = true) {
  if (!isSun || lsGet(SLUG + ':sun-rules') === '1') return go();
  game.teach = go;
  startPuzzle(SUN_FIRST);
}
function startSun() {
  wake();
  game = { mode: 'sun', base: hash32((Date.now() / 1000) | 0), level: sunBest() + 1, cleared: 0, prevBest: sunBest() };
  closeSheet();
  sunFirst(() => startPuzzle(sunPuzzle(hash32(game.base + 104729 * game.level) % 1000003, game.level)));
}
function startEndless() {
  wake();
  const lv = pace === 'keep' ? keepLv : upLv;
  game = { mode: 'endless', keep: pace === 'keep', base: hash32((Date.now() / 1000) | 0), level: lv, cleared: 0, prevBest: loadBest() };
  closeSheet();
  startPuzzle(endlessPuzzle(game.base, lv, 0));
}
function startPuzzle(p) {
  clearTimeout(doneTimer);
  const n = p.n;
  cur = { p, marks: new Array(n * n).fill(EMPTY), hist: [], elapsed: 0, hints: 0, solved: false, focus: -1, hint: -1, pop: -1, note: '' };
  $('timeBox').textContent = '0:00';
  board.classList.remove('solved');
  delete app.dataset.done;
  board.setAttribute('viewBox', '-4 -4 ' + (n * CELL + 8) + ' ' + (n * CELL + 8));
  hi.start(p);
  drawBase();
  renderBar();
  $('timeBox').style.visibility = game.mode === 'first' || game.teach ? 'hidden' : '';
  app.dataset.first = String(game.mode === 'first');
  setScreen('play');
  layout();
  update();
}
function renderBar() {
  const g = game;
  const n = cur.p.n;
  if (g.teach) {
    // 「今日の問題」を押して来た人には、今日の問題の前の練習だと分かるように
    $('modeLabel').textContent = g.mode === 'daily' ? '今日の問題' : '日がまわる';
    $('subLabel').textContent = 'まずは、4匹から';
  } else if (g.mode === 'sun') {
    $('modeLabel').textContent = '日がまわる Lv.' + g.level;
    $('subLabel').textContent = n + '×' + n + (cur.p.views.length > 2 ? '・昼もある' : '・光は' + cur.p.shift + 'マスずれる');
  } else if (g.mode === 'daily') {
    const md = parseInt(g.date.slice(5, 7), 10) + '月' + parseInt(g.date.slice(8, 10), 10) + '日';
    $('modeLabel').textContent = '今日の問題 ' + (g.idx + 1) + ' / 3';
    $('subLabel').textContent = md + '・' + (cur.p.views ? (cur.p.views.length > 2 ? '昼もある' : '日がまわる') : n + '×' + n);
  } else if (g.mode === 'first') {
    $('modeLabel').textContent = 'まずは、4匹';
    $('subLabel').textContent = 'ひなたで、ねかせます';
  } else {
    $('modeLabel').textContent = (g.keep ? 'Lv.' + g.level + '・' + (g.cleared + 1) + '問目' : 'どんどん遊ぶ Lv.' + g.level);
    $('subLabel').textContent = n + '×' + n + (g.keep ? '・同じレベルのまま' : '・解くたびに大きく');
  }
}

// ---------- 盤を描く ----------
let layers = null;
function drawBase() {
  const p = cur.p;
  const n = p.n;
  board.innerHTML = '';
  const base = el('g', {}, board);
  // 日がまわる盤では、光は盤より横に長い1枚で、盤の形に切りぬいた中をすべる
  const w = p.strip ? n + p.shift * (p.views.length - 1) : n;
  const light = p.strip ?? p.regions;
  if (p.strip) {
    el('rect', { width: n * CELL, height: n * CELL }, el('clipPath', { id: 'mado' }, base));
    base.setAttribute('clip-path', 'url(#mado)');
  }
  const pane = el('g', { class: 'hikari' }, base);
  for (let i = 0; i < w * n; i++) el('rect', { class: 'cell', x: (i % w) * CELL, y: ((i / w) | 0) * CELL, width: CELL, height: CELL, fill: LIGHTS[light[i] % 10] }, pane);
  // ひなたの境目は太い線
  let d = '';
  for (let r = 0; r < n; r++)
    for (let c = 0; c < w; c++) {
      const g = light[r * w + c];
      if (c < w - 1 && light[r * w + c + 1] !== g) d += 'M' + (c + 1) * CELL + ' ' + r * CELL + 'v' + CELL;
      if (r < n - 1 && light[(r + 1) * w + c] !== g) d += 'M' + c * CELL + ' ' + (r + 1) * CELL + 'h' + CELL;
    }
  el('path', { class: 'wall', d }, pane);
  hi.pane(pane);
  // つぎの時刻の境目を、うすい点線で（0 は朝に出す線）。小さい盤がとなりに出ているあいだは出さない（style.css）
  if (p.views) p.views.forEach((_, k) => el('path', { class: 'yoso', 'data-in': k, d: edges(p.views[(k + 1) % p.views.length], n) }, board));
  el('rect', { class: 'frame', x: 0, y: 0, width: n * CELL, height: n * CELL }, board);
  layers = { bad: el('g', {}, board), marks: el('g', {}, board), top: el('g', {}, board) };
}
function update() {
  const p = cur.p;
  const n = p.n;
  const cats = [];
  cur.marks.forEach((m, i) => m === CAT && cats.push(i));
  const bad = conflicts(p, cats);
  // いま見えていない時刻の光で、ぶつかるねこ（日がまわる盤だけ）
  cur.clash = p.views && !bad.size ? p.views.findIndex((v) => conflicts({ n, regions: v }, cats).size) : -1;
  const later = cur.clash >= 0 ? conflicts({ n, regions: p.views[cur.clash] }, cats) : new Set();
  const lights = p.views ?? [p.regions];
  // 置けないマス（ねこと同じ行・列・ひなた・となり）
  const blocked = new Array(n * n).fill(false);
  if (autoDots || game.mode === 'first')
    for (const i of cats) {
      const r = (i / n) | 0;
      const c = i % n;
      for (let k = 0; k < n * n; k++) {
        const kr = (k / n) | 0;
        const kc = k % n;
        if (kr === r || kc === c || lights.some((v) => v[k] === v[i]) || (Math.abs(kr - r) <= 1 && Math.abs(kc - c) <= 1)) blocked[k] = true;
      }
    }
  // ぶつかっている列・ひなたをうすく塗る
  let hl = '';
  if (bad.size) {
    const rowsN = {};
    const colsN = {};
    const regN = {};
    for (const i of cats) {
      rowsN[(i / n) | 0] = (rowsN[(i / n) | 0] || 0) + 1;
      colsN[i % n] = (colsN[i % n] || 0) + 1;
      regN[p.regions[i]] = (regN[p.regions[i]] || 0) + 1;
    }
    for (let i = 0; i < n * n; i++) {
      const r = (i / n) | 0;
      const c = i % n;
      if (rowsN[r] > 1 || colsN[c] > 1 || regN[p.regions[i]] > 1) hl += '<rect class="badline" x="' + c * CELL + '" y="' + r * CELL + '" width="' + CELL + '" height="' + CELL + '"/>';
    }
  }
  layers.bad.innerHTML = hl;
  let h = '';
  // 解けたら、どのねこも、自分のひなたの形いっぱいに伸びる
  if (cur.solved && !cur.sliding) h += cats.map(melt).join('');
  for (let i = 0; i < n * n; i++) {
    const x = (i % n) * CELL;
    const y = ((i / n) | 0) * CELL;
    const m = cur.marks[i];
    if (m === CAT) {
      // 場所は外の g で決める。use の x・y で決めると、伸び縮みの中心が盤の左上になり、下の猫だけ大きくはねた（2026-12-23、訪問者の声）
      h += '<g transform="translate(' + (x + 1) + ' ' + (y + 1) + ')"><use href="#neko' + (cur.solved ? '-face' : bad.has(i) ? '-up' : '') + '" class="cat' + (bad.has(i) ? ' bad' : '') + (cur.pop === i ? ' pop' : '') + '" data-i="' + i + '" width="38" height="38"/></g>';
      if (cur.solved) h += '<text class="zz" x="' + (x + 33) + '" y="' + (y + 14) + '" style="animation-delay:' + (0.8 + ((i * 0.37) % 2)).toFixed(2) + 's">z</text>';
    } else if (cur.solved) {
      continue;
    } else if (m === MARK) {
      h += '<path class="x" d="M' + (x + 14) + ' ' + (y + 14) + 'l12 12M' + (x + 26) + ' ' + (y + 14) + 'l-12 12"/>';
    } else if (blocked[i]) {
      h += '<path class="x auto" d="M' + (x + 16) + ' ' + (y + 16) + 'l8 8M' + (x + 24) + ' ' + (y + 16) + 'l-8 8"/>';
    }
  }
  layers.marks.innerHTML = h;
  if (cur.beside && !cur.solved) $('narabe').innerHTML = besideHtml(p, cur.when, cur.marks, blocked);
  let t = '';
  // ヒントが指す場所: 関わる範囲の外を暗くし、範囲を太い点線で囲み、手を置くマスに黒と黄色の輪（2026-12-19: 黄色をうすく塗るだけでは、黄色っぽいひなたとまざって見えなかった）
  if (cur.hint >= 0 && cur.hintArea) {
    const inA = new Set(cur.hintArea);
    let edge = '';
    for (let i = 0; i < n * n; i++) {
      const x = (i % n) * CELL;
      const y = ((i / n) | 0) * CELL;
      if (!inA.has(i)) {
        if (i !== cur.hint && !cur.hintFrom.includes(i)) t += '<rect class="hintdim" x="' + x + '" y="' + y + '" width="' + CELL + '" height="' + CELL + '"/>';
        continue;
      }
      const r = (i / n) | 0;
      const c = i % n;
      if (r === 0 || !inA.has(i - n)) edge += 'M' + x + ' ' + y + 'h' + CELL;
      if (r === n - 1 || !inA.has(i + n)) edge += 'M' + x + ' ' + (y + CELL) + 'h' + CELL;
      if (c === 0 || !inA.has(i - 1)) edge += 'M' + x + ' ' + y + 'v' + CELL;
      if (c === n - 1 || !inA.has(i + 1)) edge += 'M' + (x + CELL) + ' ' + y + 'v' + CELL;
    }
    t += '<path class="hintedge" d="' + edge + '"/>';
  }
  if (cur.hint >= 0) {
    const hx = (cur.hint % n) * CELL;
    const hy = ((cur.hint / n) | 0) * CELL;
    t += '<rect class="hint-out" x="' + (hx + 2) + '" y="' + (hy + 2) + '" width="' + (CELL - 4) + '" height="' + (CELL - 4) + '" rx="9"/>';
    t += '<rect class="hint" x="' + (hx + 2) + '" y="' + (hy + 2) + '" width="' + (CELL - 4) + '" height="' + (CELL - 4) + '" rx="9"/>';
  }
  if (game.mode === 'first' && !bad.size) {
    if (cur.leadCats !== cats.length) (cur.leadCats = cats.length), (cur.leadAt = cur.elapsed);
    const { cell } = lead();
    if (cell >= 0) {
      const x = (cell % n) * CELL;
      const y = ((cell / n) | 0) * CELL;
      t += '<rect class="hint-out" x="' + (x + 2) + '" y="' + (y + 2) + '" width="' + (CELL - 4) + '" height="' + (CELL - 4) + '" rx="9"/><rect class="hint" x="' + (x + 2) + '" y="' + (y + 2) + '" width="' + (CELL - 4) + '" height="' + (CELL - 4) + '" rx="9"/>';
      t += '<g transform="translate(' + (x + 15) + ' ' + (y + 17) + ')"><path class="yubi' + (cur.marks[cell] === MARK ? ' one' : '') + '" d="M6 21V4.2a3 3 0 0 1 6 0V13h7a5 5 0 0 1 5 5v4.5A8.5 8.5 0 0 1 15.500 31h-3A8.500 8.500 0 0 1 4 24.500L1.300 19.500a2.400 2.400 0 0 1 4.100-2.500z"/></g>';
    }
  }
  if (cur.focus >= 0 && !cur.solved) t += '<rect class="cursor" x="' + ((cur.focus % n) * CELL + 2) + '" y="' + (((cur.focus / n) | 0) * CELL + 2) + '" width="' + (CELL - 4) + '" height="' + (CELL - 4) + '" rx="8"/>';
  layers.top.innerHTML = t;
  cur.pop = -1;
  const st = $('status');
  const ok = cats.length === n && bad.size === 0 && later.size === 0;
  st.classList.toggle('done', ok);
  $('statusText').textContent = 'ねこ ' + cats.length + ' / ' + n;
  $('btnUndo').classList.toggle('off', !cur.hist.length || cur.solved);
  $('btnReset').classList.toggle('off', cur.solved || cur.marks.every((m) => m === EMPTY));
  $('btnHint').classList.toggle('off', cur.solved);
  renderInfo(cats, bad, later);
  hi.show(!cur.solved && (later.size > 0 || !!(game.teach && !cur.turned)), !cur.turned);
  if (ok && !cur.solved) solve();
}
function melt(cell) {
  const p = cur.p;
  const at = (i) => [(i % p.n) * CELL + CELL / 2, ((i / p.n) | 0) * CELL + CELL / 2];
  const m = meltOf(p.regions, p.n, cell);
  const late = (d) => ' style="animation-delay:' + (0.1 + d * 0.09).toFixed(2) + 's"';
  const [cx, cy] = at(cell);
  let s = '<path class="fur" d="' + FACE.body + '" transform="translate(' + (cx - 19) + ' ' + (cy - 19) + ') scale(.95)"/>';
  for (const [a, b, d] of m.line) s += '<path class="limb" pathLength="1" d="M' + at(a) + 'L' + at(b) + '"' + late(d) + '/>';
  for (const [i, d] of m.fill) s += '<rect class="fur in" x="' + at(i)[0] + '" y="' + at(i)[1] + '" width="' + CELL + '" height="' + CELL + '"' + late(d) + '/>';
  if (m.tail.length) s += '<path class="tail in" d="M' + m.tail.map((i) => at(i).map((v, k) => (k ? v + 7 : v))).join('L') + '"' + late(m.deep + 1) + '/>';
  return '<g>' + s + '</g>';
}
/** ぶつかっている2匹の、わけを1つだけ言う。 */
function whyBad(cats) {
  const n = cur.p.n;
  for (const [say, hit] of [
    ['同じ色のひなたに2匹います', (a, b) => cur.p.regions[a] === cur.p.regions[b]],
    ['同じ横の列に2匹います', (a, b) => ((a / n) | 0) === ((b / n) | 0)],
    ['同じ縦の列に2匹います', (a, b) => a % n === b % n],
    ['となりあっています。ななめもだめ', (a, b) => Math.abs(((a / n) | 0) - ((b / n) | 0)) <= 1 && Math.abs((a % n) - (b % n)) <= 1],
  ])
    if (cats.some((a, i) => cats.some((b, k) => k > i && hit(a, b)))) return say;
  return '';
}
function renderInfo(cats, bad, later) {
  const info = $('info');
  if (cur.solved) info.textContent = '';
  else if (cur.note) info.textContent = cur.note;
  else if (bad.size) info.textContent = whyBad(cats);
  else if (later.size) info.textContent = whenNames(cur.p)[cur.clash] + 'の光だと、同じ色のひなたに2匹います';
  else if (game.teach && !cur.turned) info.textContent = '上の日をおして、夕方にしてみよう';
  else if (game.teach && !cats.length) info.textContent = '光が1マスずれました。ねこは1日じゅう動きません。朝も夕方も、どの色にも1匹ずつ';
  else if (game.teach) info.textContent = cats.length < cur.p.n ? '朝の光も見くらべて' : '';
  else if (cur.p.views && !cats.length && cur.marks.every((m) => m === EMPTY)) info.textContent = whenNames(cur.p).join('も') + 'も、どの色にも1匹ずつ' + (cur.beside ? '' : '。点線は' + whenNames(cur.p)[(cur.when + 1) % cur.p.views.length] + 'の光');
  else if (game.mode === 'first') info.textContent = lead().say;
  else if (!cats.length && cur.marks.every((m) => m === EMPTY)) info.textContent = '1回押すと ×、2回で ねこ。な\u2060ぞると × をまとめて付けられます';
  else info.textContent = '';
}

// ---------- 操作 ----------
function snapshot() {
  cur.hist.push(cur.marks.slice());
  if (cur.hist.length > 400) cur.hist.shift();
}
function cellAt(e) {
  const pt = board.createSVGPoint();
  pt.x = e.clientX;
  pt.y = e.clientY;
  const m = board.getScreenCTM();
  if (!m) return -1;
  const q = pt.matrixTransform(m.inverse());
  const n = cur.p.n;
  const c = Math.floor(q.x / CELL);
  const r = Math.floor(q.y / CELL);
  if (c < 0 || r < 0 || c >= n || r >= n) return -1;
  return r * n + c;
}
let drag = null; // { start, startMark, mode: 'mark' | 'erase', moved, last }
board.addEventListener('pointerdown', (e) => {
  if (!cur || cur.solved || sheetOpen) return;
  e.preventDefault();
  wake();
  const i = cellAt(e);
  if (i < 0) return;
  // ヒントが付けた × は、読んで押しても ねこにしない（文を読んで押す人がいた）
  if (cur.hint === i && cur.hintArea && cur.marks[i] === MARK) {
    cur.hint = -1;
    cur.hintArea = null;
    cur.note = '';
    return update();
  }
  try {
    board.setPointerCapture(e.pointerId);
  } catch (err) {}
  snapshot();
  cur.note = '';
  cur.hint = -1;
  cur.hintArea = null;
  cur.focus = -1;
  const m = cur.marks[i];
  // 空いているマスから始めたら × を付けていく。× から始めたら、なぞった × を消していく
  drag = { start: i, startMark: m, mode: m === MARK ? 'erase' : 'mark', moved: false, last: i, changed: false };
  if (m === EMPTY) {
    cur.marks[i] = MARK;
    drag.changed = true;
    sfx.mark();
    update();
  }
});
board.addEventListener('pointermove', (e) => {
  if (!drag || !cur) return;
  const i = cellAt(e);
  if (i < 0 || i === drag.last) return;
  drag.last = i;
  if (!drag.moved) {
    drag.moved = true;
    // × から始めてなぞったら、はじめのマスの × も消す
    if (drag.mode === 'erase' && cur.marks[drag.start] === MARK) cur.marks[drag.start] = EMPTY;
  }
  const m = cur.marks[i];
  if (drag.mode === 'mark' && m === EMPTY) {
    cur.marks[i] = MARK;
    drag.changed = true;
    sfx.mark();
  } else if (drag.mode === 'erase' && m === MARK) {
    cur.marks[i] = EMPTY;
    drag.changed = true;
  } else return;
  update();
});
function endDrag() {
  if (!drag || !cur) return;
  const d = drag;
  drag = null;
  if (!d.moved) {
    // 1回押す: 空 → ×（もう付けた）、× → ねこ、ねこ → 空
    if (d.startMark === MARK) {
      cur.marks[d.start] = CAT;
      cur.pop = d.start;
      sfx.cat();
      d.changed = true;
    } else if (d.startMark === CAT) {
      cur.marks[d.start] = EMPTY;
      d.changed = true;
    }
  }
  if (!d.changed) cur.hist.pop();
  update();
  if (d.changed && !cur.solved) checkBad();
}
board.addEventListener('pointerup', endDrag);
board.addEventListener('pointercancel', endDrag);
function checkBad() {
  const cats = [];
  cur.marks.forEach((m, i) => m === CAT && cats.push(i));
  if (conflicts(cur.p, cats).size) sfx.bad();
}
function setCell(i, v) {
  if (!cur || cur.solved) return;
  snapshot();
  cur.note = '';
  cur.hint = -1;
  cur.hintArea = null;
  cur.marks[i] = v;
  if (v === CAT) {
    cur.pop = i;
    sfx.cat();
  } else if (v === MARK) sfx.mark();
  update();
  if (v === CAT) checkBad();
}
function undo() {
  if (!cur || cur.solved || !cur.hist.length) return;
  cur.marks = cur.hist.pop();
  cur.note = '';
  cur.hint = -1;
  cur.hintArea = null;
  update();
}
function resetAll() {
  if (!cur || cur.solved || cur.marks.every((m) => m === EMPTY)) return;
  snapshot();
  cur.marks = cur.marks.map(() => EMPTY);
  cur.note = '';
  cur.hint = -1;
  cur.hintArea = null;
  update();
}
// ヒント: まちがいがあればそれを教える。なければ、ねこが入るマスを1つ置く
function hint() {
  if (!cur || cur.solved) return;
  const p = cur.p;
  const n = p.n;
  const sol = new Set(p.solution);
  cur.hints++;
  cur.hintArea = null;
  // 練習の小さい盤は、時間をはからない
  const timed = game.mode === 'daily' && !game.teach;
  // 言うのは1問に1回。2回めからは、わけの文だけ（せまい欄で1行ぶん短くなる）
  const extra = timed && cur.hints === 1 ? '（+10秒）' : '';
  if (timed) cur.elapsed += HINT_PENALTY * 1000;
  const wrongCat = cur.marks.findIndex((m, i) => m === CAT && !sol.has(i));
  if (wrongCat >= 0) {
    cur.hint = wrongCat;
    cur.note = 'この ねこは、ここではありません' + extra;
    return update();
  }
  const wrongMark = cur.marks.findIndex((m, i) => m === MARK && sol.has(i));
  if (wrongMark >= 0) {
    cur.hint = wrongMark;
    cur.note = 'この × はちがいます。ここには ねこが入ります' + extra;
    return update();
  }
  // 考え方で進める1手を、わけといっしょに出す（2026-12-19: 「なぜそこか」を言えるように）
  const step = p.views ? stepOf(p, cur.marks) : nextStep(p, cur.marks);
  if (step) {
    if (step.when >= 0) hi.turn(step.when); // どちらの光を見れば分かるかも、ヒントのうち
    // 「ここだけ」の手は、ほかのマスに置けないわけも言い、わけになったねこは暗くしない
    const suns = p.views ? p.views.map((view, k) => ({ name: whenNames(p)[k] + 'に', view })) : [{ name: '', view: p.regions }];
    const wake = step.put === 'cat' ? wakeOf(n, cur.marks, step.area, step.cell, suns) : null;
    snapshot();
    cur.marks[step.cell] = step.put === 'cat' ? CAT : MARK;
    if (step.put === 'cat') {
      cur.pop = step.cell;
      sfx.cat();
    }
    cur.hint = step.cell;
    cur.hintArea = step.area;
    cur.hintFrom = wake ? wake.from : [];
    cur.note = (step.put === 'cat' ? onlyHere(wake) : step.why) + extra;
    return update();
  }
  // まだ ねこのいないひなたのうち、空いているマスがいちばん少ないところ
  let best = -1;
  let bestOpen = Infinity;
  for (const i of p.solution) {
    if (cur.marks[i] === CAT) continue;
    const g = p.regions[i];
    let open = p.views ? 1 : 0;
    for (let k = 0; k < n * n; k++) if (p.regions[k] === g && cur.marks[k] === EMPTY) open++;
    if (open < bestOpen) {
      bestOpen = open;
      best = i;
    }
  }
  if (best < 0) return update();
  snapshot();
  cur.marks[best] = CAT;
  cur.pop = best;
  cur.hint = best;
  cur.note = 'ここに ねこが入ります' + extra;
  sfx.cat();
  update();
}

// ---------- キーボード ----------
function moveFocus(dr, dc) {
  if (!cur || cur.solved) return;
  const n = cur.p.n;
  if (cur.focus < 0) cur.focus = 0;
  else {
    const r = Math.max(0, Math.min(n - 1, ((cur.focus / n) | 0) + dr));
    const c = Math.max(0, Math.min(n - 1, (cur.focus % n) + dc));
    cur.focus = r * n + c;
  }
  update();
}
function cycleFocus() {
  if (!cur || cur.focus < 0) return moveFocus(0, 0);
  const m = cur.marks[cur.focus];
  setCell(cur.focus, m === EMPTY ? MARK : m === MARK ? CAT : EMPTY);
}

// ---------- 解けたとき ----------
function solve() {
  cur.solved = true;
  cur.focus = -1;
  cur.hint = -1;
  cur.hintArea = null;
  cur.note = '';
  board.classList.add('solved');
  app.dataset.done = '';
  const t = Math.round(cur.elapsed / 1000);
  const result = { t, h: cur.hints };
  const g = game;
  if (g.teach) lsSet(SLUG + ':sun-rules', '1');
  else if (g.mode === 'sun') {
    g.cleared++;
    if (g.level > sunBest()) lsSet(SLUG + ':sun', String(g.level));
    postResult('ひなたねこ 日がまわる Lv.' + g.level + '\n' + whenNames(cur.p).join('も') + 'も、' + cur.p.n + '匹ともひなたで寝ました', () => photoOfBoard(cur.p, cur.p.solution, cur.p.n));
  } else if (g.mode === 'daily') {
    g.results.push(result);
    (g.boards = g.boards || []).push(cur.p);
    if (!g.replay) {
      const fin = g.results.length >= 3;
      lsSet(SLUG + ':daily', JSON.stringify({ date: g.date, done: g.results.slice(), finished: fin }));
      if (fin) addDay(g.date);
      publishRecord();
    }
  } else if (g.mode === 'first') lsSet(SLUG + ':rules', '1');
  else {
    g.cleared++;
    g.asleep = (g.asleep || 0) + cur.p.n;
    saveBest(g.level);
    publishRecord();
    postResult('ひなたねこ ' + (g.keep ? 'Lv.' + g.level + 'のまま' : 'どんどん遊ぶ Lv.' + g.level + 'まで') + '\n' + g.cleared + '問、ねこを寝かせました', () =>
      photoOfBoard(cur.p, cur.marks.flatMap((m, i) => (m === CAT ? [i] : [])), g.asleep),
    );
  }
  if (cur.p.views) return sunSolved(result);
  update();
  sfx.done();
  doneTimer = setTimeout(() => showSolved(result), 1300);
}
/** 朝の光の形に寝て、日がまわるたびに、つぎの光の形に寝なおす。 */
function sunSolved(result) {
  const it = cur;
  const lie = (when, after) => {
    it.sliding = it.when !== when;
    hi.turn(when);
    if (it.sliding) update();
    doneTimer = setTimeout(() => {
      it.sliding = false;
      update();
      after();
    }, it.sliding ? 950 : 0);
  };
  lie(0, () => {
    sfx.cat();
    const on = (k) => {
      doneTimer = setTimeout(() => lie(k, () => {
        if (k < it.p.views.length - 1) {
          sfx.cat();
          return on(k + 1);
        }
        sfx.done();
        doneTimer = setTimeout(() => showSolved(result), 1300);
      }), 1300);
    };
    on(1);
  });
}
function next() {
  const g = game;
  closeSheet();
  if (g.teach) {
    const go = g.teach;
    delete g.teach;
    return go();
  }
  if (g.mode === 'sun') {
    g.level++;
    g.prevBest = Math.max(g.prevBest, g.level - 1);
    return startPuzzle(sunPuzzle(hash32(g.base + 104729 * g.level) % 1000003, g.level));
  }
  if (g.mode === 'daily') {
    g.idx++;
    return sunFirst(() => startPuzzle(dayPuzzle(g.date, g.idx)), daySun(g.date, g.idx));
  }
  if (g.keep) return startPuzzle(endlessPuzzle(g.base, g.level, g.cleared));
  g.level++;
  g.prevBest = Math.max(g.prevBest, g.level - 1);
  startPuzzle(endlessPuzzle(g.base, g.level, 0));
}
function leave() {
  if (game && game.mode === 'first') lsSet(SLUG + ':rules', '1');
  if (game && game.mode === 'endless' && cur && !cur.solved && game.cleared > 0 && cur.hist.length) return confirmLeave();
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
  delete app.dataset.sheet;
  card.innerHTML = '';
  $('title').inert = false;
  $('play').inert = false;
}
function show(html, acts, opts) {
  const o = opts || {};
  card.innerHTML = html;
  sheet.className = 'sheet' + (o.clear ? ' clear' : '') + (o.cls ? ' ' + o.cls : '');
  app.dataset.sheet = o.clear ? 'under' : 'full';
  sheet.hidden = false;
  card.scrollTop = 0;
  sheetOpen = true;
  openedAt = performance.now();
  onDismiss = o.dismiss || null;
  $('title').inert = true;
  $('play').inert = !o.clear;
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
const statLine = (r) => '<p class="stat"><span class="num">' + fmtClock(r.t) + '</span>' + (r.h ? 'ヒント' + r.h + '回' : 'ヒントなし') + '</p>';
const asleep = () => '<h2 id="sheetTitle">' + cur.p.n + '匹とも寝ました</h2>';
function showSolved(result) {
  const g = game;
  if (g.teach)
    return show(
      asleep() + '<p class="strong">光は動いて、ねこは動かない。<br />両方の光を見くらべるのがこつです。</p><div class="btns"><button class="btn primary" data-act="next">次の問題へ</button></div>',
      { next },
      { clear: true },
    );
  if (g.mode === 'sun')
    return show(
      asleep() + statLine(result) + '<p class="strong">Lv.' + g.level + (g.level > g.prevBest ? '・さいこう記録です' : '') + '</p>' +
        '<div class="btns row"><button class="btn" data-act="title">やめる</button><button class="btn primary" data-act="next">Lv.' + (g.level + 1) + 'へ</button></div>',
      { next, title: goTitle },
      { clear: true },
    );
  if (g.mode === 'first')
    return show(
      asleep() + '<p class="strong">どの列にもどの色にも1匹ずつ。<br />となりどうしはだめ。きまりはこれで全部です。</p>' +
        '<div class="btns"><button class="btn primary" data-act="go">' + (g.go === startDaily ? (daySun(jstYmd(), loadDaily(jstYmd()).done.length) && lsGet(SLUG + ':sun-rules') !== '1' ? 'もう1問、4匹の盤へ' : '今日の問題へ') : g.go === startSun ? '日がまわる盤へ' : '次の問題へ') + '</button></div>',
      { go: g.go },
      { clear: true },
    );
  if (g.mode === 'daily') {
    if (g.results.length >= 3) return dailyDone();
    const nx = daySize(g.date, g.results.length);
    return show(
      asleep() + statLine(result) +
        '<div class="btns"><button class="btn primary" data-act="next">次の問題へ（' + (daySun(g.date, g.results.length) && !daySun(g.date, 0) ? '日がまわる' : nx + '×' + nx) + '）</button></div>',
      { next },
      { clear: true },
    );
  }
  if (g.keep) {
    return show(
      asleep() + statLine(result) + '<p class="strong">レベル' + g.level + 'で ' + g.cleared + '問目</p>' +
        '<div class="btns row"><button class="btn" data-act="title">やめる</button><button class="btn primary" data-act="next">次の問題へ</button></div>',
      { next, title: goTitle },
      { clear: true },
    );
  }
  const fresh = g.level > g.prevBest;
  const nx = sizeOf(g.level + 1);
  show(
    asleep() + statLine(result) + '<p class="strong">Lv.' + g.level + (fresh ? '・さいこう記録です' : '') + '</p>' +
      '<div class="btns row"><button class="btn" data-act="title">やめる</button><button class="btn primary" data-act="next">Lv.' + (g.level + 1) + 'へ（' + nx + '×' + nx + '）</button></div>',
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
  const hs = sum(rec, 'h');
  postResult('ひなたねこ ' + md + ' 今日の問題\n3問解きました・' + fmtClock(sum(rec, 't')) + (hs ? '・ヒント' + hs + '回' : '・ヒントなし') + (streak >= 2 ? '\n' + streak + '日続けています' : ''), g.boards && g.boards.length === shown.length ? () => photoOfDay(g.boards, shown, fmtClock) : null, { date: g.date, value: sum(rec, 't'), unit: '秒', hints: hs });
  show(
    '<h2 id="sheetTitle">今日のねこはみんな寝ました</h2>' + longCat(shown) + '<p class="sr">' + shown.map((r, i) => i + 1 + '問目 ' + fmtClock(r.t) + (r.h ? ' ヒント' + r.h + '回' : ' ヒントなし')).join('、') + '</p>' +
      '<p class="stat"><span class="num">' + fmtClock(sum(shown, 't')) + '</span>3問の合計</p>' +
      '<p>' + (g.replay ? 'もう一度遊んだ結果です。記録は最初の1回のままです。' : streakLine(streak) + '。') + '<br />あしたの問題は0時にかわります。</p>' +
      '<div class="btns row"><button class="btn" data-act="title">はじめの画面へ</button><button class="btn primary" data-act="endless">どんどん遊ぶ</button></div>',
    { endless: startEndless, title: goTitle },
    { cls: 'day' },
  );
}
/** 今日の終わり: 3枚の窓の光に、1匹の長いねこ。光の上に、1問ずつの時間。 */
function longCat(shown) {
  const pane = (r, i) => {
    const x = i * 188;
    const n = daySize(game.date, i);
    return '<rect x="' + x + '" width="180" height="330" fill="' + LIGHTS[0] + '"/><path d="M' + x + ' 96h180M' + x + ' 206h180M' + x + ' 316h180" stroke="#f2a92e" stroke-width="4"/>' +
      '<text x="' + (x + 90) + '" y="34" class="t-small">' + n + '×' + n + (r.h ? '・ヒント' + r.h : '') + '</text><text x="' + (x + 90) + '" y="86" class="t-big">' + fmtClock(r.t) + '</text>';
  };
  return '<svg class="longcat" viewBox="0 0 640 420" aria-hidden="true"><g transform="matrix(1 -.105 -.13 1 66 78)">' + shown.map(pane).join('') +
    '<path class="fur" d="M44 150Q48 142 58 140L74 100 104 136H140L170 100 186 140H500Q546 140 546 186V270Q546 316 500 316H56Q10 316 10 270V190Q12 160 44 150Z"/><path class="pink" d="M72 128l6-15 13 17zM154 128l13-16 6 16z"/>' +
    '<path class="line" stroke-width="5.500" d="M74 176q14 12 28 0M142 176q14 12 28 0"/><path class="pink" d="M114 194h16l-8 10z"/><path class="line" stroke-width="4" d="M122 204q-2 12-13 11M122 204q2 12 13 11M66 200l-38 3M68 212l-34 12M178 200l38 3M176 212l34 12"/>' +
    '<path class="tail" stroke-width="6.500" d="M520 214Q524 292 470 294H250M214 262q30-10 60-3M388 262q28-9 56-3"/></g></svg>';
}
function confirmLeave() {
  show(
    '<h2 id="sheetTitle">ここでやめますか</h2><p>解いたレベルの記録は残ります。この問題のつづきは残りません。</p>' +
      '<div class="btns row"><button class="btn" data-act="yes">やめる</button><button class="btn primary" data-act="no">つづける</button></div>',
    { no: closeSheet, yes: () => { closeSheet(); goTitle(); } },
    { dismiss: () => {} },
  );
}
/** 遊び方の図: 1匹置くと、置けなくなるマス。 */
function helpBoard() {
  const R = [0, 0, 1, 1, 1, 0, 2, 2, 1, 3, 2, 2, 2, 3, 3, 4, 2, 4, 4, 3, 4, 4, 4, 4, 3];
  const n = 5;
  const cat = 11;
  let s = '';
  R.forEach((g, i) => (s += '<rect class="cell" x="' + (i % n) * CELL + '" y="' + ((i / n) | 0) * CELL + '" width="40" height="40" fill="' + LIGHTS[[0, 1, 3, 2, 5][g]] + '"/>'));
  let d = '';
  R.forEach((g, i) => {
    const [x, y] = [(i % n) * CELL, ((i / n) | 0) * CELL];
    if (i % n < n - 1 && R[i + 1] !== g) d += 'M' + (x + CELL) + ' ' + y + 'v40';
    if (i < n * n - n && R[i + n] !== g) d += 'M' + x + ' ' + (y + CELL) + 'h40';
    const [r, c, kr, kc] = [(i / n) | 0, i % n, (cat / n) | 0, cat % n];
    if (i !== cat && (r === kr || c === kc || g === R[cat] || (Math.abs(r - kr) < 2 && Math.abs(c - kc) < 2))) s += '<path class="x" d="M' + (x + 14) + ' ' + (y + 14) + 'l12 12M' + (x + 26) + ' ' + (y + 14) + 'l-12 12"/>';
  });
  return '<svg class="board helpboard" viewBox="-3 -3 206 206" aria-hidden="true">' + s + '<path class="wall" d="' + d + '"/><rect class="frame" width="200" height="200"/><use href="#neko" class="cat" x="41" y="81" width="38" height="38"/></svg>';
}
function help() {
  show(
    '<h2 id="sheetTitle">遊び方</h2><div class="howto">' + helpBoard() + '<div><p class="strong">横の列にも、縦の列にも、色ちがいのひなたにも、ねこを1匹ずつ。</p><p class="strong">となりどうしはだめ。ななめもだめ。</p></div></div><ul class="words">' +
      '<li><b>1回押す</b>×（ここにはいない印）</li><li><b>2回押す</b>ねこ。もう1回で空にもどる</li>' +
      '<li><b>なぞる</b>× をまとめて付ける。× から始めると、まとめて消す</li>' +
      '<li><b>× を自動で</b>ねこを置くと、置けなくなったマスにうすい × がつく</li>' +
      '<li><b>ヒント</b>まちがいか、次に決まるマスを1つ、わけといっしょに。今日の問題では10秒たす</li>' +
      '<li class="keys"><b>キーボード</b>矢印 マスをえらぶ、Space ×→ねこ→空、X ×、Z もどす、R 最初から、H ヒント、S 日をまわす、M 音</li>' +
      '<li><b>日がまわる</b>日をおすと、光だけが横へずれる。ねこは動かない。朝も夕方も、どの色にも1匹ずつ。レベル4からは、昼もある盤が出ます</li>' +
      '</ul><p>答えはかならず1とおり。考えれば決まります。</p><div class="btns row"><button class="btn" data-act="dots">' + (autoDots ? '× を自分でつける' : '× を自動でつける') + '</button><button class="btn primary" data-act="ok">とじる</button></div>',
    {
      ok: closeSheet,
      dots: () => {
        autoDots = !autoDots;
        lsSet(SLUG + ':dots', autoDots ? 'on' : 'off');
        closeSheet();
        renderTitle();
        if (cur) update();
      },
    },
    { dismiss: () => {}, cls: 'long' },
  );
}

// ---------- ボタンとキーボード ----------
$('btnUndo').addEventListener('click', undo);
$('btnReset').addEventListener('click', resetAll);
$('btnHint').addEventListener('click', hint);
$('btnHome').addEventListener('click', leave);
$('btnHelp').addEventListener('click', help);
$('btnSound').addEventListener('click', toggleSound);
$('goHelp').addEventListener('click', help);
$('goDaily').addEventListener('click', () => begin(startDaily));
$('goEndless').addEventListener('click', () => begin(startEndless));
$('goSun').addEventListener('click', () => begin(startSun));
$('paceSeg').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  pace = b.dataset.pace === 'keep' ? 'keep' : 'up';
  lsSet(SLUG + ':pace', pace);
  renderTitle();
  const again = $('paceSeg').querySelector('[data-pace="' + pace + '"]');
  if (again) again.focus();
});
// 置けないマスに自動で × をつけるか（前の「うすい点」と同じ記録 hinata-neko:dots を使う）
$('autoSeg').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  autoDots = b.dataset.auto === 'on';
  lsSet(SLUG + ':dots', autoDots ? 'on' : 'off');
  renderTitle();
  const again = $('autoSeg').querySelector('[data-auto="' + (autoDots ? 'on' : 'off') + '"]');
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
  if (key === 'ArrowRight') moveFocus(0, 1);
  else if (key === 'ArrowLeft') moveFocus(0, -1);
  else if (key === 'ArrowUp') moveFocus(-1, 0);
  else if (key === 'ArrowDown') moveFocus(1, 0);
  else if (key === ' ' && !onButton) cycleFocus();
  else if ((key === 'x' || key === 'X') && cur.focus >= 0) setCell(cur.focus, cur.marks[cur.focus] === MARK ? EMPTY : MARK);
  else if (key === 'z' || key === 'Z' || key === 'Backspace') undo();
  else if (key === 'r' || key === 'R') resetAll();
  else if (key === 'h' || key === 'H') hint();
  else if ((key === 's' || key === 'S') && cur.p.views) hi.press();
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
  if (!cur.p.views) sunAt(cur.elapsed);
  $('timeBox').textContent = fmtClock(cur.elapsed / 1000);
  // 手が止まっていたら、指をもう一度出す
  if (game.mode === 'first' && !drag && !cur.nudged && cur.leadCats >= 2 && lead().cell >= 0) {
    cur.nudged = true;
    update();
  }
}, 250);
document.addEventListener('visibilitychange', () => {
  lastTick = performance.now();
});

// ---------- 板の間と、床を動いていく日ざし ----------
/** 遊んでいるあいだに、日ざしが床を左から右へ動く。20分で、はしからはしまで。 */
const still = matchMedia('(prefers-reduced-motion: reduce)');
function sunAt(ms) {
  if (still.matches && ms) return;
  const k = Math.min(1, ms / 1200000);
  $('sun').style.transform = 'translateX(' + (-8 + k * 78).toFixed(2) + 'vw) skewX(' + (-24 + k * 40).toFixed(1) + 'deg)';
}
function paintFloor() {
  const cv = $('floor');
  const w = Math.min(1600, window.innerWidth);
  const h = Math.min(1600, window.innerHeight);
  if (cv.width === w && cv.height >= h) return;
  cv.width = w;
  cv.height = h;
  floor(cv.getContext('2d'), w, h, Math.max(64, Math.min(110, w * 0.19)));
}

// ---------- 大きさを窓に合わせる ----------
function layout() {
  if (!cur) return;
  const wrap = $('boardwrap');
  const box = $('narabe');
  const views = cur.p.views;
  // 小さい盤は、大きい盤を1ドットも小さくしないで入るときだけ出す
  app.dataset.beside = 'false';
  box.hidden = true;
  const wide = innerWidth >= innerHeight;
  if (views && !game.teach) {
    const room = wide ? [$('info').clientWidth, wrap.clientHeight - $('hi').offsetHeight - $('info').offsetHeight - document.querySelector('.actions').offsetHeight - 54] : [wrap.clientWidth - 130, wrap.clientHeight - 8 - Math.min(wrap.clientWidth, 760) + $('info').offsetHeight - (views.length > 2 ? 28 : 6)];
    const few = views.length - 1;
    // 横長の画面では、2枚を縦に積むほうが大きくなることがある
    // 小さい盤が1枚のときは、となりのヒントの文に150pxほど残す（7行に細長く折れていた）
    const most = wide ? 300 : few > 1 ? 210 : Math.max(96, Math.min(210, wrap.clientWidth - 204));
    const s = Math.max(besideSize(few, room[0], room[1], most), wide ? besideSize(1, room[0], room[1] / few - (few > 1 ? 22 : 0), 300) : 0);
    cur.beside = s > 0;
    box.style.setProperty('--s', s + 'px');
    box.hidden = !s;
    app.dataset.beside = String(s > 0);
  } else cur.beside = false;
  const w = wrap.clientWidth;
  const h = wrap.clientHeight - 8;
  if (w <= 0 || h <= 0) return;
  const s = Math.min(w, h, 760);
  board.style.width = Math.floor(s) + 'px';
  board.style.height = Math.floor(s) + 'px';
}
window.addEventListener('resize', () => {
  layout();
  if (cur) update();
  paintFloor();
});
/** 日がまわる盤の、上の帯。押すか横へ動かすと、光がすべる。 */
const hi = openSun($('hi'), {
  can: () => !!cur && !cur.solved && !sheetOpen,
  at(t) {
    sunAt(t * 1200000);
  },
  turned(when, byHand) {
    cur.when = when;
    board.dataset.when = String(when);
    cur.p.regions = cur.p.views[when];
    if (!byHand) return;
    cur.turned = true;
    if (cur.hintArea) {
      cur.hint = -1;
      cur.hintArea = null;
      cur.note = '';
    }
    wake();
    sfx.mark();
    update();
  },
});
$('narabe').addEventListener('click', (e) => {
  const one = e.target.closest('[data-when]');
  if (one && cur && !cur.solved && !sheetOpen) hi.turn(Number(one.dataset.when), true);
});
paintFloor();
sunAt(0);
document.addEventListener('contextmenu', (e) => e.preventDefault());
renderTitle();
publishRecord();
