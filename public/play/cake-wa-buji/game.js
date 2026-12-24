import { CAKES, HALF, NIGHTS, PASS, TOP, anyNight, judge, lightOf, open, walk } from './logic.js';
import { CREAM, DEEP, GOLD, WINE, flakes, me, street } from './draw.js';
import { table, waiting } from './open.js';
import { GRADE, TO, sound as noise, story } from './words.js';
import { sfx, sound } from './sound.js';

const $ = (id) => document.getElementById(id);
const SLUG = 'cake-wa-buji';
const app = $('app');
const cv = $('view');
const c = cv.getContext('2d');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));

/* ---- 記録 ---- */
const read = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* 記録なしで遊べる */ } };
const num = (v) => (Number.isFinite(v) && v > 0 ? Math.floor(v) : 0);
const save = (() => {
  const d = read(`${SLUG}:nights`) ?? {};
  const l = Array.isArray(d.list) ? d.list : [];
  return { list: NIGHTS.map((_, i) => ({ tries: num(l[i]?.tries), best: Math.min(100, num(l[i]?.best)) })), no: num(d.no), safe: num(d.safe), all: num(d.all), held: d.held === true };
})();
sound.on = read(`${SLUG}:muted`) !== true;
const isOpen = (i) => i === 0 || save.list[i].tries > 0 || save.list[i - 1].best >= PASS || save.list[i - 1].tries >= 2;
function keep() {
  write(`${SLUG}:nights`, save);
  if (save.all) write(`arcade:record:${SLUG}`, { label: `${save.all}箱 運んで、${save.safe}箱 無事`, updatedAt: Date.now() });
}

/* ---- いま ---- */
let mode = { i: 0 };
let g = null;
let W = 0;
let H = 0;
let px = 1;
let phase = 'title'; // walk → home（箱がとどいた）→ lift → done
let since = 0;
let now = 0;
let last = 0;
let finger = null;
let keys = new Set();
let kw = { x: 0, y: 0 };
let words = [];
let seen = 0;
let steps = 0;
let rung = 0;
let told = {};
let res = null;
let jolt = 0;
let asleep = true;

function size() {
  px = Math.min(2, window.devicePixelRatio || 1);
  W = cv.clientWidth;
  H = cv.clientHeight;
  cv.width = Math.round(W * px);
  cv.height = Math.round(H * px);
}
/** 道の見えかた。スマホは道はばいっぱい、横長は、両がわの家も見える */
function view() {
  const s = Math.min(W / 326, Math.max(H / 640, 0.72));
  return { w: W, h: H, s, cx: W / 2, cy: H * 0.76, y0: g.y };
}
function begin(m) {
  mode = m;
  g = open(m.no ? anyNight(m.no) : NIGHTS[m.i]);
  phase = 'walk';
  since = now;
  finger = null;
  keys.clear();
  kw = { x: 0, y: 0 };
  words = [];
  seen = steps = rung = jolt = 0;
  told = {};
  res = null;
  app.dataset.screen = 'play';
  $('sheet').hidden = $('end').hidden = $('lift').hidden = true;
  $('bar').hidden = false;
  $('cold').hidden = $('where').hidden = false;
  $('to').textContent = `${TO[g.ev.to].name}まで`;
  say(`${CAKES[g.ev.cake].name}`, 3);
  size();
  const v = view();
  $('spot').style.left = `${v.cx}px`;
  $('spot').style.top = `${v.cy - 150 * v.s}px`;
  if (!save.held) FirstHand.show({ at: () => (phase === 'walk' && app.dataset.screen === 'play' && g.y < 60 && !finger ? $('spot') : null), text: '押さえたほうへ 歩く' });
  else FirstHand.hide();
  cv.focus({ preventScroll: true });
  wake();
}
let sayTill = 0;
let signal = null; // いま 言葉を出している 信号
function say(text, sec = 2.6) {
  signal = null;
  $('say').textContent = text;
  if (text) $('live').textContent = text;
  sayTill = now + sec;
}
const signalWord = (b) => (lightOf(b, g.t).red ? '赤。線の手前で、ゆっくり止まる' : '青。線が みじかくなると、赤に なる');
/** 指までのきょりが、そのまま速さになる */
function want(dt) {
  if (finger) {
    const v = view();
    const dx = (finger.x - (v.cx + g.x * v.s)) / v.s;
    const dy = (v.cy - finger.y) / v.s;
    const d = Math.hypot(dx, dy);
    const s = clamp((d - 26) * 0.88, 0, TOP);
    return d ? { x: (dx / d) * s, y: (dy / d) * s } : { x: 0, y: 0 };
  }
  const has = (...k) => k.some((q) => keys.has(q));
  const tx = (has('ArrowRight', 'd') ? 80 : 0) - (has('ArrowLeft', 'a') ? 80 : 0);
  const ty = (has('ArrowUp', 'w') ? 115 : 0) - (has('ArrowDown', 's') ? 60 : 0);
  if (keys.size || Math.hypot(kw.x, kw.y) > 1) {
    const d = Math.hypot(tx - kw.x, ty - kw.y);
    const m = 165 * dt;
    kw = d > m ? { x: kw.x + ((tx - kw.x) / d) * m, y: kw.y + ((ty - kw.y) / d) * m } : { x: tx, y: ty };
    return kw;
  }
  return null;
}
function advance(dt) {
  walk(g, want(dt), dt);
  while (seen < g.log.length) {
    const l = g.log[seen++];
    if (l.k === 'bump') { sfx.bump(); jolt = Math.min(1, l.size / 90); continue; }
    if (l.k === 'red') continue;
    const t = noise(l);
    const near = words.filter((w) => now - w.t < 0.5).length;
    if (near < 3) words.push({ t: now, text: t, n: near, big: l.k === 'wall' || l.k === 'drop' ? 1.25 : 1, s: words.length % 2 ? 1 : -1 });
    if (l.k === 'wall') sfx.splat(clamp(l.size / 60)); else if (l.k === 'slip') sfx.slip(clamp(l.size / 60)); else sfx.drop();
    if (!save.list[0].tries && !told.slip && l.k === 'slip') { told.slip = true; say('箱の中で 何か 動いた', 3); }
  }
  if (g.bell > 0.35 && now - rung > 0.13) { rung = now; sfx.bell(g.bell); if (!save.list[0].tries && !told.bell) { told.bell = true; say('鈴が 鳴ったら、急ぎすぎ', 3.4); } }
  const n = Math.floor(g.y / 62);
  if (n !== steps) { steps = n; sfx.step(n); }
  const b = g.bands.find((q) => q.y > g.y + 40 && q.y - g.y < 460);
  if (b && !told[`b${b.y}`]) { told[`b${b.y}`] = true; say(signalWord(b), 3); signal = b; }
  if (g.ice.length && !told.ice && g.ice.some((q) => q.y > g.y && q.y - g.y < 330)) { told.ice = true; say('こおった所は、すぐに 止まれない', 3); }
  if (g.warm > 0 && !told.warm) { told.warm = true; say('保冷剤が 切れた。すべりやすい', 3); }
  // 出ているあいだに 色が 変わったら、言葉も 変える
  if (signal) { const s = signalWord(signal); if ($('say').textContent !== s) $('say').textContent = $('live').textContent = s; }
  if (g.over) arrive();
}
function arrive() {
  phase = 'home';
  since = now;
  finger = null;
  keys.clear();
  if (!save.held) { save.held = true; keep(); }
  FirstHand.hide();
  say('');
  $('cold').hidden = $('where').hidden = true;
  $('lift').hidden = false;
  $('live').textContent = '着きました。箱をあけてください。';
  $('lift').focus({ preventScroll: true });
}
function lift() {
  if (phase !== 'home') return;
  phase = 'lift';
  since = now;
  $('lift').hidden = true;
  sfx.lid();
  res = judge(g);
}
function finish() {
  phase = 'done';
  since = now;
  const e = mode.no ? null : save.list[mode.i];
  const before = e?.best ?? 0;
  if (e) { e.tries++; e.best = Math.max(e.best, res.score); } else save.no = Math.max(save.no, mode.no);
  save.all++;
  if (res.score >= PASS) save.safe++;
  keep();
  res.grade >= 3 ? sfx.good() : res.grade >= 1 ? sfx.fair() : sfx.sad();
  $('endTitle').textContent = GRADE[res.grade];
  $('endScore').firstElementChild.textContent = `${res.score}%`;
  $('endScore').lastElementChild.textContent = e && before && res.score > before ? `前は ${before}%` : e && before > res.score ? `いちばんは ${before}%` : '無事の 度合い';
  $('endLine').textContent = TO[g.ev.to].say[res.grade >= 3 ? 2 : res.grade >= 1 ? 1 : 0];
  const list = story(g);
  if (g.warm > 0.05 && list.length < 3) list.push({ y: null, why: '保冷剤が 切れて', what: 'クリームが とけた' });
  $('why').replaceChildren(...(list.length ? list : [{ y: null, why: '', what: '箱の中では、何も 起きなかった' }]).map((l) => {
    const li = document.createElement('li');
    const i = document.createElement('i');
    const s = document.createElement('span');
    const b = document.createElement('b');
    i.textContent = l.y === null ? '' : `${Math.max(1, Math.round(l.y / 100))}m`;
    b.textContent = l.what;
    s.append(l.why ? `${l.why} ` : '', b);
    if (l.y === null) { s.style.gridColumn = '1 / -1'; li.append(s); } else li.append(i, s);
    return li;
  }));
  const next = mode.no ? { no: mode.no + 1 } : mode.i + 1 < NIGHTS.length ? { i: mode.i + 1 } : { no: Math.max(1, save.no + 1) };
  const can = next.no || isOpen(next.i);
  $('on').textContent = !can ? 'もう一度 運ぶ' : next.no ? `${next.no}本めの 帰り道へ` : 'つぎの ケーキへ';
  $('on').onclick = () => { sfx.tap(); begin(can ? next : mode); };
  $('again').hidden = !can;
  $('end').hidden = false;
  $('end').querySelector('.row').style.gridTemplateColumns = can ? '' : '1fr';
  $('live').textContent = `${GRADE[res.grade]}。無事の度合い ${res.score}パーセント。`;
  $('on').focus({ preventScroll: true });
  title();
  const text = `「ケーキは無事か」 ${CAKES[g.ev.cake].name}\n${GRADE[res.grade].replaceAll(' ', '')}（無事の度合い ${res.score}%）${list[0] ? `\n${list.map((l) => (l.why + l.what).replaceAll(' ', '')).slice(0, 1)}` : ''}`;
  let image;
  try { image = photo(); } catch { /* 文だけ送る */ }
  try { parent.postMessage({ type: 'arcade:result', slug: SLUG, text, ...(image ? { image } : {}) }, location.origin); } catch { /* ひとりで開いているとき */ }
}

/* ---- 絵 ---- */
function room(k, w, h, cx, base, unit, mood, open01, t) {
  // 部屋: 上が夜の窓のかべ、下がテーブル
  const edge = base - unit * 12.2;
  k.fillStyle = WINE; k.fillRect(0, 0, w, h);
  const f = k.createRadialGradient(cx, edge - unit * 6, unit * 2, cx, edge, unit * 34);
  f.addColorStop(0, '#f2a65a'); f.addColorStop(0.45, '#b04a45'); f.addColorStop(1, '#5b173000'); k.fillStyle = f; k.fillRect(0, 0, w, h);
  waiting(k, g.ev.to, cx, edge - unit * 8.6, Math.min(unit * 34, w * 0.94), mood, t);
  // ぬの: 赤と白のチェック
  k.fillStyle = CREAM; k.fillRect(0, edge, w, h - edge);
  const st = unit * 3.1;
  k.fillStyle = '#e2333f33';
  k.save(); k.beginPath(); k.rect(0, edge, w, h - edge); k.clip();
  for (let i = -30; i < 30; i += 2) { k.beginPath(); k.moveTo(cx + i * st, edge); k.lineTo(cx + (i + 1) * st, edge); k.lineTo(cx + (i + 1) * st * 1.75, h + unit * 4); k.lineTo(cx + i * st * 1.75, h + unit * 4); k.fill(); }
  let y = edge; let q = st * 0.6; for (let i = 0; y < h; i++) { if (i % 2 === 0) k.fillRect(0, y, w, q); y += q; q *= 1.09; }
  k.restore();
  k.fillStyle = '#5b17302b'; k.fillRect(0, edge, w, unit * 0.4);
  table(k, g, { x: cx, y: base, f: unit * 78 }, open01);
}
function photo() {
  const q = document.createElement('canvas');
  q.width = 1280; q.height = 800;
  const k = q.getContext('2d');
  room(k, 1280, 800, 450, 540, 23, res.grade, 1, 0);
  k.fillStyle = CREAM; k.fillRect(890, 0, 390, 800);
  k.fillStyle = WINE; k.textAlign = 'center';
  k.font = '400 46px Kiwi, sans-serif'; k.fillText('ケーキは無事か', 1085, 170, 340);
  k.font = '400 132px Kiwi, sans-serif'; k.fillText(`${res.score}%`, 1085, 420, 350);
  k.font = '400 48px Kiwi, sans-serif'; k.fillText(GRADE[res.grade], 1085, 520, 340);
  return q.toDataURL('image/jpeg', 0.86);
}
function draw() {
  c.setTransform(px, 0, 0, px, 0, 0);
  if (phase === 'walk') {
    const v = view();
    if (jolt > 0.02 && !calm) c.translate(Math.sin(now * 70) * jolt * 7, Math.cos(now * 61) * jolt * 5);
    street(c, g, v, g.t);
    if (finger) {
      const x = v.cx + g.x * v.s;
      const s = clamp(Math.hypot(g.vx, g.vy) / TOP);
      c.strokeStyle = '#fff3dfaa'; c.lineWidth = 3; c.setLineDash([2, 11]); c.lineCap = 'round'; c.beginPath(); c.moveTo(x, v.cy - 62 * v.s); c.lineTo(finger.x, finger.y); c.stroke(); c.setLineDash([]);
      c.strokeStyle = CREAM; c.lineWidth = 3; c.beginPath(); c.arc(finger.x, finger.y, 24 + s * 8, 0, 7); c.stroke();
    }
    me(c, g, v, g.t, g.bell);
    flakes(c, v, calm ? 0 : g.t);
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
    words = words.filter((w) => now - w.t < 1.2);
    for (const w of words) {
      const a = now - w.t;
      const z = 27 * w.big * (1 + Math.max(0, 0.16 - a) * 2.6) * Math.max(1, v.s / 1.2);
      c.save(); c.globalAlpha = clamp((1.2 - a) * 3);
      c.translate(clamp(v.cx + g.x * v.s + w.s * 74 * v.s, 50, W - 50), v.cy - (38 + w.n * 34) * v.s - a * 16); c.rotate(w.s * 0.12);
      c.font = `400 ${z}px Kiwi, sans-serif`; c.lineWidth = 8; c.strokeStyle = DEEP; c.strokeText(w.text, 0, 0); c.fillStyle = GOLD; c.fillText(w.text, 0, 0); c.restore();
    }
    const left = Math.max(0, Math.ceil(g.ev.pack - g.t));
    if ($('coldLeft').textContent !== String(left)) { $('coldLeft').textContent = left; $('cold').classList.toggle('out', left < 1); }
    $('wayDone').style.width = `${clamp(g.y / g.ev.len) * 100}%`;
    return;
  }
  // 着いてから
  const wide = W >= H;
  const doneK = phase === 'done' ? clamp((now - since) * 2.4) : 0;
  const e = 1 - (1 - doneK) ** 3;
  const panel = $('end').hidden ? 0 : wide ? $('end').offsetWidth : $('end').offsetHeight;
  const w = wide ? W - panel * e : W;
  const h = wide ? H : H - panel * e;
  const unit = Math.min(w / 30, h / 36);
  const o = phase === 'home' ? 0 : phase === 'lift' ? clamp((now - since - 0.35) / (calm ? 0.2 : 1.15)) : 1;
  // 着いたあとは、くずれて 前に出た かざりまで、板の上に 入れる（下の はしは、板の波形より 上）
  let size = unit;
  let base = h * (0.63 + 0.05 * e);
  if (phase === 'done') {
    const y = Math.max(HALF + 2, ...(g.smears.some((q) => q.c === 'y' && q.s > 0) ? [HALF + 6] : []));
    const low = (y * 0.77 * 78) / (78 - y * 0.64) + 1.5; // 箱の まん中から いちばん下まで（unit の何倍か。open.js の P と同じ見かた）
    const fit = Math.min(unit, (h - 16) / (low + 24));
    size += (fit - unit) * e;
    base += (Math.min(base, h - 16 - low * fit) - base) * e;
  }
  room(c, W, H, w / 2, base, size, phase === 'done' || o >= 0.7 ? res.grade : -1, o, calm ? 0 : now);
}
function frame(ms) {
  if (document.hidden || app.dataset.screen !== 'play') { asleep = true; return; }
  requestAnimationFrame(frame);
  const t = ms / 1000;
  const dt = clamp(t - last, 0, 0.05);
  last = t;
  now += dt;
  if (!$('sheet').hidden) return;
  jolt *= Math.exp(-dt * 7);
  if (sayTill && now > sayTill) { $('say').textContent = ''; sayTill = 0; }
  if (phase === 'walk') advance(dt);
  else if (phase === 'lift' && now - since > (calm ? 1 : 2.5)) finish();
  draw();
}
function wake() {
  if (!asleep) return;
  asleep = false;
  last = performance.now() / 1000;
  requestAnimationFrame(frame);
}

/* ---- 操作 ---- */
const at = (e) => { const r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
cv.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  sfx.wake();
  if (phase === 'home') { lift(); return; }
  if (phase !== 'walk') return;
  keys.clear();
  kw = { x: 0, y: 0 };
  finger = { ...at(e), id: e.pointerId };
  try { cv.setPointerCapture(e.pointerId); } catch { /* なくても動く */ }
});
cv.addEventListener('pointermove', (e) => { if (finger && finger.id === e.pointerId) Object.assign(finger, at(e)); });
for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) cv.addEventListener(n, (e) => { if (finger?.id === e.pointerId) finger = null; });
cv.addEventListener('contextmenu', (e) => e.preventDefault());
const MOVE = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'w', 'a', 's', 'd'];
window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') { $('sheet').hidden ? app.dataset.screen === 'play' && home() : shut(); return; }
  if (!$('sheet').hidden || app.dataset.screen !== 'play') return;
  if (e.key === 'm') mute();
  const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
  if (MOVE.includes(k)) { e.preventDefault(); if (phase === 'walk') { sfx.wake(); finger = null; keys.add(k); } } else if (e.key === ' ' && e.target === cv) e.preventDefault();
});
window.addEventListener('keyup', (e) => keys.delete(e.key.length === 1 ? e.key.toLowerCase() : e.key));
window.addEventListener('blur', () => { keys.clear(); finger = null; });
window.addEventListener('resize', () => { if (app.dataset.screen === 'play') { size(); if (g) draw(); } });
document.addEventListener('visibilitychange', () => { if (!document.hidden && app.dataset.screen === 'play') wake(); });
$('lift').onclick = lift;
$('again').onclick = () => { sfx.tap(); begin(mode); };

/* ---- はじめの画面と、札 ---- */
function upTo() {
  const i = save.list.findIndex((n, k) => n.best < PASS && isOpen(k));
  return i >= 0 ? { i } : save.list.every((n) => n.best >= PASS) ? { no: save.no + 1 } : { i: NIGHTS.length - 1 };
}
const nameOf = (m) => (m.no ? `${m.no}本めの 帰り道` : CAKES[NIGHTS[m.i].cake].name);
function title() { $('goNote').textContent = save.all ? nameOf(upTo()) : ''; }
function home() {
  app.dataset.screen = 'title';
  phase = 'title';
  FirstHand.hide();
  $('sheet').hidden = true;
  title();
  $('go').focus({ preventScroll: true });
}
function mute() {
  sound.on = !sound.on;
  write(`${SLUG}:muted`, !sound.on);
  labels();
}
function labels() {
  $('sound').setAttribute('aria-pressed', String(sound.on));
  $('titleSound').setAttribute('aria-pressed', String(sound.on));
  $('titleSound').textContent = sound.on ? '音 入' : '音 切';
}
let back = null;
function sheet(html) {
  back = document.activeElement;
  $('card').innerHTML = html;
  $('sheet').hidden = false;
  $('card').querySelector('button:not(:disabled)')?.focus({ preventScroll: true });
}
function shut() {
  $('sheet').hidden = true;
  back?.focus?.({ preventScroll: true });
}
$('sheet').addEventListener('click', (e) => { if (e.target === $('sheet') || e.target.closest('[data-shut]')) shut(); });
$('go').onclick = () => { sfx.wake(); begin(upTo()); };
$('home').onclick = home;
$('sound').onclick = $('titleSound').onclick = mute;
$('goHelp').onclick = () => sheet(`<h2 id="cardTitle">遊び方</h2>
<p>押さえたほうへ 歩きます。遠くを押さえるほど、速く歩きます。指をはなすと、その場で 急に 止まります。</p>
<p>箱の中は、着いて あけるまで 見えません。急に動いたり、ぶつかったりすると、中のケーキは ほんとうに ずれています。箱の鈴が 鳴ったら、急ぎすぎ。</p>
<p>ゆっくりすぎると、保冷剤が 切れて、クリームが やわらかくなります。無事の度合いが ${PASS}%で「だいたい無事」です。</p>
<button class="btn main" data-shut>とじる</button>`);
$('goList').onclick = () => {
  sheet(`<h2 id="cardTitle">ケーキをえらぶ</h2><div class="cakes">${NIGHTS.map((n, i) => `<button data-i="${i}"${isOpen(i) ? '' : ' disabled'}><canvas width="222" height="174"></canvas><span><b>${CAKES[n.cake].name}</b><small>${n.where}</small></span><em>${save.list[i].best ? `${save.list[i].best}%` : ''}</em></button>`).join('')}<button data-no="1"><canvas width="222" height="174"></canvas><span><b>${save.no + 1}本めの 帰り道</b><small>毎回 ちがう 道とケーキ</small></span><em></em></button></div><button class="btn" data-shut>とじる</button>`);
  $('card').querySelectorAll('.cakes button').forEach((b, i) => {
    const k = b.querySelector('canvas').getContext('2d');
    table(k, open(NIGHTS[i] ?? anyNight(save.no + 1)), { x: 111, y: 106, f: 7.4 * 78 }, i < NIGHTS.length ? 1 : 0);
    b.onclick = () => { sfx.wake(); begin(b.dataset.no ? { no: save.no + 1 } : { i: Number(b.dataset.i) }); };
  });
};
labels();
title();
