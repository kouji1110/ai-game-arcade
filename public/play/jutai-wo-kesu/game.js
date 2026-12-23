import { DT, GOOD, PUSH, WIDE, coach, createRun, done, gapOf, step } from './sim.js';
import { STAGES, dailyStage, plan, record } from './stages.js';
import { drawMap, drawQueue, drawRoad, drawTraces, makeScene } from './draw.js';
import { CREEP, coachRing, createRing, flows, standing, stepRing } from './ring.js';
import { drawRing, makeRing } from './ring-draw.js';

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
/** まるい道（はじめの30秒）のとき: { run, … }。 */
let ring = null;
let scene = null;
let stage = null;
let usual = null;
let run = null;
let down = false;
let fast = false;
let acc = 0;
let prev = 0;
let notes = 0;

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
  const on = sound && screen === 'play' && !fast && !document.hidden;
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

/* ---------- words ---------- */

const mmss = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
let sayUntil = 0;
function say(text, seconds = 3.5, red = false) {
  $('say').textContent = text;
  $('say').classList.toggle('red', red);
  sayUntil = (ring ? ring.run.t : run ? run.t : 0) + seconds;
}

/** Said on the first road, each once, when it first matters. The pressing itself is told by the coach. */
const HINTS = [
  { id: 'look', when: () => run.cars.slice(1, run.me - 1).some((c) => c.brake > 0) && run.t > 6, text: '前で赤いランプ。止まる波が、こっちへ来る', long: 4 },
  { id: 'keep', when: () => run.t > 26, text: 'あなたが止まらなければ、うしろも止まらない', long: 5 },
];
let told = new Set();

/* ---------- the voice beside you ---------- */

/** On the first road, and on any road when asked for after a loss. */
let coached = false;
let cue = true;
let cueAt = 0;
function listen() {
  const want = coach(run, cue);
  if (want === cue || run.t - cueAt < 1) return;
  cue = want;
  cueAt = run.t;
  tone(cue ? 660 : 440, 0.12, 0.05);
}

/* ---------- screens ---------- */

function show(name) {
  screen = name;
  app.dataset.screen = name;
  resize();
}

function label(id, b, span) {
  $(id).querySelector('b').textContent = b;
  $(id).querySelector('span').textContent = span;
}
/** Somebody who has never driven here gets the round road first, whatever road they asked for. */
const enter = (s) => (STAGES.some((q) => best[q.id]) || read(`${SLUG}:rules`, 0) ? start(s) : startRing(s));

function title() {
  run = ring = null;
  FirstHand.hide();
  const cleared = STAGES.filter((s) => best[s.id]).length;
  const next = STAGES.find((s) => !best[s.id]) ?? STAGES[0];
  if (cleared === 0) label('go', 'はじめる', '');
  else if (cleared < STAGES.length) label('go', 'つづきから', next.name);
  else label('go', 'もういちど', next.name);
  $('go').onclick = () => enter(next);
  $('ringGo').onclick = () => startRing(next);
  $('how').onclick = rules;
  const d = dailyStage(today());
  const rec = read(`${SLUG}:daily`, null);
  label('daily', '今日の道', rec?.day === today() ? `${rec.saved}秒 早くした` : d.who);
  $('daily').onclick = () => enter(d);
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

/* ---------- the round road: the first half minute ---------- */

/** The round road runs this much faster than the clock: a jam takes half a minute to dissolve, and that is long. */
const QUICK = 1.5;
function startRing(then) {
  wake();
  run = null;
  ring = { run: createRing(), then, cue: true, cueAt: -9, held: 0, let: 0, free: false, most: 0, low: 9 };
  down = fast = false;
  acc = 0;
  told = new Set();
  $('say').textContent = '';
  $('after').hidden = true;
  $('ringNext').textContent = then.id === 'daily' ? '今日の道へ' : `${then.name}へ`;
  app.classList.add('ringing');
  show('play');
  ringHud();
}
function ringTick() {
  const q = ring.run;
  // Gone, it stays gone because the yellow car goes on keeping room: ordinary drivers alone make a new jam in a minute.
  if (ring.free) return stepRing(q, (ring.cue = coachRing(q, ring.cue)));
  stepRing(q, down);
  for (const e of q.events)
    if (e.type === 'brake') {
      tone(150, 0.25, 0.12, 'square');
      say('近すぎて、ブレーキ。うしろも止まる', 3, true);
    }
  if (down) ring.held += DT;
  else if (q.on && q.cars[0].v > CREEP + 0.3) ring.let += DT;
  const want = ring.held < 0.7 || coachRing(q, ring.cue);
  if (want !== ring.cue && q.t - ring.cueAt > 0.7) {
    ring.cue = want;
    ring.cueAt = q.t;
    tone(want ? 660 : 440, 0.12, 0.05);
  }
  const n = standing(q);
  // Every car that gets going again, for good, rings.
  if (q.t > 6 && n < ring.low) {
    ring.low = n;
    if (n < 3) chime(12 - n * 3);
  }
  if (n === 1 && !told.has('few') && q.t > 12) {
    told.add('few');
    say('赤がへってきた', 4);
  }
  if (flows(q)) {
    ring.free = true;
    write(`${SLUG}:rules`, 1);
    press(false);
    [0, 2, 4, 5, 7].forEach((k, i) => tone(392 * 2 ** (SCALE[k % 5] / 12 + Math.floor(k / 5)), 0.6, 0.08, 'sine', i * 0.1));
    $('say').textContent = '';
    $('after').hidden = false;
    $('ringNext').focus({ preventScroll: true });
  }
}
function ringHud() {
  const q = ring.run;
  const p = $('pedal');
  p.hidden = ring.free;
  if (ring.free) return FirstHand.hide();
  p.className = `pedal coach${q.auto ? ' brake' : down ? ' on' : ''}`;
  const text = q.auto ? 'ブレーキ' : ring.cue ? (down ? 'そのまま、押す' : '押す') : down ? 'はなす' : 'はなしたまま';
  // Why to let go, the first two times: the lamps ahead are red.
  const why = !q.auto && !ring.cue && ring.let < 3 ? '前が赤い' : '';
  if (p.textContent !== why + text) p.innerHTML = `${why ? `<b>${why}</b>` : ''}<span>${text}</span>`;
  // The first press is shown on the spot. After that the road shows the rest.
  if (ring.held < 0.7) FirstHand.show({ at: () => p.querySelector('span'), text: touch ? '押しているあいだ、進む' : 'マウスかスペースで進む', key: 'press' });
  else FirstHand.hide();
  if (q.t > sayUntil && $('say').textContent) $('say').textContent = '';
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
  $('handWord').textContent = touch ? '画面のどこを押しても同じです。ブレーキはありません。' : 'マウスのボタンか、スペースキーで。ブレーキはありません。';
  $('ready').textContent = 'とじる';
  $('ready').onclick = title;
  acc = 0;
  restartDemo();
  // Without motion: the moment that shows the difference.
  if (calm) while (demo.late.t < 40) { step(demo.late, null); demo.cue = coach(demo.early, demo.cue); step(demo.early, demo.cue); }
  show('rules');
  $('ready').focus({ preventScroll: true });
}

function start(s, withCoach = s.id === STAGES[0].id && !best[s.id]) {
  wake();
  ring = null;
  FirstHand.hide();
  app.classList.remove('ringing');
  $('after').hidden = true;
  $('pedal').hidden = false;
  stage = { ...s };
  usual = plan(stage);
  stage.limit = usual.limit;
  run = record(createRun(stage));
  run.driving = true;
  down = false;
  fast = false;
  acc = 0;
  notes = 0;
  coached = withCoach;
  cue = true;
  cueAt = -9;
  told = new Set(best[STAGES[0].id] || s.id !== STAGES[0].id ? HINTS.map((h) => h.id) : []);
  $('say').textContent = '';
  say(`${s.who}。いちばんうしろの車を、まにあわせて`, 6);
  show('play');
  hud();
}

function hud() {
  const left = stage.limit - run.t;
  $('left').textContent = left >= 0 ? mmss(left) : `+${mmss(-left)}`;
  $('left').classList.toggle('late', left < 15);
  $('stops').textContent = `${run.stops}台`;
  const same = usual.run.stopLog[Math.min(run.stopLog.length, usual.run.stopLog.length) - 1] ?? 0;
  $('usual').textContent = same > run.stops ? `ふつうなら ${same}台` : '';
  const gap = gapOf(run);
  $('gauge').hidden = fast;
  $('gauge').classList.toggle('ok', gap >= GOOD[0] && gap <= GOOD[1]);
  $('needle').style.left = `${Math.min(98, Math.max(2, gap))}%`;
  const p = $('pedal');
  if (fast) {
    p.className = 'pedal';
    const wait = run.cars.length - run.me - run.arrived;
    p.innerHTML = `<span>あなたは着いた。あと${wait}台</span>`;
  } else {
    p.className = `pedal${run.auto ? ' brake' : down ? ' on' : ''}${coached ? ' coach' : ''}`;
    p.innerHTML = `<span>${run.auto ? (down ? `はなして！ あと${Math.max(1, Math.ceil(PUSH - run.push))}秒` : 'ブレーキ！ 近すぎる') : coached ? (cue ? (down ? 'そのまま、押す' : '押す') : down ? 'はなす' : 'はなしたまま') : down ? 'アクセル' : touch ? '押すとアクセル' : 'スペースでアクセル'}</span>`;
  }
  if (run.t > sayUntil && $('say').textContent) $('say').textContent = '';
}

/** Seconds past the limit after which a car still on the road is not waited for. */
const LATE = 20;
/** Ends a run that cannot be won any more; an ordinary driver brings everybody home, for the drawing. */
function giveUp(why) {
  run.over = why;
  while (!done(run) && run.t < 900) step(run, null);
  tone(150, 0.5, 0.14, 'square');
  press(false);
}

function tick() {
  if (coached && !fast) listen();
  // Past the goal the car drives on by itself: a hand off the pedal used to stop it there and block everybody.
  step(run, fast ? null : down);
  for (const e of run.events) {
    if (e.type === 'brake' && !fast) {
      say(run.brakes === 1 ? 'ブレーキを踏んだ。うしろへ、赤い波がつたわる' : 'また踏んだ。もうすこし手前で、はなす', 3, true);
      tone(150, 0.25, 0.12, 'square');
    }
    if (e.type === 'join') {
      say('間をあけすぎて、わき道から1台入った', 3);
      tone(520, 0.12, 0.05);
      tone(520, 0.16, 0.05, 'sine', 0.18);
    }
    if (e.type === 'arrive' && e.no >= 0) chime(notes++);
  }
  if (!fast) {
    const h = HINTS.find((q) => !told.has(q.id) && q.when());
    if (h && run.t > sayUntil) {
      told.add(h.id);
      say(h.text, h.long);
    }
    if (run.wide > 0.9 && run.t > sayUntil) say(`あけすぎ。${WIDE}mをこえると、わき道から車が入ってくる`, 2);
  }
  if (!fast && !run.cars[run.me].at) {
    if (run.push >= PUSH) return giveUp('close');
    if (run.t > stage.limit + LATE) return giveUp('late');
  }
  if (!fast && run.cars[run.me].at) {
    fast = true;
    say(run.stops ? `うしろで止まったのは、のべ${run.stops}台` : 'うしろの車は、1台も止まっていない', 40);
  }
}

function finish() {
  const last = run.cars.at(-1).at;
  const saved = Math.round(usual.last - last);
  const ok = !run.over && last <= usual.limit;
  const mine = run.cars[run.me].at - usual.me;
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
  if (sum) write(`arcade:record:${SLUG}`, { label: `5本の道で、合わせて${sum}秒 早くした`, updatedAt: Date.now() });

  // The board over the road says how it went, as such boards do.
  $('endPlace').textContent = `${stage.name}　${stage.place}まで`;
  $('endHead').textContent = run.over === 'close' ? '踏みすぎ' : run.over ? '時間ぎれ' : saved > 0 ? `${saved}秒 早く着いた` : saved === 0 ? 'いつもと同じ' : `${-saved}秒 おくれ`;
  $('end').classList.toggle('ng', !ok);
  $('endLine').textContent = `止まった車　${usual.run.stops}台 → ${run.stops}台`;
  $('endStory').textContent = ok ? stage.ok : stage.ng;
  const d = Math.round(Math.abs(mine));
  const you = d === 0 ? 'あなたが着いた時刻は、ふつうに走ったときと同じ。' : `あなたが着いた時刻は、ふつうに走ったときと${d}秒しかちがわない。`;
  $('endFact').textContent = (d <= 4 ? you : `あなたは、ふつうに走ったときより${d}秒 ${mine > 0 ? 'おそく' : '早く'}着いた。`) + (ok ? '' : `まにあうには、あと${Math.max(1, Math.ceil(last - usual.limit))}秒。`);
  if (run.over === 'close') $('endFact').textContent = `赤くなったまま押していられるのは、1本の道で合わせて${PUSH}秒まで。前の車が近づいてきたら、赤くなる前にはなす。`;
  else if (run.over === 'late') $('endFact').textContent = `${touch ? '画面' : 'スペースキーかマウス'}を押しているあいだだけ、アクセルになる。目盛りの黄色いところに入れたら、あとは何台も先を見る。赤いランプがついたら早めにはなし、動きだしたら早めに押す。`;
  else if (!ok) $('endFact').append(' こつは、すぐ前の車ではなく、何台も先の赤いランプを見て、早めにはなすこと。');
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
    if (!coached) add('教えてもらって走る', () => start(again, true));
  }
  else add('はじめの画面へ', title, true);
  if (ok) add('もう一度', () => start(again));
  else if (coached) add('はじめの画面へ', title);
  $('chart').setAttribute('aria-label', `車1台を線1本でかいた図。ふつうの運転では${usual.run.stops}回止まり、あなたの運転では${run.stops}回止まった`);
  show('end');
  chart();
  box.querySelector('.main')?.focus({ preventScroll: true });

  let image;
  try {
    image = photo(run.over ? 0 : saved);
  } catch {
    /* the words alone will do */
  }
  try {
    const lines = [`${isDaily ? `今日の道（${today().slice(5).replace('-', '/')}）` : `「${stage.name}」`}で、いちばんうしろの車が${run.over ? 'まにあわなかった' : saved > 0 ? `${saved}秒 早く着いた` : '早くならなかった'}`, `うしろで止まった車 のべ${usual.run.stops}台 → ${run.stops}台・ブレーキ ${run.brakes}回`];
    parent.postMessage({ type: 'arcade:result', slug: SLUG, image, text: lines.join('\n') }, location.origin);
  } catch {
    /* opened on its own */
  }
}

/* ---------- result pictures ---------- */

const FONT = "-apple-system, BlinkMacSystemFont, 'Hiragino Sans', 'Noto Sans JP', 'Yu Gothic UI', Meiryo, sans-serif";
function pair(c, box, size, ink, colors) {
  const gap = size;
  const w = (box.w - gap) / 2;
  const top = size * 1.75;
  const foot = size * 1.5;
  const tMax = Math.max(usual.last, run.cars.at(-1).at) + 4;
  [
    ['ふつうの運転', usual.run, usual.last],
    ['あなたの運転', run, run.cars.at(-1).at],
  ].forEach(([name, r, last], i) => {
    const x = box.x + i * (w + gap);
    c.fillStyle = ink;
    c.font = `800 ${size}px ${FONT}`;
    c.textBaseline = 'middle';
    c.textAlign = 'left';
    c.fillText(name, x, box.y + size * 0.7);
    c.textAlign = 'right';
    c.fillText(i && run.over ? '×' : mmss(last), x + w, box.y + size * 0.7);
    drawTraces(c, { x, y: box.y + top, w, h: box.h - top - foot }, stage, r, tMax, colors);
    c.fillStyle = ink;
    c.textAlign = 'left';
    c.fillText(i ? '黄色があなた' : '赤は止まった車', x, box.y + box.h - foot * 0.4);
  });
  c.textAlign = 'left';
}
const CHART = { back: '#0f1014', line: '#8b909e', me: '#ffe500' };
function chart() {
  const cv = $('chart');
  const w = cv.clientWidth;
  const h = cv.clientHeight;
  const dpr = Math.min(3, devicePixelRatio || 1);
  cv.width = Math.round(w * dpr);
  cv.height = Math.round(h * dpr);
  const c = cv.getContext('2d');
  c.scale(dpr, dpr);
  pair(c, { x: 0, y: 0, w, h }, w > 700 ? 16 : 13, '#f3f4f6', { ...CHART, back: '#1b2030' });
}
function photo(saved) {
  const cv = document.createElement('canvas');
  cv.width = 1280;
  cv.height = 800;
  const c = cv.getContext('2d');
  c.fillStyle = '#ffffff';
  c.fillRect(0, 0, 1280, 800);
  c.fillStyle = '#0f1014';
  c.textBaseline = 'middle';
  c.font = `900 58px ${FONT}`;
  c.fillText(saved > 0 ? `いちばんうしろの車が、${saved}秒 早く着いた` : 'いちばんうしろの車は、早くならなかった', 50, 74);
  c.font = `800 30px ${FONT}`;
  c.fillText(`うしろの車：${stage.who}`, 50, 138, 1180);
  pair(c, { x: 50, y: 186, w: 1180, h: 580 }, 32, '#0f1014', CHART);
  return cv.toDataURL('image/jpeg', 0.86);
}

/* ---------- drawing and time ---------- */

function resize() {
  const w = innerWidth;
  const h = innerHeight;
  if (!w || !h) return;
  const dpr = Math.min(2, devicePixelRatio || 1);
  if (screen === 'title' || screen === 'rules') return;
  const kind = ring ? 'ring' : 'play';
  if (!scene || scene.w !== w || scene.h !== h || scene.dpr !== dpr || scene.screen !== kind) {
    view.width = Math.round(w * dpr);
    view.height = Math.round(h * dpr);
    scene = ring ? Object.assign(makeRing(w, h, dpr, h < 480 ? 76 : 128), { screen: kind }) : makeScene(w, h, dpr, kind);
  }
  if (ring) app.style.setProperty('--say', `${scene.say}px`);
  if (screen === 'end') chart();
}
addEventListener('resize', resize);

function draw(now) {
  g.setTransform(scene.dpr, 0, 0, scene.dpr, 0, 0);
  if (ring) return drawRing(g, scene, ring.run, now, { calm, free: ring.free });
  drawRoad(g, scene, stage, run, now);
  drawMap(g, scene, stage, run, now, calm);
}

function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.1, (now - prev) / 1000 || 0);
  prev = now;
  if (screen === 'rules') {
    if (demo) runDemo(calm ? 0 : dt);
    return;
  }
  if (screen === 'title' || !(run || ring) || !scene) return;
  if (ring) {
    for (acc += dt * QUICK; acc >= DT; acc -= DT) ringTick();
    ringHud();
  } else if (screen === 'play') {
    acc += dt * (fast ? 6 : 1);
    while (acc >= DT) {
      acc -= DT;
      tick();
      if (done(run)) {
        finish();
        break;
      }
    }
    if (screen === 'play') hud();
  }
  hum();
  draw(now);
}

/* ---------- hands ---------- */

const press = (on) => {
  if (screen !== 'play' || ring?.free) on = false;
  down = on;
};
addEventListener('pointerdown', (e) => {
  if (screen !== 'play' || e.target.closest?.('button')) return;
  e.preventDefault();
  wake();
  press(true);
});
addEventListener('pointerup', () => press(false));
addEventListener('pointercancel', () => press(false));
addEventListener('blur', () => press(false));
addEventListener('contextmenu', (e) => e.preventDefault());
addEventListener('touchmove', (e) => e.preventDefault(), { passive: false });
const GAS = new Set([' ', 'ArrowUp', 'w', 'W']);
addEventListener('keydown', (e) => {
  if (e.key === 'm' || e.key === 'M') $('sound').click();
  if (screen !== 'play') return;
  if (e.key === 'Escape') title();
  if (!GAS.has(e.key) && e.key !== 'ArrowDown') return;
  e.preventDefault();
  wake();
  if (GAS.has(e.key)) press(true);
});
addEventListener('keyup', (e) => {
  if (!GAS.has(e.key)) return;
  if (screen === 'play') e.preventDefault();
  press(false);
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden) press(false);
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

title();
requestAnimationFrame(frame);
/** For tests with a browser: lets a script take the wheel. */
window.__jam = { get ring() { return ring; }, coachRing, get run() { return run; }, press, skip: (policy) => { while (screen === 'play') { down = policy(run); tick(); if (done(run)) finish(); } } };
