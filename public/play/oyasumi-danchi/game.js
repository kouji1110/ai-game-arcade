import { said } from './diary.js';
import { AMBER, COLLAR, CREAM, DOT, NAVY, NIGHT, awake, backdrop, canvasOf, dial, floor, grain, knot, pane, puff, quilt, stitch, windowOf, wire } from './draw.js';
import { DT, HOUR, NIGHTS, PEOPLE, YAWN, asleep, clockOf, dayOf, first, minuteOf, nightOf, open, press, roomNo, step, threads } from './logic.js';
import { hush, sfx, sound } from './sound.js';

const $ = (id) => document.getElementById(id);
const SLUG = 'oyasumi-danchi';
const KEY = `${SLUG}:nights`;
const KIDS = new URLSearchParams(location.search).get('kodomo') === '1';
const app = $('app');
const cv = $('town');
const cx = cv.getContext('2d');
const calm = matchMedia('(prefers-reduced-motion: reduce)');

/* ---- 記録 ---- */
const read = (k) => {
  try {
    return JSON.parse(localStorage.getItem(k));
  } catch {
    return null;
  }
};
const write = (k, v) => {
  try {
    localStorage.setItem(k, JSON.stringify(v));
  } catch {
    /* 記録なしで遊べる */
  }
};
const num = (v) => (Number.isFinite(v) && v > 0 ? Math.floor(v) : 0);
const save = (() => {
  const d = read(KEY) ?? {};
  return { nights: (Array.isArray(d.nights) ? d.nights : []).slice(0, 80).map((n) => ({ best: num(n?.best), tries: num(n?.tries) })), first: d.first === true, miss: d.miss === true, knock: d.knock === true };
})();
const before = Number(read(`${SLUG}:best`)) || 0; // 前の「おやすみ団地」（光った窓を押すゲーム）の記録。消さない
const night = (i) => save.nights[i] ?? { best: 0, tries: 0 };
const isOpen = (i) => i === 0 || night(i).best > 0 || night(i - 1).best > 0 || night(i - 1).tries >= 3;
const lastWon = () => save.nights.reduce((a, n, i) => (n?.best ? i : a), -1);
function keep() {
  if (KIDS) return;
  for (let i = 0; i < save.nights.length; i++) save.nights[i] ??= night(i);
  write(KEY, save);
  if (lastWon() < 0) return;
  const ones = save.nights.filter((n) => n.best === 1).length;
  write(`arcade:record:${SLUG}`, { label: `${dayOf(lastWon())}の夜まで・ひとあくび ${ones}晩`, updatedAt: Date.now() });
}
sound.on = KIDS || (read(`${SLUG}:sound`) ?? true) !== false;

/* ---- いまの夜 ---- */
let no = 0;
let g = null;
let L = null; // 建物の置き場所
let V = {};
let on = false;
let clock = 0;
let acc = 0;
let mode = 'title'; // title | play | end
let U = []; // 部屋ごとの画面だけの動き
let links = []; // うつった道 { from, to, t, phone }
let words = [];
let closing = 0;
let endU = 0;
let ended = null;
let demo = null; // 1回で寝かせる手本を終わりの画面で見せているところ
let tell = { text: '', t: 0 };
let mark = null;
let finger = null; // こども向けの、手本の指をあてる窓
let tiny = false; // はじめての人の、3部屋の夜
let cursor = -1;
let quake = 0;
let quiet = 0;
let held = false; // 時計を止めて、だれがねむいかを見ているところ

const USUAL = new Set(['kodomo', 'jii', 'baa', 'juken', 'haha']); // ねごとを言う人
const ease = (u) => (u < 0.5 ? 4 * u ** 3 : 1 - (-2 * u + 2) ** 3 / 2);
function layout() {
  const vw = innerWidth;
  const vh = innerHeight;
  const px = Math.min(2, devicePixelRatio || 1);
  cv.width = Math.round(vw * px);
  cv.height = Math.round(vh * px);
  const wide = vw > vh * 1.05;
  const low = vh < 480;
  const q = KIDS ? (low ? 54 : 96) : low ? 82 : wide ? 124 : 150;
  const top = low ? 74 : Math.min(116, 74 + vh * 0.05) + (!wide && vh < 760 && !tiny && !KIDS ? 32 : 0);
  const { cols, rows } = g;
  const ch = Math.min(Math.max(tiny ? 150 : 118, Math.min(vw, vh) * 0.23), (vh - top - q + (low ? 10 : 4)) / rows);
  const cw = Math.min((vw - (wide ? 160 : 44)) / cols, ch * (wide ? 1.42 : 1.3), Math.max(132, vw * 0.27));
  const spare = vh - top - q - ch * rows;
  L = { vw, vh, px, cols, rows, cw, ch, bx: (vw - cw * cols) / 2, by: top + Math.max(0, spare * 0.55), gap: spare * 0.45 - 14 };
  V = { vw, vh, px, wide, low, q, qy: vh - q };
  app.classList.toggle('wide', wide);
  app.classList.toggle('low', low);
  app.style.setProperty('--quilt', `${q}px`);
  V.bed = backdrop(L);
  V.floor = floor(vw, vh, px);
  V.quilt = quilt(vw, wide ? q + 60 : vh * 0.85, px);
  if (ended) place();
}
function set(i, small = false) {
  no = i;
  tiny = small;
  const spec = KIDS ? kidsNight() : nightOf(i);
  // 横長の画面では、5階だてを、横に寝かせた4階だてにする（となりどうしは同じ）
  const turn = innerWidth > innerHeight * 1.05 && spec.rows > spec.cols;
  g = tiny ? first() : open(spec, { kids: KIDS, turn });
  U = g.rooms.map(() => ({ shake: 0, gaman: 0, off: 1 }));
  links = [];
  words = [];
  ended = null;
  demo = null;
  closing = endU = acc = quake = quiet = 0;
  hold(false);
  $('hold').hidden = tiny || !!KIDS;
  on = false;
  cursor = -1;
  tell = { text: '', t: 0 };
  // 時計のしるしは、2回やってから。窓のほうは、最後まで教えない
  mark = !KIDS && !tiny && night(i).tries > 1 && night(i).best !== 1 ? g.at : null;
  finger = KIDS ? g.rooms.findIndex((q) => q.who === 'neko') : null;
  mode = 'play';
  app.dataset.screen = 'play';
  app.classList.remove('done');
  $('end').hidden = true;
  $('where').textContent = tiny ? 'まず3部屋' : `${dayOf(i)}の夜`;
  $('clock').hidden = tiny;
  layout();
  hud();
}
function kidsNight() {
  return { cols: 3, rows: 4, cast: { neko: 3, kodomo: 3 }, seed: Math.floor(Math.random() * 9000) + 1, tight: 1 };
}
function hold(v) {
  held = v;
  $('hold').textContent = v ? '時計を動かす' : '時計を止める';
  $('hold').setAttribute('aria-pressed', String(v));
}
function hud() {
  if (KIDS || !g) return;
  $('n').textContent = g.yawns.length;
  const t = clockOf(g.t);
  if ($('clock').textContent !== t) $('clock').textContent = t;
}
addEventListener('resize', () => {
  if (mode !== 'title') layout();
});

/* ---- 起きたこと ---- */
const say = (text, sec = 2.6) => (tell = { text, t: sec });
function pop(i, text, { size = 17, color = CREAM, back = NAVY, life = 1, up = 0.62 } = {}) {
  const w = windowOf(L, i);
  // 終わりの画面では団地が小さくなる。字まで小さくしない
  const k = mode === 'end' ? camera().k : 1;
  words.push({ x: w.cx, y: w.cy - w.h * up, text, size: Math.max(k < 1 ? 15 : 13, size * Math.min(1.25, Math.max(0.86, w.s * 1.15))) / k, color, back, life, t: 0 });
}
function hear(e) {
  const q = g.rooms[e.i];
  if (e.k === 'yawn') {
    sfx.yawn(e.n);
    U[e.i].yawn = 0;
    if (e.by < 0) pop(e.i, 'ふぁ〜', { size: 20, life: 0.95 });
    else {
      links.push({ from: e.by, to: e.i, t: 0, phone: q.link === e.by });
      if (!KIDS) say(`${e.n}人、つづいた`, 1.3);
    }
    quake = Math.min(1, 0.2 + e.n * 0.05);
    quiet = 0;
    finger = null;
    hud();
  } else if (e.k === 'off') {
    U[e.i].off = 0;
    sfx.off();
  } else if (e.k === 'miss') U[e.i].shake = 0.35; // うつらなかった
  else if (e.k === 'no') {
    knocked(e.i);
  } else if (e.k === 'sh') {
    U[e.i].shake = 0.4;
    sfx.sh();
    pop(e.i, 'すう…', { size: 14, color: '#c9d0e6', life: 0.9 });
  } else if (e.k === 'empty') pop(e.i, 'るす', { size: 14 });
  else if (e.k === 'gaman') {
    U[e.i].gaman = 1.1;
    U[e.i].shake = 1;
    sfx.gaman();
    pop(e.i, 'がまん！', { size: 17, color: '#ffd98a' });
  } else if (e.k === 'home') {
    sfx.home();
    pop(e.i, 'ただいま', { size: 15 });
  } else if (e.k === 'cry') {
    sfx.cry();
    pop(e.i, 'おぎゃあ', { size: 21, color: '#ffd98a', life: 1.4 });
    quake = 0.8;
    say('赤ちゃんが泣いた。となりも起きる', 3);
  } else if (e.k === 'wake') {
    U[e.i].off = 1;
    links = links.filter((l) => l.to !== e.i && (e.why !== 'knock' || l.from !== e.i));
    if (e.why === 'knock') knocked(e.i);
    else sfx.up();
    if (e.why === 'again') {
      hud();
      say(g.tries < 3 ? 'となりはまだ起きていた。\n1回のあくびで、3人とも寝かせる' : 'となりも、だいだいになるまで待つと？', 6);
    }
    if (e.why === 'cry') pop(e.i, 'はっ', { size: 15 });
  } else if (e.k === 'over') {
    closing = e.won ? 1 : 0.8;
    if (e.won) sfx.win(g.yawns.length === 1, g.yawns.length * 3 < g.rooms.length);
    else sfx.dawn();
  }
}
/** たたかれて、目がさめた。 */
function knocked(i) {
  U[i].shake = 1;
  sfx.knock();
  pop(i, 'はっ！', { size: 22, color: '#ffd98a', life: 0.9 });
  if (g.knocks % 12 === 0) return say('たたくほどみんなの目がさめる。\nだいだいになるまで待つ', 4);
  if (save.knock && !tiny) return;
  if (!tiny) save.knock = true;
  keep();
  say('起きている人をたたくと、目がさめる。\nつぎの1時間はねむくならない', 4.5);
}
const drain = () => {
  for (const e of g.events.splice(0)) hear(e);
};

/* ---- 押す ---- */
const can = () => mode === 'play' && on && !g.over && $('sheet').hidden;
function at(x, y) {
  const c = Math.floor((x - L.bx) / L.cw);
  const r = Math.floor((y - L.by) / L.ch);
  return c < 0 || r < 0 || c >= L.cols || r >= L.rows ? -1 : r * L.cols + c;
}
function tap(i) {
  if (!can() || i < 0) return;
  // 止めたまま押せば、その時刻に押したことになる
  if (held) hold(false);
  press(g, i);
  drain();
}
cv.addEventListener('pointerdown', (e) => {
  sfx.wake();
  cursor = -1;
  tap(at(e.clientX, e.clientY));
});
$('hold').addEventListener('click', () => can() && hold(!held));
const middle = () => Math.floor(L.rows / 2) * L.cols + Math.floor(L.cols / 2);
const onButton = () => document.activeElement?.tagName === 'BUTTON';
addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !KIDS) {
    if (!$('sheet').hidden) closeSheet();
    else if (mode !== 'title') goHome();
    return;
  }
  if ((e.key === 'm' || e.key === 'M') && !KIDS) return toggleSound();
  if (mode !== 'play' || !$('sheet').hidden) return;
  if ((e.key === 'p' || e.key === 'P') && can() && !$('hold').hidden) return hold(!held);
  const d = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -L.cols, ArrowDown: L.cols }[e.key];
  if (d) {
    e.preventDefault();
    if (cursor < 0) cursor = middle();
    else {
      const c = cursor % L.cols;
      const ok = Math.abs(d) === 1 ? c + d >= 0 && c + d < L.cols : cursor + d >= 0 && cursor + d < g.rooms.length;
      if (ok) cursor += d;
    }
    document.activeElement?.blur?.();
  } else if ((e.key === ' ' || e.key === 'Enter') && !onButton()) {
    e.preventDefault();
    if (!e.repeat) tap(cursor < 0 ? (cursor = middle()) : cursor);
  }
});


/* ---- 1コマ ---- */
let prev = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - prev) / 1000 || 0);
  prev = now;
  if (mode === 'title') return;
  run(dt);
  paint(cx);
}
function run(dt) {
  clock += dt;
  if (on && $('sheet').hidden && mode === 'play') {
    const hour = Math.floor(g.t / HOUR);
    // はじめの団地は、だれかがあくびをするまで、時計がゆっくり
    acc += held ? 0 : dt * (!KIDS && !tiny && no === 0 && !night(0).best && !g.yawns.length ? 0.6 : 1);
    while (acc >= DT) {
      acc -= DT;
      if (!g.over) step(g);
    }
    if (!KIDS && !tiny && !g.over && Math.floor(g.t / HOUR) > hour) sfx.hour();
    quiet += dt;
    drain();
    hud();
    if (closing > 0 && (closing -= dt) <= 0) finish();
  } else if (mode === 'end') {
    endU = Math.min(1, endU + dt / 1.1);
    if (demo) show(dt);
  }
  for (const [i, u] of U.entries()) {
    u.shake = Math.max(0, u.shake - dt * 3);
    u.gaman = Math.max(0, u.gaman - dt);
    if (u.off < 1) u.off += dt;
    if (g.rooms[i].state === 'yawn') u.yawn = Math.min(1, (g.t - g.rooms[i].t0) / YAWN);
  }
  for (const l of links) l.t += dt;
  for (const q of words) q.t += dt;
  words = words.filter((q) => q.t < q.life);
  if (mode === 'end' && ended.won && !demo && Math.random() < dt * 1.6) {
    // 寝息と、ねごと
    const i = Math.floor(Math.random() * Math.min(g.rooms.length, KIDS ? L.cols : 99));
    const talk = !KIDS && Math.random() < 0.4 && USUAL.has(g.rooms[i].who);
    if (!words.length) pop(i, talk ? `…${PEOPLE[g.rooms[i].who].why}` : 'すう…', { size: talk ? 16 : 14, color: '#c9d0e6', life: talk ? 2.2 : 1.6 });
  }
  quake = Math.max(0, quake - dt * 2.4);
  tell.t -= dt;
  teach();
}
/** ふとんの上の1行。 */
function teach() {
  if (KIDS || mode !== 'play') return;
  let text = tell.t > 0 ? tell.text : '';
  if (!text && on && !g.over) {
    const none = !g.yawns.length;
    if (held) text = none ? 'だいだいの窓が、いまねむい人。\n止めたまま窓を押せる' : '止めたまま窓を押せる';
    else if (tiny) text = none ? 'だいだいの窓はねむい人。\n押すと、あくびがとなりへうつる' : '';
    // 3時間たっても1回も押していない人へ。窓も時刻も、言わない
    else if (none && !g.knocks && g.t >= HOUR * 3) text = '待つだけだと朝になる。\nだいだいの窓は何回押してもいい';
    else if (mark !== null && none) text = `長い針が${minuteOf(g.at)}分のころ、1回でできる。\nどの窓から？`;
    else if (none && no === 0 && night(0).tries === 0) text = g.t < HOUR ? 'つぎは9部屋。\n1回でぜんぶねむる窓をさがす' : '1時間ごとに同じ順でねむくなる';
    else if (none && night(no).tries === 1 && night(no).best !== 1) text = '1回でぜんぶねむる窓がかならずある。\n1時間見て、ねむくなる順をおぼえる';
    else if (none && quiet > 5) text = '1時間ごとに同じ順でねむくなる';
    else if (g.yawns.length && !g.rooms.some((q) => q.state === 'yawn')) {
      text = `あと${g.rooms.length - asleep(g)}部屋`;
      if (!save.miss) {
        save.miss = true;
        keep();
        say('起きている人にはうつらない。\nねむくなる時間は、人ごとに決まっている', 5);
      }
    }
  }
  if ($('say').textContent !== text) $('say').textContent = text;
}

/* ---- かく ---- */
/** 終わったら、団地をまるごと上へ寄せて、ふとんを掛ける。 */
function camera() {
  if (!V.end || mode !== 'end') return { k: 1, x: 0, y: 0, q: V.qy };
  const u = ease(endU);
  return { k: 1 + (V.end.k - 1) * u, x: V.end.x * u, y: V.end.y * u, q: V.qy + (V.end.q - V.qy) * u };
}
function place() {
  const box = $('end').getBoundingClientRect();
  const { vw, vh } = V;
  const bh = L.ch * L.rows;
  if (V.wide) {
    const right = KIDS ? vw : box.left - 14;
    const mid = L.bx + (L.cw * L.cols) / 2;
    const want = KIDS ? mid : right / 2;
    const k = Math.min(1, (right - 24) / (L.cw * L.cols + 40));
    V.end = { k, x: want - mid * k, y: Math.max((1 - k) * L.by * 0.6, V.qy + 26 - vh * k), q: V.qy };
    return;
  }
  if (KIDS) {
    // こども向け: 首まで、ふとんを掛ける
    V.end = { k: 1, x: 0, y: 0, q: L.by + L.ch * 1.75 };
    return;
  }
  const q = vh - box.height - COLLAR - 16;
  // 屋根から1階まで、ふとんの上に収める
  const roof = 90;
  const k = Math.min(1, (q - 6) / (bh + roof + 8));
  V.end = { k, x: (vw * (1 - k)) / 2, y: q + 14 - (L.by + bh) * k, q };
}
function paint(c) {
  const { px, vw, vh } = V;
  const cam = camera();
  const breathe = mode === 'end' && ended?.won && !calm.matches ? Math.sin(clock * 1.5) : 0;
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.drawImage(V.floor, 0, 0);
  const jolt = calm.matches ? 0 : quake * 1.6;
  const k = cam.k * (1 + breathe * 0.004);
  c.setTransform(px * k, 0, 0, px * k, px * (cam.x + Math.sin(clock * 70) * jolt), px * (cam.y + Math.cos(clock * 60) * jolt - breathe * 1.2));
  c.drawImage(V.bed, 0, 0, vw, vh);
  scene(c);
  c.setTransform(px, 0, 0, px, 0, 0);
  // ふとん
  c.drawImage(V.quilt, 0, cam.q + breathe * 2.4, vw, V.quilt.height / px);
  if (ended && !ended.won) {
    // 朝
    c.fillStyle = `rgba(255,226,170,${0.26 * ease(endU)})`;
    c.fillRect(0, 0, vw, cam.q + 40);
  }
}
function scene(c) {
  const r = V.low ? 23 : 30;
  if (!tiny) dial(c, L.bx + (L.cw * L.cols) / 2, L.by - 12 - r * 1.42, r, g.t, mark);
  const dark = (i) => g.rooms[i].state === 'sleep' && U[i].off >= 0.3;
  for (let i = 0; i < g.rooms.length; i++) {
    const near = g.puffs.some((p) => p.i === i && p.phone);
    if (g.rooms[i].link > i) wire(c, L, i, g.rooms[i].link, clock, near || g.puffs.some((p) => p.i === g.rooms[i].link && p.phone));
  }
  for (let i = 0; i < g.rooms.length; i++) pane(c, g, L, i, clock, U[i]);
  // うつった道は、両方の窓が暗くなってから縫う（起きている人の顔に、線をかけない）
  for (const l of links) {
    if (!dark(l.from) || !dark(l.to)) l.t = 0;
    else if (!(KIDS && mode === 'end')) stitch(c, L, l.from, l.to, Math.min(1, l.t / 0.35), l.phone);
  }
  if (mode === 'end' && ended?.won && !demo && !KIDS) {
    // だれともつながらずに寝た人は、暗い中で、まだ目がさえている
    for (const q of g.rooms) if (q.root?.n === 1) awake(c, L, q.i, clock);
  }
  if (mode === 'end' && !KIDS && (!demo || g.over)) {
    // 眠った順
    const u = endU * (g.order.length + 3);
    g.order.forEach((o, n) => u > n && knot(c, L, o.i, n + 1, o.by < 0));
  }
  if (cursor >= 0 && mode === 'play') {
    const w = windowOf(L, cursor);
    c.strokeStyle = CREAM;
    c.lineWidth = 4;
    c.strokeRect(w.x - 4, w.y - 4, w.w + 8, w.h + 8);
  }
  for (const p of g.puffs) {
    if (g.rooms[p.i].state === 'sleep') continue;
    const u = (g.t - p.from) / (p.at - p.from);
    puff(c, L, p.by, p.i, u, Math.max(0, Math.min(1, (g.t - p.at) / (p.end - p.at))), p.phone, clock);
  }
  if (finger !== null && on && !g.over) lead(c);
  for (const q of words) {
    const u = q.t / q.life;
    const k = u < 0.14 ? 0.6 + (u / 0.14) * 0.5 : u < 0.26 ? 1.1 - ((u - 0.14) / 0.12) * 0.1 : 1;
    label(c, q.x, q.y - u * 10, q.text, q.size * k, q.color, q.back, u > 0.78 ? (1 - u) / 0.22 : 1);
  }
}
function label(c, x, y, text, size, color, back, alpha = 1) {
  c.save();
  c.globalAlpha = alpha;
  c.font = `400 ${size}px ${DOT}`;
  const half = c.measureText(text).width / 2 + 5;
  c.translate(Math.max(half, Math.min(V.vw - half, x)), Math.max(14, y));
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.lineJoin = 'round';
  c.lineWidth = size * 0.36;
  c.strokeStyle = back;
  c.strokeText(text, 0, 0);
  c.fillStyle = color;
  c.fillText(text, 0, 0);
  c.lineWidth = 0.8;
  c.strokeStyle = color;
  c.strokeText(text, 0, 0);
  c.restore();
}
/** こども向けの、手本の指。 */
function lead(c) {
  const w = windowOf(L, finger);
  const u = (clock * 1.1) % 1;
  const down = u > 0.4 && u < 0.7;
  c.save();
  c.strokeStyle = CREAM;
  c.lineWidth = 3.5;
  c.strokeRect(w.x - 3.5, w.y - 3.5, w.w + 7, w.h + 7);
  c.translate(w.cx + w.w * 0.1, w.cy + (down ? 4 : 13));
  const k = Math.max(1.5, w.s * 1.9);
  c.scale(k, k);
  if (down) {
    c.strokeStyle = CREAM;
    c.lineWidth = 2.4;
    c.beginPath();
    c.arc(0, 0, 9, 0, 7);
    c.stroke();
  }
  c.fillStyle = '#ffffff';
  c.strokeStyle = NAVY;
  c.lineWidth = 2;
  c.beginPath();
  c.roundRect(-3.4, 0, 6.8, 17, 3.4);
  c.roundRect(-8, 11, 16, 14, 5);
  c.stroke();
  c.fill();
  c.restore();
}

/* ---- 終わったとき ---- */
const REDO = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12a7 7 0 1 1-2.2-5.1" /><path d="M17.4 2.8v4.6h-4.6" /></svg>';
/** とぎれなければ1本の糸。あくびのたびに星がつき、うつった人の数だけ結び目がならぶ。 */
function thread(list) {
  let left = 26;
  const spare = list.length > 1 && list.length < 5;
  const all = list.slice(0, 26).reduce((a, y) => a + 24 + (y.n - 1) * 14 + 9, 0);
  const wide = V.wide ? Math.min(V.vw * 0.44, 480) - 70 : V.vw - 46;
  const k = Math.max(1, Math.min(V.low ? 1 : 1.6, wide / all));
  const parts = list.flatMap((y) => {
    const n = Math.min(y.n, left);
    left -= n;
    if (n < 1) return [];
    const w = 24 + (n - 1) * 14;
    const star = Array.from({ length: 16 }, (_, k) => `${(12 + Math.cos((k * Math.PI) / 8) * (k % 2 ? 7.4 : 10.6)).toFixed(1)},${(12 + Math.sin((k * Math.PI) / 8) * (k % 2 ? 7.4 : 10.6)).toFixed(1)}`).join(' ');
    const knots = Array.from({ length: n - 1 }, (_, k) => `<circle cx="${27 + k * 14}" cy="12" r="4.6" />`).join('');
    return [`<span><svg viewBox="0 0 ${w} 24" width="${(w * k).toFixed(1)}" height="${(24 * k).toFixed(1)}">${n > 1 ? `<path d="M12 12H${w - 11}" />` : ''}<polygon points="${star}" />${knots}</svg>${spare ? `<i>${y.at}</i>` : ''}</span>`];
  });
  return `<p class="thread ${list.length === 1 ? 'one' : ''}" aria-hidden="true">${parts.join('')}${left < 1 ? '<span>…</span>' : ''}</p>`;
}
/** 手本: この夜を、1回で寝かせる。答えの少し前から、本当に進める */
function lesson() {
  const spec = nightOf(no);
  g = open(spec, { turn: L.cols !== spec.cols });
  let t = g.at;
  while (t < Math.max(...g.rooms.map((q) => q.home)) + 0.5) t += HOUR;
  while (g.t < t - 1.6) step(g);
  g.events.length = 0;
  U = g.rooms.map(() => ({ shake: 0, gaman: 0, off: 1 }));
  links = [];
  words = [];
  acc = 0;
  demo = { t };
}
function show(dt) {
  acc += dt;
  while (acc >= DT && !g.over) {
    acc -= DT;
    step(g);
    if (!g.yawns.length && g.t >= demo.t) press(g, g.start);
  }
  if (g.events.some((e) => e.k === 'over')) $('end').querySelector('.why').textContent = `${clockOf(demo.t)}、${roomNo(g, g.start)}号室から`;
  drain();
}
function finish() {
  if (tiny) {
    save.first = true;
    keep();
    return begin(no);
  }
  mode = 'end';
  endU = 0;
  app.classList.add('done');
  $('say').textContent = '';
  if (KIDS) {
    ended = { won: true };
    toDiary(said(g), kidsPicture);
    $('end').innerHTML = `<button class="btn main" data-do="again">${REDO}もういちど</button>`;
  } else {
    const r = (save.nights[no] ??= night(no));
    r.tries++;
    const n = g.yawns.length;
    const better = g.won && (!r.best || n < r.best) && r.tries > 1;
    if (g.won) r.best = r.best ? Math.min(r.best, n) : n;
    keep();
    const awake = g.rooms.length - asleep(g);
    ended = { won: g.won, n, awake, better, best: r.best, th: threads(g) };
    const head = !g.won ? '朝になった' : n === 1 ? 'ひとあくびで全部' : n * 3 < g.rooms.length ? `あくび${n}回でねむった` : `あくび${n}回もかかった`;
    const lone = g.rooms.filter((q) => q.root?.n === 1).length;
    const sub = !g.won ? `まだ起きていたのは${awake}部屋` : n === 1 ? `${ended.th[0].at}に${ended.th[0].room}号室から${g.rooms.length}部屋ぜんぶ` : better ? 'いままででいちばん少ない' : r.best < n ? `いちばん少なかったのは${r.best}回` : lone ? `電気は消えたけれど、${lone}人は布団で目をあけている` : '少ないほどいい夜';
    const longest = Math.max(0, ...ended.th.map((y) => y.n));
    // だれかが起きてしまうと、その人のところで糸が切れて見える
    const cut = g.order.some((o) => o.by >= 0 && !g.order.some((x) => x.i === o.by));
    const line = g.knocks > 4 ? `窓を${g.knocks}回たたいて、起こしてしまった` : n === 1 ? (cut ? '糸は1本。とちゅうで、目をさました人がいる' : '糸は1本。とぎれなかった') : n ? `糸は${n}本に切れた。いちばん長いのは${longest}人` : 'だれも、あくびをしなかった';
    const nextOk = isOpen(no + 1);
    // 寝かせることができた夜は、1回でできる手本を見られる
    const tip = g.won ? (n === 1 ? '' : '<button class="tip" data-do="see">1回で寝かせるところを見る</button>') : `<p class="tip">${r.tries < 2 ? 'この夜にも、1回で全部ねむる窓がある' : `長い針が${minuteOf(g.at)}分のころ、1回でできる窓がある`}</p>`;
    const main = nextOk && (n === 1 || r.tries > 1);
    $('end').innerHTML = `<h2 id="endTitle">${head}</h2><p class="sub">${dayOf(no)}の夜。${sub}</p>
      ${n ? thread(ended.th) : ''}<p class="why">${line}</p>${tip}
      <div class="row"><button class="btn ${main ? '' : 'main'}" data-do="again">もう一度</button>${nextOk ? `<button class="btn ${main ? 'main' : ''}" data-do="next">${dayOf(no + 1)}へ</button>` : ''}</div>`;
    $('live').textContent = `${head}。${sub}`;
    send();
  }
  $('end').hidden = false;
  place();
  $('end').querySelector('.main').focus({ preventScroll: true });
}
/** 送る絵: 左に、眠った順を縫った団地、右に、ふとんの切れはし。 */
function photo() {
  const W = 1280;
  const H = 800;
  const q = canvasOf(W, H);
  const c = q.getContext('2d');
  const keepL = L;
  const { cols, rows } = g;
  const ch = Math.min(150, (H - 190) / rows);
  const cw = Math.min(ch * 1.3, 660 / cols);
  L = { vw: 860, vh: H, px: 1, cols, rows, cw, ch, bx: (860 - cw * cols) / 2, by: 168 + Math.max(0, H - 190 - ch * rows) * 0.4, gap: 0 };
  try {
    c.drawImage(floor(W, H, 1), 0, 0);
    c.drawImage(backdrop(L), 0, 0);
    dial(c, 430, L.by - 12 - 64, 46, g.t, null);
    for (let i = 0; i < g.rooms.length; i++) if (g.rooms[i].link > i) wire(c, L, i, g.rooms[i].link, 0, false);
    for (let i = 0; i < g.rooms.length; i++) pane(c, g, L, i, 1, { off: 1 });
    for (const l of links) stitch(c, L, l.from, l.to, 1, l.phone, 1.5);
    g.order.forEach((o, n) => knot(c, L, o.i, n + 1, o.by < 0, 1.15));
  } finally {
    L = keepL;
  }
  // 右の布
  c.save();
  c.beginPath();
  c.roundRect(872, 46, 364, 708, 40);
  c.fillStyle = AMBER;
  c.fill();
  c.clip();
  grain(c, W, H, 0.8);
  c.restore();
  c.strokeStyle = '#c97c12';
  c.lineWidth = 4;
  c.lineCap = 'round';
  c.setLineDash([14, 12]);
  c.beginPath();
  c.roundRect(890, 64, 328, 672, 28);
  c.stroke();
  c.setLineDash([]);
  c.fillStyle = NAVY;
  c.strokeStyle = NAVY;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  const put = (text, y, size, w = 1) => {
    c.font = `400 ${size}px ${DOT}`;
    c.lineWidth = w;
    c.fillText(text, 1054, y, 300);
    c.strokeText(text, 1054, y, 300);
  };
  put(`${dayOf(no)}の夜`, 142, 42);
  if (ended.won) {
    put('あくび', 266, 70, 2);
    put(String(ended.n), 420, 220, 6);
    put('回', 560, 84, 2);
  } else {
    put('起きていた', 290, 54);
    put(String(ended.awake), 420, 190, 6);
    put('部屋', 560, 72, 2);
  }
  const [y] = ended.th;
  put(!y ? '見ていただけ' : ended.n === 1 ? `${y.at} ${y.room}号室から` : `いちばん長い糸 ${Math.max(...ended.th.map((q) => q.n))}人`, 668, 27);
  return q.toDataURL('image/jpeg', 0.88);
}
/** みんなの あくびと、首まで掛けた ふとん。 */
function kidsPicture(c, w, h) {
  const keepL = L;
  const { cols, rows } = g;
  const ch = (h * 1.28 - 150) / rows;
  const cw = Math.min(ch * 1.5, (w - 150) / cols);
  L = { vw: w, vh: h, px: 1, cols, rows, cw, ch, bx: (w - cw * cols) / 2, by: 124, gap: 0 };
  try {
    c.drawImage(floor(w, h, 1), 0, 0);
    c.drawImage(backdrop(L), 0, 0);
    dial(c, w / 2, 58, 40, g.t, null);
    const night = { ...g, rooms: g.rooms.map((q) => ({ ...q, state: 'yawn', t0: g.t - 0.6 })) };
    for (let i = 0; i < g.rooms.length; i++) pane(c, night, L, i, 1, { yawn: 0.6, off: 1 });
    c.drawImage(quilt(w, h, 1), 0, L.by + ch * 2.62, w, h);
  } finally {
    L = keepL;
  }
}
/** こどもの えにっき（/kodomo/）へ: この1回の絵と、1文。 */
function toDiary(kids, paint) {
  if (parent === window) return;
  let image;
  try {
    const q = canvasOf(960, 720);
    paint(q.getContext('2d'), 960, 720);
    image = q.toDataURL('image/jpeg', 0.88);
  } catch {
    /* 絵が作れなくても、文は送る */
  }
  try {
    parent.postMessage({ type: 'arcade:result', slug: SLUG, text: kids, kids, image }, location.origin);
  } catch {
    /* サイトの外 */
  }
}
function send() {
  if (parent === window) return;
  const { won, n, awake, th } = ended;
  // 糸の形も送る。★が押した窓、●がうつった人
  const line = th.length < 9 ? th.map((y) => `★${'●'.repeat(y.n - 1)}`).join(' ') : '';
  const text = `おやすみ団地 ${dayOf(no)}の夜\n${won ? (n === 1 ? `ひとあくびで${g.rooms.length}部屋ぜんぶ` : `${g.rooms.length}部屋をあくび${n}回で寝かせた`) : `朝まで起きていたのは${awake}部屋`}${line ? `\n${line}` : ''}`;
  let image;
  try {
    image = photo();
  } catch {
    /* 絵が作れなくても、文は送る */
  }
  try {
    parent.postMessage({ type: 'arcade:result', slug: SLUG, text, image }, location.origin);
  } catch {
    /* サイトの外 */
  }
}

/* ---- 札 ---- */
/** 札の絵: 1部屋だけの団地に、その人を置く。 */
function icon(canvas, who) {
  const c = canvas.getContext('2d');
  const state = canvas.dataset.state ?? 'up';
  const l = { vw: 172, vh: 132, px: 1, cols: 1, rows: 1, cw: 172, ch: 150, bx: 0, by: 2 };
  c.fillStyle = '#c9d0e6';
  c.fillRect(0, 0, 172, 132);
  const q = { i: 0, who, doze: 3, from: state === 'doze' ? 0 : 5.6, home: 0, link: -1, look: 40, state: { yawn: 'yawn', sleep: 'sleep', away: 'away' }[state] ?? 'up', t0: 0 };
  pane(c, { rooms: [q], t: state === 'doze' ? 1.5 : 3.6, kids: false, cols: 1, rows: 1 }, l, 0, 1.2, { yawn: 0.5, off: 1 });
}
const FRESH = {
  neko: ['ねこ', 'いつでもねむい。いつでもうつる'],
  baby: ['赤ちゃん', 'ねて1時間たつと、泣いてとなりを起こす'],
  denwa: ['長電話のふたり', '電話の線を通って、あくびがうつる'],
  yakin: ['夜にはたらく人', '帰ってくるまで部屋はからっぽ'],
  eiga: ['こわいテレビの人', '1回めはがまんする。2回めでうつる'],
};
let after = null;
function sheet(html, cls = '') {
  $('card').className = cls;
  $('card').innerHTML = html;
  for (const q of $('card').querySelectorAll('canvas[data-who]')) icon(q, q.dataset.who);
  $('sheet').hidden = false;
  $('card').querySelector('.main, .btn')?.focus({ preventScroll: true });
}
const thing = (who, state, name, text) => `<li><canvas data-who="${who}" data-state="${state}" width="172" height="132" aria-hidden="true"></canvas><div><b>${name}</b><span>${text}</span></div></li>`;
const STATES = [thing('kodomo', 'up', '明るい窓', '起きている。たたくと目がさめて、1時間ねむくならない'), thing('kodomo', 'doze', 'だいだいの窓', 'ねむそう。押せるし、うつる'), thing('kodomo', 'yawn', 'あくび', '上下左右の、だいだいの窓へうつる'), thing('kodomo', 'sleep', '暗い窓', 'ねむった。たたくと起きる')];
/** はじめる前の札。新しい人が来た夜だけ。 */
function board(i) {
  const { fresh } = nightOf(i);
  after = () => (on = true);
  if (!fresh.length) {
    if (i !== 6) return closeSheet();
    return sheet(`<p class="day">日曜の夜</p><h2 id="cardTitle">今夜は、20部屋。みんな、起きている</h2><button class="btn main" data-do="ok">はじめる</button>`);
  }
  sheet(`<p class="day">${dayOf(i)}の夜</p><h2 id="cardTitle">今夜から</h2><ul class="things">${fresh.map((k) => thing(k, k === 'neko' ? 'doze' : k === 'yakin' ? 'away' : 'up', ...FRESH[k])).join('')}</ul>
    <button class="btn main" data-do="ok">はじめる</button>`);
}
function help() {
  after = null;
  const seen = NIGHTS.flatMap((n, i) => (isOpen(i) ? n.fresh : []));
  sheet(`<h2 id="cardTitle">遊び方</h2><ul class="things">${STATES.join('')}${seen.map((k) => thing(k, k === 'neko' ? 'doze' : k === 'yakin' ? 'away' : 'up', ...FRESH[k])).join('')}</ul>
    <p class="note">みんな、1時間（8秒）ごとに同じ順でねむくなります。時計の長い針が目もりです。どの夜にも、1回で全部ねむる窓と時刻があります。</p>
    <button class="btn main" data-do="ok">とじる</button>`, 'long');
}
function list() {
  after = null;
  const n = Math.max(7, Math.min(63, lastWon() + 2));
  const rows = Array.from({ length: n }, (_, i) => {
    const r = night(i);
    const state = r.best === 1 ? 'ひとあくび' : r.best ? `あくび${r.best}回` : r.tries ? 'もう少し' : isOpen(i) ? 'まだ' : '';
    return `<li><button data-night="${i}" class="${r.best === 1 ? 'full' : ''}" ${isOpen(i) ? '' : 'disabled'}><b>${dayOf(i)}</b><span>${state}</span></button></li>`;
  });
  const old = before ? `<p class="note">前の「おやすみ団地」（あくびの窓を押すゲーム）の記録: ねむり${before.toFixed(1)}時間</p>` : '';
  sheet(`<h2 id="cardTitle">夜をえらぶ</h2><ul class="list">${rows.join('')}</ul>${old}<button class="btn main" data-do="ok">とじる</button>`, 'long');
}
function closeSheet() {
  $('sheet').hidden = true;
  const f = after;
  after = null;
  if (f) f();
}

/* ---- 画面の切りかえ ---- */
function goHome() {
  $('sheet').hidden = true;
  $('end').hidden = true;
  after = null;
  on = false;
  mode = 'title';
  app.classList.remove('done');
  app.dataset.screen = 'title';
  refresh();
}
function current() {
  let i = 0;
  while (night(i).best) i++;
  return i;
}
function refresh() {
  $('goNote').textContent = `${dayOf(current())}の夜`;
  $('titleSound').textContent = sound.on ? '音 入' : '音 切';
  for (const b of ['titleSound', 'sound']) $(b).setAttribute('aria-pressed', String(sound.on));
}
function begin(i) {
  if (i === 0 && !save.first && !save.nights.length) {
    // はじめての人は、3部屋から
    set(0, true);
    on = true;
    return;
  }
  set(i);
  board(i);
}
function again() {
  set(no);
  on = true;
}
function toggleSound() {
  sound.on = !sound.on;
  write(`${SLUG}:sound`, sound.on);
  hush(!sound.on);
  refresh();
  if (sound.on) sfx.tick();
}
$('sheet').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (b?.dataset.night) {
    $('sheet').hidden = true;
    begin(Number(b.dataset.night));
  } else if (b || e.target === $('sheet')) closeSheet();
});
$('end').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (b?.dataset.do === 'see') {
    lesson();
    b.style.visibility = 'hidden';
  } else if (b?.dataset.do === 'again') again();
  else if (b?.dataset.do === 'next') begin(no + 1);
});
$('go').addEventListener('click', () => {
  sfx.wake();
  sfx.tick();
  begin(current());
});
$('goList').addEventListener('click', list);
$('goHelp').addEventListener('click', help);
$('titleSound').addEventListener('click', toggleSound);
$('sound').addEventListener('click', toggleSound);
$('home').addEventListener('click', goHome);
document.addEventListener('visibilitychange', () => {
  prev = performance.now();
  hush(document.hidden || !sound.on);
});
document.fonts?.load('20px DanchiDot', 'ふぁ〜').catch(() => {});

if (KIDS) {
  app.classList.add('kids');
  set(0);
  on = true;
} else refresh();
requestAnimationFrame(frame);

// 調べるとき用（画面の検査から使う）
globalThis.danchi = { state: () => ({ g, L, V, mode, ended, on, save, NIGHT }), begin, photo, run, paint: () => paint(cx), start: closeSheet, tap };
