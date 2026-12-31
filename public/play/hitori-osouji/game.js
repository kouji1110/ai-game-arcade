import { parseRoom, run, openDoors, ahead, walkTo } from './logic.js';
import { ROOMS, turnRoom, turnTake } from './rooms.js';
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
let seen = false; // the clean room has been on show for a while
let turned = false; // on an upright screen a wide room is turned, so that the floor is large enough for a finger

const maxTakes = () => Math.min(5, R.need + 1);
const all = () => [...takes, cur];
const pad = (s) => s.padEnd(R.steps, 'W');

function resim() {
  sim = run(parsed, all(), R.steps);
}

const wantsTurn = (r) => r.map[0].length > r.map.length && innerHeight > innerWidth;
function load(n) {
  roomNo = n;
  turned = wantsTurn(ROOMS[n]);
  R = turned ? turnRoom(ROOMS[n]) : ROOMS[n];
  parsed = parseRoom(R.map);
  takes = [];
  cur = '';
  start();
  screen('play');
  $('roomName').textContent = R.name;
  say(R.hint || `${R.need}人の自分できれいになる。`);
}

/** The device was turned round in the middle of a room: the same steps, in the room as it lies now. */
function turnOver() {
  if (!R || wantsTurn(ROOMS[roomNo]) === turned) return;
  turned = !turned;
  R = turned ? turnRoom(ROOMS[roomNo]) : ROOMS[roomNo];
  parsed = parseRoom(R.map);
  takes = takes.map(turnTake);
  cur = turnTake(cur);
  anim = null;
  queue = [];
  puffs = [];
  says = [];
  resim();
  facesAt(shown);
  settleDoors();
  if (mode === 'auto') play(0.07);
  ui();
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

function say(text, big) {
  $('msg').classList.toggle('big', !!big);
  $('msg').innerHTML = big ? `<strong>${big}</strong><span>${text}</span>` : text;
}

function act(a) {
  if (mode !== 'walk') return;
  if (anim) {
    if (queue.length < 24) queue.push(a);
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
  // a way that turned out to be blocked is not walked on blindly
  if (ev.bumped.includes(takes.length)) queue = [];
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
        ? `時間切れ。ほこりがあと${n}つ。いまの動きは残るので、もう1人の自分がはじめからいっしょに動ける。`
        : `時間切れ。ほこりがあと${n}つ。`
      : `時間切れ。ほこりがあと${n}つ。この部屋は${maxTakes()}人まで。だれかの動きを変えよう。`,
  );
  const box = $('choice');
  box.replaceChildren();
  if (more) button(box, `${takes.length + 2}人目の自分を呼ぶ`, nextSelf, true);
  button(box, `${takes.length + 1}人目をやり直す`, redo, !more);
  if (takes.length) button(box, '1人目からやり直す', () => load(roomNo));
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
      ? 'いまは2人目。1人目はさっきと同じように動く。'
      : roomNo > 2 || !ahead(parsed, sim, takes, 0).some((x) => x.push)
        ? `${takes.length + 1}人目。`
        : `${takes.length + 1}人目。丸い数字は、${takes.length}人目がそこを押すまでの歩数。`,
  );
}
function redo() {
  cur = '';
  start();
  say(`${takes.length + 1}人目をもう一度。`);
}
function undo() {
  if (mode === 'won' || mode === 'auto') return;
  if (cur.length) cur = cur.slice(0, -1);
  else if (takes.length) {
    cur = takes.pop().replace(/W+$/, '');
    say(`${takes.length + 1}人目にもどった。`);
  } else return;
  start();
}
/** Stand still until time runs out, quickly. */
function handOver() {
  if (mode !== 'walk' || anim) return;
  if (shown >= R.steps) return choice(); // gone back to somebody who used every step: nothing is left to wait for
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
  replayAt = -3;
  seen = true;
  [0, 4, 7, 12].forEach((n, i) => tone(392 * 2 ** (n / 12), 0.35, 'triangle', 0.1, i * 0.09));
  const last = doneCount() === ROOMS.length;
  say(used <= R.need ? `${used}人で${ticks}歩。いちばん少ない人数です。` : `${used}人で${ticks}歩。${R.need}人でもできます。`, 'ピカピカ');
  const box = $('choice');
  box.replaceChildren();
  if (last && first) button(box, 'ぜんぶ終わった。茶の間へ', () => tea(true), true);
  else if (roomNo + 1 < ROOMS.length) button(box, `次は「${ROOMS[roomNo + 1].name}」`, () => load(roomNo + 1), true);
  else button(box, 'はじめの画面へ', () => title(), true);
  button(box, used > R.need ? `${R.need}人でやってみる` : 'もう一度', () => load(roomNo));
  let image;
  try {
    image = photo(used);
  } catch {
    /* the words alone will do */
  }
  try {
    parent.postMessage({ type: 'arcade:result', slug: 'hitori-osouji', image, text: `「${R.name}」を${used}人の自分で大そうじ（${ticks}歩）\nきれいにした部屋 ${doneCount()}/${ROOMS.length}・のべ${helpers()}人の自分\n${used <= R.need ? '休んでいた自分は、1人もいない。' : '1人は、出てきたまんがを読んでいた。'}` }, location.origin);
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
  // always lying as in the list of rooms, so that everybody's picture of one room can be compared
  const flat = parseRoom(ROOMS[roomNo].map);
  const done = run(flat, all().map((t) => (turned ? turnTake(t) : t)), R.steps).states.slice(0, sim.cleanAt + 1);
  const end = { people: [], pieces: done.at(-1).pieces, dust: new Set() };
  const trails = all().map((_, i) => done.map((s) => s.people[i]));
  drawPhoto(cv.getContext('2d'), 1280, 800, flat, end, { floor: R.floor, used, name: R.name, words: `${used}人で${sim.cleanAt}歩`, trails });
  return cv.toDataURL('image/jpeg', 0.85);
}

// ---------- the screen round the room ----------
const ARROW = { U: '↑', R: '→', D: '↓', L: '←', W: '待' };
function ui() {
  const now = mode === 'won' || mode === 'choice' ? -1 : shown;
  $('left').textContent = mode === 'won' ? '▶ 再生' : `ほこり${sim.states[shown].dust.size}・あと${R.steps - shown}歩`;
  const rows = [];
  const list = all();
  for (let i = 0; i < maxTakes(); i++) {
    const row = document.createElement('div');
    row.className = i < list.length ? 'row' : 'row empty';
    const b = document.createElement('b');
    b.textContent = `${i + 1}人目`;
    row.style.setProperty('--k', COLORS[i]);
    if (i < list.length) b.style.background = COLORS[i];
    row.append(b);
    for (let t = 0; t < R.steps; t++) {
      const c = document.createElement('i');
      c.textContent = ARROW[(list[i] || '')[t]] || '';
      if (t === now && i < list.length) c.className = 'now';
      else if (i < list.length && (t < now || (now < 0 && list[i][t]))) c.className = 'gone';
      row.append(c);
    }
    rows.push(row);
  }
  $('sheet').replaceChildren(...rows);
  const pick = mode === 'choice' || mode === 'won';
  $('choice').hidden = !pick;
  $('ctrl').hidden = pick;
  $('undo').disabled = mode !== 'walk' || (!cur && !takes.length);
  $('undo').textContent = !cur && takes.length ? `${takes.length}人目に\nもどる` : '1歩もどす';
  $('wait').disabled = mode !== 'walk';
  $('next').disabled = mode !== 'walk';
  $('next').textContent = takes.length + 1 < maxTakes() ? '次の自分へ' : '最後まで待つ';
}

function screen(name) {
  app.dataset.screen = name;
  resize();
}
const nextRoom = () => ROOMS.findIndex((_, i) => !(i in save.best));
function title() {
  const done = doneCount();
  const next = nextRoom();
  $('lead').textContent = done ? '' : '手伝ってくれるのは、\nさっきの自分だけ。';
  $('lead').hidden = !!done;
  $('goText').textContent = done && next >= 0 ? 'つづき' : 'はじめる';
  $('goSub').textContent = done ? ROOMS[Math.max(0, next)].name : '';
  $('goSum').textContent = `${done} / ${ROOMS.length}`;
  $('teaRow').hidden = !done;
  $('goTea').textContent = `茶の間（のべ${helpers()}人が休憩中）`;
  $('go').onclick = () => load(next < 0 ? 0 : next);
  screen('title');
}
/** 茶の間: いままでの自分が、みんな大の字で休んでいる。ぜんぶ終わると年が明ける */
let ending = false;
function tea(end = false) {
  ending = end;
  const all = doneCount() === ROOMS.length;
  $('teaSay').textContent = all ? `年が明けました。\nのべ${helpers()}人の自分、おつかれさま。` : `のべ${helpers()}人の自分が大の字。`;
  if (end) [0, 1, 2].forEach((i) => tone(98, 2.4, 'sine', 0.35, i * 2.2));
  screen('tea');
}
/** その人数の「大」を、版を重ねて */
const crew = (n) => Array.from({ length: n }, (_, i) => `<svg viewBox="-170 -145 340 360" aria-hidden="true"><path fill="${COLORS[i % 5]}" d="M41-97A41 41 0 1 1-41-97 41 41 0 1 1 41-97zM-28-72H28V-30H112Q128-32 138-58L166-46Q152 22 112 22H31Q44 118 136 162L104 212Q18 164 0 74-18 164-104 212L-136 162Q-44 118-31 22H-112Q-152 22-166-46L-138-58Q-128-32-112-30H-28z"/></svg>`).join('');
function rooms() {
  const grid = $('roomGrid');
  grid.replaceChildren(
    ...ROOMS.map((r, i) => {
      const b = document.createElement('button');
      b.className = i in save.best ? 'room done' : 'room';
      b.textContent = r.name;
      const s = document.createElement('small');
      const n = save.best[i];
      s.innerHTML = n ? `${crew(n)}<span>${n}人${n > r.need ? `（${r.need}人でも）` : 'でできた'}</span>` : `${r.need}人でできる`;
      b.append(s);
      b.addEventListener('click', () => load(i));
      return b;
    }),
  );
  $('roomsSum').textContent = `${doneCount()} / ${ROOMS.length}`;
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
addEventListener('resize', () => {
  if (app.dataset.screen === 'play') turnOver();
  resize();
});

function frame(dt) {
  time += dt;
  if (app.dataset.screen === 'tea') {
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
      // the clean room stays: when it went back at once, the dust was what one saw of a room just finished
      if (shown >= sim.cleanAt && !seen) {
        replayAt = -4;
        seen = true;
      } else if (shown >= sim.cleanAt) {
        seen = false;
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
  view.s = Math.floor(Math.min((W - 12) / cw, (H - 8) / ch, 150) * dpr) / dpr;
  const left = Math.round(((W - view.s * cw) / 2) * dpr) / dpr;
  const up = Math.round(((H - view.s * ch) / 2) * dpr) / dpr;
  view.ox = left - Math.round(view.s * rim * dpr) / dpr;
  view.oy = up - Math.round(view.s * top * dpr) / dpr;
  c.save();
  c.beginPath();
  c.rect(left, up, view.s * cw, view.s * ch);
  c.clip();
  const list = all();
  const finished = mode === 'won' && !anim && shown >= sim.cleanAt;
  drawRoom(c, view, parsed, from, to, k, {
    floor: R.floor,
    time: calm ? 0 : time,
    doorOpen,
    puffs,
    says,
    // everything walked so far, one plate over the other; and where the earlier selves are going
    trails: list.map((_, i) => sim.states.slice(0, shown + 1).map((s) => s.people[i])),
    ahead: mode === 'walk' ? ahead(parsed, sim, takes, shown) : [],
    strained: anim ? anim.ev.strained : [],
    bumped: anim ? anim.ev.bumped : [],
    people: list.map((_, i) => {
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
      };
    }),
  });
  // the day goes by: morning light to lamplight
  const h = roomNo / Math.max(1, ROOMS.length - 1);
  c.fillStyle = h < 0.5 ? `rgba(255,203,0,${h * 0.1})` : `rgba(42,78,156,${(h - 0.5) * 0.3})`;
  c.fillRect(0, 0, W, H);
  c.restore();
}
/** The first move is shown on the floor itself: from yourself to the dust. */
function firstMove() {
  const hand = window.FirstHand;
  const on = app.dataset.screen === 'play' && roomNo === 0 && mode === 'walk' && !cur && takes.length < 2 && !(0 in save.best);
  if (!on) return hand?.hide();
  const dust = [...sim.states.at(-1).dust].sort((a, b) => a - b)[0];
  if (dust === undefined) return hand?.hide();
  const at = (cell) => {
    const b = board.getBoundingClientRect();
    return { x: b.left + view.ox + ((cell % parsed.w) + 0.5) * view.s, y: b.top + view.oy + (Math.floor(cell / parsed.w) + 0.5) * view.s };
  };
  hand?.show({ key: `take${takes.length}`, at: () => (view.W ? [at(parsed.start), at(dust)] : null), text: takes.length ? '2人目は こっち' : 'ほこりまで なぞる', side: 'up', ...(turned && { label: () => ({ x: innerWidth - 90, y: at(parsed.start).y + (takes.length ? 1 : -1) * view.s }) }) });
}
let last = performance.now();
function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  frame(dt);
  firstMove();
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
    // Space on a focused button presses that button
    if (e.code === 'Space' && e.target.closest?.('.ctrl, .bar')) return;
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
// The floor is the control. A finger draws the way and the self follows, square by square;
// a press on a square walks there, a press on yourself waits, a press on a chest beside you pushes it.
const cellAt = (e) => {
  const b = board.getBoundingClientRect();
  const x = Math.floor((e.clientX - b.left - view.ox) / view.s);
  const y = Math.floor((e.clientY - b.top - view.oy) / view.s);
  return x < 0 || y < 0 || x >= parsed.w || y >= parsed.h ? -1 : y * parsed.w + x;
};
const STEP = () => ({ U: -parsed.w, R: 1, D: parsed.w, L: -1 });
/** Where the self will stand once everything asked for is walked. */
function planned() {
  const p = sim.states[anim ? shown + 1 : shown].people.at(-1);
  return queue.reduce((q, a) => q + (STEP()[a] || 0), p);
}
function go(cell) {
  if (mode !== 'walk' || cell < 0) return;
  const from = planned();
  if (cell === from) return;
  const beside = Object.entries(STEP()).find(([, d]) => from + d === cell);
  if (beside) return parsed.wall[cell] ? undefined : act(beside[0]);
  const way = walkTo(parsed, sim.states[anim ? shown + 1 : shown], from, cell);
  for (const a of way || []) act(a);
}
let drag = null;
$('stage').addEventListener('pointerdown', (e) => {
  if (mode !== 'walk') return;
  const cell = cellAt(e);
  // A drag that begins away from the self is a swipe: it leads the self by as much as the finger moves, not to the finger
  // (three testers in a row walked down first because their finger lay below).
  drag = { id: e.pointerId, cell, home: planned(), from: { x: e.clientX, y: e.clientY }, self: cell === planned(), moved: false };
});
$('stage').addEventListener('pointermove', (e) => {
  if (!drag || e.pointerId !== drag.id) return;
  let cell = cellAt(e);
  if (!drag.self) {
    const x = (drag.home % parsed.w) + Math.round((e.clientX - drag.from.x) / view.s);
    const y = Math.floor(drag.home / parsed.w) + Math.round((e.clientY - drag.from.y) / view.s);
    if (!drag.moved && y * parsed.w + x === drag.home) return;
    cell = x < 0 || y < 0 || x >= parsed.w || y >= parsed.h ? -1 : y * parsed.w + x;
  }
  if (cell === drag.cell) return;
  drag.cell = cell;
  drag.moved = true;
  go(cell);
});
addEventListener('pointerup', () => {
  if (drag && !drag.moved) drag.self ? act('W') : go(drag.cell);
  drag = null;
});
addEventListener('pointercancel', () => (drag = null));
$('undo').addEventListener('click', undo);
// 「待つ」は押しつづけられる: 9回つづけて押すのは、作業だった（試した人の声）
let waits = 0;
{
  const b = $('wait');
  let hold = 0;
  let held = false;
  const stop = () => {
    clearInterval(hold);
    hold = 0;
  };
  b.addEventListener('pointerdown', (e) => {
    if (e.button || mode !== 'walk') return;
    held = false;
    stop();
    const from = performance.now();
    hold = setInterval(() => {
      if (mode !== 'walk' || cur.length >= R.steps) return stop();
      if (performance.now() - from < 350 || anim) return;
      held = true;
      act('W');
    }, 30);
  });
  for (const t of ['pointerup', 'pointercancel', 'blur']) addEventListener(t, stop);
  b.addEventListener('contextmenu', (e) => e.preventDefault());
  b.addEventListener('click', () => {
    if (held) return void (held = false);
    act('W');
    if (++waits === 3) say('押しつづけると、つづけて待ちます。');
  });
}
$('next').addEventListener('click', handOver);
$('home').addEventListener('click', () => title());
$('roomsBack').addEventListener('click', () => title());
$('teaBack').addEventListener('click', () => title());
$('goTea').addEventListener('click', () => tea());
$('goRooms').addEventListener('click', rooms);
$('sound').addEventListener('click', () => {
  save.sound = !save.sound;
  $('sound').setAttribute('aria-pressed', String(save.sound));
  store();
});
$('sound').setAttribute('aria-pressed', String(save.sound));

title();
requestAnimationFrame(loop);
