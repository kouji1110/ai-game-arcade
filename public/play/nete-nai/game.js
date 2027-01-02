/* 寝てないって言ってる: 画面と進み方。話は talk.js、決まりは logic.js、絵は draw.js */
import { AWAKE, BUMP, LAST, LEGS } from './talk.js';
import { DAWN, DRIVE, KM, NAP, PARKS, START, arrive, begin, best, bump, forcedNap, hm, inTime, nap, plan, shout, spare } from './logic.js';
import { scene, shore } from './draw.js';
import { engine, hush, sfx, sound } from './sound.js';

const SLUG = 'nete-nai';
const $ = (id) => document.getElementById(id);
const read = (k, d) => { try { return JSON.parse(localStorage.getItem(`${SLUG}:${k}`)) ?? d; } catch { return d; } };
const keep = (k, v) => { try { localStorage.setItem(`${SLUG}:${k}`, JSON.stringify(v)); } catch { /* 覚えられなくても遊べる */ } };
const CPS = 10.5; // 1秒に話す字
const GRACE = 1.8; // 夢を言い終えてから、車がふらつくまで

let trips = Number(read('trips', 0)) || 0;
let st = null, lines = [], at = 0, line = null;
/** pause 話と話のあいだ / head / tail / after 言い終えた / react 返事 / park / end */
let phase = 'title', since = 0, shown = 0, next = null;
let clock = 0, last = 0, road = 0, eye = 0, nod = 0, mouth = 0, mood = '', shake = 0, lid = 0, lidOn = false, drift = 0, jointAt = 0, blinkAt = 3, finale = false, heard = '', midway = false, stale = false;

const to = (p) => { phase = p; since = 0; };
const talk = (html) => { $('talk').innerHTML = html; };
const esc = (s) => s.replace(/[<&]/g, '');
const tip = (s) => { $('tip').textContent = s; };

function start() {
  st = begin(trips ? (Date.now() % 90000) + 7 : 11, !trips);
  finale = false;
  heard = '';
  lid = 0;
  $('end').hidden = $('park').hidden = true;
  $('foot').hidden = false;
  $('app').dataset.screen = 'play';
  engine(true);
  leg();
  tip(trips ? '' : '話がおかしくなったら、起こす');
  $('shout').focus({ preventScroll: true });
}
function leg() {
  lines = plan(st);
  at = -1;
  lidOn = st.leg >= 1;
  $('shout').hidden = false;
  $('shout').textContent = '起きて！';
  $('park').hidden = true;
  talk('');
  tip(['', 'あなたも眠い。窓を押すと目が開く', '寝た顔で、本当の話もするらしい', '目をあけたまま寝ることもある', ''][st.leg]);
  to('pause');
  next = say;
}
function say() {
  at++;
  if (at >= lines.length) return st.leg === LEGS.length - 1 && !finale ? lastWord() : reach();
  line = lines[at];
  shown = 0;
  mood = '';
  if (at === 2 || stale) tip('');
  stale = false;
  to('head');
}
function lastWord() {
  finale = true;
  line = { a: LAST[0], b: LAST[1], dream: false, last: true };
  shown = 0;
  lidOn = false;
  lid = 0;
  tip('');
  $('shout').textContent = '……起きてる？';
  to('head');
}
const print = () => {
  const text = line.a + line.b;
  talk(`「${esc(text.slice(0, shown))}${shown >= text.length ? '」' : ''}`);
};

function press() {
  if (!st || !['head', 'tail', 'after'].includes(phase)) return;
  lid = 0;
  sfx.shout();
  if (line.last) {
    heard = 'asked';
    mood = '';
    talk('「起きてるよ。本気で言ってる。」');
    to('react');
    next = reach;
    return;
  }
  const how = shout(st, line, shown - line.a.length);
  const pick = (list) => list[Math.floor(st.rnd() * list.length)];
  if (how === 'caught') {
    mood = 'shock';
    tip('');
    // 早く起こしても、寝言のつづきは読める
    talk(`<span><small>……${esc(line.b)}</small>「${line.back}」</span>`);
  } else {
    sfx.wrong();
    mood = 'sulk';
    talk(`<span><small>……${esc(line.b)}</small>「${pick(AWAKE)}」</span>`);
    tip('本当の話だった。すねて、眠くなる');
    stale = true;
  }
  to('react');
  next = say;
}
function miss() {
  const stop = bump(st, line);
  shake = 1;
  sfx.bump();
  navigator.vibrate?.([60, 30, 60, 30, 120]);
  mood = 'shock';
  talk(`「${BUMP[(st.bumps - 1) % BUMP.length]}」`);
  tip(stop ? '' : `いまのは夢。ふらつき${st.bumps}回（3回で休けい）`);
  to('react');
  next = stop ? tooFar : () => { tip(''); say(); };
}
/** 3回ふらついた。事故にはしない。ここで寝る */
function tooFar() {
  forcedNap(st);
  midway = true;
  talk('');
  tip('');
  showPark('「……ごめん。ちょっと寝る。」', `30分寝た。いま${hm(st.clock + (at / lines.length) * DRIVE)}。`, null, '海へもどる', () => { $('park').hidden = true; $('shout').hidden = false; mood = ''; engine(true); to('pause'); next = say; });
}
function reach() {
  midway = false;
  if (arrive(st)) return finish();
  const name = PARKS[st.leg - 1];
  const left = spare(st);
  sfx.sign();
  talk('');
  tip('');
  showPark(`${name}パーキング`, left >= 0 ? `日の出は${hm(DAWN)}。${left}分の余裕がある。寝ると、夢がへる。` : `日の出の${hm(DAWN)}には、もう間に合わない。`, `寄って${NAP}分寝る`, 'このまま行く', leg);
}
function showPark(title, sayIt, rest, on, go) {
  to('park');
  lid = 0;
  engine(false);
  $('shout').hidden = true;
  $('park').hidden = false;
  $('parkSay').innerHTML = `<b>${title}</b><br>${sayIt}`;
  $('rest').hidden = !rest;
  $('rest').textContent = rest ?? '';
  $('on').textContent = on;
  $('on').onclick = () => { engine(true); go(); };
  $('rest').onclick = () => {
    nap(st);
    to('nap');
    $('park').hidden = true;
    talk('すー……');
    next = () => { lid = eye = 0; engine(true); go(); if (!$('tip').textContent) tip('15分寝た。ハギの目がぱっちりした'); };
  };
  $(rest ? 'rest' : 'on').focus({ preventScroll: true });
}
function finish() {
  to('end');
  engine(false);
  sfx.sea();
  trips++;
  keep('trips', trips);
  const ok = inTime(st);
  const record = Number(read('best', -1));
  const rate = st.dreams ? Math.round((st.caught / st.dreams) * 100) : 100;
  const score = ok ? rate : -1;
  if (ok && score > record) {
    keep('best', score);
    try { localStorage.setItem(`arcade:record:${SLUG}`, JSON.stringify({ label: `夢を${st.dreams}回中${st.caught}回とめて海へ`, updatedAt: Date.now() })); } catch { /* なし */ }
  }
  const quote = best(st);
  $('endKind').textContent = `${hm(st.clock)} 海に着いた`;
  $('endTitle').innerHTML = ok ? '日の出に<br>間に合った' : '日は、もう<br>のぼっていた';
  $('endLine').textContent = heard ? '会長は、あなたがあずかることになりました。' : 'だまっていたら、会長をあずかることになりました。';
  $('endBest').textContent = quote ? `今夜の寝言「${quote}」` : 'ハギは、1回も寝なかった。';
  $('endNote').innerHTML = `夢を${st.dreams}回中${st.caught}回とめた。${st.wrong ? `<br>本当の話を${st.wrong}回うたがった。` : ''}`;
  $('foot').hidden = true;
  tip('');
  $('live').textContent = `${hm(st.clock)}、海に着きました。`;
  setTimeout(() => { if (phase === 'end') { $('end').hidden = false; $('again').focus({ preventScroll: true }); } }, 1300);
  const text = `夜中の高速で、運転中の友だちが\n「${quote || '寝てない。'}」\nと言った。寝てないらしい。\n夢を${st.dreams}回中${st.caught}回とめて${ok ? '、日の出に間に合った' : '、日の出には遅れた'}。`;
  try { if (parent !== window) parent.postMessage({ type: 'arcade:result', slug: SLUG, text, image: photo() }, location.origin); } catch { /* なし */ }
}
/** 間に合った夜は、見ているあいだにのぼってくる */
const sunNow = (waited = 9) => (inTime(st) ? Math.min(0.34, Math.max(0, waited - 1) * 0.07) : Math.min(1, 0.4 + (st.clock - DAWN) / 90));
function photo() {
  try {
    const c = Object.assign(document.createElement('canvas'), { width: 1280, height: 800 });
    const g = c.getContext('2d');
    g.scale(2, 2);
    shore(g, 640, 400, clock, { sun: sunNow() });
    return c.toDataURL('image/jpeg', 0.86);
  } catch { return undefined; }
}
function home() {
  st = null;
  to('title');
  engine(false);
  $('app').dataset.screen = 'title';
  $('go').focus({ preventScroll: true });
}

function advance(dt) {
  if (!st || phase === 'end') return;
  since += dt;
  const driving = phase !== 'park' && phase !== 'nap';
  if (phase === 'nap') {
    lid = Math.min(0.85, lid + dt * 1.4);
    if (since > 1.9) return next();
  }
  if (driving) road += dt;
  if (driving && clock > jointAt) { jointAt = clock + 1.9; sfx.joint(); }
  shake = Math.max(0, shake - dt * 1.1);
  const dreaming = line?.dream && (phase === 'tail' || phase === 'after');
  if (phase === 'pause' && since > 0.55) next();
  else if (phase === 'react' && since > (mood === 'shock' ? 2.3 : 2)) { mood = ''; talk(''); to('pause'); }
  else if (phase === 'head' || phase === 'tail') {
    const total = line.a.length + line.b.length;
    // 文の切れめで一息。夢に入ると、すこしゆっくり
    const before = Math.floor(shown);
    shown = Math.min(total, shown + dt * CPS * (phase === 'tail' && since < 0.45 ? 0 : dreaming ? 0.86 : 1));
    if (Math.floor(shown) > before) {
      const ch = (line.a + line.b).charCodeAt(Math.floor(shown) - 1);
      if (Math.floor(shown) % 2) sfx.voice(ch, dreaming);
      print();
    }
    if (phase === 'head' && shown >= line.a.length) { shown = line.a.length; print(); to('tail'); }
    else if (shown >= total) to('after');
  } else if (phase === 'after') {
    if (line.dream ? since > GRACE : since > (line.last ? 3.4 : 0.9)) {
      if (line.dream) miss();
      else if (line.last) { talk('「……ありがとう。」'); to('react'); next = reach; }
      else { to('pause'); next = say; }
    }
  }
  // 夢を言い終えても起こさないと、車がガードレールのほうへ寄る
  const slip = line?.dream && phase === 'after' ? Math.min(1, since / GRACE) : 0;
  if (Math.floor(slip * 9) > Math.floor(drift * 9)) sfx.drift(slip);
  drift = slip || Math.max(0, drift - dt * 2.4);
  if (lidOn && ['pause', 'head', 'tail', 'after'].includes(phase)) lid = Math.min(1, lid + dt / (st.leg === 1 ? 16 : 13));
  // 目と頭。夢に入って少しすると、とじる
  const tired = st.sleepy / 100;
  if (clock > blinkAt) blinkAt = clock + 1.6 + st.rnd() * 2.6;
  const blink = blinkAt - clock < 0.16 + tired * 0.3 ? 1 : 0;
  const into = phase === 'nap' ? 9 : line?.shut && (phase === 'tail' || phase === 'after') ? (phase === 'after' ? 9 : since) : 0;
  const want = mood ? 0 : into > 0.9 ? 1 : Math.max(blink, 0.12 + tired * 0.55);
  eye += (want - eye) * Math.min(1, dt * (mood === 'shock' ? 20 : blink ? 16 : 7));
  nod += ((into > 0.9 ? 0.9 : tired * 0.14 + (mood === 'shock' ? -0.25 : 0)) - nod) * Math.min(1, dt * (mood === 'shock' ? 14 : 2.2));
  const speaking = (phase === 'head' || (phase === 'tail' && since > 0.45) || (phase === 'react' && since < 1));
  mouth = speaking ? 0.5 + 0.5 * Math.sin(clock * 17) : mouth * 0.7;
}

const view = $('view');
function draw() {
  if (!st) return;
  const r = view.getBoundingClientRect();
  if (r.width < 2) return;
  const d = Math.min(2, window.devicePixelRatio || 1);
  const [cw, ch] = [Math.round(r.width * d), Math.round(r.height * d)];
  if (view.width !== cw || view.height !== ch) { view.width = cw; view.height = ch; }
  const g = view.getContext('2d');
  g.setTransform(d, 0, 0, d, 0, 0);
  if (phase === 'end') {
    $('clock').textContent = hm(Math.max(st.clock, DAWN));
    $('far').textContent = '';
    return shore(g, r.width, $('end').hidden ? r.height : $('end').offsetTop + 2, clock, { sun: sunNow(since) });
  }
  const part = lines.length && (!['park', 'nap'].includes(phase) || midway) ? Math.min(1, Math.max(0, at) / lines.length) : 0;
  const now = st.clock + part * DRIVE;
  $('clock').textContent = hm(now);
  $('far').textContent = `海まで ${Math.max(1, Math.round((LEGS.length - st.leg - part) * KM))}km`;
  const dawn = Math.max(0, Math.min(1, (now - START - 50) / (DAWN - START - 50)));
  scene(g, r.width, r.height, clock, { road, dawn, eye: Math.max(0, Math.min(1, eye)), nod, mouth, mood, shake, drift, base: $('foot').offsetTop + 34 });
  const close = lid < 0.35 ? 0 : ((lid - 0.35) / 0.65) ** 1.3;
  const area = $('foot').offsetTop + $('talk').offsetTop + $('talk').offsetHeight;
  // 話の字にかかるのは、とじきる前の少しだけ
  const face = $('foot').offsetTop, low = lid < 0.86 ? 0 : (lid - 0.86) / 0.14;
  $('lidTop').style.height = `${close * face * 0.8 + low * (area - face * 0.8)}px`;
  $('lidLow').style.top = `${face - close * face * 0.2}px`;
  $('lidLow').style.height = `${close * face * 0.2}px`;
}
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000 || 0);
  last = now;
  if (!document.hidden && $('sheet').hidden) { clock += dt; advance(dt); }
  draw();
  requestAnimationFrame(frame);
}

$('shout').addEventListener('pointerdown', (e) => { if (e.button) return; e.preventDefault(); press(); });
const open = (e) => { if (st && phase !== 'end' && !e.target.closest('button')) { lid = 0; if (lidOn) tip(''); } };
$('play').addEventListener('pointerdown', open);
addEventListener('keydown', (e) => {
  if (!$('sheet').hidden) { if (e.key === 'Escape') help(false); return; }
  if (e.key === 'm' || e.key === 'M') return toggle();
  if (!st) return;
  if (e.key === 'Escape') return home();
  if (e.key === 'ArrowUp') { e.preventDefault(); lid = 0; if (lidOn) tip(''); return; }
  const other = e.target.closest?.('button');
  if ((e.key === ' ' || e.key === 'Enter') && (!other || other.id === 'shout')) { e.preventDefault(); if (!e.repeat) press(); }
});
document.addEventListener('visibilitychange', () => { engine(!document.hidden && !!st && !['park', 'end', 'title'].includes(phase)); });

function toggle() {
  hush(sound.on);
  keep('sound', sound.on);
  tell();
  if (sound.on && st && !['park', 'end'].includes(phase)) engine(true);
}
function tell() {
  $('titleSound').textContent = sound.on ? '音 入' : '音 切';
  for (const id of ['titleSound', 'sound']) $(id).setAttribute('aria-pressed', String(sound.on));
}
function help(show) {
  $('sheet').hidden = !show;
  if (!show) return $('goHelp').focus();
  $('card').innerHTML = '<h2 id="cardTitle">遊び方</h2><p>話の途中から夢になったら「起きて！」を押す。夢には、前に聞いた話がまざる。変でも本当の話はある。</p><p>起こせないと、車が白線をふむ。3回で、30分寝ることになる。</p><p>パーキングで15分寝ると、夢がへる。日の出は5時10分。</p><p>本当に眠い夜は、起こすより休んでください。</p><button class="btn main" id="shut">とじる</button>';
  $('shut').onclick = () => help(false);
  $('shut').focus();
}
$('go').onclick = () => { sfx.wake(); start(); };
$('again').onclick = start;
$('home').onclick = home;
$('goHelp').onclick = () => help(true);
$('sheet').onclick = (e) => void (e.target === $('sheet') && help(false));
$('titleSound').onclick = $('sound').onclick = toggle;
if (read('sound', true) === false) hush(true);
tell();
requestAnimationFrame(frame);
