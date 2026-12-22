import { DAILY_LEVEL, DICT, FIRST, LEVELS, daily, make, met, seedOf, solve, spelled, swap } from './logic.js';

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
    return { first: d.first === true, sold: nums(d.sold), best: nums(d.best), daily: d.daily && typeof d.daily === 'object' ? d.daily : {}, mute: d.mute === true };
  } catch {
    return { first: false, sold: [0, 0, 0], best: [0, 0, 0], daily: {}, mute: false };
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

const LABEL = () => (mode.kind === 'daily' ? '今日のお客' : mode.kind === 'first' ? `はじめの ${mode.n + 1}／3人` : `${LEVELS[mode.level].name}・${mode.n + 1}人目`);

function open(next) {
  mode = next;
  if (mode.kind === 'first') {
    const f = FIRST[mode.n];
    game = { ...f, best: solve(f, f.wants).length };
  } else if (mode.kind === 'daily') {
    day = ymd();
    game = daily(day);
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
      ? '手の字と、品物の1字を入れかえます'
      : mode.n === 0
        ? `「いぬ」の「ぬ」を押すと、手の「す」と入れかわります`
        : mode.n === 1
          ? '1回ではできません。2回かけて変えます'
          : 'ほしい字は、となりの品物の中にあります';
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
  tail.textContent = game.wants.length > 1 ? 'この2つを、いっしょにください' : 'これを、ください';
  if (over) {
    const line = document.createElement('span');
    line.textContent = `そう、${game.wants.map((w) => `「${w}」`).join('と')}！`;
    say.append(line);
    tail.textContent = 'ありがとう。また来ます';
  }
  say.append(tail);
  $('slots').innerHTML = !over && hints ? game.wants.map((w) => `<div><span class="shade${hints > 1 ? ' clear' : ''}">${art(w)}</span>${hints > 1 ? w : ''}</div>`).join('') : '';
}
function draw(changed = -1) {
  drawGuest();
  shelf().replaceChildren(
    ...state.items.map((word, i) => {
      const item = document.createElement('div');
      item.className = `item${game.wants.includes(word) ? ' want' : ''}`;
      item.innerHTML = `<div class="pic${i === changed ? ' pop' : ''}">${art(word)}</div><div class="plank"></div><div class="kana"></div>`;
      [...word].forEach((c, p) => {
        const b = document.createElement('button');
        b.className = 'tile';
        b.textContent = c;
        b.dataset.at = `${i}${p}`;
        b.disabled = over;
        b.setAttribute('aria-label', `${word}の「${c}」を、手の「${state.hand}」と入れかえる`);
        b.addEventListener('click', () => press(i, p));
        item.querySelector('.kana').append(b);
      });
      return item;
    }),
  );
  $('hand').textContent = state.hand;
  $('moves').textContent = `${past.length}手`;
  $('undo').disabled = !past.length;
  $('hint').textContent = hints === 0 ? 'ヒント' : hints === 1 ? 'もっと' : 'つぎの手';
}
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
    $('msg').textContent = word === old ? '同じ字です' : state.items.includes(word) ? `「${word}」は、もうたなにあります` : `「${word}」は、この店にありません`;
    return;
  }
  const tile = tileAt(i, p).getBoundingClientRect();
  const hand = $('hand').getBoundingClientRect();
  fly(hand, tile, state.hand);
  fly(tile, hand, old[p]);
  past.push({ state, word });
  state = next;
  popSound();
  $('msg').textContent = `「${old}」が「${word}」になりました`;
  draw(i);
  cheer(tileAt(i, p), 'pop');
  tileAt(i, p).focus({ preventScroll: true });
  if (met(state, game.wants)) finish();
}
function undo() {
  if (over || !past.length) return;
  state = past.pop().state;
  $('msg').textContent = '1手もどしました';
  tone(300, 0, 0.09);
  draw();
}
function hint() {
  if (over) return;
  hints++;
  if (hints <= 2) {
    draw();
    $('msg').textContent = hints === 1 ? 'ほしいものの影です' : `ほしいのは${game.wants.map((w) => `「${w}」`).join('と')}`;
    return;
  }
  const path = solve(state, game.wants);
  if (!path) {
    $('msg').textContent = 'ここからは遠いので、もどすか、はじめからやると早いです';
    return;
  }
  const [i, p] = path[0];
  draw();
  tileAt(i, p).classList.add('tip');
  $('msg').textContent = `あと${path.length}手。光っている字を押します`;
}
function finish() {
  over = true;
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
  keep();
  draw();
  setTimeout(() => {
    if (!over) return;
    winSound();
    cheer('face', 'glad');
    $('handrow').hidden = $('msg').hidden = true;
    $('done').hidden = false;
    $('score').textContent = best ? `${n}手。いちばん短い売り方です` : `${n}手で売れました（いちばん短くて${game.best}手）`;
    const words = past.map((x) => x.word);
    // 長い道は、終わりの8つだけ絵にする。
    $('trail').innerHTML = words.slice(-8).map((w) => `<li><span><span class="pic" style="display:block">${art(w)}</span>${w}</span></li>`).join('');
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

/* ---- 結果を送る ---- */
/** 店の絵。はじめのたなだけを描くので、答えは分からない。 */
function card(n) {
  const kana = (t, x, y, s, f = '#fffdf6') => `<rect x="${x}" y="${y}" width="${s}" height="${s * 1.1}" rx="${s * 0.17}" fill="${f}"/><text x="${x + s / 2}" y="${y + s * 0.8}" font-size="${s * 0.68}" font-weight="900" text-anchor="middle" fill="#26242e" font-family="Hiragino Sans, Noto Sans JP, Yu Gothic UI, sans-serif">${t}</text>`;
  const wide = 1280 / game.items.length;
  const items = game.items.map((w, i) => {
    const x = wide * (i + 0.5);
    return `<svg x="${x - 120}" y="330" width="240" height="240" viewBox="0 0 100 100">${DICT.get(w).art}</svg><rect x="${x - wide / 2 + 12}" y="578" width="${wide - 24}" height="16" rx="4" fill="#a8683a"/>${kana(w[0], x - 108, 624, 100)}${kana(w[1], x + 8, 624, 100)}`;
  });
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="800" viewBox="0 0 1280 800"><rect width="1280" height="800" fill="#6fa79a"/><rect y="300" width="1280" height="500" fill="#2f5c55"/><svg x="70" y="40" width="230" height="230" viewBox="0 0 100 100">${DICT.get(game.guest).art}</svg><rect x="350" y="60" width="600" height="190" rx="40" fill="#fffdf6"/><path d="M352 130 316 155l36 25Z" fill="#fffdf6"/><text x="650" y="186" font-size="84" font-weight="900" text-anchor="middle" fill="#26242e" font-family="Hiragino Sans, Noto Sans JP, Yu Gothic UI, sans-serif">${n}手で売れた</text>${kana(game.hand, 1020, 70, 156, '#ffe500')}${items.join('')}</svg>`;
}
async function report(n, best) {
  const head = mode.kind === 'daily' ? `一字屋 ${Number(day.slice(5, 7))}/${Number(day.slice(8))}` : `一字屋（${LABEL()}）`;
  const msg = { type: 'arcade:result', slug: 'ichijiya', text: `${head}\nお客「${DICT.get(game.wants[0]).clue}」\n${n}手で売れた${best ? '。いちばん短い売り方' : ''}${hints ? `（ヒント${hints}回）` : ''}` };
  try {
    const img = new Image();
    img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(card(n))}`;
    await img.decode();
    const c = document.createElement('canvas');
    c.width = 1280;
    c.height = 800;
    c.getContext('2d').drawImage(img, 0, 0);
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
const DEMO = ['ねこ', 'たこ', 'たき', 'かき', 'かめ', 'さめ', 'さら', 'とら', 'とり', 'くり', 'くつ', 'くま', 'こま', 'こめ', 'うめ', 'うし', 'すし', 'なし', 'なべ', 'かべ', 'かに', 'おに', 'うに', 'うま', 'かま', 'かい', 'たい', 'たね', 'ふね', 'はね', 'はこ', 'のこ'].filter((w) => DICT.has(w));
let demo = 0;
function drawDemo() {
  const w = DEMO[demo % DEMO.length];
  const old = DEMO[(demo + DEMO.length - 1) % DEMO.length];
  $('demo').innerHTML = `<div class="pic pop">${art(w)}</div><div class="kana">${[...w].map((c, i) => `<span class="tile${c !== old[i] ? ' pop' : ''}">${c}</span>`).join('')}</div>`;
}
setInterval(() => {
  if (app.dataset.screen !== 'title' || document.hidden || calm.matches) return;
  demo++;
  drawDemo();
}, 1400);
function title() {
  app.dataset.screen = 'title';
  const today = save.daily[ymd()];
  $('dailyNote').textContent = today ? `売れました（${today.moves}手・いちばん短くて${today.best}手）` : '毎日ひとり来ます';
  $('goFirst').hidden = save.first;
  $('goDaily').classList.toggle('main', save.first);
  $('levels').replaceChildren(
    ...LEVELS.map((l, level) => {
      const b = document.createElement('button');
      b.className = 'btn';
      b.innerHTML = `${l.name}<small>${save.sold[level] ? `${save.sold[level]}人に売った` : l.want > 1 ? '注文が2つ' : `${l.min}〜${l.max}手`}</small>`;
      b.addEventListener('click', () => open({ kind: 'level', level, n: save.sold[level] }));
      return b;
    }),
  );
}

$('goFirst').addEventListener('click', () => open({ kind: 'first', n: 0 }));
$('goDaily').addEventListener('click', () => open({ kind: 'daily' }));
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
    const list = [...document.querySelectorAll(app.dataset.screen === 'title' ? '#title button' : over ? '#done button' : '#shelf button')].filter((b) => b.offsetParent && !b.disabled);
    const at = list.indexOf(document.activeElement);
    list[at < 0 ? 0 : (at + step + list.length) % list.length]?.focus();
  } else if (app.dataset.screen === 'play') {
    const k = e.key.toLowerCase();
    if (k === 'z' || e.key === 'Backspace') undo();
    else if (k === 'h') hint();
    else if (k === 'r') begin();
    else if (e.key === 'Escape') title();
  }
  if (e.key.toLowerCase() === 'm') mute();
});
drawDemo();
title();
