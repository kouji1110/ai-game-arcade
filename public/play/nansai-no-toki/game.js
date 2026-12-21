// 何歳のときの話？: 画面の動きと保存。問題づくりは logic.js、材料は data.js（npm run onaji-data で作る）。
import { dailyPuzzle, practicePuzzle, scoreOf, markOf, totalOf, shareText, ROUNDS } from './logic.js';

const SLUG = 'nansai-no-toki';
const DATA = window.NANSAI_DATA;
const SCHEDULE = Array.isArray(window.NANSAI_SCHEDULE) ? window.NANSAI_SCHEDULE : [];
const $ = (id) => document.getElementById(id);
const app = $('app');

// ---------- 保存（かならず try/catch の中） ----------
function lsGet(key) {
  try {
    return localStorage.getItem(key);
  } catch (e) {
    return null;
  }
}
function lsSet(key, value) {
  try {
    localStorage.setItem(key, value);
  } catch (e) {}
}
function readJson(key) {
  try {
    return JSON.parse(lsGet(key) || 'null');
  } catch (e) {
    return null;
  }
}
const DAILY_KEY = 'arcade:daily:' + SLUG;
const jstYmd = () => new Date(Date.now() + 9 * 3600 * 1000).toISOString().slice(0, 10);
const shiftYmd = (ymd, n) => new Date(Date.parse(ymd + 'T00:00:00Z') + n * 86400e3).toISOString().slice(0, 10);
function loadDays() {
  const a = readJson(DAILY_KEY);
  if (!Array.isArray(a)) return [];
  return Array.from(new Set(a.filter((x) => typeof x === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(x)))).sort().slice(-400);
}
function addDay(ymd) {
  lsSet(DAILY_KEY, JSON.stringify(Array.from(new Set(loadDays().concat(ymd))).sort().slice(-400)));
}
// 1日休んでもつながる。2日続けて休むと終わり（src/lib/daily.ts と同じ数え方）
function currentStreak() {
  const set = new Set(loadDays());
  const today = jstYmd();
  let d = today;
  if (!set.has(d)) d = shiftYmd(today, -1);
  if (!set.has(d)) d = shiftYmd(today, -2);
  let n = 0;
  while (set.has(d)) {
    n++;
    const prev = shiftYmd(d, -1);
    d = set.has(prev) ? prev : shiftYmd(d, -2);
  }
  return n;
}
const streakLine = (n) => (n >= 2 ? n + '日続けています' : '今日が1日目。あしたは別の人です');
const cleanGuesses = (a) => (Array.isArray(a) ? a.slice(0, ROUNDS).map((x) => (Number.isInteger(x) && x >= 0 && x <= 130 ? x : null)) : []);
// { date, guesses: [年齢…] }（答えた分だけ）
function loadDaily(ymd) {
  const o = readJson(SLUG + ':daily');
  return o && o.date === ymd ? { date: ymd, guesses: cleanGuesses(o.guesses).filter((x) => x !== null) } : { date: ymd, guesses: [] };
}
const saveDaily = (d) => lsSet(SLUG + ':daily', JSON.stringify(d));
const loadBest = () => {
  const n = Number(lsGet(SLUG + ':best'));
  return Number.isFinite(n) && n > 0 ? Math.min(500, Math.floor(n)) : 0;
};
/** サイトの「あなたの記録」に出す短い文（40字まで）。 */
function publishRecord() {
  const best = loadBest();
  if (!best) return;
  const st = currentStreak();
  const label = 'さいこう ' + best + '点' + (st >= 2 ? '・連続 ' + st + '日' : '');
  try {
    localStorage.setItem('arcade:record:' + SLUG, JSON.stringify({ label: label.slice(0, 40), updatedAt: Date.now() }));
  } catch (e) {}
}
function postResult(text) {
  try {
    parent.postMessage({ type: 'arcade:result', slug: SLUG, text: text }, location.origin);
  } catch (e) {}
}

// ---------- 小さな道具 ----------
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const linesHtml = (lines) => lines.map((l) => '<p>' + esc(l) + '</p>').join('');
const mdOf = (ymd) => Number(ymd.slice(5, 7)) + '/' + Number(ymd.slice(8, 10));
const lifeLink = (slug, age) => '../../lives/' + encodeURIComponent(slug) + '/' + (age == null ? '' : '#age-' + age);
function setScreen(name) {
  app.dataset.screen = name;
  window.scrollTo(0, 0);
}

// ---------- 状態 ----------
// g = { mode, date, puzzle, guesses[], i, cur, shown }  shown = いまの問題の答えを見せている
let g = null;
let practiceN = 0;

function renderTitle() {
  const d = loadDaily(jstYmd());
  const done = d.guesses.length >= ROUNDS;
  $('dailySub').textContent = done ? '今日は済み・結果を見る' : d.guesses.length ? '続きから（' + d.guesses.length + '/' + ROUNDS + '）' : '今日の1人・5問。だれでも同じ問題';
  $('goDaily').classList.toggle('primary', !done);
  const line = $('streakLine');
  line.hidden = loadDays().length === 0;
  if (!line.hidden) line.textContent = streakLine(currentStreak()) + (loadBest() ? '・さいこう ' + loadBest() + '点' : '');
  setScreen('title');
}

function start(mode) {
  const ymd = jstYmd();
  const puzzle = mode === 'daily' ? dailyPuzzle(DATA, ymd, SCHEDULE) : practicePuzzle(DATA, (Date.now() % 100000) * 7 + practiceN++, g && g.puzzle.person.slug);
  if (!puzzle) return;
  const saved = mode === 'daily' ? loadDaily(ymd).guesses : [];
  g = { mode, date: ymd, puzzle, guesses: saved.slice(), i: saved.length, cur: 0, shown: false };
  if (g.i >= ROUNDS) return showResult();
  const p = puzzle.person;
  $('modeLabel').textContent = mode === 'daily' ? '今日の問題 ' + mdOf(ymd) : 'れんしゅう';
  $('who').style.setProperty('--hue', p.hue);
  $('lineWrap').style.setProperty('--hue', p.hue);
  $('whoName').textContent = p.name;
  $('whoBorn').textContent = p.born + '年生まれ・' + p.country + '・' + p.bornPlace + '。' + p.last + '歳まで書かれています';
  const r = $('range');
  r.max = String(p.last);
  $('ticks').innerHTML = ticks(p.last)
    .map((a) => '<span style="left:' + pct(a) + '%">' + a + '</span>')
    .join('');
  setScreen('play');
  showRound();
}

const pct = (age) => (g.puzzle.person.last ? (age / g.puzzle.person.last) * 100 : 0);
function ticks(last) {
  const step = last > 60 ? 20 : last > 24 ? 10 : 5;
  const out = [];
  for (let a = 0; a <= last; a += step) out.push(a);
  if (last - out[out.length - 1] >= step / 2) out.push(last);
  return out;
}

function showRound() {
  const r = g.puzzle.rounds[g.i];
  g.shown = false;
  g.cur = Math.round(g.puzzle.person.last / 2);
  $('roundLabel').textContent = g.i + 1 + ' / ' + ROUNDS + '問め';
  $('story').innerHTML = '<p class="story-h">この年の話</p>' + linesHtml(r.lines);
  $('answer').hidden = true;
  $('pick').classList.remove('done');
  $('range').disabled = false;
  $('btnGo').textContent = 'これに決める';
  renderPick();
  renderScore();
}

function renderScore() {
  $('scoreNum').textContent = String(totalOf(g.puzzle, g.guesses));
}

/** 線の上の印: 答えが出た年（人物の色）と、いまの問題のあなたの答え・正解。 */
function renderMarks() {
  const p = g.puzzle;
  const html = [];
  g.guesses.forEach((guess, k) => {
    if (k === g.i && !g.shown) return;
    const r = p.rounds[k];
    const cls = k === g.i ? 'mk ans now' : 'mk ans';
    html.push('<span class="' + cls + '" style="left:' + pct(r.age) + '%" title="' + r.age + '歳"><b>' + r.age + '</b></span>');
  });
  if (g.shown) html.push('<span class="mk you" style="left:' + pct(g.guesses[g.i]) + '%"><b>あなた</b></span>');
  $('marks').innerHTML = html.join('');
}

function renderPick() {
  const p = g.puzzle.person;
  const r = $('range');
  r.value = String(g.cur);
  $('readAge').textContent = String(g.cur);
  $('readYear').textContent = p.born + g.cur + '年';
  r.style.setProperty('--at', pct(g.cur) + '%');
  r.setAttribute('aria-valuetext', g.cur + '歳（' + (p.born + g.cur) + '年）');
  renderMarks();
}

function nudge(d) {
  if (!g || g.shown || app.dataset.screen !== 'play') return;
  g.cur = Math.max(0, Math.min(g.puzzle.person.last, g.cur + d));
  renderPick();
}

function decide() {
  if (!g) return;
  if (g.shown) return next();
  const r = g.puzzle.rounds[g.i];
  g.guesses[g.i] = g.cur;
  g.shown = true;
  if (g.mode === 'daily') saveDaily({ date: g.date, guesses: g.guesses });
  const d = Math.abs(g.cur - r.age);
  const pts = scoreOf(g.cur, r.age);
  const head = d === 0 ? 'ぴったり' : d <= 2 ? 'おしい' : d <= 5 ? 'ちかい' : 'はなれていました';
  const a = $('answer');
  a.innerHTML =
    '<p class="ans-mark">' + markOf(g.cur, r.age) + '</p>' +
    '<div class="ans-txt"><p class="ans-h">' + head + '<span>+' + pts + '点</span></p>' +
    '<p class="ans-s">' + r.age + '歳（' + r.year + '年）の話。' + (d ? 'あなたは ' + g.cur + '歳、' + d + '年ちがい' : 'あなたも ' + g.cur + '歳') + '</p></div>';
  a.hidden = false;
  $('pick').classList.add('done');
  $('range').disabled = true;
  $('readAge').textContent = String(r.age);
  $('readYear').textContent = r.year + '年';
  $('btnGo').textContent = g.i + 1 < ROUNDS ? '次の年へ' : '結果を見る';
  renderMarks();
  renderScore();
  $('btnGo').focus({ preventScroll: true });
}

function next() {
  g.i++;
  if (g.i < ROUNDS) {
    showRound();
    window.scrollTo(0, 0);
    return;
  }
  finish();
}

function finish() {
  const total = totalOf(g.puzzle, g.guesses);
  if (g.mode === 'daily') {
    addDay(g.date);
    if (total > loadBest()) lsSet(SLUG + ':best', String(total));
    publishRecord();
  }
  const label = g.mode === 'daily' ? mdOf(g.date) : 'れんしゅう';
  postResult(shareText(g.puzzle, g.guesses, label));
  showResult();
}

function showResult() {
  const p = g.puzzle;
  const person = p.person;
  const total = totalOf(p, g.guesses);
  const daily = g.mode === 'daily';
  const head = total >= 450 ? 'この人を、よく知っている' : total >= 350 ? 'だいたい分かってきた' : total >= 200 ? 'まだ知らないところがある' : 'この人のことは、まだ知らない';
  const order = p.rounds.map((r, k) => ({ r, k })).sort((a, b) => a.r.age - b.r.age);
  const items = order
    .map(({ r, k }) => {
      const guess = g.guesses[k];
      const d = Math.abs(guess - r.age);
      return (
        '<li class="r-item"><div class="r-age"><b>' + r.age + '</b><span>歳・' + r.year + '年</span></div>' +
        '<div class="r-body"><div class="r-lines">' + linesHtml(r.lines) + '</div>' +
        '<p class="r-you"><span class="r-mk">' + markOf(guess, r.age) + '</span>あなた ' + guess + '歳' + (d ? '（' + d + '年ちがい）' : '') + '・' + scoreOf(guess, r.age) + '点</p>' +
        '<a class="r-read" href="' + lifeLink(person.slug, r.age) + '" target="_top">この年の前後を読む</a></div></li>'
      );
    })
    .join('');
  const marks = p.rounds.map((r, k) => markOf(g.guesses[k], r.age)).join('');
  const foot = daily ? '<p class="r-note">' + streakLine(currentStreak()) + '</p>' : '';
  $('resultIn').innerHTML =
    '<div class="r-head hue" style="--hue:' + person.hue + '"><p class="r-who">' + esc(person.name) + '・' + person.born + '年生まれ</p>' +
    '<p class="r-total"><b>' + total + '</b><span>点／500</span></p><p class="r-marks" aria-label="5問の印">' + marks + '</p><h2>' + head + '</h2></div>' +
    '<a class="btn hi r-life" href="' + lifeLink(person.slug) + '" target="_top">' + esc(person.short) + 'の一生を、0歳から読む</a>' +
    '<h3 class="r-sec">5つの年（年齢の順）</h3><ol class="r-list hue" style="--hue:' + person.hue + '">' + items + '</ol>' +
    '<div class="r-btns"><button class="btn" id="rMore">' + (daily ? 'れんしゅうで別の人' : '別の人でもう1回') + '</button>' +
    '<button class="btn quiet" id="rHome">タイトルへ</button></div>' + foot;
  $('rMore').onclick = () => start('practice');
  $('rHome').onclick = renderTitle;
  setScreen('result');
}

// ---------- つなぐ ----------
$('goDaily').addEventListener('click', () => start('daily'));
$('goPractice').addEventListener('click', () => start('practice'));
$('btnHome').addEventListener('click', renderTitle);
$('btnGo').addEventListener('click', decide);
$('range').addEventListener('input', (ev) => {
  if (!g || g.shown) return;
  g.cur = Number(ev.target.value) | 0;
  renderPick();
});
document.querySelectorAll('.sbtn').forEach((b) => b.addEventListener('click', () => nudge(Number(b.dataset.d))));
document.addEventListener('keydown', (ev) => {
  if (ev.ctrlKey || ev.metaKey || ev.altKey) return;
  const onBtn = ev.target instanceof Element && ev.target.closest('button, a');
  if (ev.key === ' ' && !onBtn) ev.preventDefault();
  if (app.dataset.screen !== 'play' || !g) return;
  const step = { ArrowLeft: -1, ArrowRight: 1, ArrowDown: -5, ArrowUp: 5 }[ev.key];
  if (step && ev.target === $('range') && Math.abs(step) === 1) return; // 線そのものが動かす
  if (step) {
    ev.preventDefault();
    nudge(step);
  } else if (ev.key === 'Enter' && !onBtn) {
    ev.preventDefault();
    decide();
  }
});

if (!DATA || !DATA.people) {
  $('dailySub').textContent = '読みこめませんでした。ページを開きなおしてください';
  $('goDaily').disabled = true;
  $('goPractice').disabled = true;
} else renderTitle();
publishRecord();
