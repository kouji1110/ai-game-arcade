import { ALL, NIGHTS, begin, canShow, dots, fresh, fromCode, hear, hintsOf, meaning, nudge, packShow, push, stageOf, talkLine, toAsk, toCode, unpackShow } from './logic.js';
import { ARM, C, CAT, DAIKON, FIST, LAIR, MIKAN, OPENPOT, POT, plan, room, tvText } from './draw.js';
import { hush, ready, sfx, sound, tv } from './sound.js';

const SLUG = 'kabe-don';
const $ = (id) => document.getElementById(id);
const app = $('app');
const load = (key) => {
  try {
    return JSON.parse(localStorage.getItem(`${SLUG}:${key}`));
  } catch {
    return null;
  }
};
const save = (key, v) => {
  try {
    localStorage.setItem(`${SLUG}:${key}`, JSON.stringify(v));
  } catch {
    /* 覚えられなくても遊べる */
  }
};
/** これより長くあくと、つぎのかたまり。もっとあくと、言いおわり */
const GAP = 560;
const SEND = 1500;
const calm = matchMedia('(prefers-reduced-motion: reduce)');
let quick = false; // 友だちの夜を、早く見る
const wait = (ms) => new Promise((r) => setTimeout(r, quick ? ms * 0.4 : ms));

let book = load('book') ?? {}; // 「2-3」→ { m: [何があったか], w: わたしの訳 }
let words = new Set(load('words') ?? []);
let log = load('log') ?? { reached: 0, carry: [], end: false }; // carry[i] = i 番めの夜のはじめの持ち物
let talk = load('talk') ?? []; // talk[i] = i 番めの夜の会話。[だれが（0 となり、1 わたし）, 音]
let s = fresh();
let view = { tv: 0, daikon: 0, mikan: 0, cat: false, pot: '', open: 0 };
let p = plan(400, 600);
let mine = [];
let last = 0;
let sendTimer = 0;
let idleTimer = 0;
let busy = false;
let waiting = null; // となりがたたいているあいだに、わたしが言ったこと
let turn = 0; // 夜がかわると、前の夜の動きは止まる
let hints = 0;
let hintStage = '';
let latest = ''; // さっき聞いた音。帳面のいちばん上に出す
let friend = null; // とどいたノック
let show = null; // 友だちの字幕で見ている夜 { night, list, words }
let sending = false; // 友だちに送るノックを、たたいている
let ended = false;
const pointer = { x: 200, y: 200 };

/* ---- 絵 ---- */
const stage = () => $('stage');
const night = () => (show ? NIGHTS[show.night] : s.night >= 0 ? NIGHTS[s.night] : null);
function paint() {
  const r = $('scene').getBoundingClientRect();
  if (!r.width || !r.height) return;
  p = plan(r.width, r.height);
  // 動いているとちゅうで画面の大きさが変わっても、手や点はそのまま続ける
  const keep = ['arm', 'behind', 'his', 'mine', 'hisWord', 'myWord'].map($).filter(Boolean);
  $('wall').innerHTML = `<svg viewBox="0 0 ${p.W.toFixed(1)} ${p.H.toFixed(1)}" aria-hidden="true"><g id="stage">${room(p, night())}<g id="his"></g><g id="mine"></g><g id="hisWord"></g><g id="myWord"></g><g id="floor"></g><g clip-path="url(#below)"><g id="arm"></g></g><g id="fist"></g></g></svg>`;
  for (const k of keep) $(k.id).replaceWith(k);
  drawTv();
  drawDoor();
  drawFloor();
  if (view.lair) drawLair();
  if (night() && s.step > 6) newYear();
}
const drawTv = () => ($('tv').innerHTML = tvText(p, view.tv));
function drawDoor() {
  $('door').style.transform = `translate(${p.hatch.w * view.open}px, 0)`;
  $('beam').style.opacity = view.open * 0.45;
}
const spot = {
  daikon: (i) => (p.wide ? { x: p.hatch.x - 120 - (i > 3 ? 104 : 0), y: p.H - 8 - (i % 4) * 17, k: 0.86 } : { x: 60 + (i > 4 ? 10 : 0), y: p.H - 7 - i * 15.5, k: 0.84 }),
  cat: () => ({ x: p.wide ? p.hatch.x + p.hatch.w + 190 : p.W - 56, y: p.H - (p.wide ? 16 : 22), k: 1 }),
  mikan: () => ({ x: p.wide ? p.hatch.x + p.hatch.w + 84 : p.W - 138, y: p.H - 8, k: 0.9 }),
  pot: () => ({ x: p.W / 2 - (p.wide ? 0 : 14), y: p.H - 6, k: 0.8 }),
  door: () => ({ x: p.W / 2, y: p.hatch.y + p.hatch.h - 6, k: 0.8 }),
  hand: () => ({ x: p.W / 2, y: p.hatch.y + p.hatch.h + 34, k: 0.9 }),
};
const ART = { daikon: DAIKON, cat: CAT, mikan: MIKAN, pot: POT };
const at = ({ x, y, k }) => `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) scale(${k})`;
function drawFloor() {
  let out = '';
  const one = (what, i) => (out += `<g class="mover" data-what="${what}" style="transform:${at(spot[what](i))}">${ART[what]}</g>`);
  if (view.cat) one('cat');
  for (let i = 0; i < Math.min(view.daikon, 9); i += 1) one('daikon', i);
  if (view.mikan) one('mikan');
  if (view.pot === 'here') one('pot');
  if (view.pot === 'middle') out += `<g style="transform:${at({ ...spot.door(), y: p.hatch.y + p.hatch.h + 22, k: 1 })}">${OPENPOT}</g>`;
  $('floor').innerHTML = out;
  const box = (what, label, x, y, w, h) => `<button data-push="${what}" aria-label="${label}" style="left:${(x / p.W) * 100}%;top:${(y / p.H) * 100}%;width:${(w / p.W) * 100}%;height:${(h / p.H) * 100}%"></button>`;
  let b = '';
  const lay = p.wide ? 8 : 0;
  if (view.daikon) {
    const n = p.wide ? Math.min(view.daikon, 4) : Math.min(view.daikon, 9);
    const tall = Math.max(48, 30 + n * 16);
    b += box('daikon', `大根を戸のむこうへ（${view.daikon}本ある）`, p.wide ? p.hatch.x - 200 : 8, p.H - tall, 118, tall);
  }
  if (view.mikan) b += box('mikan', 'みかんを戸のむこうへ', spot.mikan().x - 34, p.H - 56, 68, 56 - lay / 2);
  if (view.cat) b += box('cat', 'ねこを戸のむこうへ', spot.cat().x - 48, spot.cat().y - 74, 98, 78);
  if (view.pot === 'here') b += box('pot', 'なべを戸のむこうへ', spot.pot().x - 42, p.H - 56, 84, 56);
  const was = document.activeElement?.dataset?.push;
  $('things').innerHTML = b;
  if (was) ($('things').querySelector(`[data-push="${was}"]`) ?? $('wall')).focus();
}
/** ならんだ点。だれの音でも同じ形。色だけちがう */
function dotsRow(id, g, y, color) {
  const n = g.reduce((a, b) => a + b, 0);
  const k = Math.min(1, (p.W - 70) / (n * 29 + (g.length - 1) * 24));
  const wide = (n * 29 + (g.length - 1) * 24) * k;
  let x = p.W / 2 - wide / 2 + 14.5 * k;
  let i = 0;
  const now = $(id).childElementCount;
  let out = '';
  for (const c of g) {
    for (let j = 0; j < c; j += 1, i += 1) {
      out += `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${k.toFixed(2)})"><g class="${i >= now ? 'dot' : ''}"><circle r="14" fill="${C.ink}"/><circle r="10.5" fill="${color}"/></g></g>`;
      x += 29 * k;
    }
    x += 24 * k;
  }
  $(id).innerHTML = out;
}
/** 帳面に書いた訳があれば、その音に字幕を付ける。合っているかは、だれも言わない */
const wordOf = (g) => (show ? (show.words[g.join('-')] ?? '') : friend ? '' : (book[g.join('-')]?.w ?? '').trim());
function subtitle(id, g, y, color) {
  const w = g ? wordOf(g) : '';
  const size = w.length > 10 ? 15 : w.length > 8 ? 17 : 21;
  const wide = Math.min(p.W - 60, w.length * size + 26);
  $(id).innerHTML = w ? `<g transform="translate(${(p.W / 2).toFixed(1)} ${y.toFixed(1)})"><g class="dot"><rect x="${-wide / 2}" y="-17" width="${wide}" height="34" rx="5" fill="${C.ink}"/><text y="${size * 0.36}" font-size="${size}" text-anchor="middle" fill="${color}">${esc(w)}</text></g></g>` : '';
  return Boolean(w);
}
function talked(who, g) {
  if (friend || show || !night()) return;
  talk[s.night] = talkLine(talk[s.night], who, g);
  save('talk', talk);
}
function thump(cls) {
  const svg = $('wall').firstChild;
  svg.classList.remove('is-hit', 'is-hisHit');
  void svg.getBoundingClientRect();
  svg.classList.add(cls);
}
function ring(x, y, r, color, w) {
  const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
  g.setAttribute('transform', `translate(${x} ${y})`);
  g.innerHTML = `<circle class="ring" r="${r}" fill="none" stroke="${color}" stroke-width="${w}"/>`;
  stage().insertBefore(g, $('floor'));
  setTimeout(() => g.remove(), 600);
}
const setOpen = async (v) => {
  if (view.open === v) return;
  view.open = v;
  sfx.door();
  drawDoor();
  await wait(calm.matches ? 60 : 360);
};
/** 手が出てくる。物を持っていれば、いっしょに */
async function arm(what, back) {
  const h = spot.hand();
  const inside = { ...h, y: h.y - 150 };
  const load = what && what !== 'cat' ? `<g transform="translate(0 ${what === 'daikon' ? 16 : 26}) scale(.86)">${ART[what]}</g>` : '';
  const g = $('arm');
  g.innerHTML = `<g class="mover" style="transform:${at(inside)}">${back ? '' : load}${ARM}</g>`;
  const a = g.firstChild;
  void a.getBoundingClientRect();
  a.style.transform = at(h);
  await wait(calm.matches ? 200 : 620);
  return async (hold) => {
    a.innerHTML = `${hold ? load : ''}${ARM}`;
    a.style.transform = at(inside);
    await wait(calm.matches ? 120 : 480);
    g.innerHTML = '';
  };
}
const drawLair = () => ($('behind').innerHTML = view.lair ? `<g style="transform:${at({ ...spot.door(), y: spot.door().y + 2, k: 0.95 })}">${LAIR}</g>` : '');
async function move(what, from, to) {
  const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
  g.innerHTML = `<g class="mover" style="transform:${at(from)}">${ART[what]}</g>`;
  $('floor').append(g);
  const a = g.firstChild;
  void a.getBoundingClientRect();
  a.style.transform = at(to);
  await wait(calm.matches ? 80 : 560);
  g.remove();
}

/* ---- 字 ---- */
const say = (t) => ($('say').textContent = t);
function goals() {
  $('book').hidden = Boolean(show);
  if (show) return void ($('goals').innerHTML = '');
  $('goals').innerHTML = night() ? night().goals.map((g, i) => `<li class="${s.done.includes(i) ? 'is-done' : ''}">${g}</li>`).join('') : `<li>${friend ? '返事をたたく' : sending ? '友だちに送る音をたたく' : `通じた言葉　${words.size}／${ALL.length}`}</li>`;
}
function noteDown(g, text) {
  const key = g.join('-');
  const isNew = !book[key];
  latest = key;
  const e = (book[key] ??= { m: [], w: '' });
  if (text && !e.m.includes(text)) {
    e.m = [...e.m, text].slice(-2);
    isNew || $('book').classList.add('is-new');
  }
  if (isNew) $('book').classList.add('is-new');
  save('book', book);
  $('bookNo').textContent = `${Object.keys(book).length}`;
}

/* ---- となり ---- */
async function hisKnock(g) {
  const weak = s.sick;
  const r = $('his');
  r.innerHTML = '';
  $('hisWord').innerHTML = '';
  r.classList.remove('is-old');
  const shown = [];
  for (const [i, n] of g.entries()) {
    if (i) await wait(weak ? 850 : 640);
    shown.push(0);
    for (let j = 0; j < n; j += 1) {
      shown[i] += 1;
      sfx.his(weak);
      thump('is-hisHit');
      ring(p.W / 2, p.his, weak ? 46 : 84, C.amber, 5);
      dotsRow('his', shown, p.his, C.amber);
      await wait(weak ? 420 : 235);
    }
  }
  $('wall').setAttribute('data-heard', g.join('-'));
  if (!friend && !show && (g.length > 1 || g[0] < 3)) noteDown(g); // 数えているだけの音は書かない
  talked(0, g);
  if (subtitle('hisWord', g, p.his - 40, C.amber)) await wait(700);
  await wait(320);
}
async function act(a) {
  if (a.t === 'wait') return wait(a.ms);
  if (a.t === 'say') return void say(a.text), wait(350);
  if (a.t === 'knock') return hisKnock(a.g);
  if (a.t === 'note') return noteDown(a.g, a.text);
  if (a.t === 'tv') {
    view.tv = a.v;
    tv(a.v);
    drawTv();
    return wait(350);
  }
  if (a.t === 'open') return setOpen(1);
  if (a.t === 'hand') {
    await setOpen(1);
    const leave = await arm(null);
    const el = $('arm').firstChild;
    for (let i = 0; i < 4; i += 1) {
      el.style.transform = `${at(spot.hand())} rotate(${i % 2 ? -13 : 13}deg)`;
      await wait(260);
    }
    await leave();
    return setOpen(0.16);
  }
  if (a.t === 'lair') {
    view.lair = true;
    drawLair();
    return setOpen(1);
  }
  if (a.t === 'lid') {
    sfx.cat();
    $('behind').querySelector('.lid')?.setAttribute('transform', 'translate(6 -34) rotate(14)');
    await wait(700);
    view.lair = false;
    return;
  }
  if (a.t === 'grope') {
    const leave = await arm(null);
    const el = $('arm').firstChild;
    for (let i = 0; i < 4; i += 1) {
      const h = spot.hand();
      el.style.transform = at({ ...h, x: h.x + [-60, 50, -40, 30][i] });
      await wait(420);
    }
    return leave(false);
  }
  if (a.t === 'slam') {
    view.open = 0;
    drawDoor();
    sfx.slam();
    thump('is-hit');
    return wait(300);
  }
  if (a.t === 'in' && a.what === 'middle') {
    view.pot = 'middle';
    await setOpen(0.97);
    sfx.put();
    drawFloor();
    return;
  }
  if (a.t === 'in' && a.what === 'cat') {
    await setOpen(1);
    sfx.cat();
    $('behind').innerHTML = '';
    await move('cat', { ...spot.door(), k: 0.75 }, spot.cat());
    view.cat = true;
    drawFloor();
    return setOpen(0.16);
  }
  if (a.t === 'in') {
    await setOpen(1);
    for (let i = 0; i < (a.what === 'daikon' ? a.n : 1); i += 1) {
      const leave = await arm(a.what);
      sfx.put();
      const h = spot.hand();
      const to = spot[a.what](Math.min(view.daikon, 8));
      await Promise.all([leave(false), move(a.what, { ...h, y: h.y + 18, k: 0.78 }, to)]);
      if (a.what === 'daikon') view.daikon += 1;
      if (a.what === 'mikan') view.mikan += a.n;
      if (a.what === 'pot') view.pot = 'here';
      drawFloor();
    }
    return setOpen(0.16);
  }
  if (a.t === 'take') {
    await setOpen(1);
    if (a.what === 'cat') {
      drop('cat');
      sfx.cat();
      await move('cat', spot.cat(), { ...spot.door(), k: 0.75 });
    } else {
      const leave = await arm(a.what, true);
      drop(a.what);
      await leave(true);
    }
    return setOpen(0.16);
  }
  if (a.t === 'peek') {
    const what = [, , 'daikon', 'cat', 'mikan', 'pot'][a.what];
    if (!what) return;
    await setOpen(1);
    $('behind').innerHTML = `<g class="mover" style="transform:${at({ ...spot.door(), x: p.W / 2 + 130 })}">${ART[what]}</g>`;
    const g = $('behind').firstChild;
    void g.getBoundingClientRect();
    g.style.transform = at({ ...spot.door(), k: 0.86 });
    await wait(1150);
    g.style.transform = at({ ...spot.door(), x: p.W / 2 + 130 });
    await wait(420);
    $('behind').innerHTML = '';
    return setOpen(0.16);
  }
  if (a.t === 'out') {
    await setOpen(1);
    const from = spot[a.what](Math.max(0, view.daikon - 1));
    drop(a.what);
    if (a.what === 'cat') sfx.cat();
    await move(a.what, from, spot.door());
    sfx.put();
    return a.what === 'cat' ? undefined : wait(200);
  }
  if (a.t === 'back') {
    await move(a.what, spot.door(), spot[a.what](view.daikon));
    if (a.what === 'daikon') view.daikon += 1;
    if (a.what === 'mikan') view.mikan += 3;
    if (a.what === 'pot') view.pot = 'here';
    if (a.what === 'cat') view.cat = true;
    drawFloor();
    return;
  }
  if (a.t === 'goal') {
    s.done = [...new Set([...s.done, a.i])];
    goals();
    sfx.goal();
    return wait(500);
  }
  if (a.t === 'gong') {
    sfx.gong();
    tv((view.tv = 0));
    newYear();
    for (let i = 0; i < 4; i += 1) setTimeout(() => $('stage') && ring(p.W / 2, p.hatch.y * 0.55, p.W * 0.8, C.amber, 9), i * 420);
    return wait(900);
  }
  if (a.t === 'new') return void $('goals').replaceChildren(Object.assign(document.createElement('li'), { textContent: '好きにたたく' }));
  if (a.t === 'end') return over();
}
function drop(what) {
  if (what === 'daikon') view.daikon -= 1;
  if (what === 'mikan') view.mikan = 0;
  if (what === 'cat') view.cat = false;
  if (what === 'pot') view.pot = '';
  drawFloor();
}
function newYear() {
  const d = $('calDay');
  if (!d) return;
  d.textContent = '1';
  d.setAttribute('fill', C.red);
  d.previousElementSibling.textContent = '1月';
  $('hands').innerHTML = `<path d="M0 0V-14M0 0V-21" stroke="${C.ink}" stroke-width="4" stroke-linecap="round"/>`;
  $('when').textContent = '1月1日　0時';
}
async function play(acts, to) {
  const me = turn;
  busy = true;
  clearTimeout(idleTimer);
  for (const a of acts) {
    if (a.t === 'end' && to) s = to; // その夜のさいごに来た物も、数に入れる
    await act(a);
    if (me !== turn) return;
  }
  if (to) s = to;
  view = { ...view, tv: s.tv, daikon: s.daikon, mikan: s.mikan, cat: s.cat === 'here', pot: s.pot === 'there' ? '' : s.pot };
  if (!ended) {
    drawTv();
    drawFloor();
  }
  goals();
  $('his')?.classList.toggle('is-old', !nudge(s).length); // 聞かれていないときは、前の音をうすく
  busy = false;
  $('wall').removeAttribute('data-busy');
  if (waiting && !ended) {
    const g = waiting;
    waiting = null;
    return typeof g === 'string' ? pushOut(g) : speak(g);
  }
  later();
}
/** だまっていると、もう一度聞いてくる */
function later() {
  clearTimeout(idleTimer);
  if (ended || friend || show || !$('over').hidden) return;
  idleTimer = setTimeout(() => {
    if (busy || mine.length || document.hidden || !$('over').hidden) return later();
    const acts = nudge(s);
    if (acts.length) play(acts);
  }, 11000);
}

/* ---- わたし ---- */
function fist(x, y) {
  $('fist').innerHTML = `<g style="transform:translate(${x}px, ${y}px) rotate(${((x / p.W) * 26 - 13).toFixed(1)}deg)">${FIST}</g>`;
  clearTimeout(fist.t);
  fist.t = setTimeout(() => $('fist') && ($('fist').innerHTML = ''), 190);
}
function oneKnock(newGroup) {
  if (!mine.length || newGroup) mine.push(0);
  mine[mine.length - 1] += 1;
  if ($('mine').classList.contains('is-gone')) $('mine').innerHTML = '';
  $('mine').classList.remove('is-gone');
  $('myWord').innerHTML = '';
  $('his').classList.add('is-old');
  sfx.mine();
  thump('is-hit');
  ring(pointer.x, pointer.y, 58, C.cream, 6);
  fist(pointer.x, pointer.y);
  dotsRow('mine', mine, p.mine, C.cream);
}
function tap() {
  if (ended || show) return;
  const now = performance.now();
  oneKnock(now - last > GAP);
  last = now;
  clearTimeout(sendTimer);
  sendTimer = setTimeout(done, SEND);
}
function done() {
  const g = mine;
  mine = [];
  $('mine').classList.add('is-gone');
  if (!g.length) return;
  if (busy) waiting = g;
  else speak(g);
}
/** 帳面の1行を押したとき、数字のキー。そのとおりにたたく */
async function knockAll(g) {
  const me = turn;
  clearTimeout(sendTimer);
  mine = [];
  $('mine').innerHTML = '';
  pointer.x = p.W / 2;
  pointer.y = p.mine - 20;
  for (const [i, n] of g.entries()) {
    if (i) await wait(420);
    for (let j = 0; j < n; j += 1) {
      if (me !== turn) return;
      oneKnock(j === 0 && i > 0);
      await wait(185);
    }
  }
  sendTimer = setTimeout(done, 450);
}
function speak(g) {
  $('wall').setAttribute('data-busy', '1');
  if (friend) return reply(g);
  if (sending) {
    sending = false;
    return share(g, false);
  }
  talked(1, g);
  subtitle('myWord', g, p.mine, C.cream);
  const r = hear(s, g);
  if (r.word && !words.has(r.word)) {
    words.add(r.word);
    save('words', [...words]);
    record();
  }
  return play(r.a, r.s);
}
function pushOut(what) {
  if (ended) return;
  if (busy) return void (waiting = what);
  const r = push(s, what);
  if (r.a.length) play(r.a, r.s);
}
function record() {
  try {
    localStorage.setItem(`arcade:record:${SLUG}`, JSON.stringify({ label: `通じた言葉 ${words.size}／${ALL.length}`, updatedAt: Date.now() }));
  } catch {
    /* 記録なしで遊べる */
  }
}

/* ---- 夜 ---- */
const readyDoor = () => (s.night === 3 ? 0.45 : 0.16);
function start(i) {
  turn += 1;
  const carry = i < 0 ? (log.last ?? null) : (log.carry[i] ?? null);
  s = begin(carry, i);
  friend = show = null;
  if (i >= 0) talk[i] = [];
  setUp();
  say(night()?.open ?? 'なんでもない夜。\n好きなことを言ってみる。');
  if (i < 0) return later();
  const me = turn;
  busy = true;
  setTimeout(() => {
    if (me !== turn) return;
    busy = false;
    const first = nudge(s);
    if (first.length) play(first);
    else later();
  }, first3(i));
}
const first3 = (i) => (i === 0 ? 100 : 1500);
function setUp() {
  ended = false;
  quick = false;
  mine = [];
  waiting = null;
  busy = false;
  hints = 0;
  hintStage = '';
  sending = false;
  clearTimeout(sendTimer);
  view = { tv: s.tv, daikon: s.daikon, mikan: s.mikan, cat: s.cat === 'here', pot: s.pot === 'here' ? 'here' : '', open: readyDoor() };
  close();
  app.dataset.screen = 'play';
  $('when').textContent = night()?.when ?? (friend ? '友だちから' : '1月の、ある夜');
  $('hint').textContent = show ? '早送り' : night() ? 'ヒント' : friend ? 'もう一度聞く' : '友だちに送る';
  $('bookNo').textContent = `${Object.keys(book).length}`;
  goals();
  $('wall').innerHTML = '';
  paint();
  tv(view.tv);
  $('wall').focus({ preventScroll: true });
}
const AFTER = ['1回で鳴って、2回で消えた。\nかべのむこうにも、人がいる。', '大根2本で、おでんを煮はじめた。\nかべのむこうからも、だしのにおいがする。', 'おでんは、うまくできた。\n頼んだら、本当に来た。', 'ねこは、朝までいた。\n名前は聞いていない。聞き方を知らない。', 'なべは、大根のにおいがした。\nあしたには起きられそうだ。', 'ねこは、となりに泊まった。\nうちは少し寒い。'];
function over() {
  ended = true;
  clearTimeout(idleTimer);
  const n = s.night;
  tv(0);
  if (n === 6) return finale();
  log.reached = Math.max(log.reached, n + 1);
  log.carry[n + 1] = { daikon: s.daikon, mikan: s.mikan, cat: n === 5 ? 'there' : 'there', pot: 'there', all: s.all };
  save('log', log);
  card(`<h2 id="cardTitle">12月${NIGHTS[n].day}日、おしまい</h2><p>${AFTER[n]}</p>${askWord(toAsk(talk[n], book), 'きょうの音。何と言っていた？')}<div class="row"><button class="btn main" data-do="next">つぎの日へ</button><button class="btn" data-do="book">帳面を見る</button><button class="btn" data-do="showNight" ${canShow(n, talk[n], book) ? '' : 'hidden'}>わたしの字幕で友だちに見せる</button>${n > 0 ? `<button class="btn" data-do="toSend" ${canShow(n, talk[n], book) ? 'hidden' : ''}>友だちのかべをたたく</button>` : ''}</div>`);
}
/** 夜のおわりに、訳のない音を1つだけ聞く。書かなくても、つぎへ行ける */
const askWord = (k, q) => (k ? `<div class="ask"><b>${dots(k.split('-').map(Number))}</b><label for="askWord">${q}</label><input id="askWord" data-word="${k}" maxlength="12" value="${esc(book[k].w)}" placeholder="わたしの訳" enterkeyhint="done" /></div>` : '');
function finale() {
  log.reached = 7;
  log.end = true;
  log.last = { daikon: s.daikon, mikan: s.mikan, all: s.all };
  save('log', log);
  record();
  sfx.goal();
  send([2, 3], `となりの人と、かべをたたくだけで年をこしました。もらった大根は${s.all.daikon}本。\n問題：「●●　●●●」と聞かれて「●」と返すと、何がくるでしょう。`);
  last8();
}
function last8() {
  card(`<h2 id="cardTitle">となりの人とは、まだ会っていない</h2><p>7日で、もらった大根は${s.all.daikon}本。ねこが来たのは${s.all.cat}回。${s.all.lie ? `いないと言ったのが${s.all.lie}回。` : ''}\nわたしがたたいて通じた言葉は、${words.size}種類。</p>${askWord(book['6-1'] ? '6-1' : '', '年をこした音。何と言った？')}<div class="row"><button class="btn main" data-do="mean">わたしの訳と、本当の意味</button>${Object.values(book).filter((e) => e.w.trim()).length > 1 ? '<button class="btn" data-do="reread">わたしの訳で読みかえす</button>' : ''}<button class="btn" data-do="free">まだ話す</button><button class="btn" data-do="toSend">友だちに送る</button></div>`);
}

/* ---- 友だち ---- */
function openFriend(g) {
  turn += 1;
  s = begin(null, -1);
  show = null;
  friend = g;
  setUp();
  say('友だちが、かべのむこうからたたいている。');
  hearFriend();
}
async function hearFriend() {
  const me = turn;
  busy = true;
  await wait(900);
  if (me !== turn) return;
  await hisKnock(friend);
  if (me !== turn) return;
  busy = false;
  say(log.end ? `${meaning(friend) ? `「${meaning(friend)}」と言っている。` : '知らない言葉だ。'}\n返事をたたく。` : '意味は分からなくても、返事はたたける。');
  if (waiting) {
    const g = waiting;
    waiting = null;
    if (typeof g !== 'string') reply(g);
  }
}
const reply = (g) => share(g, true);
function share(g, back) {
  const short = g.slice(0, 3).map((n) => Math.min(n, 9));
  send(short, `${back ? '返事です。' : '用があります。'}かべのむこうから\n「${dots(short)}」`);
  ended = true;
  card(`<h2 id="cardTitle">${back ? 'この返事を送る' : 'この音を送る'}</h2><p class="big">${dots(short)}</p><p>${log.end && meaning(short) ? `意味は「${meaning(short)}」。開いた人には、音だけがとどく。` : '開いた人には、かべのむこうから、この音がとどく。'}</p><div class="row"><button class="btn main" data-do="copy">送る文をコピー</button><button class="btn" data-do="${back ? 'friendAgain' : 'compose'}">たたきなおす</button><button class="btn" data-do="${log.end ? 'free' : 'begin'}">${log.end ? 'となりと話す' : log.reached ? '夜のつづきへ' : 'この言葉をおぼえる（7日ぶん）'}</button></div>`);
}
let letter = '';
function send(g, text) {
  const hash = `#tonton=${toCode(g)}`;
  letter = `${text}\n${new URL(`../../games/${SLUG}/`, location.href).href.replace(/[?#].*$/, '')}${hash}`;
  const msg = { type: 'arcade:result', slug: SLUG, text, hash };
  const post = () => {
    try {
      parent.postMessage(msg, location.origin);
    } catch {
      /* 1人で開いているとき */
    }
  };
  photo(g).then((image) => (msg.image = image)).catch(() => {}).finally(post);
}
/** 1280×800。かべと、たたいた音と、戸のむこうの明かり */
async function photo(g) {
  const q = plan(1280, 800);
  const k = 800 / q.H;
  let x = 0;
  const all = g.reduce((a, b) => a + b, 0) * 44 + (g.length - 1) * 40;
  const row = g.map((n) => {
    const t = Array.from({ length: n }, () => ((x += 44), `<circle cx="${x - 22}" r="20" fill="${C.ink}"/><circle cx="${x - 22}" r="15" fill="${C.amber}"/>`)).join('');
    x += 40;
    return t;
  });
  const big = view.pot === 'middle' ? `<g transform="translate(${q.W / 2} ${q.floor + 22})">${OPENPOT}</g>` : `<g transform="translate(${q.W / 2} ${q.floor + 34}) scale(.9)"><g transform="translate(0 16)">${DAIKON}</g>${ARM}</g>`;
  const fit = Math.min(1, 560 / all);
  const inner = room(q, null).replace(/<g id="door">.*?<\/g>/s, '').replace(/<g id="cal".*?<\/g><\/g>/s, '').replace('fill="#ffe6a0" opacity="0"', 'fill="#ffe6a0" opacity=".45"');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="800" viewBox="0 0 ${q.W} ${q.H}">${inner}<g transform="translate(${q.W / 2 - (all * fit) / 2} 150) scale(${fit})">${row.join('')}</g><clipPath id="b2"><rect x="0" y="${q.hatch.y}" width="${q.W}" height="400"/></clipPath><g clip-path="url(#b2)">${big}</g></svg>`;
  const img = new Image();
  img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  await img.decode();
  const c = Object.assign(document.createElement('canvas'), { width: 1280, height: 800 });
  const y = c.getContext('2d');
  y.drawImage(img, 0, 0, 1280, 800);
  y.fillStyle = '#fff3d3';
  y.textAlign = 'center';
  y.font = '58px Reggae, sans-serif';
  y.fillText('壁ドンに、返事がきた', 640, 96 + (k ? 0 : 1));
  return c.toDataURL('image/jpeg', 0.86);
}

/* ---- カード ---- */
let closeTo = null;
function card(html) {
  $('card').innerHTML = html;
  $('over').hidden = false;
  ($('card').querySelector('.main') ?? $('card').querySelector('button'))?.focus({ preventScroll: true });
}
function close() {
  $('over').hidden = true;
  $('card').innerHTML = '';
}
const esc = (t) => t.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
function openBook(real) {
  $('book').classList.remove('is-new');
  const top = (k) => (k === (real ? '6-1' : latest) ? 0 : 1);
  const keys = Object.keys(book).filter((k) => !real || meaning(k.split('-').map(Number))).sort((a, b) => top(a) - top(b) || a.split('-').length - b.split('-').length || a.localeCompare(b));
  const line = (k) => {
    const g = k.split('-').map(Number);
    const e = book[k];
    return `<li><button data-knock="${k}" ${real ? 'disabled' : ''} aria-label="${k.replace(/-/g, 'と')}。${real ? '' : 'このとおりにたたく'}"><b>${dots(g)}</b><span>${top(k) ? '' : `<i>${real ? '年をこした音' : 'さっきの音'}</i>`}${real ? (e.w ? `わたしの訳「${esc(e.w)}」` : (k === '6-1' ? '' : e.m.map(esc).join(' ／ ') || 'となりがたたいた')) : e.m.map(esc).join(' ／ ') || 'となりがたたいた'}</span></button>${real ? `<em>${meaning(g) || '数'}</em>` : `<input data-word="${k}" maxlength="12" value="${esc(e.w)}" placeholder="意味は？" aria-label="${k}の意味" enterkeyhint="done" />`}</li>`;
  };
  card(`<h2 id="cardTitle">${real ? '本当の意味' : '帳面'}</h2><p>${real ? 'となりの「いる」は1つだけで、「ほしい」も「ここにいる」も同じ音でした。' : keys.length ? '行を押すと、そのとおりにたたきます。右に訳を書くと、つぎにその音が鳴ったとき、字幕で出ます。' : 'まだ何も聞こえていない。'}</p><ul class="notes">${keys.map(line).join('')}</ul><p class="more" hidden>▼ 下にもあります</p><div class="row"><button class="btn main" data-do="${closeTo ?? 'close'}">とじる</button></div>`);
  const list = $('card').querySelector('.notes');
  const more = $('card').querySelector('.more');
  const look = () => (more.style.visibility = list.scrollTop + list.clientHeight < list.scrollHeight - 12 ? 'visible' : 'hidden');
  more.hidden = list.scrollHeight <= list.clientHeight;
  list.addEventListener('scroll', look);
}
/* ---- わたしの字幕で、友だちに見せる ---- */
let held = null; // 自分で見てみるあいだ、終わった夜をとっておく
function offer(i) {
  const n = new Set(talk[i].map(([, k]) => k).filter((k) => book[k]?.w.trim())).size;
  const text = `となりの人とかべをたたいて話した、12月${NIGHTS[i].day}日の会話です。\n字幕は、わたしが付けました（合っているかは分かりません）。`;
  letter = `${text}\n${new URL(`../../games/${SLUG}/`, location.href).href.replace(/[?#].*$/, '')}#jimaku=${packShow(i, talk[i], book)}`;
  ended = true;
  card(`<h2 id="cardTitle">12月${NIGHTS[i].day}日を、わたしの字幕で</h2><p>開いた人の画面で、かべの音${talk[i].length}回に、あなたの訳${n}つが字幕で出ます。本当の意味は出ません。</p><div class="row"><button class="btn main" data-do="copy">送る文をコピー</button><button class="btn" data-do="tryShow">どう見えるか見る</button><button class="btn" data-do="backFromShow">もどる</button></div>`);
}
/** 友だちの1晩を、たたく音と字幕で見る */
function openShow(got, mine = false) {
  turn += 1;
  if (mine) held = s;
  s = begin(null, -1);
  friend = null;
  show = { ...got, mine };
  setUp();
  $('hint').removeAttribute('aria-pressed');
  say(`12月${NIGHTS[got.night].day}日。\n字幕は${mine ? 'あなた' : '友だち'}が付けた訳。`);
  playShow();
}
async function playShow() {
  const me = turn;
  busy = true;
  await wait(900);
  for (const [who, g] of show.list) {
    if (me !== turn) return;
    if (who) {
      pointer.x = p.W / 2;
      pointer.y = p.mine - 20;
      $('mine').innerHTML = '';
      mine = [];
      for (const [i, n] of g.entries()) {
        if (i) await wait(420);
        for (let j = 0; j < n; j += 1) {
          if (me !== turn) return;
          oneKnock(j === 0 && i > 0);
          await wait(200);
        }
      }
      mine = [];
      $('mine').classList.add('is-gone');
      subtitle('myWord', g, p.mine, C.cream);
    } else await hisKnock(g);
    if (me !== turn) return;
    const w = wordOf(g);
    say(`${who ? (show.mine ? 'あなた' : '友だち') : 'となりの人'}：${w ? `「${w}」` : '（訳なし）'}`);
    await wait(850);
  }
  if (me !== turn) return;
  busy = false;
  ended = true;
  quick = false;
  const k = show.list.map(([, g]) => g).find((g) => show.words[g.join('-')]);
  card(`<h2 id="cardTitle">${show.mine ? 'こう見えます' : '字幕は、ここまで'}</h2>${k ? `<p class="big">${dots(k)}</p>` : ''}<p>${show.mine ? '友だちの画面でも、同じように流れます。' : `これを${esc(`「${show.words[k.join('-')]}」`)}と訳したのは、友だち。\n合っているかは、自分でたたくと分かります。`}</p><div class="row">${show.mine ? '<button class="btn main" data-do="copy">送る文をコピー</button><button class="btn" data-do="backFromShow">もどる</button>' : `<button class="btn main" data-do="begin">${log.reached ? '夜のつづきへ' : '自分でたたいて確かめる'}</button><button class="btn" data-do="showAgain">もう一度見る</button>`}</div>`);
}
/** 7日ぶんの会話。訳を書いた音は言葉で、書いていない音は点のまま */
function reread() {
  const row = ([who, k]) => {
    const w = book[k]?.w.trim();
    return `<p class="${who ? 'me' : ''}"><small>${who ? 'わたし' : 'となり'}</small>${w ? `「${esc(w)}」` : `<b>${dots(k.split('-').map(Number))}</b>`}</p>`;
  };
  card(`<h2 id="cardTitle">わたしの訳で読む、7日間</h2><div class="notes talk">${NIGHTS.map((n, i) => (talk[i]?.length ? `<h3>12月${n.day}日</h3>${talk[i].map(row).join('')}${canShow(i, talk[i], book) ? `<button class="btn" data-show="${i}">この日を友だちに見せる</button>` : ''}` : '')).join('')}</div><div class="row"><button class="btn main" data-do="last">とじる</button></div>`);
}
function help() {
  card(`<h2 id="cardTitle">遊び方</h2><p>かべを押すと、1回たたきます。\nつづけて押すと、ひとかたまり。少し間をあけると、つぎのかたまりになります。\n手を止めると、となりに伝わります。</p><p>聞いた音は、帳面にたまります。帳面の行を押せば、同じ音をたたけます。\n大根やねこなど畳の上のものは、押すと戸のむこうへ行きます。</p><p>時間の決まりはありません。まちがえても、やりなおせます。</p><div class="row"><button class="btn main" data-do="close">とじる</button></div>`);
}
function pickNight() {
  card(`<h2 id="cardTitle">夜をえらぶ</h2><div class="nights">${NIGHTS.map((n, i) => `<button class="btn" data-night="${i}" ${i > log.reached ? 'disabled style="opacity:.4"' : ''}>${n.day}日</button>`).join('')}</div><div class="row"><button class="btn main" data-do="close">とじる</button></div>`);
}
async function copy(button) {
  try {
    await navigator.clipboard.writeText(letter);
    button.textContent = 'コピーしました';
  } catch {
    const t = Object.assign(document.createElement('textarea'), { value: letter, rows: 4, readOnly: true });
    t.style.cssText = 'width:100%;font:16px/1.5 sans-serif;user-select:text;-webkit-user-select:text';
    button.after(t);
    t.select();
  }
}
let backTo = null; // 見せるカードから、もどる所
const DO = {
  close: () => (close(), closeTo === null && !busy && app.dataset.screen === 'play' && later(), $('wall').focus({ preventScroll: true })),
  next: () => start(Math.min(6, s.night + 1)),
  book: () => ((closeTo = 'after'), openBook(false)),
  after: () => ((closeTo = null), over()),
  mean: () => ((closeTo = 'last'), openBook(true)),
  reread,
  last: () => ((closeTo = null), last8()),
  showNight: () => ((backTo = over), offer(s.night)),
  tryShow: () => openShow(unpackShow(letter.slice(letter.indexOf('#'))), true),
  showAgain: () => openShow(show),
  backFromShow: () => {
    if (show) [s, show] = [held, null];
    backTo();
  },
  free: () => start(-1),
  begin: () => start(log.reached > 6 ? 0 : log.reached),
  toSend: () => (start(-1), compose()),
  compose: () => (start(-1), compose()),
  friendAgain: () => openFriend(friend),
};
function compose() {
  sending = true;
  say('送りたい音をたたく。手を止めると、できあがり。');
  goals();
}
$('card').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.dataset.do === 'copy') return void copy(b);
  if (b.dataset.show) return (backTo = reread), offer(Number(b.dataset.show));
  if (b.dataset.night) return start(Number(b.dataset.night));
  if (b.dataset.knock && !ended) {
    close();
    return void knockAll(b.dataset.knock.split('-').map(Number));
  }
  DO[b.dataset.do]?.();
});
$('card').addEventListener('input', (e) => {
  const k = e.target.dataset.word;
  if (!k) return;
  book[k].w = e.target.value.slice(0, 12);
  save('book', book);
  const b = $('card').querySelector('[data-do="showNight"]');
  if (!b) return;
  b.hidden = !canShow(s.night, talk[s.night], book); // 訳が2つになったら、見せられる
  const other = $('card').querySelector('[data-do="toSend"]');
  if (other) other.hidden = !b.hidden;
});

/* ---- 指とキー ---- */
$('wall').addEventListener('pointerdown', (e) => {
  if (e.button) return;
  ready();
  const r = $('wall').getBoundingClientRect();
  pointer.x = ((e.clientX - r.left) / r.width) * p.W;
  pointer.y = Math.min(((e.clientY - r.top) / r.height) * p.H, p.floor - 10);
  tap();
});
$('things').addEventListener('click', (e) => e.target.dataset.push && pushOut(e.target.dataset.push));
addEventListener('pointerdown', () => document.body.classList.remove('by-key'), true);
addEventListener('keydown', (e) => {
  document.body.classList.add('by-key');
  if (e.target.matches?.('input')) return void (e.key === 'Enter' && e.target.blur());
  if (e.key === 'm' || e.key === 'M') return toggle();
  if (e.key === 'Escape') {
    if (!$('over').hidden && !ended) return DO.close();
    if (app.dataset.screen === 'play') return home();
  }
  if (app.dataset.screen !== 'play' || !$('over').hidden || show) return;
  const onWall = document.activeElement === $('wall') || document.activeElement === document.body;
  if ((e.key === ' ' || e.key === 'Enter') && onWall) {
    e.preventDefault();
    if (e.repeat) return;
    ready();
    pointer.x = p.W / 2 + (Math.random() * 60 - 30);
    pointer.y = p.mine - 26;
    tap();
  }
  if (/^[1-9]$/.test(e.key) && !e.repeat) {
    ready();
    clearTimeout(sendTimer);
    pointer.x = p.W / 2;
    pointer.y = p.mine - 26;
    const n = Number(e.key);
    for (let i = 0; i < n; i += 1) oneKnock(i === 0 && mine.length > 0);
    last = 0;
    sendTimer = setTimeout(done, SEND);
  }
});
$('book').addEventListener('click', () => (clearTimeout(idleTimer), openBook(false)));
$('hint').addEventListener('click', () => {
  if (show) return void ($('hint').setAttribute('aria-pressed', (quick = !quick)), ($('hint').textContent = quick ? 'ふつうの速さ' : '早送り'));
  if (friend) return void (!busy && hearFriend());
  if (!night()) return compose();
  const h = hintsOf(s);
  if (stageOf(s) !== hintStage) [hintStage, hints] = [stageOf(s), 0];
  say(`ヒント：${h[Math.min(hints, h.length - 1)]}`);
  hints += 1;
});
function toggle() {
  hush(sound.on);
  save('mute', !sound.on);
  soundLook();
}
function soundLook() {
  $('sound').setAttribute('aria-pressed', sound.on);
  $('titleSound').setAttribute('aria-pressed', sound.on);
  $('titleSound').textContent = sound.on ? '音 入' : '音 切';
}
$('sound').addEventListener('click', toggle);
$('titleSound').addEventListener('click', toggle);
$('home').addEventListener('click', home);
$('goHelp').addEventListener('click', help);
$('goNights').addEventListener('click', pickNight);
function home() {
  turn += 1;
  busy = false;
  friend = show = null;
  quick = false;
  tv(0);
  clearTimeout(idleTimer);
  clearTimeout(sendTimer);
  close();
  title();
  $('go').focus({ preventScroll: true });
}
function title() {
  app.dataset.screen = 'title';
  const g = code();
  const film = seen();
  const main = $('go');
  const other = $('goOther');
  const story = () => start(log.reached);
  const name = log.reached > 6 ? ['まだ話す', `通じた言葉 ${words.size}／${ALL.length}`, () => start(-1)] : log.reached ? ['つづき', `12月${NIGHTS[log.reached].day}日`, story] : ['かべをたたく', '', story];
  const set = (b, [t, n, f]) => {
    b.firstElementChild.textContent = t;
    b.lastElementChild.textContent = n;
    b.onclick = () => (ready(), f());
  };
  set(main, film ? ['友だちの字幕で見る', `12月${NIGHTS[film.night].day}日`, () => openShow(film)] : g ? ['友だちの音を聞く', '', () => openFriend(g)] : name);
  set(other, name);
  other.hidden = !g && !film;
  $('goNights').hidden = !log.reached;
}
function seen() {
  try {
    return unpackShow(location.hash) || unpackShow(parent.location.hash);
  } catch {
    return unpackShow(location.hash);
  }
}
function code() {
  try {
    return fromCode(location.hash) || fromCode(parent.location.hash);
  } catch {
    return fromCode(location.hash);
  }
}
new ResizeObserver(() => app.dataset.screen === 'play' && paint()).observe($('scene'));
document.addEventListener('visibilitychange', () => (document.hidden ? tv(0) : app.dataset.screen === 'play' && !ended && tv(view.tv)));
if (load('mute')) hush(true);
soundLook();
title();
