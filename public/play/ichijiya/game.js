import { DAILY_LEVEL, DICT, FIRST, LEGS, LEVELS, WANTED, daily, make, met, seedOf, solve, spelled, swap } from './logic.js';
import { grip, leg } from './leg.js';

const $ = (id) => document.getElementById(id);
const app = $('app');
const art = (word) => `<svg class="art" viewBox="0 0 100 100" aria-hidden="true">${DICT.get(word).art}</svg>`;
const ymd = () => new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
const calm = matchMedia('(prefers-reduced-motion: reduce)');

/* ---- 記録 ---- */
const KEY = 'ichijiya:save';
const load = () => {
  try {
    const d = JSON.parse(localStorage.getItem(KEY)) ?? {};
    const nums = (a) => LEVELS.map((_, i) => (Number.isInteger(a?.[i]) && a[i] > 0 ? a[i] : 0));
    return { first: d.first === true, sold: nums(d.sold), best: nums(d.best), daily: d.daily && typeof d.daily === 'object' ? d.daily : {}, mute: d.mute === true, goods: d.goods && typeof d.goods === 'object' ? d.goods : {} };
  } catch {
    return { first: false, sold: LEVELS.map(() => 0), best: LEVELS.map(() => 0), daily: {}, mute: false, goods: {} };
  }
};
const save = load();
const keep = () => {
  try {
    localStorage.setItem(KEY, JSON.stringify(save));
    const sold = save.sold.reduce((a, b) => a + b, 0) + Object.keys(save.daily).length;
    const best = save.best.reduce((a, b) => a + b, 0) + Object.values(save.daily).filter((d) => d.moves === d.best && !d.hints).length;
    if (sold) localStorage.setItem('arcade:record:ichijiya', JSON.stringify({ label: `売った ${sold}人・最短 ${best}人`, updatedAt: Date.now() }));
  } catch {
    /* 記録なしで遊べる */
  }
};
const markDaily = (day) => {
  try {
    const list = JSON.parse(localStorage.getItem('arcade:daily:ichijiya') ?? '[]');
    localStorage.setItem('arcade:daily:ichijiya', JSON.stringify([...new Set([...(Array.isArray(list) ? list : []), day])].sort().slice(-400)));
  } catch {
    /* 同上 */
  }
};

/* ---- 音 ---- */
let ac;
const tone = (freq, at = 0, len = 0.12, type = 'triangle', vol = 0.16) => {
  if (save.mute) return;
  try {
    ac ??= new AudioContext();
    if (ac.state === 'suspended') ac.resume();
    const t = ac.currentTime + at;
    const o = ac.createOscillator();
    const g = ac.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + len);
    o.connect(g).connect(ac.destination);
    o.start(t);
    o.stop(t + len);
  } catch {
    /* 音なしで遊べる */
  }
};
const SCALE = [392, 440, 523, 587, 659, 784, 880];
const popSound = () => {
  const n = SCALE[Math.min(past.length, SCALE.length - 1)];
  tone(n);
  tone(n * 1.5, 0.07, 0.16);
};
const badSound = () => tone(130, 0, 0.14, 'square', 0.06);
const winSound = () => [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.1, 0.3));

/* ---- いまの問題 ---- */
let mode = { kind: 'first', n: 0 };
let game; // { items, hand, wants, guest, best }
let state;
let past = []; // { state, move, word }
let hints = 0;
let over = false;
let day = ymd();
/** Seconds spent on today's guest, without the time the page lay hidden. */
let spent = 0;
let since = 0;
const tick = () => {
  const now = performance.now();
  if (since) spent += now - since;
  since = document.hidden ? 0 : now;
};
document.addEventListener('visibilitychange', tick);

const LABEL = () => (mode.kind === 'daily' ? '今日のお客' : mode.kind === 'first' ? `はじめの ${mode.n + 1}／3人` : `${LEVELS[mode.level].name}・${mode.n + 1}人目`);

function open(next) {
  mode = next;
  if (mode.kind === 'first') {
    const f = FIRST[mode.n];
    game = { ...f, best: solve(f, f.wants).length };
  } else if (mode.kind === 'daily') {
    day = ymd();
    game = daily(day);
    spent = 0;
    since = performance.now();
  } else game = make(seedOf(`${mode.level}-${mode.n}`), mode.level);
  begin();
}
function begin() {
  state = { items: [...game.items], hand: game.hand };
  past = [];
  hints = 0;
  over = false;
  app.dataset.screen = 'play';
  $('done').hidden = true;
  $('handrow').hidden = $('msg').hidden = false;
  $('where').textContent = LABEL();
  $('face').innerHTML = art(game.guest);
  cheer('face', 'come');
  $('msg').textContent =
    mode.kind !== 'first'
      ? legs() < LEGS
        ? `起きている足は${legs()}本。${legs()}手で売る`
        : `入れかえは${LEGS}回まで。最短は${game.best}回`
      : mode.n === 0
        ? '明るい字が押せる。「ぬ」と赤い「す」を入れかえて'
        : mode.n === 1
          ? '2回かけて変える'
          : 'ほしい字はとなりの品物の中にある。1手に足を1本つかう';
  draw();
  shelf().querySelector('button')?.focus({ preventScroll: true });
}
const shelf = () => $('shelf');
const cheer = (id, cls) => {
  const node = typeof id === 'string' ? $(id) : id;
  if (!node) return;
  node.classList.remove(cls);
  void node.offsetWidth;
  node.classList.add(cls);
};

function drawGuest() {
  const say = $('say');
  say.textContent = '';
  for (const w of game.wants) {
    const line = document.createElement('span');
    line.textContent = over ? '' : `「${DICT.get(w).clue}」`;
    if (!over) say.append(line);
  }
  const tail = document.createElement('small');
  tail.textContent = game.wants.length > 1 ? 'この2つをいっしょにください' : 'これをください';
  if (over) {
    const line = document.createElement('span');
    line.textContent = `そう、${game.wants.map((w) => `「${w}」`).join('と')}！`;
    say.append(line);
    tail.textContent = 'ありがとう。また来ます';
  }
  say.append(tail);
  // ヒントの影は、お客の顔の所に出す。ふきだしに足すと、たながその分ずれる
  const shades = !over && hints > 0;
  $('face').hidden = shades;
  $('slots').hidden = !shades;
  $('slots').innerHTML = shades ? game.wants.map((w) => `<div><span class="shade${hints > 1 ? ' clear' : ''}">${art(w)}</span>${hints > 1 ? `<b>${w}</b>` : ''}</div>`).join('') : '';
}
/** この問題で使える足。「ぎりぎり」では、ほかの足は寝ている */
const legs = () => game.legs ?? LEGS;
/** 足がみんなふさがって、もう入れかえられない */
const stuck = () => !over && past.length >= legs();
/** のこりの足。いちばん短い手数の所に、朱の印 */
const LEG = {
  free: '<path d="M4 31C3 22 13 21 13 13S6 6 8 2" />',
  used: '<path d="M4 31C3 20 16 24 16 15S5 9 6 15s7 5 7 0" />',
  asleep: '<path d="M2 30c5-3 6 2 10 0s5 1 7-1" /><path class="z" d="M8 12h7l-7 8h7" />',
};
function drawLegs() {
  const box = $('legs');
  box.hidden = mode.kind === 'first' && mode.n < 2;
  const left = legs() - past.length;
  box.setAttribute('aria-label', `のこりの足 ${left}本。いちばん短くて${game.best}手`);
  box.innerHTML = Array.from({ length: LEGS }, (_, i) => {
    const how = i >= legs() ? 'asleep' : i < past.length ? 'used' : 'free';
    return `<i class="${how}${i === game.best - 1 && legs() === LEGS ? ' goal' : ''}"><svg viewBox="0 0 20 33" aria-hidden="true">${LEG[how]}</svg></i>`;
  }).join('');
}
function draw(changed = -1) {
  drawGuest();
  drawLegs();
  shelf().dataset.n = state.items.length;
  shelf().replaceChildren(
    ...state.items.map((word, i) => {
      const item = document.createElement('div');
      item.className = `item${game.wants.includes(word) ? ' want' : ''}`;
      item.innerHTML = `<div class="pic${i === changed ? ' pop' : ''}">${art(word)}</div><div class="plank"></div><div class="kana"></div>`;
      [...word].forEach((c, p) => {
        const b = document.createElement('button');
        // 手の字を入れると言葉になる字だけ、うき上がっている
        const fits = Boolean(swap(state, i, p));
        b.className = `tile${(fits && !stuck()) || over ? '' : ' flat'}`;
        b.textContent = c;
        b.dataset.at = `${i}${p}`;
        b.disabled = over || stuck();
        b.setAttribute('aria-label', fits ? `${word}の「${c}」を手の「${state.hand}」と入れかえる` : `${word}の「${c}」。手の「${state.hand}」では、言葉にならない`);
        b.addEventListener('click', () => press(i, p));
        item.querySelector('.kana').append(b);
      });
      return item;
    }),
  );
  $('hand').textContent = state.hand;
  hold();
  $('undo').disabled = !past.length;
  $('hint').textContent = stuck() ? 'はじめから' : hints === 0 ? 'ヒント' : hints === 1 ? 'もっと' : 'つぎの手';
}
/** 手の字の札を持つ、たこの足 */
function hold() {
  const box = $('counter').getBoundingClientRect();
  const h = $('hand').offsetWidth ? $('hand').getBoundingClientRect() : null;
  const k = Math.min(3, devicePixelRatio || 1);
  const pair = ['leg', 'legtip'].map((id) => {
    const c = $(id);
    Object.assign(c, { width: Math.round(box.width * k), height: Math.round(box.height * k) });
    const ctx = c.getContext('2d');
    ctx.scale(k, k);
    return ctx;
  });
  if (!h) return;
  const s = $('hand').offsetWidth;
  grip(...pair, h.left + h.width / 2 - box.left - s / 2, h.top + h.height / 2 - box.top - s / 2, s, box.height);
}
addEventListener('resize', () => app.dataset.screen === 'play' && hold());
const tileAt = (i, p) => shelf().querySelector(`[data-at="${i}${p}"]`);

function fly(from, to, text) {
  if (calm.matches || !from.width) return;
  const node = document.createElement('span');
  node.className = 'tile fly';
  node.textContent = text;
  Object.assign(node.style, { left: `${from.left}px`, top: `${from.top}px`, width: `${from.width}px`, height: `${from.height}px` });
  document.body.append(node);
  const dx = to.left + to.width / 2 - from.left - from.width / 2;
  const dy = to.top + to.height / 2 - from.top - from.height / 2;
  node.animate([{ transform: 'none' }, { transform: `translate(${dx / 2}px, ${dy / 2 - 26}px) rotate(12deg)` }, { transform: `translate(${dx}px, ${dy}px)` }], { duration: 230, easing: 'ease-out' }).finished.finally(() => node.remove());
}
function press(i, p) {
  if (over) return;
  const next = swap(state, i, p);
  const old = state.items[i];
  const word = spelled(state, i, p);
  if (!next) {
    badSound();
    cheer(tileAt(i, p), 'shake');
    $('msg').textContent = word === old ? '同じ字です' : state.items.includes(word) ? `「${word}」は、もうたなにあります` : `「${word}」はたなに出せません。明るい字だけが入れかわります`;
    return;
  }
  const tile = tileAt(i, p).getBoundingClientRect();
  const hand = $('hand').getBoundingClientRect();
  fly(hand, tile, state.hand);
  fly(tile, hand, old[p]);
  past.push({ state, word, at: p });
  state = next;
  popSound();
  $('msg').textContent = `「${old}」が「${word}」になりました`;
  draw(i);
  tileAt(i, p).classList.add('new');
  cheer(tileAt(i, p), 'pop');
  tileAt(i, p).focus({ preventScroll: true });
  if (met(state, game.wants)) finish();
  else if (stuck()) {
    badSound();
    cheer('legs', 'shake');
    $('msg').textContent = legs() < LEGS ? 'もう足がない。もどして別の道へ' : '足が8本ともからまった';
    $('undo').focus({ preventScroll: true });
  } else if (!shelf().querySelector('.tile:not(.flat)')) {
    // 足はのこっていても、手の字の入る所がない
    badSound();
    $('msg').textContent = `「${state.hand}」の入る所が、どこにもない。もどしてください`;
    $('undo').focus({ preventScroll: true });
  }
}
function undo() {
  if (over || !past.length) return;
  state = past.pop().state;
  $('msg').textContent = '足が1本、あいた';
  tone(300, 0, 0.09);
  draw();
}
function hint() {
  if (over) return;
  if (stuck()) return begin();
  hints++;
  if (hints <= 2) {
    draw();
    $('msg').textContent = hints === 1 ? 'ほしいものの影です' : `ほしいのは${game.wants.map((w) => `「${w}」`).join('と')}`;
    return;
  }
  const path = solve(state, game.wants);
  if (!path || path.length > legs() - past.length) {
    draw();
    $('msg').textContent = 'のこりの足ではとどかない。もどしてください';
    return;
  }
  const [i, p] = path[0];
  // いま入れかえたばかりの字を、また入れかえるのがいちばん近いなら、「もどす」のほうが足を使わない
  const back = past.at(-1)?.state;
  const to = swap(state, i, p);
  if (back && to.hand === back.hand && to.items.join() === back.items.join()) {
    draw();
    $('msg').textContent = 'いまのは遠まわり。\u20601つもどして';
    $('undo').focus({ preventScroll: true });
    return;
  }
  draw();
  tileAt(i, p).classList.add('tip');
  $('msg').textContent = `あと${path.length}手。光っている字を押します`;
}
function finish() {
  over = true;
  tick();
  const n = past.length;
  const best = n === game.best;
  const clean = best && !hints;
  if (mode.kind === 'first' && mode.n === 2) save.first = true;
  if (mode.kind === 'level') {
    if (mode.n === save.sold[mode.level]) {
      save.sold[mode.level]++;
      if (clean) save.best[mode.level]++;
    }
  }
  if (mode.kind === 'daily') {
    const was = save.daily[day];
    if (!was || n < was.moves) save.daily[day] = { moves: n, best: game.best, hints: was ? was.hints : hints };
    markDaily(day);
  }
  const isNew = game.wants.some((w) => !save.goods[w]);
  for (const w of game.wants) save.goods[w] = Math.max(save.goods[w] ?? 0, clean ? 2 : 1);
  keep();
  draw();
  setTimeout(() => {
    if (!over) return;
    winSound();
    cheer('face', 'glad');
    $('handrow').hidden = $('msg').hidden = $('legs').hidden = true;
    $('done').hidden = false;
    $('score').textContent = clean ? `${n}手。いちばん短い売り方` : best ? `${n}手で最短（ヒントあり）` : `${n}手で売れた（いちばん短くて${game.best}手）`;
    $('stamp').hidden = !clean;
    $('toGoods').hidden = mode.kind === 'first';
    $('toGoods').innerHTML = `品書き ${sold()}／${WANTED.length}${isNew ? '<b>新しい品</b>' : ''}`;
    $('leg').width = $('legtip').width = 0;
    // 手の字を入れて変わった字だけ、朱に
    const words = past.map((x) => ({ w: x.word, at: x.at }));
    // 長い道は、終わりの8つだけ絵にする。
    $('trail').innerHTML = words.slice(-8).map(({ w, at }) => `<li><span><span class="pic">${art(w)}</span><span class="word">${[...w].map((c, q) => `<i${q === at ? ' class="new"' : ''}>${c}</i>`).join('')}</span></span></li>`).join('');
    $('next').textContent = mode.kind === 'daily' ? 'ほかのお客' : mode.kind === 'first' && mode.n === 2 ? '今日のお客へ' : 'つぎのお客';
    $('next').focus({ preventScroll: true });
    report(n, best);
  }, 520);
}
function next() {
  if (mode.kind === 'first') open(mode.n < 2 ? { kind: 'first', n: mode.n + 1 } : { kind: 'daily' });
  else if (mode.kind === 'daily') open({ kind: 'level', level: DAILY_LEVEL, n: save.sold[DAILY_LEVEL] });
  else open({ ...mode, n: mode.n + 1 });
}

/* ---- 品書き: 売ったことのある品物の札。まだの品は、影だけ ---- */
const sold = () => WANTED.filter((w) => save.goods[w]).length;
let from = 'title';
function goods() {
  from = app.dataset.screen;
  app.dataset.screen = 'goods';
  const n = WANTED.filter((w) => save.goods[w] === 2).length;
  $('goodsNote').textContent = `${WANTED.length}品のうち ${sold()}品を売った。朱色の品は、いちばん短い手で売った品（${n}品）`;
  $('goodsList').innerHTML = WANTED.map((w) => {
    const at = save.goods[w];
    return `<li class="${at === 2 ? 'best' : at ? 'sold' : ''}"${at ? '' : ' aria-label="まだ売っていない品"'}>${art(w)}<b>${at ? w : ''}</b></li>`;
  }).join('');
  $('goodsBack').focus({ preventScroll: true });
}
function goodsBack() {
  if (from === 'title') return title();
  app.dataset.screen = 'play';
  $('next').focus({ preventScroll: true });
}
$('toGoods').addEventListener('click', goods);
$('goGoods').addEventListener('click', goods);
$('goodsBack').addEventListener('click', goodsBack);

/* ---- 結果を送る ---- */
/** 店の絵。はじめのたなだけを描くので、答えは分からない。 */
async function card(n) {
  const c = Object.assign(document.createElement('canvas'), { width: 1280, height: 800 });
  const x = c.getContext('2d');
  await document.fonts?.load('400 60px Anti', '手').catch(() => {});
  x.fillStyle = '#1f7f68';
  x.fillRect(0, 0, 1280, 800);
  // 板の彫りあと
  x.fillStyle = 'rgba(8,40,30,0.13)';
  for (let i = 0; i < 9000; i++) x.fillRect((i * 733.71) % 1280, (i * i * 0.137 + i * 97.3) % 800, 1.3, 4 + ((i * 7) % 12));
  const tile = (t, X, Y, s, rot, color) => {
    x.save();
    x.translate(X, Y);
    x.rotate(rot);
    x.fillStyle = '#0e3f33';
    x.fillRect(-s / 2 + s * 0.05, -s / 2 + s * 0.06, s, s);
    x.fillStyle = '#f3e7cf';
    x.fillRect(-s / 2, -s / 2, s, s);
    x.fillStyle = color || '#1a1a18';
    x.font = `400 ${s * 0.86}px Anti, 'Hiragino Mincho ProN', serif`;
    x.textAlign = 'center';
    const m = x.measureText(t);
    x.fillText(t, 0, (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2);
    x.restore();
  };
  const pic = async (w, X, Y, s) => {
    const img = new Image();
    img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${s}" height="${s}" viewBox="0 0 100 100">${DICT.get(w).art}</svg>`)}`;
    await img.decode();
    x.drawImage(img, X - s / 2, Y - s / 2, s, s);
  };
  await pic(game.guest, 170, 190, 250);
  // 「4手で売れた」を、木札で
  [...`${n}手で売れた`].forEach((t, i, all) => {
    const s = Math.min(120, 640 / all.length);
    tile(t, 380 + i * (s + 10), 170 + (i % 2 ? 10 : 0), s, [0.03, -0.04, 0.02, -0.02][i % 4]);
  });
  const wide = 1280 / game.items.length;
  for (const [i, w] of game.items.entries()) {
    const X = wide * (i + 0.5);
    await pic(w, X, 474, 230);
    x.fillStyle = '#1a1a18';
    x.fillRect(X - wide / 2 + 10, 592, wide - 20, 12);
    tile(w[0], X - 62, 690, 112, -0.03);
    tile(w[1], X + 62, 690, 112, 0.03);
  }
  // 手の字を持つ足
  const over = Object.assign(document.createElement('canvas'), { width: 1280, height: 800 });
  const o = over.getContext('2d');
  leg(x, [[1330, 420], [1190, 400], [1190, 330], [1200, 270], [1206, 216], [1160, 220], [1090, 214], [1040, 208], [1040, 130], [1070, 122]], 44, 1);
  tile(game.hand, 1140, 160, 150, 0.08, '#c03a22');
  leg(o, [[1052, 150], [1050, 104], [1084, 90], [1110, 112]], 17, 0);
  x.drawImage(over, 0, 0);
  return c;
}
async function report(n, best) {
  const head = mode.kind === 'daily' ? `一字屋 ${Number(day.slice(5, 7))}/${Number(day.slice(8))}` : `一字屋（${LABEL()}）`;
  const msg = { type: 'arcade:result', slug: 'ichijiya', text: `${head}\nお客「${DICT.get(game.wants[0]).clue}」\n${n}手で売れた${best ? '。いちばん短い売り方' : ''}${hints ? `（ヒント${hints}回）` : ''}` };
  if (mode.kind === 'daily') msg.day = { date: day, value: Math.max(1, Math.round(spent / 1000)), unit: '秒', hints };
  try {
    const c = await card(n);
    msg.image = c.toDataURL('image/jpeg', 0.85);
  } catch {
    /* 絵がなくても、文は送る */
  }
  try {
    parent.postMessage(msg, location.origin);
  } catch {
    /* 単独で開いているとき */
  }
}

/* ---- はじめの画面 ---- */
function title() {
  app.dataset.screen = 'title';
  const today = save.daily[ymd()];
  $('dailyNote').textContent = today ? `${today.moves}手で売れた` : '毎日ひとり来ます';
  $('goFirst').hidden = save.first;
  $('goDaily').classList.toggle('main', save.first);
  $('goGoods').hidden = !save.first;
  $('goGoods').querySelector('span').textContent = sold() ? `${WANTED.length}品のうち ${sold()}品を売った` : `ぜんぶで${WANTED.length}品`;
  $('goFirst').classList.toggle('main', !save.first);
  $('levels').replaceChildren(
    ...LEVELS.map((l, level) => {
      const b = document.createElement('button');
      b.innerHTML = `${l.name}<small>${save.sold[level] ? `${save.sold[level]}人` : l.tight ? '足ぴったり' : l.want > 1 ? '注文が2つ' : `${l.min}〜${l.max}手`}</small>`;
      b.addEventListener('click', () => open({ kind: 'level', level, n: save.sold[level] }));
      return b;
    }),
  );
}

$('goFirst').addEventListener('click', () => open({ kind: 'first', n: 0 }));
/** Who comes for today's guest and has never played sells to the three easy ones first. */
const stranger = () => !save.first && !Object.keys(save.daily).length && !save.sold.some(Boolean);
$('goDaily').addEventListener('click', () => open(stranger() ? { kind: 'first', n: 0 } : { kind: 'daily' }));
$('home').addEventListener('click', title);
$('undo').addEventListener('click', undo);
$('hint').addEventListener('click', hint);
$('again').addEventListener('click', begin);
$('next').addEventListener('click', next);
const mute = () => {
  save.mute = !save.mute;
  $('sound').setAttribute('aria-pressed', String(!save.mute));
  keep();
};
$('sound').addEventListener('click', mute);
$('sound').setAttribute('aria-pressed', String(!save.mute));
addEventListener('keydown', (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' '].includes(e.key)) {
    if (e.key !== ' ' || document.activeElement === document.body) e.preventDefault();
    const step = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }[e.key];
    if (!step) return;
    const list = [...document.querySelectorAll(app.dataset.screen === 'title' ? '#title button' : app.dataset.screen === 'goods' ? '#goodsBack' : over ? '#done button' : '#shelf button')].filter((b) => b.offsetParent && !b.disabled);
    const at = list.indexOf(document.activeElement);
    list[at < 0 ? 0 : (at + step + list.length) % list.length]?.focus();
  } else if (app.dataset.screen === 'play') {
    const k = e.key.toLowerCase();
    if (k === 'z' || e.key === 'Backspace') undo();
    else if (k === 'h') hint();
    else if (k === 'r') begin();
    else if (e.key === 'Escape') title();
  }
  else if (app.dataset.screen === 'goods' && e.key === 'Escape') goodsBack();
  if (e.key.toLowerCase() === 'm') mute();
});
title();
document.fonts?.ready.then(() => app.dataset.screen === 'play' && hold());
