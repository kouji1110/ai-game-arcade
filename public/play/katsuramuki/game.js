/* 大根、向かいの鍋まで: 画面と操作。決まりは logic.js、絵は draw.js */
import { GOAL, begin, bowls, dish, mend, metres, nextPlace, placeAt, reach, show, step, thickness } from './logic.js';
import { camFor, lens, scene } from './draw.js';
import { hush, peel, sfx, sound } from './sound.js';

const SLUG = 'katsuramuki';
const $ = (id) => document.getElementById(id);
const read = (k, d) => { try { return JSON.parse(localStorage.getItem(`${SLUG}:${k}`)) ?? d; } catch { return d; } };
const keep = (k, v) => { try { localStorage.setItem(`${SLUG}:${k}`, JSON.stringify(v)); } catch { /* 覚えられなくても遊べる */ } };

const num = (v) => (Number.isFinite(v) && v > 0 ? v : 0);
let best = num(read('best', 0));
let tries = num(read('tries', 0));
let st = null, hold = false, started = false, cam = -0.5, look = 90, drop = 0, tornAt = 0, seen = null, said = 0, flagAt = 0, shown = '', pulled = '', soon = false, heldAt = 0;
let clock = 0, last = 0;

const view = $('view');
function fit(c) {
  const r = c.getBoundingClientRect();
  const d = Math.min(2, window.devicePixelRatio || 1);
  const [w, h] = [Math.round(r.width * d), Math.round(r.height * d)];
  if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
  const g = c.getContext('2d');
  g.setTransform(d, 0, 0, d, 0, 0);
  return [g, r.width, r.height];
}
const say = (html) => { if (shown !== html) { shown = html; $('say').innerHTML = html; } };
function toNext(m) {
  const n = nextPlace(m);
  const text = n ? `${n.name}まで ${(Math.ceil((n.m - m) * 10) / 10).toFixed(1)}m` : `おかわり ${bowls(m)}杯`;
  if ($('next').textContent !== text) $('next').textContent = text;
}
function picks() {
  $('picks').innerHTML = [0, 1].map((i) => `<i class="${i < st.picks ? '' : 'gone'}"></i>`).join('');
  $('picks').setAttribute('aria-label', `つまようじ、あと${st.picks}本`);
}

function start() {
  // 1本めは、でこぼこの少ない大根。あとは毎回ちがう
  pulled = '';
  st = begin(tries ? (tries * 7919 + 13) % 99991 : 5, tries ? 2.9 : 1.7);
  flagAt = best;
  hold = started = false;
  cam = -0.5;
  look = st.mean;
  drop = 0;
  seen = placeAt(0);
  said = 0;
  $('end').hidden = true;
  $('app').dataset.screen = 'play';
  picks();
  $('long').textContent = '0.00';
  toNext(0);
  say('押すと刃が深く入る。<br>はなすと浮く。');
  view.focus({ preventScroll: true });
}
function home() {
  st = null;
  peel(0);
  $('app').dataset.screen = 'title';
  note();
  $('go').focus({ preventScroll: true });
}
function note() {
  $('goNote').textContent = best ? `いちばん ${show(best)} m` : '';
}

function press() {
  if (!st || st.done || hold) return;
  sfx.wake();
  if (st.torn) {
    if (clock - tornAt < 0.22) { soon = true; return; }
    mend(st);
    drop = 0;
    sfx.pick();
    say('');
  }
  started = true;
  hold = true;
}
/** 指をはなす */
const release = () => { hold = false; soon = false; };

function finish() {
  tries++;
  keep('tries', tries);
  const m = metres(st);
  const first = !best;
  const more = m > best;
  const far = (n) => (Math.ceil((n.m - m) * 10) / 10).toFixed(1);
  if (more) {
    best = m;
    keep('best', Math.round(m * 1000) / 1000);
    try { localStorage.setItem(`arcade:record:${SLUG}`, JSON.stringify({ label: `大根1本で ${show(m)}m`, updatedAt: Date.now() })); } catch { /* なし */ }
  }
  const place = placeAt(m);
  $('long').textContent = show(m);
  toNext(m);
  const n = bowls(m);
  const thick = thickness(st);
  $('endKind').textContent = m >= GOAL ? '向かいの鍋にとどきました' : st.done === 'core' ? '芯までむききりました' : `${torn(st.torn?.who)}切れました`;
  $('endTitle').textContent = `${show(m)} m`;
  $('endLine').innerHTML = `${place.m ? `${place.name}まで。<br>` : ''}${n ? `向かいの3人が、おかわり${n}杯。` : place.say}`;
  const next = nextPlace(m);
  $('endNote').innerHTML = `平均の厚さ ${thick.toFixed(1)}mm。<br>${dish(thick)}<br>${more && !first && m - flagAt >= 0.01 ? `これまでより ${show(m - flagAt)}m 長い。` : !more && best - m >= 0.01 ? `いちばんは ${show(best)}m。` : next ? `${next.name}まで、あと ${far(next)}m。` : ''}`;
  $('live').textContent = `${show(m)}メートル。${place.name}まで。`;
  setTimeout(() => { if (st?.done) { say(''); $('end').hidden = false; $('again').focus({ preventScroll: true }); } }, 700);
  const text = `大根、向かいの鍋まで\n大根1本を${thick.toFixed(1)}mmの厚さにむいて ${show(m)}m。\n${place.m ? `${place.name}にとどいた。` : ''}${n ? `向かいの家が、おかわり${n}杯` : place.say}`;
  try { if (parent !== window) parent.postMessage({ type: 'arcade:result', slug: SLUG, text, image: photo(m) }, location.origin); } catch { /* なし */ }
}

/** 送る絵: 帯がとどいた所と、長さ */
function photo(m) {
  try {
    const c = Object.assign(document.createElement('canvas'), { width: 1280, height: 800 });
    const g = c.getContext('2d');
    g.scale(2, 2);
    scene(g, 640, 400, clock, st, camFor(m, 640, 400), { best: 0, drop: 0 });
    g.fillStyle = '#1d2420';
    g.beginPath();
    g.roundRect(20, 20, 210, 76, 18);
    g.fill();
    g.fillStyle = '#fff';
    g.font = '800 46px sans-serif';
    g.textBaseline = 'middle';
    g.textAlign = 'center';
    g.fillText(`${show(m)} m`, 125, 60);
    return c.toDataURL('image/jpeg', 0.86);
  } catch { return undefined; }
}

/** 切れたわけ */
const torn = (who) => (!who ? 'うすすぎて' : who === '風' ? '風にあおられて' : `${who}に引っぱられて`);
function advance(dt) {
  if (!st || !started || st.done) { peel(0); return; }
  if (st.torn) { if (soon && clock - tornAt >= 0.22) { soon = false; press(); } return; }
  const was = st.turns, wasTug = st.tug > 0, wasHeld = st.held;
  for (let left = dt; left > 0 && !st.torn && !st.done; left -= 1 / 120) step(st, Math.min(left, 1 / 120), hold);
  if (st.tug > 0 && !wasTug) { sfx.tug(); navigator.vibrate?.(18); }
  if (st.held > wasHeld && !st.torn) sfx.pick();
  const m = metres(st);
  peel(st.torn || st.done ? 0 : st.now);
  if (st.torn) {
    tornAt = clock;
    sfx.tear();
    picks();
    navigator.vibrate?.(30);
    if (!st.done) say(`${torn(st.torn.who)}切れた。<br>押すと、つまようじでつなぐ。`);
    hold = false;
  }
  if (st.done) { if (st.done === 'core') sfx.done(); finish(); return; }
  if (st.torn) return;
  $('long').textContent = show(m);
  toNext(m);
  const p = placeAt(m);
  if (p !== seen) {
    seen = p;
    if (p.m >= GOAL) { sfx.goal(); said = clock; say('向かいの鍋に入った！'); } else sfx.place();
  }
  // はじめの1本は、だれかが手をのばすたびに、こらえ方を言う。ほかの言葉より先
  if (tries < 1 && p.m < GOAL) {
    const who = st.tug > 0 ? st.who : reach(st) > 0 ? st.pulls[st.next].who : '';
    if (who) { if (!pulled) heldAt = st.held; pulled = who; say(who === '風' ? '風がくる。<br>あおられたら、押してこらえる。' : `${who}がつかむ。<br>引っぱられたら、押してこらえる。`); return; }
    if (pulled) { const kept = st.held > heldAt; pulled = ''; said = clock - 2; say(kept ? 'こらえた！' : ''); }
  }
  // 教えるのは、要るときに1行ずつ
  if (tries < 2 && p.m < GOAL) {
    if (was < 1 && st.turns >= 1) { said = clock; sfx.turn(); say('1周。いまの形は、<br>さっき自分でむいたあと。'); } else if (st.turns < 1 && m > 0.16) say('うすくむくほど、長くなる。');
  }
  if (!said && m > 0.16 && tries >= 2) say('');
  if (said && clock - said > 3.2) { said = 0; say(''); } else if (st.turns >= 1 && !said) say('');
}

function draw() {
  if (!st) return;
  const [g, w, h] = fit(view);
  const top = Math.round(h * 0.46);
  cam += (camFor(metres(st), w, top) - cam) * 0.12;
  look += (st.mean - look) * 0.06;
  if (st.torn) drop = Math.min(26, (clock - tornAt) * 120);
  scene(g, w, top, clock, st, cam, { best: flagAt, drop });
  g.save();
  g.translate(0, top);
  lens(g, w, h - top, clock, st, look);
  g.restore();
  g.fillStyle = '#1d2420';
  g.fillRect(0, top - 3, w, 6);
}
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000 || 0);
  last = now;
  clock += dt;
  advance(dt);
  draw();
  requestAnimationFrame(frame);
}

view.addEventListener('pointerdown', (e) => { if (e.button) return; e.preventDefault(); view.setPointerCapture?.(e.pointerId); press(); });
for (const k of ['pointerup', 'pointercancel', 'lostpointercapture']) view.addEventListener(k, release);
view.addEventListener('contextmenu', (e) => e.preventDefault());
addEventListener('keydown', (e) => {
  if (!$('sheet').hidden) { if (e.key === 'Escape') help(false); return; }
  if (e.key === 'm' || e.key === 'M') return toggle();
  if (!st) return;
  if (e.key === 'Escape') return home();
  if ([' ', 'Enter', 'ArrowDown'].includes(e.key) && !st.done && !e.target.closest('button')) { e.preventDefault(); if (!e.repeat) press(); }
});
addEventListener('keyup', release);
addEventListener('blur', release);
document.addEventListener('visibilitychange', () => { release(); if (document.hidden) peel(0); });

function toggle() {
  hush(sound.on);
  keep('sound', sound.on);
  tell();
}
function tell() {
  $('titleSound').textContent = sound.on ? '音 入' : '音 切';
  for (const id of ['titleSound', 'sound']) $(id).setAttribute('aria-pressed', String(sound.on));
}
function help(open) {
  $('sheet').hidden = !open;
  if (!open) return $('goHelp').focus();
  $('card').innerHTML = '<h2 id="cardTitle">遊び方</h2><p>画面のどこでも、押すと刃が深く入り、はなすと浮く。</p><p>うすくむくほど帯は長くなる。うすすぎると切れて、つまようじを1本使う。</p><p>とどいた先で、弟やねこが帯をつかむ。引っぱられたら、押してこらえる。</p><p>大根は回っている。1周すると、さっき自分でむいた形がもどってくる。</p><button class="btn main" id="shut">とじる</button>';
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
note();
requestAnimationFrame(frame);
