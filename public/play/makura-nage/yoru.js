/* 1手ずつのまくら投げの画面。決まりは te.js。上の紙が「だれが何手めに何をするか」で、下の段はあなたが書いている */
import { LANES, LAST, HEARTS, ROOMS, TEACHER, can, darkAt, habits, naps, nextOf, play as move, sheet, start, tally } from './te.js';
import { LOOK } from './sim.js';
import { breakfast, bulb, colorOf, doll, doors, futon, letters, paint, pillow, size, watched } from './draw.js';
import { play as snd } from './sound.js';
import { teRoom } from './tomo.js';
import { softer, solve } from './yomi.js';

const $ = (id) => document.getElementById(id);
const KEY = 'makura-nage:te';
const FRIEND = -1;
const svg = (body) => `<svg viewBox="0 0 24 24" aria-hidden="true">${body}</svg>`;
const ICON = {
  L: svg('<path d="M14 4 5 12l9 8v-5h6V9h-6z"/>'),
  R: svg('<path d="m10 4 9 8-9 8v-5H4V9h6z"/>'),
  P: svg('<path d="M3 6q9 2.4 18 0-1.6 6 0 12-9-2.4-18 0 1.6-6 0-12z" fill="#fff" stroke="#231a1c" stroke-width="1.8"/><path d="M8 8v8M16 8v8" stroke="#2f6fb0" stroke-width="2.2"/>'),
  F: svg('<path d="M2 12h20v8H2z" fill="#c9302c"/><path d="M6 14h12v4H6z" fill="#fff8e8"/><path d="m12 2 5 6h-3v2h-4V8H7z"/>'),
  T: svg('<path d="M1 5h22v14H1z" fill="#c9302c"/><path d="M5 8h14v8H5z" fill="#fff8e8"/><circle cx="12" cy="12" r="2.4" fill="#c9302c"/>'),
  Z: svg('<path d="M4 11h9l-9 9h9M14 3h6l-6 6h6" fill="none" stroke="#1d6b49" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"/>'),
  D: svg('<path d="M12 3a6 6 0 0 0-3 11v3h6v-3a6 6 0 0 0-3-11zM10 19h4v2h-4z"/><path d="M3 21 21 3" stroke="#c9302c" stroke-width="2.6"/>'),
  '-': svg('<path d="M6 12h12" stroke="#231a1c" stroke-width="2.4" stroke-linecap="round" stroke-dasharray="1 5"/>'),
};
const NAME = { L: '左へ', R: '右へ', P: 'まくら', F: 'ふとん', T: 'ふとんを投げる', Z: '寝る', D: '電気を消す', '-': '動けない' };

let kept = { lists: [], night: 1, last: null, best: 0, undone: 0, rival: null };
try {
  const raw = JSON.parse(localStorage.getItem(KEY) ?? 'null');
  const ok = (l) => Array.isArray(l) && l.length > 0 && l.every((k) => /^[LRPFZD]$/.test(k));
  if (raw && Array.isArray(raw.lists) && raw.lists.every(ok)) kept = { ...kept, lists: raw.lists.slice(0, 5), night: Number(raw.night) || 1, last: ok(raw.last) ? raw.last : null, best: Number(raw.best) || 0, undone: Number(raw.undone) || 0 };
} catch {
  /* はじめての人 */
}
function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify({ lists: kept.lists, night: kept.night, last: kept.last, best: kept.best, undone: kept.undone }));
    const label = kept.best ? `5つの部屋を${kept.best}手` : `${ROOMS[kept.lists.length - 1]?.name ?? '梅の間'}まで勝った`;
    localStorage.setItem('arcade:record:makura-nage', JSON.stringify({ label, updatedAt: Date.now() }));
  } catch {
    /* 残せなくても遊べる */
  }
}
/** ふとんは2手かかる */
const hands = (list) => list.length + tally(list).F;

const view = $('teView');
const pen = view.getContext('2d');
let z = size(390, 400);
let n = 0;
let s = null;
let back = [];
let ani = null;
let mode = 'off'; // open turn over won lost morning
let now = 0;
let since = 0;
let last = 0;
let fx = [];
let ate = [];
/** えらべない手（ふとんを投げる・まっくらで寝る）は、ひと呼吸おいて、ひとりでに進む */
let rest = 0;
const forced = (x) => (x.me.lift ? 'T' : x.me.dark ? 'Z' : '');
let told = new Set();
let hooks = {};
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const room = (i) => (i === FRIEND ? teRoom(kept.rival.list) : ROOMS[i]);
const foesOf = (i) => room(i).foes(kept.lists, kept.night > 1 ? kept.last : null);

function fit() {
  const r = $('teRoom').getBoundingClientRect();
  if (!r.width || !r.height) return;
  const d = Math.min(2, devicePixelRatio || 1);
  view.width = Math.round(r.width * d);
  view.height = Math.round(r.height * d);
  pen.setTransform(d, 0, 0, d, 0, 0);
  z = size(r.width, r.height);
}
function tip(text) {
  $('teTip').textContent = text;
  $('teTip').hidden = !text;
}
const say = (text) => ($('live').textContent = text);

/** 上の紙 */
/** どの部屋の自分か。梅・竹・松・鶴・大 */
const mark = (f) => (f.from === undefined ? '' : ROOMS[f.from].name[0]);
function paper(slid = []) {
  const box = $('fu');
  box.classList.remove('is-off');
  const t = s.t;
  const look = (i) => (i === LAST ? ' last' : TEACHER.includes(i) ? ' look' : '');
  const dim = darkAt(s);
  const cell = (cls, html = '') => `<span class="${cls}">${html}</span>`;
  let html = cell('no');
  for (let i = 1; i <= LAST; i++) html += cell(`no${look(i)}`, i === LAST ? 'おわり' : look(i) ? '先生' : i === t + 1 && !s.done && !look(i - 1) && !look(i + 1) ? 'いま' : '');
  s.foes.forEach((f, j) => {
    html += `<span class="who" style="background: ${colorOf(f.who)}"><canvas width="78" height="78" data-who="${f.who}"></canvas>${mark(f) && `<b${f.who ? '' : ' class="on-wood"'}>${mark(f)}</b>`}</span>`;
    const past = f.past ?? [];
    const next = new Map(sheet(f, t));
    for (let i = 1; i <= LAST; i++) {
      const k = i <= t ? past[i - 1] : next.get(i);
      const cls = i <= t ? 'past' : f.hp <= 0 ? 'gone' : i === t + 1 && !s.done ? 'now' : 'to';
      // 先生の見る手で、寝ていない人
      const bad = i > t && i < LAST && !dim.has(i) && f.hp > 0 && TEACHER.includes(i) && k !== 'Z' && k !== '-';
      html += cell(`${cls}${look(i)}${bad ? ' bad' : ''}${slid.includes(j) && i > t ? ' slid' : ''}`, ICON[k] ?? '');
    }
  });
  html += cell('who you', 'あなた');
  for (let i = 1; i <= LAST; i++) html += cell(`you ${i <= t ? 'past' : i === t + 1 && !s.done ? 'now' : 'to'}${look(i)}`, i <= t ? (ICON[s.did?.[i - 1]] ?? '') : '');
  box.innerHTML = html;
  for (const c of box.querySelectorAll('canvas')) doll(c.getContext('2d'), Number(c.dataset.who), 39, 118, 27);
  box.setAttribute('aria-label', s.foes.map((f, j) => `${f.hp > 0 ? `こけし${j + 1}、${f.lane + 1}の列、元気${f.hp}。次は${NAME[nextOf(f)]}` : `こけし${j + 1}は倒れた`}`).join('。') + `。あなたは${s.me.lane + 1}の列、元気${s.me.hp}`);
}

const PAD = [
  ['L', 'left', ICON.L, '左へ'],
  ['R', 'right', ICON.R, '右へ'],
  ['P', 'pillow', 'まくら', '', '正面に1'],
  ['Z', 'sleep', '寝て待つ', '', '元気 +1'],
  ['D', 'lamp', '電気を消す', '', '相手が1手休み'],
  ['F', 'futon', 'ふとん'],
];
function pad() {
  const desk = $('teDesk');
  const one = s.me.lift ? [['T', 'futon', 'ふとんを投げる']] : s.me.dark ? [['Z', 'sleep', 'まっくら。寝る']] : null;
  desk.className = `is-pad${one ? ' is-one' : ''}`;
  desk.innerHTML = (one ?? PAD).map(([k, cls, word, name, note]) => `<button class="pad ${cls}${can(s, k) ? '' : ' is-off'}" data-k="${k}"${can(s, k) ? '' : ' aria-disabled="true"'}${name ? ` aria-label="${name}"` : ''}><b>${word}</b>${k === 'F' ? `<i>3列に2・あと${s.me.futons}枚</i>` : note ? `<i>${k === 'D' && !s.t ? '2手めから' : k === 'D' && s.me.lamp ? '使いました' : note}</i>` : ''}</button>`).join('');
  for (const b of desk.children) b.addEventListener('click', () => press(b.dataset.k));
}
function choices(list) {
  const desk = $('teDesk');
  desk.className = 'is-after';
  desk.innerHTML = '';
  const born = performance.now();
  for (const [text, main, go] of list) {
    const b = document.createElement('button');
    b.className = main ? 'btn main' : 'btn';
    b.innerHTML = text;
    b.addEventListener('click', () => performance.now() - born > 350 && go());
    desk.append(b);
  }
  if (matchMedia('(hover: hover)').matches) desk.firstChild?.focus({ preventScroll: true });
}

export function begin(i) {
  n = i;
  if (i !== FRIEND) kept.lists.length = Math.min(kept.lists.length, i);
  // 梅の間からなら、もどした手も数えなおす
  if (!i) kept.undone = 0;
  $('app').dataset.screen = 'te';
  const so = i > 0 ? kept.lists.reduce((a, l) => a + hands(l), 0) : 0;
  $('teWhere').innerHTML = `${i !== FRIEND && kept.night > 1 ? `${kept.night}泊め ` : ''}${room(i).name}${so ? ` <small>ここまで${so}手</small>` : ''}`;
  s = { ...start(foesOf(i)), did: [] };
  back = [];
  fx = [];
  ani = null;
  told = new Set();
  $('teCard').hidden = true;
  $('undo').hidden = true;
  mode = 'open';
  since = now;
  snd.door();
  paper();
  pad();
  fit();
  hint();
  $('teRoom').focus({ preventScroll: true });
}
/** 当たったものは、だれが、いつ押したものか */
function whose(h) {
  const f = s.foes[h.by];
  const thing = h.k === 'T' ? 'ふとん' : 'まくら';
  if (f.from !== undefined) return `${ROOMS[f.from].name}で${h.nth}番めに押した、あなたの${thing}`;
  return n === FRIEND ? `友だちが${h.nth}番めに押した、${thing}` : `こけしの${thing}`;
}
let hit = null;
const unlit = () => s.me.dark || s.foes.some((f) => f.dark && f.hp > 0);
/** そのとき要る1行だけ */
function hint(ev) {
  let text = '';
  const mine = ev?.hits.find((h) => h.i < 0);
  const fell = ev?.shots.some((b) => b.fell && b.by < 0);
  const once = (id, t) => (told.has(id) ? '' : (told.add(id), t));
  const soon = TEACHER.includes(s.t + 1) || s.t === 11;
  const sleeping = s.foes.some((f) => f.hp > 0 && nextOf(f) === 'Z');
  if (s.me.dark) text = ev?.k === 'F' ? '電気を消されて、ふとんを落としました。' : '電気を消されました。この手は寝るだけです。';
  else if (mine) {
    text = `${whose(mine)}です。`;
    if (mine.asleep) text += '寝ていたので2倍。';
    else if (ev.k === 'F') text += 'ふとんも落としました。';
  } else if (ev?.seen.includes(-1)) text = '寝ていなかったので、しかられました。';
  else if (s.me.lift) text = once('lift', 'かつぎました。次の手で、横3列に飛びます。');
  else if (fell) text = once(`fell${ev.k}`, ev.shots.some((b) => b.by >= 0 && b.fell) ? (ev.k === 'T' && ev.shots.some((b) => b.k === 'T' && b.by >= 0 && b.fell) ? 'ふとんどうしは、1枚ずつ落ちます。' : 'まくらどうしは、ぶつかって落ちます。') : 'まくらは、ふとんに負けます。');
  else if (!soon && ev?.k === 'T' && n >= 0 && n < 4) text = once('back', 'いまのふとんは、次の部屋で返ってきます。');
  else if (ev?.k === 'D') text = 'まっくらです。次の1手、こけしは動けません。';
  else if (!soon && ev?.heal.some((i) => i >= 0)) text = once('heal2', 'こけしも、寝ると1つ元気になります。');
  else if (!soon && ev?.heal.includes(-1)) text = once('heal', '寝たので、1つ元気になりました。');
  else if (!soon && n === 0 && ev?.hits.some((h) => h.i >= 0) && s.foes.some((f) => f.hp > 0 && sheet(f, s.t).some(([i, k]) => TEACHER.includes(i) && k !== 'Z' && k !== '-'))) text = once('waku', '手が1つずれました。赤い枠は、先生が来ても起きている手。');
  else if (!soon && ev?.hits.some((h) => h.i >= 0) && n === 1) text = once('slip', 'ころぶと1手休み。上の段が1つずれました。');
  else if (!soon && ev?.hits.some((h) => h.i >= 0) && s.foes.some((f) => f.down && f.hp > 0)) text = once('down', 'ころんでいるあいだは、当たりません。');
  else if (ev?.seen.some((i) => i >= 0) && !ev.seen.includes(-1)) text = 'こけしだけ、しかられました。';
  else if (!s.t && n === 0 && kept.night === 1) text = '頭の上が、こけしの次の手です。';
  else if (s.t === 1 && n === 0 && kept.night === 1) text = 'みんな同時に動きます。';
  else if (s.t === 3 && n === 0 && kept.night === 1) text = 'いちばん下の段が、次の部屋の相手になります。';
  else if (!s.t && n === 1) text = 'どちらも、さっきのあなたの手をまねします。';
  else if (!s.t && n === 2) text = '電気を消すと、次の1手はあなただけ動けます。';
  else if (!s.t && n === 3) text = '3つとも、いままでのあなたです。';
  else if (!s.t && n === 4) text = '4つの部屋の、ぜんぶのあなたです。';
  else if (!s.t && n === FRIEND) text = '上の段は、友だちの手。同じ順で来ます。';
  else if (!soon && sleeping && n < 3) text = once('nap', '寝ているところに当てると、2倍。');
  // これから来ること。起きたことの、うしろに足す
  if (!s.me.lift && !s.me.dark) {
    if (s.t + 1 === LAST) text += '次の手で、おしまい。';
    else if (s.t === 11) text += '先生が3回めに来たら、おしまい。あと4手です。';
    else if (TEACHER.includes(s.t + 1)) text += text ? '次は先生です。' : unlit() ? '先生が来ますが、暗いので見えません。' : '次の手で、先生が来ます。寝ていないと1へります。';
  }
  tip(text);
}

export function press(k) {
  if (mode === 'open') {
    since = now - 9;
    mode = 'turn';
  }
  if (mode !== 'turn' || !s) return;
  if (k === 'F' && s.me.lift) k = 'T';
  if (ani) land();
  if (mode !== 'turn' || !can(s, k)) return;
  const old = s;
  const { s: next, ev } = move(s, k);
  back.push(old);
  next.did = [...old.did, k];
  next.foes.forEach((f, i) => (f.past = [...(old.foes[i].past ?? []), ev.acts[i + 1]]));
  s = next;
  ani = { old, ev, at: now, shot: false, len: ev.shots.length ? 0.54 : 0.28, look: ev.look ? 0.95 : 0 };
  tip('');
  paper(ev.hits.filter((h) => h.i >= 0).map((h) => h.i));
  if (!s.done) pad();
  $('undo').hidden = false;
  if (k === 'D' || ev.acts.slice(1).includes('D')) snd.click();
  if (ev.shots.length) snd.throw(ev.shots.some((b) => b.k === 'T') ? 'futon' : 'pillow', true);
}
function undo() {
  if (!back.length || (mode !== 'turn' && mode !== 'lost')) return;
  s = back.pop();
  while (forced(s) && back.length) s = back.pop();
  if (n !== FRIEND) {
    kept.undone += 1;
    save();
  }
  ani = null;
  fx = [];
  mode = 'turn';
  $('teCard').hidden = true;
  $('undo').hidden = !back.length;
  paper();
  pad();
  hint();
}
const puff = (lane, y, many, text = '') => fx.push({ at: now, lane, y, n: many, text });
const rowOf = (i) => [1, 0.86, 0.94, 0.8][i % 4];
/** 当たったときの音と羽 */
function strike() {
  const { ev } = ani;
  ani.shot = true;
  for (const h of ev.hits) {
    const b = h.i < 0 ? s.me : s.foes[h.i];
    if (h.i < 0) {
      snd.ouch();
      puff(b.lane, 0, 12, h.asleep ? '寝ていたのに' : '');
    } else {
      snd.wood(h.k === 'T');
      puff(b.lane, rowOf(h.i), h.k === 'T' ? 16 : 8, h.asleep ? '寝ていたのに' : h.k === 'T' ? 'ばふっ' : 'コン');
    }
  }
  for (const i of ev.heal) puff(i < 0 ? s.me.lane : s.foes[i].lane, i < 0 ? 0 : rowOf(i), 0, '+1');
  if (ev.shots.some((b) => b.fell)) {
    snd.puff();
    if (ev.shots[0].by === -1) puff(ev.shots[0].lane, 0.5, 9, ev.shots[0].k === 'P' ? 'ぽふ' : '');
  }
  if (ev.out.length) snd.roll();
}
function scold() {
  ani.told = true;
  snd.slide();
  if (ani.ev.seen.length) snd.scold();
  for (const i of ani.ev.seen) puff(i < 0 ? s.me.lane : s.foes[i].lane, i < 0 ? 0 : rowOf(i), 0, 'こらっ');
}
function land() {
  if (!ani) return;
  if (!ani.shot) strike();
  if (ani.look && !ani.told) scold();
  const { ev } = ani;
  hit = ev.hits.find((h) => h.i < 0) ?? null;
  ani = null;
  if (s.done) {
    mode = 'over';
    since = now;
    tip('');
    if (s.done === 'win') snd.win();
    else snd.lose();
    return;
  }
  rest = now;
  hint(ev);
  say($('teTip').textContent || $('fu').getAttribute('aria-label'));
}
const row = (list) => `<p class="row" role="img" aria-label="${list.map((k) => NAME[k]).join('、')}">${list.map((k) => ICON[k]).join('')}</p>`;
function card(kind, html) {
  $('teCard').className = kind;
  $('teCard').innerHTML = html;
  $('teCard').hidden = false;
  $('undo').hidden = kind !== 'is-lost';
}
/** となりの部屋が見ていたもの。本当に押した手から言う */
function word(list, must) {
  const t = tally(list);
  const z = naps(list) - must;
  // 3部屋めからは、くせを1つ
  const own = n >= 2 ? habits(kept.lists)[0] : '';
  if (own && !own.startsWith('くせが')) return `こけしが言うには、「${own.replace(/「|」/g, '').replace(/。$/, '')}」。`;
  if (t.D) return '次の部屋では、電気を消されて1手休みます。';
  if (z >= 2) return `用もないのに${z}回寝ました。次の相手も、そこで寝ます。`;
  if (t.F) return `ふとんが${t.F}枚、次の部屋で返ってきます。`;
  if (list.length <= 4) return `次の相手は、この${list.length}手をくりかえします。`;
  return z > 0 ? '1回寝ました。次の相手も、そこで寝ます。' : 'ふとんなし。次の相手も、まくらしか投げません。';
}
function won() {
  mode = 'won';
  const list = s.mine;
  const made0 = back.filter((b) => b.me.dark).length;
  $('fu').classList.add('is-off');
  fit();
  if (n === FRIEND) {
    card('is-won', `<h2>友だちに勝った、${s.t}手</h2><p>友だちの部屋が覚えたこと</p>${row(list)}`);
    choices([['投げ返す', true, () => hooks.send(list, kept.rival.turn + 1)], ['もう1回', false, () => begin(FRIEND)], ['ひとりで<br />泊まる', false, () => begin(Math.min(4, kept.lists.length))]]);
    hooks.report(`友だちの投げかたに、${s.t}手で勝ちました（${kept.rival.turn}回め）。`, `${s.t}手`, photo);
    return;
  }
  kept.lists[n] = list;
  if (n === 4) return morning();
  save();
  card('is-won', `<h2>${room(n).name}、${s.t}手</h2><p>となりの部屋が覚えたこと</p>${row(list)}<p>${word(list, made0)}</p><p class="next" id="teNext">&nbsp;</p>`);
  say(`勝ち。${word(list, made0)}`);
  forecast(n);
  choices([['次の部屋へ', true, () => begin(n + 1)], ['この部屋を<br />もう1回', false, () => begin(n)]]);
}
function lost() {
  mode = 'lost';
  const late = s.done === 'late';
  const why = late ? '先生が3回めに来て、電気を消していきました。' : hit ? `さいごに当たったのは、${whose(hit)}です。` : '先生に、しかられました。';
  card('is-lost', `<h2>${late ? '時間切れ' : n === FRIEND ? '友だちの手に負けた' : n ? 'さっきのあなたに負けた' : 'こけしに負けた'}</h2><p>${why}</p>`);
  say(why);
  const list = [['1手もどす', true, undo], ['もう1回', false, () => begin(n)]];
  if (n > 0) list.push([`${ROOMS[n - 1].name}から<br />やりなおす`, false, () => begin(n - 1)]);
  choices(list);
}
/** いまの勝ちかたで、次の相手がどれくらい手ごわくなったか。同じ部屋をやりなおすと、前とくらべる */
let made = [];
function forecast(i) {
  const at = s;
  setTimeout(() => {
    if (mode !== 'won' || s !== at) return;
    const got = (j) => solve(foesOf(j), undefined, j === 3 ? 160 : 300, 1)[0]?.t;
    const next = got(i + 1);
    const old = made[i];
    made = [...made.slice(0, i)];
    made[i] = next;
    const soft = next && softer(foesOf(i), (l) => ROOMS[i + 1].foes([...kept.lists.slice(0, i), l], kept.night > 1 ? kept.last : null), next);
    const will = next ? `次の部屋は、早くて<b>${next}手</b>。${old && old !== next ? `さっきは${old}手でした。` : soft ? `<br />${soft.t}手のべつの勝ちかたなら、次は${soft.next}手。` : ''}` : '次の相手は、手ごわすぎるかもしれません。';
    if ($('teNext')) $('teNext').innerHTML = will;
  }, 400);
}
let total = 0;
/** 1手ももどさずに5部屋を勝った朝。こけしが先に食べて、あなたが1拍おくれる */
let first = false;
function morning() {
  mode = 'morning';
  since = now;
  ate = [];
  total = kept.lists.reduce((a, l) => a + hands(l), 0);
  first = !kept.undone;
  const better = kept.best > 0 && total < kept.best;
  const before = kept.best;
  kept.best = kept.best ? Math.min(kept.best, total) : total;
  save();
  $('teWhere').textContent = '朝ごはん';
  const own = habits(kept.lists);
  const taken = first ? '' : `<br />もどした手${kept.undone}回。0回だとちがう朝`;
  card('is-morning', first ? `<h2>5つの部屋を、${total}手</h2><p>1手も、もどさなかった朝</p><p class="big">けさは、こけしが先に食べます。<br />まねをしているのは、あなたです。</p><p>${better ? `前は${before}手。` : ''}${kept.lists.map((l, i) => `${ROOMS[i].name[0]}${hands(l)}`).join('・')}${taken}</p>` : `<h2>5つの部屋を、${total}手</h2><p>${better ? `前は${before}手。` : ''}こけしが見つけた、あなたのくせ</p><p class="big">${own.join('<br />')}</p><p>${kept.lists.map((l, i) => `${ROOMS[i].name[0]}${hands(l)}`).join('・')}${taken}</p>`);
  say(`5つの部屋を${total}手で勝ちました。${first ? '1手ももどさなかったので、けさは、こけしが先に食べます。まねをしているのは、あなたです。' : own.join('')}`);
  const again = () => {
    kept.last = kept.lists[4];
    kept.lists = [];
    kept.night += 1;
    save();
    begin(0);
  };
  choices([['もう1泊する', true, again], [first ? 'まねして<br />食べる' : 'ごはんを<br />食べる', false, eat], ['友だちに<br />投げる', false, () => hooks.send(kept.lists[4], 1)]]);
  // ひとりでに1口め。1拍おくれて、4つとも食べる
  setTimeout(() => mode === 'morning' && !ate.length && eat(), 1400);
  hooks.report(first ? `5つの部屋で、自分のまねに${total}手で勝ちました。1手も、もどしていません。\n朝ごはんは、こけしが先に食べて、わたしがまねをしました。` : `5つの部屋で、自分のまねに${total}手で勝ちました。\nこけしが見つけた、わたしのくせ:\n${own[0]}`, `${total}手`, photo);
}
function eat() {
  ate.push(now);
  const all = () => [0, 60, 110, 170].forEach((d) => setTimeout(snd.eat, d));
  (first ? all : snd.eat)();
  setTimeout(() => mode === 'morning' && (first ? snd.eat : all)(), 650);
}
const bite = (at) => {
  const t = now - at;
  return t < 0 || t > 0.6 ? 0 : Math.sin((t / 0.6) * Math.PI);
};

/** ふつうは、あなたが先で、こけしが1拍おくれる */
const meal = (now1, now2) => (first ? { eat: now2, echo: now1, word: 'おさきに' } : { eat: now1, echo: now2 });

/** いまの局面を、draw.js の絵の形に */
function scene() {
  const p = ani ? Math.min(1, (now - ani.at) / ani.len) : 1;
  const was = ani?.old;
  const go = (b, from, k) => ({ lane: b.lane, from, move: 7 * Math.max(0, 1 - p / 0.35), wind: 0, hold: null, rest: 0, hit: 0, out: 0, hp: b.hp, full: b.full ?? HEARTS, k });
  const act = ani?.ev.acts ?? [];
  const before = ani && !ani.shot;
  const me = go(s.me, was?.me.lane ?? s.me.lane, act[0]);
  me.y = 0;
  if (before) me.hp = was.me.hp;
  if (s.me.lift || (ani && p < 0.3 && act[0] === 'T')) Object.assign(me, { hold: 'futon', wind: 6 });
  if (ani && p < 0.25 && act[0] === 'P') Object.assign(me, { hold: 'pillow', wind: 4 });
  if (act[0] === 'Z' || (s.did.at(-1) === 'Z' && s.me.dark)) me.sleep = ani ? Math.min(1, p * 4) : 1;
  if (ani?.shot && ani.ev.hits.some((h) => h.i < 0)) me.hit = Math.max(0, 30 - (now - ani.at - 0.3) * 60);
  const crowd = {};
  const foes = s.foes.map((f, i) => {
    const o = was?.foes[i];
    const a = act[i + 1];
    const g = { ...go(f, o?.lane ?? f.lane, a), id: i, who: f.who, y: rowOf(i) };
    if (before) g.hp = o.hp;
    if (!g.hp) return { ...g, out: 1 };
    g.mark = mark(f);
    const same = (crowd[f.lane] = (crowd[f.lane] ?? 0) + 1);
    const many = s.foes.filter((x) => x.lane === f.lane && x.hp > 0).length;
    if (many > 1) g.dx = (same - (many + 1) / 2) * 0.5;
    if (f.lift || (ani && p < 0.3 && a === 'T')) Object.assign(g, { hold: 'futon', wind: 8 });
    if (ani && p < 0.25 && a === 'P') Object.assign(g, { hold: 'pillow', wind: 3 });
    if (ani && a === 'Z' && !(ani.shot && f.down)) Object.assign(g, { lie: Math.min(1, p * 4), nap: true });
    else if (ani?.shot ? f.down : before ? o.down && p < 0.7 : f.down) g.lie = 1;
    return g;
  });
  const air = ani && p > 0.2 && p < (0.66)
    ? ani.ev.shots.filter((b) => !(b.fell && p > 0.42)).map((b) => {
        const q = (p - 0.2) / 0.46;
        return { k: b.k === 'T' ? 'futon' : 'pillow', lane: b.lane, up: b.by < 0 ? 1 : -1, y: b.by < 0 ? q : rowOf(b.by) * (1 - q) };
      })
    : [];
  const dark = ani ? was.me.dark : s.me.dark;
  const stun = ani ? was.foes.some((f) => f.dark) : s.foes.some((f) => f.dark);
  let peek = 0;
  if (ani?.told) peek = Math.max(1, LOOK * (1 - (now - ani.at - ani.len) / ani.look));
  else if (!ani && !s.done && TEACHER.includes(s.t + 1)) peek = LOOK + 40 + Math.sin(now * 3) * 20;
  return { me, foes, air, dark: dark ? 100 : 0, stun: stun ? 60 : 0, peek, peeks: [], still: true };
}
/** 頭の上の、次の手 */
function bubbles(at, deep, r) {
  if (ani || s.done) return;
  for (const g of scene().foes) {
    if (g.out) continue;
    const f = s.foes[g.id];
    const k = nextOf(f);
    if (s.me.dark) continue;
    const kk = r * 0.94 * deep(g.y);
    const [x, y] = at(z, f.lane + (g.dx ?? 0), g.y);
    if (k === 'L' || k === 'R') {
      const to = Math.max(0, Math.min(LANES - 1, f.lane + (k === 'L' ? -1 : 1)));
      const [tx, ty] = at(z, to, g.y);
      pen.setLineDash([5, 5]);
      pen.beginPath();
      pen.ellipse(tx, ty, kk, kk * 0.34, 0, 0, 7);
      pen.lineWidth = 3;
      pen.strokeStyle = '#fff8e8';
      pen.stroke();
      pen.setLineDash([]);
    }
    if (g.mark) letters(pen, g.mark, x, y - kk * (f.down ? 0.5 : 1.15), Math.max(13, kk * 0.72), g.who ? '#fff8e8' : '#231a1c');
    const w = Math.max(15, kk * 0.72);
    const by = Math.max(z.wall + w + 2, y - kk * (f.lift ? 6 : f.down ? 2.4 : 4.7));
    pen.beginPath();
    pen.roundRect(x - w, by - w, w * 2, w * 2, 8);
    pen.moveTo(x - 6, by + w);
    pen.lineTo(x, by + w + 7);
    pen.lineTo(x + 6, by + w);
    pen.closePath();
    pen.fillStyle = '#fff8e8';
    pen.fill();
    pen.lineWidth = 3;
    pen.strokeStyle = colorOf(g.who);
    pen.stroke();
    if (k === 'P') pillow(pen, x, by, w * 0.68, 0, true);
    else if (k === 'F' || k === 'T') {
      futon(pen, x, by + (k === 'F' ? w * 0.3 : 0), w * 1.6, w * 0.8, 0, true);
      if (k === 'F') arrow(x, by - w * 0.55, w * 0.5, -Math.PI / 2);
    } else if (k === 'D') bulb(pen, x, by, w * 0.6);
    else if (k === 'L' || k === 'R') arrow(x, by, w * 0.8, k === 'L' ? Math.PI : 0);
    else if (k === 'Z') {
      letters(pen, '寝る', x, by - w * 0.38, w * 0.76, '#1d6b49');
      letters(pen, '2倍', x, by + w * 0.46, w * 0.76, '#c9302c');
    } else letters(pen, '休み', x, by, w * 0.8, '#231a1c');
  }
}
function arrow(x, y, r, a) {
  pen.save();
  pen.translate(x, y);
  pen.rotate(a);
  pen.beginPath();
  for (const [i, [px, py]] of [[-0.8, -0.3], [0, -0.3], [0, -0.85], [0.9, 0], [0, 0.85], [0, 0.3], [-0.8, 0.3]].entries()) pen[i ? 'lineTo' : 'moveTo'](px * r, py * r);
  pen.fillStyle = '#231a1c';
  pen.fill();
  pen.restore();
}
/** 次の手で飛んでくる列 */
/** 赤いたたみの上に、来るもの */
function coming(at, r) {
  if (ani || s.done || s.me.dark) return;
  if (s.me.lift) {
    // あなたのふとんが、とどく所
    for (const l of [-1, 0, 1].map((d) => s.me.lane + d).filter((l) => l >= 0 && l < LANES)) {
      const p = [at(z, l - 0.5, 1.12), at(z, l + 0.5, 1.12), at(z, l + 0.5, 0.52), at(z, l - 0.5, 0.52)];
      pen.beginPath();
      p.forEach(([x, y], i) => pen[i ? 'lineTo' : 'moveTo'](x, y));
      pen.fillStyle = 'rgb(232 178 58 / 0.45)';
      pen.fill();
    }
  }
  const seen = new Set();
  for (const d of danger()) {
    if (seen.has(d.lane + d.k)) continue;
    seen.add(d.lane + d.k);
    const [x, y] = at(z, d.lane, 0.38);
    pen.globalAlpha = 0.85;
    if (d.k === 'futon') futon(pen, x, y, r * 6.6, r * 1.1, 0, true);
    else pillow(pen, x, y, r * 0.62, 0, true);
    pen.globalAlpha = 1;
  }
}
const danger = () => (ani || s.done ? [] : s.foes.filter((f) => f.hp > 0 && (nextOf(f) === 'P' || nextOf(f) === 'T')).map((f) => ({ lane: f.lane, k: nextOf(f) === 'T' ? 'futon' : 'pillow' })));
function show() {
  if (mode === 'morning') {
    // 赤い紙の下から描く。頭がかくれないように
    const top = Math.min(z.h * 0.5, $('teCard').offsetHeight);
    pen.save();
    pen.translate(0, top);
    breakfast(pen, z.w, z.h - top, { ...meal(Math.max(0, ...ate.map(bite)), Math.max(0, ...ate.map((t) => bite(t + 0.65)))), who: [5, 6, 7, 8], now });
    pen.restore();
    return;
  }
  paint(pen, z, scene(), { now, fx, eyes: { n: Math.min(8, 3 + Math.abs(n)), wide: ani?.shot ? 1 : 0 }, list: null, come: danger(), after: (at, deep, _s, r) => (coming(at, r), bubbles(at, deep, r)) });
  if (mode === 'won') watched(pen, z, now, z.h < 430 ? 2 : Math.min(6, Math.abs(n) + 3));
  if (mode === 'open') doors(pen, z, (now - since) / (calm ? 0.1 : 1.1));
}
function photo(p) {
  if (mode === 'morning') breakfast(p, 1280, 800, { eat: 0, echo: first ? 1 : 0, word: 'おさきに', who: [5, 6, 7, 8], now: 0 });
  else paint(p, size(1280, 800), { ...scene(), still: true }, { now, fx: [], eyes: { n: 8, wide: 1 }, list: null });
}
function frame(ms) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.1, (ms - last) / 1000 || 0);
  last = ms;
  if ($('app').dataset.screen !== 'te' || !$('over').hidden) return;
  now += dt;
  if (mode === 'open' && now - since > (calm ? 0.1 : 1.1)) mode = 'turn';
  if (ani) {
    const p = (now - ani.at) / ani.len;
    if (!ani.shot && p >= 0.62) strike();
    if (p >= 1 && ani.look && !ani.told) scold();
    if (now - ani.at > ani.len + ani.look) land();
  }
  if (mode === 'turn' && !ani && forced(s) && now - rest > (s.me.dark ? 1.3 : 0.9)) press(forced(s));
  if (mode === 'over' && now - since > 0.75) (s.done === 'win' ? won : lost)();
  fx = fx.filter((f) => now - f.at < 0.6);
  show();
}

export const room5 = () => kept.lists.length;
export const nextName = () => (kept.lists.length >= 5 ? '朝ごはんから' : kept.lists.length || kept.night > 1 ? `${kept.night > 1 ? `${kept.night}泊め ` : ''}${ROOMS[kept.lists.length].name}から` : '');
export function go() {
  if (kept.lists.length < 5) return begin(kept.lists.length);
  begin(4);
}
export function fresh() {
  kept.lists = [];
  kept.night = 1;
  kept.last = null;
  begin(0);
}
export function friend(rival) {
  kept.rival = rival;
  begin(FRIEND);
}
export function key(e) {
  if (mode === 'morning' || mode === 'won' || mode === 'lost') return false;
  if ((e.key === ' ' || e.key === 'Enter') && document.activeElement?.closest?.('button')) return false;
  if (e.key === 'Backspace' || e.key === 'u') {
    undo();
    return true;
  }
  const k = { ArrowLeft: 'L', ArrowRight: 'R', ArrowUp: 'F', ArrowDown: 'Z', ' ': 'P', a: 'L', d: 'R', z: 'P', x: 'F', s: 'Z', c: 'D' }[e.key];
  if (!k) return false;
  if (!e.repeat) press(k);
  return true;
}
export function setup(h) {
  hooks = h;
  $('undo').addEventListener('click', undo);
  addEventListener('resize', () => $('app').dataset.screen === 'te' && fit());
  requestAnimationFrame(frame);
}
