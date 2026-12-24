import { NAMES, PARTS, PEOPLE, ROUNDS, SAYINGS, begin as start, look, order, plainLine, say, tick, worst } from './logic.js';
import { cutOf } from './faces.js';
import { cloth, faceWith, frameOf, headOf, paint, sample, sheet } from './draw.js';
import { hush, sfx, sound } from './sound.js';

const $ = (id) => document.getElementById(id);
const SLUG = 'fukuwarai';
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
  return { best: ROUNDS.map((_, i) => (Number.isFinite(d.best?.[i]) ? num(d.best[i]) : null)), heard, told: d.told === true };
})();
sound.on = read(`${SLUG}:muted`) !== true;
const isOpen = (i) => i === 0 || save.best[i - 1] !== null;
const known = () => Object.keys(save.heard).length;
function keep() {
  write(`${SLUG}:book`, save);
  const best = Math.max(...save.best.map((b) => b ?? 0));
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
let result = null;
let pop = null;
let reply = { text: '', t: 0 };
let hint = 0; // はじめの手: 0 声をかける、1 そこ！、2 おわり
let turnNo = 0;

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
}
addEventListener('resize', fit);

function begin(n) {
  i = n;
  $('sheet').hidden = $('end').hidden = true;
  $('pad').hidden = false;
  app.dataset.screen = 'play';
  px = Math.min(2, devicePixelRatio || 1);
  g = start(n, 1 + Math.floor(Math.random() * 99999));
  after = 0;
  shown = false;
  result = pop = null;
  hint = save.told ? 2 : 0;
  sfx.wake();
  fit();
  turn();
  if (hint === 0) FirstHand.show({ at: () => $('cross').querySelector('[data-w="up"]'), text: '声をかけると 手が動く', side: 'up' });
}
/** つぎの紙。だれが、どれを持っているか */
function turn() {
  turnNo = g.i;
  mark(null);
  if (g.over) return;
  const r = ROUNDS[i];
  const many = r.who.length > 1;
  const solo = ROUNDS.find((q) => q.who.length === 1 && q.who[0] === g.whoId);
  $('who').querySelector('b').textContent = g.who.name;
  $('who').querySelector('span').textContent = (many ? solo : r).seat;
  $('part').textContent = NAMES[PARTS[g.i]];
  speak(g.i === 0 || many ? 'はい、どうぞ' : '');
  const s = $('sample').getContext('2d');
  s.setTransform(1, 0, 0, 1, 0, 0);
  s.clearRect(0, 0, 220, 260);
  s.setTransform(0.54, 0, 0, 0.54, 110, 131);
  sample(s, g.face, PARTS[g.i]);
  $('live').textContent = `${g.who.name}（${(many ? solo : r).seat}）が、${NAMES[PARTS[g.i]]}を 持っています。`;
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
  if (!g || g.over || !$('sheet').hidden) return;
  sfx.say(word);
  say(g, word);
  mark(word === 'soko' ? null : word);
  if (hint === 0 && word !== 'soko') {
    hint = 1;
    FirstHand.hide();
    setTimeout(() => hint === 1 && g && !g.over && FirstHand.show({ at: () => $('cross').querySelector('[data-w="soko"]'), text: '目の所で', side: 'up', label: corner }), 900);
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
const KEYS = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', w: 'up', s: 'down', a: 'left', d: 'right', ' ': 'soko' };
addEventListener('keydown', (e) => {
  const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
  if (key === 'm' && !e.repeat) return toggle();
  if (e.key === 'Escape') {
    if (!$('sheet').hidden) $('sheet').hidden = true;
    else if (app.dataset.screen === 'play') title();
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
    tick(g, dt);
    for (const e of g.events.splice(0)) {
      if (e.type === 'huh') speak('え？');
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
  if (reply.text && !g.over) bubble();
  // わらいが おさまってから、お手本の場所を 重ねる
  const show = g.over ? Math.max(0, Math.min(1, (after - 2.4) * 2)) : 0;
  if (show) $('endOff').classList.add('on');
  const off = g.over && after > 0.55 ? 1 : 0;
  const funny = result && result.says.some((s) => s !== 'futsuu');
  const laugh = off && funny ? Math.max(0, 1 - (after - 0.55) / 2.6) : 0;
  const talking = after > 0.9 && after < 2.9;
  const talk = talking ? Math.max(0, Math.sin(after * 15)) * 0.8 + 0.1 : 0;
  const blink = off && after % 3.1 > 2.95 ? 0.05 : 1;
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
  const who = [...new Set(g.turns)];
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
  setTimeout(() => (funny ? sfx.laugh([...new Set(g.turns)], Math.min(5, funny)) : sfx.quiet()), 550);
}
function finish() {
  shown = true;
  FirstHand.hide();
  $('reply').textContent = '';
  const newcomer = i === 0 && known() === 0;
  for (const s of result.says) save.heard[s] = num(save.heard[s]) + 1;
  save.best[i] = Math.max(save.best[i] ?? 0, result.score);
  keep();
  const [first, ...rest] = result.says;
  const text = first ? lineOf(first) : plainLine(g.put, result.score);
  $('endLine').textContent = `「${text}」`;
  $('endOff').textContent = result.far?.text ?? '';
  $('endOff').classList.remove('on');
  $('endBook').textContent = !newcomer ? '' : first ? 'へんな顔の ひとことは、ひとこと帳に たまる。' : 'へんな顔には、ひとことが出る。';
  $('endMore').textContent = rest.slice(0, 2).map((s) => `「${lineOf(s)}」`).join('\n');
  $('pts').textContent = `${result.score}点`;
  $('cnt').textContent = `${known()}／${SAYINGS.length}`;
  const next = i + 1 < ROUNDS.length;
  $('on').textContent = next ? `つぎは ${ROUNDS[i + 1].name}` : 'もう一度 みんなで';
  $('on').onclick = () => begin(next ? i + 1 : i);
  $('again').textContent = next ? 'もう一度' : '弟と';
  $('again').onclick = () => begin(next ? i : 0);
  $('pad').hidden = true;
  $('end').hidden = false;
  fit();
  $('live').textContent = `できあがり。${$('endLine').textContent} お手本に ${result.score}点。${result.far ? `${result.far.text}。` : ''}`;
  const image = photo(text);
  try {
    parent.postMessage({ type: 'arcade:result', slug: SLUG, text: `そこじゃない福笑い\n${$('endLine').textContent}\n${ROUNDS[i].name}${ROUNDS[i].who.length > 1 ? '' : 'と'}・そっくり ${result.score}点`, ...(image ? { image } : {}) }, location.origin);
  } catch {
    /* ひとりで開いているとき */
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
$('goList').onclick = () => {
  card(`<h2 id="cardTitle">相手をえらぶ</h2><div class="people">${ROUNDS.map((r, n) => `<button class="one" data-i="${n}"${isOpen(n) ? '' : ' disabled'}><b>${r.name}</b><span>${isOpen(n) ? r.seat : 'まえの人の あとで'}${save.best[n] !== null ? `<br />そっくり ${save.best[n]}点` : ''}</span></button>`).join('')}</div><button class="btn" data-close>とじる</button>`);
  $('card').querySelectorAll('[data-i]').forEach((b) => (b.onclick = () => begin(Number(b.dataset.i))));
};
$('goBook').onclick = () =>
  card(`<h2 id="cardTitle">ひとこと帳<small>${known()}／${SAYINGS.length}</small></h2><div class="lines">${SAYINGS.map((s) => (save.heard[s.id] ? `<p class="has">${s.line}</p>` : `<p>${s.hint}</p>`)).join('')}</div><button class="btn" data-close>とじる</button>`, true);
$('goHelp').onclick = () =>
  card('<h2 id="cardTitle">遊び方</h2><ul><li>目かくしの人が、紙を 持っています。「上」「下」「左」「右」で 手が動き、つぎの声まで 止まりません。</li><li>「そこ！」で、紙を 置きます。置いた紙は 動かせません。</li><li>みんな、自分から見た 右と左で 動きます。</li><li>お手本と そっくりなら、高い点。へんな顔なら、顔が ひとこと 言います。</li><li class="keys">キーボードは、矢印キーで 声、スペースで「そこ！」。</li></ul><button class="btn" data-close>とじる</button>');
const nextOne = () => {
  const n = save.best.findIndex((b) => b === null);
  return n < 0 ? ROUNDS.length - 1 : n;
};
$('go').onclick = () => begin(nextOne());
function title() {
  app.dataset.screen = 'title';
  g = null;
  FirstHand.hide();
  $('sheet').hidden = $('end').hidden = true;
  $('goNote').textContent = save.best[0] === null ? '' : ROUNDS[nextOne()].name;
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
title();
requestAnimationFrame(frame);
