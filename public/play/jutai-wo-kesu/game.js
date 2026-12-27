import { DT, GOOD, PUSH, WIDE, coach, createRun, done, gapOf, standing, step } from './sim.js';
import { STAGES, dailyRoad, plan, record } from './stages.js';
import { FONT, HI, drawQueue, drawRoad, layout } from './draw.js';
import { drawBoard, makeBoard } from './board.js';
import { STAND, newWave, trackFront, trackWave } from './wave.js';
import { coachRing, createRing, flows, stepRing } from './ring.js';
import { drawRing, makeRing } from './ring-draw.js';
import { OTHER, mistake, note, rescue, rolledOn, wouldStand } from './replay.js';
import { openFilm, share, sign } from './film.js';
import { makeUe } from './ue-game.js';

const SLUG = 'jutai-wo-kesu';
const $ = (id) => document.getElementById(id);
const app = $('app');
const view = $('view');
const g = view.getContext('2d');
const touch = matchMedia('(pointer: coarse)').matches;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

function read(key, or) {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? or;
  } catch {
    return or;
  }
}
function write(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* private window: play without a memory */
  }
}
const today = () => new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);

/** Best seconds saved per stage: { toilet: 21, … }. A stage is there only once it was cleared. */
let best = read(`${SLUG}:best`, {});
if (!best || typeof best !== 'object' || Array.isArray(best)) best = {};

let screen = 'title';
/** まるい道（はじめの40秒）のとき: { run, … }。 */
let ring = null;
let scene = null;
let stage = null;
let usual = null;
let run = null;
/** The pedal of this drive, tick by tick: enough to drive it again (replay.js). */
let hand = [];
let down = false;
let fast = false;
let acc = 0;
let prev = 0;
let notes = 0;
/** The introduction of a road: seconds so far, or null once the cars drive. */
let ready = null;
let film = null;

/* ---------- sound ---------- */

let sound = read(`${SLUG}:sound`, true) !== false;
let ac = null;
let engine = null;
function wake() {
  if (!sound) return;
  try {
    if (!ac) {
      ac = new AudioContext();
      const osc = ac.createOscillator();
      osc.type = 'triangle';
      const low = ac.createBiquadFilter();
      low.type = 'lowpass';
      low.frequency.value = 260;
      const gain = ac.createGain();
      gain.gain.value = 0;
      osc.connect(low).connect(gain).connect(ac.destination);
      osc.start();
      engine = { osc, gain };
    }
    if (ac.state === 'suspended') ac.resume();
  } catch {
    ac = null;
  }
}
function tone(freq, len, vol, type = 'sine', when = 0) {
  if (!sound || !ac) return;
  const t = ac.currentTime + when;
  const o = ac.createOscillator();
  const v = ac.createGain();
  o.type = type;
  o.frequency.value = freq;
  v.gain.setValueAtTime(0, t);
  v.gain.linearRampToValueAtTime(vol, t + 0.012);
  v.gain.exponentialRampToValueAtTime(0.0001, t + len);
  o.connect(v).connect(ac.destination);
  o.start(t);
  o.stop(t + len + 0.05);
}
function hum() {
  if (!engine) return;
  const on = sound && screen === 'play' && !fast && ready === null && !document.hidden;
  const v = !on ? 0 : ring ? ring.run.cars[0].v : run.cars[run.me].v;
  engine.osc.frequency.setTargetAtTime(38 + v * 3.4 + (down ? 9 : 0), ac.currentTime, 0.12);
  engine.gain.gain.setTargetAtTime(on ? (down ? 0.1 : 0.05) : 0, ac.currentTime, 0.1);
}
const SCALE = [0, 2, 4, 7, 9];
/** Every car that arrives rings one note higher than the last. */
function chime(n) {
  const k = SCALE[n % 5] + 12 * Math.floor(n / 5);
  tone(196 * 2 ** (Math.min(k, 46) / 12), 0.7, 0.07);
}
/** Every car that comes to stand knocks one note lower than the last. */
const knock = (n) => tone(330 * 2 ** (-Math.min(n, 14) / 12), 0.13, 0.09, 'square');
/** A wave from ahead: every car it runs through ticks one note higher, until it is the player's turn. */
const tickAhead = (n) => tone(392 * 2 ** (n / 12), 0.09, 0.05, 'triangle');
const squeal = () => tone(150, 0.25, 0.12, 'square');

/* ---------- words ---------- */

const mmss = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const clock = () => (ring ? ring.run.t : run ? run.t : 0);
let sayUntil = 0;
function say(text, seconds = 3.5) {
  if ($('say').textContent !== text) $('say').textContent = text;
  sayUntil = clock() + seconds;
}
const hush = () => {
  if (clock() > sayUntil && $('say').textContent) $('say').textContent = '';
};
/** What the person beside you says. */
function voice(text) {
  if ($('voiceText').textContent !== text) $('voiceText').textContent = text;
}

/* ---------- the cars that stand because of your brake ---------- */

let wave = null;
/** The waves on their way from ahead. */
let front = [];
let counts = new Map();
let fresh = new Map();
function newCounts(w) {
  wave = w;
  counts = new Map();
  fresh = new Map();
}
function count(no) {
  counts.set(no, counts.size + 1);
  fresh.set(no, 0);
  knock(counts.size);
}

/* ---------- the cars that did not have to stand ---------- */

/** The drive as it was when each wave set out ahead, and who has come to stand since then. */
let kept = [];
/** After a wave went out: who would stand now with an ordinary driver, and who rolled on instead. */
let spare = null;
/** Seconds the yellow numbers stay after the last one. */
const STAY = 4;
function newSpare() {
  kept = [];
  spare = null;
}
function sparing(ahead) {
  for (const k of kept) note(k.stood, run);
  if (ahead?.born) kept = [...kept.slice(-2), { t: run.t, run: structuredClone(run), stood: [] }];
  if (ahead?.gone) {
    const from = kept.find((k) => k.t === ahead.from);
    const list = from ? wouldStand(from.run) : [];
    if (list.length) spare = { list, stood: from.stood, saved: new Map(), at: run.t };
  }
  if (!spare) return;
  // `stood` goes on being written as long as its wave is remembered; after that it is written here.
  if (!kept.some((k) => k.stood === spare.stood)) note(spare.stood, run);
  const no = rolledOn(spare.list, spare.stood, run.t);
  for (const s of spare.saved.values()) s.u = Math.min(1, s.u + DT * 4);
  if (no !== null) {
    const n = spare.saved.size + 1;
    spare.saved.set(no, { n, u: 0 });
    spare.at = run.t;
    chime(n + 2);
    if (run.t > toldUntil) say(`波が消えて、うしろの${n}台が\n止まらずにすんだ`, 3);
  } else if (!spare.list.length && run.t > spare.at + STAY) spare = null;
}

/* ---------- screens ---------- */

function show(name) {
  screen = name;
  app.dataset.screen = name;
  resize();
}

/** Fingers and keys that are down right now. */
const held = new Set();
/**
 * A new choice on the screen waits until every finger and key is up, and half a second more. Somebody who held
 * the space bar through the goal pressed the first button without ever seeing the result: a key that repeats
 * presses whatever has the focus (a player told us, 2026-12-24).
 */
function offer(el, first) {
  el.inert = true;
  const from = performance.now();
  const look = () => {
    if (!el.isConnected || el.hidden) return;
    if (held.size || performance.now() - from < 500) return setTimeout(look, 50);
    el.inert = false;
    first?.focus({ preventScroll: true });
  };
  look();
}

function label(id, b, span) {
  $(id).querySelector('b').textContent = b;
  $(id).querySelector('span').textContent = span;
}
/** Somebody who has never driven here gets the round road first, whatever road they asked for. */
const enter = (s) => (STAGES.some((q) => best[q.id]) || read(`${SLUG}:rules`, 0) ? start(s) : startRing(s));

function title() {
  ue.stop();
  run = ring = film = null;
  ready = null;
  FirstHand.hide();
  const cleared = STAGES.filter((s) => best[s.id]).length;
  const next = STAGES.find((s) => !best[s.id]) ?? STAGES[0];
  const night = ue.cleared();
  label('above', '上から消す', night === ue.roads ? '8つの夜ぜんぶ消した' : night ? `${night + 1}つめの夜から` : '電話で1分');
  $('above').onclick = () => ue.start(ue.next());
  label('go', '自分で運転する', cleared ? next.name : '');
  $('go').onclick = () => enter(next);
  $('ringGo').onclick = () => startRing(next);
  $('how').onclick = rules;
  const rec = read(`${SLUG}:daily`, null);
  const night1 = ue.daily();
  label('daily', '今日の夜', night1 ? (ue.kind().startsWith('救急車') ? (night1.ok ? '救急車を通した' : '救急車が止まった') : `止まったのは${night1.stood}台`) : ue.kind());
  $('daily').onclick = ue.today;
  $('dailyRoad').textContent = rec?.day === today() ? `今日の道 ${rec.saved}秒` : '今日の道';
  $('dailyRoad').onclick = () => enter(dailyRoad(today()));
  $('roads').replaceChildren(
    ...STAGES.map((s, i) => {
      const b = document.createElement('button');
      const n = document.createElement('b');
      n.textContent = String(i + 1);
      b.append(n, best[s.id] ? `${best[s.id]}秒` : s.tag);
      b.setAttribute('aria-label', `${i + 1} ${s.name}${best[s.id] ? `（${best[s.id]}秒 早くした）` : ''}`);
      b.classList.toggle('ok', Boolean(best[s.id]));
      b.onclick = () => enter(s);
      return b;
    }),
  );
  show('title');
}

/* ---------- the round road: make a jam, then take it away ---------- */

/** Seconds of the road to a second of the clock. Slow where one has to see who stops because of whom. */
function ringPace() {
  const q = ring.run;
  const w = q.waves.at(-1);
  if (q.act === 'make') return 1.5;
  if (q.met && !q.gone) return q.met.least < 60 ? 2 : 2.6;
  if (q.gone) return 1.6;
  return w && w.stood.length < 4 ? 1.05 : 2.2;
}
function startRing(then) {
  wake();
  run = film = null;
  ready = null;
  ring = { run: createRing(), then, cue: true, cueAt: -9, held: 0, free: false };
  down = fast = false;
  acc = 0;
  newCounts(null);
  $('say').textContent = '';
  $('burn').hidden = true;
  $('after').hidden = true;
  $('pedal').hidden = $('voice').hidden = false;
  $('pedal').style.visibility = '';
  $('ringNext').textContent = then.id === 'daily' ? '今日の道へ' : `${then.name}へ`;
  app.classList.add('ringing', 'coached');
  show('play');
  ringHud();
}
function ringTick() {
  const q = ring.run;
  // Gone, it stays gone because the yellow car goes on keeping room: ordinary drivers alone make a new jam in time.
  stepRing(q, ring.free ? (ring.cue = coachRing(q, ring.cue)) : down);
  if (ring.free) return;
  for (const e of q.events) {
    if (e.type === 'brake') {
      squeal();
      newCounts(q.waves.at(-1));
      say(q.brakes === 1 ? 'あなたがブレーキ' : 'またブレーキ。新しい波がうまれた', 5);
    } else if (e.type === 'stood') {
      count(e.car.no);
      if (q.brakes > 1) {
        if (e.n === 3) say('また、うしろがつぎつぎ止まる', 5);
      } else if (e.n === 1) say('うしろの車はもっと強くブレーキ', 4);
      else if (e.n === 3) say('そのうしろも、つぎつぎ止まる', 5);
      else if (e.n === 6) say('ブレーキがうしろへ伝わっていく。これが渋滞', 7);
    } else if (e.type === 'met') say('止まる波が、1周して前から来た', 7);
    else if (e.type === 'gone') {
      say('間をあけていたら、波が消えた', 6);
      tone(660, 0.3, 0.08);
      tone(990, 0.4, 0.08, 'sine', 0.12);
    }
  }
  if (down) ring.held += DT;
  const want = coachRing(q, ring.cue);
  if (want !== ring.cue && q.t - ring.cueAt > 0.6) {
    ring.cue = want;
    ring.cueAt = q.t;
    tone(want ? 660 : 440, 0.12, 0.05);
  }
  if (flows(q)) {
    ring.free = true;
    write(`${SLUG}:rules`, 1);
    press(false);
    newCounts(null);
    [0, 2, 4, 5, 7].forEach((k, i) => tone(392 * 2 ** (SCALE[k % 5] / 12 + Math.floor(k / 5)), 0.6, 0.08, 'sine', i * 0.1));
    say(ringStory(q), 1e9);
    $('pedal').hidden = $('voice').hidden = true;
    $('after').hidden = false;
    offer($('after'), $('ringNext'));
  }
}
/** What happened, in one breath. Every number is from this drive. */
function ringStory(q) {
  const most = Math.max(...q.waves.map((w) => w.stood.length));
  const made = q.brakes === 1 ? `あなたのブレーキ1回で、${most}台が止まった。` : `あなたのブレーキ${q.brakes}回で、うしろが何度も止まった。`;
  const gone = q.gone ? `前を${Math.round(q.gone.room)}mあけたら、波は消えた。` : '間をあけて走ったら、波は消えた。';
  return `${made}\n${gone}`;
}
/** A real fright, not the last touch of the brake at walking pace. */
const fright = (q) => q.auto && q.hold > 0.35;
function ringHud() {
  const q = ring.run;
  $('pedal').classList.toggle('on', down);
  hush();
  if (ring.free) return FirstHand.hide();
  const make = q.act === 'make';
  if (make) voice(ring.held < 0.7 ? (touch ? '押しているあいだ進むよ' : 'マウスかスペースを押すと進むよ') : '押したまま、前の車に近づいてみて');
  else if (fright(q)) voice('わっ、近い！');
  else if (ring.cue) voice(down ? 'その調子' : q.gone ? '押して。前についていこう' : '赤が消えた。押して');
  else if (down) voice(q.gone ? 'すこしはなして' : 'はなして。前をあけておこう');
  else voice(q.gone ? 'その調子' : 'そのまま。まだ押さないで');
  if (ring.held < 0.7) FirstHand.show({ at: () => $('pedal').firstElementChild, text: '', key: 'press', x: 0.84, y: touch ? 0.55 : 0.2 });
  else FirstHand.hide();
}
$('skip').onclick = () => {
  write(`${SLUG}:rules`, 1);
  start(ring.then);
};
$('ringNext').onclick = () => start(ring.then);
$('ringAgain').onclick = () => startRing(ring.then);

/* Two queues from the same evening: behind a car that brakes late, and behind one that lets go early. */
let demo = null;
function restartDemo() {
  const s = STAGES[0];
  const late = createRun(s);
  const early = createRun(s);
  late.driving = early.driving = true;
  demo = { late, early, cue: true, wait: 0 };
}
function runDemo(dt) {
  acc += dt * 3;
  while (acc >= DT) {
    acc -= DT;
    if (demo.late.t > 68) {
      demo.wait += DT;
      if (demo.wait > 6) restartDemo();
      continue;
    }
    step(demo.late, null);
    demo.cue = coach(demo.early, demo.cue);
    step(demo.early, demo.cue);
  }
  const cv = $('demo');
  const w = cv.clientWidth;
  const h = cv.clientHeight;
  if (!w || !h) return;
  const dpr = Math.min(3, devicePixelRatio || 1);
  if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) {
    cv.width = Math.round(w * dpr);
    cv.height = Math.round(h * dpr);
  }
  const c = cv.getContext('2d');
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  c.clearRect(0, 0, w, h);
  const ink = getComputedStyle(app).getPropertyValue('--text').trim() || '#0f1014';
  drawQueue(c, { x: 0, y: 0, w, h: h / 2 - 5 }, demo.late, 'すぐブレーキを踏む車', ink);
  drawQueue(c, { x: 0, y: h / 2 + 5, w, h: h / 2 - 5 }, demo.early, '早めにはなす車', ink);
}
function rules() {
  wake();
  $('handWord').textContent = touch ? '画面のどこを押しても同じです。' : 'マウスのボタンか、スペースキーで。';
  $('ready').textContent = 'とじる';
  $('ready').onclick = title;
  acc = 0;
  restartDemo();
  // Without motion: the moment that shows the difference.
  if (calm) while (demo.late.t < 40) { step(demo.late, null); demo.cue = coach(demo.early, demo.cue); step(demo.early, demo.cue); }
  show('rules');
  $('ready').focus({ preventScroll: true });
}

/* ---------- a road ---------- */

/** On the first road, and on any road when asked for after a loss, somebody sits beside you and speaks. */
let coached = false;
let cue = true;
let cueAt = 0;
let why = '';
function listen() {
  const want = coach(run, cue);
  if (want === cue && why) return;
  if (run.t - cueAt < 1 && why) return;
  if (want !== cue) tone(want ? 660 : 440, 0.12, 0.05);
  cue = want;
  cueAt = run.t;
  const me = run.cars[run.me];
  const ahead = run.cars.slice(Math.max(0, run.me - 5), run.me);
  const mean = ahead.reduce((a, c) => a + c.v, 0) / ahead.length;
  const gap = gapOf(run);
  if (cue) why = gap > 62 ? 'だいぶあいた。押して' : mean > me.v + 1 ? '前のほうが速い。押して' : '押して。ついていこう';
  else why = gap < 26 ? '近すぎる。はなして' : ahead.some((c) => c.brake > 0) ? '先の車が赤くなった。はなして' : mean < 7 ? '先がつまってきた。はなして' : '前より速い。すこしはなして';
}

function advice() {
  if (fast) return `着いた。うしろは、あと${run.cars.length - run.me - run.arrived}台`;
  if (run.auto) return down ? 'ブレーキ中。はなして！' : '近すぎてブレーキがかかった';
  if (down !== cue) return why;
  if (cue) return 'その調子';
  if (run.cars.slice(Math.max(0, run.me - 5), run.me).some((c) => c.brake > 0)) return '前が赤い。はなしたまま待って';
  return gapOf(run) < 45 ? 'はなしたまま、もうすこしあけよう' : 'はなしたまま待って';
}

/** Seconds of the introduction: whose road it is, and then the queue between that car and yours. */
const INTRO = { who: 3, chain: 3.4 };
function start(s, withCoach = s.id === STAGES[0].id && !best[s.id]) {
  wake();
  ring = film = null;
  FirstHand.hide();
  app.classList.remove('ringing');
  app.classList.toggle('coached', withCoach);
  $('after').hidden = true;
  $('pedal').hidden = false;
  $('voice').hidden = !withCoach;
  $('burn').hidden = true;
  stage = { ...s };
  usual = plan(stage);
  stage.limit = usual.limit;
  run = record(createRun(stage));
  run.driving = true;
  hand = [];
  down = false;
  fast = false;
  acc = 0;
  notes = 0;
  coached = withCoach;
  cue = true;
  cueAt = -9;
  why = '';
  front = [];
  told = toldUntil = 0;
  newCounts(null);
  newSpare();
  $('whose').textContent = `「${s.tag}」の車`;
  $('say').textContent = '';
  ready = { t: 0, end: INTRO.who + (best[s.id] ? 0 : INTRO.chain) };
  voice('うしろに24台いるよ');
  show('play');
  hud();
}
function introduce(dt) {
  const second = ready.t > INTRO.who;
  ready.t += dt;
  say(second ? 'あなたが止まると、順番に止まって\nこの車もおくれる' : `いちばんうしろの車\n${stage.who}`, 2.5);
  if (ready.t < ready.end) return;
  ready = null;
  tone(523, 0.12, 0.07);
  tone(784, 0.2, 0.07, 'sine', 0.13);
}

function hud() {
  const left = stage.limit - run.t;
  $('left').textContent = left >= 0 ? mmss(left) : `+${mmss(-left)}`;
  $('left').classList.toggle('late', left < 15);
  const now = standing(run);
  $('stops').textContent = `${now}台`;
  const same = usual.run.stillLog[Math.min(run.stillLog.length, usual.run.stillLog.length) - 1] ?? 0;
  $('usual').textContent = same || now ? `ふつうの人なら ${same}台` : '';
  const gap = gapOf(run);
  // While the pedal is pushed against the brake, the seconds left stand where the scale was: under the car.
  const hot = !fast && down && (run.auto || run.t - (run.last ?? -9) < 0.7);
  $('burn').hidden = !hot;
  if (hot) $('burn').lastElementChild.textContent = `${Math.max(0, PUSH - run.push).toFixed(1)}秒`;
  $('gauge').hidden = fast || hot || ready !== null;
  $('gauge').dataset.at = gap < GOOD[0] ? 0 : gap > GOOD[1] ? 2 : 1;
  $('needle').style.setProperty('--n', String(Math.min(100, Math.max(0, gap))));
  $('needle').firstElementChild.textContent = `${Math.max(0, Math.round(gap))}m`;
  $('pedal').classList.toggle('on', down);
  // Arrived: there is nothing left to press, but the picture keeps its place.
  $('pedal').style.visibility = fast ? 'hidden' : '';
  if (coached && ready === null) voice(advice());
  if (ready !== null) return;
  hush();
  if (run.t > sayUntil && $('say').textContent !== slopeNow()) $('say').textContent = slopeNow();
}

/** Seconds past the limit after which a car still on the road is not waited for. */
const LATE = 20;
/** Ends a run that cannot be won any more; an ordinary driver brings everybody home. */
function giveUp(reason) {
  run.over = reason;
  while (!done(run) && run.t < 900) {
    hand.push(OTHER);
    step(run, null);
  }
  tone(150, 0.5, 0.14, 'square');
  press(false);
}

/** Slopes that have been announced on this drive. */
let told = 0;
/** Until then nothing else may be said: the wave that goes out at the same moment has its yellow numbers. */
let toldUntil = 0;
/** A slope is announced while there is still time to think about it. */
function slopeAhead() {
  const next = stage.slopes?.[told];
  if (!next || run.cars[run.me].x < next[0] - 60) return;
  told++;
  toldUntil = run.t + 4;
  say(next[2] < 0 ? 'のぼり坂。はなすと、すぐおそくなる\n押しても、なかなか速くならない' : 'くだり坂。はなしても、なかなか\nおそくならない。いつもより早めに', 4.5);
  tone(next[2] < 0 ? 330 : 523, 0.16, 0.06);
  tone(next[2] < 0 ? 523 : 330, 0.22, 0.06, 'sine', 0.15);
}
/** On a slope the board over the road says so as long as nothing else has to be said: a tester never noticed the second one. */
function slopeNow() {
  const x = run.cars[run.me].x;
  const on = !fast && stage.slopes?.find(([from, to]) => x > from - 20 && x < to);
  return on ? (on[2] < 0 ? 'のぼり坂：長めに押す' : 'くだり坂：早めにはなす') : '';
}
/** In the last car, once you have arrived: whether it rolls or stands, and when the goal is in sight. */
let heard = '';
const lastLeft = () => stage.goal - run.cars.at(-1).x;
function rideAlong() {
  const last = run.cars.at(-1);
  if (last.at) return;
  const line = stage.ride[lastLeft() < 130 ? 2 : last.v < STAND ? 1 : 0];
  if (line === heard) return;
  heard = line;
  say(`「${stage.tag}」の車で\n「${line}」`, 99);
}

/** Rolling slowly although there is room and the car in front is faster. */
function slow() {
  const me = run.cars[run.me];
  return me.v < 6 && gapOf(run) > 45 && run.cars[run.me - 1].v > me.v + 1.5;
}
function tick() {
  if (coached && !fast) listen();
  if (!fast) slopeAhead();
  else rideAlong();
  // Past the goal the car drives on by itself: a hand off the pedal used to stop it there and block everybody.
  hand.push(fast ? OTHER : Number(down));
  step(run, fast ? null : down);
  const ahead = fast ? null : trackFront(front, run, DT);
  if (!fast) sparing(ahead);
  if (ahead?.gone === false) tickAhead(ahead.i);
  else if (ahead?.gone) {
    if (run.t > toldUntil) say('波が消えた！', 3);
    tone(660, 0.3, 0.08);
    tone(990, 0.4, 0.08, 'sine', 0.12);
  }
  for (const e of run.events) {
    if (e.type === 'brake' && !fast) {
      squeal();
      newCounts(newWave(run.t));
      say('ブレーキ！', 1.6);
    }
    if (e.type === 'join') {
      say('間をあけすぎて、わき道から1台入った', 3);
      tone(520, 0.12, 0.05);
      tone(520, 0.16, 0.05, 'sine', 0.18);
    }
    if (e.type === 'arrive' && e.no >= 0) chime(notes++);
  }
  if (wave) {
    const c = trackWave(wave, run.cars.slice(run.me + 1), run.t);
    if (c) count(c.no);
    if (c && counts.size === 2 && !fast && run.t > toldUntil) say('うしろが順番に止まっていく', 4);
    if (!wave.open && run.t - wave.last > 9) {
      if (counts.size > 2 && !fast) say(`あのブレーキでうしろの${counts.size}台が止まった`, 5);
      newCounts(null);
    }
  }
  // Too slow is a brake without lamps: the cars behind close up and stand.
  if (!fast && !coached && slow() && run.t > sayUntil) say('前はもう先へ行った。押さないと、うしろがつまる', 3);
  if (!fast && run.wide > 0.9 && run.t > sayUntil) say(`あけすぎ。${WIDE}mをこえると、わき道から車が入ってくる`, 2);
  if (!fast && !run.cars[run.me].at) {
    if (run.push >= PUSH) return giveUp('burnt');
    if (run.t > stage.limit + LATE) return giveUp('late');
  }
  if (!fast && run.cars[run.me].at) {
    fast = true;
    newCounts(null);
    newSpare();
    front = [];
    heard = '';
    chime(9);
  }
}

/* ---------- the end of a road ---------- */

function finish() {
  const last = run.cars.at(-1).at;
  const saved = Math.round(usual.last - last);
  const ok = !run.over && last <= usual.limit;
  const mine = Math.round(run.cars[run.me].at - usual.me);
  const isDaily = stage.id === 'daily';
  if (ok && !isDaily && saved > (best[stage.id] ?? 0)) {
    best[stage.id] = saved;
    write(`${SLUG}:best`, best);
  }
  if (ok && isDaily) {
    const rec = read(`${SLUG}:daily`, null);
    if (rec?.day !== today() || rec.saved < saved) write(`${SLUG}:daily`, { day: today(), saved });
  }
  const sum = STAGES.reduce((a, s) => a + (best[s.id] ?? 0), 0);
  if (sum) write(`arcade:record:${SLUG}`, { label: `5本の道で合わせて${sum}秒 早くした`, updatedAt: Date.now() });

  // The board over the road says how it went for the last car, and only for that one: whose seconds, once.
  $('endWho').textContent = run.over === 'burnt' ? '押しつづけて' : ok ? 'いちばんうしろの車がいつもより' : 'いちばんうしろの車が';
  $('endHead').textContent = ok ? `${saved}秒 早く着いた` : run.over === 'burnt' ? 'ブレーキが焼けた' : 'まにあわなかった';
  $('end').classList.toggle('ng', !ok);
  const short = Math.max(1, Math.ceil(last - usual.limit));
  $('endLine').textContent = ok ? (mine > 0 ? `あなたの到着は ${mine}秒 おそいだけ` : mine < 0 ? `あなたの到着も ${-mine}秒 早い` : 'あなたの到着は いつもと同じ') : run.over === 'burnt' ? 'ブレーキ中は アクセルをはなす' : run.over ? `${stage.place}は まだ先` : `${short}秒 足りなかった`;
  // One sentence a line: a name must not be cut in the middle.
  $('endStory').textContent = (ok ? stage.ok : stage.ng).replace(/。(?=.)/g, '。\n');
  const box = $('endButtons');
  box.replaceChildren();
  const add = (text, act, main) => {
    const b = document.createElement('button');
    b.className = `btn${main ? ' main' : ''}`;
    b.textContent = text;
    b.onclick = act;
    box.append(b);
  };
  const i = STAGES.findIndex((s) => s.id === stage.id);
  const again = stage;
  if (ok && i >= 0 && i + 1 < STAGES.length) add('次の道へ', () => start(STAGES[i + 1]), true);
  else if (!ok) {
    add('もう一度', () => start(again, coached), true);
    if (!coached) add('となりの人と走る', () => start(again, true));
  } else add('はじめの画面へ', title, true);
  if (ok) add('もう一度', () => start(again));
  else if (coached) add('はじめの画面へ', title);
  $('filmSay').textContent = 'この運転を上から見ると';
  $('filmLeft').textContent = '';
  $('filmTabs').replaceChildren();
  film = null;
  show('end');
  offer(box, box.querySelector('.main'));
  // The sums for the replay take a moment on a phone: first the board, then they.
  const mineNow = run;
  setTimeout(() => {
    if (screen !== 'end' || run !== mineNow) return;
    const q = ok ? rescue(stage, hand) : mistake(stage, hand);
    if (q) film = openFilm(q, { canvas: $('filmView'), say: filmSay, left: filmLeft, tabs: filmTabs, stood: knock, end: (home) => home && chime(9), stage, dpr: Math.min(3, devicePixelRatio || 1), calm });
    send({ ok, saved, isDaily, q });
  }, 60);
}
const filmSay = (text) => {
  if ($('filmSay').textContent !== text) $('filmSay').textContent = text;
};
const filmLeft = (s) => {
  const text = mmss(Math.max(0, s));
  if ($('filmLeft').textContent !== text) $('filmLeft').textContent = text;
};
function filmTabs(names, at) {
  if (names.length < 2) return $('filmTabs').replaceChildren();
  const box = $('filmTabs');
  if (box.childElementCount !== names.length)
    box.replaceChildren(
      ...names.map((name, i) => {
        const b = document.createElement('button');
        b.textContent = name;
        b.onclick = () => film?.pick(i);
        return b;
      }),
    );
  [...box.children].forEach((b, i) => b.setAttribute('aria-pressed', String(i === at)));
}
$('filmView').onclick = () => film?.pick(film.at.i);

function send({ ok, saved, isDaily, q }) {
  let image;
  try {
    image = photo(ok, saved);
  } catch {
    /* the words alone will do */
  }
  try {
    const lines = [`${isDaily ? `今日の道（${today().slice(5).replace('-', '/')}）` : `「${stage.name}」`}で、いちばんうしろの車が${ok ? `${saved}秒 早く着いた` : 'まにあわなかった'}`, q?.usual ? share(q) : `うしろの24台のうち、${run.stops}台が止まった`];
    parent.postMessage({ type: 'arcade:result', slug: SLUG, image, text: lines.join('\n') }, location.origin);
  } catch {
    /* opened on its own */
  }
}
/** The deciding seconds as they ended: this drive, and beside it the other one. */
function photo(ok, saved) {
  const cv = document.createElement('canvas');
  cv.width = 1280;
  cv.height = 800;
  const c = cv.getContext('2d');
  c.fillStyle = '#0c0c14';
  c.fillRect(0, 0, 1280, 800);
  c.fillStyle = '#ffb52e';
  c.textBaseline = 'middle';
  c.font = `900 60px ${FONT}`;
  c.fillText(ok ? `いちばんうしろの車が${saved}秒 早く着いた` : 'いちばんうしろの車はまにあわなかった', 40, 66, 1200);
  c.fillStyle = '#ffffff';
  c.font = `800 30px ${FONT}`;
  c.fillText(`うしろの車：${stage.who}`, 42, 126, 1196);
  film?.ends((n, v, r, look, light) => {
    const x = 40 + n * 612;
    const w = film.at.views > 1 ? 588 : 1200;
    c.fillStyle = n ? '#ffffff' : HI;
    c.font = `900 34px ${FONT}`;
    c.textAlign = 'left';
    c.textBaseline = 'middle';
    c.fillText(v.name, x, 188);
    drawBoard(c, makeBoard({ x, y: 216, w, h: 484 }, 1), r, { ...look, calm: true });
    c.save();
    c.translate(x, 216);
    light(c, w, 484, sign(r), 1);
    c.restore();
    c.fillStyle = r.cars.at(-1).at ? HI : '#ffffff';
    c.textAlign = 'left';
    c.textBaseline = 'middle';
    c.font = `900 32px ${FONT}`;
    c.fillText(v.last, x, 740, w);
  });
  return cv.toDataURL('image/jpeg', 0.86);
}

/* ---------- drawing and time ---------- */

function resize() {
  const w = innerWidth;
  const h = innerHeight;
  if (!w || !h) return;
  const dpr = Math.min(2, devicePixelRatio || 1);
  if (screen !== 'play') return;
  // What the pedal, and the person beside you, take from the foot of the screen.
  const foot = $('deck').getBoundingClientRect().height;
  app.style.setProperty('--deck', `${foot}px`);
  const kind = `${ring ? 'ring' : 'play'}${Math.round(foot)}`;
  if (!scene || scene.w !== w || scene.h !== h || scene.dpr !== dpr || scene.kind !== kind) {
    view.width = Math.round(w * dpr);
    view.height = Math.round(h * dpr);
    if (ring) scene = Object.assign(makeRing(w, h, dpr, Math.max(foot, h < 480 ? 76 : 120)), { kind });
    else {
      const lay = layout(w, h, foot, h < 480 ? 58 : Math.min(w, h) >= 700 ? 100 : 78);
      scene = { w, h, dpr, kind, lay, board: makeBoard(lay.board, dpr) };
      app.style.setProperty('--cut', `${lay.road.h}px`);
    }
  }
  if (ring) {
    app.style.setProperty('--say', `${scene.say}px`);
    app.style.setProperty('--say-w', `${scene.sayWide}px`);
    app.classList.toggle('flat', scene.flat);
  }
}
addEventListener('resize', resize);

function draw(now) {
  g.setTransform(scene.dpr, 0, 0, scene.dpr, 0, 0);
  if (ring) {
    const q = ring.run;
    const words = fright(q) ? 'ブレーキ！' : q.act === 'make' ? 'あなた' : '';
    return drawRing(g, scene, q, now, { calm, counts, fresh, me: words, red: fright(q), room: q.act === 'cure' && !fright(q) && !ring.free });
  }
  drawRoad(g, scene, stage, run, now, down, fast ? run.cars.length - 1 : run.me);
  const intro = ready !== null;
  const lit = intro && ready.t > INTRO.who ? Math.ceil(Math.min(1, (ready.t - INTRO.who) / (INTRO.chain * 0.7)) * 24) : intro ? 1 : undefined;
  drawBoard(g, scene.board, run, { sky: stage.sky, tag: !intro && !fast && run.cars.at(-1).v < STAND ? '止まった…' : stage.tag, meTag: intro && ready.t < INTRO.who ? '' : 'あなた', goal: stage.place, front, saved: spare?.saved, now, calm, counts, fresh, glow: lit });
}

function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.1, (now - prev) / 1000 || 0);
  prev = now;
  for (const [no, u] of fresh) fresh.set(no, u + dt * 3);
  if (screen === 'ue') return ue.frame(dt, now);
  if (screen === 'rules') {
    if (demo) runDemo(calm ? 0 : dt);
    return;
  }
  if (screen === 'end') {
    film?.frame(dt, now);
    return hum();
  }
  if (screen !== 'play' || !scene) return;
  if (ring) {
    for (acc += dt * ringPace(); acc >= DT; acc -= DT) ringTick();
    ringHud();
  } else if (ready !== null) {
    introduce(dt);
    hud();
  } else {
    // The last stretch of the last car is what the drive was for: it is not hurried through.
    acc += dt * (!fast ? 1 : lastLeft() < 130 && run.t < stage.limit + 3 ? 2.5 : 9);
    while (acc >= DT) {
      acc -= DT;
      tick();
      if (done(run)) {
        finish();
        return;
      }
    }
    hud();
  }
  hum();
  draw(now);
}

/* ---------- hands ---------- */

const press = (on) => {
  if (screen !== 'play' || ring?.free) on = false;
  // A press during the introduction starts the drive.
  if (on && ready !== null && ready.t > 0.6) ready.t = ready.end;
  down = on;
};
addEventListener('pointerdown', (e) => {
  held.add(e.pointerId);
  if (screen !== 'play' || e.target.closest?.('button')) return;
  e.preventDefault();
  wake();
  press(true);
});
for (const type of ['pointerup', 'pointercancel'])
  addEventListener(type, (e) => {
    held.delete(e.pointerId);
    press(false);
  });
addEventListener('blur', () => {
  held.clear();
  press(false);
});
addEventListener('contextmenu', (e) => e.preventDefault());
addEventListener('touchmove', (e) => e.preventDefault(), { passive: false });
const GAS = new Set([' ', 'ArrowUp', 'w', 'W']);
addEventListener('keydown', (e) => {
  if ((e.key === 'm' || e.key === 'M') && !e.repeat) $('sound').click();
  if (GAS.has(e.key)) {
    // A key still held from the drive must not press the button that has just come up.
    if (e.repeat && screen !== 'play') return e.preventDefault();
    held.add(e.key.toLowerCase());
  }
  if (screen !== 'play') return;
  if (e.key === 'Escape') title();
  if (!GAS.has(e.key) && e.key !== 'ArrowDown') return;
  if (ring?.free && document.activeElement?.closest('#after')) return;
  e.preventDefault();
  wake();
  if (GAS.has(e.key)) press(true);
});
addEventListener('keyup', (e) => {
  if (!GAS.has(e.key)) return;
  held.delete(e.key.toLowerCase());
  if (screen === 'play' && !ring?.free) e.preventDefault();
  press(false);
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    held.clear();
    press(false);
  }
  hum();
});
$('quit').onclick = title;
$('sound').onclick = () => {
  sound = !sound;
  $('sound').setAttribute('aria-pressed', String(sound));
  write(`${SLUG}:sound`, sound);
  wake();
};
$('sound').setAttribute('aria-pressed', String(sound));

const ue = makeUe({
  show, tone, squeal, knock, chime, wake, title, read, write, offer, calm, today,
  drive: () => $('go').onclick(),
  send(text, picture) {
    let image;
    try {
      image = picture();
    } catch {
      /* the words alone will do */
    }
    try {
      parent.postMessage({ type: 'arcade:result', slug: SLUG, image, text }, location.origin);
    } catch {
      /* opened on its own */
    }
  },
});
title();
requestAnimationFrame(frame);
/** For tests with a browser: lets a script take the wheel. until: drives by `policy` up to metre x, or to the end;
 *  on the round road until everybody has rolled for x seconds. */
window.__jam = {
  ue,
  get ring() { return ring; },
  get run() { return run; },
  get film() { return film; },
  get usual() { return usual; },
  coach,
  coachRing,
  press,
  until(policy, x = Infinity) {
    while (ring && !ring.free && ring.run.calm < x) {
      down = Boolean(policy(ring.run));
      ringTick();
    }
    if (ring) return;
    ready = null;
    while (screen === 'play' && run && run.cars[run.me].x < x) {
      down = Boolean(policy(run));
      tick();
      if (done(run)) return finish();
    }
  },
};
