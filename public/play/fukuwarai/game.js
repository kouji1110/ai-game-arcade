import { firstOf, said } from './diary.js';
import { NAMES, PARTS, PEOPLE, ROUNDS, SAYINGS, begin as start, kidsRound, look, order, plainLine, say, tick, worst } from './logic.js';
import { TURNS, beginMe, drag, drop, tickMe } from './me.js';
import { cutOf } from './faces.js';
import { cloth, dark, faceWith, frameOf, headOf, paint, sample, sheet, weave } from './draw.js';
import { hush, sfx, sound } from './sound.js';

const $ = (id) => document.getElementById(id);
const SLUG = 'fukuwarai';
const query = new URLSearchParams(location.search);
const KIDS = query.get('kodomo') === '1';
/** こどもの読む、紙の名前と 声。 */
const EASY = { el: 'め', er: 'め', no: 'はな', mo: 'くち', bl: 'まゆげ', br: 'まゆげ' };
const nameOf = (id) => (KIDS ? EASY : NAMES)[id];
const app = $('app');
const cv = $('view');
const c = cv.getContext('2d');
const lineOf = (id) => SAYINGS.find((s) => s.id === id).line;
const REPLY = {
  otouto: ['こっち？', 'こう？', 'まだ？'],
  haha: ['はいはい', 'こっちね', 'こうかしら'],
  jii: ['おお そうか', 'こっちじゃな', 'ふむ'],
  chichi: ['よいしょ', 'まかせろ', 'こっちかあ'],
  baa: ['はいよ', 'こうかい', 'こっちね'],
};

/* ---- 記録 ---- */
const read = (k) => {
  try {
    return JSON.parse(localStorage.getItem(k));
  } catch {
    return null;
  }
};
const write = (k, v) => {
  try {
    localStorage.setItem(k, JSON.stringify(v));
  } catch {
    /* 記録なしで遊べる */
  }
};
const num = (v) => (Number.isFinite(v) && v >= 0 ? Math.floor(v) : 0);
const save = (() => {
  const d = read(`${SLUG}:book`) ?? {};
  const heard = {};
  for (const s of SAYINGS) if (num(d.heard?.[s.id])) heard[s.id] = num(d.heard[s.id]);
  // me: あなたが目かくしの番の、いちばん高い点
  return { me: TURNS.map((_, i) => (Number.isFinite(d.me?.[i]) ? num(d.me[i]) : null)), best: ROUNDS.map((_, i) => (Number.isFinite(d.best?.[i]) ? num(d.best[i]) : null)), heard, told: d.told === true };
})();
sound.on = KIDS || read(`${SLUG}:muted`) !== true;
const isOpen = (i, list = save.best) => i === 0 || list[i - 1] !== null;
const known = () => Object.keys(save.heard).length;
function keep() {
  if (KIDS) return;
  write(`${SLUG}:book`, save);
  const best = Math.max(...[...save.best, ...save.me].map((b) => b ?? 0));
  if (known() || best) write(`arcade:record:${SLUG}`, { label: `そっくり ${best}点・ひとこと ${known()}こ`, updatedAt: Date.now() });
}

/* ---- いま ---- */
let i = 0;
let g = null;
let v = null;
let ground = null;
let px = 1;
let now = 0;
let after = 0; // おわってからの秒
let shown = false;
let peek = false; // お手本とくらべているか
let peekT = 0;
function compare(on) {
  peek = on;
  const b = $('endOff');
  b.textContent = on ? (result?.far?.text ?? 'お手本どおり') : 'お手本とくらべる';
  b.setAttribute('aria-pressed', String(on));
}
$('endOff').onclick = () => compare(!peek);
let result = null;
let pop = null;
let reply = { text: '', t: 0 };
let hint = 0; // はじめの手: 0 声をかける、1 そこ！、2 おわり
let turnNo = 0;
/** '' 声で教える番 ／ me 自分が目かくし ／ family ほんとうに目をつぶる */
let mode = '';
let shift = [0, 0]; // 目かくしの中では、紙がどこにあるかも分からない

const wide = () => innerWidth >= innerHeight;
function fit() {
  if (!g) return;
  const W = innerWidth;
  const H = innerHeight;
  cv.width = Math.round(W * px);
  cv.height = Math.round(H * px);
  const side = wide() ? Math.min(420, Math.max(300, W * 0.34)) : 0;
  document.documentElement.style.setProperty('--side', `${side}px`);
  const low = wide() ? 6 : shown ? $('end').offsetHeight : $('pad').offsetHeight;
  v = frameOf(W, H, { top: wide() && H < 460 ? 4 : 50, right: side, bottom: low });
  ground = cloth(W, H, px);
  if (mode === 'me') v.weave = weave(W, H, px);
  v.off = shift;
}
addEventListener('resize', fit);

function begin(n, how = '') {
  i = n;
  mode = how;
  app.dataset.mode = how;
  $('voices').replaceChildren();
  shift = how === 'me' ? [0, 0].map((_, k) => (Math.random() - 0.5) * (k ? 90 : 64)) : [0, 0];
  $('sheet').hidden = $('end').hidden = true;
  $('pad').hidden = false;
  app.dataset.screen = 'play';
  px = Math.min(2, devicePixelRatio || 1);
  const seed = 1 + Math.floor(Math.random() * 99999);
  g = how ? beginMe(n, seed, how === 'family') : start(KIDS ? kidsRound(n) : n, seed);
  after = 0;
  peek = false;
  peekT = 0;
  shown = false;
  result = pop = null;
  hint = how || (save.told && !KIDS) ? 2 : 0;
  sfx.wake();
  fit();
  turn();
  if (hint === 0) FirstHand.show({ at: () => $('cross').querySelector('[data-w="up"]'), text: KIDS ? 'おすと てが うごくよ' : '声をかけると 手が動く', side: 'up' });
}
/** つぎの紙。だれが、どれを持っているか */
function turn() {
  turnNo = g.i;
  mark(null);
  if (g.over) return;
  if (mode) return turnMe();
  const r = KIDS ? ROUNDS[0] : ROUNDS[i];
  const many = r.who.length > 1;
  const solo = ROUNDS.find((q) => q.who.length === 1 && q.who[0] === g.whoId);
  $('who').querySelector('b').textContent = g.who.name;
  $('who').querySelector('span').textContent = (many ? solo : r).seat;
  $('part').textContent = nameOf(PARTS[g.i]);
  speak((g.i === 0 && !KIDS) || many ? 'はい、どうぞ' : '');
  showSample();
  $('live').textContent = `${g.who.name}（${(many ? solo : r).seat}）が、${nameOf(PARTS[g.i])}を 持っています。`;
}
function turnMe() {
  const r = mode === 'me' ? TURNS[i] : { name: '目をつぶって', seat: '' };
  $('who').querySelector('b').textContent = r.name;
  $('who').querySelector('span').textContent = r.seat;
  $('part').textContent = nameOf(PARTS[g.i]);
  $('how').innerHTML = g.i ? 'はなすと置く' : mode === 'me' ? '画面をなぞると手が動く。<br />はなすと置く。' : '目をつぶって、画面をなぞる。<br />はなすと置く。<br />まわりの人は声で教える。';
  $('voices').replaceChildren();
  showSample();
  $('live').textContent = `${nameOf(PARTS[g.i])}を 持っています。`;
}
function showSample() {
  const s = $('sample').getContext('2d');
  s.setTransform(1, 0, 0, 1, 0, 0);
  s.clearRect(0, 0, 220, 260);
  s.setTransform(0.54, 0, 0, 0.54, 110, 131);
  sample(s, g.face, PARTS[g.i]);
}
function speak(text) {
  reply = { text, t: 1.5 };
  $('reply').textContent = text;
}
const mark = (w) => $('cross').querySelectorAll('button').forEach((b) => b.classList.toggle('now', b.dataset.w === w));

/** 言葉は、十字のボタンの左上のあいた所に。「上」の上に置くと、押せなく見える */
function corner() {
  const [up, left] = ['up', 'left'].map((w) => $('cross').querySelector(`[data-w="${w}"]`).getBoundingClientRect());
  return { x: left.left + left.width / 2 - 8, y: up.top + up.height / 2 };
}
function call(word) {
  if (!g || g.over || mode || !$('sheet').hidden) return;
  sfx.say(word);
  say(g, word);
  mark(word === 'soko' ? null : word);
  if (hint === 0 && word !== 'soko') {
    hint = 1;
    FirstHand.hide();
    setTimeout(() => hint === 1 && g && !g.over && FirstHand.show({ at: () => $('cross').querySelector('[data-w="soko"]'), text: KIDS ? 'めの ところで おす' : '目の所で', side: 'up', label: corner }), 900);
  } else if (word === 'soko' && hint < 2) {
    hint = 2;
    save.told = true;
    FirstHand.hide();
    keep();
  }
}
for (const b of $('cross').querySelectorAll('button')) {
  b.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    call(b.dataset.w);
  });
  // 読み上げや Enter から
  b.addEventListener('click', (e) => e.detail === 0 && call(b.dataset.w));
}
/* ---- 自分で持つ番: 画面のどこをなぞっても、手がそのぶん動く。はなすと置く ---- */
let grab = null;
const canHold = () => mode && g && !g.over && app.dataset.screen === 'play' && $('sheet').hidden;
$('play').addEventListener('pointerdown', (e) => {
  if (!canHold() || grab || e.target.closest('button')) return;
  e.preventDefault();
  grab = { id: e.pointerId, x: e.clientX, y: e.clientY, far: 0 };
  try {
    $('play').setPointerCapture(e.pointerId);
  } catch {
    /* つかめなくても なぞれる */
  }
});
$('play').addEventListener('pointermove', (e) => {
  if (!grab || e.pointerId !== grab.id || !canHold()) return;
  const [dx, dy] = [e.clientX - grab.x, e.clientY - grab.y];
  grab = { ...grab, x: e.clientX, y: e.clientY, far: grab.far + Math.hypot(dx, dy) };
  drag(g, dx / v.s, dy / v.s);
});
const letGo = (e) => {
  if (!grab || e.pointerId !== grab.id) return;
  // さわっただけでは置かない
  const real = grab.far > 12 && e.type === 'pointerup';
  grab = null;
  if (real && canHold()) drop(g);
};
$('play').addEventListener('pointerup', letGo);
$('play').addEventListener('pointercancel', letGo);
const held = new Set();
addEventListener('keyup', (e) => held.delete(e.key));
addEventListener('blur', () => held.clear());
const STEP = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] };

const SEAT = { otouto: 'low', haha: 'top', baa: 'left', jii: 'low2', chichi: 'low3' };
function shout(e) {
  const box = $('voices');
  // 口ぐちに言うときは、いま言った人の声だけが残る
  for (const old of [...box.children]) if (old.dataset.id !== e.id) old.remove();
  let b = box.querySelector(`[data-id="${e.id}"]`);
  if (!b) {
    b = document.createElement('p');
    b.dataset.id = e.id;
    b.className = g.voices.length > 1 ? SEAT[e.id] : SEAT[e.id].replace(/\d/, '');
    b.innerHTML = '<b></b><span></span>';
    b.lastChild.textContent = PEOPLE[e.id].name;
    box.append(b);
  }
  b.firstChild.textContent = e.text;
  b.classList.toggle('is-here', e.word === 'soko');
  b.classList.remove('now');
  void b.offsetWidth;
  b.classList.add('now');
  b.classList.toggle('is-haha', e.word === 'haha');
  if (e.word === 'haha') return sfx.laugh([e.id], 1);
  sfx.say(e.word);
  sfx.reply(e.id);
}
const KEYS = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', w: 'up', s: 'down', a: 'left', d: 'right', ' ': 'soko' };
addEventListener('keydown', (e) => {
  const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
  if (key === 'm' && !e.repeat && !KIDS) return toggle();
  if (e.key === 'Escape' && !KIDS) {
    if (!$('sheet').hidden) $('sheet').hidden = true;
    else if (app.dataset.screen === 'play') title();
    return;
  }
  if (canHold() && (STEP[e.key] || e.key === ' ')) {
    e.preventDefault();
    if (STEP[e.key]) held.add(e.key);
    else if (!e.repeat) drop(g);
    return;
  }
  if (app.dataset.screen !== 'play' || !KEYS[key] || !$('sheet').hidden || g?.over) return;
  e.preventDefault();
  if (!e.repeat) call(KEYS[key]);
});

/* ---- 1こま ---- */
function frame(ms) {
  requestAnimationFrame(frame);
  const t = ms / 1000;
  const dt = Math.min(0.05, t - now);
  now = t;
  if (app.dataset.screen !== 'play' || !g || !v) return;
  if (!g.over) {
    if (mode) {
      for (const k of held) if (STEP[k]) drag(g, STEP[k][0] * 95 * dt, STEP[k][1] * 95 * dt);
      tickMe(g, dt);
    } else tick(g, dt);
    for (const e of g.events.splice(0)) {
      if (e.type === 'call') shout(e);
      else if (e.type === 'huh') speak('え？');
      else if (e.type === 'wait') speak('どっち？');
      else if (e.type === 'go') {
        speak(REPLY[g.whoId][Math.floor(Math.random() * 3)]);
        sfx.reply(g.whoId);
      } else {
        sfx.put();
        pop = { id: e.id, t: 0 };
        try {
          navigator.vibrate?.(25);
        } catch {
          /* ふるえない機械もある */
        }
      }
    }
    if (g.i !== turnNo) turn();
  } else {
    after += dt;
    if (!result) judge();
    if (after > 0.9 && !shown) finish();
  }
  if (pop) pop.t += dt;
  if (reply.text && (reply.t -= dt) <= 0) speak('');
  if (reply.text && !g.over && !mode) bubble();
  // お手本の場所は、押したときだけ重ねる（へんな顔が、点線でかくれないように）
  peekT = Math.max(0, Math.min(1, peekT + (peek ? dt : -dt) * 4));
  const show = g.over && !KIDS ? peekT : 0;
  const off = g.over && after > 0.55 ? 1 : 0;
  const funny = result && (KIDS || result.says.some((s) => s !== 'futsuu'));
  const laugh = off && funny ? Math.max(0, 1 - (after - 0.55) / 2.6) : 0;
  const talking = after > 0.9 && after < 2.9;
  const talk = talking ? Math.max(0, Math.sin(after * 15)) * 0.8 + 0.1 : 0;
  const blink = off && after % 3.1 > 2.95 ? 0.05 : 1;
  if (mode === 'me' && (!g.over || after < 0.55)) return dark(c, g, v, px, g.over);
  paint(c, g, v, px, { ground, t, off, laugh, talk, wink: blink, pop, show, far: result?.far?.id });
  if (laugh) ha();
}
/** せりふは、頭のそば。持っている紙に かさなるなら、よける */
function bubble() {
  const [hx, hy] = headOf(g.whoId);
  const box = $('reply');
  const half = box.offsetWidth / 2 + 6;
  const tall = box.offsetHeight / 2;
  const low = hy > 100;
  const spots = low
    ? [[0, -72], [-112, -20], [112, -20], [-112, -120], [112, -120]]
    : [[92, hy < -100 ? 22 : -66], [-92, hy < -100 ? 22 : -66], [112, 60], [-112, 60]];
  const [rx, ry] = cutOf(g.face, PARTS[g.i]);
  const px0 = v.x + g.x * v.s;
  const py0 = v.y + g.y * v.s;
  const at = spots.map(([dx, dy]) => [Math.max(half, Math.min(v.w - half, v.x + (hx + dx) * v.s)), v.y + (hy + dy) * v.s]);
  const [x, y] = at.find(([x, y]) => Math.abs(x - px0) > half + rx * v.s || Math.abs(y - py0) > tall + ry * v.s + 6) ?? at[0];
  box.style.left = `${x}px`;
  box.style.top = `${y}px`;
}
/** わらい声の字が、頭の上から とぶ */
function ha() {
  const who = [...new Set(g.turns)].filter((id) => id !== 'me');
  who.forEach((id, j) => {
    for (let k = 0; k < 3; k++) {
      const q = after - 0.55 - k * 0.32 - j * 0.12;
      if (q < 0 || q > 1.2) continue;
      const row = who.filter((w) => PEOPLE[w].turn === 0);
      const [hx, hy] = headOf(id);
      const x = hx + (row.includes(id) ? row.indexOf(id) * 104 : 0) + (k - 1) * 40 + 20;
      const y = hy + (hy < -100 ? 44 + q * 40 : -44 - q * 60);
      c.save();
      c.translate(x, y);
      c.rotate((k - 1) * 0.25);
      c.globalAlpha = Math.min(1, (1.2 - q) * 3);
      word(c, 'は', 0, 0, 34, '#ffd500');
      c.restore();
    }
  });
}
function word(k, text, x, y, size, col, align = 'center') {
  k.font = `700 ${size}px 'Fuku', serif`;
  k.textAlign = align;
  k.textBaseline = 'middle';
  k.lineJoin = 'round';
  k.lineWidth = size * 0.26;
  k.strokeStyle = '#1d1420';
  k.strokeText(text, x, y);
  k.fillStyle = col;
  k.fillText(text, x, y);
}

/* ---- おわり ---- */
function judge() {
  const r = look(g.face, g.put);
  result = { ...r, says: order(r.says, save.heard), far: worst(g.face, g.put) };
  result.fresh = result.says.filter((s) => !save.heard[s]);
  const funny = result.says.filter((s) => s !== 'futsuu').length;
  setTimeout(() => (funny || KIDS ? sfx.laugh(mode === 'family' ? ['otouto', 'haha', 'chichi'] : [...new Set(g.turns)], Math.max(1, Math.min(5, funny))) : sfx.quiet()), 550);
}
function finish() {
  shown = true;
  FirstHand.hide();
  $('reply').textContent = '';
  if (KIDS) return kidsEnd();
  $('voices').replaceChildren();
  const newcomer = i === 0 && known() === 0;
  for (const s of result.says) save.heard[s] = num(save.heard[s]) + 1;
  if (mode === 'me') save.me[i] = Math.max(save.me[i] ?? 0, result.score);
  else if (!mode) save.best[i] = Math.max(save.best[i] ?? 0, result.score);
  keep();
  const [first, ...rest] = result.says;
  const text = first ? lineOf(first) : plainLine(g.put, result.score);
  $('endLine').textContent = `「${text}」`;
  compare(false);
  $('endBook').textContent = !newcomer ? '' : first ? 'へんな顔の ひとことは、ひとこと帳に たまる。' : 'へんな顔にはひとことが出る。';
  $('endMore').textContent = rest.slice(0, 2).map((s) => `「${lineOf(s)}」`).join('\n');
  $('pts').textContent = `${result.score}点`;
  $('cnt').textContent = `${known()}／${SAYINGS.length}`;
  const next = i + 1 < ROUNDS.length;
  if (mode === 'family') {
    $('on').textContent = 'つぎの人';
    $('on').onclick = () => begin(i + 1, mode);
    $('again').textContent = '同じ顔で';
    $('again').onclick = () => begin(i, mode);
  } else {
    $('on').textContent = next ? `つぎは ${ROUNDS[i + 1].name}` : `もう一度 ${ROUNDS[i].name}`;
    $('on').onclick = () => begin(next ? i + 1 : i, mode);
    $('again').textContent = next ? 'もう一度' : '弟と';
    $('again').onclick = () => begin(next ? i : 0, mode);
  }
  $('pad').hidden = true;
  $('end').hidden = false;
  fit();
  $('live').textContent = `できあがり。${$('endLine').textContent} お手本に ${result.score}点。${result.far ? `${result.far.text}。` : ''}`;
  const image = photo(text);
  try {
    parent.postMessage({ type: 'arcade:result', slug: SLUG, text: `そこじゃない福笑い\n${$('endLine').textContent}\n${mode === 'family' ? '目をつぶって' : `${mode ? '目かくしで・' : ''}${ROUNDS[i].name}${ROUNDS[i].who.length > 1 ? '' : 'と'}`}・そっくり ${result.score}点`, ...(image ? { image } : {}) }, location.origin);
  } catch {
    /* ひとりで開いているとき */
  }
}
function kidsEnd() {
  $('on').innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12a7 7 0 1 1-2.2-5.1" /><path d="M17.4 2.8v4.6h-4.6" /></svg>もういちど';
  $('on').onclick = () => begin((i + 1) % ROUNDS.length);
  $('pad').hidden = true;
  $('end').hidden = false;
  fit();
  const kids = said({ face: g.face, put: g.put, far: result.far?.id });
  $('live').textContent = kids;
  toDiary(kids, (k, w, h) => {
    k.drawImage(cloth(w, h, 1), 0, 0);
    k.translate(w / 2, h / 2);
    k.rotate(-0.03);
    k.scale(1.56, 1.56);
    sheet(k);
    faceWith(k, g.face, g.put, 0.7);
  });
}
/** こどもの えにっき（/kodomo/）へ: この1回の絵と、1文。 */
function toDiary(kids, paint) {
  if (parent === window) return;
  let image;
  try {
    const q = Object.assign(document.createElement('canvas'), { width: 960, height: 720 });
    paint(q.getContext('2d'), 960, 720);
    image = q.toDataURL('image/jpeg', 0.88);
  } catch {
    /* 絵が作れなくても、文は送る */
  }
  try {
    parent.postMessage({ type: 'arcade:result', slug: SLUG, text: kids, kids, image }, location.origin);
  } catch {
    /* サイトの外 */
  }
}
/** 送る絵: できた顔と、そのひとこと。 */
function photo(text) {
  try {
    const q = Object.assign(document.createElement('canvas'), { width: 1280, height: 800 });
    const k = q.getContext('2d');
    k.drawImage(cloth(1280, 800, 1), 0, 0);
    k.save();
    k.translate(370, 400);
    k.rotate(-0.03);
    k.scale(1.6, 1.6);
    sheet(k);
    faceWith(k, g.face, g.put, 0.7);
    k.restore();
    // 読点で折る
    const lines = text.split(/(?<=、)/);
    lines.forEach((s, n) => word(k, s, 720, 330 + (n - (lines.length - 1) / 2) * 92, Math.min(70, 520 / s.length), '#ffffff', 'left'));
    word(k, `そっくり ${result.score}点`, 720, 600, 48, '#ffd500', 'left');
    return q.toDataURL('image/jpeg', 0.86);
  } catch {
    return null;
  }
}

/* ---- 札 ---- */
function card(html, book = false) {
  $('card').className = book ? 'book' : '';
  $('card').innerHTML = html;
  $('sheet').hidden = false;
  $('card').querySelectorAll('[data-close]').forEach((b) => (b.onclick = () => ($('sheet').hidden = true)));
  $('card').querySelector('button:not(:disabled)')?.focus({ preventScroll: true });
}
const people = (rounds, best, how) => `<div class="people">${rounds.map((r, n) => `<button class="one" data-how="${how}" data-i="${n}"${isOpen(n, best) ? '' : ' disabled'}><b>${r.name}</b><span>${isOpen(n, best) ? r.seat : 'まえの人の あとで'}${best[n] !== null ? `<br />そっくり ${best[n]}点` : ''}</span></button>`).join('')}</div>`;
$('goList').onclick = () => {
  card(`<h2 id="cardTitle">だれとやる？</h2><h3>あなたが声で教える</h3>${people(ROUNDS, save.best, '')}<h3>あなたが目かくし</h3>${people(TURNS, save.me, 'me')}<button class="btn" data-close>とじる</button>`);
  $('card').querySelectorAll('[data-i]').forEach((b) => (b.onclick = () => begin(Number(b.dataset.i), b.dataset.how)));
};
$('goBook').onclick = () =>
  card(`<h2 id="cardTitle">ひとこと帳<small>${known()}／${SAYINGS.length}</small></h2><div class="lines">${SAYINGS.map((s) => (save.heard[s.id] ? `<p class="has">${s.line}</p>` : `<p>${s.hint}</p>`)).join('')}</div><button class="btn" data-close>とじる</button>`, true);
$('goHelp').onclick = () =>
  card('<h2 id="cardTitle">遊び方</h2><ul><li>目かくしの人が紙を 持っています。「上」「下」「左」「右」で 手が動き、つぎの声まで 止まりません。</li><li>「そこ！」で、紙を 置きます。置いた紙は 動かせません。</li><li>みんな、自分から見た 右と左で 動きます。</li><li>お手本と そっくりなら、高い点。へんな顔なら、顔が ひとこと 言います。</li><li>「目かくしする」では、あなたが紙を 持ちます。みんなの声だけで 置いてください。</li><li>「家族と」では、ひとりが ほんとうに目をつぶり、まわりの人が 声で教えます。</li><li class="keys">キーボードは矢印キーで 声、スペースで「そこ！」。</li></ul><button class="btn" data-close>とじる</button>');
const nextOne = () => {
  const n = save.best.findIndex((b) => b === null);
  return n < 0 ? ROUNDS.length - 1 : n;
};
$('go').onclick = () => begin(nextOne());
const nextMe = () => (save.me.includes(null) ? save.me.indexOf(null) : TURNS.length - 1);
$('goMe').onclick = () => begin(nextMe(), 'me');
let faceNo = Math.floor(Math.random() * ROUNDS.length);
$('goFamily').onclick = () => begin(faceNo++, 'family');
function title() {
  app.dataset.screen = 'title';
  g = null;
  FirstHand.hide();
  $('sheet').hidden = $('end').hidden = true;
  $('goNote').textContent = save.best[0] === null ? '声で教える' : ROUNDS[nextOne()].name;
  $('goMeNote').textContent = save.me[0] === null ? '声を聞いて置く' : TURNS[nextMe()].name;
}
$('home').onclick = title;
function toggle() {
  hush(sound.on);
  write(`${SLUG}:muted`, !sound.on);
  soundShown();
}
function soundShown() {
  $('sound').setAttribute('aria-pressed', String(sound.on));
  $('titleSound').setAttribute('aria-pressed', String(sound.on));
  $('titleSound').textContent = sound.on ? '音 入' : '音 切';
}
$('sound').onclick = $('titleSound').onclick = toggle;
soundShown();
if (KIDS) {
  app.classList.add('kids');
  // ひだりと みぎが まだ分からなくても、矢印で おせる
  const say = { up: ['うえ', 'M12 20V5M5 12l7-7 7 7'], down: ['した', 'M12 4v15M5 12l7 7 7-7'], left: ['ひだり', 'M20 12H5M12 5l-7 7 7 7'], right: ['みぎ', 'M4 12h15M12 5l7 7-7 7'] };
  for (const [w, [text, d]] of Object.entries(say)) $('cross').querySelector(`[data-w="${w}"]`).innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}" /></svg>${text}`;
  $('cross').querySelector('[data-w="soko"]').textContent = 'ここ！';
  const at = query.get('at');
  begin(firstOf((at && Date.parse(`${at}+09:00`)) || Date.now(), ROUNDS.length));
} else title();
requestAnimationFrame(frame);
