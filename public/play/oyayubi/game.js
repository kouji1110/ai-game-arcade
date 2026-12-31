/* 親指で犯人が見えない: 画面と進みかた。本は books.js、めくる・気づくは logic.js、顔と親指は faces.js */
import { ADS, COLS, DAYS, live, under } from './books.js';
import { RED, INK, PAPER, TINT, face, pose, thumb } from './faces.js';
import { dozing, gotUnder, hurry, long, look, nap, pageOf, peeked, start, step, thumbOf, tick, words } from './logic.js';
import { hush, run, sfx, sound } from './sound.js';

const SLUG = 'oyayubi';
const $ = (id) => document.getElementById(id);
const app = $('app');
const desk = $('desk');
const book = $('book');
const far = desk.querySelector('.far');
const near = desk.querySelector('.near');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const load = (k) => {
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
    /* 覚えられない所では、覚えない */
  }
};
const was = load(`${SLUG}:kiroku`) ?? {};
/** 朝ごと { hit, under, caught, secs }。hit は一度でも当てたか */
const save = { days: {}, slow: was.slow === true, line: Number.isInteger(was.line) ? was.line : null };
for (const d of DAYS) {
  const v = was.days?.[d.id];
  if (v && typeof v === 'object') save.days[d.id] = { hit: v.hit === true, under: Number(v.under) || 0, caught: Number(v.caught) || 0, secs: Math.min(9000, Number(v.secs) || 0), key: v.key === true };
}
sound.on = load(`${SLUG}:muted`) !== true;
const MYS = DAYS.filter((d) => d.ask);
function keep() {
  write(`${SLUG}:kiroku`, save);
  const n = MYS.filter((d) => save.days[d.id]?.hit).length;
  if (Object.keys(save.days).length) write(`arcade:record:${SLUG}`, { label: `犯人を当てた朝 ${n}/${MYS.length}`, updatedAt: Date.now() });
}

/* ---- いまの朝 ---- */
let s = null;
let no = 0;
let mode = 'title';
/** 目の先。行と字の数で */
const eye = { x: 3, y: 6, tx: 3, ty: 6 };
let holding = false;
let key = false;
let shown = '';
let note = { text: '', until: 0 };
let away = 0;
let wasLooking = false;
let warned = false;
let mem = 0;
let timers = [];
const later = (f, ms) => timers.push(setTimeout(f, ms));
const before = () => DAYS.slice(0, no).reduce((n, d) => n + (save.days[d.id]?.secs ?? 0), 0);
/** のぞいたことのある朝から、ひらいている */
const open = (i) => i === 0 || Boolean(save.days[DAYS[i - 1].id]) || Boolean(save.days[DAYS[i].id]);

function size() {
  const w = app.clientWidth;
  const h = app.clientHeight;
  const side = h < 480 && w > h;
  $('play').classList.toggle('side', side);
  if (side) {
    app.style.setProperty('--f', `${((h - 46) / 19.4).toFixed(2)}px`);
    return;
  }
  const band = Math.max(92, Math.min(230, h * 0.19));
  app.style.setProperty('--face', `${band}px`);
  const foot = $('foot').offsetHeight || 86;
  const room = h - 46 - band - foot - (w >= 700 ? 44 : 38);
  app.style.setProperty('--f', `${Math.max(13, Math.min((w - 22) / 16.9, (room - 8) / 18.4, 34)).toFixed(2)}px`);
}
const tint = (id) => {
  app.style.setProperty('--ground', TINT[id].ground);
  app.style.setProperty('--skin', id === 'thu' ? TINT.thu.skin : TINT[id].skin);
  app.style.setProperty('--say', id === 'tue' ? INK : '#fff');
};

/** 行をならべる。mark(c, r) は、その字の印 */
function set(el, cols, mark) {
  el.innerHTML = cols
    .map((line, c) => `<i style="right:${(1.15 + c * 1.75).toFixed(2)}em">${mark ? [...line].map((ch, r) => `<u class="${mark(c, r)}">${ch}</u>`).join('') : line}</i>`)
    .join('');
}
function paint(force = false) {
  const cols = words(s, before(), Math.round(eye.x));
  const k = cols.join('/');
  if (!force && k === shown) return;
  shown = k;
  set(far, cols);
  set(near, cols);
  $('no').textContent = pageOf(s).no;
}
function putThumb() {
  // どけた親指は、本のふちへ
  const [c, r] = s.show ? [7.6, 13.5] : thumbOf(s);
  $('thumb').style.transform = `translate(${(16.4 - 1.15 - 0.875 - c * 1.75).toFixed(2)}em, ${(1.5 + r - 0.12).toFixed(2)}em) rotate(${(3 - c) * 1.4}deg)`;
}
const stops = () => {
  $('stops').innerHTML = s.day.order.map(() => '<li></li>').join('') + '<li></li>';
};
function tell(text, ms = 2600, loud = false) {
  note = { text, until: performance.now() + ms };
  $('say').innerHTML = loud ? `<b>${text}</b>` : `<span>${text}</span>`;
}

function ride(i) {
  timers.forEach(clearTimeout);
  timers = [];
  no = i;
  const day = DAYS[i];
  s = start(day, save.slow);
  mode = 'read';
  told = {};
  holding = key = false;
  away = 0;
  shown = '';
  app.dataset.screen = 'play';
  $('over').hidden = true;
  $('mado').hidden = true;
  $('mado').innerHTML = '';
  desk.className = '';
  tint(day.id);
  $('where').textContent = `${day.name}の朝`;
  $('face').innerHTML = face(day.id);
  $('thumb').innerHTML = thumb(day.id);
  stops();
  ad(i);
  size();
  paint(true);
  putThumb();
  eye.x = eye.tx = 1.2;
  eye.y = eye.ty = 4;
  note = { text: '', until: 0 };
  $('say').innerHTML = `<span>${day.hello}</span>`;
  s.idle = true;
  desk.focus({ preventScroll: true });
}
/** 下の帯は、いつも同じ「押して読む」。広告は、読んでいないあいだ、案内のところに出る */
let poster = '';
function ad(n) {
  const [a, b] = ADS[n % ADS.length];
  poster = `<em>${a}　<small>${b}</small></em>`;
  if (!$('foot').querySelector('.next')) $('foot').innerHTML = '<div class="strip"><p class="ad">ここを押しているあいだ<small>となりの人の本を、横目で読める</small></p><button class="next" data-next="1" disabled>つぎの<br />ページへ</button></div>';
}

/* ---- となりの人の目 ---- */
const now = { x: 0.2, y: 0.8, o: 0.45, b: 0, c: 0 };
function eyes(dt) {
  const day = s.day.id;
  let to;
  const p = Math.min(1, s.sus);
  const scan = Math.sin(performance.now() / 700);
  if (mode === 'child') to = { x: 0.5, y: kid.up ? 0.15 : 0.55, o: kid.up ? 1 : 0.86, b: kid.up ? 1 : 0, c: 0 };
  else if (s.show && mode === 'read') to = { x: -0.5, y: 0.2, o: 1, b: 1, c: 0 };
  else if (away > 0) to = { x: 0, y: 0, o: 1, b: 1, c: 0 };
  else if (mode === 'read' && nap(s) === 'stir') to = { x: 0, y: 0.6, o: 0.16 + 0.12 * Math.sin(performance.now() / 45), b: 1.6, c: 0.6 };
  else if (dozing(s) && mode === 'read') to = { x: 0, y: 1, o: 0, b: -0.3, c: 0 };
  else if (mode === 'read' && nap(s) === 'droop') to = { x: 0, y: 1, o: 0.2, b: -0.2, c: 0 };
  else to = { x: 0.35 + scan * 0.18 - p * 1.35, y: 0.85 - p * 0.35, o: 0.46 + p * 0.12 + Math.max(0, p - 0.7) * 1.4, b: Math.max(0, p - 0.7) * 3, c: p > 0.25 ? p : 0 };
  if (mode === 'read' && step(s).p === 4 && day === 'tue') to.b = 0.6;
  const k = calm ? 1 : 1 - Math.exp(-dt * (away > 0 ? 22 : 9));
  for (const q in now) now[q] += (to[q] - now[q]) * k;
  const svg = $('face').firstElementChild;
  if (svg?.dataset.who) pose(svg, svg.dataset.who, now);
}

/* ---- 1こまずつ ---- */
let last = 0;
let beat = 0;
let joint = 0;
function frame(t) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (t - last) / 1000 || 0);
  last = t;
  if (mode === 'title' || !s) return;
  if ($('over').hidden === false) return;
  joint += dt;
  if (joint > 1.9 && (mode === 'read' ? !s.idle : mode === 'mado')) {
    joint = 0;
    sfx.joint();
  }
  if (mode === 'read') {
    const looking = (holding || key) && away <= 0;
    if (looking && s.idle) {
      s.idle = false;
      run(true);
      tell(no === 0 ? '見つかる前に、指をはなす' : (s.day.order[0].say ?? ''), 3600);
    }
    eye.x += (eye.tx - eye.x) * Math.min(1, dt * 16);
    eye.y += (eye.ty - eye.y) * Math.min(1, dt * 16);
    if (!s.idle) {
      for (const e of tick(s, dt, looking)) happen(e);
      if (mode !== 'read') return;
    }
    // もうすぐ気づかれる
    const near1 = looking && s.sus > 0.74 && !s.show && !s.day.kind && !nap(s);
    if (near1 && !warned) tell('……？', 1500, true);
    warned = near1;
    if (looking && s.hide <= 0) {
      look(s);
    }
    if (looking && !wasLooking) beat += 1;
    if (!looking && wasLooking) ad(beat + no);
    wasLooking = looking;
    away = Math.max(0, away - dt);
    desk.classList.toggle('look', looking && s.hide <= 0);
    desk.classList.toggle('away', s.hide > 0);
    desk.classList.toggle('nod', dozing(s));
    desk.classList.toggle('stir', nap(s) === 'stir');
    const nx = $('foot').querySelector('.next');
    if (nx) {
      nx.disabled = s.idle || s.hide > 0 || Boolean(step(s).count) || !s.seen[step(s).p].size;
      const say = step(s).count ? 'まだ<br />めくらない' : s.at === s.day.order.length - 1 ? 'つぎの<br />駅へ' : 'つぎの<br />ページへ';
      if (nx.dataset.say !== say) nx.innerHTML = nx.dataset.say = say;
      nx.classList.toggle('ready', !nx.disabled && gotUnder(s));
    }
    const bars = $('stops').children;
    s.day.order.forEach((_, i) => bars[i]?.style.setProperty('--k', i < s.at ? 1 : i === s.at ? Math.min(1, s.t / long(s)) : 0));
    paint();
    if (note.text && t > note.until) note.text = '';
    if (!note.text && !s.idle) {
      const now = looking ? '' : poster;
      if ($('say').dataset.ad !== now) $('say').innerHTML = now;
      $('say').dataset.ad = now;
    } else $('say').dataset.ad = '-';
    if (!calm && !s.hide && !dozing(s)) book.style.rotate = `${(Math.sin(t / 900) * 0.45).toFixed(2)}deg`;
  }
  eyes(dt);
}
let told = {};
function happen(e) {
  if (e === 'shift') {
    putThumb();
    sfx.shift();
    if (!s.day.sleepy && (told.shift = (told.shift ?? 0) + 1) < 3) tell(told.shift === 1 ? 'じっと見ていたら、親指がどいた！' : '持ちなおした。親指がどいた！', 2800);
  } else if (e === 'back') putThumb();
  else if (e === 'ease') {
    putThumb();
    sfx.shift();
    if ((told.ease = (told.ease ?? 0) + 1) < 3) tell('見ていないと思って、親指をどけた', 2600);
  } else if (e === 'ask') tell('見ているあいだは、どけてくれない。指をはなすと……？', 3200);
  else if (e === 'cover') {
    putThumb();
    sfx.shift();
    if ((told.cover = (told.cover ?? 0) + 1) < 3) tell('この人は、じっと見ると親指でかくす', 2600);
  }
  else if (e === 'caught') {
    away = 1.5;
    putThumb();
    holding = key = false;
    sfx.cough();
    tell(step(s).count ? '目が合った！' : s.woke ? '目をさまして、目が合った！' : '目が合った！　ページをめくられた', 2400, true);
  } else if (e === 'show') {
    sfx.shift();
    putThumb();
    tell(s.caught === 1 ? '目が合った。……親指をどけて、見せてくれた！' : 'また見せてくれた', 3600, true);
  } else if (e === 'nod') {
    sfx.nod();
    if ((told.nod = (told.nod ?? 0) + 1) < 3) tell(told.nod === 1 ? 'うとうとして、親指がすべり落ちた！' : 'また、ねむった', 2600);
  } else if (e === 'stir') {
    sfx.snort();
    tell(told.stir ? '……ふがっ' : '……ふがっ　おきそう！', 1100, true);
    told.stir = 1;
  } else if (e === 'meet') {
    away = 1.6;
    if (s.met) {
      sfx.cough();
      tell('目が合った！', 2400, true);
    } else tell('……見ていない。広告を見ている。', 2600);
  } else if (e === 'turn') {
    sfx.turn();
    shown = '';
    putThumb();
    paint(true);
    desk.classList.remove('flip');
    void desk.offsetWidth;
    desk.classList.add('flip');
    if (away <= 0) {
      note = { text: '', until: 0 };
      $('say').innerHTML = '';
      if (step(s).say) tell(step(s).say, 3600);
      else if (no === 0 && !told.shift) tell('見つづけると、本を持ちなおす。親指がどくのは、そのときだけ', 5000);
    }
  } else if (e === 'station') arrive();
}

/* ---- 駅に着く ---- */
function arrive() {
  mode = 'ask';
  holding = key = false;
  run(false);
  sfx.bell();
  desk.className = 'open';
  book.style.rotate = '';
  const bars = $('stops').children;
  for (const b of bars) b.style.setProperty('--k', 1);
  if (!s.day.ask) return write1();
  away = 0;
  s.sus = 0;
  s.show = false;
  mem = 0;
  guess = null;
  recall();
}
/** 答えた名前。決めたあとは、決め手の行をさがす */
let guess = null;
let line = -1;
/** 思い出す: 見えた字だけのページ */
function recall() {
  const o = s.day.order;
  const i = o[mem].p;
  const p = s.day.pages[i];
  set(near, live(p.cols), (c, r) => (s.seen[i].has(c * 100 + r) ? '' : 'no'));
  $('no').textContent = p.no;
  $('foot').innerHTML = `<div class="turner"><button data-go="1" ${mem === o.length - 1 ? 'disabled' : ''}>← つぎ</button><span>読んだ順に ${mem + 1}／${o.length}</span><button data-go="-1" ${mem === 0 ? 'disabled' : ''}>まえ →</button></div>${guess ? '<div class="picks one"><button class="pick main" data-key="1" disabled>決め手は、この行</button><button class="pick" data-back="1">犯人をえらびなおす</button></div>' : `<div class="picks">${s.day.picks.map((n) => `<button class="pick" data-pick="${n}">${n}</button>`).join('')}</div>`}`;
  $('say').innerHTML = guess ? `<b>「${guess}」だと分かる1行を押す</b>` : `<b>${s.day.ask}</b>`;
  line = -1;
  size();
}
$('foot').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.dataset.go) {
    mem = Math.max(0, Math.min(s.day.order.length - 1, mem + Number(b.dataset.go)));
    sfx.turn();
    recall();
    const again = $('foot').querySelector(`[data-go="${b.dataset.go}"]`);
    (again.disabled ? $('foot').querySelector('[data-go]:not(:disabled)') : again)?.focus({ preventScroll: true });
  } else if (b.dataset.pick) {
    guess = b.dataset.pick;
    mode = 'key';
    sfx.pick();
    desk.classList.add('key');
    recall();
    desk.focus({ preventScroll: true });
  } else if (b.dataset.back) {
    guess = null;
    mode = 'ask';
    sfx.pick();
    desk.classList.remove('key');
    recall();
  } else if (b.dataset.key && line >= 0) answer(guess, [s.day.order[mem].p, line]);
  else if (b.dataset.next) {
    sfx.pick();
    hurry(s);
  } else if (b.dataset.line) ink(Number(b.dataset.line));
  else if (b.dataset.lend) lend();
});

/** 決め手の行に印をつける */
function mark(c) {
  const n = near.children.length;
  line = Math.max(0, Math.min(n - 1, c));
  [...near.children].forEach((el, i) => el.classList.toggle('sel', i === line));
  $('foot').querySelector('[data-key]').disabled = false;
}

/** ホームの人が窓ごしに、さいごのページを見せてくれる */
function answer(name, why) {
  mode = 'mado';
  desk.classList.remove('key');
  const ok = name === s.day.hit;
  s.why = why;
  s.key = ok && s.day.key.some(([p, c]) => p === why[0] && c === why[1]);
  const p = peeked(s.day, s.seen);
  const old = save.days[s.day.id];
  save.days[s.day.id] = { hit: ok || old?.hit === true, under: Math.max(p.got, old?.under ?? 0), caught: s.caught, secs: Math.round(s.secs), key: s.key || old?.key === true };
  keep();
  sfx.pick();
  const m = $('mado');
  const t = TINT[s.day.id];
  m.innerHTML = `<p>「${name}」だと思う。……あれ？<br />${s.day.kind ? '降りたあの子が、' : ''}ホームからさいごのページを見せている。</p><div id="glass"><div id="home2"><svg viewBox="0 0 400 600" preserveAspectRatio="xMidYMid slice" style="overflow:visible" aria-hidden="true"><rect x="-2000" y="470" width="4400" height="200" fill="${INK}" opacity=".5"/><rect x="-2000" y="470" width="4400" height="12" fill="#ffd84a"/><rect x="-190" y="-60" width="44" height="540" fill="${t.skin}"/><rect x="560" y="-60" width="44" height="540" fill="${t.skin}"/><rect x="1100" y="-60" width="44" height="540" fill="${t.skin}"/></svg><div class="sheet"><div class="page"></div><div style="position:absolute;left:3.2em;top:16.1em">${thumb(s.day.id).replace('<svg', '<svg style="left:-3em;top:-.2em;overflow:visible"')}</div><div style="position:absolute;right:3.2em;top:16.1em">${thumb(s.day.id).replace('<svg', '<svg style="left:-3em;top:-.2em;overflow:visible"')}</div></div></div></div><div id="foot2" style="flex:none;height:76px;display:grid;place-items:center"></div>`;
  set(m.querySelector('.page'), s.day.last.cols);
  m.hidden = false;
  const go = () => result(ok, p, name);
  later(() => {
    run(true);
    const home = m.querySelector('#home2');
    if (!calm && home.animate) home.animate([{ transform: 'none' }, { transform: 'translateX(-190%)' }], { duration: 7000, delay: 2600, easing: 'cubic-bezier(.7,0,.9,.6)', fill: 'forwards' });
    const b = document.createElement('button');
    b.className = 'pick main';
    b.style.minWidth = '200px';
    b.textContent = '答えあわせ';
    b.onclick = () => (timers.forEach(clearTimeout), go());
    m.querySelector('#foot2').append(b);
  }, 1200);
  later(go, calm ? 14000 : 9400);
}
/** 決め手の行。親指の下だった字は赤く */
const keyLine = (day) => {
  const [p, c] = s.key ? s.why : day.key[0];
  return [...day.pages[p].cols[c]].map((ch, r) => (under(day.pages[p].a, c, r) ? `<u>${ch}</u>` : ch)).join('');
};
function result(ok, p, name) {
  if (mode !== 'mado') return;
  mode = 'done';
  run(false);
  ok ? sfx.hit() : sfx.miss();
  const day = s.day;
  const next = DAYS[no + 1];
  card(`<h2 id="cardTitle" class="big">${ok ? (s.key ? '当たり' : '犯人は当たり') : 'はずれ'}</h2><p>${day.ask.replace('？', '')}……答えは「${day.hit}」${ok ? '' : `（「${name}」とこたえた）`}</p>
${ok ? `<p class="why">${s.key ? '決め手も当たり' : '決め手は、ちがう行でした。正しくは'}<b>${keyLine(day)}</b></p>` : ''}${day.clue.map((c) => `<p>${c}</p>`).join('')}${day.kind ? `<p>${s.caught ? 'きのう本をかたむけてあげた子です。目が合うと、親指をどけてくれました。' : 'いちども目を合わせませんでした。この子は、目が合うと親指をどけて見せてくれます。'}</p>` : ''}
<div class="nums"><span>親指の下を読めた <b>${p.got}</b>／${p.all}</span><span>目が合った <b>${s.caught}</b>回</span></div>
${next ? `<div class="row"><button class="btn main" data-do="next">${next.name}の朝へ<small>${next.who}</small></button></div>` : '<div class="row"><button class="btn main" data-do="days">朝をえらぶ</button></div>'}<div class="row two"><button class="btn soft" data-do="pages">本を見る</button><button class="btn soft" data-do="again">もう一度のぞく</button></div>`);
  send(`電車で、となりの人の推理小説をのぞき見。かんじんな所が、いつも親指の下。\n${ok ? (s.key ? 'それでも、犯人も決め手も当てた。' : 'それでも、犯人を当てた。') : `「${name}」が犯人だと思ったら、ちがった。`}${s.caught ? `${s.caught}回、目が合った。` : ''}`, `${day.name}の朝　${ok ? (s.key ? '犯人も決め手も当てた' : '犯人を当てた') : '犯人を外した'}`, p.got ? `親指の下 ${p.got}／${p.all}　目が合った ${s.caught}回` : 'かんじんな所が、いつも親指の下');
}
/** 答えのあとは、親指の下も読める */
function pages(at = 0) {
  mode = 'pages';
  $('over').hidden = true;
  $('mado').hidden = true;
  desk.className = 'open';
  const list = [...s.day.pages, s.day.last].sort((a, b) => a.no - b.no);
  mem = Math.max(0, Math.min(list.length - 1, at));
  const p = list[mem];
  set(near, p.cols, (c, r) => (p.a && Math.abs(c - p.a[0]) < 0.72 && r >= p.a[1] ? 'up' : ''));
  $('no').textContent = p.no;
  $('say').innerHTML = p.a ? '<span>赤い所が、親指の下にあった字</span>' : '<span>さいごのページ</span>';
  $('foot').innerHTML = `<div class="turner"><button data-turn="1" ${mem === list.length - 1 ? 'disabled' : ''}>← つぎ</button><span>${mem + 1}／${list.length}</span><button data-turn="-1" ${mem === 0 ? 'disabled' : ''}>まえ →</button></div><div class="picks one"><button class="pick main" data-close="1">とじる</button></div>`;
  $('foot').querySelectorAll('[data-turn]').forEach((b) => (b.onclick = () => (sfx.turn(), pages(mem + Number(b.dataset.turn)))));
  $('foot').querySelector('[data-close]').onclick = () => (($('over').hidden = false), (mode = 'done'));
  size();
}

/* ---- 木曜の終わり ---- */
const kid = { up: false };
/** 降りたあとの、だれもいない席と窓 */
const SEAT = `<svg viewBox="0 0 400 150" preserveAspectRatio="xMidYMid slice"><path d="M-700 84Q-300 30 0 76T500 60 1100 80V200H-700Z" fill="#6f98a3"/><path d="M-700 104H1100V200H-700Z" fill="${INK}"/><path d="M92 170V98Q92 80 112 80H288Q308 80 308 98V170Z" fill="${RED}" stroke="${INK}" stroke-width="5"/><path d="M200 82V170" stroke="${INK}" stroke-width="3"/><path d="M140 -20V28M260 -20V28" stroke="${INK}" stroke-width="5"/><circle cx="140" cy="42" r="13" fill="none" stroke="${INK}" stroke-width="6"/><circle cx="260" cy="42" r="13" fill="none" stroke="${INK}" stroke-width="6"/></svg>`;
function write1() {
  mode = 'write';
  save.days.thu = { hit: false, under: 0, caught: s.caught, secs: Math.round(s.secs) };
  keep();
  $('face').innerHTML = SEAT;
  app.style.setProperty('--skin', '#8fb3bd');
  desk.classList.add('mine');
  set(near, ['']);
  $('no').textContent = '6';
  $('say').innerHTML = '<span>となりの人は、本をわたして降りていった。</span>';
  $('foot').innerHTML = `<div class="picks one">${s.day.lines.map((l, i) => `<button class="pick" data-line="${i}">${l}</button>`).join('')}</div>`;
  size();
}
function ink(i) {
  if (mode !== 'write') return;
  mode = 'ink';
  save.line = i;
  keep();
  $('foot').innerHTML = '';
  $('say').innerHTML = '';
  const line = [...s.day.lines[i]];
  line.forEach((_, n) => later(() => (sfx.pen(), set(near, ['', '', '', line.slice(0, n + 1).join('')])), 500 + n * 170));
  later(() => {
    mode = 'child';
    kid.up = false;
    app.style.setProperty('--skin', TINT.fri.ground);
    app.style.setProperty('--ground', TINT.fri.ground);
    $('face').innerHTML = face('fri');
    if (!calm) $('face').firstElementChild.animate([{ transform: 'translateY(100%)' }, { transform: 'none' }], { duration: 900, easing: 'ease-out' });
    $('say').innerHTML = '<span>反対どなりの子が、この本を見ている。</span>';
    $('foot').innerHTML = '<div class="picks one"><button class="pick main" data-lend="1">本を少しかたむける</button></div>';
    run(true);
  }, 500 + line.length * 170 + 900);
}
function lend() {
  if (kid.up) return;
  kid.up = true;
  desk.classList.add('lend');
  sfx.shift();
  $('say').innerHTML = '<span>……！</span>';
  $('foot').innerHTML = '';
  later(() => {
    mode = 'done';
    run(false);
    sfx.hit();
    const secs = DAYS.reduce((n, d) => n + (save.days[d.id]?.secs ?? 0), 0);
    // 木曜までのぶん。金曜は、まだ来ていない
    const till = MYS.filter((d) => DAYS.indexOf(d) < no);
    const hit = till.filter((d) => save.days[d.id]?.hit).length;
    const got = till.reduce((n, d) => n + (save.days[d.id]?.under ?? 0), 0);
    const all = till.reduce((n, d) => n + peeked(d, d.pages.map(() => new Set())).all, 0);
    card(`<h2 id="cardTitle">木曜はおわり</h2><p>木曜までに、となりの本を ${secs}秒のぞきました。</p><div class="nums"><span>犯人を当てた <b>${hit}</b>／${till.length}</span><span>親指の下を読めた <b>${got}</b>／${all}</span></div><p>${got < all ? '親指の下に、まだ読んでいない言葉があります。' : '親指の下の言葉を、ぜんぶ読みました。'}</p><div class="row"><button class="btn main" data-do="next">金曜の朝へ<small>${DAYS[no + 1].who}</small></button></div><div class="row two"><button class="btn soft" data-do="again">もう一度</button><button class="btn soft" data-do="days">朝をえらぶ</button></div>`);
    send(`「親指で犯人が見えない」月曜からずっと、となりの本を${secs}秒のぞいた\n犯人を当てた ${hit}/${till.length}・親指の下 ${got}/${all}`, `となりの本を ${secs}秒のぞいた`, `犯人を当てた ${hit}／${till.length}　親指の下 ${got}／${all}`);
  }, 2600);
}

/* ---- 紙 ---- */
function card(html) {
  $('card').innerHTML = html;
  $('over').hidden = false;
  $('card').scrollTop = 0;
  $('card').querySelector('.main')?.focus({ preventScroll: true });
}
$('card').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  sfx.pick();
  const d = b.dataset;
  if (d.do === 'next') ride(no + 1);
  else if (d.do === 'again') ride(no);
  else if (d.do === 'pages') pages();
  else if (d.do === 'days') days();
  else if (d.day) ride(Number(d.day));
  else if (d.do === 'slow') {
    save.slow = !save.slow;
    write(`${SLUG}:kiroku`, save);
    b.textContent = slowText();
  } else if (d.do === 'close') home();
});
const slowText = () => `読む速さ：${save.slow ? 'ゆっくり' : 'ふつう'}`;
function days() {
  const rows = DAYS.map((d, i) => {
    const v = save.days[d.id];
    const o = open(i);
    return `<button class="btn ${v ? 'soft' : o ? 'main' : 'soft'}" data-day="${i}" ${o ? '' : 'disabled style="opacity:.4"'}>${d.name}の朝<small>${o ? (v ? (d.ask ? `『${d.book}』${v.hit ? (v.key ? '決め手も当たり' : '当たり') : 'はずれ'}・親指の下 ${v.under}` : '読みおわった') : d.who) : 'まだ来ていない'}</small></button>`;
  }).join('');
  card(`<h2 id="cardTitle">どの朝に乗る？</h2><div class="row">${rows}</div><div class="row two"><button class="btn soft" data-do="slow">${slowText()}</button><button class="btn" data-do="close">とじる</button></div>`);
}
function help() {
  card(`<h2 id="cardTitle">遊び方</h2><p>下の帯か本を押しているあいだだけ、横目で読めます。</p><p>見つづけると、となりの人が気づきはじめます。目が合うと、ページをめくられます。その前にはなして、広告を見るふり。</p><p>気づかれかけると、本を持ちなおします。<b>親指がどくのは、そのときだけ</b>です。</p><p>ただし、となりの人は毎朝ちがいます。じっと見るとかくす人も、見ていても動かない人もいます。</p><p>駅に着いたら、犯人と、決め手になった1行を当ててください。</p><p>キーボード：スペースを押しているあいだ見る、N でつぎのページ</p><div class="row two"><button class="btn soft" data-do="slow">${slowText()}</button><button class="btn main" data-do="close">とじる</button></div>`);
}
function home() {
  timers.forEach(clearTimeout);
  timers = [];
  run(false);
  mode = 'title';
  s = null;
  app.dataset.screen = 'title';
  $('over').hidden = true;
  title();
}
const nextDay = () => {
  const i = DAYS.findIndex((d) => !save.days[d.id]);
  return i < 0 ? 0 : i;
};
function title() {
  const n = Object.keys(save.days).length;
  $('goNote').textContent = n >= DAYS.length ? '月曜の朝から' : `${DAYS[nextDay()].name}の朝`;
  $('goDays').hidden = n === 0;
}

/* ---- 指・マウス・キーボード ---- */
function aim(e) {
  const r = $('paper').getBoundingClientRect();
  const f = r.width / 16.4;
  const up = e.pointerType === 'touch' ? 3.4 : 0;
  eye.tx = Math.max(-0.4, Math.min(COLS - 0.6, (r.right - e.clientX) / f / 1.75 - 1.16));
  eye.ty = Math.max(0.5, Math.min(12.5, (e.clientY - r.top) / f - 2 - up));
}
for (const el of [desk, $('foot')]) {
  el.addEventListener('pointerdown', (e) => {
    if (mode === 'key' && el === desk) {
      const r = $('paper').getBoundingClientRect();
      if (e.clientY > r.bottom || e.clientX < r.left || e.clientX > r.right) return;
      return mark(Math.round((r.right - e.clientX) / (r.width / 16.4) / 1.75 - 1.16));
    }
    if (e.target.closest('.next')) return;
    if (mode !== 'read' || (e.pointerType === 'mouse' && e.button !== 0)) return;
    e.preventDefault();
    sfx.wake();
    holding = true;
    aim(e);
    eye.x = eye.tx;
    eye.y = eye.ty;
    try {
      el.setPointerCapture(e.pointerId);
    } catch {
      /* なくても動く */
    }
  });
  el.addEventListener('pointermove', (e) => holding && aim(e));
  for (const k of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(k, () => (holding = false));
  el.addEventListener('contextmenu', (e) => e.preventDefault());
}
addEventListener('blur', () => (holding = key = false));
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    holding = key = false;
    run(false);
  } else if (s && !s.idle && mode === 'read') run(true);
});
const ARROW = { ArrowLeft: [1, 0], ArrowRight: [-1, 0], ArrowUp: [0, -2], ArrowDown: [0, 2] };
addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    if (app.dataset.screen === 'play' || !$('over').hidden) home();
    return;
  }
  if (e.key === 'm' || e.key === 'M') return toggle();
  if ((e.key === 'n' || e.key === 'N') && mode === 'read') return $('foot').querySelector('.next:not(:disabled)')?.click();
  if (ARROW[e.key] && !$('card').contains(document.activeElement)) e.preventDefault();
  if (mode === 'read' && $('over').hidden) {
    if (e.key === ' ' && document.activeElement?.tagName !== 'BUTTON') {
      e.preventDefault();
      if (!e.repeat) {
        sfx.wake();
        key = true;
      }
    } else if (ARROW[e.key]) {
      eye.tx = Math.max(-0.4, Math.min(COLS - 0.6, eye.tx + ARROW[e.key][0]));
      eye.ty = Math.max(0.5, Math.min(12.5, eye.ty + ARROW[e.key][1]));
    }
  } else if (mode === 'key' && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) mark(line + (e.key === 'ArrowDown' ? 1 : -1));
  else if (mode === 'key' && e.key === 'Enter' && document.activeElement?.tagName !== 'BUTTON') $('foot').querySelector('[data-key]')?.click();
  else if ((mode === 'ask' || mode === 'key' || mode === 'pages') && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) $('foot').querySelector(e.key === 'ArrowLeft' ? '[data-go="1"],[data-turn="1"]' : '[data-go="-1"],[data-turn="-1"]')?.click();
  else if (mode === 'ask' && /^[1-4]$/.test(e.key)) $('foot').querySelectorAll('.pick')[Number(e.key) - 1]?.click();
});
addEventListener('keyup', (e) => e.key === ' ' && (key = false));

/* ---- 結果を送る ---- */
async function photo(big, small) {
  const c = Object.assign(document.createElement('canvas'), { width: 1280, height: 800 });
  const g = c.getContext('2d');
  const id = s.day.id;
  const box = document.createElement('div');
  box.innerHTML = face(id);
  pose(box.firstElementChild, id, s.caught || id === 'thu' ? { x: 0, y: 0, o: 1, b: 1, c: 0 } : { x: -0.8, y: 0.5, o: 0.6, b: 0, c: 0.8 });
  const svg = box.firstElementChild;
  svg.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  svg.setAttribute('width', '1280');
  svg.setAttribute('height', '480');
  const img = new Image();
  img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg.outerHTML)}`;
  await img.decode();
  await document.fonts.ready;
  await Promise.all(['Hon', 'Hon2', 'Suuji'].map((f) => document.fonts.load(`50px ${f}`, 'あ朝1')));
  g.fillStyle = INK;
  g.fillRect(0, 0, 1280, 800);
  g.drawImage(img, 0, 0, 1280, 480);
  g.fillStyle = PAPER;
  g.fillRect(0, 492, 1280, 308);
  g.textAlign = 'center';
  g.fillStyle = INK;
  g.font = '80px Hon, Hon2, Suuji, serif';
  g.fillText(big, 640, 622, 1200);
  g.fillStyle = RED;
  g.font = '50px Hon, Hon2, Suuji, serif';
  g.fillText(small, 640, 722, 1200);
  return c.toDataURL('image/jpeg', 0.86);
}
function send(text, big, small) {
  photo(big, small)
    .catch(() => undefined)
    .then((image) => {
      try {
        parent.postMessage({ type: 'arcade:result', slug: SLUG, text, ...(image ? { image } : {}) }, location.origin);
      } catch {
        /* 送れない所では、送らない */
      }
    });
}

function toggle() {
  hush(sound.on);
  write(`${SLUG}:muted`, !sound.on);
  if (sound.on && s && !s.idle && mode === 'read') run(true);
  sounds();
}
function sounds() {
  $('titleSound').textContent = sound.on ? '音 入' : '音 切';
  for (const id of ['titleSound', 'sound']) $(id).setAttribute('aria-pressed', String(sound.on));
}
$('titleSound').onclick = toggle;
$('sound').onclick = toggle;
$('home').onclick = home;
$('go').onclick = () => (sfx.wake(), ride(nextDay()));
$('goDays').onclick = days;
$('goHelp').onclick = help;
addEventListener('resize', size);
sounds();
title();
size();
requestAnimationFrame(frame);
