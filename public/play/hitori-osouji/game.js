import { parseRoom, run, openDoors } from './logic.js';
import { ROOMS } from './rooms.js';
import { COLORS, drawRoom, drawRest, drawPhoto } from './draw.js';

const $ = (id) => document.getElementById(id);
const app = $('app');
const SAVE = 'hitori-osouji:save';
const TICK = 0.15;
const REPLAY_TICK = 0.3;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------- what is remembered: the fewest people used in each room ----------
let save = { best: {}, sound: true };
try {
  const raw = JSON.parse(localStorage.getItem(SAVE) || 'null');
  if (raw && typeof raw.best === 'object' && raw.best) {
    save.sound = raw.sound !== false;
    for (const [k, v] of Object.entries(raw.best)) if (ROOMS[k] && Number.isInteger(v) && v > 0 && v < 9) save.best[k] = v;
  }
} catch {
  /* private window: start fresh */
}
const doneCount = () => Object.keys(save.best).length;
const helpers = () => Object.values(save.best).reduce((a, b) => a + b, 0);
function store() {
  try {
    localStorage.setItem(SAVE, JSON.stringify(save));
    if (doneCount()) {
      localStorage.setItem('arcade:record:hitori-osouji', JSON.stringify({ label: `${doneCount()}部屋・のべ${helpers()}人の自分`, updatedAt: Date.now() }));
    }
  } catch {
    /* nothing to do */
  }
}

// ---------- sound: each of me has a note, so the replay is a small tune ----------
let ac = null;
function tone(freq, len = 0.12, type = 'triangle', vol = 0.12, at = 0) {
  if (!save.sound) return;
  try {
    ac ||= new (window.AudioContext || window.webkitAudioContext)();
    if (ac.state === 'suspended') ac.resume();
    const t = ac.currentTime + at;
    const o = ac.createOscillator();
    const g = ac.createGain();
    o.type = type;
    o.frequency.value = freq;
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0008, t + len);
    o.connect(g).connect(ac.destination);
    o.start(t);
    o.stop(t + len + 0.02);
  } catch {
    /* no sound here */
  }
}
const SCALE = [0, 2, 4, 7, 9, 12, 14, 16];
const NOTE = { U: 3, R: 2, D: 0, L: 1 };
function tickSound(acts, ev) {
  acts.forEach((a, i) => {
    if (a in NOTE) tone(196 * 2 ** ((SCALE[(NOTE[a] + i * 2) % 8] + (i === 0 ? 0 : 5)) / 12), 0.13, 'triangle', 0.07);
  });
  if (ev.moved.length) tone(82, 0.22, 'sine', 0.3);
  else if (ev.strained.length) tone(110, 0.1, 'square', 0.03);
  if (ev.swept.length) tone(1320, 0.08, 'sine', 0.06, 0.04);
}

// ---------- state ----------
let roomNo = 0;
let R = null; // the room as data
let parsed = null;
let takes = []; // finished takes
let cur = ''; // the take being walked now
let mode = 'walk'; // walk | auto (standing still to the end) | choice | won
let shown = 0; // the tick on screen
let anim = null; // { t, from, to, ev, dur }
let sim = null;
let queue = [];
let faces = [];
let puffs = [];
let says = [];
let doorOpen = new Map();
let time = 0;
let replayAt = 0;

const maxTakes = () => Math.min(5, R.need + 1);
const all = () => [...takes, cur];
const pad = (s) => s.padEnd(R.steps, 'W');

function resim() {
  sim = run(parsed, all(), R.steps);
}

function load(n) {
  roomNo = n;
  R = ROOMS[n];
  parsed = parseRoom(R.map);
  takes = [];
  cur = '';
  start();
  screen('play');
  $('roomName').textContent = R.name;
  say(R.hint || `${R.need}人の自分で、きれいになります。`);
}

/** Begin a take from the first tick (or stand at the end of `cur` after going back). */
function start() {
  mode = 'walk';
  anim = null;
  queue = [];
  says = [];
  puffs = [];
  resim();
  shown = cur.length;
  facesAt(shown);
  settleDoors();
  ui();
}

function facesAt(t) {
  faces = all().map((k) => {
    for (let i = t - 1; i >= 0; i--) if (k[i] && k[i] !== 'W') return k[i];
    return 'D';
  });
}
function settleDoors() {
  const open = openDoors(parsed, sim.states[shown]);
  doorOpen = new Map(parsed.doors.map((d) => [d.cell, open.has(d.cell) ? 1 : 0]));
}

function say(text) {
  $('msg').textContent = text;
}

function act(a) {
  if (mode !== 'walk') return;
  if (anim) {
    if (queue.length < 2) queue.push(a);
    return;
  }
  if (cur.length >= R.steps) return;
  cur += a;
  resim();
  play(TICK);
}

function play(dur) {
  const ev = sim.events[shown];
  const acts = all().map((k) => k[shown] || 'W');
  acts.forEach((a, i) => a !== 'W' && (faces[i] = a));
  says = [];
  if (ev.moved.length) {
    const i = acts.findIndex((a, j) => a !== 'W' && sim.states[shown + 1].people[j] !== sim.states[shown].people[j] && touches(j, a, ev.moved));
    if (i >= 0) says.push({ i, text: parsed.pieces[ev.moved[0]].weight > 1 ? 'せーの！' : 'よいしょ' });
  } else if (ev.strained.length) {
    const i = acts.findIndex((a, j) => ev.bumped.includes(j) && touches(j, a, ev.strained));
    if (i >= 0) says.push({ i, text: 'うごかない…' });
  }
  tickSound(acts, ev);
  anim = { t: 0, from: shown, ev, dur, acts };
}
function touches(j, a, list) {
  const d = { U: -parsed.w, D: parsed.w, L: -1, R: 1 }[a];
  const s = sim.states[shown];
  return list.some((k) => parsed.pieces[k].off.some((o) => s.pieces[k] + o === s.people[j] + d));
}

function landed() {
  const ev = anim.ev;
  ev.swept.forEach((cell) => puffs.push({ cell, t: time }));
  puffs = puffs.filter((p) => time - p.t < 1);
  shown = anim.from + 1;
  anim = null;
  if (mode === 'won') return;
  const s = sim.states[shown];
  if (!s.dust.size) return won();
  if (mode === 'auto') {
    if (shown < R.steps) play(0.07);
    else choice();
  } else if (cur.length >= R.steps) choice();
  else if (queue.length) act(queue.shift());
  ui();
}

/** Out of steps with dust left: leave this self behind and be the next one, or walk it again. */
function choice() {
  mode = 'choice';
  queue = [];
  const n = sim.states[R.steps].dust.size;
  const more = takes.length + 1 < maxTakes();
  say(
    more
      ? takes.length === 0 && roomNo === 0
        ? `時間切れ。ほこりが、あと${n}つ。でも、いまの動きは残ります。もう1人の自分が、はじめからいっしょに動けます。`
        : `時間切れ。ほこりが、あと${n}つ。`
      : `時間切れ。ほこりが、あと${n}つ。この部屋は${maxTakes()}人まで。だれかの動きを変えましょう。`,
  );
  const box = $('choice');
  box.replaceChildren();
  if (more) button(box, `${takes.length + 2}人目の自分を呼ぶ`, nextSelf, true);
  button(box, `${takes.length + 1}人目を、はじめからやり直す`, redo, !more);
  if (takes.length) button(box, '1人目から、ぜんぶやり直す', () => load(roomNo));
  ui();
}
function button(box, text, fn, main) {
  const b = document.createElement('button');
  b.className = main ? 'btn main' : 'btn';
  b.textContent = text;
  b.addEventListener('click', fn);
  box.append(b);
  return b;
}
function nextSelf() {
  takes.push(pad(cur));
  cur = '';
  start();
  say(
    takes.length === 1 && roomNo === 0
      ? 'いまのあなたは2人目。1人目は、さっきと同じように動きます。右のほこりへ。'
      : roomNo > 2
        ? `${takes.length + 1}人目。`
        : `${takes.length + 1}人目。ほかの自分は、あなたが1歩動くと1歩動きます。▶は、次に行く向き。`,
  );
}
function redo() {
  cur = '';
  start();
  say(`${takes.length + 1}人目を、はじめから。`);
}
function undo() {
  if (mode === 'won' || mode === 'auto') return;
  if (cur.length) cur = cur.slice(0, -1);
  else if (takes.length) {
    cur = takes.pop().replace(/W+$/, '');
    say(`${takes.length + 1}人目にもどりました。`);
  } else return;
  start();
}
/** Stand still until time runs out, quickly. */
function handOver() {
  if (mode !== 'walk' || anim) return;
  cur = pad(cur);
  resim();
  mode = 'auto';
  queue = [];
  ui();
  play(0.07);
}

function won() {
  mode = 'won';
  queue = [];
  const used = all().length;
  const ticks = shown;
  const first = !(roomNo in save.best);
  const before = save.best[roomNo];
  if (first || used < before) save.best[roomNo] = used;
  store();
  replayAt = -1.1;
  [0, 4, 7, 12].forEach((n, i) => tone(392 * 2 ** (n / 12), 0.35, 'triangle', 0.1, i * 0.09));
  const last = doneCount() === ROOMS.length;
  say(used <= R.need ? `ピカピカ！ ${used}人で${ticks}歩。これがいちばん少ない人数です。` : `ピカピカ！ ${used}人で${ticks}歩。${R.need}人でもできるようです。`);
  const box = $('choice');
  box.replaceChildren();
  if (last && first) button(box, 'ぜんぶ終わった。茶の間へ', () => title(true), true);
  else if (roomNo + 1 < ROOMS.length) button(box, `次は「${ROOMS[roomNo + 1].name}」`, () => load(roomNo + 1), true);
  else button(box, '茶の間へもどる', () => title(false), true);
  button(box, used > R.need ? `${R.need}人でやってみる` : 'もう一度この部屋を', () => load(roomNo));
  let image;
  try {
    image = photo(used);
  } catch {
    /* the words alone will do */
  }
  try {
    parent.postMessage({ type: 'arcade:result', slug: 'hitori-osouji', image, text: `「${R.name}」を、${used}人の自分で大そうじ（${ticks}歩）\nきれいにした部屋 ${doneCount()}/${ROOMS.length}・のべ${helpers()}人の自分` }, location.origin);
  } catch {
    /* opened on its own */
  }
  ui();
}

/** The picture to send: the clean room, and everyone who did it (all of them me) lined up. */
function photo(used) {
  const cv = document.createElement('canvas');
  cv.width = 1280;
  cv.height = 800;
  const end = { people: [], pieces: sim.states[sim.states.length - 1].pieces, dust: new Set() };
  drawPhoto(cv.getContext('2d'), 1280, 800, parsed, end, { floor: R.floor, used });
  return cv.toDataURL('image/jpeg', 0.85);
}

// ---------- the screen round the room ----------
const ARROW = { U: '↑', R: '→', D: '↓', L: '←', W: '・' };
function ui() {
  const now = mode === 'won' || mode === 'choice' ? -1 : shown;
  $('left').textContent = mode === 'won' ? '' : `あと${R.steps - shown}歩`;
  const rows = [];
  const list = all();
  for (let i = 0; i < maxTakes(); i++) {
    const row = document.createElement('div');
    row.className = i < list.length ? 'row' : 'row empty';
    const b = document.createElement('b');
    b.textContent = `${i + 1}人目`;
    b.style.background = i < list.length ? COLORS[i] : 'transparent';
    if (i >= list.length) b.style.color = 'var(--sub)';
    row.append(b);
    for (let t = 0; t < R.steps; t++) {
      const c = document.createElement('i');
      c.textContent = ARROW[(list[i] || '')[t]] || '';
      if (t === now && i < list.length) c.className = 'now';
      else if (t < now) c.className = 'gone';
      row.append(c);
    }
    rows.push(row);
  }
  $('sheet').replaceChildren(...rows);
  const pick = mode === 'choice' || mode === 'won';
  $('choice').hidden = !pick;
  $('ctrl').hidden = pick;
  $('undo').disabled = mode !== 'walk' || (!cur && !takes.length);
  $('undo').textContent = !cur && takes.length ? `${takes.length}人目にもどる` : '1歩もどす';
  $('again').disabled = mode !== 'walk' || !cur;
  $('next').disabled = mode !== 'walk';
  $('next').textContent = takes.length + 1 < maxTakes() ? '次の自分へ' : '最後まで待つ';
}

function screen(name) {
  app.dataset.screen = name;
  resize();
}
let ending = false;
function title(end = false) {
  ending = end;
  const n = helpers();
  const done = doneCount();
  const next = ROOMS.findIndex((_, i) => !(i in save.best));
  $('lead').textContent =
    done === ROOMS.length
      ? `年が明けました。\nのべ${n}人の自分、おつかれさま。`
      : done
        ? `${done}部屋おわりました。\nのべ${n}人の自分が休んでいます。`
        : '手伝ってくれるのは、さっきの自分だけ。';
  $('go').textContent = done === ROOMS.length ? 'もう一度「玄関」から' : done ? `つづき「${ROOMS[next].name}」` : 'はじめる';
  $('go').onclick = () => load(next < 0 ? 0 : next);
  if (end) [0, 1, 2].forEach((i) => tone(98, 2.4, 'sine', 0.35, i * 2.2));
  screen('title');
}
function rooms() {
  const grid = $('roomGrid');
  grid.replaceChildren(
    ...ROOMS.map((r, i) => {
      const b = document.createElement('button');
      b.className = i in save.best ? 'room done' : 'room';
      b.textContent = r.name;
      const s = document.createElement('small');
      s.textContent = i in save.best ? (save.best[i] <= r.need ? `${save.best[i]}人でできた` : `${save.best[i]}人でできた（${r.need}人でも）`) : `${r.need}人でできる`;
      b.append(s);
      b.addEventListener('click', () => load(i));
      return b;
    }),
  );
  $('roomsSum').textContent = `${doneCount()} / ${ROOMS.length} 部屋`;
  screen('rooms');
}

// ---------- drawing ----------
const board = $('board');
const rest = $('rest');
const view = { s: 40, ox: 0, oy: 0, W: 0 };
function resize() {
  for (const c of [board, rest]) {
    const b = c.getBoundingClientRect();
    if (!b.width) continue;
    const dpr = Math.min(3, window.devicePixelRatio || 1);
    c.width = Math.round(b.width * dpr);
    c.height = Math.round(b.height * dpr);
    c.dataset.dpr = dpr;
  }
}
new ResizeObserver(resize).observe($('stage'));
addEventListener('resize', resize);

function frame(dt) {
  time += dt;
  if (app.dataset.screen === 'title') {
    const dpr = +rest.dataset.dpr || 1;
    const c = rest.getContext('2d');
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    const done = doneCount();
    drawRest(c, rest.width / dpr, rest.height / dpr, Math.max(1, helpers()), calm ? 0 : time, done === ROOMS.length ? 1 : done / ROOMS.length, ending || done === ROOMS.length);
    return;
  }
  if (app.dataset.screen !== 'play' || !parsed) return;
  if (mode === 'won' && !anim) {
    replayAt += dt;
    if (replayAt >= 0 && replayAt < 50) {
      if (shown >= sim.cleanAt) {
        replayAt = -1.4;
        shown = 0;
        facesAt(0);
        settleDoors();
        says = [];
      } else play(REPLAY_TICK);
    }
  }
  if (anim) {
    anim.t += dt / anim.dur;
    if (anim.t >= 1) landed();
  }
  const from = sim.states[shown];
  const to = anim ? sim.states[shown + 1] : from;
  const k = anim ? anim.t : 1;
  const open = openDoors(parsed, k > 0.5 ? to : from);
  for (const d of parsed.doors) {
    const v = doorOpen.get(d.cell) || 0;
    doorOpen.set(d.cell, v + ((open.has(d.cell) ? 1 : 0) - v) * Math.min(1, dt * 16));
  }
  const dpr = +board.dataset.dpr || 1;
  const W = board.width / dpr;
  const H = board.height / dpr;
  const c = board.getContext('2d');
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  c.clearRect(0, 0, W, H);
  view.W = W;
  // the outer walls are cut to a thin rim, so the floor gets the room
  const top = 0.32;
  const rim = 0.62;
  const cw = parsed.w - rim * 2;
  const ch = parsed.h - top - rim;
  view.s = Math.floor(Math.min((W - 12) / cw, (H - 8) / ch, 96) * dpr) / dpr;
  const left = Math.round(((W - view.s * cw) / 2) * dpr) / dpr;
  const up = Math.round(((H - view.s * ch) / 2) * dpr) / dpr;
  view.ox = left - Math.round(view.s * rim * dpr) / dpr;
  view.oy = up - Math.round(view.s * top * dpr) / dpr;
  c.save();
  c.beginPath();
  c.roundRect(left, up, view.s * cw, view.s * ch, view.s * 0.22);
  c.clip();
  const list = all();
  const finished = mode === 'won' && !anim && shown >= sim.cleanAt;
  drawRoom(c, view, parsed, from, to, k, {
    floor: R.floor,
    time: calm ? 0 : time,
    doorOpen,
    puffs,
    says,
    strained: anim ? anim.ev.strained : [],
    bumped: anim ? anim.ev.bumped : [],
    people: list.map((kk, i) => {
      const a = anim ? anim.acts[i] : 'W';
      const pushing = anim && a !== 'W' && touches(i, a, [...anim.ev.moved, ...anim.ev.strained]);
      return {
        color: COLORS[i],
        num: i + 1,
        me: i === list.length - 1 && mode !== 'won',
        act: a,
        face: finished ? 'D' : faces[i],
        push: pushing,
        happy: finished,
        sweep: anim && a !== 'W' ? k : 0,
        next: mode === 'walk' && i < takes.length ? kk[shown] : '',
      };
    }),
  });
  // the day goes by: morning light to lamplight
  const h = roomNo / Math.max(1, ROOMS.length - 1);
  c.fillStyle = h < 0.5 ? `rgba(255,214,120,${0.02 + h * 0.2})` : `rgba(40,34,92,${(h - 0.5) * 0.36})`;
  c.fillRect(0, 0, W, H);
  c.restore();
}
let last = performance.now();
function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  frame(dt);
  requestAnimationFrame(loop);
}

// ---------- input ----------
const KEYS = { ArrowUp: 'U', KeyW: 'U', ArrowRight: 'R', KeyD: 'R', ArrowDown: 'D', KeyS: 'D', ArrowLeft: 'L', KeyA: 'L', Space: 'W' };
addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (app.dataset.screen !== 'play') {
    if (['ArrowUp', 'ArrowDown', 'Space'].includes(e.code) && e.target === document.body) e.preventDefault();
    if (app.dataset.screen === 'title' && ['Enter', 'Space'].includes(e.code) && e.target === document.body) $('go').click();
    return;
  }
  const a = KEYS[e.code];
  if (a) {
    // Space on a focused button presses that button, except on the direction pad
    if (e.code === 'Space' && e.target.closest?.('.choice, .bar, .acts')) return;
    e.preventDefault();
    if (e.code === 'Space' && (mode === 'choice' || mode === 'won')) {
      if (!e.repeat) $('choice').firstElementChild?.click();
      return;
    }
    if (!e.repeat || !anim) act(a);
  } else if (e.code === 'KeyZ' || e.code === 'Backspace') {
    e.preventDefault();
    undo();
  } else if (e.code === 'KeyR') redoKey();
  else if (e.code === 'KeyN') mode === 'choice' && takes.length + 1 < maxTakes() ? nextSelf() : handOver();
  else if (e.code === 'KeyM') $('sound').click();
  else if (e.code === 'Enter' && e.target === document.body && (mode === 'choice' || mode === 'won')) $('choice').firstElementChild?.click();
});
function redoKey() {
  if (mode === 'won') load(roomNo);
  else if (mode !== 'auto') redo();
}
document.querySelectorAll('.pad button').forEach((b) => {
  b.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    act(b.dataset.a);
  });
  b.addEventListener('click', (e) => e.detail === 0 && act(b.dataset.a)); // keyboard and screen readers
});
// swipe on the room, or tap to the side of yourself
let down = null;
$('stage').addEventListener('pointerdown', (e) => {
  down = { x: e.clientX, y: e.clientY, moved: false };
});
$('stage').addEventListener('pointermove', (e) => {
  if (!down) return;
  const dx = e.clientX - down.x;
  const dy = e.clientY - down.y;
  if (Math.max(Math.abs(dx), Math.abs(dy)) < 34) return;
  act(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'R' : 'L') : dy > 0 ? 'D' : 'U');
  down = { x: e.clientX, y: e.clientY, moved: true };
});
addEventListener('pointerup', (e) => {
  if (down && !down.moved && mode === 'walk') {
    const b = board.getBoundingClientRect();
    const p = sim.states[shown].people.at(-1);
    const dx = (e.clientX - b.left - view.ox) / view.s - ((p % parsed.w) + 0.5);
    const dy = (e.clientY - b.top - view.oy) / view.s - (Math.floor(p / parsed.w) + 0.5);
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 0.5) act('W');
    else act(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'R' : 'L') : dy > 0 ? 'D' : 'U');
  }
  down = null;
});
addEventListener('pointercancel', () => (down = null));
$('undo').addEventListener('click', undo);
$('again').addEventListener('click', redo);
$('next').addEventListener('click', handOver);
$('home').addEventListener('click', () => title());
$('roomsBack').addEventListener('click', () => title());
$('goRooms').addEventListener('click', rooms);
$('sound').addEventListener('click', () => {
  save.sound = !save.sound;
  $('sound').setAttribute('aria-pressed', String(save.sound));
  store();
});
$('sound').setAttribute('aria-pressed', String(save.sound));

title();
requestAnimationFrame(loop);
