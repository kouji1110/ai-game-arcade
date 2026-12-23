/* そんなこと、言ってない: 1問ずつ・今日のうわさ。自分の一言は own.js。 */
import { FIELDS, JOIN, MOST, changed, lost, same, say, sentence, shortest, tell, walk, words } from './logic.js';
import { WEEK, seek, weekdayOf } from './daily.js';
import { MARU, face } from './faces.js';
import { board, goal, relay, teller } from './teller.js';
import { STAGES } from './stages.js';
import { PEOPLE } from './words.js';
import { golds, isGold, keep, markDaily, nextStage, once, report, save, solved, ymd } from './save.js';
import { $, award, calm, esc, go, live, mode, shout, toggleSound, tooth, turnNow, wait, where } from './screen.js';
import { play } from './sound.js';
import { dailyPhoto, stagePhoto } from './photo.js';
import { openOwn, ownTitle } from './own.js';

document.body.insertAdjacentHTML('beforeend', MARU);
const SETS = ['町の人に会う', '話す順番', '3人しかいない', '町じゅうで'];
const said = (who, text) => `${who}「${text}」`;

/* ---------- 1問 ---------- */
let q = null; // { kind, n, from, goal, cast, best, back }
let path = [];
let state = null;
let phase = 'play';
let tries = 0; // この問題で、話した回数（ヒントを出すころあい）
let hintFor = '';

function open(puzzle) {
  q = puzzle;
  tries = 0;
  go('play');
  mode('play');
  $('where').textContent = q.kind === 'daily' ? '今日のうわさ' : `${q.n + 1}　${SETS[q.n >> 3]}`;
  $('faces').style.setProperty('--cols', q.cast.length > 6 ? 4 : q.cast.length > 5 ? 3 : q.cast.length);
  $('faces').innerHTML = q.cast.map((id, i) => `<button class="hito" data-id="${id}"><span class="pic">${face(id)}</span><b>${PEOPLE[id].nick ?? PEOPLE[id].name}</b><em></em></button>`).join('');
  $('app').toggleAttribute('data-many', q.cast.length > 6);
  $('faces').className = q.cast.length < 3 ? 'few' : q.cast.length > 4 ? 'many' : '';
  begin();
  $('faces').firstChild.focus({ preventScroll: true });
  live(`${said(q.from.who, sentence(q.from))}。町では、こう言われています。${sentence(q.goal)}`);
}
function begin() {
  path = [];
  state = q.from;
  phase = 'play';
  hintFor = '';
  $('folk').hidden = false;
  $('after').hidden = true;
  board.set(state, { flip: false });
  teller('', `${q.from.who}の、はじめの一言`);
  paint();
}
function paint() {
  goal(q.goal, state);
  $('count').textContent = path.length ? `${path.length}人` : '';
  for (const b of $('faces').children) {
    const { id } = b.dataset;
    const known = save.met.includes(id);
    const p = PEOPLE[id];
    b.classList.toggle('just', path.at(-1) === id);
    b.lastChild.className = known ? '' : 'no';
    b.lastChild.textContent = known ? p.mark : '？';
    b.setAttribute('aria-label', `${p.name}に話す。くせは、${known ? p.habit : 'まだ分からない'}`);
    b.setAttribute('aria-disabled', String(path.at(-1) === id));
  }
  $('path').innerHTML = path.slice(-9).map((id) => `<li>${face(id)}</li>`).join('');
  $('undo').disabled = $('reset').disabled = !path.length;
  tip();
}
/** 顔の上の1行。決まりは、要るときに1つだけ。 */
function tip(text) {
  const first = $('faces').firstChild;
  const guide = q.kind === 'stage' && q.n === 0 && !save.met.length;
  first.classList.toggle('point', guide);
  $('undo').classList.remove('point');
  if (text) return ($('tip').innerHTML = text);
  if (guide) return ($('tip').innerHTML = 'そば屋さんに、話してみる');
  if (path.length && lost(state, q.goal, q.from) && !save.told.includes('undo')) {
    $('undo').classList.add('point');
    return ($('tip').innerHTML = 'ちがったら、1人もどせる');
  }
  if (hintFor) return ($('tip').innerHTML = hintFor);
  if (tries >= q.best * 2 + 2) return ($('tip').innerHTML = '<button id="hint">つぎは、だれに話す？</button>');
  return ($('tip').innerHTML = '');
}
function hint() {
  const way = lost(state, q.goal, q.from) ? null : shortest(state, q.goal, q.cast, 12, path.at(-1));
  hintFor = way?.len ? `つぎは、<b>${PEOPLE[way.path[0]].name}</b>` : '行きすぎています。<b>もどしてみる</b>';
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
    tip('同じ人は、つづけて話しません');
    live('同じ人は、つづけて話しません');
    return;
  }
  if (path.length >= MOST) {
    play('no');
    tip(`もう${MOST}人。はじめから、話しなおす`);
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
  if (isNew) b.lastChild.classList.add('new');
  const parts = changed(before, state);
  const w = words(state);
  live(`${say(PEOPLE[id], state)}　${parts.length ? `変わったのは、${parts.map((f) => w[f] + JOIN[f]).join('と')}` : '何も変わりません'}`);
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
  teller(path.at(-1) ?? '', `${q.from.who}の、はじめの一言`);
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
  await wait(700);
  if (me !== turnNow()) return;
  if (loud && !(await shout())) return;
  const last = !daily && nextStage() < 0;
  const count = n === 1 ? 'たった1人で、同じになった' : gold ? `いちばん短い${n}人で、同じになった` : `${n}人で、同じになった。いちばん短いのは${q.best}人`;
  $('folk').hidden = true;
  $('after').hidden = false;
  $('after').innerHTML =
    `<div class="yelp">${award(gold ? 'gold' : 'white', daily ? '' : q.n + 1)}<h3>${esc(q.from.who)}の返事</h3><p class="word">「${esc(q.back)}」</p></div>` +
    `<p class="note">${count}${gold && once('gold') ? '。<br>金歯が1本、入りました' : ''}</p>` +
    `<div class="pair"><button class="btn" id="again">もう一度</button><button class="btn main" id="next">${daily ? 'はじめの画面へ' : last ? '32問の一覧' : 'つぎの1問'}</button></div>`;
  play(gold ? 'gold' : 'tooth');
  $('again').onclick = () => {
    tries = 0;
    begin();
    $('faces').firstChild.focus({ preventScroll: true });
  };
  $('next').onclick = () => (daily ? title() : last ? list() : stage(q.n + 1 < STAGES.length && !save.best[q.n + 1] ? q.n + 1 : nextStage()));
  $('next').focus({ preventScroll: true });
  live(`${count}。${said(q.from.who, q.back)}`);
  if (daily) report(`今日のうわさ ${dateWords()}\nはじめ「${sentence(q.from)}」\n町では「${sentence(q.goal)}」\n${n}人で、こうなりました${gold ? '（いちばん短い人数）' : ''}。だれに、どの順で話した？`, await dailyPhoto(q, n, gold, dateWords()));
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
const BACK = ['そんなふうには、言っていません。', '半分も、合っていません。', '合っているのは、わたしの名前だけです。', 'だれから、聞いたんですか。', 'もう、それでいいです。', '町の人には、二度と話しません。', 'もう一度だけ、言います。ちがいます。'];
function daily() {
  const p = prepare(true);
  open({ ...p, kind: 'daily', goal: walk(p.from, p.path), back: BACK[weekdayOf(ymd())] });
}

/* ---------- ほかの画面 ---------- */
function title() {
  go('title');
  const n = nextStage();
  $('playName').textContent = !solved() ? 'はじめる' : n < 0 ? 'もう一度、解く' : 'つづき';
  $('playNote').textContent = !solved() ? '町の人に、話してみる' : n < 0 ? `金歯 ${golds()}/${STAGES.length}` : `${n + 1}問め　${SETS[n >> 3]}`;
  const day = '日月火水木金土'[weekdayOf(ymd())];
  $('dailyNote').textContent = save.day.on === ymd() ? `${save.day.n}人で、同じになった` : `${day}曜は、${WEEK[weekdayOf(ymd())].len}人で`;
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
  }).join('')}</div></section>`).join('');
}
function help() {
  const rows = [
    [face('soba'), '町の人は、1人に1つ、かならず同じ<b>くせ</b>で、話を変えます。顔を押すと、その人に伝わります。'],
    [face('kutsu'), '上の「町で言われていること」と、同じ文にします。だれに、どの順で話すか。同じ人は、つづけて話しません。'],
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
$('goPlay').onclick = () => stage(Math.max(0, nextStage()));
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
