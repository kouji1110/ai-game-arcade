'use strict';
const G = window.OshiireGen;
const SLUG = 'oshiire';

const W = 600;
// 横は600で決まり。縦長の画面（スマホの縦持ち）では、下を伸ばして荷物置き場を広くする。
let H = 800;
let EX = 0; // 800 より伸ばした分
const canvas = document.getElementById('game');
let ctx = canvas.getContext('2d'); // 画像を作るときだけ、一時的に別の canvas に切りかえる
let scale = 1;
let offsetX = 0;
let offsetY = 0;
let cs = 1; // 論理の1が画面の何CSSピクセルか
let TALL = false; // スマホの縦持ち: 画面いっぱいを使う別の並べ方
function resize() {
  const dpr = window.devicePixelRatio || 1;
  canvas.width = window.innerWidth * dpr;
  canvas.height = window.innerHeight * dpr;
  const ratio = window.innerHeight / Math.max(1, window.innerWidth);
  TALL = ratio > 1.45;
  H = Math.round(Math.max(800, Math.min(TALL ? 1500 : 1300, W * ratio)));
  EX = H - 800;
  scale = Math.min(canvas.width / W, canvas.height / H);
  offsetX = (canvas.width - W * scale) / 2;
  offsetY = (canvas.height - H * scale) / 2;
  cs = scale / dpr;
}
// 画面で44px以上になる、ボタンの高さ
function tapH() {
  return Math.ceil(45 / cs);
}
window.addEventListener('resize', () => {
  resize();
  if (P) layout();
});
resize();

const SANS = '-apple-system, BlinkMacSystemFont, "Hiragino Sans", "Hiragino Kaku Gothic ProN", "Noto Sans JP", "Yu Gothic UI", Meiryo, sans-serif';
// 紺の押し入れ・クリームの紙・朱鷺色（ポスターの色）。ふとんとふすまの絵は futon.js
const C = {
  bg: '#111a45', card: '#1b2762', ink: '#fdf1dc', sub: '#c3cff5', onInk: '#0b1132',
  soft: '#22357f', soft2: '#30479b', hi: '#ff6c54', hiSoft: '#33499a', onHi: '#0b1132',
  frame: '#22357f', inside: '#0b1132', insideLine: '#25336f',
};
const PALETTE = COVERS;

// ---- 保存（この端末だけ） ----
function load(key, fallback) {
  try {
    const v = localStorage.getItem(SLUG + ':' + key);
    return v === null ? fallback : JSON.parse(v);
  } catch (e) {
    return fallback;
  }
}
function save(key, value) {
  try {
    localStorage.setItem(SLUG + ':' + key, JSON.stringify(value));
  } catch (e) {}
}
let endlessLevel = load('level', 1);
let bestLevel = load('best', 0);
let daily = load('daily', {}); // { 'YYYY-MM-DD': { ms, hints } }
let soundOn = load('sound', true);
// 'up' = しまうたびにレベルが上がる / 'keep' = 選んだレベルのまま次々に出る
let pace = load('pace', 'up') === 'keep' ? 'keep' : 'up';
let keepLevel = Math.max(1, Math.floor(Number(load('keeplv', 1))) || 1);
let keepN = 0; // このまま遊んでいて、何問しまえたか
hiLevel = Math.max(1, Math.floor(Number(load('hilevel', 1))) || 1);
hiBest = load('hibest', 0);

function todayJST(offsetDays) {
  return new Date(Date.now() + 9 * 3600e3 + (offsetDays || 0) * 86400e3).toISOString().slice(0, 10);
}
function fmtTime(ms) {
  const s = Math.floor(ms / 1000);
  const m = Math.floor(s / 60);
  return m > 0 ? m + '分' + String(s % 60).padStart(2, '0') + '秒' : (s % 60) + '秒';
}
function fmtClock(ms) {
  const s = Math.floor(ms / 1000);
  return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
}
// 今日の5問を終えた日（日本時間）。サイトのトップも読む（src/lib/daily.ts と同じ形）
const DAYS_KEY = 'arcade:daily:' + SLUG;
function loadDays() {
  try {
    const v = JSON.parse(localStorage.getItem(DAYS_KEY) || '[]');
    return Array.isArray(v) ? v.filter((d) => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d)) : [];
  } catch (e) {
    return [];
  }
}
function markToday() {
  const days = [...new Set([...loadDays(), todayJST()])].sort().slice(-400);
  try {
    localStorage.setItem(DAYS_KEY, JSON.stringify(days));
  } catch (e) {}
}
function shiftYmd(ymd, n) {
  return new Date(Date.parse(ymd + 'T00:00:00Z') + n * 86400e3).toISOString().slice(0, 10);
}
// 続けた日数（今日まだでも数える。1日休んでもつながる）
function streak() {
  const set = new Set(loadDays());
  const today = todayJST();
  // 1日休んでもつながる（休んだ日は数えない）。2日続けて休むと終わり。src/lib/daily.ts と同じ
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
function publishRecord() {
  const parts = [];
  if (bestLevel > 0) parts.push('Lv.' + bestLevel + 'までしまえた');
  const t = daily[todayJST()];
  if (t) parts.push('今日の5問 ' + fmtTime(t.ms));
  const st = streak();
  if (st >= 2) parts.push(st + '日続けています');
  if (hiBest > 0) parts.push('つかう日の順 Lv.' + hiBest);
  if (!parts.length) return;
  try {
    localStorage.setItem('arcade:record:' + SLUG, JSON.stringify({ label: parts.join('・').slice(0, 40), updatedAt: Date.now() }));
  } catch (e) {}
}
function postResult(text, day) {
  let image;
  try {
    image = photo();
  } catch (e) {} // 絵がなくても文は送れる
  try {
    parent.postMessage({ type: 'arcade:result', slug: SLUG, text, image, day }, location.origin);
  } catch (e) {}
}

// ---- 音 ----
let actx = null;
function tone(freq, dur, type, vol, delay) {
  if (!soundOn) return;
  try {
    if (!actx) actx = new (window.AudioContext || window.webkitAudioContext)();
    const t0 = actx.currentTime + (delay || 0);
    const o = actx.createOscillator();
    const g = actx.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, t0);
    o.frequency.exponentialRampToValueAtTime(Math.max(40, freq * 0.6), t0 + dur);
    g.gain.setValueAtTime(vol || 0.2, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    o.connect(g).connect(actx.destination);
    o.start(t0);
    o.stop(t0 + dur + 0.02);
  } catch (e) {}
}
const sfx = {
  land: () => tone(110, 0.16, 'sine', 0.35),
  turn: () => tone(520, 0.05, 'triangle', 0.08),
  bad: () => tone(180, 0.18, 'square', 0.06),
  clear: () => {
    tone(392, 0.25, 'triangle', 0.15);
    tone(523, 0.35, 'triangle', 0.15, 0.12);
  },
};

// ---- 状態 ----
let screen = 'title'; // title | play | open（つかう日の順で出している）| clear | dailyDone
let mode = 'endless'; // daily | endless | code | hi（つかう日の順）| first（はじめての人の小さな押し入れ）
let firstThen = null; // first のあとに始めるもの
let touched = window.matchMedia && matchMedia('(hover: none)').matches ? 'touch' : 'mouse'; // さいごにさわったもの（手びきの言葉を変える）
let P = null; // いまの押し入れ
let board = null;
let placed = []; // { pid, shape, x, y, at }
let tray = []; // 残っている荷物の id（並び順）
let shapes = {}; // id -> いまの向きの形
let sel = null;
let cursorX = 0;
let hints = 0;
let elapsed = 0; // この押し入れでかかった時間
let running = false;
let dailyDate = ''; // 解いている5問の日（日本時間）
let dailyIndex = 0;
let dailyCodes = [];
let dailyMs = 0;
let dailyHints = 0;
let hardMs = null; // 5問目（むずかしい押し入れ）にかかった時間
let message = null; // { text, until, bad }
let hint = null; // { pid, x, y, shape }
let clearAt = 0;
let clearInfo = null;
let lastResult = null;
let shake = 0;
let ui = [];

function say(text, secs, bad) {
  message = { text, until: performance.now() + (secs || 2.4) * 1000, bad: !!bad };
}

function startPuzzle(level, seed) {
  setPuzzle(G.generate(level, seed));
}
function startFirst(then) {
  mode = 'first';
  firstThen = then;
  oshiireLead.key = '';
  oshiireLead.next = null;
  oshiireLead.told = {};
  setPuzzle(oshiireFirst());
}
function setPuzzle(puzzle) {
  P = puzzle;
  board = G.emptyBoard(P.w, P.h);
  placed = [];
  tray = P.tray.slice();
  shapes = {};
  for (const p of P.pieces) shapes[p.id] = p.shape;
  // 最初に選ばれているものは、回さずにそのまま入るものにする（最初の一押しを失敗にしない）
  if (G.height(shapes[tray[0]]) > P.h) {
    const fits = tray.find((id) => G.height(shapes[id]) <= P.h);
    if (fits === undefined) shapes[tray[0]] = G.rotate(shapes[tray[0]]);
    else tray = [fits, ...tray.filter((id) => id !== fits)];
  }
  sel = tray[0];
  cursorX = clampX(Math.floor((P.w - G.width(shapes[sel])) / 2), sel);
  hints = 0;
  elapsed = 0;
  running = true;
  hint = null;
  message = null;
  screen = 'play';
  layout();
}
function startDaily() {
  mode = 'daily';
  dailyDate = todayJST();
  dailyCodes = G.dailyCodes(dailyDate);
  dailyIndex = 0;
  dailyMs = 0;
  dailyHints = 0;
  hardMs = null;
  dailySnaps = [];
  startPuzzle(dailyCodes[0].level, dailyCodes[0].seed);
}
function startEndless() {
  mode = 'endless';
  // このままのときは、何問目かも種にまぜて、同じレベルでも毎回ちがう押し入れにする
  const seed = 100 + Math.floor((Math.random() * 899900 + keepN * 7919) % 899900);
  startPuzzle(pace === 'keep' ? keepLevel : endlessLevel, seed);
}
function beginEndless() {
  keepN = 0;
  startEndless();
}
function setPace(p) {
  pace = p === 'keep' ? 'keep' : 'up';
  save('pace', pace);
}
// はじめるレベル／遊ぶレベルの選びかた（もう届いたレベルだけ）
function levelChoices() {
  const set = new Set([1]);
  for (const lv of [3, 6, 8, 10]) if (bestLevel >= lv) set.add(lv);
  if (bestLevel > 0) set.add(bestLevel);
  if (pace === 'up') set.add(endlessLevel);
  return [...set].sort((a, b) => a - b).slice(-5);
}
function startCode(level, seed) {
  mode = 'code';
  startPuzzle(level, seed);
}
function restart() {
  if (!P) return;
  const keepTime = elapsed;
  const keepHints = hints;
  setPuzzle(mode === 'first' ? oshiireFirst() : mode === 'hi' ? hiRestart() : G.generate(P.level, P.seed));
  elapsed = keepTime; // やりなおしても時計は戻らない
  hints = keepHints;
  say('最初からにしました');
}

// ---- 配置 ----
let L = {};
function layout() {
  if (TALL) return layoutTall();
  // 縦長の画面（スマホ）では、押し入れを大きくする（2026-12-19 オーナー「操作性が悪い」: 押し入れが小さく、ねらいにくかった）
  // 2026-12-19 第124回: 縦長では、上のボタンを高くし（見た目で44px）、押し入れの幅を広げ、
  // ボタンと押し入れのあいだの空いた帯を半分ほどにつめる（あいた分は荷物置き場へ）
  const tall = Math.max(0, Math.min(1, (EX - 120) / 280));
  L.hbH = 52 + Math.round(16 * tall);
  const roomH = 300 + Math.round(EX * 0.45);
  const cell = Math.floor(Math.min((520 + 20 * tall) / P.w, roomH / P.h, 76 + Math.min(34, EX * 0.1) + 6 * tall));
  const iw = cell * P.w;
  const ih = cell * P.h;
  // 押し入れが低いときは、あいた分を荷物置き場にまわす
  const oldTop = 158 + Math.min(roomH - ih, 40 + Math.round(EX * 0.1));
  const snugTop = 70 + L.hbH + 34 + Math.round(Math.max(10, cell * 0.22));
  const top = tall > 0 ? Math.min(oldTop, Math.max(snugTop, Math.round(oldTop - (oldTop - snugTop) * tall))) : oldTop;
  const bottom = top + ih;
  L = { cell, iw, ih, left: Math.round(W / 2 - iw / 2), top, bottom, hbH: L.hbH };
  L.msgY = bottom + 14 + Math.round(cell * 0.32);
  const ty = L.msgY + 32;
  L.btnY = 712 + EX;
  L.tray = { x: 30, y: ty, w: 540, h: L.btnY - 10 - ty };
  layoutTray();
}
// 縦長の画面: 上のボタン・押し入れ・案内・荷物置き場・下のボタンで、画面をすき間なく使う。
// 押し入れはできるだけ大きく、荷物が小さくなりすぎるときだけ少し縮める
function layoutTall() {
  const hbH = tapH();
  const btnH = tapH() + 8;
  const btnY = H - btnH - 12;
  const msgH = 100; // 案内は長いと3行になる
  const headBottom = 70 + hbH;
  // 350 は、しまえたあとの白い枠が押し入れにかぶらないための余り
  let cell = Math.floor(Math.min(544 / P.w, (H - headBottom - 46 - 370) / P.h, 140));
  for (;;) {
    const f = Math.max(10, Math.min(20, Math.round(cell * 0.22)));
    const top = headBottom + f + 24;
    const iw = cell * P.w;
    const ih = cell * P.h;
    const bottom = top + ih;
    const msgY = bottom + f + msgH / 2;
    const ty = bottom + f + msgH + 6;
    L = { cell, iw, ih, f, left: Math.round(W / 2 - iw / 2), top, bottom, hbH, msgY, btnY, btnH };
    L.tray = { x: 24, y: ty, w: 552, h: btnY - 10 - ty };
    layoutTray();
    if (cell <= 36 || L.trayCell >= Math.min(cell * 0.55, 36)) break;
    cell -= 2;
  }
}
// 荷物置き場: どの荷物も同じ大きさ（押し入れのマスと同じ比率）で並べる。
// 回しても並びが動かないよう、どの向きでも入る正方形の場所を、荷物ごとに取る。
function layoutTray() {
  const T = L.tray;
  const ids = P.tray;
  const dims = ids.map((id) => {
    const s = P.pieces[id].shape;
    return Math.max(G.width(s), G.height(s));
  });
  const pad = TALL ? 8 : 14;
  function flow(cell) {
    const rows = [];
    let row = { items: [], w: 0, h: 0 };
    ids.forEach((id, i) => {
      const size = dims[i] * cell + pad * 2;
      if (row.items.length && row.w + size > T.w) {
        rows.push(row);
        row = { items: [], w: 0, h: 0 };
      }
      row.items.push({ id, size });
      row.w += size;
      row.h = Math.max(row.h, size);
    });
    rows.push(row);
    return rows;
  }
  // できれば押し入れのマスと同じ大きさ（いちばん長い荷物が横にはみ出さないところまで）
  let cell = Math.min(L.cell, Math.floor((T.w - pad * 2) / Math.max(...dims)));
  let rows = flow(cell);
  while (cell > 8 && rows.reduce((n, r) => n + r.h, 0) > T.h) rows = flow(--cell);
  const used = rows.reduce((n, r) => n + r.h, 0);
  let y = T.y + Math.max(0, (T.h - used) / 2);
  const slots = {};
  for (const r of rows) {
    // 行の中は、すきまを均等に
    const spare = (T.w - r.w) / (r.items.length + 1);
    let x = T.x + spare;
    for (const it of r.items) {
      slots[it.id] = { x, y, w: it.size, h: r.h };
      x += it.size + spare;
    }
    y += r.h;
  }
  L.trayCell = cell;
  L.slots = slots;
}
function clampX(x, pid) {
  const w = G.width(shapes[pid]);
  return Math.max(0, Math.min(P.w - w, x));
}
function landing() {
  if (sel === null) return null;
  const shape = shapes[sel];
  const y = G.dropY(board, shape, cursorX);
  return { shape, x: cursorX, y };
}

function select(pid) {
  if (pid === sel) return;
  sel = pid;
  cursorX = clampX(cursorX, pid);
  hint = null;
}
function turn() {
  if (sel === null || screen !== 'play') return;
  const before = G.width(shapes[sel]);
  shapes[sel] = G.rotate(shapes[sel]);
  // 回しても、なるべく同じ場所に
  cursorX = clampX(cursorX + Math.floor((before - G.width(shapes[sel])) / 2), sel);
  hint = null;
  sfx.turn();
}
function move(dx) {
  if (sel === null) return;
  cursorX = clampX(cursorX + dx, sel);
}
function drop() {
  if (sel === null || screen !== 'play') return;
  message = null; // 「影を動かしました」などの前の案内を消す
  const shape = shapes[sel];
  const y = G.dropY(board, shape, cursorX);
  if (y === null) {
    say(G.height(shape) > P.h ? 'このままでは入りません。回してみてください' : 'そこに入れると、上にはみ出します', 2.4, true);
    shake = 0.25;
    sfx.bad();
    return;
  }
  G.place(board, shape, cursorX, y, sel);
  placed.push({ pid: sel, shape, x: cursorX, y, at: performance.now() });
  tray = tray.filter((id) => id !== sel);
  hint = null;
  sfx.land();
  if (G.isFull(board)) {
    if (mode === 'hi') hiOpen();
    else finish();
    return;
  }
  sel = tray.length ? (tray.find((id) => G.height(shapes[id]) <= P.h) ?? tray[0]) : null;
  if (sel !== null) cursorX = clampX(cursorX, sel);
  if (G.countGaps(board) > 0) say('すきまができました。「もどす」で戻せます', 3.2, true);
}
function undo() {
  if (screen !== 'play' || !placed.length) return;
  const last = placed.pop();
  for (let i = 0; i < board.cells.length; i++) if (board.cells[i] === last.pid) board.cells[i] = -1;
  tray.unshift(last.pid);
  shapes[last.pid] = last.shape;
  sel = last.pid;
  cursorX = last.x;
  hint = null;
  message = null;
}
// ヒント: いまの置き方のまま全部しまえるかを実際に調べて、しまえるなら次の1手を、
// しまえないなら「もどす」をすすめる（作ったときの答えとだけ比べると、別の正しい置き方を「ちがう」と言ってしまう）
const HINT_PENALTY = 10000; // 今日の5問ではヒント1回で10秒たす
function giveHint() {
  if (screen !== 'play') return;
  if (mode === 'hi') return hiHint();
  hints++;
  const extra = mode === 'daily' ? '（今日の5問では +10秒）' : '';
  if (mode === 'daily') elapsed += HINT_PENALTY;
  // 作ったときの答えの順の荷物から先に試す（同じ答えに近い手が出やすい）
  const rank = new Map(P.order.map((id, i) => [id, i]));
  const rest = tray.slice().sort((a, b) => rank.get(a) - rank.get(b)).map((id) => ({ id, shape: shapes[id] }));
  const plan = G.solve(board, rest);
  if (plan === null) {
    say(G.countGaps(board) > 0 ? 'すきまがあるので、このままでは全部しまえません。\n「もどす」で戻してください' + extra : 'このままでは全部しまえません。\n「もどす」で戻してみてください' + extra, 4, true);
    return;
  }
  if (!plan || !plan.length) {
    say('ごめんなさい、いまはヒントを出せません');
    return;
  }
  const m = plan[0];
  sel = m.id;
  shapes[m.id] = m.shape;
  cursorX = m.x;
  hint = { pid: m.id, x: m.x, y: m.y, shape: m.shape };
  say('つぎは、これをここに' + extra);
}

function finish() {
  running = false;
  screen = 'clear';
  clearAt = performance.now();
  sfx.clear();
  const code = P.code;
  if (mode === 'first') {
    document.getElementById('live').textContent = 'すきまなく、全部しまえました。';
  } else if (mode === 'hi') {
    hiFinish();
  } else if (mode === 'endless') {
    bestLevel = Math.max(bestLevel, P.level);
    if (pace === 'keep') keepN++;
    else endlessLevel = P.level + 1;
    save('best', bestLevel);
    if (pace !== 'keep') save('level', endlessLevel);
    publishRecord();
    lastResult = '押し入れにしまう Lv.' + P.level + (pace === 'keep' ? 'のまま ' + keepN + '問目' : '') + '（番号 ' + code + '）を ' + fmtTime(elapsed) + 'でしまえた。\n同じ押し入れ、何秒でいける？';
    postResult(lastResult);
  } else if (mode === 'code') {
    lastResult = '押し入れにしまう 番号 ' + code + ' を ' + fmtTime(elapsed) + 'でしまえた。\nあなたは何秒？';
    postResult(lastResult);
  } else {
    dailyMs += elapsed;
    dailyHints += hints;
    if (dailyCodes[dailyIndex].hard) hardMs = elapsed;
    // しまい終わった押し入れの形を残す（結果の画面と画像に使う）
    dailySnaps[dailyIndex] = { w: P.w, h: P.h, hard: !!dailyCodes[dailyIndex].hard, pieces: placed.map((pl) => ({ shape: pl.shape, x: pl.x, y: pl.y, pid: pl.pid })) };
  }
  clearInfo = { level: P.level, code, ms: elapsed, hints };
}
function afterClear() {
  if (mode === 'first') firstThen();
  else if (mode === 'daily') {
    if (dailyIndex < dailyCodes.length - 1) {
      dailyIndex++;
      const c = dailyCodes[dailyIndex];
      startPuzzle(c.level, c.seed);
      if (c.hard) {
        const all = c.good + c.traps;
        const how = TALL ? '置ける ' + all + ' か所のうち、正解は ' + c.good + ' か所' : '最初に置ける ' + all + ' か所のうち、最後までしまえるのは ' + c.good + ' か所';
        say('最後はむずかしい押し入れ。\n' + how, 6);
      }
    } else finishDaily();
  } else if (mode === 'endless') startEndless();
  else if (mode === 'hi') hiNext();
  else startPuzzle(P.level, P.seed);
}
let dailyResult = null;
let dailySnaps = [];
let saveNote = null; // { text, at }
function finishDaily() {
  const today = todayJST();
  const prev = daily[today];
  const better = !prev || dailyMs < prev.ms;
  if (better) daily[today] = { ms: Math.round(dailyMs), hints: dailyHints };
  // 古い日は60日で消す
  const keys = Object.keys(daily).sort();
  while (keys.length > 60) delete daily[keys.shift()];
  save('daily', daily);
  markToday();
  publishRecord();
  const y = daily[todayJST(-1)];
  let cmp = '';
  if (y) {
    const d = Math.round((y.ms - dailyMs) / 1000);
    cmp = d > 0 ? 'きのうより' + d + '秒はやい' : d < 0 ? 'きのうより' + -d + '秒おそい' : 'きのうと同じ';
  }
  const st = streak();
  dailyResult = { ms: dailyMs, hints: dailyHints, cmp, better, again: !!prev, streak: st, hardMs, date: today };
  const md = today.slice(5).replace('-', '/').replace(/^0/, '');
  const tail = [cmp, st >= 2 ? st + '日続けています' : ''].filter(Boolean).join('・');
  lastResult = '押し入れにしまう 今日の5問（' + md + '）\n' + fmtTime(dailyMs) + (dailyHints ? '（ヒント' + dailyHints + '回）' : '（ヒントなし）') + (hardMs != null ? '・むずかしい5問目 ' + fmtTime(hardMs) : '') + (tail ? '\n' + tail : '') + '\n同じ5問、あなたは何秒でいける？';
  // きのうの自分とくらべるのは、その日の1回目だけ（2回目からは答えを知っている）
  postResult(lastResult, prev ? undefined : { date: dailyDate, value: Math.floor(dailyMs / 1000), unit: '秒', hints: dailyHints });
  screen = 'dailyDone';
}

// ---- 番号を入れる ----
const codebox = document.getElementById('codebox');
const codeinput = document.getElementById('codeinput');
const codeerr = document.getElementById('codeerr');
function openCode() {
  codeerr.textContent = '';
  codeinput.value = P ? P.code : '';
  codebox.classList.add('open');
  setTimeout(() => codeinput.focus(), 30);
}
function closeCode() {
  codebox.classList.remove('open');
  canvas.focus && canvas.focus();
}
document.getElementById('codecancel').addEventListener('click', closeCode);
document.getElementById('codeform').addEventListener('submit', (e) => {
  e.preventDefault();
  const c = G.parseCode(codeinput.value);
  if (!c) {
    codeerr.textContent = '「7-3021」のように数字-数字 で入れてください';
    return;
  }
  closeCode();
  withRules(() => startCode(c.level, c.seed));
});
codebox.addEventListener('keydown', (e) => {
  e.stopPropagation();
  if (e.key === 'Escape') closeCode();
});
codebox.addEventListener('pointerdown', (e) => {
  if (e.target === codebox) closeCode();
});

// ---- 入力 ----
window.addEventListener('keydown', (e) => {
  if (codebox.classList.contains('open') || !howBox.hidden) return;
  const k = e.key;
  touched = 'keys';
  // はじめの画面のボタンは、Enter・Space を自分で受ける
  if (screen === 'title' && (k === 'Enter' || k === ' ') && e.target instanceof HTMLButtonElement) return;
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(k)) e.preventDefault();
  if (k === 'm' || k === 'M') {
    toggleSound();
    return;
  }
  if (screen === 'title') {
    if (k === 'Enter' || k === ' ' || k === '1') withRules(startDaily);
    else if (k === '2') withRules(beginEndless);
    else if (k === 'p' || k === 'P') {
      setPace(pace === 'keep' ? 'up' : 'keep');
      renderTitle();
    } else if (k === '3') openCode();
    else if (k === '4') withRules(startHi);
    return;
  }
  if (screen === 'open') {
    hiKey(k);
    return;
  }
  if (screen === 'clear') {
    if ((k === 'Enter' || k === ' ') && performance.now() - clearAt > 500) afterClear();
    else if (k === 'Escape') screen = 'title';
    return;
  }
  if (screen === 'dailyDone') {
    if (k === 's' || k === 'S') saveImage();
    else if (k === 'Enter' || k === ' ' || k === 'Escape') screen = 'title';
    return;
  }
  if (k === 'ArrowLeft' || k === 'a' || k === 'A') move(-1);
  else if (k === 'ArrowRight' || k === 'd' || k === 'D') move(1);
  else if (k === 'ArrowUp' || k === 'x' || k === 'X' || k === 'w' || k === 'W') turn();
  else if (k === 'ArrowDown' || k === ' ' || k === 'Enter' || k === 's' || k === 'S') drop();
  else if (k === 'e' || k === 'E' || k === 'q' || k === 'Q') {
    if (!tray.length) return;
    const back = k === 'q' || k === 'Q';
    const i = tray.indexOf(sel);
    select(tray[(i + (back ? -1 : 1) + tray.length) % tray.length]);
  } else if (k === 'z' || k === 'Z' || k === 'Backspace') undo();
  else if (k === 'r' || k === 'R') restart();
  else if (k === 'h' || k === 'H') giveHint();
  else if (k === 'Escape') {
    running = false;
    screen = 'title';
  } else if (/^[1-9]$/.test(k)) {
    const pid = P.tray[parseInt(k, 10) - 1];
    if (pid !== undefined && tray.includes(pid)) select(pid);
  }
});

function toLogical(e) {
  const rect = canvas.getBoundingClientRect();
  const dpr = canvas.width / rect.width;
  return { x: ((e.clientX - rect.left) * dpr - offsetX) / scale, y: ((e.clientY - rect.top) * dpr - offsetY) / scale };
}
function hit(p) {
  for (let i = ui.length - 1; i >= 0; i--) {
    const b = ui[i];
    if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) return b;
  }
  return null;
}
let press = null;
const noHover = matchMedia('(hover: none)').matches; // 指で遊ぶ画面では、キーボードの案内を出さない
let touchSeen = noHover || matchMedia('(pointer: coarse)').matches;
const pointer = { x: 0, y: 0, inside: false };
function inCloset(p) {
  return screen === 'play' && p.y > 70 + (L.hbH || 52) && p.y < L.bottom + 20 && p.x > L.left - 40 && p.x < L.left + L.iw + 40;
}
// 引っぱっている荷物を落とせる範囲（押し入れとその上）
function overCloset(p) {
  return screen === 'play' && p.y > 70 && p.y < L.bottom + 30 && p.x > L.left - L.cell && p.x < L.left + L.iw + L.cell;
}
function columnAt(p) {
  return Math.floor((p.x - L.left) / L.cell);
}
function aimAt(p) {
  if (sel === null) return cursorX;
  const w = G.width(shapes[sel]);
  return clampX(columnAt(p) - Math.floor((w - 1) / 2), sel);
}
// 指が、いまの影の上にあるか。影のどこをさわっても「影の場所」（右半分をさわると影が1つずれていた）
function onShadow(p) {
  const y = G.dropY(board, shapes[sel], cursorX);
  if (y === null) return false;
  const x0 = L.left + cursorX * L.cell;
  const y0 = L.bottom - y * L.cell;
  return p.x >= x0 && p.x <= x0 + G.width(shapes[sel]) * L.cell && p.y <= y0 && p.y >= y0 - G.height(shapes[sel]) * L.cell;
}
// 指の上に浮かせた荷物の位置から、落とす列を決める（影がちょうど真下に出る）
function aimDrag(p) {
  const w = G.width(shapes[sel]);
  return clampX(Math.round((p.x - (w * L.cell) / 2 - L.left) / L.cell), sel);
}
canvas.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  if (e.pointerType !== 'mouse') touchSeen = true;
  touched = e.pointerType === 'mouse' ? 'mouse' : 'touch';
  const p = toLogical(e);
  Object.assign(pointer, p, { inside: true });
  try {
    canvas.setPointerCapture(e.pointerId);
  } catch (err) {}
  // 右クリックは、どこでも回す（マウスで「回してからクリックで落とす」ため）
  if (e.button === 2) {
    if (screen === 'play') turn();
    press = null;
    return;
  }
  const b = hit(p);
  if (b && b.piece !== undefined) {
    press = { kind: 'piece', pid: b.piece, was: sel === b.piece, sx: p.x, sy: p.y, moved: false };
    return;
  }
  if (b) {
    press = { kind: 'button', b };
    return;
  }
  if (inCloset(p) && sel !== null) {
    // 指もマウスも同じ: 押したところに影が出て、指を左右に動かすと影がついてくる。はなすとそこへ落ちる
    // （2026-12-19 オーナー「操作性が悪い」。前の「タップで回す・下へはらって落とす」は見えない操作だったのでやめた）
    // やめたいときは、押し入れの外まで指をずらしてからはなす
    // 指で1回さわっただけでは落とさない（2026-12-19 レビュー: 空いたところにふれただけで荷物が落ちて決まってしまう）。
    // 指は、影のある場所をもう一度さわるか、さわったまま左右になぞってはなすと落ちる
    const mouse = e.pointerType === 'mouse';
    const before = cursorX;
    const held = !mouse && onShadow(p) ? columnAt(p) - cursorX : null; // 影をつかんだ所
    if (held === null) cursorX = aimAt(p);
    press = { kind: 'closet', mouse, held, sx: p.x, sy: p.y, moved: false, same: cursorX === before };
    return;
  }
  press = null;
});
canvas.addEventListener('pointermove', (e) => {
  const p = toLogical(e);
  Object.assign(pointer, p, { inside: true });
  if (!press) {
    // マウスは、のせているだけで影が動く
    if (e.pointerType === 'mouse' && inCloset(p) && sel !== null) cursorX = aimAt(p);
    return;
  }
  if (press.kind === 'piece') {
    if (!press.moved && Math.hypot(p.x - press.sx, p.y - press.sy) > 10) {
      press.moved = true;
      select(press.pid);
    }
    if (press.moved && overCloset(p)) cursorX = aimDrag(p);
  } else if (press.kind === 'closet') {
    if (!press.moved && Math.abs(p.x - press.sx) > L.cell * 0.6) press.moved = true;
    if (inCloset(p)) cursorX = press.held === null ? aimAt(p) : clampX(columnAt(p) - press.held, sel);
  }
});
canvas.addEventListener('pointerleave', () => (pointer.inside = false));
function endPress(e) {
  if (!press) return;
  const p = toLogical(e);
  const pr = press;
  press = null;
  if (pr.kind === 'button') {
    const b = hit(p);
    if (b && b.act && b.x === pr.b.x && b.y === pr.b.y && b.w === pr.b.w) b.act();
  } else if (pr.kind === 'piece') {
    // 荷物置き場の荷物: 押すと選ぶ、選んだものをもう一度押すと回す。押し入れの上まで運んではなすと、そこへ落ちる
    if (!pr.moved) {
      if (pr.was) turn();
      else select(pr.pid);
    } else if (overCloset(p)) drop();
  } else if (pr.kind === 'closet') {
    // 押し入れの中ではなすと落ちる。外までずらしてはなしたら、なにもしない
    // 指で1回さわっただけ（動かしていない・影の場所ではない）ときは、影を動かすだけ
    if (!inCloset(p)) return;
    if (pr.mouse || pr.moved || pr.same) drop();
    else say('影を動かしました。もう一度さわると落ちます', 2.4);
  }
}
canvas.addEventListener('pointerup', endPress);
canvas.addEventListener('contextmenu', (e) => e.preventDefault());
let wheelAt = 0;
canvas.addEventListener(
  'wheel',
  (e) => {
    if (screen !== 'play') return;
    e.preventDefault();
    const now = performance.now();
    if (now - wheelAt < 160 || Math.abs(e.deltaY) < 4) return;
    wheelAt = now;
    turn();
  },
  { passive: false },
);
canvas.addEventListener('pointercancel', () => (press = null));
document.addEventListener('visibilitychange', () => {
  last = performance.now();
});

// ---- 描画 ----
function rect(x, y, w, h, fill) {
  ctx.fillStyle = fill;
  ctx.fillRect(x, y, w, h);
}
function rrPath(x, y, w, h, r) {
  r = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
function rrect(x, y, w, h, r, fill) {
  rrPath(x, y, w, h, r);
  ctx.fillStyle = fill;
  ctx.fill();
}
function text(s, x, y, size, color, align, font, weight) {
  const rock = weight === '800' || font === ROCK;
  ctx.font = (rock ? '400 ' : (weight || '') + ' ') + size + 'px ' + (rock ? ROCK : font || SANS);
  ctx.fillStyle = color || C.ink;
  ctx.textAlign = align || 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(s, x, y);
}
// 幅に収まらない文は、字を小さくして収める
function fitText(s, x, y, size, color, bg) {
  let sz = size;
  ctx.font = '400 ' + sz + 'px ' + ROCK;
  while (sz > (TALL ? 20 : 11) && ctx.measureText(s).width > W - 40) ctx.font = '400 ' + --sz + 'px ' + ROCK;
  if (bg) {
    const tw = ctx.measureText(s).width + 28;
    futon(x - tw / 2 - 8, y - sz * 0.9, tw + 16, sz * 1.8, bg);
  }
  text(s, x, y, sz, color, 'center', SANS, '800');
}
// 長い文を、区切りのよいところで分けながら、まんなかにそろえて描く（縦長の画面用）
function lines(s, x, y, size, color, bg, lh) {
  ctx.font = '400 ' + size + 'px ' + ROCK;
  const out = [];
  for (let ln of s.split('\n')) {
    while (ctx.measureText(ln).width > W) {
      const cut = Math.max(ln.lastIndexOf('（'), ln.lastIndexOf('、') + 1, ln.lastIndexOf('　'));
      if (cut <= 0) break;
      out.push(ln.slice(0, cut));
      ln = ln.slice(cut).replace(/^　/, '');
    }
    out.push(ln);
  }
  out.forEach((ln, i) => fitText(ln, x, y + (i - (out.length - 1) / 2) * lh, size, color, bg));
}
function button(label, x, y, w, h, act, opts) {
  const o = opts || {};
  const down = press && press.kind === 'button' && press.b && press.b.x === x && press.b.y === y;
  const cover = o.disabled ? C.card : o.warn ? FUTON.cream : o.primary ? FUTON.coral : FUTON.navy;
  const fg = o.disabled ? '#7f8dc4' : o.warn || o.primary ? C.onHi : C.ink;
  if (o.disabled) rrect(x, y, w, h, 10, cover);
  else futon(x, y, w, h, cover, o.side || 1, down);
  if (o.sub) {
    const big = o.subSize > 15;
    text(label, x + w / 2, y + h / 2 - (big ? 15 : 11) + (down ? 2 : 0), o.size || 21, fg, 'center', SANS, '800');
    text(o.sub, x + w / 2, y + h / 2 + (big ? 24 : 15) + (down ? 2 : 0), o.subSize || 15, fg, 'center', SANS, '500');
  } else text(label, x + w / 2, y + h / 2 + (down ? 2 : 0), o.size || 19, fg, 'center', SANS, '800');
  ui.push({ x, y, w, h, act: o.disabled ? null : act });
}

function drawCloset(now, closeT) {
  const { cell, iw, ih, left, top, bottom } = L;
  const f = L.f || Math.max(10, cell * 0.22);
  // 枠
  rrect(left - f, top - f, iw + f * 2, ih + f * 2, 6, C.frame);
  ctx.strokeStyle = FUTON.line;
  ctx.lineWidth = 2;
  rrPath(left - f + 1, top - f + 1, iw + f * 2 - 2, ih + f * 2 - 2, 5);
  ctx.stroke();
  rrect(left, top, iw, ih, 2, C.inside);
  ctx.fillStyle = C.insideLine;
  for (let x = 1; x < P.w; x++) ctx.fillRect(left + x * cell - 0.75, top, 1.5, ih);
  for (let y = 1; y < P.h; y++) ctx.fillRect(left, top + y * cell - 0.75, iw, 1.5);
  // 入っている荷物
  for (const pl of placed) {
    const age = (now - pl.at) / 1000;
    const fall = age < 0.14 ? (1 - age / 0.14) * Math.min(3, P.h - pl.y) * cell : 0;
    ctx.save();
    ctx.beginPath();
    ctx.rect(left, top - 4 * cell, iw, ih + 4 * cell);
    ctx.clip();
    drawPiece(pl.shape, left + pl.x * cell, bottom - pl.y * cell - fall, cell, PALETTE[pl.pid % PALETTE.length]);
    hiLabel(pl.pid, pl.shape, left + pl.x * cell, bottom - pl.y * cell - fall, cell);
    ctx.restore();
  }
  // すきま
  for (let x = 0; x < P.w; x++) {
    let covered = false;
    for (let y = P.h - 1; y >= 0; y--) {
      if (G.at(board, x, y) !== -1) covered = true;
      else if (covered) {
        const cx = left + x * cell;
        const cy = bottom - (y + 1) * cell;
        ctx.strokeStyle = C.hi;
        ctx.lineWidth = Math.max(4, cell * 0.09);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(cx + cell * 0.25, cy + cell * 0.25);
        ctx.lineTo(cx + cell * 0.75, cy + cell * 0.75);
        ctx.moveTo(cx + cell * 0.75, cy + cell * 0.25);
        ctx.lineTo(cx + cell * 0.25, cy + cell * 0.75);
        ctx.stroke();
      }
    }
  }
  // ふすま。あいているときは、両わきに細く見える。閉めるときは、ふとんに押されてまん中がふくらみ、ぐっと押しこんで閉まる
  const t = closeT || 0;
  const cx = left + iw / 2;
  const y0 = top - f * 0.6;
  const h = ih + f * 1.2;
  const slide = Math.min(1, t / 0.5);
  const push = Math.max(0, (t - 0.62) / 0.38);
  const away = (1 - slide * slide * (3 - 2 * slide)) * iw * 0.5;
  const bulge = slide < 1 ? iw * 0.13 * slide : iw * 0.13 * (1 - push * push);
  if (!t) {
    for (const s of [-1, 1]) {
      const a = s < 0 ? left - f + 3 : left + iw + 3;
      rrect(a, y0, f - 6, h, 2, FUTON.cream);
      rect(a, y0 + h * 0.86, f - 6, h * 0.14, FUTON.line);
      rrect(a + (f - 6) / 2 - 2, top + ih / 2 - 16, 4, 32, 2, FUTON.deep);
    }
    return;
  }
  ctx.save();
  ctx.beginPath();
  ctx.rect(left - f + 2, y0, iw + f * 2 - 4, h);
  ctx.clip();
  for (const s of [-1, 1]) {
    const edge = (v) => cx + s * (away + bulge * Math.sin(Math.PI * v));
    fusuma(s, cx + s * (iw / 2 + f), y0, h, edge, [left - f, y0, iw + f * 2, h], Math.min(26, ih * 0.07));
  }
  ctx.restore();
  // 閉まっても、ふとんのはしが少しだけ出ている
  if (t >= 1) futon(cx - 5, y0 + h * 0.74, 30, 20, FUTON.coral);
}

function dragging() {
  return !!(press && press.kind === 'piece' && press.moved && screen === 'play');
}
function drawTray() {
  P.tray.forEach((pid) => {
    const S = L.slots[pid];
    const x = S.x;
    const y = S.y;
    const sw = S.w;
    const sh = S.h;
    const has = tray.includes(pid) && !(dragging() && press.pid === pid);
    if (pid === sel && has) {
      rrect(x + 3, y + 3, sw - 6, sh - 6, 10, C.hiSoft);
    }
    if (has) {
      const s = shapes[pid];
      const cell = L.trayCell;
      const room = 0;
      const pw = cell * G.width(s);
      const ph = cell * G.height(s);
      drawPiece(s, x + sw / 2 - pw / 2, y + (sh - room) / 2 + ph / 2, cell, PALETTE[pid % PALETTE.length]);
      hiLabel(pid, s, x + sw / 2 - pw / 2, y + (sh - room) / 2 + ph / 2, cell);
      ui.push({ x, y, w: sw, h: sh, piece: pid });
    } else {
      rrect(x + 10, y + 10, sw - 20, sh - 20, 8, '#16204f');
    }
  });

}

function header(now) {
  let label;
  if (mode === 'first') label = 'まず、3つしまう';
  else if (mode === 'daily') label = '今日の5問　' + (dailyIndex + 1) + ' / 5' + (dailyCodes[dailyIndex].hard ? '　むずかしい' : '');
  else if (mode === 'endless' && pace === 'keep') label = 'どんどん遊ぶ Lv.' + P.level + '・' + (screen === 'clear' ? keepN : keepN + 1) + '問目';
  else if (mode === 'hi') label = 'つかう日の順 Lv.' + P.level;
  else label = 'Lv.' + P.level;
  const code = mode === 'hi' ? '出す順　' + hiOrder() : mode !== 'first' ? '番号 ' + P.code : firstNext() ? 'このあと、' + firstNext() : '';
  if (TALL) {
    text(label, 24, 21, 25, C.ink, 'left', SANS, '800');
    text(code, 24, 48, 21, C.sub, 'left', SANS, '500');
  } else {
    text(label, 24, 33, 22, C.ink, 'left', SANS, '800');
    const lw = ctx.measureText(label).width;
    text(code, 24 + lw + 18, 34, 16, C.sub, 'left', SANS, '500');
  }
  // しまえたあとは elapsed がもう dailyMs に入っているので、二重に足さない
  const t = mode === 'daily' ? dailyMs + (running ? elapsed : 0) : elapsed;
  if (mode === 'daily') {
    text(fmtClock(t), W - 24, TALL ? 22 : 26, TALL ? 30 : 24, C.ink, 'right', SANS, '800');
    text('5問の合計', W - 24, TALL ? 50 : 50, TALL ? 20 : 12, C.sub, 'right');
  } else if (mode !== 'first') text(fmtClock(t), W - 24, 33, TALL ? 32 : 26, C.ink, 'right', SANS, '800');
  const by = 70;
  const bw = TALL ? 135 : 128;
  const gap = TALL ? 8 : 12;
  const bx = (W - (bw * 4 + gap * 3)) / 2;
  const armed = (name) => confirmAsk && confirmAsk.name === name && now < confirmAsk.until;
  const fs = TALL ? 24 : 19;
  const afs = TALL ? 21 : 19;
  button('もどす', bx, by, bw, L.hbH || 52, undo, { size: fs, disabled: !placed.length });
  button('ヒント', bx + (bw + gap), by, bw, L.hbH || 52, giveHint, { size: fs });
  // 「最初から」「やめる」は、まちがって押してもすぐには動かない（もう一度押すと動く）
  button(armed('restart') ? 'もう一度押す' : '最初から', bx + (bw + gap) * 2, by, bw, L.hbH || 52, () => askThen('restart', restart), { size: armed('restart') ? afs : fs, warn: armed('restart') });
  button(armed('quit') ? 'もう一度押す' : 'やめる', bx + (bw + gap) * 3, by, bw, L.hbH || 52, () => askThen('quit', quit), { size: armed('quit') ? afs : fs, warn: armed('quit') });
}
const firstNext = () => (firstThen === startDaily ? '今日の5問' : firstThen === startHi ? 'つかう日の順' : firstThen === beginEndless ? 'どんどん遊ぶ' : firstThen === toTitle ? '' : '番号の押し入れ');
const toTitle = () => (screen = 'title');
let confirmAsk = null; // { name, until }
function askThen(name, act) {
  const now = performance.now();
  if (confirmAsk && confirmAsk.name === name && now < confirmAsk.until) {
    confirmAsk = null;
    act();
    return;
  }
  confirmAsk = { name, until: now + 2500 };
  say(name === 'quit' ? 'やめるときは、もう一度「やめる」を押してください' : '最初からにするときは、もう一度押してください', 2.5);
}
function quit() {
  running = false;
  screen = 'title';
}

function drawPlay(now) {
  rect(0, 0, W, H, C.bg);
  header(now);
  let sx = 0;
  if (shake > 0) sx = Math.sin(now / 18) * 6 * (shake / 0.25);
  ctx.save();
  ctx.translate(sx, 0);
  const closeT = screen === 'clear' ? Math.min(1, (now - clearAt) / 550) : 0;
  drawCloset(now, closeT);
  // ねらっている場所
  if (screen === 'play' && sel !== null) {
    const shape = shapes[sel];
    const y = G.dropY(board, shape, cursorX);
    const { cell, left, top, bottom } = L;
    // 列の目印
    ctx.fillStyle = C.ink;
    const mx = left + (cursorX + G.width(shape) / 2) * cell;
    ctx.beginPath();
    const mf = L.f || cell * 0.22;
    ctx.moveTo(mx - 9, top - mf - 18);
    ctx.lineTo(mx + 9, top - mf - 18);
    ctx.lineTo(mx, top - mf - 6);
    ctx.fill();
    if (y !== null) {
      const pressing = dragging() && overCloset(pointer);
      drawPiece(shape, left + cursorX * cell, bottom - y * cell, cell, PALETTE[sel % PALETTE.length], { alpha: pressing ? 0.85 : hint && hint.pid === sel ? 0.9 : 0.6 });
      ghost(shape, left + cursorX * cell, bottom - y * cell, cell, C.ink, false, !!(hint && hint.pid === sel));
      hiLabel(sel, shape, left + cursorX * cell, bottom - y * cell, cell, 0.85);
    } else {
      if (dragging()) ghost(shape, left + cursorX * cell, top, cell, C.ink, true);
    }
  }
  ctx.restore();
  // 案内
  const guide = (s, color) => (TALL ? lines(s, W / 2, L.msgY, 23, color, null, 32) : fitText(s, W / 2, L.msgY, 20, color));
  if (screen === 'play') {
    if (message && now < message.until && TALL) {
      lines(message.text, W / 2, L.msgY, 23, message.bad ? C.onHi : C.ink, message.bad ? C.hi : null, 32);
    } else if (message && now < message.until) {
      // 長い文は2行に（画面の幅からはみ出さないように）
      const lines = message.text.split('\n');
      lines.forEach((ln, i) => fitText(ln, W / 2, L.msgY + (i - (lines.length - 1) / 2) * 22, 18, message.bad ? C.onHi : C.ink, message.bad ? C.hi : null));
    } else if (press && press.kind === 'closet' && !press.mouse) {
      const willDrop = press.moved || press.same;
      guide(!inCloset(pointer) ? 'ここではなすと、落としません' : willDrop ? 'はなすと、影のところへ落ちます' : 'はなすと、影がここへ動きます', C.ink);
    } else if (dragging()) {
      guide(overCloset(pointer) ? 'はなすと、影のところへ落ちます' : '押し入れの上まで運んではなす', C.ink);
    } else if (mode === 'hi' && sel !== null) {
      guide(hiGuide(), C.ink);
    } else if (mode === 'first') {
      guide('3つとも、すきまなくしまう', C.sub);
    } else if (placed.length < 3 && sel !== null) {
      const how = touchSeen ? '影をさわると落ちる・ほかをさわると影が動く' : 'クリックで落とす・右クリックかホイールで回す';
      guide(TALL && touchSeen ? '影をさわると落ちる\nほかをさわると影が動く' : how, C.sub);
    }
  }
  rrect(16, L.tray.y - 8, 568, L.tray.h + 8, 10, C.card);
  drawTray();
  const by = L.btnY;
  const off = sel === null || screen !== 'play';
  const bh = TALL ? L.btnH : 64;
  const big = TALL ? 4 : 0;
  button('◀', 30, by, 96, bh, () => move(-1), { size: 26 + big, disabled: off });
  button('▶', 136, by, 96, bh, () => move(1), { size: 26 + big, disabled: off });
  button('回す', 242, by, 140, bh, turn, { size: 24 + big, disabled: off });
  button('落とす', 392, by, 178, bh, drop, { size: 24 + big, primary: true, disabled: off });
  // 引っぱっている荷物は、指の少し上に浮かせて描く（指で隠れないように）
  if (dragging() && sel !== null) {
    const shape = shapes[sel];
    const c = L.cell;
    const pw = G.width(shape) * c;
    drawPiece(shape, pointer.x - pw / 2, pointer.y - 36, c, PALETTE[sel % PALETTE.length], { alpha: 0.7 });
    hiLabel(sel, shape, pointer.x - pw / 2, pointer.y - 36, c);
    // 落ちる場所の影は、引っぱっている荷物に隠れないよう、上からもう一度
    const y = G.dropY(board, shape, cursorX);
    if (y !== null && overCloset(pointer)) {
      ghost(shape, L.left + cursorX * c, L.bottom - y * c, c, C.ink, false, true);
    }
  }
  if (screen === 'clear') drawClear(now);
  else drawOshiireLead(now);
}

function panel(y, h) {
  quilt(26, y, W - 52, h);
}
function drawClear(now) {
  const t = (now - clearAt) / 1000;
  if (t < 0.6) return;
  ui = [];
  if (TALL) return drawClearTall();
  // 閉まった押し入れが見えるよう、白い枠は荷物置き場の上に出す。
  // 押し入れが小さいときは画面の下にそろえ、「つぎの押し入れ」が毎回同じ場所に来るようにする
  const y0 = Math.max(L.bottom + 18, H - 330);
  rect(-W, y0 - 4, W * 3, H - y0 + 4, C.bg);
  panel(y0, Math.max(290, H - y0 - 8));
  text(mode === 'hi' ? 'ぜんぶ出せた' : 'しまえました', W / 2, y0 + 52, 40, C.onHi, 'center', SANS, '800');
  const info = clearInfo;
  if (mode === 'first') {
    text('すきまなく全部しまうと、ふすまが閉まる', W / 2, y0 + 118, 22, C.onHi, 'center');
    button(firstNext() ? firstNext() + 'へ' : 'タイトルへ', 140, y0 + 196, 320, 64, afterClear, { primary: true, size: 22 });
    return;
  }
  text((mode === 'daily' ? 'この問 ' : '') + fmtTime(info.ms) + (info.hints ? '　ヒント' + info.hints + '回' : ''), W / 2, y0 + 104, 26, C.onHi, 'center', SANS, '800');
  if (mode === 'daily') {
    const left = dailyCodes.length - 1 - dailyIndex;
    const nextHard = left === 1 && dailyCodes[dailyIndex + 1].hard;
    text('5問の合計 ' + fmtTime(dailyMs) + '　' + (nextHard ? 'つぎは最後のむずかしい押し入れ' : 'のこり ' + left + ' 問'), W / 2, y0 + 142, 18, '#3b4a86', 'center');
    button(dailyIndex < dailyCodes.length - 1 ? 'つぎの押し入れ' : '結果を見る', 140, y0 + 196, 320, 64, afterClear, { primary: true, size: 22 });
  } else if (mode === 'hi') {
    const keep = pace === 'keep';
    text(keep ? 'このレベルで ' + hiN + '問目' : 'つぎは Lv.' + (info.level + 1), W / 2, y0 + 142, 18, '#3b4a86', 'center');
    button(keep ? '次の問題へ（レベル' + info.level + 'のまま）' : 'つぎの押し入れ', 56, y0 + 196, 320, 64, afterClear, { primary: true, size: keep ? 18 : 22 });
    button('おわる', 388, y0 + 196, 156, 64, () => (screen = 'title'), { size: 20 });
  } else if (mode === 'endless') {
    if (pace === 'keep') {
      text('番号 ' + info.code + '　このレベルで ' + keepN + '問目', W / 2, y0 + 142, 18, '#3b4a86', 'center');
      button('次の問題へ（レベル' + info.level + 'のまま）', 56, y0 + 196, 320, 64, afterClear, { primary: true, size: 18 });
      button('おわる', 388, y0 + 196, 156, 64, () => (screen = 'title'), { size: 20 });
    } else {
      text('番号 ' + info.code + '　つぎは Lv.' + (info.level + 1), W / 2, y0 + 142, 18, '#3b4a86', 'center');
      button('つぎの押し入れ', 70, y0 + 196, 250, 64, afterClear, { primary: true, size: 22 });
      button('おわる', 336, y0 + 196, 194, 64, () => (screen = 'title'), { size: 20 });
    }
  } else {
    text('番号 ' + info.code, W / 2, y0 + 142, 18, '#3b4a86', 'center');
    button('もう一度', 70, y0 + 196, 250, 64, afterClear, { primary: true, size: 22 });
    button('おわる', 336, y0 + 196, 194, 64, () => (screen = 'title'), { size: 20 });
  }
}

function drawClearTall() {
  const info = clearInfo;
  const bh = tapH() + 8;
  const toEnd = () => (screen = 'title');
  let notes;
  let main;
  let sub = null;
  if (mode === 'first') {
    notes = [];
    main = firstNext() ? firstNext() + 'へ' : 'タイトルへ';
  } else if (mode === 'daily') {
    const left = dailyCodes.length - 1 - dailyIndex;
    const nextHard = left === 1 && dailyCodes[dailyIndex + 1].hard;
    notes = ['5問の合計 ' + fmtTime(dailyMs), nextHard ? 'つぎは最後のむずかしい押し入れ' : left ? 'のこり ' + left + ' 問' : 'これで5問おわりです'];
    main = dailyIndex < dailyCodes.length - 1 ? 'つぎの押し入れ' : '結果を見る';
  } else if (mode === 'hi') {
    const keep = pace === 'keep';
    notes = [keep ? 'このレベルで ' + hiN + '問目' : 'つぎは Lv.' + (info.level + 1)];
    main = keep ? '次の問題へ（レベル' + info.level + 'のまま）' : 'つぎの押し入れ';
    sub = 'おわる';
  } else if (mode === 'endless') {
    const keep = pace === 'keep';
    notes = ['番号 ' + info.code, keep ? 'このレベルで ' + keepN + '問目' : 'つぎは Lv.' + (info.level + 1)];
    main = keep ? '次の問題へ（レベル' + info.level + 'のまま）' : 'つぎの押し入れ';
    sub = 'おわる';
  } else {
    notes = ['番号 ' + info.code];
    main = 'もう一度';
    sub = 'おわる';
  }
  const ph = 150 + notes.length * 32 + bh + (sub ? bh + 10 : 0) + 22;
  const y0 = H - ph - 10;
  rect(-W, y0 - 14, W * 3, H - y0 + 14, C.bg);
  quilt(12, y0, W - 24, ph);
  text(mode === 'hi' ? 'ぜんぶ出せた' : 'しまえました', W / 2, y0 + 46, 44, C.onHi, 'center', SANS, '800');
  if (mode === 'first') text('すきまなく全部しまうと、ふすまが閉まる', W / 2, y0 + 104, 25, C.onHi, 'center', SANS, '800');
  else text((mode === 'daily' ? 'この問 ' : '') + fmtTime(info.ms) + (info.hints ? '　ヒント' + info.hints + '回' : ''), W / 2, y0 + 100, 28, C.onHi, 'center', SANS, '800');
  notes.forEach((n, i) => text(n, W / 2, y0 + 138 + i * 32, 23, '#3b4a86', 'center'));
  const y = y0 + 150 + notes.length * 32;
  button(main, 40, y, W - 80, bh, afterClear, { primary: true, size: 27 });
  if (sub) button(sub, 40, y + bh + 10, W - 80, bh, toEnd, { size: 25 });
}

/** 結果の1行ずつが、たたんだふとん。押し入れからはみ出す */
function dailyRows(k) {
  const r = dailyResult;
  const rows = [
    { t: '今日の5問', h: 54 * k, cover: FUTON.cream, ink: FUTON.navy },
    { t: fmtTime(r.ms), h: 112 * k, cover: FUTON.red, ink: FUTON.cream },
    { t: r.hints ? 'ヒント' + r.hints + '回（+' + r.hints * 10 + '秒）' : 'ヒントなし', h: 54 * k, cover: FUTON.blue, ink: FUTON.deep },
  ];
  if (r.hardMs != null) rows.push({ t: '5問目 ' + fmtTime(r.hardMs), h: 54 * k, cover: FUTON.cream, ink: FUTON.navy });
  if (r.cmp) rows.push({ t: r.cmp, h: 54 * k, cover: FUTON.coral, ink: FUTON.deep });
  if (r.streak >= 2) rows.push({ t: r.streak + '日続けています', h: 54 * k, cover: FUTON.blue, ink: FUTON.deep });
  return rows;
}
function drawDailyDone() {
  rect(-W, 0, W * 3, H, C.bg);
  const r = dailyResult;
  const bh = TALL ? tapH() + 8 : 60;
  const by = H - bh - (TALL ? 12 : 24);
  const weekH = TALL ? 240 : 230;
  const miniH = TALL ? Math.max(110, Math.min(170, Math.round(H * 0.12))) : 92;
  const note = r.again ? (r.better ? '今日の記録を更新しました' : '今日の記録は前のままです') : r.streak < 2 ? '今日が1日目。あしたも来ると2日続きます' : '';
  const room = by - 24 - (note ? 32 : 0) - miniH - weekH - (TALL ? 42 : 24);
  const units = dailyRows(1).reduce((n, q) => n + q.h, 12);
  const k = Math.min(TALL ? 1.55 : 1.2, (room - 12) / units);
  const h = stuffed(0, 10, W, dailyRows(k), 216, TALL ? 12 : 0);
  const gap = (by - 24 - h - (note ? 32 : 0) - miniH - weekH) / 3;
  let y = 10 + h + 14 + gap;
  if (note) {
    text(note, W / 2, y + 12, TALL ? 24 : 18, C.ink, 'center', SANS, '800');
    y += 32;
  }
  drawMinis(TALL ? 16 : 60, y, TALL ? 568 : 480, miniH, TALL ? 8 : 12, TALL ? 20 : 15);
  y += miniH + gap;
  drawWeek(y, TALL);
  if (saveNote && performance.now() - saveNote.at < 4000) fitText(saveNote.text, W / 2, by - 26, TALL ? 22 : 18, C.onHi, C.hi);
  button('画像を保存', 30, by, 260, bh, saveImage, { size: TALL ? 26 : 21, side: -1 });
  button('はじめの画面へ', 310, by, 260, bh, () => (screen = 'title'), { primary: true, size: TALL ? 26 : 21 });
}
// しまい終わった5つの押し入れを、小さく横にならべる（x,y は左上、w は全体の幅、h は絵の高さ）
function drawMinis(x, y, w, h, gap, fs) {
  const lab = fs ? fs + 8 : 18; // 下の文字の分
  const n = dailyCodes.length;
  const slot = (w - gap * (n - 1)) / n;
  const base = y + h;
  for (let i = 0; i < n; i++) {
    const sn = dailySnaps[i];
    if (!sn) continue;
    const f = 3;
    const cell = Math.min((slot - f * 2) / sn.w, (h - lab - f * 2) / sn.h);
    const iw = cell * sn.w;
    const ih = cell * sn.h;
    const left = x + i * (slot + gap) + (slot - iw) / 2;
    const bottom = base - lab - f;
    rrect(left - f, bottom - ih - f, iw + f * 2, ih + f * 2, 4, FUTON.line);
    rect(left, bottom - ih, iw, ih, C.inside);
    for (const pl of sn.pieces) drawPiece(pl.shape, left + pl.x * cell, bottom - pl.y * cell, cell, PALETTE[pl.pid % PALETTE.length]);
    if (sn.hard) text('むずかしい', left + iw / 2, base - 6, fs || 14, C.ink, 'center', SANS, '800');
    else text((i + 1) + '問目', left + iw / 2, base - 6, fs || 14, C.sub, 'center', SANS, '800');
  }
}
// ページの「画像で送る」の絵（1280×800）。1問だけの回は、いましまった押し入れ。
// 今日の5問は、まだ解いていない人にも送るので、中は見せない。ふすまのあいだから、結果のふとんがはみ出す。
function photo() {
  const main = ctx;
  const cv = Object.assign(document.createElement('canvas'), { width: 1280, height: 800 });
  ctx = cv.getContext('2d');
  try {
    rect(0, 0, 1280, 800, C.bg);
    if (mode === 'daily') {
      const rows = dailyRows(1);
      const k = 730 / rows.reduce((n, q) => n + q.h, 0);
      stuffed(0, 29, 1280, dailyRows(k), 390, 12);
      return cv.toDataURL('image/jpeg', 0.88);
    }
    // 両わきに開いたふすま、まん中に、しまった荷物。右に、かかった時間のふとん
    const cell = Math.min(700 / P.w, 640 / P.h);
    const [iw, ih] = [cell * P.w, cell * P.h];
    const [x, y] = [60 + (720 - iw) / 2, 400 - ih / 2];
    rrect(x - 26, y - 26, iw + 52, ih + 52, 10, C.frame);
    ctx.strokeStyle = FUTON.line;
    ctx.lineWidth = 4;
    rrPath(x - 23, y - 23, iw + 46, ih + 46, 8);
    ctx.stroke();
    rect(x, y, iw, ih, C.inside);
    for (const pl of placed) {
      drawPiece(pl.shape, x + pl.x * cell, y + ih - pl.y * cell, cell, PALETTE[pl.pid % PALETTE.length]);
      hiLabel(pl.pid, pl.shape, x + pl.x * cell, y + ih - pl.y * cell, cell);
    }
    const words = [
      { t: 'しまえた', cover: FUTON.cream, ink: FUTON.navy },
      { t: fmtTime(elapsed), cover: FUTON.red, ink: FUTON.cream },
      { t: 'Lv.' + P.level, cover: FUTON.blue, ink: FUTON.deep },
    ];
    words.forEach((w, i) => {
      futon(846 + [6, 0, 10][i], 250 + i * 112, 380, 104, w.cover, i % 2 ? 1 : -1);
      ctx.font = '400 64px ' + ROCK;
      const tw = ctx.measureText(w.t).width;
      text(w.t, 1036 + [6, 0, 10][i], 304 + i * 112, tw > 300 ? (64 * 300) / tw : 64, w.ink, 'center', ROCK, '400');
    });
    return cv.toDataURL('image/jpeg', 0.88);
  } finally {
    ctx = main;
  }
}
// 結果を1まいの画像にして、共有か保存をする
async function saveImage() {
  if (!dailyResult) return;
  const main = ctx;
  try {
    const cv = document.createElement('canvas');
    cv.width = 1200;
    cv.height = 630;
    ctx = cv.getContext('2d');
    rect(0, 0, 1200, 630, C.bg);
    rrect(24, 24, 1152, 582, 14, C.card);
    const r = dailyResult;
    const md = r.date.slice(5).replace('-', '/').replace(/^0/, '');
    text('押し入れにしまう　今日の5問', 600, 84, 40, C.ink, 'center', SANS, '800');
    text(md, 600, 134, 26, C.sub, 'center', SANS, '800');
    futon(300, 158, 600, 104, FUTON.red);
    text(fmtTime(r.ms), 600, 212, 78, FUTON.cream, 'center', SANS, '800');
    text((r.hints ? 'ヒント ' + r.hints + ' 回（1回 +10秒をふくむ）' : 'ヒントなし') + (r.hardMs != null ? '　むずかしい5問目 ' + fmtTime(r.hardMs) : ''), 600, 296, 24, C.sub, 'center');
    drawMinis(80, 330, 1040, 190, 24);
    const url = new URL('../../games/oshiire/', location.href).href;
    text(url, 600, 568, 20, C.sub, 'center');
    const blob = await new Promise((res) => cv.toBlob(res, 'image/png'));
    if (!blob) throw new Error('blob');
    const name = 'oshiire-' + r.date + '.png';
    const file = new File([blob], name, { type: 'image/png' });
    ctx = main;
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try {
        await navigator.share({ files: [file], text: lastResult || '' });
      } catch (e) {
        if (e && e.name === 'AbortError') return; // とりやめた
        throw e;
      }
    } else {
      const u = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = u;
      a.download = name;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(u), 4000);
      saveNote = { text: '画像を保存しました', at: performance.now() };
    }
  } catch (e) {
    saveNote = { text: '画像を保存できませんでした', at: performance.now() };
  } finally {
    ctx = main;
  }
}
// 7日ぶんの棒グラフ（短いほど速い）
function drawWeek(y0, big) {
  const fs = big ? 20 : 15;
  text('この1週間', 60, y0 + 10, big ? 23 : 17, C.ink, 'left', SANS, '800');
  text('○ はヒントなし', 540, y0 + 10, big ? 20 : 14, C.sub, 'right');
  const days = [];
  for (let i = 6; i >= 0; i--) days.push(todayJST(-i));
  const vals = days.map((d) => (daily[d] ? daily[d].ms : null));
  const max = Math.max(60000, ...vals.filter((v) => v !== null));
  const bw = 56;
  const gap = (480 - bw * 7) / 6;
  const base = y0 + 190;
  rect(60, base, 480, 2, FUTON.line);
  days.forEach((d, i) => {
    const x = 60 + i * (bw + gap);
    const v = vals[i];
    const label = i === 6 ? '今日' : i === 5 ? 'きのう' : Number(d.slice(8)) + '日';
    text(label, x + bw / 2, base + 20, fs, i === 6 ? C.ink : C.sub, 'center', SANS, i === 6 ? '800' : '500');
    if (v === null) {
      text('—', x + bw / 2, base - 14, fs, C.sub, 'center');
      return;
    }
    const h = Math.max(6, (v / max) * 130);
    // 1枚1枚たたんで、つみ上げる
    const n = Math.max(1, Math.round(h / 15));
    for (let q = 0; q < n; q++) futon(x + (q % 2 ? 2 : -1), base - (q + 1) * (h / n) + 1, bw, h / n - 2, i === 6 ? FUTON.coral : q % 2 ? FUTON.cream : FUTON.blue, q % 2 ? 1 : -1);
    text(fmtClock(v), x + bw / 2, base - h - 14, fs, C.ink, 'center');
    // ヒントなしの日は、棒に丸い印
    if (!daily[d].hints) text('○', x + bw / 2, base + 20 + fs * 1.1, fs - 2, C.sub, 'center', SANS, '800');
  });
}

function toggleSound() {
  soundOn = !soundOn;
  save('sound', soundOn);
  renderTitle();
}

// ---- 遊び方 ----
const howBox = document.getElementById('how');
const howGo = document.getElementById('howGo');
function openHow() {
  howBox.hidden = false;
  howPicture();
  howGo.focus({ preventScroll: true });
}
/** 遊び方の絵: 落とす・回す・すきまなく。3つの小さな押し入れ */
function howPicture() {
  const main = ctx;
  ctx = document.getElementById('howPic').getContext('2d');
  ctx.setTransform(3, 0, 0, 3, 0, 0);
  ctx.clearRect(0, 0, 360, 134);
  const c = 34;
  const box = [[0, 0], [1, 0], [0, 1], [1, 1]];
  const bar = [[0, 0], [1, 0], [2, 0]];
  const up = [[0, 0], [0, 1]];
  const arrow = (list) => {
    ctx.strokeStyle = FUTON.coral;
    ctx.lineWidth = 5;
    ctx.lineCap = ctx.lineJoin = 'round';
    ctx.beginPath();
    list.forEach((q, i) => (q[2] ? ctx.moveTo(q[0], q[1]) : i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1])));
    ctx.stroke();
  };
  try {
    [0, 1, 2].forEach((i) => {
      const x = 5 + i * 122;
      const b = 124;
      rrect(x - 4, b - c * 3 - 4, c * 3 + 8, c * 3 + 8, 4, C.frame);
      rect(x, b - c * 3, c * 3, c * 3, C.inside);
      drawPiece(box, x, i ? b : b - c * 0.9, c, COVERS[0]);
      if (!i) arrow([[x + c, b - c * 2.3], [x + c, b - c * 0.55], [x + c - 9, b - c * 0.55 - 9, 1], [x + c, b - c * 0.55], [x + c + 9, b - c * 0.55 - 9]]);
      if (i === 1) drawPiece(up, x + c * 2, b - c * 0.7, c, COVERS[1]);
      if (i === 2) {
        drawPiece(up, x + c * 2, b, c, COVERS[1]);
        drawPiece(bar, x, b - c * 2, c, COVERS[2]);
      }
    });
    // 回す矢印
    const [x, y] = [127 + c * 1, 124 - c * 2.5];
    ctx.strokeStyle = FUTON.coral;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(x, y + 4, 13, 3.4, 6.1);
    ctx.stroke();
    arrow([[x + 5, y + 1], [x + 14, y + 2], [x + 16, y - 8]]);
  } finally {
    ctx = main;
  }
}
function closeHow() {
  howBox.hidden = true;
  if (document.activeElement) document.activeElement.blur();
}
howGo.addEventListener('click', closeHow);
document.getElementById('howTry').addEventListener('click', () => {
  closeHow();
  startFirst(toTitle);
});
howBox.addEventListener('click', (e) => {
  if (e.target === howBox) closeHow();
});
howBox.addEventListener('keydown', (e) => {
  e.stopPropagation();
  if (e.key === 'Escape') closeHow();
});
/** はじめての人には、読ませるかわりに、3つだけの小さな押し入れを先に。 */
function withRules(go) {
  let seen = bestLevel > 0 || endlessLevel > 1 || loadDays().length > 0 || Object.keys(daily).length > 0;
  try {
    seen = seen || localStorage.getItem('oshiire:rules') === '1';
    localStorage.setItem('oshiire:rules', '1');
  } catch (e) {}
  if (seen) go();
  else startFirst(go);
}

// ---- はじめの画面（HTML） ----
const app = document.getElementById('app');
const $ = (id) => document.getElementById(id);
let titleAt = -1000; // 出た直後の押し間違い（前の画面のボタンを押した指）は受けない
function renderTitle() {
  const t = daily[todayJST()];
  const st = streak();
  $('hiSub').textContent = hiLevel > 1 ? 'Lv.' + hiLevel + ' から' : '出す日がある荷物';
  $('dailySub').textContent = t ? '今日 ' + fmtTime(t.ms) : '毎日かわる5問';
  const cur = pace === 'keep' ? keepLevel : endlessLevel;
  $('endlessSub').textContent = pace === 'keep' ? 'レベル' + cur + 'のまま' : cur > 1 ? 'Lv.' + cur + ' から' : 'だんだん大きくなる';
  for (const b of $('paceSeg').children) b.setAttribute('aria-pressed', String(b.dataset.pace === pace));
  const choices = levelChoices();
  $('fromRow').hidden = choices.length < 2;
  $('fromSeg').innerHTML = choices
    .map((lv) => '<button data-lv="' + lv + '" aria-pressed="' + (lv === cur) + '" aria-label="レベル' + lv + (pace === 'keep' ? '' : 'から') + '">' + lv + '</button>')
    .join('');
  $('titleSound').setAttribute('aria-pressed', String(soundOn));
  $('titleSound').textContent = soundOn ? '音 入' : '音 切';
  $('streakLine').hidden = st < 1;
  $('streakLine').textContent = st >= 2 ? st + '日続けています' : st === 1 ? (t ? 'あしたも来ると2日続きます' : '今日やると2日続きます') : '';
}
function syncScreen() {
  if (app.dataset.screen === screen && titleAt !== -1000) return;
  app.dataset.screen = screen;
  if (screen === 'title') {
    titleAt = titleAt === -1000 ? -999 : performance.now();
    renderTitle();
  }
}
$('title').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b || performance.now() - titleAt < 300) return;
  if (b.id === 'goDaily') withRules(startDaily);
  else if (b.id === 'goEndless') withRules(beginEndless);
  else if (b.id === 'goHi') withRules(startHi);
  else if (b.id === 'goCode') openCode();
  else if (b.id === 'goHelp') openHow();
  else if (b.id === 'titleSound') toggleSound();
  else if (b.dataset.pace) {
    setPace(b.dataset.pace);
    renderTitle();
  } else if (b.dataset.lv) {
    const lv = Number(b.dataset.lv);
    if (pace === 'keep') {
      keepLevel = lv;
      save('keeplv', lv);
    } else {
      endlessLevel = lv;
      save('level', lv);
    }
    renderTitle();
  }
});

let last = performance.now();
function loop(now) {
  const dt = Math.min((now - last) / 1000, 0.1);
  last = now;
  if (running && screen === 'play' && !document.hidden) elapsed += dt * 1000;
  if (shake > 0) shake = Math.max(0, shake - dt);
  syncScreen();
  ui = [];
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = C.bg;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(scale, 0, 0, scale, offsetX, offsetY);
  if (screen === 'title') {
    // はじめの画面は HTML が出す
  } else if (screen === 'dailyDone') drawDailyDone();
  else if (screen === 'open') hiDrawOpen(now);
  else drawPlay(now);
  requestAnimationFrame(loop);
}

// ?p=7-3021 で、その番号の押し入れから始める
try {
  const q = new URLSearchParams(location.search).get('p');
  const c = q && G.parseCode(q);
  if (c) withRules(() => startCode(c.level, c.seed));
} catch (e) {}
syncScreen();
requestAnimationFrame(loop);
