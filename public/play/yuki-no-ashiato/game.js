// だれが先に通った？: 画面の動きと保存。問題は logic.js、絵は paint.js。
import { H, MAX_LEVEL, W, along, broken, dailyLevels, dailyPuzzle, endlessPuzzle, hash32, hintFor, lengthOf, mulberry32, params } from './logic.js';
import { NAMES, cardArt, freshSnow, ground, paintItem, paintYard, snowman, sprite, mitten } from './paint.js';
import { bootPrint } from './print.js';

const SLUG = 'yuki-no-ashiato';
const $ = (id) => document.getElementById(id);
const app = $('app');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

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
const jstYmd = () => new Date(Date.now() + 9 * 3600 * 1000).toISOString().slice(0, 10);
const shiftYmd = (ymd, n) => new Date(Date.parse(ymd + 'T00:00:00Z') + n * 86400e3).toISOString().slice(0, 10);
function loadDays() {
  const a = readJson(DAILY_KEY);
  if (!Array.isArray(a)) return [];
  return [...new Set(a.filter((x) => typeof x === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(x)))].sort().slice(-400);
}
// 1日休んでもつながる（src/lib/daily.ts と同じ数え方）
function currentStreak() {
  const set = new Set(loadDays());
  const today = jstYmd();
  let d = [0, -1, -2].map((n) => shiftYmd(today, n)).find((x) => set.has(x));
  let n = 0;
  while (d && set.has(d)) {
    n++;
    const prev = shiftYmd(d, -1);
    d = set.has(prev) ? prev : shiftYmd(d, -2);
  }
  return n;
}
const streakLine = (n) => (n >= 2 ? n + '日続けています' : '今日が1日目。あしたも来ると2日続きます');
// { date, done: [{ t: 秒, m: まちがい, h: ヒント }] }
function loadDaily(ymd) {
  const o = readJson(SLUG + ':daily');
  const done = o && o.date === ymd && Array.isArray(o.done) ? o.done.filter((r) => r && typeof r === 'object').slice(0, 3).map((r) => ({ t: r.t | 0, m: r.m | 0, h: r.h | 0 })) : [];
  return { done, finished: done.length >= 3 };
}
const loadBest = () => clamp(parseInt(lsGet(SLUG + ':best') || '0', 10) || 0, 0, 9999);
function publishRecord() {
  const best = loadBest();
  const days = loadDays().length;
  let label = best ? 'さいこう Lv.' + best : days ? '今日の問題を' + days + '日' : '';
  if (!label) return;
  const st = currentStreak();
  if (st >= 2) label += '・' + st + '日続けています';
  lsSet('arcade:record:' + SLUG, JSON.stringify({ label: label.slice(0, 40), updatedAt: Date.now() }));
}
/** 送る絵: いちばんあとに解いた庭と、混ぜたカード。順番は書かないので、もらった人も解ける。 */
function photo() {
  const { c, ctx } = yardCanvas(1);
  c.width = 1280;
  c.height = 800;
  ctx.fillStyle = '#4f7cb4';
  ctx.fillRect(0, 0, 1280, 800);
  ctx.drawImage(cur.art, 24, 24, (752 * W) / H, 752);
  const left = 48 + (752 * W) / H;
  const ids = cur.puzzle.cards;
  const cols = 2;
  const rows = Math.ceil(ids.length / cols);
  const [w, h] = [(1256 - left - 16) / cols, (752 - 16 * (rows - 1)) / rows];
  ids.forEach((id, i) => {
    ctx.save();
    ctx.translate(left + (i % cols) * (w + 16), 24 + Math.floor(i / cols) * (h + 16));
    ctx.beginPath();
    ctx.roundRect(0, 0, w, h, 18);
    ctx.clip();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, w, h);
    const art = h - 52;
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, w, art);
    ctx.clip();
    const k = art / 38;
    ctx.scale(k, k);
    cardArt(ctx, id, w / k, 38);
    ctx.restore();
    ctx.fillStyle = '#1f4478';
    ctx.font = "900 33px Maru, 'Hiragino Maru Gothic ProN', sans-serif";
    ctx.textAlign = 'center';
    ctx.fillText(NAMES[id], w / 2, h - 15);
    ctx.restore();
  });
  return c.toDataURL('image/jpeg', 0.85);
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
const fmtClock = (sec) => Math.floor(sec / 60) + ':' + String(Math.floor(sec) % 60).padStart(2, '0');

// ---------- 音（その場で作る） ----------
let actx = null;
let soundOn = lsGet(SLUG + ':sound') !== 'off';
function wake() {
  if (!soundOn) return;
  try {
    actx ||= new (window.AudioContext || window.webkitAudioContext)();
    if (actx.state === 'suspended') actx.resume();
  } catch (e) {
    actx = null;
  }
}
function tone(freq, dur, vol, delay = 0, type = 'sine') {
  if (!soundOn || !actx) return;
  try {
    const t = actx.currentTime + delay;
    const o = actx.createOscillator();
    const g = actx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(actx.destination);
    o.start(t);
    o.stop(t + dur + 0.02);
  } catch (e) {}
}
/** 雪をふむ音: 短い雑音。 */
function crunch(vol, low) {
  if (!soundOn || !actx) return;
  try {
    const n = Math.floor(actx.sampleRate * 0.07);
    const buf = actx.createBuffer(1, n, actx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 2 * (Math.random() < 0.4 ? 1 : 0.35);
    const s = actx.createBufferSource();
    const f = actx.createBiquadFilter();
    const g = actx.createGain();
    s.buffer = buf;
    f.type = 'bandpass';
    f.frequency.value = low;
    f.Q.value = 0.8;
    g.gain.value = vol;
    s.connect(f).connect(g).connect(actx.destination);
    s.start();
  } catch (e) {}
}
const sfx = {
  put: () => crunch(0.35, 1800),
  off: () => crunch(0.2, 900),
  bad: () => [220, 185].forEach((f, i) => tone(f, 0.2, 0.08, i * 0.13, 'triangle')),
  good: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.5, 0.06, i * 0.1)),
};

// ---------- 庭の絵 ----------
/** 細かく描いておいた庭。むしめがねは、これを大きくして見せる。 */
function yardCanvas(scale) {
  const c = document.createElement('canvas');
  c.width = W * scale;
  c.height = H * scale;
  const ctx = c.getContext('2d');
  ctx.scale(scale, scale);
  return { c, ctx };
}
/** 朝のできごとを、はじめから見せる。draw() のたびに時間 t の庭を返す。 */
function replayOf(puzzle, scale, pace) {
  const under = yardCanvas(scale);
  ground(under.ctx, puzzle);
  const live = yardCanvas(scale);
  const spans = [];
  let at = 0.3;
  for (const id of puzzle.order) {
    const w = puzzle.walkers[id];
    const dur = w ? pace * (0.75 + lengthOf(w.path) / 900) : pace * 1.1;
    spans.push({ id, from: at, dur });
    at += dur * (w ? 0.93 : 1.05);
  }
  let done = 0;
  return {
    length: at + 0.5,
    now: (t) => spans.findLast((s) => t >= s.from)?.id,
    draw(t) {
      while (done < spans.length && t >= spans[done].from + spans[done].dur) {
        paintItem(under.ctx, puzzle, spans[done].id);
        if (spans[done].id === 'yuki' && puzzle.man && puzzle.order.indexOf('daruma') < puzzle.order.indexOf('yuki')) snowman(under.ctx, puzzle.man[0], puzzle.man[1], 1, true);
        done++;
      }
      live.ctx.drawImage(under.c, 0, 0, W, H);
      for (const s of spans.slice(done)) {
        if (t < s.from) break;
        const k = clamp((t - s.from) / s.dur, 0, 1);
        const w = puzzle.walkers[s.id];
        if (w) {
          const len = lengthOf(w.path);
          paintItem(live.ctx, puzzle, s.id, len * k);
          const p = along(w.path, len * k);
          sprite(live.ctx, s.id, p.x, p.y, Math.cos(p.turn) >= 0 ? 1 : -1, t);
        } else if (s.id === 'daruma') snowman(live.ctx, puzzle.man[0], puzzle.man[1], Math.max(0.05, k), false);
        else if (s.id === 'tebukuro') mitten(live.ctx, puzzle.glove.x, puzzle.glove.y, puzzle.glove.turn + (1 - Math.min(1, k * 2)) * 2.4, 1 + (1 - Math.min(1, k * 2)) * 0.5, (1 - Math.min(1, k * 2) ** 2) * 90);
        else {
          freshSnow(live.ctx, puzzle.seed, k);
          const rnd = mulberry32(9);
          live.ctx.fillStyle = '#ffffff';
          live.ctx.strokeStyle = 'rgba(120,145,190,0.55)';
          live.ctx.lineWidth = 0.7;
          for (let i = 0; i < 80; i++) {
            const y = ((rnd() * H + t * (90 + rnd() * 70)) % (H + 20)) - 10;
            live.ctx.beginPath();
            live.ctx.arc(rnd() * W + Math.sin(t * 2 + i) * 6, y, 2 + rnd() * 2, 0, Math.PI * 2);
            live.ctx.fill();
            live.ctx.stroke();
          }
        }
      }
      return live.c;
    },
  };
}

// ---------- 状態 ----------
let pace = lsGet(SLUG + ':pace') === 'keep' ? 'keep' : 'up';
let startLv = 0; // 0 はまだ自分で選んでいない
let game = null;
let cur = null;
let loupe = null; // { x, y, lift: 指でさわっている }
let anim = 0;
const yard = $('yard');
const yctx = yard.getContext('2d');
let yscale = 1; // 庭の1が画面の何 px か
const dpr = () => Math.min(3, window.devicePixelRatio || 1);

// ---------- はじめの画面 ----------
function levelChoices() {
  const best = Math.min(loadBest(), MAX_LEVEL);
  return [...new Set([1, 3, 5, 7, 9].filter((n) => n === 1 || n <= best).concat(best || 1))];
}
function chosenLevel() {
  const opts = levelChoices();
  return opts.includes(startLv) ? startLv : opts[opts.length - 1];
}
function renderTitle() {
  const d = loadDaily(jstYmd());
  $('dailySub').textContent = d.finished ? '今日は済み' : d.done.length ? 'つづきから・' + (d.done.length + 1) + '問目' : '3問・だれでも同じ問題';
  $('goDaily').classList.toggle('main', !d.finished);
  $('goEndless').classList.toggle('main', d.finished);
  const best = loadBest();
  $('endlessSub').textContent = pace === 'keep' ? 'Lv.' + chosenLevel() + ' のまま続く' : best ? 'さいこう Lv.' + best : '通るものが増えていく';
  for (const b of $('paceSeg').children) b.setAttribute('aria-pressed', String(b.dataset.pace === pace));
  const opts = levelChoices();
  $('fromRow').hidden = opts.length < 2;
  $('fromSeg').innerHTML = opts.map((n) => `<button data-lv="${n}" aria-pressed="${n === chosenLevel()}" aria-label="レベル${n}から">${n}</button>`).join('');
  const st = currentStreak();
  $('streakLine').hidden = !st;
  $('streakLine').textContent = st >= 2 ? st + '日続けています' : d.finished ? '今日が1日目' : 'きのうで1日目';
}
function goTitle() {
  closeSheet();
  cancelAnimationFrame(anim);
  game = cur = loupe = null;
  app.dataset.screen = 'title';
  renderTitle();
}

// ---------- 遊びはじめ ----------
function startDaily() {
  wake();
  const date = jstYmd();
  const d = loadDaily(date);
  game = { mode: 'daily', date, idx: d.finished ? 0 : d.done.length, results: d.finished ? [] : d.done, replay: d.finished };
  begin(dailyPuzzle(date, game.idx));
}
// レベルを上げていくときは、まちがいとヒントを合わせて3回まで。前は何回でも出せて、見ずに「決まり」を押すだけで進めた
const CHANCES = 3;
function startEndless() {
  wake();
  game = { mode: 'endless', keep: pace === 'keep', base: hash32((Date.now() / 1000) | 0), level: chosenLevel(), cleared: 0, left: pace === 'keep' ? Infinity : CHANCES };
  begin(endlessPuzzle(game.base, game.level, 0));
}
function next() {
  const g = game;
  if (g.mode === 'daily') return begin(dailyPuzzle(g.date, ++g.idx));
  const p = coming();
  g.ready = null;
  if (!g.keep) g.level++;
  begin(p);
}
/** 次の問題。上のレベルは作るのに時間がかかるので、結果を読んでいるあいだに作っておく。 */
function coming() {
  const g = game;
  g.ready ||= endlessPuzzle(g.base, g.level + (g.keep ? 0 : 1), g.cleared);
  return g.ready;
}
function begin(puzzle) {
  closeSheet();
  cancelAnimationFrame(anim);
  loupe = null;
  const { c, ctx } = yardCanvas(3);
  paintYard(ctx, puzzle);
  cur = { puzzle, art: c, order: puzzle.cards.slice(), set: 0, ms: 0, miss: 0, hints: 0, ring: null, done: false };
  const n = puzzle.order.length;
  const lv = game.mode === 'daily' ? dailyLevels(game.date)[game.idx] : game.level;
  if (game.mode === 'daily') {
    const [, m, d] = game.date.split('-').map(Number);
    $('modeLabel').textContent = `今日の問題 ${game.idx + 1}/3`;
    $('subLabel').textContent = `${m}月${d}日・${n}枚`;
  } else {
    $('modeLabel').textContent = 'レベル' + game.level;
    $('subLabel').textContent = game.keep ? `${game.cleared + 1}問目・${n}枚` : `まちがえるのは、あと${game.left}回`;
  }
  const p = params(lv);
  say(
    p.back ? '同じ足あとが2本、行きと帰りです。\nつま先が縁側を向くほうが帰り' : p.glove ? (p.snow ? '手ぶくろが落ちて、雪もふりました。\n手ぶくろの下と上の足あとを見てみてください' : '手ぶくろが落ちています。下になった足あとと、\n上からふんだ足あとをさがしてください') : p.snow && p.man ? 'とちゅうで雪だるまができて、雪もふりました' : p.snow ? 'とちゅうで、雪がもう一度ふりました。前の足あとは、うすくなっています' : p.man ? '雪だるまは、いつできたのでしょう。足あとと同じように順番に入れます' : '庭にさわると、大きく見える。\nカードは通った順に押す',
  );
  app.dataset.screen = 'play';
  buildCards();
  layout();
}
function say(text, warn) {
  $('info').textContent = text;
  $('info').classList.toggle('warn', !!warn);
}

// ---------- 庭をかく ----------
function layout() {
  if (!cur) return;
  const wrap = $('yardwrap');
  const s = Math.min((wrap.clientWidth - 16) / W, (wrap.clientHeight - 4) / H);
  if (s <= 0) return;
  yscale = s;
  yard.style.width = W * s + 'px';
  yard.style.height = H * s + 'px';
  yard.width = Math.round(W * s * dpr());
  yard.height = Math.round(H * s * dpr());
  drawCards();
  draw();
}
function draw(art = cur && cur.art) {
  if (!cur) return;
  const k = yscale * dpr();
  yctx.setTransform(k, 0, 0, k, 0, 0);
  yctx.imageSmoothingQuality = 'high';
  yctx.drawImage(art, 0, 0, W, H);
  if (cur.ring) circle(cur.ring.x, cur.ring.y, 25);
  if (loupe && !cur.done) drawLoupe();
}
function circle(x, y, r) {
  for (const [w, c] of [[7, 'rgba(255,255,255,0.95)'], [3.6, '#d2281a']]) {
    yctx.lineWidth = w;
    yctx.strokeStyle = c;
    yctx.beginPath();
    yctx.arc(x, y, r, 0, Math.PI * 2);
    yctx.stroke();
  }
}
function drawLoupe() {
  const zoom = 2.5;
  const r = Math.min(82, 86 / yscale);
  const { x, y } = loupe;
  // 指のときは、指でかくれない上（上がせまければ横）に出す
  let [cx, cy] = [x, y];
  if (loupe.lift) {
    cy = y - r - 44 / yscale;
    if (cy < r * 0.62) {
      cy = Math.max(r + 4, y);
      cx = x < W / 2 ? x + r + 44 / yscale : x - r - 44 / yscale;
    }
    cx = clamp(cx, r * 0.8, W - r * 0.8);
  }
  yctx.save();
  yctx.beginPath();
  yctx.arc(cx, cy, r, 0, Math.PI * 2);
  yctx.fillStyle = '#eef3fa';
  yctx.fill();
  yctx.save();
  yctx.clip();
  const q = r / zoom;
  yctx.drawImage(cur.art, (x - q) * 3, (y - q) * 3, q * 6, q * 6, cx - r, cy - r, r * 2, r * 2);
  yctx.restore();
  yctx.lineWidth = 5;
  yctx.strokeStyle = '#1f4478';
  yctx.stroke();
  yctx.restore();
  if (loupe.lift) {
    yctx.fillStyle = '#1f4478';
    yctx.beginPath();
    yctx.arc(x, y, 3, 0, Math.PI * 2);
    yctx.fill();
  }
}
function lookAt(e) {
  if (!cur || cur.done) return;
  const b = yard.getBoundingClientRect();
  loupe = { x: clamp((e.clientX - b.left) / yscale, 0, W), y: clamp((e.clientY - b.top) / yscale, 0, H), lift: e.pointerType !== 'mouse' };
  draw();
}
let touchedAt = 0;
let tapped = false;
yard.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  wake();
  if (cur && cur.done) return skip();
  try {
    yard.setPointerCapture(e.pointerId);
  } catch (err) {}
  touchedAt = performance.now();
  tapped = false;
  lookAt(e);
});
yard.addEventListener('pointermove', (e) => {
  if (e.pointerType === 'mouse' || e.buttons) lookAt(e);
});
for (const type of ['pointerup', 'pointercancel', 'pointerleave'])
  yard.addEventListener(type, (e) => {
    if (type === 'pointerup' && e.pointerType === 'mouse') return;
    // 軽く押しただけなら、つぎに触るまで出しておく（押したのに何も出ない、と言われた）
    if (e.pointerType !== 'mouse') {
      if (type === 'pointerup') tapped = performance.now() - touchedAt < 350;
      if (tapped) return;
    }
    loupe = null;
    draw();
  });

// ---------- カード ----------
const cardsBox = $('cards');
function buildCards() {
  cardsBox.innerHTML = '';
  const n = cur.order.length;
  cardsBox.style.gridTemplateColumns = `repeat(${n > 8 ? 5 : Math.ceil(n / 2) < 4 ? Math.max(3, Math.ceil(n / 2)) : 4}, 1fr)`;
  if (n === 4) cardsBox.style.gridTemplateColumns = 'repeat(4, 1fr)';
  for (const id of cur.puzzle.cards) {
    const b = document.createElement('button');
    b.className = 'card';
    b.dataset.id = id;
    b.innerHTML = '<canvas></canvas><span>' + NAMES[id] + '</span>';
    cardsBox.append(b);
  }
  renderCards();
}
function drawCards() {
  for (const b of cardsBox.children) {
    const c = b.firstChild;
    const [w, h] = [c.clientWidth, c.clientHeight];
    if (!w) continue;
    c.width = w * dpr();
    c.height = h * dpr();
    const ctx = c.getContext('2d');
    const k = h / 34;
    ctx.scale(dpr() * k, dpr() * k);
    cardArt(ctx, b.dataset.id, w / k, h / k);
  }
}
const cardOf = (id) => [...cardsBox.children].find((b) => b.dataset.id === id);
function renderCards() {
  const before = new Map([...cardsBox.children].map((b) => [b, [b.offsetLeft, b.offsetTop]]));
  const focus = document.activeElement;
  cur.order.forEach((id, i) => {
    const b = cardOf(id);
    cardsBox.append(b);
    const on = i < cur.set;
    b.classList.toggle('set', on);
    b.setAttribute('aria-label', NAMES[id] + (on ? '、' + (i + 1) + '番め。押すとはずれる' : '、まだ。押すと' + (cur.set + 1) + '番めになる'));
    b.querySelector('i')?.remove();
    if (on) b.insertAdjacentHTML('beforeend', '<i>' + (i + 1) + '</i>');
  });
  if (focus && cardsBox.contains(focus)) focus.focus({ preventScroll: true });
  if (!calm)
    for (const [b, [x, y]] of before) {
      const [dx, dy] = [x - b.offsetLeft, y - b.offsetTop];
      if (!dx && !dy) continue;
      b.style.transition = 'none';
      b.style.transform = `translate(${dx}px,${dy}px)`;
      b.getBoundingClientRect();
      b.style.transition = b.style.transform = '';
    }
  const left = cur.order.length - cur.set;
  $('btnGo').disabled = left > 0;
  $('btnGo').textContent = cur.done ? 'とばす' : left ? 'あと' + left + '枚' : 'この順で決まり';
  $('btnClear').disabled = !cur.set || cur.done;
  $('btnHint').disabled = cur.done;
}
function touched() {
  cur.ring = null;
  $('info').classList.remove('warn');
  renderCards();
  draw();
}
function toggleCard(id) {
  if (!cur || cur.done) return;
  const i = cur.order.indexOf(id);
  cur.order.splice(i, 1);
  if (i < cur.set) {
    cur.set--;
    cur.order.splice(cur.set, 0, id);
    sfx.off();
  } else {
    cur.order.splice(cur.set, 0, id);
    cur.set++;
    sfx.put();
  }
  touched();
}
/** カードを to 番目へ。番号のついた所に入れたら番号がつく。 */
function moveCard(id, to) {
  if (!cur || cur.done) return;
  const from = cur.order.indexOf(id);
  const had = from < cur.set;
  cur.order.splice(from, 1);
  const set = cur.set - (had ? 1 : 0);
  cur.order.splice(to, 0, id);
  cur.set = set + (to < set || (had && to === set) || (!had && to === set) ? 1 : 0);
  sfx.put();
  touched();
}
let drag = null;
cardsBox.addEventListener('pointerdown', (e) => {
  const b = e.target.closest('.card');
  if (!b || !cur || cur.done) return;
  wake();
  drag = { b, id: b.dataset.id, x: e.clientX, y: e.clientY, moved: false, pid: e.pointerId };
});
window.addEventListener('pointermove', (e) => {
  if (!drag || e.pointerId !== drag.pid) return;
  const [dx, dy] = [e.clientX - drag.x, e.clientY - drag.y];
  if (!drag.moved && Math.hypot(dx, dy) < 9) return;
  drag.moved = true;
  drag.b.classList.add('drag');
  drag.b.style.transform = `translate(${dx}px,${dy}px) scale(1.06)`;
});
let swallow = false; // 動かし終えたあとの click を1回だけ無視する
window.addEventListener('pointerup', (e) => {
  if (!drag || e.pointerId !== drag.pid) return;
  const d = drag;
  drag = null;
  if (!d.moved) return;
  swallow = true;
  setTimeout(() => (swallow = false), 60);
  d.b.classList.remove('drag');
  d.b.style.transform = '';
  // いちばん近いカードの場所へ
  let to = 0;
  let best = Infinity;
  [...cardsBox.children].forEach((c, i) => {
    const q = cardsBox.getBoundingClientRect();
    const g = Math.hypot(q.left + c.offsetLeft - cardsBox.offsetLeft + c.offsetWidth / 2 - e.clientX, q.top + c.offsetTop - cardsBox.offsetTop + c.offsetHeight / 2 - e.clientY);
    if (g < best) [best, to] = [g, i];
  });
  if (cur && best < 90) moveCard(d.id, to);
});
window.addEventListener('pointercancel', () => {
  if (drag) {
    drag.b.classList.remove('drag');
    drag.b.style.transform = '';
  }
  drag = null;
});
cardsBox.addEventListener('click', (e) => {
  const b = e.target.closest('.card');
  if (b && !swallow) toggleCard(b.dataset.id);
});

// ---------- 答え合わせ ----------
const LOOK = {
  cross: '丸のところで、どちらの足あとが上にあるか、見てみてください',
  under: '雪だるまの下に入りこんでいる足あとがあります',
  round: '雪だるまをよけて歩いた足あとがあります',
  faint: 'ここには上から雪がつもっています',
  clear: 'ここには雪がつもっていません',
  on: '手ぶくろは、この足あとの上に落ちています',
  stepped: '手ぶくろを上からふんだ足あとがあります',
};
function point(c, lead) {
  cur.ring = { x: c.x, y: c.y };
  say(lead + LOOK[c.kind], !!lead);
  draw();
}
function decide() {
  if (cur && cur.done) return skip();
  if (!cur || cur.set < cur.order.length) return;
  const bad = broken(cur.puzzle, cur.order);
  if (bad.length) {
    cur.miss++;
    sfx.bad();
    if (spend()) return;
    const at = (x) => cur.order.indexOf(x);
    const first = bad.reduce((a, b) => (Math.min(at(b.before), at(b.after)) < Math.min(at(a.before), at(a.after)) ? b : a));
    return point(first, 'まだ合いません。');
  }
  solve();
}
/** 残りの回数を1つ使う。なくなったら、本当の順番を見せて終わり（true）。 */
function spend() {
  if (game.mode !== 'endless' || game.keep) return false;
  game.left--;
  $('subLabel').textContent = `まちがえるのは、あと${game.left}回`;
  if (game.left > 0) return false;
  cur.done = true;
  loupe = null;
  renderCards();
  const g = game;
  if (g.cleared) postResult(`だれが先に通った？ レベル${g.level}まで\n${g.cleared}問、順番を当てました`);
  show(
    `<h2 id="sheetTitle">レベル${g.level}でおしまい</h2><p>3回を使いきりました。ほんとうはこの順。</p>${logList()}<p class="strong">${g.cleared ? g.cleared + '問、順番を当てました' : 'はじめの1問でした'}</p>` +
      `<div class="btns"><button class="primary" data-act="again">もう一度</button><button data-act="title">タイトルへ</button></div>`,
    { again: startEndless, title: goTitle },
  );
  logArt();
  return true;
}
function hint() {
  if (!cur || cur.done) return;
  const c = hintFor(cur.puzzle, cur.order.slice(0, cur.set));
  if (!c) return say('いまの順でだいじょうぶです。「この順で決まり」を押してください');
  if (game.left === 1) return say('ヒントは1回ぶん使います。\nあと1回なので、もう使えません');
  // 回数がへることは、へる前に言う
  if (game.mode === 'endless' && !game.keep && !cur.warned) {
    cur.warned = true;
    return say('ヒントは、まちがえていい回数を1回ぶん使います。\nもう1回おすと、出します');
  }
  cur.warned = false;
  cur.hints++;
  spend();
  point(c, '');
}
/** 通った時刻を、問題ごとに決めて書く。 */
function morning(puzzle) {
  const rnd = mulberry32(puzzle.seed ^ 0x33);
  let m = 5 * 60 + Math.floor(rnd() * 20);
  return puzzle.order.map((id) => {
    const line = [fmtClock(m), NAMES[id]];
    m += 6 + Math.floor(rnd() * 19);
    return line;
  });
}
let finish = null;
function skip() {
  if (finish) finish();
}
function solve() {
  const g = game;
  cur.done = true;
  cur.ring = loupe = null;
  const r = { t: Math.round(cur.ms / 1000), m: cur.miss, h: cur.hints };
  if (g.mode === 'daily') {
    g.results = [...g.results, r];
    if (!g.replay) {
      lsSet(SLUG + ':daily', JSON.stringify({ date: g.date, done: g.results }));
      if (g.results.length >= 3) lsSet(DAILY_KEY, JSON.stringify([...new Set([...loadDays(), g.date])].sort().slice(-400)));
    }
  } else {
    g.cleared++;
    if (g.level > loadBest()) lsSet(SLUG + ':best', String(g.level));
    postResult(`だれが先に通った？ Lv.${g.level}${g.keep ? 'のまま' : 'まで'}\n${g.cleared}問、順番を当てました`);
  }
  publishRecord();
  renderCards();
  sfx.good();
  say('当たり。この朝、こうでした');
  const run = replayOf(cur.puzzle, Math.min(3, yscale * dpr()), 1.25);
  const mine = cur;
  const began = performance.now();
  let seen = null;
  let steps = 0;
  finish = () => {
    finish = null;
    cancelAnimationFrame(anim);
    if (cur !== mine) return;
    draw();
    showSolved(r);
  };
  if (calm) return void setTimeout(() => finish && finish(), 700);
  const frame = (now) => {
    if (cur !== mine || !finish) return;
    const t = (now - began) / 1000 - 0.6;
    if (t >= 0) {
      draw(run.draw(t));
      const id = run.now(t);
      if (id !== seen) {
        seen = id;
        const i = cur.puzzle.order.indexOf(id);
        if (i >= 0) say(morning(cur.puzzle)[i].join('　'));
      }
      if (seen && Math.floor(t * 5) !== steps) {
        steps = Math.floor(t * 5);
        if (seen === 'nagagutsu' || seen === 'kodomo' || seen === 'geta' || seen === 'inu') crunch(0.16, 1300);
      }
    }
    if (t < run.length) anim = requestAnimationFrame(frame);
    else finish();
  };
  anim = requestAnimationFrame(frame);
}

// ---------- 紙 ----------
const sheet = $('sheet');
const card = $('sheetCard');
let sheetOpen = false;
let openedAt = 0;
function closeSheet() {
  sheetOpen = false;
  sheet.hidden = true;
  card.innerHTML = '';
  $('title').inert = $('play').inert = false;
}
function show(html, acts, page) {
  card.innerHTML = html;
  sheet.classList.toggle('page', !!page);
  sheet.hidden = false;
  card.scrollTop = 0;
  sheetOpen = true;
  openedAt = performance.now();
  $('title').inert = $('play').inert = true;
  for (const b of card.querySelectorAll('[data-act]'))
    b.addEventListener('click', () => {
      if (performance.now() - openedAt > 300) acts[b.dataset.act]();
    });
  (card.querySelector('.primary') || card.querySelector('button')).focus({ preventScroll: true });
}
const scoreLine = (r) => fmtClock(r.t) + '・' + (r.m ? 'まちがい' + r.m + '回' : '一度で正解') + (r.h ? '・ヒント' + r.h + '回' : '');
const logList = () => `<ol class="log" style="--n:${Math.ceil(cur.puzzle.order.length / 2)}">` + morning(cur.puzzle).map(([t, n]) => `<li><canvas></canvas><span><b>${t}</b>${n}</span></li>`).join('') + '</ol>';
/** 通った順の行に、その足あとの絵を入れる */
function logArt() {
  [...card.querySelectorAll('.log canvas')].forEach((c, i) => {
    Object.assign(c, { width: 58 * dpr(), height: 34 * dpr() });
    const ctx = c.getContext('2d');
    ctx.scale(dpr(), dpr());
    cardArt(ctx, cur.puzzle.order[i], 58, 34);
  });
}
function showSolved(r) {
  const g = game;
  if (g.mode === 'daily' && g.results.length >= 3) return dailyDone();
  const more = g.mode === 'daily' ? '次の問題へ' : g.keep ? '次の問題へ' : 'レベル' + (g.level + 1) + 'へ';
  show(
    `<h2 id="sheetTitle">通った順</h2>${logList()}<p class="strong">${scoreLine(r)}</p>` +
      `<div class="btns">${g.mode === 'daily' ? '' : '<button data-act="title">やめる</button>'}<button class="primary" data-act="next">${more}</button></div>`,
    { next, title: goTitle },
  );
  logArt();
  if (g.mode === 'endless') setTimeout(() => game === g && coming(), 400);
}
function dailyDone() {
  const g = game;
  const rec = g.replay ? loadDaily(g.date).done : g.results;
  const sum = (key) => rec.reduce((a, r) => a + r[key], 0);
  const [, m, d] = g.date.split('-').map(Number);
  const st = currentStreak();
  postResult(`だれが先に通った？ ${m}/${d}\n${rec.map((r) => (r.m || r.h ? '○' : '◎')).join('')} ${fmtClock(sum('t'))}（◎は一度で正解）` + (st >= 2 ? `\n${st}日続けています` : ''), { date: g.date, value: sum('t'), unit: '秒', hints: sum('h') });
  const line = g.results.map((r, i) => `${i + 1}問目 ${fmtClock(r.t)} ${r.m || r.h ? '○' : '◎'}`).join('、');
  show(
    `<canvas role="img" aria-label="${line}"></canvas><h2 id="sheetTitle">今日の3問、解けました</h2><div class="boot"></div>` +
      `<p class="strong">${g.replay ? '記録は最初に解いたときのまま' : streakLine(st)}</p><p>◎ 一度で正解　○ まちがいかヒントあり</p>` +
      `<div class="btns"><button data-act="title">はじめの画面へ</button><button class="primary" data-act="endless">どんどん遊ぶ</button></div>`,
    { endless: startEndless, title: goTitle },
    true,
  );
  stamp();
  if (document.fonts) document.fonts.load("900 40px Maru", '今日の3問0').then(stamp, () => {});
}
/** 結果の画面の雪に、長ぐつのあとをつける */
function stamp() {
  const c = card.querySelector('.boot') && card.querySelector('canvas');
  if (!c || !c.clientWidth) return;
  const k = Math.min(2, dpr(), 1500 / Math.max(c.clientWidth, c.clientHeight));
  Object.assign(c, { width: Math.round(c.clientWidth * k), height: Math.round(c.clientHeight * k) });
  const b = card.querySelector('.boot').getBoundingClientRect();
  bootPrint(c, { x: b.left * k, y: b.top * k, w: b.width * k, h: b.height * k }, '今日の3問', game.results.map((r) => ({ mark: r.m || r.h ? 1 : 2, text: fmtClock(r.t) })));
}
function help() {
  show(
    '<h2 id="sheetTitle">遊び方</h2><ul class="words">' +
      '<li>足あとが重なったら、<b>上にあるほうがあと</b>。庭にさわると、大きく見える。</li>' +
      '<li>カードを<b>通った順</b>に押す。もう一度押すとはずれ、横に動かすと入れかわる。</li>' +
      '<li><b>雪がふった</b>　うすい足あとはふる前。はっきりしていれば、ふったあと。</li>' +
      '<li><b>雪だるま</b>　下にもぐった足あとはできる前。よけていれば、できたあと。</li>' +
      '<li><b>手ぶくろ</b>　下になった足あとは落ちる前。ふんでいれば、落ちたあと。</li>' +
      '<li><b>行きと帰り</b>　つま先が縁側を向くほうが帰り。</li>' +
      '<li class="keys">キー: 矢印 むしめがね、Tab と Enter カード、[ ] 前後へ、H ヒント、M 音</li>' +
      '</ul><div class="btns"><button class="primary" data-act="ok">とじる</button></div>',
    { ok: closeSheet },
  );
}

// ---------- ボタンとキーボード ----------
function renderSound() {
  $('btnSound').classList.toggle('muted', !soundOn);
  $('btnSound').setAttribute('aria-label', soundOn ? '音を消す' : '音を出す');
}
function toggleSound() {
  soundOn = !soundOn;
  lsSet(SLUG + ':sound', soundOn ? 'on' : 'off');
  renderSound();
  wake();
  sfx.put();
}
function clearAll() {
  if (!cur || cur.done) return;
  cur.set = 0;
  sfx.off();
  touched();
}
$('goDaily').addEventListener('click', startDaily);
$('goEndless').addEventListener('click', startEndless);
$('btnHome').addEventListener('click', goTitle);
$('btnHelp').addEventListener('click', help);
$('goHelp').addEventListener('click', help);
$('btnSound').addEventListener('click', toggleSound);
$('btnHint').addEventListener('click', hint);
$('btnClear').addEventListener('click', clearAll);
$('btnGo').addEventListener('click', decide);
$('paceSeg').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  pace = b.dataset.pace;
  lsSet(SLUG + ':pace', pace);
  renderTitle();
});
$('fromSeg').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  startLv = +b.dataset.lv;
  renderTitle();
  $('fromSeg').querySelector('[aria-pressed="true"]')?.focus();
});
window.addEventListener('keydown', (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  const arrow = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
  if (arrow || (e.key === ' ' && !e.target.closest?.('button'))) e.preventDefault();
  if (sheetOpen) {
    if (e.key === 'Escape' && card.querySelector('[data-act="ok"]')) closeSheet();
    return;
  }
  if (app.dataset.screen !== 'play' || !cur) return;
  const focused = e.target.closest?.('.card');
  if (cur.done) {
    if (e.key === ' ' || e.key === 'Enter') skip();
  } else if (arrow) {
    const at = loupe || { x: W / 2, y: H / 2 };
    loupe = { x: clamp(at.x + arrow[0] * 12, 0, W), y: clamp(at.y + arrow[1] * 12, 0, H), lift: false };
    draw();
  } else if (focused && (e.key === '[' || e.key === ']')) {
    const i = cur.order.indexOf(focused.dataset.id);
    const to = i + (e.key === ']' ? 1 : -1);
    if (to >= 0 && to < cur.order.length) moveCard(focused.dataset.id, to);
  } else if (e.key === 'h' || e.key === 'H') hint();
  else if (e.key === 'm' || e.key === 'M') toggleSound();
  else if (e.key === 'Escape') goTitle();
});
let last = performance.now();
setInterval(() => {
  const now = performance.now();
  if (cur && !cur.done && !sheetOpen && !document.hidden) cur.ms += Math.min(1000, now - last);
  last = now;
}, 250);
window.addEventListener('resize', layout);
window.addEventListener('resize', stamp);
document.addEventListener('contextmenu', (e) => e.preventDefault());
renderSound();
renderTitle();
publishRecord();
