import { DT, LIMIT, act, coming, start, step, tally } from './sim.js';
import { ROOMS, roomOf } from './rooms.js';
import { breakfast, doors, letters, paint, size, watched } from './draw.js';
import { play, sound } from './sound.js';

const SLUG = 'makura-nage';
const KEY = `${SLUG}:tomari`;
const $ = (id) => document.getElementById(id);
const app = $('app');
const box = $('room');
const view = $('view');
const pen = view.getContext('2d');
const OPEN = 2.3;

/** past[i]: 部屋 i で勝ったときの動き。sec[i]: かかった秒 */
let kept = { past: [], sec: [], far: 0, seen: 0 };
try {
  const raw = JSON.parse(localStorage.getItem(KEY) ?? 'null');
  if (raw && Array.isArray(raw.past) && raw.past.every((p) => Array.isArray(p) && p.length)) kept = { past: raw.past, sec: Array.isArray(raw.sec) ? raw.sec : [], far: Number(raw.far) || 0, seen: Number(raw.seen) || 0 };
} catch {
  /* はじめての人 */
}
const nameOf = (i) => ROOMS[i]?.name ?? `離れ ${i - 4}`;
function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(kept));
    if (kept.far) localStorage.setItem(`arcade:record:${SLUG}`, JSON.stringify({ label: `${nameOf(kept.far - 1)}まで勝った`, updatedAt: Date.now() }));
  } catch {
    /* 残せなくても遊べる */
  }
}

let n = 0;
let s = null;
let z = size(390, 500);
let mode = 'off'; // open fight end morning
let now = 0;
let since = 0;
let last = 0;
let left = 0;
let fx = [];
let wide = 0;
let want = null;
let tries = 0;
let ate = [];

function fit() {
  const r = box.getBoundingClientRect();
  if (!r.width || !r.height) return;
  const d = Math.min(2, devicePixelRatio || 1);
  view.width = Math.round(r.width * d);
  view.height = Math.round(r.height * d);
  pen.setTransform(d, 0, 0, d, 0, 0);
  z = size(r.width, r.height);
}
function tell(text, tip = '') {
  $('live').textContent = text;
  $('tip').textContent = tip;
  $('tip').hidden = !tip;
}
/** 押したのが少し早くても、できるようになったらすぐ動く */
const press = (k) => {
  if (mode === 'fight') want = { k, until: now + (k === 'left' || k === 'right' ? 0.13 : 0.35) };
};
const PAD = [
  ['lamp', '電気を消す', '↓'],
  ['futon', 'ふとんを投げる', '↑'],
  ['left', '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 4 6 12l9 8z"/></svg>', '', '左へ'],
  ['right', '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 4l9 8-9 8z"/></svg>', '', '右へ'],
  ['pillow', 'まくら', 'スペース'],
];
let holding = 0;
function pad() {
  const desk = $('desk');
  desk.className = 'is-pad';
  desk.innerHTML = PAD.map(([k, word, key, name]) => `<button class="pad ${k}" data-k="${k}"${name ? ` aria-label="${name}"` : ''}><b>${word}</b>${key ? `<small>${key}</small>` : ''}</button>`).join('');
  for (const b of desk.children) {
    const k = b.dataset.k;
    b.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      clearInterval(holding);
      press(k);
      if (k === 'left' || k === 'right') holding = setInterval(() => press(k), 150);
    });
    for (const off of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(off, () => clearInterval(holding));
    b.addEventListener('contextmenu', (e) => e.preventDefault());
    b.addEventListener('click', (e) => e.detail === 0 && press(k));
  }
}
function choices(list) {
  clearInterval(holding);
  const desk = $('desk');
  desk.className = 'is-after';
  desk.innerHTML = '';
  for (const [text, main, go] of list) {
    const b = document.createElement('button');
    b.className = main ? 'btn main' : 'btn';
    b.innerHTML = text;
    b.addEventListener('click', go);
    desk.append(b);
  }
  if (matchMedia('(hover: hover)').matches) desk.firstChild?.focus({ preventScroll: true });
}
const count = (t) => [t.pillow && `まくら ${t.pillow}回`, t.futon && `敷きぶとん ${t.futon}回`, t.lamp && `電気 ${t.lamp}回`].filter(Boolean).join('・');
function begin(i) {
  if (i !== n) tries = 0;
  n = i;
  kept.past.length = Math.min(kept.past.length, i);
  kept.sec.length = Math.min(kept.sec.length, i);
  const r = roomOf(i, kept.past);
  s = start(r.foes);
  fx = [];
  wide = 0;
  want = null;
  app.dataset.screen = 'play';
  $('card').hidden = true;
  $('over').hidden = true;
  $('where').textContent = r.name;
  clock();
  pad();
  fit();
  mode = 'open';
  since = now;
  play.door();
  const t = tally(r.foes.flatMap((f) => f.record ?? []));
  const who = i === 0 ? '寝ぼけたこけしが1つ。' : i < 3 ? 'さっきの部屋のあなたを、見ていたこけし。' : i === 3 ? '前の2つの部屋を、見ていたこけし。' : i === 4 ? '全部の部屋の、あなた。' : '新しいほうから3つの部屋の、あなた。';
  $('enter').innerHTML = `<h2>${r.name}</h2><p>${who}</p>${i ? `<p class="knows">覚えていること<br /><b>${count(t)}</b></p>` : ''}`;
  $('enter').hidden = false;
  tell(`${r.name}。${who}`);
  box.focus({ preventScroll: true });
}
function fight() {
  mode = 'fight';
  $('enter').hidden = true;
  left = 0;
  const touch = matchMedia('(hover: none)').matches;
  tell('', n === 0 ? (touch ? '左右でこけしの正面へ。まくらを投げる。' : '← → でこけしの正面へ。スペースでまくら、↑ で敷きぶとん。') : n === 1 && !tries ? '上の帯は、さっきのあなたが投げたもの。「いま」まで来たら、飛んできます。' : n === 2 && !tries ? '敷きぶとんは、敷きぶとんでしか落とせない。よけるなら、横へ2つ。' : n === 3 && !tries ? '「電気を消す」と、こけしは2秒ほど動けない。' : '');
}
function clock() {
  const rest = Math.max(0, Math.ceil((LIMIT - s.t) / 60));
  $('late').textContent = `見回りまで ${rest}秒`;
  $('late').classList.toggle('is-soon', rest <= 10);
}
function puff(lane, y, many, text = '') {
  fx.push({ at: now, lane, y, n: many, text });
}
function heard(e) {
  const [what, id, k] = e;
  if (what === 'throw') play.throw(k, id === 'me');
  else if (what === 'clash') {
    play.puff();
    puff(id, k, 7);
  } else if (what === 'dark') play.click();
  else if (what === 'hit' && id === 'me') {
    play.ouch();
    puff(s.me.lane, 0, 9);
  } else if (what === 'hit') {
    const f = s.foes.find((x) => x.id === id);
    play.wood(k === 'futon');
    puff(f.lane, f.y, k === 'futon' ? 16 : 7, k === 'futon' ? 'ばふっ' : 'コン');
  } else if (what === 'out') play.roll();
}
function tick() {
  if (mode === 'open' && now - since > OPEN) fight();
  if (mode === 'fight') {
    if (want && now <= want.until) {
      if (act(s, want.k)) {
        if (want.k === 'futon' || want.k === 'lamp') wide = 1.4;
        if (want.k === 'lamp') play.click();
        want = null;
      }
    } else want = null;
    for (const e of step(s)) heard(e);
    if (s.t % 30 === 0) clock();
    if (n === 0 && s.t === 300) $('tip').hidden = true;
    if (n > 0 && s.t === 420) $('tip').hidden = true;
    if (s.done) over();
  }
  if (mode === 'over' && now - since > 0.9) (s.done === 'win' ? won : lost)();
  wide = Math.max(0, wide - DT);
}
function over() {
  mode = 'over';
  since = now;
  $('tip').hidden = true;
  if (s.done === 'win') play.win();
  else play.lose();
}
function card(kind, html) {
  $('card').className = kind;
  $('card').innerHTML = html;
  $('card').hidden = false;
}
function won() {
  mode = 'end';
  tries = 0;
  const t = tally(s.record);
  const sec = Math.round(s.t / 60);
  kept.past[n] = s.record;
  kept.sec[n] = sec;
  kept.far = Math.max(kept.far, n + 1);
  save();
  if (n === ROOMS.length - 1) return morning();
  const next = t.lamp ? '次の部屋では、急にまっくらになります。' : t.futon >= 2 ? `次の部屋では、敷きぶとんが${t.futon}枚とんできます。` : t.futon ? '次の部屋では、敷きぶとんも1枚とんできます。' : '静かな勝ちかたです。次の相手も、まくらしか投げません。';
  card('is-won', `<h2>${nameOf(n)}、${sec}秒</h2><p>となりの部屋が覚えたこと</p><p class="big">${count(t)}</p><p>${next}</p>`);
  tell(`勝ち。${next}`);
  choices([['次の部屋へ', true, () => begin(n + 1)], ['この部屋を、<br />もっと静かに', false, () => begin(n)]]);
  if (n >= ROOMS.length) report(`離れの${n - 4}つめまで、自分のまねに勝ちました。\nさいごに覚えられたのは、${count(t)}。`, `離れ ${n - 4}`);
}
function lost() {
  mode = 'end';
  tries += 1;
  const late = s.done === 'late';
  const t = tally(roomOf(n, kept.past).foes.flatMap((f) => f.record ?? []));
  card('is-lost', late ? '<h2>先生の見回りです</h2><p>40秒で勝てませんでした。みんな、寝たふりをしています。</p>' : `<h2>${n ? 'あなたの投げかたに負けた' : 'まくらに負けた'}</h2><p>${n ? `相手が覚えていたのは、${n > 2 ? `前の${n === 3 ? 2 : n === 4 ? 4 : 3}つの部屋の` : ''}${count(t)}。${t.futon || t.lamp ? '使わずに勝っておけば、返ってきません。' : ''}` : 'こけしは、投げていないのですが。'}</p>`);
  tell(late ? '時間切れ' : '負け');
  const list = [['もう1回', true, () => begin(n)]];
  if (n) list.push([`${nameOf(n - 1)}から<br />やりなおす`, false, () => begin(n - 1)]);
  choices(list);
  if (n >= ROOMS.length) report(`離れの${n - 4}つめで、自分のまねに負けました。`, `離れ ${n - 4}`);
}
const sumOf = () => kept.past.slice(0, 5).reduce((a, r) => { const t = tally(r); for (const k in t) a[k] += t[k]; return a; }, { pillow: 0, futon: 0, lamp: 0, walk: 0 });
function morning() {
  mode = 'morning';
  since = now;
  ate = [];
  const t = sumOf();
  const sec = kept.sec.slice(0, 5).reduce((a, b) => a + b, 0);
  $('where').textContent = '朝ごはん';
  $('late').textContent = '7時30分';
  $('late').classList.remove('is-soon');
  const line = !t.futon && !t.lamp ? 'まくらだけで勝ちました。こけしたちも、おぎょうぎがいい。' : t.futon > 9 ? `敷きぶとんを${t.futon}回。旅館の人が、だまって干しています。` : `投げたのは、${count(t)}。`;
  card('is-morning', `<h2>全部の部屋で勝った</h2><p>${sec}秒。${line}</p>`);
  tell(`全部の部屋で勝ちました。${line}`);
  choices([['ごはんを食べる', true, eat], ['離れへ行く', false, () => begin(5)], ['梅の間から', false, () => begin(0)]]);
  report(`5つの部屋で、自分のまねに勝ちました（${sec}秒）。\n投げたのは、${count(t)}。`, `${sec}秒`);
}
function eat() {
  ate.push(now);
  play.eat();
  setTimeout(() => mode === 'morning' && [0, 60, 110, 170].forEach((d) => setTimeout(play.eat, d)), 650);
}
/** ひと口ぶんの動き。0 → 1 → 0 */
const bite = (at) => {
  const t = now - at;
  return t < 0 || t > 0.6 ? 0 : Math.sin((t / 0.6) * Math.PI);
};
function show(pen, z) {
  if (mode === 'morning') {
    breakfast(pen, z.w, z.h, { eat: Math.max(0, ...ate.map(bite)), echo: Math.max(0, ...ate.map((t) => bite(t + 0.65))), who: [5, 6, 7, 8], now });
    return;
  }
  const list = n ? s.foes.flatMap((f, i) => coming(f, 210).map(([w, k]) => [w, k, i > 0])).sort((a, b) => b[0] - a[0]) : null;
  paint(pen, z, s, { now, fx, eyes: { n: Math.min(8, 2 + n + (wide ? 3 : 0)), wide }, list });
  if (mode === 'end' && s.done === 'win') watched(pen, z, now, Math.min(6, n + 3));
  if (mode === 'open') doors(pen, z, (now - since) / OPEN);
}
function frame(ms) {
  requestAnimationFrame(frame);
  left += Math.min(0.1, (ms - last) / 1000 || 0);
  last = ms;
  if (app.dataset.screen !== 'play' || !$('over').hidden) {
    left = 0;
    return;
  }
  while (left >= DT) {
    left -= DT;
    now += DT;
    tick();
  }
  fx = fx.filter((f) => now - f.at < 0.6);
  show(pen, z);
  for (const b of $('desk').querySelectorAll('.pad')) {
    const k = b.dataset.k;
    b.classList.toggle('is-wait', k === 'lamp' ? s.me.lamp > 0 : (k === 'futon' || k === 'pillow') && (s.me.rest > 0 || s.me.wind > 0));
  }
}

function photo(big) {
  const c = document.createElement('canvas');
  c.width = 1280;
  c.height = 800;
  const p = c.getContext('2d');
  if (mode === 'morning') breakfast(p, 1280, 800, { eat: 0, echo: 0, who: [5, 6, 7, 8], now: 0 });
  else paint(p, size(1280, 800), s, { now, fx, eyes: { n: 8, wide: 1 }, list: null });
  p.fillStyle = '#231a1c';
  const w = 60 + big.length * 74;
  p.fillRect(40, 40, w, 116);
  letters(p, big, 40 + w / 2, 100, 74, '#fff8e8');
  return c.toDataURL('image/jpeg', 0.82);
}
function report(text, big) {
  let image;
  try {
    image = photo(big);
  } catch {
    /* 絵なしで送る */
  }
  try {
    parent.postMessage({ type: 'arcade:result', slug: SLUG, text: `まくら投げは、見られている\n${text}`, ...(image ? { image } : {}) }, location.origin);
  } catch {
    /* ひとりで開いている */
  }
}

let back = null;
function help() {
  back = document.activeElement;
  $('paper').innerHTML = '<h2>遊び方</h2><p>こけしの正面に立って、まくらを投げます。当たると1、敷きぶとんは横に3列ひろがって、当たると3。電気を消すと、相手はしばらく動けません。</p><p>となりの部屋のこけしが、ふすまの穴から見ています。次の部屋では、あなたが押したとおりに、同じ間で投げてきます。強いものを使って勝つと、強いものが返ってきます。</p><p>赤くなった列に、飛んできます。まくらは、よけるか、まくらを当てて落とします。敷きぶとんは、敷きぶとんでしか落とせません。</p><p>4回当たると負け（敷きぶとんは2回ぶん）。40秒で、先生が見回りに来ます。</p><button class="btn main" data-close>とじる</button>';
  $('over').hidden = false;
  $('paper').querySelector('button').focus({ preventScroll: true });
}
function closeHelp() {
  $('over').hidden = true;
  back?.focus?.({ preventScroll: true });
}
$('over').addEventListener('click', (e) => (e.target.closest('[data-close]') || e.target === $('over')) && closeHelp());
function home() {
  clearInterval(holding);
  mode = 'off';
  app.dataset.screen = 'title';
  notes();
}
function notes() {
  const i = kept.past.length;
  $('goNote').textContent = i ? `${nameOf(i)}から` : '5つの部屋・5分くらい';
  $('goNew').hidden = !i;
}
function mute() {
  sound.on = !sound.on;
  for (const id of ['sound', 'titleSound']) $(id).setAttribute('aria-pressed', String(sound.on));
  $('titleSound').textContent = sound.on ? '音 入' : '音 切';
}
$('go').addEventListener('click', () => begin(kept.past.length));
$('goNew').addEventListener('click', () => begin(0));
$('goHelp').addEventListener('click', help);
$('home').addEventListener('click', home);
$('sound').addEventListener('click', mute);
$('titleSound').addEventListener('click', mute);
addEventListener('keydown', (e) => {
  if (e.key === 'Escape') return $('over').hidden ? home() : closeHelp();
  if (e.key === 'm' || e.key === 'M') return mute();
  if (app.dataset.screen !== 'play' || !$('over').hidden || (mode !== 'fight' && mode !== 'open')) return;
  if ((e.key === ' ' || e.key === 'Enter') && document.activeElement?.closest?.('button')) return;
  const k = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'futon', ArrowDown: 'lamp', ' ': 'pillow', a: 'left', d: 'right', z: 'pillow', x: 'futon', c: 'lamp' }[e.key];
  if (!k) return;
  e.preventDefault();
  if (e.repeat && k !== 'left' && k !== 'right') return;
  press(k);
});
addEventListener('resize', () => app.dataset.screen === 'play' && fit());
addEventListener('blur', () => clearInterval(holding));
notes();
requestAnimationFrame(frame);
