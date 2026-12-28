import { JAM, ROOMS, between, clean, clueOf, countDone, nextRoom, rankOf, stateAt, tryBack } from './logic.js';
import { PEOPLE, ROOMS as WALLS, THINGS } from './draw.js';
import { hush, sfx, sound } from './sound.js';

const $ = (id) => document.getElementById(id);
const app = $('app');
const LOG = 'moto-wa:kiroku';
const SOUND = 'moto-wa:oto';
const DRAW = { ...PEOPLE, ...THINGS };
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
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
let at = 0; // 部屋
let n = 0; // いま、起きたあとの出来事の数
let phase = 'title'; // point 指さす / back もどす / moto もとが分かった / film 通して見る / end
let on = ''; // 選んでいる物
let guess = '';
let miss = 0; // この部屋でからまった合計
let knots = 0; // 3 になると、終わりからやり直し
let busy = false;
let hurry = false; // 通して見るのをとばす
let run = 0; // 動いている場面の番号。部屋を出たら変わる
const room = () => ROOMS[at];

/* ---- 部屋の絵 ---- */
let shown = {};
function place(k, s) {
  const g = shown[k];
  g.el.setAttribute('transform', `translate(${s.x} ${s.y}) rotate(${s.r}) scale(${s.flip ? -1 : 1} 1)`);
  if (g.p === s.p) return;
  g.p = s.p;
  const art = DRAW[k](s.p);
  g.art.innerHTML = art;
  g.el.style.display = art ? '' : 'none';
  const b = art ? g.art.getBBox() : { x: 0, y: 0, width: 0, height: 0 };
  // 小さな物も、指で押せる大きさに
  const [w, h] = [Math.max(b.width + 8, 50), Math.max(b.height + 8, 50)];
  const [x, y] = [b.x + b.width / 2 - w / 2, b.y + b.height / 2 - h / 2];
  for (const r of g.rects) for (const [a, v] of [['x', x], ['y', y], ['width', w], ['height', h]]) r.setAttribute(a, v);
}
function drawAll() {
  const r = room();
  const s = stateAt(r, n);
  for (const k of Object.keys(s)) place(k, s[k]);
  // 飛びのった物は、いちばん手前へ
  for (const k of Object.keys(s)) if (!(r.top ?? []).includes(k)) $('things').append(shown[k].el);
  for (const k of r.top ?? []) if (tryBack(r, k, n).at >= 0) $('things').append(shown[k].el);
    else $('things').prepend(shown[k].el);
  $('room').classList.toggle('is-dark', s.lamp?.p === 'off');
}
function build() {
  const r = room();
  $('wall').innerHTML = WALLS[r.bg]();
  $('things').innerHTML = Object.keys(r.first)
    .map((k) => `<g class="thing" data-k="${k}" role="button" tabindex="0" aria-label="${r.names[k]}"><rect class="hit" fill="transparent"/><g class="art"></g><rect class="ring under" rx="14"/><rect class="ring" rx="14"/></g>`)
    .join('');
  shown = Object.fromEntries([...$('things').children].map((el) => [el.dataset.k, { el, art: el.querySelector('.art'), rects: el.querySelectorAll('rect'), p: null }]));
  drawAll();
}
function choose(k) {
  if (busy || !(phase === 'point' || phase === 'back')) return;
  if (on && shown[on]) shown[on].el.classList.remove('is-on');
  on = k;
  if (k) {
    shown[k].el.classList.add('is-on');
    tell(clueOf(room(), k, n));
  }
  keys();
}

/** 見終わったあとの「次の部屋」。次がもう解いた部屋なら、まだの部屋へ */
function after() {
  const i = at + 1;
  const left = countDone(log) < ROOMS.length;
  return i < ROOMS.length && !log[ROOMS[i].id] ? i : left ? nextRoom(log) : i;
}

/* ---- 下の操作 ---- */
/** 「ばあちゃん」のとちゅうで行が切れないように */
const whole = (t) => t.replaceAll('ばあちゃん', 'ば\u2060あ\u2060ちゃん');
function tell(a, b = '', big = false) {
  $('say').textContent = whole(a);
  $('sub').textContent = whole(b);
  $('say').classList.toggle('is-big', big);
}
function keys() {
  const name = on ? room().names[on] : '';
  const count = `<div id="count"><span>あと<b>${n}</b>つ</span><span aria-label="からまった回数 ${knots}">${Array.from({ length: JAM }, (_, i) => `<i class="${i < knots ? 'is-out' : ''}"></i>`).join('')}</span></div>`;
  if (phase === 'point') $('keys').innerHTML = `<button class="btn main" data-do="point" ${on ? '' : 'disabled'}>${on ? `もとは、${name}！` : 'きっかけは、どれ？'}</button>`;
  else if (phase === 'back') $('keys').innerHTML = `${count}<button class="btn main" data-do="back" ${on ? '' : 'disabled'}>${on ? `◀◀ ${name}をもどす` : '最後に起きたのは？'}</button>`;
  else if (phase === 'moto') $('keys').innerHTML = '<button class="btn main" data-do="film">はじめから、通して見る</button>';
  else if (phase === 'end') $('keys').innerHTML = `<button class="btn" data-do="film">もう一度見る</button><button class="btn main" data-do="next">${after() < ROOMS.length ? '次の部屋' : 'ほかの部屋'}</button>`;
  else $('keys').innerHTML = '';
}
function start(i) {
  run++;
  at = i;
  n = room().events.length;
  [on, guess, miss, knots, busy, phase] = ['', '', 0, 0, false, 'point'];
  app.dataset.screen = 'play';
  $('off').hidden = true;
  $('stage').classList.remove('is-back');
  $('where').textContent = `${at + 1}. ${room().name}`;
  build();
  tell(`${room().who}「${room().blame}」`, 'まず予想です。いちばん最初のきっかけは、どれ？ 部屋の物を押すと、手がかりが読めます。', true);
  keys();
}
function point() {
  guess = on;
  sfx.put();
  phase = 'back';
  const name = room().names[guess];
  choose('');
  on = '';
  tell(`予想は、${name}。では、ビデオで確かめます。`, `こんどは逆に、最後に起きたことから1つずつもどします。順番のまちがいは、${JAM}回まで。`);
  keys();
}

/* ---- 動かす ---- */
/** 出来事 i を、進める（dir 1）か、もどす（dir -1） */
function move(i, dir, speed = 1) {
  const mine = run;
  const r = room();
  const e = r.events[i];
  const [a, b] = [stateAt(r, i), stateAt(r, i + 1)];
  const ms = still ? 1 : (e.ms ?? 480) / speed;
  if (dir > 0) {
    n = i + 1;
    drawAll();
    n = i;
    for (const k of Object.keys(e.set)) place(k, a[k]);
    if (a.lamp?.p !== 'off') $('room').classList.remove('is-dark');
    sfx[e.snd]?.();
  } else {
    sfx.back();
    $('stage').classList.add('is-back');
  }
  return new Promise((done) => {
    let from = 0;
    const step = (now) => {
      if (mine !== run) return;
      from ||= now;
      const t = Math.min(1, (now - from) / ms);
      for (const k of Object.keys(e.set)) place(k, between(a[k], b[k], dir > 0 ? t : 1 - t, e.arc));
      if (t < 1) return requestAnimationFrame(step);
      n = dir > 0 ? i + 1 : i;
      drawAll();
      $('stage').classList.remove('is-back');
      done();
    };
    requestAnimationFrame(step);
  });
}
const wait = (ms) => {
  const mine = run;
  return new Promise((ok) => setTimeout(() => mine === run && ok(), ms));
};
async function back() {
  if (busy || !on || phase !== 'back') return;
  const r = room();
  const k = on;
  const { how, at: i, why } = tryBack(r, k, n);
  if (how === 'ok') {
    busy = true;
    shown[k].el.classList.remove('is-on');
    await move(i, -1);
    busy = false;
    on = '';
    if (!n) return found();
    tell(r.events[i].back);
    return keys();
  }
  miss++;
  knots++;
  sfx.no();
  shown[k].el.classList.remove('is-no');
  void shown[k].el.getBoundingClientRect();
  shown[k].el.classList.add('is-no');
  if (knots >= JAM) return jam();
  tell(how === 'same' ? `${r.names[k]}は、何も変わっていない。もどす所がない。` : `まだ。${why}`, 'テープが、少しからまりました。');
  keys();
}
/** 3回からまった。終わりまで進めて、やり直し */
async function jam() {
  busy = true;
  sfx.jam();
  tell('テープが、からまりました。', `順番のまちがいが、${JAM}回。`, true);
  $('keys').innerHTML = '';
  await wait(1300);
  while (n < room().events.length) await move(n, 1, 2.4);
  knots = 0;
  busy = false;
  choose('');
  tell('はじめから、やり直しです。', '部屋は、散らかったあとにもどりました。最後に起きたのは、どれ？');
  keys();
}
const verdict = () => {
  const k = rankOf(room(), guess);
  const name = room().names[guess];
  if (k === 1) return `予想は、${name}。大当たりです。`;
  return k ? `予想は、${name}。それは、${k}番めに起きたことでした。` : `予想は、${name}。何もしていませんでした。`;
};
function found() {
  phase = 'moto';
  sfx.yes();
  if (room().you) $('off').hidden = false;
  tell(`もとはといえば、${room().moto}。`, verdict(), true);
  keys();
}
async function film() {
  if (busy) return;
  busy = true;
  phase = 'film';
  hurry = false;
  $('keys').innerHTML = '<button class="btn" data-do="skip">とばす</button>';
  $('off').hidden = true;
  n = 0;
  drawAll();
  tell('はじめは、こうでした。');
  await wait(900);
  for (let i = 0; i < room().events.length && !hurry; i++) {
    tell(room().events[i].play, i ? '' : 'もとはといえば');
    await move(i, 1);
    await wait(i === room().events.length - 1 ? 1600 : 950);
  }
  n = room().events.length;
  drawAll();
  busy = false;
  phase = 'end';
  tell(room().after, miss ? `${verdict()} 順番のまちがいは${miss}回。` : `${verdict()} 順番は、1回もまちがえませんでした。`);
  const id = room().id;
  const old = log[id];
  log[id] = { miss: Math.min(miss, old?.miss ?? 99), hit: !!old?.hit || rankOf(room(), guess) === 1 };
  save(LOG, log);
  save('arcade:record:moto-wa', { label: `もとが分かった部屋 ${countDone(log)}/${ROOMS.length}`, updatedAt: Date.now() });
  keys();
  title();
  send();
}

/* ---- 送る ---- */
async function send() {
  const r = room();
  const k = rankOf(r, guess);
  const how = k === 1 ? '1回で、もとを当てました。' : k ? `もとは、その${k - 1}つ前にありました。` : 'でも、何もしていませんでした。';
  const msg = { type: 'arcade:result', slug: 'moto-wa', text: `「${r.name}」\nわたしの予想は、${r.names[guess]}。${how}\nあなたなら、だれのせいにする？` };
  try {
    msg.image = await photo(r);
  } catch {
    /* 絵が作れなくても、文は送れる */
  }
  try {
    parent.postMessage(msg, location.origin);
  } catch {
    /* 1人で開いているとき */
  }
}
const picture = (r, count) => {
  const s = stateAt(r, count);
  const ks = Object.keys(s).filter((k) => !(r.top ?? []).includes(k));
  return WALLS[r.bg]() + [...ks, ...(r.top ?? [])].map((k) => `<g transform="translate(${s[k].x} ${s[k].y}) rotate(${s[k].r}) scale(${s[k].flip ? -1 : 1} 1)">${DRAW[k](s[k].p)}</g>`).join('') + (s.lamp?.p === 'off' ? '<path d="M-400 0H800V480H-400Z" fill="#1b2150" opacity=".42"/>' : '');
};
/** 1280×800。散らかった部屋と、だれかの一言。もとは書かない */
async function photo(r) {
  const img = new Image();
  img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="672" viewBox="-257 0 914 480" font-family="serif" font-weight="700">${picture(r, r.events.length)}</svg>`)}`;
  await img.decode();
  const c = Object.assign(document.createElement('canvas'), { width: 1280, height: 800 });
  const g = c.getContext('2d');
  g.fillStyle = '#1a1a22';
  g.fillRect(0, 0, 1280, 800);
  g.drawImage(img, 0, 0, 1280, 672);
  g.fillStyle = '#fbf1dc';
  g.textBaseline = 'middle';
  await document.fonts.load('60px Label', r.blame);
  g.font = '56px Label, sans-serif';
  g.fillText(`${r.who}「${r.blame}」`, 44, 738, 1190);
  return c.toDataURL('image/jpeg', 0.86);
}

/* ---- カード ---- */
let from = null;
function card(html) {
  from = document.activeElement;
  $('card').innerHTML = html;
  $('over').hidden = false;
  $('card').querySelector('.main, button')?.focus({ preventScroll: true });
}
function shut() {
  $('over').hidden = true;
  from?.focus?.({ preventScroll: true });
}
const openTo = () => nextRoom(log);
function list() {
  const rows = ROOMS.map((r, i) => {
    const v = log[r.id];
    const can = v || i <= openTo();
    const note = v ? `${v.miss ? `順番のまちがい ${v.miss}回` : 'まちがいなし'}${v.hit ? '・予想も当たり' : ''}` : can ? 'まだ' : '前の部屋のあとで';
    return `<button data-room="${i}" ${can ? '' : 'disabled'}><svg viewBox="0 150 400 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${can ? picture(r, r.events.length) : '<path d="M0 0H400V480H0Z" fill="#23264f"/>'}</svg><span><b>${can ? r.name : 'まだ見えない部屋'}</b>${note}</span></button>`;
  });
  card(`<h2 id="cardTitle">部屋をえらぶ</h2><div class="rooms">${rows.join('')}</div><div class="row"><button class="btn" data-do="shut">とじる</button></div>`);
}
function help() {
  card(`<h2 id="cardTitle">遊び方</h2><p>部屋は、もう散らかったあとです。まず、いちばん最初のきっかけを予想します。外れても、だいじょうぶ。</p><p>それから、最後に起きたことから順に「もどす」。クロスの上にケーキがあったなら、ケーキが先で、クロスはあと。押すと読める手がかりが、順番を教えてくれます。</p><p>順番をまちがえると、テープがからまります。${JAM}回で、終わりからやり直し。</p><p>ぜんぶもどすと、もとが分かります。</p><div class="row"><button class="btn main" data-do="shut">わかった</button></div>`);
}
const skip = () => {
  hurry = true;
  $('keys').innerHTML = '';
};
const DO = { point, back, film, skip, shut, next: () => (after() < ROOMS.length ? start(after()) : list()) };
document.addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (b?.dataset.do) return DO[b.dataset.do]();
  if (b?.dataset.room) return shut(), start(Number(b.dataset.room));
  if (e.target === $('over')) return shut();
  const g = e.target.closest?.('.thing');
  if (g) choose(g.dataset.k);
});
$('things').addEventListener('focusin', (e) => {
  const g = e.target.closest('.thing');
  if (g?.matches(':focus-visible') && g.dataset.k !== on) choose(g.dataset.k);
});
addEventListener('keydown', (e) => {
  if (e.isComposing || e.ctrlKey || e.metaKey || e.altKey) return;
  if (!$('over').hidden) {
    if (e.key === 'Escape') shut();
    return;
  }
  if (app.dataset.screen !== 'play') return;
  const free = phase === 'point' || phase === 'back';
  if (e.key.startsWith('Arrow')) {
    e.preventDefault();
    if (!free || busy) return;
    const s = stateAt(room(), n);
    const ks = Object.keys(s).filter((k) => shown[k].el.style.display !== 'none').sort((a, b) => s[a].x - s[b].x);
    const d = e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 1;
    const k = ks[(ks.indexOf(on) + d + ks.length) % ks.length];
    choose(k);
    shown[k].el.focus({ preventScroll: true });
  } else if ((e.key === 'Enter' || e.key === ' ') && !e.target.closest('button')) {
    e.preventDefault();
    $('keys').querySelector('.main:not(:disabled)')?.click();
  } else if (e.key === 'Escape') home();
  else if (e.key === 'm' || e.key === 'M') toggleSound();
});

/* ---- はじめの画面 ---- */
function title() {
  const d = countDone(log);
  $('goNote').textContent = d ? (d < ROOMS.length ? `つづき ${openTo() + 1}つめの部屋` : 'さいごの部屋をもう一度') : '1つめは、こぼれた麦茶';
  $('goList').hidden = !d;
  $('listNote').textContent = `${d}/${ROOMS.length}`;
}
function home() {
  run++;
  busy = false;
  phase = 'title';
  app.dataset.screen = 'title';
  title();
  $('go').focus({ preventScroll: true });
}
function toggleSound() {
  hush(sound.on);
  save(SOUND, sound.on);
  showSound();
}
function showSound() {
  $('sound').setAttribute('aria-pressed', sound.on);
  $('titleSound').setAttribute('aria-pressed', sound.on);
  $('titleSound').textContent = `音 ${sound.on ? '入' : '切'}`;
}
if (load(SOUND) === false) hush(true);
showSound();
title();
$('go').onclick = () => start(openTo());
$('goList').onclick = list;
$('goHelp').onclick = help;
$('home').onclick = home;
$('sound').onclick = $('titleSound').onclick = toggleSound;
