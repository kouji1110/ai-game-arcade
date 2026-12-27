/* そんなこと、言ってない: 1問ずつ・今日のうわさ。自分の一言は own.js。 */
import { FIELDS, JOIN, MOST, changed, lost, preview, same, say, sentence, shortest, tell, walk, words } from './logic.js';
import { WEEK, seek, weekdayOf } from './daily.js';
import { MARU, face } from './faces.js';
import { board, goal, relay, teller, trail } from './teller.js';
import { STAGES } from './stages.js';
import { PEOPLE } from './words.js';
import { golds, isGold, keep, markDaily, nextStage, once, report, save, solved, ymd } from './save.js';
import { $, award, calm, esc, go, live, mode, mouth, openMouth, toggleSound, tooth, turnNow, wait, where } from './screen.js';
import { play } from './sound.js';
import { dailyPhoto, stagePhoto } from './photo.js';
import { openOwn, ownTitle } from './own.js';
import { ending } from './end.js';

document.body.insertAdjacentHTML('beforeend', MARU);
const SETS = ['町の人に会う', '話す順番', '3人しかいない', '町じゅうで'];
const said = (who, text) => `${who}「${text}」`;

/* ---------- 1問 ---------- */
let q = null; // { kind, n, from, goal, cast, best, back }
let path = [];
let state = null;
let phase = 'play';
let tries = 0; // この問題で話した回数（ヒントを出すころあい）
let hintFor = '';

function open(puzzle) {
  q = puzzle;
  tries = 0;
  go('play');
  mode('play');
  $('where').textContent = q.kind === 'daily' ? '今日' : `${q.n + 1}`;
  $('faces').style.setProperty('--cols', q.cast.length > 6 ? 4 : q.cast.length > 5 ? 3 : q.cast.length);
  $('faces').innerHTML = q.cast.map((id, i) => `<button class="hito" data-id="${id}"><span class="pic">${face(id)}</span><b><span></span></b><em></em></button>`).join('');
  $('app').toggleAttribute('data-many', q.cast.length > 6);
  $('faces').className = q.cast.length < 3 ? 'few' : q.cast.length > 4 ? 'many' : '';
  begin();
  $('faces').firstChild.focus({ preventScroll: true });
  live(`${said(q.from.who, sentence(q.from))}。町ではこう言われています。${sentence(q.goal)}`);
}
function begin() {
  path = [];
  state = q.from;
  phase = 'play';
  hintFor = '';
  $('app').removeAttribute('data-done');
  $('folk').hidden = false;
  $('after').hidden = true;
  board.set(state, { flip: false });
  teller('', `${q.from.who}のはじめの一言`);
  paint();
}
/** 話せるのは、あと何人か。はじめから見えている。 */
const room = () => {
  const left = q.best - path.length;
  return left >= 0 ? `あと${left}人` : `＋${-left}人`;
};
function paint() {
  goal(q.goal, state);
  trail(path, q.best);
  $('count').textContent = room();
  for (const b of $('faces').children) {
    const { id } = b.dataset;
    const known = save.met.includes(id);
    const just = path.at(-1) === id;
    const p = PEOPLE[id];
    const [pic, line, mark] = b.children;
    b.classList.toggle('just', just);
    b.classList.toggle('known', known);
    b.classList.toggle('turn', known && !just && preview(id, state) !== 'そのまま');
    mark.className = known ? '' : 'no';
    mark.textContent = known ? p.mark : '？';
    // くせが分かった人は、名前の代わりに「いま話すと、こうなる」。まだの人は、話してみるまで分からない
    const next = just ? '続けては話さない' : known ? preview(id, state) : (p.nick ?? p.name);
    line.firstChild.textContent = next;
    b.setAttribute('aria-label', `${p.name}に話す。${just ? 'いま話したので、つづけては話さない' : known ? `くせは${p.habit}。いま話すと、${next}` : 'くせはまだ分からない'}`);
    b.setAttribute('aria-disabled', String(just));
    pic.classList.toggle('dim', just);
  }
  fit();
  $('undo').disabled = $('reset').disabled = !path.length;
  tip();
}
/** 長い言葉は、少し細くして、となりにぶつからないようにする。 */
function fit() {
  const lines = [...$('faces').querySelectorAll('b')].map((b) => [b.firstChild, b.clientWidth, b.firstChild.offsetWidth]);
  for (const [text, room, need] of lines) text.style.transform = need > room ? `scaleX(${Math.max(0.6, room / need).toFixed(3)})` : '';
}
addEventListener('resize', () => q && fit());
/** 「1人もどす」のとなりの、短い1行。決まりは、要るときに1つだけ。 */
function tip(text) {
  const first = $('faces').firstChild;
  const guide = q.kind === 'stage' && q.n === 0 && !save.met.length;
  first.classList.toggle('point', guide);
  $('undo').classList.remove('point');
  if (text) return ($('tip').innerHTML = text);
  if (guide) return ($('tip').innerHTML = 'そば屋さんに話してみる');
  if (path.length && lost(state, q.goal, q.from) && !save.told.includes('undo')) {
    $('undo').classList.add('point');
    return ($('tip').innerHTML = 'ちがったら、1人もどせる');
  }
  if (q.kind === 'stage' && q.n === 1 && !path.length && !save.best[1]) return ($('tip').innerHTML = '顔の下は話すとどうなるか');
  if (path.length >= q.best && !save.told.includes('over')) {
    if (path.length > q.best) once('over');
    return ($('tip').innerHTML = 'いちばん短い人数は過ぎました（金歯はなし）。<br>まだ解けます');
  }
  if (hintFor) return ($('tip').innerHTML = hintFor);
  if (tries >= q.best * 2 + 2) return ($('tip').innerHTML = '<button id="hint">つぎはだれに話す？</button>');
  return ($('tip').innerHTML = '');
}
function hint() {
  const way = lost(state, q.goal, q.from) ? null : shortest(state, q.goal, q.cast, 12, path.at(-1));
  hintFor = way?.len ? `つぎは<b>${PEOPLE[way.path[0]].name}</b>` : 'ここからは着きません。<b>もどす</b>';
  tip();
}

let busy = 0;
async function talk(id) {
  if (phase !== 'play') return;
  const b = $('faces').querySelector(`[data-id="${id}"]`);
  if (!b) return;
  if (path.at(-1) === id) {
    play('no');
    b.classList.remove('shy');
    void b.offsetWidth;
    b.classList.add('shy');
    tip('同じ人はつづけて話さない');
    live('同じ人はつづけて話しません');
    return;
  }
  if (path.length >= MOST) {
    play('no');
    tip(`もう${MOST}人。はじめからどうぞ`);
    return;
  }
  const before = state;
  const me = ++busy;
  path.push(id);
  tries++;
  hintFor = '';
  state = tell(id, state);
  const isNew = !save.met.includes(id);
  if (isNew) save.met.push(id);
  if (isNew) keep();
  play(id);
  teller(id);
  b.classList.add('talk');
  setTimeout(() => b.classList.remove('talk'), 700);
  paint();
  if (isNew) b.lastElementChild.classList.add('new');
  const parts = changed(before, state);
  const w = words(state);
  live(`${say(PEOPLE[id], state)}　${parts.length ? `変わったのは${parts.map((f) => w[f] + JOIN[f]).join('と')}` : '何も変わりません'}`);
  const done = same(state, q.goal);
  if (done) phase = 'done';
  const screen = turnNow();
  await board.set(state);
  if (done && me === busy && screen === turnNow()) finish();
}
function back(all) {
  if (phase !== 'play' || !path.length) return;
  busy++;
  if ($('undo').classList.contains('point')) once('undo');
  path = all ? [] : path.slice(0, -1);
  hintFor = '';
  state = walk(q.from, path);
  play('back');
  teller(path.at(-1) ?? '', `${q.from.who}のはじめの一言`);
  board.set(state);
  paint();
  live(`${all ? 'はじめから' : '1人もどしました'}。${sentence(state)}`);
}

/* ---------- 同じになった ---------- */
const dateWords = () => `${Number(ymd().slice(5, 7))}/${Number(ymd().slice(8))}（${'日月火水木金土'[weekdayOf(ymd())]}）`;
async function finish() {
  const me = turnNow();
  const n = path.length;
  const gold = n === q.best;
  const mine = [...path];
  play('same');
  for (const [i, f] of FIELDS.entries()) if (!calm()) $('board').querySelector(`[data-f="${f}"]`).animate([{ transform: 'none' }, { transform: 'translateY(-9px)' }, { transform: 'none' }], { duration: 320, delay: i * 60, easing: 'ease-out' });
  const daily = q.kind === 'daily';
  // 今日の分と、8問ごとの終わり（はじめて解いたとき）には、大口が開く
  const loud = daily || (q.n % 8 === 7 && !save.best[q.n]);
  if (daily) {
    const kept = save.day.on === ymd() ? save.day.n : 0;
    save.day = { on: ymd(), n: kept ? Math.min(kept, n) : n };
    markDaily();
  } else {
    const kept = save.best[q.n];
    save.best[q.n] = kept ? Math.min(kept, n) : n;
  }
  keep();
  await wait(420);
  if (me !== turnNow()) return;
  // いちばんさいごの問題のあとは、おわりの画面へ
  const end = !daily && nextStage() < 0;
  const count = n === 1 ? 'たった1人で、同じになった' : gold ? `いちばん短い${n}人で、同じになった` : `${n}人で、同じになった。いちばん短いのは${q.best}人`;
  const prize = award(gold ? 'gold' : 'white', daily ? '' : q.n + 1);
  $('app').setAttribute('data-done', '');
  $('folk').hidden = true;
  $('after').hidden = false;
  $('after').className = loud ? 'loud' : '';
  $('after').innerHTML =
    `<div class="yelp">${loud ? mouth() : prize}<h3>${esc(q.from.who)}の返事</h3><p class="word">「${esc(q.back)}」</p></div>` +
    `<p class="note">${loud ? prize : ''}<span>${count}${gold && once('gold') ? '。<br>金歯が1本、入りました' : ''}</span></p>` +
    `<div class="pair"><button class="btn" id="again">もう一度</button><button class="btn main" id="next">${daily ? 'はじめの画面へ' : end ? 'おわりの画面' : 'つぎの1問'}</button></div>`;
  if (loud) openMouth($('after').querySelector('.mouth'));
  play(gold ? 'gold' : 'tooth');
  $('again').onclick = () => {
    tries = 0;
    begin();
    $('faces').firstChild.focus({ preventScroll: true });
  };
  $('next').onclick = () => (daily ? title() : end ? ending({ more: list, own: openOwn }) : stage(q.n + 1 < STAGES.length && !save.best[q.n + 1] ? q.n + 1 : nextStage()));
  $('next').focus({ preventScroll: true });
  live(`${count}。${said(q.from.who, q.back)}`);
  if (daily) report(`今日のうわさ ${dateWords()}\nはじめ「${sentence(q.from)}」\n町では「${sentence(q.goal)}」\n${n}人で、こうなりました${gold ? '（いちばん短い人数）' : ''}。だれにどの順で話した？`, await dailyPhoto(q, n, gold, dateWords()));
  else report(`「${sentence(q.from)}」が、${n}人で「${sentence(q.goal)}」に。\n${said(q.from.who, q.back)}`, await stagePhoto(q, mine));
}

/* ---------- 問題を選ぶ ---------- */
function stage(n) {
  const s = STAGES[n];
  open({ ...s, kind: 'stage', n, goal: walk(s.from, s.path) });
}
let today = null;
/** 日曜の問題は、さがすのに少しかかる。はじめの画面にいる間に、少しずつ。 */
function prepare(finishNow) {
  if (today?.on !== ymd()) today = { on: ymd(), search: seek(ymd()), puzzle: null };
  const mine = today;
  const until = performance.now() + (finishNow ? Infinity : 8);
  while (!mine.puzzle && performance.now() < until) {
    const step = mine.search.next();
    if (step.done) mine.puzzle = step.value;
  }
  if (!mine.puzzle) setTimeout(prepare, 30);
  return mine.puzzle;
}
const BACK = ['そんなふうには言っていません。', '半分も合っていません。', '合っているのは、わたしの名前だけです。', 'だれから聞いたんですか。', 'もうそれでいいです。', '町の人には二度と話しません。', 'もう一度だけ言います。ちがいます。'];
function daily() {
  const p = prepare(true);
  open({ ...p, kind: 'daily', goal: walk(p.from, p.path), back: BACK[weekdayOf(ymd())] });
}

/* ---------- ほかの画面 ---------- */
function title() {
  go('title');
  const n = nextStage();
  $('playName').textContent = !solved() ? 'はじめる' : n < 0 ? 'もう一度、解く' : 'つづき';
  $('playNote').textContent = !solved() ? '町の人に話してみる' : n < 0 ? `金歯 ${golds()}/${STAGES.length}本` : `${n + 1}問め　${SETS[n >> 3]}`;
  const day = '日月火水木金土'[weekdayOf(ymd())];
  $('dailyNote').textContent = save.day.on === ymd() ? `${save.day.n}人で、同じになった` : `${day}曜は${WEEK[weekdayOf(ymd())].len}人で`;
  ownTitle();
  setTimeout(prepare, 500);
}
function list() {
  go('list');
  $('listCount').textContent = `${solved()}本・金歯${golds()}本`;
  $('teeth').innerHTML = SETS.map((name, k) => `<section><h2>${name}</h2><div>${STAGES.slice(k * 8, k * 8 + 8).map((_, i) => {
    const at = k * 8 + i;
    const kind = isGold(at) ? 'gold' : save.best[at] ? 'white' : 'no';
    return `<button class="${kind}" data-stage="${at}" aria-label="${at + 1}問め。${{ gold: 'いちばん短い人数で解いた', white: '解いた', no: 'まだ' }[kind]}"><svg viewBox="0 0 100 92" preserveAspectRatio="none" aria-hidden="true">${tooth(kind)}</svg><b>${at + 1}</b></button>`;
  }).join('')}</div></section>`).join('') + (nextStage() < 0 ? '<button class="btn main" id="seeEnd">そろった歯を見る</button>' : '');
}
function help() {
  const rows = [
    [face('soba'), '町の人は、1人に1つ、かならず同じ<b>くせ</b>で、話を変えます。顔を押すと、その人に伝わります。'],
    [face('kutsu'), '上の「めざす文」と同じ文にします。町ではもうそう言われています。だれにどの順で話すか。顔の下はいま話すとどうなるか。同じ人はつづけて話しません。'],
    [`<svg viewBox="0 0 100 100" aria-hidden="true"><g transform="translate(6 4) scale(.88)">${tooth('gold')}</g></svg>`, 'いちばん短い人数で同じにすると、<b>金歯</b>になります。'],
  ];
  $('card').innerHTML = `<h2 id="cardTitle">遊び方</h2><ol>${rows.map(([p, t]) => `<li><span>${p}</span><p>${t}</p></li>`).join('')}</ol><button class="btn" id="closeCard">とじる</button>`;
  $('sheet').hidden = false;
  $('closeCard').focus();
}
const closeCard = () => {
  if ($('sheet').hidden) return false;
  $('sheet').hidden = true;
  $('goHelp').focus();
  return true;
};

/* ---------- 押す ---------- */
$('goPlay').onclick = () => (nextStage() < 0 ? list() : stage(nextStage()));
$('goDaily').onclick = daily;
$('goOwn').onclick = openOwn;
$('goList').onclick = list;
$('goHelp').onclick = help;
$('home').onclick = title;
$('sound').onclick = toggleSound;
$('undo').onclick = () => back(false);
$('reset').onclick = () => back(true);
$('faces').addEventListener('click', (e) => {
  const b = e.target.closest('.hito');
  if (b) talk(b.dataset.id);
});
$('tip').addEventListener('click', (e) => e.target.closest('#hint') && hint());
$('teeth').addEventListener('click', (e) => {
  const b = e.target.closest('[data-stage]');
  if (b) stage(Number(b.dataset.stage));
  if (e.target.closest('#seeEnd')) ending({ more: list, own: openOwn });
});
document.addEventListener('click', (e) => {
  if (e.target.closest('[data-home]')) title();
  if (e.target.closest('#closeCard') || e.target.id === 'sheet') closeCard();
});
document.addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey || /^(INPUT|SELECT)$/.test(e.target.tagName)) return;
  const key = e.key.toLowerCase();
  if (key === 'escape') return closeCard() || where() === 'title' || title();
  if (key === 'm') return toggleSound();
  if (where() !== 'play' || !q || $('folk').hidden) return;
  if (/^[1-8]$/.test(key)) talk(q.cast[Number(key) - 1]);
  else if (key === 'backspace' || key === 'z') back(false);
  else if (key === 'r') back(true);
  else if (/^arrow/.test(key)) {
    const all = [...$('faces').children];
    const at = all.indexOf(document.activeElement);
    const cols = getComputedStyle($('faces')).gridTemplateColumns.split(' ').length;
    const to = at < 0 ? 0 : at + { arrowright: 1, arrowleft: -1, arrowdown: cols, arrowup: -cols }[key];
    all[Math.max(0, Math.min(all.length - 1, to))].focus();
    e.preventDefault();
  }
});
addEventListener('touchmove', (e) => e.touches.length > 1 && e.preventDefault(), { passive: false });

relay();
title();
