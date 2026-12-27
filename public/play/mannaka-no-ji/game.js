// まんなかの字: 画面の動きと保存。問題は puzzles.js、送る絵は photo.js、字の形は ji/（問題ごとに1つ。scripts/game-letters.mjs が切り出す）。
'use strict';
const SLUG = 'mannaka-no-ji';
const P = window.PUZZLES || [];
const $ = (id) => document.getElementById(id);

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

// ---------- screen reader helpers ----------
function say(text) {
  const live = $('live');
  const d = document.createElement('div');
  d.textContent = text;
  live.appendChild(d);
  while (live.childNodes.length > 20) live.removeChild(live.firstChild);
}
function focusEl(e) {
  try {
    e.focus({ preventScroll: true });
  } catch (x) {}
}

// ---------- random / date ----------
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
  return days;
}
function currentStreak() {
  return streakOf(loadDays(), ymdStr(jstToday().ymd));
}
function streakNote(n) {
  return n >= 2 ? n + '日続けています' : '';
}
function jstToday() {
  const d = new Date(Date.now() + 9 * 3600 * 1000);
  const y = d.getUTCFullYear();
  const m = d.getUTCMonth() + 1;
  const day = d.getUTCDate();
  return { ymd: y * 10000 + m * 100 + day, m, day, wd: d.getUTCDay() };
}
function shuffle(a, rnd) {
  a = a.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
const WD = ['日', '月', '火', '水', '木', '金', '土'];


// ---------- 大きさ: 十字は画面いっぱいに、切りぬいた紙はその下に（横長の画面では右に） ----------
let crossSize = 390;
function fit() {
  const W = window.innerWidth;
  const H = window.innerHeight;
  const wide = W / H > 1.15;
  const low = H < 700;
  const bar = low ? 46 : 54;
  const info = low ? 76 : 90;
  const cross = wide ? Math.min(H - bar - 6, W * 0.56) : Math.min(W - 24, H - bar - info - (low ? 176 : 204), 720);
  const tile = wide ? Math.min((W - cross - 74) / 3, (H - bar - info - 40) / 2, 150) : Math.min((Math.min(W, 640) - 52) / 3, (H - bar - info - cross - 30) / 2, 160);
  crossSize = cross;
  const st = document.documentElement.style;
  st.setProperty('--x', Math.floor(cross) + 'px');
  st.setProperty('--t', Math.floor(tile) + 'px');
  $('app').classList.toggle('wide', wide);
}
window.addEventListener('resize', () => fit());
/** 和紙のすじ。ポスターと同じ、横にのびた白いせんい */
function paper() {
  const cv = Object.assign(document.createElement('canvas'), { width: 420, height: 420 });
  const c = cv.getContext('2d');
  const rnd = mulberry32(5);
  c.strokeStyle = '#fff';
  c.lineCap = 'round';
  for (let i = 0; i < 520; i++) {
    const [x, y, l] = [rnd() * 420, rnd() * 420, 14 + rnd() * 90];
    c.globalAlpha = 0.05 + rnd() * 0.16;
    c.lineWidth = 0.5 + rnd() * 1.1;
    for (const [dx, dy] of [[0, 0], [-420, 0], [0, -420]]) {
      c.beginPath();
      c.moveTo(x + dx, y + dy);
      c.quadraticCurveTo(x + dx + l / 2, y + dy + rnd() * 4 - 2, x + dx + l, y + dy + rnd() * 5 - 2.5);
      c.stroke();
    }
  }
  cv.toBlob((blob) => blob && document.documentElement.style.setProperty('--paper', 'url(' + URL.createObjectURL(blob) + ')'));
}
/** 問題の字だけを、問題ごとに読みこむ（1問 3KB ほど）。Apple の画面には、同じような明朝がはじめからある */
const jiReady = new Map();
function ji(p) {
  const i = P.indexOf(p);
  if (!jiReady.has(i)) {
    let done = Promise.resolve();
    try {
      const f = new FontFace('Ji' + i, "local('HiraMinProN-W6'), url(ji/" + String(i).padStart(2, '0') + '.woff2)');
      document.fonts.add(f);
      done = f.load().catch(() => {});
    } catch (e) {}
    jiReady.set(i, done);
  }
  return 'Ji' + i;
}

// ---------- audio ----------
let sound = lsGet(SLUG + ':sound') !== '0';
let actx = null;
let master = null;
function ensureAudio() {
  if (!sound) return false;
  try {
    if (!actx) {
      actx = new (window.AudioContext || window.webkitAudioContext)();
      master = actx.createGain();
      master.gain.value = 0.5;
      master.connect(actx.destination);
    }
    if (actx.state === 'suspended') actx.resume();
    return true;
  } catch (e) {
    return false;
  }
}
function tone(freq, t0, dur, type, vol, freqEnd) {
  const o = actx.createOscillator();
  const g = actx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t0);
  if (freqEnd) o.frequency.exponentialRampToValueAtTime(freqEnd, t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol, t0 + 0.004);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g);
  g.connect(master);
  o.start(t0);
  o.stop(t0 + dur + 0.05);
}
const PENTA = [392, 440, 523.25, 587.33, 659.25, 784];
function sfx(kind) {
  if (!ensureAudio()) return;
  try {
    const t = actx.currentTime;
    if (kind === 'tap') {
      const f = PENTA[Math.floor(Math.random() * PENTA.length)];
      tone(f, t, 0.28, 'triangle', 0.16);
      tone(f * 2.01, t, 0.07, 'sine', 0.05);
    } else if (kind === 'ok') {
      tone(880, t, 0.7, 'sine', 0.13);
      tone(1318.5, t + 0.09, 0.9, 'sine', 0.09);
      tone(1760, t + 0.18, 0.9, 'sine', 0.04);
    } else if (kind === 'ng') {
      tone(120, t, 0.22, 'sine', 0.32, 55);
      tone(90, t, 0.12, 'triangle', 0.12, 50);
    } else if (kind === 'fin') {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, t + i * 0.12, 0.8, 'sine', 0.1));
    }
  } catch (e) {}
}
function setMuteLabel() {
  $('bMute').classList.toggle('off', !sound);
  $('bMute').setAttribute('aria-label', sound ? '音のオン・オフ。いまは入' : '音のオン・オフ。いまは切');
}
function toggleMute() {
  sound = !sound;
  lsSet(SLUG + ':sound', sound ? '1' : '0');
  setMuteLabel();
  if (sound) sfx('tap');
}

// ---------- records ----------
// 2026-12-24 に「めくる字が少ないほど高い点」（20点満点）に替えた。前の点（5000点満点）とはくらべられないので、別の名前で残す
let best = parseInt(lsGet(SLUG + ':best20') || '0', 10) || 0;
let bestStreak = parseInt(lsGet(SLUG + ':streak') || '0', 10) || 0;
// 遊びに来られるよう、コピーする文の最後にゲームのページの URL を付ける（サイトの「いまの結果をコピー」と同じ形）
function pageUrl() {
  try {
    return new URL('../../games/' + SLUG + '/', location.href).href;
  } catch (e) {
    return '';
  }
}
async function postResult(text, d) {
  let image;
  try {
    await Promise.race([document.fonts.load('80px Mon', '0点'), new Promise((r) => setTimeout(r, 800))]);
    image = window.mannakaPhoto(d);
  } catch (e) {} // 絵がなくても文は送れる
  try {
    const day = { date: d.date, value: d.score, unit: '点' };
    parent.postMessage(image ? { type: 'arcade:result', slug: SLUG, text, image, day } : { type: 'arcade:result', slug: SLUG, text, day }, location.origin);
  } catch (e) {}
}
function publishRecord() {
  if (best <= 0) return;
  try {
    localStorage.setItem(
      'arcade:record:' + SLUG,
      JSON.stringify({ label: '今日の5問 さいこう ' + best + '/20点' + (currentStreak() >= 2 ? '・' + currentStreak() + '日続けています' : ''), updatedAt: Date.now() }),
    );
  } catch (e) {}
}
function loadDaily(ymd) {
  try {
    const o = JSON.parse(lsGet(SLUG + ':daily20') || 'null');
    if (o && o.date === ymd && typeof o.score === 'number' && Array.isArray(o.rows)) return o;
  } catch (e) {}
  return null;
}

// ---------- cross builder ----------
const PARTS = ['top', 'left', 'c', 'right', 'bottom'];
function buildCross(root) {
  root.innerHTML = '<svg class="arrows" viewBox="0 0 100 100" aria-hidden="true">' +
    [['top', 50, 33.6, 90], ['left', 33.6, 50, 0], ['right', 66.4, 50, 0], ['bottom', 50, 66.4, 90]].map(([k, x, y, t]) => '<path class="arrow" data-k="' + k + '" transform="translate(' + x + ' ' + y + ') rotate(' + t + ')" d="M-1.500 -2.400L2 0-1.500 2.400z"/>').join('') + '</svg>';
  const cells = {};
  PARTS.forEach((k) => {
    const d = document.createElement('div');
    d.className = k === 'c' ? 'hole' : 'cell ' + k;
    d.appendChild(document.createElement('span'));
    root.insertBefore(d, root.firstChild);
    cells[k] = d;
  });
  return cells;
}
/** 十字の、あいている角に出す言葉と読み（ヒントと、正解のあと） */
function corner(k, word, yomi) {
  let w = $('cross').querySelector('.word[data-k="' + k + '"]');
  if (!w) {
    w = document.createElement('p');
    w.className = 'word ' + k;
    w.dataset.k = k;
    $('cross').appendChild(w);
  }
  w.innerHTML = '<b>' + word + '</b><span>' + yomi + '</span>';
}
/** 切りぬいた紙が、置いてあった所から穴まで飛ぶ */
function flyIn(tile, back) {
  const span = crossCells.c.firstChild;
  if (!span.animate || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const a = tile.getBoundingClientRect();
  const b = crossCells.c.getBoundingClientRect();
  const from = 'translate(' + (a.left + a.width / 2 - b.left - b.width / 2) + 'px,' + (a.top + a.height / 2 - b.top - b.height / 2) + 'px) scale(' + a.width / b.width + ')';
  if (back) span.animate([{ transform: from }, { transform: 'rotate(9deg) scale(1.02)', offset: 0.35 }, { transform: 'rotate(5deg) translateX(-5%)', offset: 0.5 }, { transform: 'rotate(9deg) translateX(5%)', offset: 0.65 }, { transform: from, opacity: 1 }], { duration: 620, easing: 'ease-in-out' });
  else span.animate([{ transform: from }, { transform: 'scale(1.12)', offset: 0.75 }, { transform: 'none' }], { duration: 330, easing: 'cubic-bezier(.4,.1,.6,1)' });
}
const SLOTS = ['top', 'left', 'right', 'bottom'];
const SLOT_JA = { top: '上', left: '左', right: '右', bottom: '下' };
function compound(p, k) {
  return k === 'top' || k === 'left' ? p[k][0] + p.c : p.c + p[k][0];
}

// ---------- state ----------
let state = 'title'; // title | play | result
let mode = 'daily';
let cur = null; // current puzzle state
let session = null; // daily session
let practice = null; // practice session
let lesson = null; // はじめの1問（数えない）: { p, go, name }
let kb = false; // keyboard focus visible
// Phones and tablets: no keyboard hints on screen.
const TOUCH = (() => {
  try {
    return matchMedia('(hover: none) and (pointer: coarse)').matches;
  } catch (e) {
    return false;
  }
})();
if (TOUCH) $('app').classList.add('touch');
let focusIdx = 0;
let titleSel = 0;
const LV_KEY = SLUG + ':practicelv';
const LVS = ['mix', '1', '2', '3'];
let practiceLv = LVS.includes(lsGet(LV_KEY)) ? lsGet(LV_KEY) : 'mix';
function lvText(lv) {
  return lv === 'mix' ? '' : 'むずかしさ' + lv;
}
function setPracticeLv(lv) {
  if (!LVS.includes(lv)) return;
  practiceLv = lv;
  lsSet(LV_KEY, lv);
  toTitle();
}
let canNext = false;
let crossCells = null;
let ctimer = null;
let copyText = '';

function show(name) {
  if (name !== 'play') stopGuide();
  state = name;
  fit();
  $('app').dataset.screen = name;
  ['title', 'play', 'result'].forEach((n) => ($(n).hidden = n !== name));
}

// ---------- title ----------
function toTitle(focus) {
  show('title');
  const td = jstToday();
  const d = loadDaily(td.ymd);
  const st = currentStreak();
  $('bDaily').innerHTML = '<b>今日の5問</b><span>' + (d ? '今日は済み・' + d.score + '/20点' : td.m + '月' + td.day + '日の問題') + '</span>';
  $('bPractice').innerHTML = '<b>れんしゅう</b><span>' + (practiceLv === 'mix' ? '何問でも' : lvText(practiceLv)) + '</span>';
  document.querySelectorAll('#title [data-lv]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.lv === practiceLv)));
  $('tFoot').textContent = st >= 2 ? st + '日続けています' : best > 0 ? 'さいこう ' + best + '/20点' : bestStreak > 0 ? '最長 ' + bestStreak + '問連続' : '';
  $('bDaily').classList.toggle('sel', kb && titleSel === 0);
  $('bPractice').classList.toggle('sel', kb && titleSel === 1);
  if (focus === true) focusEl($('bDaily'));
}

// ---------- daily ----------
function dailyList(ymd) {
  const rnd = mulberry32(hash(ymd));
  const pool = (lv) => shuffle(P.filter((p) => p.lv === lv), rnd);
  return [...pool(1).slice(0, 1), ...pool(2).slice(0, 2), ...pool(3).slice(0, 2)];
}
function startDaily(first) {
  const td = jstToday();
  const d = loadDaily(td.ymd);
  mode = 'daily';
  if (d) {
    showResult(d, true);
    return;
  }
  session = { ymd: td.ymd, m: td.m, day: td.day, list: dailyList(td.ymd), idx: 0, rows: [], first: first === true };
  beginPuzzle();
}

// ---------- practice ----------
function startPractice() {
  mode = 'practice';
  practice = { lv: practiceLv, count: 0, bag: [], last: -1, streak: 0, solved: 0, rnd: mulberry32((Math.random() * 4294967296) >>> 0) };
  beginPuzzle();
}
function nextPracticePuzzle() {
  if (!practice.bag.length) {
    practice.bag = shuffle(P.map((_, i) => i).filter((i) => practice.lv === 'mix' || String(P[i].lv) === practice.lv), practice.rnd);
    if (practice.bag[practice.bag.length - 1] === practice.last && practice.bag.length > 1) practice.bag.reverse();
  }
  const i = practice.bag.pop();
  practice.count++;
  practice.last = i;
  return P[i];
}

// ---------- puzzle ----------
// Keys held from the previous screen (the 1 that started the daily, a repeat) must not answer.
let armAt = 0;
function beginPuzzle() {
  armAt = performance.now() + 400;
  show('play');
  const p = mode === 'lesson' ? lesson.p : mode === 'daily' ? session.list[session.idx] : nextPracticePuzzle();
  const rnd = mulberry32(hash((mode === 'daily' ? session.ymd : (Math.random() * 1e9) | 0) * 31 + (mode === 'daily' ? session.idx : 0) + p.c.charCodeAt(0)));
  const order = shuffle([p.c, ...p.decoys], rnd);
  cur = { p, order, crossed: new Set(), miss: 0, solved: false, open: mode === 'lesson' ? SLOTS.slice() : [] };
  canNext = false;
  focusIdx = 0;
  clearTimeout(ctimer);
  crossCells = buildCross($('cross'));
  document.documentElement.style.setProperty('--ji', ji(p));
  if (mode === 'daily' && session.list[session.idx + 1]) ji(session.list[session.idx + 1]);
  SLOTS.forEach((k) => {
    if (mode !== 'lesson') return crossCells[k].classList.add('shut');
    crossCells[k].firstChild.textContent = p[k][0];
    crossCells[k].classList.add('pop');
    crossCells[k].style.animationDelay = SLOTS.indexOf(k) * 50 + 'ms';
  });
  if (mode !== 'lesson') turn(1);
  $('reveal').hidden = true;
  const tiles = $('tiles');
  tiles.innerHTML = '';
  order.forEach((ch, i) => {
    const b = document.createElement('button');
    b.className = 'tile';
    b.type = 'button';
    b.setAttribute('aria-label', i + 1 + '番、' + ch);
    b.style.animationDelay = 120 + i * 40 + 'ms';
    b.innerHTML = '<span class="k">' + (i + 1) + '</span><span class="z">' + ch + '</span>';
    b.addEventListener('click', () => pickTile(i));
    tiles.appendChild(b);
  });
  tiles.hidden = false;
  const named = mode === 'lesson' ? 'はじめの1問' : '';
  $('lbl').textContent = named || (mode === 'daily' ? '第' + (session.idx + 1) + '問' : 'れんしゅう' + (practice.lv === 'mix' ? '' : '・' + lvText(practice.lv)) + ' ' + practice.count + '問目');
  $('step').innerHTML = mode === 'daily' ? [0, 1, 2, 3, 4].map((i) => '<i class="' + (i < session.idx ? (session.rows[i].miss ? 'slip' : 'full') : i === session.idx ? 'now' : '') + '"></i>').join('') : '';
  renderInfo();
  renderFocus();
  const open = (k) => (k === 'top' || k === 'left' ? p[k][0] + '□' : '□' + p[k][0]);
  const clue = (named ? named + '。' : mode === 'daily' ? '第' + (session.idx + 1) + '問。' : 'れんしゅう' + (practice.lv === 'mix' ? '' : '、' + lvText(practice.lv)) + '、' + practice.count + '問目。') + 'まんなかの□に同じ字を入れて、' + cur.open.map((k) => SLOT_JA[k] + '、' + open(k)).join('。') + '。' + (cur.open.length < 4 ? 'ほかはまだ見えません。' : '') + '四つとも熟語になる字を選びます。選べる字は、' + order.map((c, i) => i + 1 + '番、' + c).join('。') + '。';
  $('srClue').textContent = clue;
  focusEl($('srClue'));
  if (mode === 'lesson') startGuide();
}

// ---------- 字をめくる: 見えている字が少ないうちに当てるほど、高い点 ----------
const WORTH = [0, 4, 3, 2, 1]; // 1字だけ見えていれば4点
const FULL = { t: 'top', l: 'left', r: 'right', b: 'bottom' };
const fitsAt = (ch, k) => (cur.p.fits[ch] || '').includes(k[0]);
const pair = (ch, k) => (k === 'top' || k === 'left' ? cur.p[k][0] + ch : ch + cur.p[k][0]);
/** つぎの n 字をめくる。めくった所を返す。 */
function turn(n) {
  const next = [...cur.p.order].map((x) => FULL[x]).slice(cur.open.length, cur.open.length + n);
  next.forEach((k, i) => {
    const cell = crossCells[k];
    cell.firstChild.textContent = cur.p[k][0];
    cell.classList.remove('shut');
    cell.classList.add('turned');
    cell.style.animationDelay = i * 140 + 'ms';
    cur.open.push(k);
  });
  return next;
}
/** 自分から1字めくる。 */
function openOne() {
  if (state !== 'play' || mode === 'lesson' || cur.solved || cur.open.length >= 4) return;
  sfx('tap');
  const [k] = turn(1);
  cur.why = '';
  renderInfo();
  renderFocus();
  say(SLOT_JA[k] + '、' + pair('□', k) + '。いま当てると' + WORTH[cur.open.length] + '点');
  focusEl($('info').querySelector('button'));
}
/** その字ではだめなわけ: 見えている字と熟語にならない所。なければ、これからめくる所。 */
function whyNot(ch) {
  const seen = cur.open.find((k) => !fitsAt(ch, k));
  return seen ? '「' + pair(ch, seen) + '」は辞書にない' : '「' + ch + '」は、ほかの字と合わない';
}

// ---------- はじめの1問: 矢印の向きに2字ずつ読むことを、手で見せる ----------
const READS = ['top', 'bottom', 'left', 'right']; // 上 → 下、左 → 右 と続けて読む順
let guideTimer = null;
let guideAt = 0;
function readCells(k) {
  $('cross').classList.toggle('reading', !!k);
  for (const n in crossCells) crossCells[n].classList.toggle('read', !!k && (n === k || n === 'c'));
  $('cross').querySelectorAll('.arrow').forEach((a) => a.classList.toggle('now', a.dataset.k === k));
}
function mid(el) {
  const r = el.getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
}
function startGuide() {
  clearTimeout(guideTimer);
  guideAt = 0;
  guideTimer = setTimeout(guideStep, 500);
}
function guideStep() {
  if (state !== 'play' || mode !== 'lesson' || cur.solved) return stopGuide();
  const k = READS[guideAt % 5];
  guideAt++;
  readCells(k);
  if (k) {
    if (guideAt % 5 === 1) renderInfo();
    const first = k === 'top' || k === 'left';
    const from = crossCells[first ? k : 'c'];
    const to = crossCells[first ? 'c' : k];
    FirstHand.show({
      key: 'g' + guideAt,
      text: first ? cur.p[k][0] + '？' : '？' + cur.p[k][0],
      size: 26,
      label: () => {
        // 十字の、あいている角へ
        const c = mid(crossCells.c);
        const s = crossSize * 0.33;
        return k === 'top' ? { x: c.x + s, y: c.y - s } : k === 'bottom' ? { x: c.x + s, y: c.y + s } : k === 'left' ? { x: c.x - s, y: c.y - s } : { x: c.x + s, y: c.y - s };
      },
      at: () => {
        // 線は、字にかからない所から
        const a = mid(from);
        const b = mid(to);
        const cut = (p, q) => ({ x: p.x + (q.x - p.x) * 0.36, y: p.y + (q.y - p.y) * 0.36 });
        return first ? [cut(a, b), b] : [a, cut(b, a)];
      },
    });
    guideTimer = setTimeout(guideStep, 1500);
  } else {
    FirstHand.hide();
    renderInfo();
    [...$('tiles').children].forEach((t, i) => t.animate([{ transform: 'none' }, { transform: 'translateY(-9px)' }, { transform: 'none' }], { duration: 420, delay: 250 + i * 110, easing: 'ease-in-out' }));
    guideTimer = setTimeout(guideStep, 3200);
  }
}
function stopGuide() {
  clearTimeout(guideTimer);
  FirstHand.hide();
  if (crossCells) readCells(null);
}
/** 正解のあと: 四つの熟語を、読む順に1つずつ光らせる。 */
function readBack(i) {
  clearTimeout(guideTimer);
  if (state !== 'play' || mode !== 'lesson' || !cur.solved) return;
  const k = READS[i];
  readCells(k);
  document.querySelectorAll('#cross .word').forEach((r) => r.classList.toggle('now', r.dataset.k === k));
  if (k) guideTimer = setTimeout(() => readBack(i + 1), 700);
}
function startLesson(go, name) {
  mode = 'lesson';
  const today = dailyList(jstToday().ymd).map((p) => p.c);
  const easy = ['水', '人', '火', '山', '学', '電'].find((c) => !today.includes(c));
  lesson = { p: P.find((p) => p.c === easy), go, name };
  beginPuzzle();
}
function endLesson() {
  if (mode !== 'lesson') return;
  stopGuide();
  lsSet(SLUG + ':rules', '1');
  lesson.go(true);
}
/** 決める前に見せる、はずしたときのこと（pickTile のとおり: 2字めくれる。四つ見えていたら0点）。 */
function missNote(open) {
  if (open >= 4) return 'はずすと、この問題は0点';
  const more = Math.min(2, 4 - open);
  return 'はずすと' + more + '字めくれて、' + WORTH[open + more] + '点';
}
function renderInfo() {
  const el = $('info');
  el.innerHTML = '';
  const txt = document.createElement('div');
  txt.className = 'txt';
  if (mode === 'lesson') {
    const b = document.createElement('button');
    b.className = 'chip';
    b.textContent = 'とばす';
    b.type = 'button';
    b.style.order = 1;
    b.addEventListener('click', endLesson);
    el.appendChild(b);
    txt.innerHTML = '<b class="big">' + (guideAt > 0 && guideAt % 5 === 0 ? '四つとも熟語になる字は？' : '矢印の向きに2字ずつ読む') + '</b>';
  } else {
    const now = WORTH[cur.open.length];
    if (cur.open.length < 4) {
      const b = document.createElement('button');
      b.className = 'chip more';
      b.type = 'button';
      b.innerHTML = 'もう1字めくる<small>' + WORTH[cur.open.length + 1] + '点になる</small>';
      b.setAttribute('aria-label', 'もう1字めくる。当てたときの点は' + WORTH[cur.open.length + 1] + '点になる');
      b.addEventListener('click', openOne);
      el.appendChild(b);
    }
    txt.innerHTML = '<b class="big">いま当てると<i>' + now + '</i>点</b><span class="miss">' + missNote(cur.open.length) + '</span>';
  }
  el.appendChild(txt);
  // はずしたわけは、上に1行で
  if (mode !== 'lesson' && cur.why) el.insertAdjacentHTML('afterbegin', '<span class="why">' + cur.why + '</span>');
  $('tm').textContent = mode === 'daily' ? session.rows.reduce((a, r) => a + r.pts, 0) + '点' : mode === 'practice' && practice.streak > 1 ? practice.streak + '問つづき' : '';
}
function renderFocus() {
  const tiles = $('tiles').children;
  for (let i = 0; i < tiles.length; i++) {
    tiles[i].classList.toggle('focus', kb && i === focusIdx && !cur.solved && !cur.crossed.has(i));
    tiles[i].classList.toggle('x', cur.crossed.has(i));
  }
}
function pickTile(i) {
  if (state !== 'play' || cur.solved || cur.crossed.has(i)) return;
  if (mode === 'lesson') stopGuide();
  const ch = cur.order[i];
  const tile = $('tiles').children[i];
  if (ch === cur.p.c) {
    cur.solved = true;
    cur.won = cur.open.length;
    sfx('ok');
    say('正解。「' + ch + '」です。');
    crossCells.c.classList.remove('try');
    crossCells.c.firstChild.textContent = ch;
    crossCells.c.classList.add('ink');
    flyIn(tile);
    if (mode === 'daily') {
      const pts = WORTH[cur.open.length];
      session.rows.push({ c: cur.p.c, miss: cur.miss, open: cur.open.length, pts });
    } else if (mode === 'practice') {
      if (cur.miss === 0) practice.streak++;
      else practice.streak = 0;
      practice.solved++;
      if (practice.streak > bestStreak) {
        bestStreak = practice.streak;
        lsSet(SLUG + ':streak', String(bestStreak));
      }
    }
    tile.classList.add('gone');
    ctimer = setTimeout(showReveal, 380);
  } else {
    sfx('ng');
    cur.miss++;
    cur.crossed.add(i);
    tile.setAttribute('aria-disabled', 'true');
    tile.setAttribute('aria-label', i + 1 + '番、' + ch + '、ちがう');
    say('「' + ch + '」はちがいます。まちがい ' + cur.miss + ' 回。');
    const c = crossCells.c;
    c.firstChild.textContent = ch;
    c.classList.add('try');
    flyIn(tile, true);
    clearTimeout(ctimer);
    ctimer = setTimeout(() => {
      if (!cur.solved) {
        c.classList.remove('try');
        c.firstChild.textContent = '';
      }
    }, 600);
    if (mode === 'lesson') {
      guideAt = 5; // 「四つとも熟語になる字は？」を出して、もう一度、上から
      guideTimer = setTimeout(guideStep, 1600);
    }
    if (mode === 'practice') practice.streak = 0;
    if (mode !== 'lesson') {
      if (cur.open.length >= 4) return giveUp(ch);
      cur.why = whyNot(ch);
      const more = turn(2); // はずすと2字めくれる（自分でめくるより、1点高くつく）
      say(cur.why + '。' + more.map((k) => SLOT_JA[k] + '、' + pair('□', k)).join('。') + '。いま当てると' + WORTH[cur.open.length] + '点');
    }
    renderInfo();
    // move keyboard focus to the next open tile
    for (let n = 1; n <= 6; n++) {
      const j = (i + n) % 6;
      if (!cur.crossed.has(j)) {
        focusIdx = j;
        break;
      }
    }
  }
  renderFocus();
}
/** 四つとも見えていて、まちがえた: この問題は0点。正しい字が入る。 */
function giveUp(ch) {
  const bad = SLOTS.find((k) => !fitsAt(ch, k));
  cur.solved = true;
  cur.lost = '「' + pair(ch, bad) + '」は辞書にない';
  if (mode === 'daily') session.rows.push({ c: cur.p.c, miss: cur.miss, open: 4, pts: 0 });
  else practice.solved++;
  clearTimeout(ctimer);
  ctimer = setTimeout(() => {
    crossCells.c.classList.remove('try');
    crossCells.c.firstChild.textContent = cur.p.c;
    crossCells.c.classList.add('ink');
    ctimer = setTimeout(showReveal, 500);
  }, 700);
  renderFocus();
}
function showReveal() {
  if (state !== 'play') return;
  $('tiles').hidden = true;
  $('info').innerHTML = '';
  const r = $('reveal');
  r.hidden = false;
  r.innerHTML = '';
  // まだめくっていなかった字も、ここで見える
  turn(4);
  // 四つの熟語は、十字のあいている角へ
  SLOTS.forEach((k) => corner(k, compound(cur.p, k), cur.p[k][1]));
  $('cross').classList.add('solved');
  const last = mode === 'daily' && session.idx === 4;
  const b = document.createElement('button');
  b.className = 'btn main';
  b.textContent = mode === 'lesson' ? lesson.name + 'へ' : last ? '結果を見る' : 'つぎの問題';
  b.type = 'button';
  b.addEventListener('click', nextPuzzle);
  r.appendChild(b);
  if (mode === 'lesson') readBack(0);
  if (mode !== 'lesson') {
    const got = document.createElement('div');
    got.className = 'txt';
    const n = cur.lost ? 0 : WORTH[cur.won];
    got.innerHTML = (cur.lost ? '<span class="why">' + cur.lost + '</span>' : '') + '<b class="big">' + (cur.lost ? '0点' : cur.won + '字見ただけで、' + n + '点').replace('4字見ただけで', '4字見て') + '</b>';
    $('info').appendChild(got);
    if (mode === 'daily') $('tm').textContent = session.rows.reduce((a, x) => a + x.pts, 0) + '点';
  }
  canNext = true;
  say(SLOTS.map((k) => compound(cur.p, k) + '、' + cur.p[k][1]).join('。') + '。');
  focusEl(b);
}
function nextPuzzle() {
  if (!canNext) return;
  canNext = false;
  sfx('tap');
  if (mode === 'lesson') return endLesson();
  if (mode === 'daily') {
    session.idx++;
    if (session.idx >= 5) {
      finishDaily();
      return;
    }
  }
  beginPuzzle();
}
function finishDaily() {
  const score = session.rows.reduce((a, r) => a + r.pts, 0);
  const marks = session.rows.map((r) => r.pts).join('・');
  const rec = {
    date: session.ymd,
    m: session.m,
    day: session.day,
    score,
    marks,
    rows: session.rows.map((r) => ({ c: r.c, miss: r.miss, open: r.open, pts: r.pts })),
  };
  lsSet(SLUG + ':daily20', JSON.stringify(rec));
  markDailyDone(session.ymd);
  if (score > best) {
    best = score;
    lsSet(SLUG + ':best20', String(best));
  }
  publishRecord();
  sfx('fin');
  showResult(rec, false);
}

// ---------- result ----------
/** 今日の結果: 5問の答えを、問題と同じ十字にならべる。まちがえずに入った字は、穴にぴったり */
function showResult(d, again) {
  show('result');
  $('rLead').textContent = d.m + '月' + d.day + '日の5問' + (again ? '（今日は済み）' : '');
  if (again) markDailyDone(d.date);
  const streak = currentStreak();
  $('rScore').innerHTML = d.score + '<small>/20点</small>';
  const at = ['top', 'left', 'c', 'right', 'bottom'];
  $('rList').innerHTML = d.rows
    .map((r, i) => {
      const p = P.find((q) => q.c === r.c);
      return '<div class="slot ' + at[i] + (r.miss ? ' slip' : '') + '"><div class="piece"><b' + (p ? ' style="font-family:' + ji(p) + ',var(--min)"' : '') + '>' + r.c + '</b><span>' + r.pts + '点</span></div></div>';
    })
    .join('');
  const few = d.rows.filter((x) => x.pts >= 3).length;
  $('rNote').innerHTML = (few ? few + '問は、2字見るまでに当てました。' : '2字見るまでに当てると、3点からです。') + '<br>' + (streak >= 2 ? streak + '日続けています。' : '今日が1日目。あしたも来ると2日続きます。');
  say(d.m + '月' + d.day + '日の五問、結果。' + d.score + '点。' + d.rows.map((r, i) => i + 1 + '問目、' + r.c + '、' + r.pts + '点' + (r.miss ? '、まちがい' + r.miss + '回' : '')).join('。') + '。');
  focusEl($('rLead'));
  const body = 'まんなかの字 ' + d.m + '/' + d.day + ' ' + d.score + '/20点（' + d.marks + '）' + (streak >= 2 ? '\n' + streakNote(streak) : '');
  delete window.frameElement?.dataset.letter; // the last round's dare
  postResult(body, d);
  copyText = body + (pageUrl() ? '\n' + pageUrl() : '');
  $('copyMsg').textContent = '';
}
function copyResult() {
  sfx('tap');
  const msg = $('copyMsg');
  // On the game's page, the text with the dare for a friend (src/lib/chousen.ts); opened alone, the plain one.
  const text = window.frameElement?.dataset.letter || copyText;
  const fallback = () => {
    msg.textContent = text;
    try {
      const r = document.createRange();
      r.selectNodeContents(msg);
      const s = window.getSelection();
      s.removeAllRanges();
      s.addRange(r);
    } catch (e) {}
  };
  try {
    navigator.clipboard.writeText(text).then(
      () => (msg.textContent = 'コピーしました'),
      fallback,
    );
  } catch (e) {
    fallback();
  }
}

// ---------- wiring ----------
// ---- 遊び方の紙 ----
const howBox = document.getElementById('how');
const howGo = document.getElementById('howGo');
function openHow() {
  howBox.hidden = false;
  ji(P[0]);
  howGo.focus({ preventScroll: true });
}
function closeHow() {
  howBox.hidden = true;
  if (document.activeElement) document.activeElement.blur();
}
howGo.addEventListener('click', closeHow);
howBox.addEventListener('click', (e) => {
  if (e.target === howBox) closeHow();
});
howBox.addEventListener('keydown', (e) => {
  e.stopPropagation();
  if (e.key === 'Escape') closeHow();
});
// はじめての人には、紙を読ませずに、数えない1問から。終わったら、選んだほうへ進む
function begin(go, name) {
  const seen = best > 0 || bestStreak > 0 || loadDays().length > 0 || lsGet(SLUG + ':daily') !== null || lsGet(SLUG + ':daily20') !== null || lsGet(SLUG + ':rules') === '1';
  if (seen) return go();
  startLesson(go, name);
}
const playDaily = () => begin(startDaily, '今日の5問');
const playPractice = () => begin(startPractice, 'れんしゅう');
$('bDaily').addEventListener('click', () => {
  sfx('tap');
  playDaily();
});
$('bPractice').addEventListener('click', () => {
  sfx('tap');
  playPractice();
});
$('bHow').addEventListener('click', () => {
  sfx('tap');
  openHow();
});
document.querySelectorAll('#title [data-lv]').forEach((b) =>
  b.addEventListener('click', () => {
    sfx('tap');
    setPracticeLv(b.dataset.lv);
  }),
);
$('bQuit').addEventListener('click', () => {
  sfx('tap');
  clearTimeout(ctimer);
  toTitle(true);
});
$('bMute').addEventListener('click', toggleMute);
$('bCopy').addEventListener('click', copyResult);
$('bR').addEventListener('click', () => {
  sfx('tap');
  startPractice();
});
$('bT').addEventListener('click', () => {
  sfx('tap');
  toTitle(true);
});
document.addEventListener('mousedown', (e) => {
  if (e.target.closest && e.target.closest('button')) e.preventDefault();
});
window.addEventListener('pointerdown', ensureAudio, { passive: true });

window.addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (!howBox.hidden) return;
  const k = e.key;
  // A focused button handles Enter/Space itself.
  if ((k === 'Enter' || k === ' ') && e.target instanceof HTMLButtonElement) return;
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' ', 'Enter'].includes(k)) e.preventDefault();
  ensureAudio();
  if (k === 'm' || k === 'M') {
    toggleMute();
    return;
  }
  if (state === 'title') {
    if (k === 'l' || k === 'L') {
      sfx('tap');
      return setPracticeLv(LVS[(LVS.indexOf(practiceLv) + 1) % 4]);
    }
    if (k === '1' || k === 'd' || k === 'D') return playDaily();
    if (k === '2' || k === 'p' || k === 'P') return playPractice();
    if (k === 'ArrowUp' || k === 'ArrowDown') {
      kb = true;
      titleSel = 1 - titleSel;
      sfx('tap');
      toTitle();
    } else if (k === 'Enter' || k === ' ') {
      sfx('tap');
      titleSel === 0 ? playDaily() : playPractice();
    }
  } else if (state === 'play') {
    if (k === 'Escape') {
      clearTimeout(ctimer);
      toTitle(true);
      return;
    }
    if (canNext) {
      if (k === 'Enter' || k === ' ' || k === 'ArrowRight') nextPuzzle();
      return;
    }
    if (cur.solved) {
      // 正解の印を押している間も、Enter ですぐ答え合わせへ進める
      if (!e.repeat && (k === 'Enter' || k === ' ' || k === 'ArrowRight')) {
        clearTimeout(ctimer);
        showReveal();
      }
      return;
    }
    if (e.repeat || performance.now() < armAt) {
      if (!k.startsWith('Arrow')) return;
    }
    if (k >= '1' && k <= '6') {
      kb = true;
      focusIdx = +k - 1;
      pickTile(focusIdx);
    } else if (k === 'h' || k === 'H') {
      openOne();
    } else if (k === 'Enter' || k === ' ') {
      kb = true;
      pickTile(focusIdx);
    } else if (k.startsWith('Arrow')) {
      kb = true;
      const d = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -3, ArrowDown: 3 }[k];
      let j = focusIdx;
      for (let n = 0; n < 6; n++) {
        const nj = j + d;
        if (nj < 0 || nj > 5) break;
        j = nj;
        if (!cur.crossed.has(j)) {
          focusIdx = j;
          break;
        }
      }
      sfx('tap');
      renderFocus();
    }
  } else if (state === 'result') {
    if (k === 'r' || k === 'R') startPractice();
    else if (k === 'Escape') toTitle(true);
    else if (k === 'c' || k === 'C') copyResult();
  }
});

setMuteLabel();
paper();
toTitle();
