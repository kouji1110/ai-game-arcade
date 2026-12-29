import { DT, LIMIT, LOOK, WARN, act, coming, start, step, tally } from './sim.js';
import { ROOMS, roomOf } from './rooms.js';
import { breakfast, doors, letters, paint, size, watched } from './draw.js';
import { play, sound } from './sound.js';
import { HASH, TE, friendRoom, fromHash, fromTe, teHash, toHash } from './tomo.js';
import * as yoru from './yoru.js';

/* はじめの画面と、止まらないほう（速いほう）。1手ずつのほうは yoru.js */

const SLUG = 'makura-nage';
const KEY = `${SLUG}:tomari`;
const $ = (id) => document.getElementById(id);
const app = $('app');
const box = $('room');
const view = $('view');
const pen = view.getContext('2d');
const OPEN = 2.3;

/** past[i]: 部屋 i で勝ったときの動き。sec[i]: かかった秒 */
let kept = { past: [], sec: [], far: 0, seen: 0, rival: '' };
try {
  const raw = JSON.parse(localStorage.getItem(KEY) ?? 'null');
  if (raw && Array.isArray(raw.past) && raw.past.every((p) => Array.isArray(p) && p.length)) kept = { past: raw.past, sec: Array.isArray(raw.sec) ? raw.sec : [], far: Number(raw.far) || 0, seen: Number(raw.seen) || 0, rival: fromHash(raw.rival) ? raw.rival : '' };
} catch {
  /* はじめての人 */
}
/** 部屋の番号。友だちから届いた投げかたと戦うときは FRIEND */
const FRIEND = -1;
const nameOf = (i) => (i === FRIEND ? '友だちの間' : (ROOMS[i]?.name ?? `離れ ${i - 4}`));
const roomAt = (i) => (i === FRIEND ? friendRoom(fromHash(kept.rival).record) : roomOf(i, kept.past));
function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(kept));
    if (kept.far && !localStorage.getItem(`${SLUG}:te`)) localStorage.setItem(`arcade:record:${SLUG}`, JSON.stringify({ label: `${nameOf(kept.far - 1)}まで勝った`, updatedAt: Date.now() }));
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
  const born = performance.now();
  desk.innerHTML = '';
  for (const [text, main, go] of list) {
    const b = document.createElement('button');
    b.className = main ? 'btn main' : 'btn';
    b.innerHTML = text;
    // 連打していた指で、出たばかりのボタンを押さないように
    b.addEventListener('click', () => performance.now() - born > 700 && go());
    desk.append(b);
  }
  if (matchMedia('(hover: hover)').matches) desk.firstChild?.focus({ preventScroll: true });
}
const count = (t) => [t.pillow && `まくら ${t.pillow}回`, t.futon && `ふとん ${t.futon}回`, t.lamp && `電気 ${t.lamp}回`].filter(Boolean).join('・');
function begin(i) {
  if (i !== n) tries = 0;
  n = i;
  if (i !== FRIEND) {
    kept.past.length = Math.min(kept.past.length, i);
    kept.sec.length = Math.min(kept.sec.length, i);
  }
  const r = roomAt(i);
  s = start(r.foes, r.peeks);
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
  const who = i === FRIEND ? '友だちの投げかたを、覚えてきたこけし。' : i === 0 ? '寝ぼけたこけしが1つ。' : i < 3 ? 'さっきの部屋のあなたを、見ていたこけし。' : i === 3 ? '前の2つの部屋を、見ていたこけし。' : i === 4 ? '全部の部屋の、あなた。' : '新しいほうから3つの部屋の、あなた。';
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
  tell('', n === 0 ? (touch ? '左右でこけしの正面へ。まくらを投げる。' : '← → でこけしの正面へ。スペースでまくら、↑ でふとん。') : n === 1 && !tries ? '上の帯は、さっきのあなたが投げたもの。「いま」まで来たら、飛んできます。' : n === 2 && !tries ? 'ふとんは、ふとんでしか落とせない。よけるなら、横へ2つ。' : n === 3 && !tries ? '「電気を消す」と、こけしは2秒ほど動けない。' : n === FRIEND && !tries ? '上の帯は、友だちが投げたもの。「いま」まで来たら、飛んできます。' : '');
}
function clock() {
  const rest = Math.max(0, Math.ceil((LIMIT - s.t) / 60));
  $('late').textContent = `あと ${rest}秒`;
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
  else if (what === 'steps') {
    play.steps();
    tell('足音です。先生が来ます。', '足音です。先生が見ているあいだは動かない。');
  } else if (what === 'look') {
    play.slide();
    $('tip').hidden = true;
  } else if (what === 'gone') play.slide();
  else if (what === 'caught') {
    play.scold();
    const b = id === 'me' ? s.me : s.foes.find((x) => x.id === id);
    puff(b.lane, b.y, 0, 'こらっ');
  } else if (what === 'hit' && id === 'me') {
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
    if (n !== 0 && s.t === 290) $('tip').hidden = true;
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
  if (n === FRIEND) return wonFriend(t, sec);
  kept.past[n] = s.record;
  kept.sec[n] = sec;
  kept.far = Math.max(kept.far, n + 1);
  save();
  if (n === ROOMS.length - 1) return morning();
  const next = t.lamp ? '次の部屋では、急にまっくらになります。' : t.futon >= 2 ? `次の部屋では、ふとんが${t.futon}枚とんできます。` : t.futon ? '次の部屋では、ふとんも1枚とんできます。' : '静かな勝ちかたです。次の相手も、まくらしか投げません。';
  card('is-won', `<h2>${nameOf(n)}、${sec}秒</h2><p>となりの部屋が覚えたこと</p><p class="big">${count(t)}</p><p>${next}</p>`);
  tell(`勝ち。${next}`);
  choices([['次の部屋へ', true, () => begin(n + 1)], ['この部屋を<br />もう1回', false, () => begin(n)], ...(n ? [['友だちに<br />投げる', false, () => send(kept.past[n], 1)]] : [])]);
  if (n >= ROOMS.length) report(`離れの${n - 4}つめまで、自分のまねに勝ちました。\nさいごに覚えられたのは、${count(t)}。`, `離れ ${n - 4}`);
}
/** 友だちの投げかたに勝った。その勝ちかたを、投げ返せる */
function wonFriend(t, sec) {
  const { turn } = fromHash(kept.rival);
  const mine = s.record;
  card('is-won', `<h2>友だちに勝った、${sec}秒</h2><p>友だちの部屋が覚えたこと</p><p class="big">${count(t)}</p><p>投げ返すと、友だちがこれと戦います。</p>`);
  tell('友だちの投げかたに勝ちました。');
  choices([['投げ返す', true, () => send(mine, turn + 1)], ['もう1回', false, () => begin(FRIEND)], ['ひとりで<br />泊まる', false, () => begin(kept.past.length)]]);
  report(`友だちの投げかたに、${sec}秒で勝ちました（${turn}回め）。\n投げたのは、${count(t)}。`, `${sec}秒`);
}
function send(record, turn, te = false) {
  const url = new URL('../../games/makura-nage/', location.href).href.replace(/[?#].*$/, '') + (te ? teHash(record, turn) : toHash(record, turn));
  const text = turn > 1 ? `勝ちました。投げ返します（${turn}回め）。` : 'まくら投げに来てください。こけしが、わたしの投げかたを覚えて待っています。';
  sheet(`<h2>${turn > 1 ? '投げ返す' : '友だちに投げる'}</h2><p id="sendSay">友だちの部屋で、こけしがあなたと同じ投げかたをします。友だちが勝つと、投げ返されます。</p>${te ? "" : `<p class="big">${count(tally(record))}</p>`}<input id="url" readonly aria-label="送るリンク" /><button class="btn main" id="sendIt">リンクを送る</button><button class="btn" data-close>とじる</button>`);
  $('url').value = url;
  $('sendIt').addEventListener('click', async () => {
    try {
      if (matchMedia('(pointer: coarse)').matches && navigator.share) return void (await navigator.share({ text, url }));
      await navigator.clipboard.writeText(`${text}\n${url}`);
      $('sendSay').textContent = 'リンクをコピーしました。トークなどに貼ってください。';
    } catch (err) {
      if (err?.name === 'AbortError') return;
      $('url').focus();
      $('url').select();
      $('sendSay').textContent = '下のリンクをコピーして、送ってください。';
    }
  });
}
function lost() {
  mode = 'end';
  tries += 1;
  const late = s.done === 'late';
  const t = tally(roomAt(n).foes.flatMap((f) => f.record ?? []));
  card('is-lost', late ? '<h2>先生の見回りです</h2><p>40秒で勝てませんでした。みんな、寝たふりをしています。</p>' : `<h2>${n === FRIEND ? '友だちの投げかたに負けた' : n ? 'あなたの投げかたに負けた' : 'まくらに負けた'}</h2><p>${n ? `相手が覚えていたのは、${n > 2 ? `前の${n === 3 ? 2 : n === 4 ? 4 : 3}つの部屋の` : ''}${count(t)}。${n > 0 && (t.futon || t.lamp) ? '使わずに勝っておけば、返ってきません。' : ''}` : 'こけしは、投げていないのですが。'}</p>${n === 1 || n === FRIEND ? '<p>たたみが赤くなったら1歩よけて、すぐ正面へ戻って投げます。</p>' : ''}`);
  tell(late ? '時間切れ' : '負け');
  const list = [['もう1回', true, () => begin(n)]];
  if (n > 0) list.push([`${nameOf(n - 1)}から<br />やりなおす`, false, () => begin(n - 1)]);
  else if (n === FRIEND) list.push(['ひとりで<br />泊まる', false, () => begin(kept.past.length)]);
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
  const line = !t.futon && !t.lamp ? 'まくらだけで勝ちました。こけしたちも、おぎょうぎがいい。' : t.futon > 9 ? `ふとんを${t.futon}回。旅館の人が、だまって干しています。` : `投げたのは、${count(t)}。`;
  card('is-morning', `<h2>全部の部屋で勝った</h2><p>${sec}秒。${line}</p>`);
  tell(`全部の部屋で勝ちました。${line}`);
  choices([['ごはんを食べる', true, eat], ['離れへ行く', false, () => begin(5)], ['友だちに<br />投げる', false, () => send(kept.past[4], 1)]]);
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
/** 上の帯に出す、先生が見る時間。[はじまり, おわり]（あと何歩） */
function teacherAt() {
  if (s.done) return null;
  if (s.peek) return [Math.max(0, s.peek - LOOK), s.peek];
  const next = s.peeks.find((t) => t > s.t);
  return next ? [next - s.t + WARN, next - s.t + WARN + LOOK] : null;
}
function show(pen, z) {
  if (mode === 'morning') {
    breakfast(pen, z.w, z.h, { eat: Math.max(0, ...ate.map(bite)), echo: Math.max(0, ...ate.map((t) => bite(t + 0.65))), who: [5, 6, 7, 8], now });
    return;
  }
  const list = n ? s.foes.flatMap((f, i) => coming(f, 210).map(([w, k]) => [w, k, i > 0])).sort((a, b) => b[0] - a[0]) : null;
  paint(pen, z, s, { now, fx, eyes: { n: Math.min(8, 2 + Math.abs(n) + (wide ? 3 : 0)), wide }, list, teacher: teacherAt() });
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

function photo(big, own) {
  const c = document.createElement('canvas');
  c.width = 1280;
  c.height = 800;
  const p = c.getContext('2d');
  if (own) own(p);
  else if (mode === 'morning') breakfast(p, 1280, 800, { eat: 0, echo: 0, who: [5, 6, 7, 8], now: 0 });
  else paint(p, size(1280, 800), s, { now, fx, eyes: { n: 8, wide: 1 }, list: null });
  p.fillStyle = '#231a1c';
  const w = 60 + big.length * 74;
  p.fillRect(40, 40, w, 116);
  letters(p, big, 40 + w / 2, 100, 74, '#fff8e8');
  return c.toDataURL('image/jpeg', 0.82);
}
function report(text, big, own) {
  let image;
  try {
    image = photo(big, own);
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
function sheet(html) {
  back = document.activeElement;
  $('paper').innerHTML = html;
  $('over').hidden = false;
  $('paper').querySelector('button').focus({ preventScroll: true });
}
function help(fast) {
  sheet(fast
    ? '<h2>速いほうの遊び方</h2><p>止まらずに投げあう形です。次の部屋のこけしは、あなたが押したとおりに同じ間で投げてきます。赤くなった列に飛んできます。</p><details class="more"><summary style="padding:12px 0;font-weight:700;cursor:pointer">くわしく</summary><p>まくらは1、ふとんは3列にひろがって3。ふとんは、ふとんでしか落とせません。電気を消すと、相手はしばらく動けません。</p><p>4回当たると負け（ふとんは2回ぶん）。40秒たつと終わり。先生が見ているあいだは動かないこと。</p></details><button class="btn main" data-close>とじる</button>'
    : '<h2>遊び方</h2><p>あなたもこけしも、同時に1手ずつ動きます。勝つと、押した手をそのままの順で、次の部屋のこけしがしてきます。</p><p>5手めと10手めに、先生がのぞきます。寝ていない人は1へります。15手で終わり。</p><details class="more"><summary style="padding:12px 0;font-weight:700;cursor:pointer">くわしく</summary><p><b>まくら</b> 正面に1。まくらどうしは落ちます。<br /><b>ふとん</b> かつぐのに1手、次の手で3列に2。まくらには負けません。ふとんどうしは1枚ずつ落ちます。1部屋に2枚。<br /><b>寝て待つ</b> 1つ元気に。寝ているときに当たると2倍。こけしも同じです。<br /><b>電気</b> 次の1手、相手は動けず、かついだふとんも落とします。2手めから、1部屋に1回。</p><p>当たったこけしは1手休み、そのあとの手が1つずつずれます。休んでいるあいだは当たりません。あなたは休みません。</p><p>ころんでいる人と、暗いときの人は、先生に見つかりません。ずらしておけば、こけしだけがしかられます。</p></details><button class="btn main" data-close>とじる</button>');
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
  const from = yoru.nextName();
  $('goNote').textContent = from || '5つの部屋・7分くらい';
  $('goNew').hidden = !from;
  const got = rival ?? fromHash(kept.rival);
  $('goFriend').hidden = !got;
  if (got) $('friendNote').textContent = `${got.turn > 1 ? `${got.turn}回め・` : ''}${rival ? '1手ずつ' : count(tally(got.record))}`;
}
function mute() {
  sound.on = !sound.on;
  for (const id of ['sound', 'teSound', 'titleSound']) $(id).setAttribute('aria-pressed', String(sound.on));
  $('titleSound').textContent = sound.on ? '音 入' : '音 切';
}
let rival = null;
$('go').addEventListener('click', yoru.go);
$('goNew').addEventListener('click', yoru.fresh);
$('goFast').addEventListener('click', () => begin(kept.past.length));
$('goHelp').addEventListener('click', () => help());
$('goFriend').addEventListener('click', () => (rival ? yoru.friend(rival) : begin(FRIEND)));
$('teHome').addEventListener('click', home);
$('teSound').addEventListener('click', mute);
yoru.setup({ report, send: (list, turn) => send(list, turn, true) });
$('home').addEventListener('click', home);
$('sound').addEventListener('click', mute);
$('titleSound').addEventListener('click', mute);
addEventListener('keydown', (e) => {
  if (e.key === 'Escape') return $('over').hidden ? home() : closeHelp();
  if (e.key === 'm' || e.key === 'M') return mute();
  if (app.dataset.screen === 'te' && $('over').hidden) return void (yoru.key(e) && e.preventDefault());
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
/** リンクで来たとき。はじめの画面のいちばん大きいボタンが、友だちの部屋になる */
function arrive() {
  let h = location.hash;
  try {
    if (!h.startsWith(HASH) && !h.startsWith(TE)) h = parent.location.hash;
  } catch {
    /* サイトの外 */
  }
  const te = h.startsWith(TE);
  if (!te && !h.startsWith(HASH)) return;
  const got = te ? fromTe(h) : fromHash(h);
  if (!got) {
    sheet('<h2>リンクが、とちゅうで切れています</h2><p>もう一度、送ってもらってください。ひとりでも遊べます。</p><button class="btn main" data-close>わかった</button>');
    return;
  }
  if (te) rival = got;
  else {
    kept.rival = h;
    save();
  }
  // 届いたばかりのときは、友だちの部屋が主役
  $('go').before($('goFriend'));
  app.dataset.friend = '1';
}
notes();
arrive();
notes();
requestAnimationFrame(frame);
