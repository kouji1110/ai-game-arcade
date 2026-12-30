import { DT, WORDS, cellOf, solve, start, step, wordsAt } from './sim.js';
import { FREE, LEVELS, PAIRS, ROUTE, WARMUP, WHO, WORD } from './levels.js';
import { PLACES } from './places.js';
import { FIVE, HASH, answers, arrived, fromHash, toHash } from './mise.js';
import { paint, person, size, spotAt } from './draw.js';
import { play, sound } from './sound.js';
import { connect, noteOf, snap, week } from './kami-game.js';

const SLUG = 'suberu-koto-ni';
const KEY = `${SLUG}:kiroku`;
const $ = (id) => document.getElementById(id);
const app = $('app');
const shop = $('shop');
const view = $('view');
const pen = view.getContext('2d');
const SAID = { edge: 'あぶない', crack: 'バキッ', smash: 'ガシャーン', bonk: 'いてっ', bump: 'いたた', hop: 'ぴょーん', leap: 'とうっ', fell: 'あーっ', thud: 'ドスン' };

let kept = { done: {}, pairs: [], signs: {} };
try {
  const raw = JSON.parse(localStorage.getItem(KEY) ?? 'null');
  if (raw && typeof raw === 'object') kept = { done: raw.done && typeof raw.done === 'object' ? raw.done : {}, pairs: Array.isArray(raw.pairs) ? raw.pairs.filter((k) => PAIRS[k]) : [] };
} catch {
  /* はじめての人 */
}
const doneCount = () => LEVELS.filter((_, i) => kept.done[i]).length;
const roadDone = () => ROUTE.filter((i) => kept.done[i]).length;
// 準備運動は道の外。通したぶんだけ、数に入れる
const total = () => ROUTE.length + WARMUP.filter((i) => kept.done[i]).length;
/** 道のどこかで、場所がきまる。準備運動は百貨店 */
const placeOf = (i) => Math.floor(Math.max(0, ROUTE.indexOf(i < 0 ? ROUTE[0] : i)) / (ROUTE.length / PLACES.length));
const label = (i) => (ROUTE.includes(i) ? `${ROUTE.indexOf(i) + 1}. ${LEVELS[i].name}` : `準備運動　${LEVELS[i].name}`);
/** つぎの店。道のおわりと準備運動のあとは、まだの店か自由な店 */
const after = (i) => {
  const k = ROUTE.indexOf(i);
  if (k >= 0) return ROUTE[k + 1] ?? -1;
  return roadDone() < ROUTE.length ? nextShop() : -1;
};
const save = () => {
  try {
    localStorage.setItem(KEY, JSON.stringify({ done: kept.done, pairs: kept.pairs }));
    if (doneCount()) localStorage.setItem(`arcade:record:${SLUG}`, JSON.stringify({ label: `${doneCount()}/${total()}軒・組み合わせ ${kept.pairs.length}/10`, updatedAt: Date.now() }));
  } catch {
    /* 残せなくても遊べる */
  }
};

let n = 0; // -1 = 自由な店
let L = LEVELS[0];
let signs = {};
let hand = null; // 持っている言葉
let over = null; // 指やキーのある床
let s = null;
let mode = 'off'; // edit run end won
let z = size(390, 400, 1);
let now = 0;
let since = 0;
let said = null;
let trail = null;
let path = [];
let ticks = 0;
let fast = false;
let last = 0;
let left = 0;
let noted = -9;
let tries = 0;
let hints = 0;
let met = new Set();
let tally = { out: 0, fell: 0 };

const nextShop = () => ROUTE.find((k) => !kept.done[k]) ?? ROUTE[0];
const rest = (w) => L.words.filter((x) => x === w).length - Object.values(signs).flat().filter((x) => x === w).length - (hand === w ? 1 : 0);
/** 友だちの店を見ているとき: { signs, guess, ends } */
let mail = null;
let friend = null; // リンクで届いた看板
const free = () => n < 0;
const canEdit = () => !mail && (mode === 'edit' || (free() && mode === 'run'));

function fit() {
  const r = shop.getBoundingClientRect();
  if (!r.width || !r.height) return;
  const d = Math.min(2, devicePixelRatio || 1);
  view.width = Math.round(r.width * d);
  view.height = Math.round(r.height * d);
  pen.setTransform(d, 0, 0, d, 0, 0);
  z = size(r.width, r.height, L.rows.length);
}
function tell(text) {
  $('tip').textContent = text;
  $('live').textContent = text;
}
function face(c, k) {
  const d = Math.min(2, devicePixelRatio || 1);
  const [w, h] = [c.width, c.height];
  c.width = w * d;
  c.height = h * d;
  const p = c.getContext('2d');
  p.scale(d, d);
  person(p, k, w / 2, h - 3, h * (k === 'sumo' ? 1.02 : 1.12), { step: 0.9 });
}
function guests() {
  const box = $('guests');
  if (mail) {
    const done = mail.ends.length;
    box.innerHTML = `<div class="five">${FIVE.map((k, i) => `<button data-k="${k}" aria-label="${WHO[k].t}" data-now="${mode === 'run' && i === done ? 'now' : ''}"><canvas width="34" height="40"></canvas><b>${i < done ? (arrived(mail.ends[i]) ? '○' : '×') : ''}</b></button>`).join('')}</div>`;
  } else box.innerHTML = free()
    ? `<span>出口へ ${tally.out}人　地下へ ${tally.fell}人</span>`
    : L.guests.map((k, i) => `${i ? '<i>→</i>' : ''}<button data-k="${k}" data-now="${mode === 'run' && i === s.who ? 'now' : mode !== 'edit' && i < s.who ? 'done' : ''}"><canvas width="34" height="40"></canvas>${WHO[k].t}</button>`).join('');
  for (const b of box.querySelectorAll('button')) {
    face(b.querySelector('canvas'), b.dataset.k);
    b.addEventListener('click', () => tell(`${WHO[b.dataset.k].t}: ${WHO[b.dataset.k].say}`));
  }
}
function tray() {
  const kinds = [...new Set(L.words)];
  const box = $('signs');
  if (mail) {
    box.dataset.many = 'yes';
    box.innerHTML = [0, 1, 2, 3, 4, 5].map((v) => `<button data-guess="${v}" aria-pressed="${mail.guess === v}" ${mail.guess === null ? '' : 'disabled'}>${v}<small>人</small></button>`).join('');
    return;
  }
  box.dataset.many = kinds.length > 3 ? 'yes' : 'no';
  box.innerHTML = kinds.map((w) => {
    const r = rest(w);
    const all = L.words.filter((x) => x === w).length;
    return `<button data-w="${w}" aria-pressed="${hand === w}" ${!canEdit() || (!r && hand !== w) ? 'disabled' : ''}>${WORD[w].t}${all > 1 ? `<small>あと${r + (hand === w ? 1 : 0)}</small>` : ''}</button>`;
  }).join('');
}
function acts() {
  const box = $('acts');
  box.innerHTML = '';
  const add = (text, main, act, off = false) => {
    const b = document.createElement('button');
    b.className = main ? 'btn main' : 'btn';
    b.textContent = text;
    b.disabled = off;
    b.addEventListener('click', act);
    box.append(b);
  };
  if (mail) {
    if (mode === 'won') {
      add('もう一度見る', false, watch);
      add('自分の店を送り返す', true, () => begin(-1));
    } else if (mode === 'run') add(fast ? 'ふつうの速さ' : '早送り', false, () => { fast = !fast; acts(); });
    else add('遊び方', false, showHelp);
  } else if (free()) {
    add('片づける', false, () => { signs = {}; hand = null; s.signs = signs; play.take(); tell('ぜんぶ片づけました。'); refresh(); });
    add(fast ? 'ふつうの速さ' : '早送り', false, () => { fast = !fast; acts(); });
    add('友だちに送る', true, sendShop);
  } else if (mode === 'run') {
    add('やりなおす', false, edit);
    add(fast ? 'ふつうの速さ' : '早送り', false, () => { fast = !fast; acts(); });
  } else if (mode === 'won') {
    add('もう一度見る', false, open);
    add(after(n) >= 0 ? 'つぎの店' : '自由な店へ', true, () => begin(after(n)));
  } else {
    add('ぜんぶもどす', false, () => { signs = {}; hand = null; play.take(); fresh(); refresh(); }, !Object.keys(signs).length);
    if (tries >= 3 && hints < L.words.length - 1) add('ヒント', false, hint);
    add('開店', true, open);
  }
}
/** 3回だめだったら、正しい所に1枚ずつ置いてもらえる。さいごの1枚は、自分で */
function hint() {
  const right = Object.entries(solve(L, 1)[0].signs).flatMap(([k, words]) => words.map((w) => [k, w]));
  hints += 1;
  signs = {};
  for (const [k, w] of right.slice(0, hints)) signs[k] = [...(signs[k] ?? []), w].sort((a, b) => WORDS.indexOf(a) - WORDS.indexOf(b));
  hand = null;
  trail = null;
  play.put();
  fresh();
  refresh();
  tell(`正しい所に${hints}枚置きました。のこりは${L.words.length - hints}枚。`);
}
function refresh() {
  guests();
  tray();
  acts();
}
function fresh() {
  s = start(L, signs);
}
/* 場所がかわったら、名前を少しだけ出す */
let here = -1;
function arrive(i) {
  const k = placeOf(i);
  const place = PLACES[k];
  app.style.setProperty('--place', place.chrome);
  const card = $('place');
  card.hidden = i < 0 || k === here;
  if (card.hidden) return;
  here = k;
  // 題のカードが出ているあいだは、屋根の看板をしまう（重なって読めない）
  place.quiet = true;
  setTimeout(() => (place.quiet = false), 2700);
  card.innerHTML = `<b>${place.short}</b><span>${label(i)}</span>`;
}
function begin(i) {
  mail = null;
  n = i;
  L = free() ? { ...FREE, guests: [someone()] } : LEVELS[i];
  signs = free() ? { '0:2': ['suberu'], '1:3': ['haneru'] } : {};
  hand = null;
  over = null;
  trail = null;
  said = null;
  tries = 0;
  hints = 0;
  fast = false;
  tally = { out: 0, fell: 0 };
  app.dataset.screen = 'play';
  $('over').hidden = true;
  $('where').textContent = free() ? FREE.name : label(i);
  arrive(i);
  mode = 'edit';
  fresh();
  if (free()) {
    mode = 'run';
    tell('歩いている人の前にいつでも看板を置けます。');
  } else {
    const newcomer = L.guests.find((k) => k !== 'hito' && !met.has(k) && !kept.done[i]);
    L.guests.forEach((k) => met.add(k));
    tell(L.tip ?? (newcomer ? `${WHO[newcomer].t}: ${WHO[newcomer].say}` : L.words.length === 1 ? 'お客さまを出口まで歩かせてください。' : '看板をぜんぶ使うと、出られます。'));
  }
  refresh();
  fit();
  shop.focus({ preventScroll: true });
}
/* ---- 友だちの店: 何人が出口に着くかを当ててから、5人を見る ---- */
function visit() {
  begin(-1);
  mail = { guess: null, ends: [] };
  signs = structuredClone(friend);
  L = { ...FREE, guests: [FIVE[0]] };
  mode = 'edit';
  fresh();
  $('where').textContent = '友だちの店';
  $('live').textContent = Object.entries(signs).map(([k, words]) => `${Number(k[0]) + 1}段め、左から${Number(k[2]) + 1}つめに「${words.map((w) => WORD[w].t).join('」「')}」`).join('。');
  $('tip').textContent = 'この5人が、1人ずつ来ます。緑の出口に着くのは、何人？';
  refresh();
  fit();
}
function watch() {
  mail.ends = [];
  L = { ...FREE, guests: [FIVE[0]] };
  said = null;
  mode = 'run';
  fast = true;
  fresh();
  refresh();
  tell(`${WHO[FIVE[0]].t}が来ました。`);
}
function mailNext(how) {
  mail.ends.push(how);
  const i = mail.ends.length;
  const was = `${WHO[FIVE[i - 1]].t}は${arrived(how) ? '出口に着きました' : how === 'lost' ? '行ったり来たりで、帰りました' : '地下に落ちました'}。`;
  if (i < FIVE.length) {
    L = { ...FREE, guests: [FIVE[i]] };
    s = start(L, signs);
    guests();
    tell(`${was}つぎは${WHO[FIVE[i]].t}。`);
    return;
  }
  mode = 'won';
  since = now;
  const right = mail.ends.filter(arrived).length;
  const hit = right === mail.guess;
  if (hit) play.done();
  refresh();
  tell(hit ? `当たり。出口に着いたのは${right}人でした。` : `出口に着いたのは${right}人でした。あなたの予想は${mail.guess}人。`);
  send(`友だちの店で、5人のうち何人が出口に着くかを${hit ? `当てました（${right}人）` : `${mail.guess}人と予想して、はずしました（答えは${right}人）`}。`);
}
$('signs').addEventListener('click', (e) => {
  const b = e.target.closest('[data-guess]');
  if (!b || !mail || mail.guess !== null) return;
  mail.guess = Number(b.dataset.guess);
  play.put();
  watch();
});
function sendShop() {
  if (!Object.keys(signs).length) return tell('看板を1枚は置いてください。');
  const ends = answers(signs);
  let base = location;
  try {
    if (parent.location.pathname.startsWith('/games/')) base = parent.location;
  } catch {
    /* サイトの外 */
  }
  const url = `${base.origin}${base.pathname}${toHash(signs)}`;
  sheet(`<h2>この店を、友だちに送る</h2><p>友だちには、5人のうち何人が出口に着くかを当ててもらいます。答えは${ends.filter(arrived).length}人。友だちには出ません。</p><div class="ends">${FIVE.map((k, i) => `<span><canvas width="46" height="54" data-k="${k}"></canvas>${{ out: '着く', away: '着く', lost: '迷う' }[ends[i]] ?? '落ちる'}</span>`).join('')}</div><button class="btn main" id="send">リンクを送る</button><input id="url" readonly aria-label="送るリンク" value="${url}"><p id="sendSay" role="status"></p><button class="btn" data-close>看板を置きなおす</button>`);
  for (const c of $('paper').querySelectorAll('canvas')) face(c, c.dataset.k);
  $('send').addEventListener('click', async () => {
    const text = '看板に書いたことが、本当になる店を作りました。5人のお客さまのうち、何人が出口に着くでしょう？';
    try {
      if (matchMedia('(pointer: coarse)').matches && navigator.share) return void (await navigator.share({ text, url }));
      await navigator.clipboard.writeText(`${text}\n${url}`);
      $('sendSay').textContent = 'リンクをコピーしました。トークなどに貼ってください。';
    } catch (err) {
      if (err?.name === 'AbortError') return;
      $('url').focus();
      $('url').select();
      $('sendSay').textContent = '上のリンクをコピーして、送ってください。';
    }
  });
}
/** リンクで来たとき */
function arriveByLink() {
  let h = location.hash;
  try {
    if (!h.startsWith(HASH)) h = parent.location.hash;
  } catch {
    /* サイトの外 */
  }
  if (!h.startsWith(HASH)) return;
  friend = fromHash(h);
  if (!friend) return sheet('<h2>リンクが、とちゅうで切れています</h2><p>もう一度、送ってもらってください。ひとりでも遊べます。</p><button class="btn main" data-close>わかった</button>');
  $('goFriend').hidden = false;
  $('goKami').before($('goFriend'));
  // 届いたばかりのときは、友だちのほうが主役
  $('goFriend').classList.add('main');
  $('goKami').classList.remove('main');
}
function edit() {
  mode = 'edit';
  said = null;
  if (path.length > 2 && s.t > 0.6) trail = { pts: path, cross: s.over === 'fell' };
  fresh();
  refresh();
  tell(Object.keys(signs).length ? '赤い点はさっき歩いたあと。看板を押すと、手にもどります。' : '看板を押してから、床を押してください。');
}
function open() {
  $('place').hidden = true;
  hand = null;
  over = null;
  trail = null;
  path = [];
  ticks = 0;
  said = null;
  mode = 'run';
  fresh();
  refresh();
  tell(L.guests.length > 1 ? `${WHO[L.guests[0]].t}が来ました。` : 'いらっしゃいませ。');
}

/* 看板を持つ・置く・取る */
function hold(w) {
  if (!canEdit()) return;
  hand = hand === w ? null : w;
  if (hand) {
    play.take();
    tell(`${WORD[w].t}: ${WORD[w].say}`);
  }
  tray();
}
const free2 = (at) => {
  const ch = L.rows[at.f][at.c];
  const words = signs[`${at.f}:${at.c}`] ?? [];
  return ch !== ' ' && !(L.to[0] === at.f && L.to[1] === at.c) && words.length < 2 && !words.includes(hand);
};
function put(at) {
  if (!hand || !at || !canEdit()) return false;
  if (!free2(at)) {
    const words = signs[`${at.f}:${at.c}`] ?? [];
    tell(L.rows[at.f][at.c] === ' ' ? 'ここは穴です。床に置いてください。' : words.includes(hand) ? '同じ看板は同じ床に2つ置けません。' : words.length ? '1つの床に、看板は2つまで。' : '出口の前には置けません。');
    return false;
  }
  const key = `${at.f}:${at.c}`;
  signs[key] = [...(signs[key] ?? []), hand].sort((a, b) => WORDS.indexOf(a) - WORDS.indexOf(b));
  const two = signs[key].length > 1;
  hand = null;
  trail = null;
  play.put();
  if (!free()) fresh();
  const left = L.words.length - Object.values(signs).flat().length;
  const pair = two && kept.pairs.includes(signs[key].join('+')) && PAIRS[signs[key].join('+')];
  tell(pair ? `いっしょに置くと、${pair}` : two ? `「${signs[key].map((w) => WORD[w].t).join('」と「')}」が、いっしょになりました。` : left || free() ? '置きました。押すと、手にもどります。' : '「開店」を押すと、お客さまが来ます。');
  refresh();
  return true;
}
function take(at) {
  const key = `${at.f}:${at.c}`;
  const words = signs[key];
  if (!words) return false;
  const i = words.length > 1 ? at.side ?? 1 : 0;
  hand = words[i];
  const rest = words.filter((_, k) => k !== i);
  if (rest.length) signs[key] = rest;
  else delete signs[key];
  trail = null;
  play.take();
  if (!free()) fresh();
  tell(`${WORD[hand].t}: ${WORD[hand].say}`);
  refresh();
  return true;
}
const where = (e) => {
  const r = view.getBoundingClientRect();
  if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) return null;
  return spotAt(z, L, e.clientX - r.left, e.clientY - r.top);
};
let press = null;
$('signs').addEventListener('pointerdown', (e) => {
  const b = e.target.closest('button');
  if (!b || b.disabled || mail) return;
  const had = hand === b.dataset.w;
  if (!had) hold(b.dataset.w);
  press = { from: 'tray', had, x: e.clientX, y: e.clientY };
});
$('signs').addEventListener('click', (e) => !mail && e.detail === 0 && e.target.closest('button') && hold(e.target.closest('button').dataset.w));
view.addEventListener('pointerdown', (e) => {
  shop.focus({ preventScroll: true });
  const at = where(e);
  if (mode === 'end') return edit();
  if (!canEdit() || !at) return;
  if (hand) {
    over = at;
    press = { from: 'hand', x: e.clientX, y: e.clientY };
  } else if (take(at)) press = { from: 'shop', at, x: e.clientX, y: e.clientY };
  else tell(L.rows[at.f][at.c] === ' ' ? 'ここは穴です。' : '先に下の看板を押してください。');
});
addEventListener('pointermove', (e) => {
  if (hand && app.dataset.screen === 'play') over = where(e);
});
addEventListener('pointerup', (e) => {
  if (!press) return;
  const p = press;
  press = null;
  const at = where(e);
  const moved = Math.hypot(e.clientX - p.x, e.clientY - p.y) > 10;
  if (p.from === 'tray') {
    if (moved && at) put(at);
    else if (!moved && p.had) hold(hand);
  } else if (p.from === 'hand' || moved) {
    if (at) put(at);
    else if (p.from === 'shop' && moved) { hand = null; refresh(); }
  }
  if (e.pointerType !== 'mouse') over = null;
});
addEventListener('pointercancel', () => (press = null));

/* 店が開いているあいだ */
const someone = () => ['hito', 'baba', 'sumo', 'ko', 'doro'][Math.floor(Math.random() * 5)];
function note(p) {
  const words = wordsAt(s, Math.round(p.y / 2) - 1, cellOf(p.x));
  if (words.length < 2 || p.air || mail) return;
  const key = words.join('+');
  if (kept.pairs.includes(key) || !PAIRS[key]) return;
  kept.pairs.push(key);
  save();
  noted = now;
  tell(`組み合わせを見た（${kept.pairs.length}/10）　${WORD[words[0]].t}＋${WORD[words[1]].t}: ${PAIRS[key]}`);
}
function tick() {
  if (mode !== 'run') return;
  const who = s.who;
  const p = s.p;
  const slid = p.sit;
  const ev = step(s);
  ticks += 1;
  if (ticks % 7 === 0 && s.p === p) path.push([p.x, p.y]);
  if (s.p === p && !s.over) note(p);
  if (p.sit && !slid) play.slip();
  for (const k of ev) {
    if (k === 'hop') play.hop(p.vy < -4 ? 0.4 : p.vy > -2.4 ? 3 : 1);
    else if (k === 'wall') play.bump();
    else play[k]?.();
    if (SAID[k]) said = { text: p.k === 'doro' && k === 'fell' ? 'しまった' : SAID[k], until: now + 0.75 };
  }
  if (free()) {
    if (s.over || s.who !== who) {
      const how = s.ends.at(-1);
      if (mail) return mailNext(how);
      if (how === 'out' || how === 'away') tally.out += 1;
      else if (how !== 'lost') tally.fell += 1;
      else tell(`${WHO[p.k].t}は、あきらめて帰りました。`);
      L = { ...FREE, guests: [someone()] };
      s = start(L, signs);
      guests();
    }
    return;
  }
  if (s.over) return finish();
  if (s.who !== who) {
    const k = L.guests[who];
    path = [];
    guests();
    if (now - noted > 5) tell(k === 'doro' ? 'どろぼうは警備室に落ちました。つぎの人が来ます。' : `${WHO[k].t}は出られました。つぎの人が来ます。`);
  }
}
function finish() {
  since = now;
  const k = L.guests[Math.min(s.who, L.guests.length - 1)];
  const name = WHO[k].t;
  if (s.over === 'ok') {
    mode = 'won';
    play.done();
    kept.done[n] = 1;
    save();
    refresh();
    const voice = L.guests.filter((g) => g !== 'doro').at(-1);
    tell(`お客さまの声（${WHO[voice].t}）「${L.say}」`);
    report();
    return;
  }
  mode = 'end';
  tries += 1;
  const why = { fell: `${name}が地下に落ちました。`, away: 'どろぼうが出口から出ていきました。', lost: k === 'doro' ? 'どろぼうが店の中を行ったり来たり。地下に落としてください。' : `${name}が同じ所を行ったり来たり。` }[s.over];
  edit();
  tell(`${why}赤い点が歩いたあと。`);
}
function frame(ms) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.1, (ms - last) / 1000 || 0);
  last = ms;
  if (app.dataset.screen !== 'play' || !$('over').hidden) return;
  now += dt;
  left += dt * (fast ? 2.6 : 1);
  while (left >= DT) {
    left -= DT;
    tick();
  }
  if (said && now > said.until) said = null;
  paint(pen, z, s, {
    now, hand: canEdit() ? hand : null, over, said: said?.text,
    trail: mode === 'edit' && trail ? trail.pts : null, cross: trail?.cross,
    bad: L.guests.includes('doro'), place: placeOf(n), clock: s.over ? s.t + now - since : s.t,
    show: mode !== 'won', still: mode === 'edit',
  });
}

/* 送る絵: 店の中と、看板 */
function photo() {
  const c = document.createElement('canvas');
  c.width = 1280;
  c.height = 800;
  const p = c.getContext('2d');
  const y = size(1280, 800, L.rows.length);
  // 置いた看板は見せない: 送られた人が、これから解く
  const still = start(L, {});
  still.p.x = 1.6;
  paint(p, y, still, { now: 0, bad: L.guests.includes('doro'), place: placeOf(n), plain: y.y < 160 });
  return c.toDataURL('image/jpeg', 0.84);
}
function send(text, ready) {
  let image = ready;
  try {
    image ??= photo();
  } catch {
    /* 絵なしで送る */
  }
  try {
    parent.postMessage({ type: 'arcade:result', slug: SLUG, text: `この床はすべることにします\n${text}`, ...(image ? { image } : {}) }, location.origin);
  } catch {
    /* ひとりで開いている */
  }
}
function report() {
  const w = L.words.map((x) => `「${WORD[x].t}」`).join('');
  send(`${ROUTE.includes(n) ? `${ROUTE.indexOf(n) + 1}軒め` : '準備運動の'}「${L.name}」を${w}の看板で通しました。\nお客さまの声「${L.say}」`);
}

/* 紙 */
let back = null;
function sheet(html) {
  back = document.activeElement;
  $('paper').innerHTML = html;
  $('over').hidden = false;
  $('over').scrollTop = 0;
  $('paper').querySelector('button')?.focus({ preventScroll: true });
}
function closeSheet() {
  $('over').hidden = true;
  back?.focus?.({ preventScroll: true });
}
function showList() {
  const upto = roadDone() + 2;
  const shopButton = (i, num, off) => `<button data-i="${i}" ${off ? 'disabled' : ''}>${num}${LEVELS[i].name}${kept.done[i] ? '<small>通した</small>' : ''}</button>`;
  sheet(`<h2>店をえらぶ</h2><div class="list">${ROUTE.map((i, k) => `${k % (ROUTE.length / PLACES.length) ? '' : `<h3>${PLACES[placeOf(i)].short}</h3>`}${shopButton(i, `${k + 1}. `, !kept.done[i] && k > upto)}`).join('')}<h3>準備運動</h3>${WARMUP.map((i) => shopButton(i, '', false)).join('')}</div><button class="btn" data-close>とじる</button>`);
}
function showHelp() {
  const seen = WORDS.flatMap((a, i) => WORDS.slice(i + 1).map((b) => `${a}+${b}`));
  sheet(`<h2>遊び方</h2><p>下の看板を押してから、床を押します。置いた床だけ、書いてあるとおりになります。「開店」で、お客さまが歩きだします。</p><p>歩いている人は、穴や壁の前で引きかえします。全員を出口へ。どろぼうだけは地下へ。</p>
<details class="more"><summary style="padding:12px 0;font-weight:700;cursor:pointer">看板のことば</summary><dl>${WORDS.map((w) => `<dt>${WORD[w].t}</dt><dd>${WORD[w].say}</dd>`).join('')}</dl></details><details class="more"><summary style="padding:12px 0;font-weight:700;cursor:pointer">お客さま</summary>${Object.keys(WHO).map((k) => `<div class="who"><canvas width="52" height="58" data-k="${k}"></canvas><span>${WHO[k].t}<br />${WHO[k].say}</span></div>`).join('')}</details><details class="more"><summary style="padding:12px 0;font-weight:700;cursor:pointer">組み合わせ ${kept.pairs.length}/10</summary><dl>${seen.map((k) => { const [a, b] = k.split('+'); return `<dt>${WORD[a].t}＋${WORD[b].t}</dt><dd>${kept.pairs.includes(k) ? PAIRS[k] : 'まだ見ていない'}</dd>`; }).join('')}</dl></details><button class="btn main" data-close>とじる</button>`);
  for (const c of $('paper').querySelectorAll('canvas')) face(c, c.dataset.k);
}
$('over').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (b?.dataset.i) begin(Number(b.dataset.i));
  else if (b?.hasAttribute('data-close') || e.target === $('over')) closeSheet();
});
function home() {
  mode = 'off';
  app.dataset.screen = 'title';
  notes();
}
function notes() {
  $('kamiNote').textContent = noteOf();
  $('goNote').textContent = roadDone() === ROUTE.length ? `${ROUTE.length}軒、ぜんぶ通した` : `${ROUTE.indexOf(nextShop()) + 1}軒め・${LEVELS[nextShop()].name}`;
}
function mute() {
  sound.on = !sound.on;
  for (const id of ['sound', 'titleSound']) $(id).setAttribute('aria-pressed', String(sound.on));
  $('titleSound').textContent = sound.on ? '音 入' : '音 切';
}
$('go').addEventListener('click', () => begin(nextShop()));
$('goKami').addEventListener('click', () => week());
connect({ send, home });
snap();
$('goFriend').addEventListener('click', visit);
$('goFree').addEventListener('click', () => begin(-1));
$('goList').addEventListener('click', showList);
$('goHelp').addEventListener('click', showHelp);
$('help').addEventListener('click', showHelp);
$('home').addEventListener('click', home);
$('sound').addEventListener('click', mute);
$('titleSound').addEventListener('click', mute);
addEventListener('keydown', (e) => {
  if (e.key === 'Escape') return $('over').hidden ? home() : closeSheet();
  if (e.key === 'm' || e.key === 'M') return mute();
  if (app.dataset.screen !== 'play' || !$('over').hidden) return;
  const word = !mail && [...new Set(L.words)][Number(e.key) - 1];
  if (word) return (rest(word) > 0 || hand === word) && hold(word);
  const move = { ArrowLeft: [0, -1], ArrowRight: [0, 1], ArrowUp: [-1, 0], ArrowDown: [1, 0] }[e.key];
  if (move) {
    e.preventDefault();
    if (!over) over = { f: L.from[0], c: 1, side: 1 };
    else over = { f: Math.max(0, Math.min(L.rows.length - 1, over.f + move[0])), c: Math.max(0, Math.min(5, over.c + move[1])), side: 1 };
    return;
  }
  if (document.activeElement?.closest?.('button')) return;
  if (e.key === 'Enter' && canEdit() && over) {
    e.preventDefault();
    if (hand) put(over);
    else take(over);
  } else if (e.key === ' ' && !free()) {
    e.preventDefault();
    if (e.repeat) return;
    if (mode === 'edit') open();
    else if (mode === 'run') edit();
    else if (mode === 'won' && now - since > 0.6) $('acts').lastElementChild.click();
  }
});
addEventListener('resize', () => app.dataset.screen === 'play' && fit());
notes();
arriveByLink();
document.fonts?.ready.then(() => app.dataset.screen === 'play' && fit());
requestAnimationFrame(frame);
