/* 画面: 庭と指、字の列、見つけた字のカード、字典、写真。 */
import { NAMES, PAIRS, PARTS, RECIPES, TOTAL, apart, hueOf, recipeOf } from './kanji.js';
import { FACE, paint, teach } from './draw.js';
import { MOST, createGarden } from './world.js';
import { mute, play, wake } from './sound.js';

const SLUG = 'ki-no-tonari';
const $ = (id) => document.getElementById(id);
const app = $('app');
const canvas = $('garden');
const ctx = canvas.getContext('2d');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- しまっておくもの ---------- */
const store = {
  get(key, or) {
    try {
      return JSON.parse(localStorage.getItem(`${SLUG}:${key}`)) ?? or;
    } catch {
      return or;
    }
  },
  set(key, value) {
    try {
      localStorage.setItem(`${SLUG}:${key}`, JSON.stringify(value));
    } catch {
      /* しまえなくても、遊べる */
    }
  },
};
const found = store.get('found', []).filter((ch) => recipeOf(ch));
const known = (ch) => found.includes(ch);
const unlocked = () => PARTS.filter(([n]) => n <= found.length).map(([, ch]) => ch);
function keep() {
  store.set('found', found);
  if (g) store.set('garden', g.save());
  if (!found.length) return;
  try {
    localStorage.setItem(`arcade:record:${SLUG}`, JSON.stringify({ label: `見つけた字 ${found.length} / ${TOTAL}`, updatedAt: Date.now() }));
  } catch {
    /* 記録が残らなくても、遊べる */
  }
}

/* ---------- 庭 ---------- */
let g = null;
let u = 54;
let picked = null;
let hold = null; // { o, dx, dy, lift, moved, t0, x0, y0, id }
let last = 0;
let saved = 0;
let first = !found.length;
/** 指でかさねて、字を作ったことがあるか。まだなら、庭の上で手本を見せる。 */
let hands = store.get('hands', found.length > 3);

function fit() {
  const [w, h] = [canvas.clientWidth, canvas.clientHeight];
  if (!w || !h) return;
  const dpr = Math.min(3, devicePixelRatio || 1);
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  u = Math.max(44, Math.min(90, Math.sqrt(w * h) / 7.8));
  if (g) g.resize(w / u, h / u);
}
function begin() {
  if (g) return;
  g = createGarden({ w: canvas.clientWidth / u, h: canvas.clientHeight / u, had: found, bag: unlocked, steps: true });
  g.onFound = (ch) => {
    found.push(ch);
    cards.push({ ch });
    const more = PARTS.filter(([n]) => n === found.length).map(([, c]) => c);
    if (more.length) cards.push({ more });
    if (found.length === TOTAL) cards.push({ all: true });
    play('found');
    count();
    tray(more);
    if (riddle === ch) riddle = null;
    keep();
  };
  g.onSound = play;
  const list = store.get('garden', []);
  if (list.length) g.load(list);
  else g.add('木', g.w * 0.5, g.ground - 0.62, { age: 1 });
}
function frame(now) {
  if (app.dataset.screen !== 'play') return (last = 0);
  requestAnimationFrame(frame);
  const dt = last ? Math.min(0.05, (now - last) / 1000) : 0.016;
  last = now;
  if (document.querySelector('.sheet:not([hidden])')) return;
  if (Math.abs(coast) > 0.4) slide(coast), (coast *= 0.94);
  g.step(dt);
  if (picked && !g.things.includes(picked)) pick(null);
  if (now - saved > 5000) {
    saved = now;
    keep();
  }
  const dpr = canvas.width / canvas.clientWidth;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  paint(ctx, g, u, { calm, picked, pointer: hold?.moved || keyHold ? g.over(hold?.o ?? keyHold) : null });
  lesson(now);
  showCard(now);
}

/** 1字めのあと: 木を2本ならべて、「引っぱって、かさねる」を、うすい字と指で見せる。そのあいだ、字は勝手にくっつかない。 */
let planted = 0;
function lesson(now) {
  g.shy = !hands && found.length > 0;
  if (!g.shy) return;
  const trees = g.things.filter((o) => o.ch === '木' && !o.held);
  if (trees.length < 2 && !hold && now - planted > 1600) {
    planted = now;
    toss('木');
  }
  const [a, b] = trees.filter((o) => o.y > g.ground - 1).sort((p, q) => p.x - q.x);
  if (a && b && !hold && !keyHold) teach(ctx, g, u, a, b, calm ? 0.5 : (now / 2600) % 1);
}
function join(o) {
  const made = g.drop(o);
  if (!made) play('put');
  else if (!made.fake && !hands) {
    hands = true;
    store.set('hands', true);
    say();
  }
}

/* 指 */
const spot = (e) => {
  const r = canvas.getBoundingClientRect();
  return [(e.clientX - r.left) / u, (e.clientY - r.top) / u, e.clientY > r.bottom || e.clientX > r.right];
};
function carry(o, e, dx = 0, dy = 0) {
  o.held = true;
  o.until = 0;
  hold = { o, dx, dy, lift: e.pointerType === 'mouse' ? 0 : 0.5, moved: false, t0: performance.now(), x0: e.clientX, y0: e.clientY, id: e.pointerId };
}
function drag(e) {
  if (!hold || e.pointerId !== hold.id) return;
  const { o } = hold;
  if (!hold.moved && Math.hypot(e.clientX - hold.x0, e.clientY - hold.y0) < 7) return;
  if (!hold.moved) {
    hold.moved = true;
    canvas.classList.add('hold');
    g.things = [...g.things.filter((q) => q !== o), o]; // いちばん前へ
  }
  const [x, y] = spot(e);
  o.x = Math.min(Math.max(x + hold.dx, o.size * 0.3), g.w - o.size * 0.3);
  o.y = Math.max(y + hold.dy - hold.lift, o.size * 0.3);
}
function letGo(e, dropped = true) {
  if (!hold || e.pointerId !== hold.id) return;
  const { o, moved, t0 } = hold;
  hold = null;
  canvas.classList.remove('hold');
  o.held = false;
  if (!moved) {
    if (dropped && performance.now() - t0 < 500) pick(picked === o ? null : o);
    return;
  }
  if (spot(e)[2]) return stash(o); // 下の列へもどした
  join(o);
  if (first && found.length) first = false;
  keep();
}
canvas.addEventListener('pointerdown', (e) => {
  wake();
  if (hold || e.button > 0) return;
  const [x, y] = spot(e);
  const o = g.at(x, y);
  if (!o || o.fake) return pick(null);
  canvas.setPointerCapture(e.pointerId);
  carry(o, e, o.x - x, o.y - y);
});
canvas.addEventListener('pointermove', drag);
canvas.addEventListener('pointerup', (e) => letGo(e));
canvas.addEventListener('pointercancel', (e) => letGo(e, false));

function stash(o) {
  g.remove(o);
  if (picked === o) pick(null);
  play('put');
  keep();
}
function full() {
  if (g.things.length < MOST) return false;
  pick(null);
  say('full');
  return true;
}
/** 字を庭に落とす。あいている所をえらぶ。 */
function toss(ch) {
  if (full()) return null;
  const free = ([x, y]) => Math.min(9, ...g.things.filter((o) => !['sun', 'sky'].includes(o.way) && g.foot(o) === y).map((o) => Math.abs(o.x - x) - o.size / 2));
  const tries = g.floors.flatMap((y) => Array.from({ length: 7 }, () => [0.7 + Math.random() * (g.w - 1.4), y])).sort((a, b) => free(b) - free(a));
  let [x, y] = tries[0];
  const tree = first && ch === '人' ? g.things.find((o) => o.ch === '木') : null;
  if (tree) x = tree.x + (tree.x > g.w / 2 ? -2 : 2);
  const way = g.add(ch, x, g.floors.length > 1 ? Math.max(0.4, y - 2.3) : 0.4);
  if (way.way === 'sun') way.day = 6 + Math.random() * 12;
  if (way.way === 'fly' || way.way === 'float') way.y = 1.6 + Math.random();
  if (tree) way.dir = Math.sign(tree.x - x);
  if (first && !found.length) say();
  play('put');
  return way;
}

/* 下の字の列 */
const kao = (ch) => `<span class="kao ${hueOf(ch)}">${ch}</span>`;
function tray(news = []) {
  const left = RECIPES.filter((r) => !known(r[0]));
  $('tray').innerHTML = unlocked()
    .map((ch) => {
      const done = !left.some((r) => r[1].includes(ch) || r[2] === ch);
      return `<button data-ch="${ch}" class="${news.includes(ch) ? 'new' : ''} ${done ? 'done' : ''}" aria-label="${ch}（${NAMES[ch]}）を庭に置く"><b class="${done ? '' : hueOf(ch)}">${ch}</b><span>${NAMES[ch]}</span></button>`;
    })
    .join('');
  if (news.length) $('tray').querySelector('.new').scrollIntoView({ behavior: calm ? 'auto' : 'smooth', inline: 'center', block: 'nearest' });
}
let press = null; // 列の字を押している。how: '' まだ決まらない、'scroll' 列を送る、'out' 庭へ持ちだす
let coast = 0; // 指をはなしたあとの、列のすべり
const side = matchMedia('(max-height: 460px) and (min-aspect-ratio: 1/1)');
$('tray').addEventListener('pointerdown', (e) => {
  coast = 0;
  const b = e.target.closest('button');
  if (e.button > 0 || press) return;
  wake();
  press = { id: e.pointerId, ch: b?.dataset.ch, x: e.clientX, y: e.clientY, at: [e.clientX, e.clientY], v: 0, how: '' };
});
function slide(px) {
  if (side.matches) $('tray').scrollTop -= px;
  else $('tray').scrollLeft -= px;
}
addEventListener('pointermove', (e) => {
  if (!press || e.pointerId !== press.id) return;
  if (press.how === 'out') return drag(e);
  // 列に沿った動きと、庭のほうへの動き
  const [dx, dy] = [e.clientX - press.x, e.clientY - press.y];
  const [along, away] = side.matches ? [dy, -dx] : [dx, -dy];
  const box = $('tray').getBoundingClientRect();
  const left = side.matches ? e.clientX < box.left - 6 : e.clientY < box.top - 6;
  if (press.ch && (left || (!press.how && away > 9 && away > Math.abs(along) * 0.4))) {
    press.how = 'out';
    if (full()) return;
    const [x, y] = spot(e);
    carry(g.add(press.ch, x, y), e);
    hold.lift = e.pointerType === 'mouse' ? 0 : 0.7;
    hold.x0 = -99;
    return drag(e);
  }
  if (!press.how && Math.abs(along) > 9) press.how = 'scroll';
  const k = side.matches ? 1 : 0;
  const now = [e.clientX, e.clientY];
  if (press.how === 'scroll') {
    const step = now[k] - press.at[k];
    slide(step);
    press.v = press.v * 0.6 + step * 0.4;
  }
  press.at = now;
});
addEventListener('pointerup', (e) => {
  if (!press || e.pointerId !== press.id) return;
  if (press.how === 'out') letGo(e);
  if (press.how === 'scroll' && !calm) coast = press.v;
  setTimeout(() => (press = null));
});
addEventListener('pointercancel', (e) => {
  if (press && e.pointerId === press.id) {
    if (hold) g.remove(hold.o), (hold = null);
    press = null;
  }
});
$('tray').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b || press?.how) return;
  wake();
  pick(null);
  b.classList.remove('new');
  toss(b.dataset.ch);
});

/* 帯のひとこと */
let riddle = null;
const SHAPES = {
  L: '<rect x="3" y="3" width="15" height="34" /><rect x="22" y="3" width="15" height="34" />',
  T: '<rect x="3" y="3" width="34" height="15" /><rect x="3" y="22" width="34" height="15" />',
  O: '<rect x="3" y="3" width="34" height="34" /><rect x="13" y="13" width="14" height="14" />',
  X: '<rect x="3" y="3" width="24" height="24" /><rect x="13" y="13" width="24" height="24" />',
  3: '<rect x="12" y="3" width="16" height="15" /><rect x="3" y="22" width="15" height="15" /><rect x="22" y="22" width="15" height="15" />',
};
/** なぞ: 「木 ＋ ？」。1つは見せる。もう1つを、下の列か庭からさがす。 */
const sum = (r) => `<span class="sum" aria-hidden="true">${kao(r.a[0])}<i>＋</i><em>？</em></span>`;
const shape = (how) => `<svg class="shape" viewBox="0 0 40 40" aria-hidden="true">${SHAPES[how]}</svg>`;
/** なぞは、だれでも知っている字から。 */
const EASY = '林森出東果杏岩畑炎男';
const WHERE = { L: '横になにをかさねる？', T: '上下になにをかさねる？', O: '中になにを入れる？', X: 'まん中になにをかさねる？', 3: 'なにをかさねる？' };
const HOW = { L: '左と右', T: '上と下', O: '外と内', X: '重なる', 3: '3つ' };
/** いまある字で、作れるのに、まだ見つけていない字。 */
function within() {
  const have = new Set([...unlocked(), ...found]);
  if (have.has('火')) have.add('灰'); // 木を燃やすと、のこる
  return RECIPES.filter((r) => !known(r[0]) && r[0] !== '旦' && (have.has(r[1]) || PAIRS.has(r[1])) && have.has(r[2]));
}
function say(what) {
  const line = $('line');
  if (what === 'full') {
    line.innerHTML = '<p>庭がいっぱい。どれか、しまってください。</p><button data-do="clear">ぜんぶしまう</button>';
    return;
  }
  if (picked) {
    const r = recipeOf(picked.ch);
    const pair = PAIRS.has(picked.ch);
    const text = r ? `<b>${r.yomi}</b><br />${r.say}` : pair ? '<b>もう1つで、字になる</b>' : `<b>${NAMES[picked.ch] ?? ''}</b><br />引っぱって、ほかの字にかさねる`;
    line.innerHTML = `${kao(picked.ch[0])}<p>${text}</p>${apart(picked.ch) || picked.parts ? '<button data-do="split">ばらす</button>' : ''}<button class="quiet" data-do="stash">しまう</button>`;
    return;
  }
  if (first && !found.length) {
    line.innerHTML = g?.things.some((o) => o.ch === '人') ? '<p><b>人が庭におりた。</b><br />歩いて木のとなりに着くと？</p>' : '<p><b>木のとなりに、人をおくと？</b><br />下の「人」を押してみる。</p>';
    return;
  }
  if (!hands) {
    line.innerHTML = '<p><b>つぎはあなたの手で。</b><br />木を引っぱって、もう1本の木にかさねると？</p>';
    return;
  }
  const can = within();
  if (!can.length) {
    line.innerHTML = found.length === TOTAL ? `<p><b>${TOTAL}字、ぜんぶ見つけた。</b><br />あとは、ながめるだけの庭。</p>` : '<p>朝をもう1度見る。日が地面から出るところ。</p>';
    return;
  }
  if (!can.some((r) => r[0] === riddle)) riddle = (can.find((r) => EASY.includes(r[0])) ?? can[Math.floor(Math.random() * can.length)])[0];
  const r = recipeOf(riddle);
  line.innerHTML = `${sum(r)}<p><b>「${r.yomi}」</b><br />${WHERE[r.how]}</p>${can.length > 1 ? '<button class="quiet" data-do="other">べつの字</button>' : ''}`;
}
function pick(o) {
  picked = o;
  if (g) g.kept = o; // 見ている字は、風がはこび出さない
  say();
}
$('line').addEventListener('click', (e) => {
  const what = e.target.closest('button')?.dataset.do;
  if (!what) return;
  wake();
  if (what === 'other') {
    const can = within().filter((r) => r[0] !== riddle);
    riddle = can[Math.floor(Math.random() * can.length)]?.[0] ?? riddle;
    say();
  } else if (what === 'split') split(picked);
  else if (what === 'stash') stash(picked);
  else if (what === 'clear') {
    g.things = [];
    keep();
    say();
  }
});
function split(o) {
  if (!o || g.things.length >= MOST + 2) return;
  const parts = g.split(o);
  if (!parts.length) return;
  play('apart');
  pick(null);
  keep();
}

/* 見つけた字のカード */
const cards = [];
let cardEnd = 0;
function showCard(now) {
  if (now < cardEnd) return;
  const card = $('card');
  if (!cards.length) {
    if (!card.hidden) card.hidden = true;
    return;
  }
  const c = cards.shift();
  card.hidden = true;
  void card.offsetWidth;
  card.className = c.ch ? 'card' : 'card wide';
  if (c.ch) {
    const r = recipeOf(c.ch);
    const from = r.a === '一' || r.b === '一' ? '日がのぼるとき' : [...r.a, r.b].join(' ＋ ');
    card.innerHTML = `<div class="big ${hueOf(c.ch)}">${c.ch}</div><div class="from">${from}<span>${r.yomi}</span></div><p>${r.say}</p>`;
    if (!picked) say();
  } else if (c.more) {
    card.innerHTML = `<p><b>新しい字が来た。</b> ${c.more.join('　')}</p>`;
    play('more');
  } else card.innerHTML = `<p><b>${TOTAL}字、ぜんぶ見つけた。</b><br />庭はこのまま置いておけます。</p>`;
  card.hidden = false;
  cardEnd = now + (c.ch ? (cards.length ? 2600 : 4600) : 2600);
}
$('card').addEventListener('click', () => (cardEnd = 0));
function count() {
  $('count').textContent = found.length;
  $('countOf').textContent = `/${TOTAL}`;
  $('btnBook').setAttribute('aria-label', `字典。${TOTAL}字のうち${found.length}字を見つけた`);
}

/* ---------- 字典 ---------- */
let opened = null;
function book() {
  const can = new Set(within().map((r) => r[0]));
  $('bookCount').textContent = `${found.length} / ${TOTAL}`;
  $('grid').innerHTML = RECIPES.map(([ch, , , how, yomi]) => (known(ch) ? `<button data-ch="${ch}" class="${hueOf(ch)}" aria-label="${ch}（${yomi}）">${ch}</button>` : `<button data-ch="${ch}" class="no" aria-label="まだ見つけていない字">${shape(how)}</button>`)).join('');
  const show = (ch) => {
    opened = ch;
    for (const b of $('grid').children) b.setAttribute('aria-pressed', b.dataset.ch === ch);
    if (!ch) {
      $('entry').innerHTML = `<div><h3>${found.length ? '字を押すと、読みとひとこと。' : 'まだ、1字もない。'}</h3><p>四角はまだ見つけていない字。形はならびかた。</p></div>`;
      return;
    }
    const r = recipeOf(ch);
    $('entry').innerHTML = known(ch)
      ? `<span class="big ${hueOf(ch)}">${ch}</span><div><h3>${r.yomi}</h3><p>${r.say}</p><button data-put="${ch}">庭に出す</button></div>`
      : `${shape(r.how)}<div><h3>${can.has(ch) ? `「${r.yomi}」` : HOW[r.how]}</h3><p>${ch === '旦' ? '日がのぼるのを待つ。' : ch === '炭' && can.has(ch) ? '灰は木を燃やすとできる。' : can.has(ch) ? 'いまある字で作れる。' : 'もとになる字がまだ来ていない。'}</p></div>`;
  };
  show(opened && RECIPES.some((r) => r[0] === opened) ? opened : null);
  $('grid').onclick = (e) => {
    const b = e.target.closest('button');
    if (b) show(b.dataset.ch);
  };
  $('entry').onclick = (e) => {
    const ch = e.target.closest('button')?.dataset.put;
    if (!ch) return;
    close();
    if (app.dataset.screen !== 'play') start();
    toss(ch);
  };
}

/* ---------- 写真 ---------- */
function photo() {
  const c = document.createElement('canvas');
  [c.width, c.height] = [1280, 800];
  const x = c.getContext('2d');
  const k = Math.min(800 / g.h, 1280 / g.w);
  const wide = (1280 - g.w * k) / 2;
  x.translate(wide, 0);
  if (800 / g.h > k) x.translate(0, 0);
  paint(x, { ...g, h: 800 / k, ground: g.ground, shake: 0, light: g.light }, k, { calm: true, wide });
  return c.toDataURL('image/jpeg', 0.86);
}
function snap() {
  pick(null);
  const now = [...new Set(g.things.map((o) => o.ch[0]))].slice(0, 12).join(' ');
  const text = `字の庭で漢字を${found.length}字見つけた。${now ? `\nいまの庭: ${now}` : ''}`;
  let image;
  try {
    image = photo();
    $('photoImg').src = image;
    $('photoImg').alt = `いまの庭。${now}`;
  } catch {
    /* 写真がだめでも、文は出す */
  }
  $('photoText').textContent = `見つけた字 ${found.length} / ${TOTAL}`;
  open('photo');
  try {
    parent.postMessage({ type: 'arcade:result', slug: SLUG, text, ...(image ? { image } : {}) }, location.origin);
  } catch {
    /* 外のページが無いとき */
  }
}

/* ---------- 画面の行き来 ---------- */
let back = null;
function open(id) {
  back = document.activeElement;
  $(id).hidden = false;
  $(id).querySelector('button')?.focus({ preventScroll: true });
}
function close() {
  for (const s of document.querySelectorAll('.sheet')) s.hidden = true;
  back?.focus?.({ preventScroll: true });
  last = 0;
}
function start() {
  app.dataset.screen = 'play';
  count();
  tray(first && !g ? ['人'] : []);
  if (g) say();
  else $('line').innerHTML = '';
  fit();
  begin();
  say();
  last = 0;
  requestAnimationFrame(frame);
}
function title() {
  if (g) keep();
  app.dataset.screen = 'title';
  $('playLabel').textContent = found.length ? 'つづきから' : '庭に出る';
  $('playSub').textContent = found.length ? `見つけた字 ${found.length} / ${TOTAL}` : 'まずは、木と人と日';
  $('goNew').hidden = !found.length;
  $('goNew').textContent = 'はじめから';
}
$('goPlay').onclick = () => (wake(), start());
$('goBook').onclick = $('btnBook').onclick = () => (wake(), book(), open('book'));
$('goHelp').onclick = () => open('help');
$('helpOk').onclick = close;
$('btnHome').onclick = title;
$('btnPhoto').onclick = snap;
$('goNew').onclick = (e) => {
  if (e.target.textContent === 'はじめから') return (e.target.textContent = '字典も空にする？');
  found.length = 0;
  g = null;
  riddle = null;
  first = true;
  hands = false;
  store.set('hands', false);
  store.set('found', []);
  store.set('garden', []);
  title();
};
for (const b of document.querySelectorAll('[data-close]')) b.onclick = close;
let quiet = store.get('quiet', false);
const sound = () => {
  mute(quiet);
  $('btnSound').setAttribute('aria-pressed', !quiet);
};
$('btnSound').onclick = () => {
  quiet = !quiet;
  store.set('quiet', quiet);
  sound();
  wake();
};
sound();

/* キーボード */
let keyHold = null;
const next = (dx, dy) => {
  const from = picked ?? { x: g.w / 2, y: g.h / 2 };
  return g.things
    .filter((o) => o !== picked && !o.fake)
    .map((o) => ({ o, along: (o.x - from.x) * dx + (o.y - from.y) * dy, off: Math.abs((o.x - from.x) * dy) + Math.abs((o.y - from.y) * dx) }))
    .filter((c) => !picked || c.along > 0.05)
    .sort((a, b) => a.along + a.off * 2 - b.along - b.off * 2)[0]?.o;
};
canvas.addEventListener('keydown', (e) => {
  const move = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
  if (move) {
    e.preventDefault();
    if (keyHold) {
      keyHold.x = Math.min(Math.max(keyHold.x + move[0] * 0.4, 0.4), g.w - 0.4);
      keyHold.y = Math.min(Math.max(keyHold.y + move[1] * 0.4, 0.4), g.ground);
    } else pick(next(...move) ?? picked);
  } else if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault();
    wake();
    if (keyHold) {
      const o = keyHold;
      keyHold = null;
      join(o);
      keep();
    } else if (picked) {
      keyHold = picked;
      keyHold.held = true;
      keyHold.until = 0;
    }
  } else if (picked && !keyHold && e.key.toLowerCase() === 'x') split(picked);
  else if (picked && !keyHold && (e.key === 'Delete' || e.key === 'Backspace')) stash(picked);
});
canvas.addEventListener('blur', () => {
  if (keyHold) g.drop(keyHold);
  keyHold = null;
});
$('tray').addEventListener('keydown', (e) => {
  const step = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
  if (!step) return;
  e.preventDefault();
  const all = [...$('tray').children];
  all[(all.indexOf(document.activeElement) + step + all.length) % all.length]?.focus();
});
addEventListener('keydown', (e) => {
  if (e.key === 'Escape') document.querySelector('.sheet:not([hidden])') ? close() : pick(null);
  if (e.key.toLowerCase() === 'm' && !e.metaKey && !e.ctrlKey) $('btnSound').click();
  if ([' ', 'ArrowUp', 'ArrowDown'].includes(e.key) && e.target === document.body) e.preventDefault();
});

new ResizeObserver(fit).observe(canvas);
addEventListener('pagehide', () => g && keep());
document.addEventListener('visibilitychange', () => {
  last = 0;
  if (document.hidden && g) keep();
});
document.fonts.load(`800 60px ${FACE}`, '木').catch(() => {});
title();
// 検査のために
window.kiNoTonari = { get garden() { return g; }, found, start };
