/* じゃまする側の画面。1つの数を言うのに1秒（早口なら0.45秒）。決まりは gawa.js、相手と言うことは gawa-stages.js */
import { allDone, canSay, start, step, won } from './gawa.js';
import { SAYS, STAGES } from './gawa-stages.js';
import { INK, SKIN, onSkin, still } from './draw.js';
import { ready, sfx, speak } from './sound.js';

const SLUG = 'juubyou-damatte';
const KEY = `${SLUG}:gawa`;
const BEAT = 1000;
const FAST = 450;
const $ = (id) => document.getElementById(id);
const NAMES = { baa: 'ばあちゃん', kouchou: '校長先生', neko: 'ねこ', machi: '年が明けそうな町', kuku: '九九の子', kame: '部長', kushami: 'くしゃみの人', uso: 'おじさん' };

/** 覚えてあるもの: done[id] = うまくいったときの秒、heard = 答えを聞いたカード */
function read() {
  let x = null;
  try {
    x = JSON.parse(localStorage.getItem(KEY));
  } catch {
    /* 覚えていない */
  }
  const done = {};
  for (const s of STAGES) if (Number.isFinite(x?.done?.[s.id]) && x.done[s.id] > 0) done[s.id] = Math.round(x.done[s.id]);
  return { done, heard: Array.isArray(x?.heard) ? x.heard.filter((h) => typeof h === 'string').slice(0, 60) : [] };
}
const keep = () => {
  try {
    localStorage.setItem(KEY, JSON.stringify(mind));
  } catch {
    /* 覚えられなくても遊べる */
  }
};
let mind = read();
let at = 0;
let g = null; // logic の状態
let mode = 'off'; // ready run end
let next = null; // つぎの数のかわりに言わせるカード
let fast = false;
let due = 0;
let frame = 0;
let trail = [];
let mouths = [];
let photo = null;
let leave = () => {};
const stage = () => STAGES[at];
export const progress = () => ({ done: Object.keys(mind.done).length, all: STAGES.length });
/** まだの所から */
const first = () => Math.max(0, STAGES.findIndex((s) => !mind.done[s.id]));

export function setup(o) {
  ({ photo, leave } = o);
  $('gHome').addEventListener('click', () => leave());
  $('gList').addEventListener('click', list);
  $('gGo').addEventListener('click', run);
  $('gAgain').addEventListener('click', () => meet());
  $('gFast').addEventListener('click', () => {
    fast = !fast;
    $('gFast').setAttribute('aria-pressed', String(fast));
    if (mode === 'run') due = Math.min(due, performance.now() + (fast ? FAST : BEAT));
  });
  $('gCards').addEventListener('click', (e) => say(e.target.closest('button')?.dataset.card));
  $('gEnd').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.at) meet(Number(b.dataset.at));
    else if (b.dataset.do === 'again') meet();
    else if (b.dataset.do === 'list') list();
    else if (b.dataset.do === 'back') mode === 'end' ? meet() : ($('gEnd').hidden = true);
    else leave();
  });
}
export function open() {
  mind = read();
  $('app').dataset.screen = 'gawa';
  $('over').hidden = true;
  meet(first());
}
export function close() {
  mode = 'off';
  cancelAnimationFrame(frame);
}
/** キーボード: 1〜5 で言う、R でやりなおす */
export function key(e) {
  if (!$('gEnd').hidden) return;
  const n = Number(e.key);
  if (n >= 1 && n <= stage().cards.length) say(stage().cards[n - 1]);
  else if (e.key === 'r' || e.key === 'R') meet();
}

/* ---- 顔。口のとじた絵と、あいた絵を重ねておく ---- */
function faces() {
  let k = 0;
  $('gFaces').innerHTML = stage().who.map((w) => {
    const shots = [0, 0.45, 1].map((o) => {
      k += 1;
      return `<g class="shot">${still(w.id, o).replace(/(id="|url\(#)c(\d)/g, `$1g${k}c$2`)}</g>`;
    }).join('');
    return `<div class="gFace" style="--skin:${SKIN[w.id]};--on:${onSkin(w.id)}"><svg viewBox="0 0 400 400" preserveAspectRatio="xMidYMid meet" aria-hidden="true">${shots}</svg><p class="gNow" aria-hidden="true"></p><div class="gLine" aria-hidden="true"></div></div>`;
  }).join('');
  mouths = [...$('gFaces').children].map((el) => ({ el, shots: [...el.querySelectorAll('.shot')], from: 0, till: 0 }));
  mouths.forEach((m) => gape(m, 0));
}
const gape = (m, o) => m.shots.forEach((s, i) => (s.style.display = i === o ? '' : 'none'));
/** 0〜10 の、いまどこか。ねこは教えてくれない */
function lines() {
  g.all.forEach((s, i) => {
    const w = stage().who[i];
    const order = Array.from({ length: 11 }, (_, n) => (w.down ? 10 - n : n));
    mouths[i].el.querySelector('.gLine').innerHTML = w.mute
      ? '<em>いまいくつかは数えていてください</em>'
      : s.done !== null && stage().same
        ? `<em>${s.done}秒で押した</em>`
        : order.map((n) => `<i class="${s.n === n || (s.done !== null && n === (w.down ? 0 : 10)) ? 'is-now' : ''}${n === (w.down ? 0 : 10) ? ' is-end' : ''}${w.sharp && s.done === null && s.n !== n && Math.abs(s.n - n) <= w.sharp ? ' is-near' : ''}">${n}</i>`).join('');
    mouths[i].el.classList.toggle('is-mid', !!w.slow && s.rest === 0 && s.done === null && s.dir > 0);
  });
}
function shout(i, before, n, after, card) {
  const w = stage().who[i];
  const el = mouths[i].el.querySelector('.gNow');
  el.innerHTML = w.mute ? '<b class="is-word">にゃ</b>' : `${before ? `<small>${before}</small>` : ''}<b>${n}</b>${after ? `<small>${after}</small>` : ''}`;
  el.classList.toggle('is-answer', !!card);
  el.style.animation = 'none';
  void el.offsetWidth;
  el.style.animation = '';
  const now = performance.now();
  mouths[i].from = now;
  mouths[i].till = now + (fast ? 260 : 420);
  speak(w.id, w.mute ? 'にゃ' : `${before}${n}${after}`.slice(0, 4));
}

/* ---- 1人ぶん ---- */
function meet(n = at) {
  at = n;
  g = start(stage());
  mode = 'ready';
  next = null;
  trail = [];
  cancelAnimationFrame(frame);
  $('gEnd').hidden = true;
  $('gWhere').textContent = `${at + 1}/${STAGES.length}　${stage().who.map((w) => NAMES[w.id]).join('と')}`;
  $('gFaces').classList.toggle('is-two', stage().who.length > 1);
  faces();
  lines();
  $('gAim').textContent = stage().aim;
  $('gIntro').textContent = stage().intro;
  $('gIntro').hidden = false;
  $('gGo').hidden = false;
  $('gTools').hidden = true;
  $('gClock').textContent = '';
  $('gChat').textContent = '';
  cards();
  $('gGo').focus({ preventScroll: true });
}
const word = (card) => stage().ask?.[card] ?? SAYS[card][0];
/** 1回聞いた答えは、カードに残る */
function note(card) {
  if (!mind.heard.includes(`${stage().id}/${card}`)) return '';
  const w = stage().who;
  const fixed = w.map((x) => x.says?.[card]);
  if (fixed[0] !== undefined) return `「${fixed.join('」と「')}」と答える`;
  return stage().more?.[card] ?? SAYS[card][1];
}
function cards() {
  $('gCards').dataset.n = stage().cards.length;
  $('gCards').innerHTML = stage().cards.map((c, i) => `<button data-card="${c}"><b>${word(c)}</b><small>${note(c) || '答えは？'}</small><kbd>${i + 1}</kbd></button>`).join('');
  hand();
}
/** どのカードが、いま言えるか */
function hand() {
  for (const b of $('gCards').children) {
    const c = b.dataset.card;
    const used = g.used.some(([x]) => x === c);
    b.className = used ? 'is-used' : next === c ? 'is-next' : '';
    b.disabled = mode !== 'run' || !canSay(stage(), g, c);
  }
  $('gCards').classList.toggle('is-shut', mode === 'run' && g.quiet > 0);
  const left = stage().cards.length - g.used.length;
  $('gSay').textContent = mode === 'ready' ? '言えるのはどれも1回ずつ' : mode !== 'run' ? '' : next ? 'つぎに言います' : !left ? 'もう言うことがない' : g.quiet > 0 ? `いまは聞いてくれない　あと${g.quiet}つ` : g.t === 0 ? '' : '押すと、つぎの数のかわりに答える';
}
function run() {
  if (mode !== 'ready') return;
  ready();
  mode = 'run';
  $('gIntro').hidden = true;
  $('gGo').hidden = true;
  $('gTools').hidden = false;
  sfx.start();
  due = performance.now() + (fast ? FAST : BEAT);
  $('gClock').textContent = '0秒';
  hand();
  $('gCards').firstElementChild?.focus({ preventScroll: true });
  loop();
}
function say(card) {
  if (!card || mode !== 'run' || !canSay(stage(), g, card)) return;
  next = next === card ? null : card;
  sfx.pet();
  hand();
}
function loop() {
  cancelAnimationFrame(frame);
  const go = () => {
    const now = performance.now();
    if (mode === 'run' && now >= due) {
      beat();
      due = Math.max(due, now - 200) + (fast ? FAST : BEAT); // 画面をはなれていたあとに、まとめて数えない
    }
    for (const m of mouths) gape(m, now < m.till ? [1, 2, 1][Math.floor((now - m.from) / 110) % 3] : 0);
    if (mode === 'run' || mouths.some((m) => now < m.till + 60)) frame = requestAnimationFrame(go);
  };
  frame = requestAnimationFrame(go);
}
function beat() {
  const card = next;
  const was = g;
  next = null;
  g = step(stage(), g, card);
  const row = { card, n: [] };
  g.all.forEach((s, i) => {
    const w = stage().who[i];
    if (was.all[i].done !== null || s.say === null) return row.n.push(null);
    const [before, after] = s.say === 'answer' ? (w.ans[card] ?? ['', '']) : ['', ''];
    if (s.say === 'sneeze') shout(i, 'はくしょん！', '', '', false);
    else if (s.caught !== null) shout(i, `${s.caught}…いや`, s.n, '', true);
    else shout(i, before, s.n, after, s.say === 'answer');
    if (s.caught !== null) row.caught = true;
    row.n.push(s.say === 'sneeze' ? 'くしゃみ' : s.n);
    if (s.done !== null) mouths[i].el.classList.add('is-done');
  });
  row.deaf = !!card && g.all.every((s) => s.say !== 'answer');
  trail.push(row);
  $('gClock').textContent = `${g.t}秒`;
  if (card && !mind.heard.includes(`${stage().id}/${card}`)) {
    mind.heard.push(`${stage().id}/${card}`);
    keep();
    for (const b of $('gCards').children) if (b.dataset.card === card) b.querySelector('small').textContent = note(card);
  }
  // 答えたあとは、つい余計なこともしゃべる（そのあいだ、つぎの話は聞いていない）
  if (card && !row.deaf && stage().chat?.[card]) $('gChat').textContent = stage().chat[card];
  else if (g.quiet === 0) $('gChat').textContent = '';
  lines();
  hand();
  if (allDone(g)) finish();
}

/* ---- 押したあと ---- */
function finish() {
  mode = 'end';
  const s = stage();
  const ok = won(s, g);
  const ends = g.all.map((x) => x.done);
  const long = Math.max(...ends);
  const best = mind.done[s.id];
  const better = ok && (!best || (s.goal === 'max' ? long < best : long > best));
  if (better) mind.done[s.id] = long;
  keep();
  hand();
  setTimeout(() => {
    if (mode !== 'end') return;
    ok ? sfx.end() : sfx.stop();
    const line = ok ? s.win : s.lose;
    const top = ok && s.top === long;
    const last = at === STAGES.length - 1;
    const head = s.same
      ? ends[0] === ends[1] ? `<p class="gTime"><b>${long}</b>秒で、いっしょに押した</p>` : `<p class="gTime"><b>${Math.abs(ends[0] - ends[1])}</b>秒ずれた</p>`
      : `<p class="gTime">${NAMES[s.who[0].id]}の「10秒」は<b>${long}</b>秒</p>`;
    const far = s.goal === 'max' ? 'はやい' : '長い';
    const more = !ok ? `頼みは「${s.aim}」。` : s.same ? '' : top ? `これより${far}言い方はありません。` : `合格。でも、もっと${far}言い方があります（いちばんは${s.top}秒）。`;
    $('gEnd').innerHTML = `<div class="gPaper"><p class="gStamp${ok ? '' : ' is-no'}">${top ? 'これ以上なし！' : ok ? 'じゃま、成功' : 'もう少し'}</p>${head}<p class="said">${line}</p>${path()}${more ? `<p class="truth">${more}</p>` : ''}<div class="acts">${ok && !last ? `<button class="btn main" data-at="${at + 1}">次の人</button><button class="btn" data-do="again">もう1回</button>` : `<button class="btn main" data-do="again">もう1回</button>${last ? '' : `<button class="btn" data-at="${at + 1}">とばす</button>`}`}<button class="btn" data-do="list">ほかの人</button></div></div>`;
    $('gEnd').hidden = false;
    $('gEnd').querySelector('button').focus({ preventScroll: true });
    if (ok) void post(ends);
  }, fast ? 500 : 900);
}
/** 言った数を、ぜんぶならべる。どこで話しかけたかが分かる */
function path() {
  const s = stage();
  return `<div class="gPath">${s.who.map((w, i) => `<p>${s.who.length > 1 ? `<em>${NAMES[w.id]}</em>` : ''}${trail.map((r) => {
    const n = r.n[i];
    if (n === null) return '';
    return r.card ? `<u>${word(r.card)}</u>${r.deaf ? '<small>聞いていない</small>' : r.caught ? '<small>気づかれた</small>' : ''}<b>${n}</b>` : `<i>${n}</i>`;
  }).join('')}</p>`).join('')}</div>`;
}
async function post(ends) {
  const s = stage();
  const name = NAMES[s.who[0].id];
  const long = Math.max(...ends);
  const text = s.same
    ? `10秒を数えている人の、じゃまをするゲーム。\n${s.who.map((w) => NAMES[w.id]).join('と')}を${long}秒で同時に押させました。`
    : `10秒を数えている人の、じゃまをするゲーム。\n${name}が「10秒」だと思って押したのは${long}秒でした。${s.goal === 'free' ? (long === s.top ? '\nこれより長い言い方はありません。' : '\nもっと長くできますか。') : ''}`;
  const msg = { type: 'arcade:result', slug: SLUG, text };
  try {
    msg.image = await photo(s.who[0].id, `${long}秒`, `${name}の「10秒」`);
  } catch {
    /* 絵なしで送る */
  }
  try {
    parent.postMessage(msg, location.origin);
  } catch {
    /* ひとりで開いている */
  }
}
function list() {
  if (mode === 'run') meet(); // 数えているとちゅうなら、止めておく
  $('gEnd').innerHTML = `<div class="gPaper is-list"><h2>だれの、じゃまをする？</h2><div class="gRows">${STAGES.map((s, i) => `<button data-at="${i}" class="${i === at ? 'is-at' : ''}"><svg viewBox="70 60 260 240" preserveAspectRatio="xMidYMid slice" aria-hidden="true" style="background:${SKIN[s.who[0].id]};border-color:${INK}">${still(s.who[0].id, 0.7).replace(/(id="|url\(#)c(\d)/g, `$1l${i}c$2`)}</svg><span>${s.who.map((w) => NAMES[w.id]).join('と')}<small>${s.aim}</small></span><em>${mind.done[s.id] ? `${mind.done[s.id]}秒${s.top ? `<small>${mind.done[s.id] === s.top ? 'これ以上なし' : `いちばんは${s.top}秒`}</small>` : ''}` : ''}</em></button>`).join('')}</div><div class="acts"><button class="btn main" data-do="back">とじる</button><button class="btn" data-do="leave">はじめの画面</button></div></div>`;
  $('gEnd').hidden = false;
  $('gEnd').querySelector('button').focus({ preventScroll: true });
}
