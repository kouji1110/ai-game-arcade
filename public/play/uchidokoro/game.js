import { SIGNS, clean, countFound, countWrong, isDone, lost, total, wayAt } from './signs.js';
import { K, icon, scene } from './draw.js';
import { hush, sfx, sound } from './sound.js';

const $ = (id) => document.getElementById(id);
const app = $('app');
const LOG = 'uchidokoro:kiroku';
const SOUND = 'uchidokoro:oto';
const load = (key) => {
  try {
    return JSON.parse(localStorage.getItem(key));
  } catch {
    return null;
  }
};
const save = (key, v) => {
  try {
    localStorage.setItem(key, JSON.stringify(v));
  } catch {
    /* 覚えられなくても遊べる */
  }
};
let log = clean(load(LOG));
let now = 0;
let put = 0; // いま打ってある点の場所（0 はまだ）
let wide = false; // さいごの1枚に、点をぜんぶ打ったところ
const logOf = (s) => (log[s.id] ??= { found: [], miss: 0, flower: false });

/* ---- 記録 ---- */
function keep() {
  save(LOG, log);
  const n = countFound(log);
  if (n) save('arcade:record:uchidokoro', { label: `読みかた ${n}/${total}`, updatedAt: Date.now() });
}
const flowers = () => SIGNS.filter((s) => log[s.id]?.flower).length;

/* ---- 紙 ---- */
function layPaper() {
  const s = SIGNS[now];
  const n = s.kana.length;
  const w = $('paper').clientWidth;
  if (!w) return;
  // 1行に入らなければ2行。1字は44pxより小さくしない（あいだを指で押すため）
  const rows = (w - 40) / n >= 46 ? 1 : 2;
  const cols = Math.ceil(n / rows);
  const low = window.innerHeight < 520;
  const cell = Math.max(40, Math.min(low ? 46 : 66, Math.floor((w - 40) / cols)));
  $('kana').style.setProperty('--cell', `${cell}px`);
  $('kana').style.width = `${cell * cols}px`;
}
function drawPaper() {
  const s = SIGNS[now];
  const cuts = wide ? s.all.cuts : put ? [put] : [];
  const known = new Set(logOf(s).found.flatMap((i) => s.ways[i].at));
  const focus = document.activeElement?.dataset?.at;
  $('kana').innerHTML = [...s.kana]
    .map((c, i) => {
      const at = i + 1;
      const gap = at < s.kana.length ? `<button class="gap${cuts.includes(at) ? ' is-put' : ''}${known.has(at) ? ' is-known' : ''}" data-at="${at}" aria-label="${s.kana.slice(0, at)}、${s.kana.slice(at)}"><i aria-hidden="true"></i></button>` : '';
      return `<span class="ji"><b aria-hidden="true">${c}</b>${gap}</span>`;
    })
    .join('');
  if (focus) $('kana').querySelector(`[data-at="${focus}"]`)?.focus({ preventScroll: true });
}
function drawCards(fresh = -1) {
  const s = SIGNS[now];
  const found = logOf(s).found;
  $('cards').innerHTML = s.ways
    .map((w, i) => {
      const has = found.includes(i);
      return `<button class="way${has ? ' is-found' : ''}${i === fresh ? ' is-new' : ''}" data-way="${i}" aria-label="${has ? w.read : 'まだ見つけていない読みかた。押すとヒント'}">${icon(w.icon)}</button>`;
    })
    .join('');
  const n = s.ways.length - found.length;
  $('left').innerHTML = n ? `読みかたは、あと<b>${n}</b>つ` : logOf(s).flower ? '1回も迷わず、ぜんぶ読めました' : 'ぜんぶ読めました';
  $('all').hidden = !(s.all && !n);
  $('left').hidden = !$('all').hidden;
  $('next').textContent = now === SIGNS.length - 1 ? 'ほかの貼り紙' : '次の貼り紙';
  $('next').classList.toggle('main', !n && $('all').hidden);
  $('all').classList.toggle('main', !n);
  $('where').innerHTML = `<b>${now + 1}</b>/${SIGNS.length}　${s.from}`;
}
function show(name) {
  $('scene').innerHTML = scene(name);
}
function talk(read, tell, stamp = '') {
  $('read').textContent = read;
  $('tell').textContent = tell;
  $('talk').classList.toggle('is-only', !read);
  const st = $('stamp');
  st.hidden = !stamp;
  st.textContent = stamp;
  st.classList.toggle('is-right', stamp === 'そのつもり');
  if (stamp) {
    st.classList.remove('is-on');
    void st.offsetWidth;
    st.classList.add('is-on');
  }
}
function start(i) {
  now = i;
  put = 0;
  wide = false;
  const s = SIGNS[i];
  app.dataset.screen = 'play';
  document.documentElement.style.setProperty('--wall', s.wall);
  layPaper();
  drawPaper();
  drawCards();
  show('wait');
  talk('', i === 0 && !countFound(log) ? '字と字のあいだを押して「、」を1つ。正しい読みも、へんな読みも、ぜんぶ見つけてください。' : 'どこに打ちますか？');
  // 押したボタンは消えたので、キーボードの人のいる場所を、紙の上に置く
  const here = document.activeElement;
  if (!here || here === document.body || !here.getClientRects().length) $('kana').querySelector('.gap')?.focus({ preventScroll: true });
}

/* ---- 点を打つ ---- */
function hit(at) {
  const s = SIGNS[now];
  const mine = logOf(s);
  const again = put === at && !wide;
  put = at;
  wide = false;
  const i = wayAt(s, at);
  sfx.put();
  drawPaper();
  if (i < 0) {
    const whole = isDone(s, log);
    if (!whole && !again) mine.miss += 1;
    show('lost');
    talk('', lost(s, at));
    setTimeout(() => sfx.lost(), 90);
    keep();
    drawCards();
    return;
  }
  const w = s.ways[i];
  const fresh = !mine.found.includes(i);
  if (fresh) mine.found.push(i);
  if (fresh && isDone(s, log) && mine.miss === 0) mine.flower = true;
  keep();
  show(w.scene);
  talk(w.read, w.say, w.right ? 'そのつもり' : '打ちどころが悪い');
  drawPaper();
  drawCards(fresh ? i : -1);
  const full = fresh && isDone(s, log);
  setTimeout(() => (full ? sfx.done() : w.right ? sfx.right() : sfx.wrong()), 130);
  if (full) send();
}
function hitAll() {
  const s = SIGNS[now];
  if (!s.all) return;
  put = 0;
  wide = true;
  sfx.put();
  drawPaper();
  show('minna');
  talk(s.all.read, '点を3つ打ったら、いままで打ちまちがえたものが、ぜんぶ来ました。', '');
  setTimeout(() => sfx.last(), 200);
  setTimeout(() => {
    if (wide && app.dataset.screen === 'play') ending();
  }, 4200);
}

/* ---- 送る ---- */
async function send() {
  const s = SIGNS[now];
  const wrong = s.ways.filter((w) => !w.right).slice(-1)[0];
  const rest = s.ways.length - 1;
  const text = `「${wrong.read}」\n貼り紙の「${s.kana}」に、点を1つ打ったらこうなりました。\n${rest > 1 ? `ほかに${rest}通り読めます。` : '本当は、ちがう読みかたです。'}あなたなら、どこに打つ？`;
  const msg = { type: 'arcade:result', slug: 'uchidokoro', text };
  try {
    msg.image = await photo(s, wrong);
  } catch {
    /* 絵が作れなくても、文は送れる */
  }
  try {
    parent.postMessage(msg, location.origin);
  } catch {
    /* 1人で開いているとき */
  }
}
/** 1280×800。左に場面、下に点を打った貼り紙 */
async function photo(s, w) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="720" viewBox="0 0 360 240"><style>text{font-family:'Yu Mincho','Hiragino Mincho ProN',serif;font-weight:700}</style>${scene(w.scene)}</svg>`;
  const img = new Image();
  img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  await img.decode();
  const c = Object.assign(document.createElement('canvas'), { width: 1280, height: 800 });
  const g = c.getContext('2d');
  g.fillStyle = s.wall;
  g.fillRect(0, 0, 1280, 800);
  g.drawImage(img, 178, 0, 924, 616);
  g.fillStyle = s.wall;
  g.fillRect(0, 560, 1280, 240);
  g.fillStyle = '#f8f0dd';
  g.strokeStyle = K;
  g.lineWidth = 8;
  g.beginPath();
  g.rect(60, 584, 1160, 172);
  g.fill();
  g.stroke();
  const at = w.at[0];
  const t = `${s.kana.slice(0, at)}、${s.kana.slice(at)}`;
  const z = Math.min(104, 1080 / [...t].length);
  g.font = `400 ${z}px Fude, serif`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillStyle = K;
  g.fillText(t, 640, 672);
  return c.toDataURL('image/jpeg', 0.86);
}

/* ---- えらぶ・遊び方・おわり ---- */
let back = null;
function open(html) {
  back = document.activeElement;
  $('card').innerHTML = html;
  $('over').hidden = false;
  $('card').scrollTop = 0;
  $('card').querySelector('button')?.focus({ preventScroll: true });
}
function close() {
  $('over').hidden = true;
  if (back?.isConnected) back.focus({ preventScroll: true });
}
function list() {
  open(`<header><h2 id="cardTitle">貼り紙をえらぶ</h2><button class="btn" data-do="close">とじる</button></header><div class="signs">${SIGNS.map((s, i) => {
    const r = log[s.id];
    const n = r?.found.length ?? 0;
    return `<button class="sign" data-sign="${i}" style="--wall:${s.wall}"><b>${s.kana}</b><span>${r?.flower ? '迷わず ' : ''}${n}/${s.ways.length}</span></button>`;
  }).join('')}</div>`);
}
function help() {
  open(`<header><h2 id="cardTitle">遊び方</h2><button class="btn" data-do="close">とじる</button></header>
<p>町の貼り紙には、点（、）がありません。字と字のあいだを押して、1つだけ打ちます。</p>
<p>打った所で、町に起きることが変わります。何回でも打ちなおせます。</p>
<p>下のカードの影は、まだ見つけていない読みかたです。押すとヒントが出ます。読めない所に1回も打たずにぜんぶ見つけると「迷わず」のしるしが付きます。</p>
<p>キーボード: ← → で場所、スペースで打つ、N で次の貼り紙、Esc でもどる</p>`);
}
function ending() {
  const f = flowers();
  open(`<header><h2 id="cardTitle">点は、これで足りました</h2></header><svg class="end" viewBox="0 0 360 240" aria-hidden="true">${scene('minna')}</svg>
<p>読みかたは${countFound(log)}/${total}。そのうち${countWrong(log)}は、打ちどころが悪かったものです。${f ? `迷わず読めた貼り紙は${f}枚。` : ''}</p>
<p>貼り紙屋さんから: 「次からは、点も書いてもらいます」。</p>
<div class="row"><button class="btn main" data-do="list">貼り紙をえらぶ</button><button class="btn" data-do="title">はじめの画面へ</button></div>`);
}
function title() {
  app.dataset.screen = 'title';
  $('over').hidden = true;
  const n = countFound(log);
  $('goNote').textContent = n === total ? 'もう1度、はじめから' : n ? 'つづきから' : '貼り紙は13枚';
  $('listNote').textContent = n ? `読みかた ${n}/${total}` : '';
}
const firstLeft = () => {
  const i = SIGNS.findIndex((s) => !isDone(s, log));
  return i < 0 ? 0 : i;
};

/* ---- 操作 ---- */
$('kana').addEventListener('click', (e) => {
  const b = e.target.closest('.gap');
  if (b) hit(Number(b.dataset.at));
});
$('cards').addEventListener('click', (e) => {
  const b = e.target.closest('.way');
  if (!b) return;
  const w = SIGNS[now].ways[Number(b.dataset.way)];
  if (logOf(SIGNS[now]).found.includes(Number(b.dataset.way))) hit(w.at[0]);
  else talk('', `ヒント: ${w.hint}`);
});
$('next').addEventListener('click', () => (now === SIGNS.length - 1 ? list() : start(now + 1)));
$('all').addEventListener('click', hitAll);
$('go').addEventListener('click', () => (sfx.wake(), start(firstLeft())));
$('goList').addEventListener('click', list);
$('goHelp').addEventListener('click', help);
$('home').addEventListener('click', title);
$('over').addEventListener('click', (e) => {
  if (e.target === $('over')) return close();
  const b = e.target.closest('button');
  if (!b) return;
  if (b.dataset.sign) {
    close();
    start(Number(b.dataset.sign));
  } else if (b.dataset.do === 'close') close();
  else if (b.dataset.do === 'list') (close(), list());
  else if (b.dataset.do === 'title') title();
});
function setSound(on) {
  hush(!on);
  save(SOUND, on);
  $('sound').setAttribute('aria-pressed', String(on));
  $('titleSound').setAttribute('aria-pressed', String(on));
  $('titleSound').textContent = on ? '音 入' : '音 切';
}
$('sound').addEventListener('click', () => setSound(!sound.on));
$('titleSound').addEventListener('click', () => setSound(!sound.on));
addEventListener('keydown', (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  if (e.key === 'Escape') {
    if (!$('over').hidden) close();
    else if (app.dataset.screen === 'play') title();
    return;
  }
  if (e.key === 'm' || e.key === 'M') return setSound(!sound.on);
  if (!$('over').hidden || app.dataset.screen !== 'play') return;
  const step = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }[e.key];
  if (step) {
    e.preventDefault();
    const gaps = [...$('kana').querySelectorAll('.gap')];
    const i = gaps.indexOf(document.activeElement);
    gaps[i < 0 ? (step > 0 ? 0 : gaps.length - 1) : (i + step + gaps.length) % gaps.length].focus({ preventScroll: true });
  } else if (e.key === 'n' || e.key === 'N') $('next').click();
});
addEventListener('resize', layPaper);
setSound(load(SOUND) !== false);
title();
