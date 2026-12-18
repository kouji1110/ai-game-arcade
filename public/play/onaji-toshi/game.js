// 同じ年の4人: 画面の動きと保存。問題づくりは logic.js、材料は data.js（npm run onaji-data で作る）。
import { dailyPuzzle, practicePuzzle, countRight, findCrossings } from './logic.js';

const SLUG = 'onaji-toshi';
const DATA = window.ONAJI_TOSHI_DATA;
const SCHEDULE = Array.isArray(window.ONAJI_TOSHI_SCHEDULE) ? window.ONAJI_TOSHI_SCHEDULE : [];
const MAX_WRONG = 3;
const $ = (id) => document.getElementById(id);
const app = $('app');
const LETTERS = ['A', 'B', 'C', 'D'];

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
function jstYmd() {
  return new Date(Date.now() + 9 * 3600 * 1000).toISOString().slice(0, 10);
}
function shiftYmd(ymd, n) {
  return new Date(Date.parse(ymd + 'T00:00:00Z') + n * 86400e3).toISOString().slice(0, 10);
}
function loadDays() {
  const a = readJson(DAILY_KEY);
  if (!Array.isArray(a)) return [];
  return Array.from(new Set(a.filter((x) => typeof x === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(x)))).sort().slice(-400);
}
function addDay(ymd) {
  lsSet(DAILY_KEY, JSON.stringify(Array.from(new Set(loadDays().concat(ymd))).sort().slice(-400)));
}
// 1日休んでもつながる（休んだ日は数えない）。2日続けて休むと終わり（src/lib/daily.ts と同じ数え方）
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
const streakLine = (n) => (n >= 2 ? n + '日続けています' : '今日が1日目。あしたも来ると2日続きます');
// { date, wrong, finished, revealed }
function loadDaily(ymd) {
  const o = readJson(SLUG + ':daily');
  if (o && o.date === ymd) return { date: ymd, wrong: Math.min(MAX_WRONG, o.wrong | 0), finished: !!o.finished, revealed: !!o.revealed };
  return { date: ymd, wrong: 0, finished: false, revealed: false };
}
function saveDaily(d) {
  lsSet(SLUG + ':daily', JSON.stringify(d));
}
/** サイトの「あなたの記録」に出す短い文（40字まで）。 */
function publishRecord() {
  const days = loadDays();
  if (!days.length) return;
  const st = currentStreak();
  const label = st >= 2 ? '連続 ' + st + '日' : '解いた日 ' + days.length + '日';
  try {
    localStorage.setItem('arcade:record:' + SLUG, JSON.stringify({ label: label.slice(0, 40), updatedAt: Date.now() }));
  } catch (e) {}
}
/** 1回終わるごとに、ページの「いまの結果を送る」へ知らせる（200字・4行まで）。 */
function postResult(text) {
  try {
    parent.postMessage({ type: 'arcade:result', slug: SLUG, text: text }, location.origin);
  } catch (e) {}
}

// ---------- 小さな道具 ----------
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const linesHtml = (lines) => lines.map((l) => '<span class="ln">' + esc(l) + '</span>').join('');
const setScreen = (name) => {
  app.dataset.screen = name;
  window.scrollTo(0, 0);
};
const mdOf = (ymd) => Number(ymd.slice(5, 7)) + '/' + Number(ymd.slice(8, 10));

// ---------- 状態 ----------
// g = { mode: 'daily'|'practice', date, puzzle, guess[4], selE, selP, wrong, lastRight, revealed, done }
let g = null;
let practiceN = 0;

// ---------- タイトル ----------
function renderTitle() {
  const ymd = jstYmd();
  const d = loadDaily(ymd);
  $('dailySub').textContent = d.finished ? '今日は済み・もう一度見る' : d.wrong ? '1問・まちがい ' + d.wrong + '回' : '1問・今日はだれでも同じ問題';
  $('goDaily').classList.toggle('primary', !d.finished);
  const line = $('streakLine');
  const st = currentStreak();
  line.hidden = loadDays().length === 0;
  if (!line.hidden) line.textContent = streakLine(st);
  setScreen('title');
}

// ---------- 遊ぶ ----------
function start(mode) {
  const ymd = jstYmd();
  let puzzle;
  if (mode === 'daily') puzzle = dailyPuzzle(DATA, ymd, SCHEDULE);
  else puzzle = practicePuzzle(DATA, (Date.now() % 100000) * 7 + practiceN++);
  if (!puzzle) return;
  const d = loadDaily(ymd);
  g = {
    mode,
    date: ymd,
    puzzle,
    guess: [-1, -1, -1, -1],
    selE: -1,
    selP: -1,
    wrong: mode === 'daily' ? d.wrong : 0,
    lastRight: -1,
    revealed: false,
    done: false,
  };
  if (mode === 'daily' && d.finished) {
    g.guess = puzzle.entries.map((e) => e.answer);
    g.revealed = d.revealed;
    g.done = true;
    return showResult(true);
  }
  $('modeLabel').textContent = mode === 'daily' ? '今日の問題' : 'れんしゅう';
  $('subLabel').textContent = mode === 'daily' ? mdOf(ymd) : '記録はつきません';
  $('yearNum').innerHTML = puzzle.year + '<small>年</small>';
  renderPeople();
  render();
  setScreen('play');
}

function renderPeople() {
  const p = g.puzzle.people;
  $('people').innerHTML = p
    .map(
      (x, i) =>
        '<button class="person hue" style="--hue:' + x.hue + '" data-p="' + i + '">' +
        '<span class="p-top"><span class="letter">' + LETTERS[i] + '</span><span class="p-name">' + esc(x.short) + '</span><span class="p-link" hidden></span></span>' +
        '<span class="p-full">' + esc(x.name) + '</span>' +
        '<span class="p-age">' + x.age + '<small>歳</small></span>' +
        '<span class="p-born">' + x.born + '年生まれ・' + esc(x.country) + '・' + esc(x.bornPlace) + '</span>' +
        '</button>',
    )
    .join('');
  $('chips').innerHTML = p
    .map(
      (x, i) =>
        '<button class="chip hue" style="--hue:' + x.hue + '" data-p="' + i + '" aria-label="' + LETTERS[i] + ' ' + esc(x.name) + ' ' + x.age + '歳">' +
        '<b>' + LETTERS[i] + ' ' + esc(x.short) + '</b><span>' + x.age + '歳</span></button>',
    )
    .join('');
  $('entries').innerHTML = g.puzzle.entries
    .map(
      (e, i) =>
        '<li><button class="entry hue" data-e="' + i + '"><span class="e-head"><span class="e-no">' + (i + 1) + '</span><span class="e-who"></span></span>' +
        '<span class="e-lines">' + linesHtml(e.lines) + '</span></button></li>',
    )
    .join('');
}

function render() {
  const guess = g.guess;
  const personOf = (e) => guess[e];
  const entryOfPerson = (p) => guess.indexOf(p);
  document.querySelectorAll('.entry').forEach((b) => {
    const i = Number(b.dataset.e);
    const p = personOf(i);
    b.classList.toggle('on', g.selE === i);
    b.classList.toggle('has', p >= 0);
    if (p >= 0) b.style.setProperty('--hue', g.puzzle.people[p].hue);
    else b.style.removeProperty('--hue');
    const who = b.querySelector('.e-who');
    who.textContent = p >= 0 ? LETTERS[p] + ' ' + g.puzzle.people[p].short + 'の1年' : '';
    b.setAttribute('aria-pressed', g.selE === i ? 'true' : 'false');
    b.setAttribute('aria-label', (i + 1) + '番の出来事' + (p >= 0 ? '、' + g.puzzle.people[p].short + 'に決めた' : ''));
  });
  document.querySelectorAll('.person, .chip').forEach((b) => {
    const p = Number(b.dataset.p);
    const e = entryOfPerson(p);
    b.classList.toggle('on', g.selP === p);
    b.classList.toggle('taken', e >= 0);
    b.setAttribute('aria-pressed', g.selP === p ? 'true' : 'false');
    const tag = b.querySelector('.p-link');
    if (tag) {
      tag.hidden = e < 0;
      tag.textContent = e >= 0 ? (e + 1) + '番' : '';
    }
  });
  const left = guess.filter((x) => x < 0).length;
  const all = left === 0;
  $('btnCheck').disabled = !all;
  $('btnCheck').classList.toggle('hi', all);
  let msg;
  if (g.lastRight >= 0 && all && !g.touched) msg = '4つのうち ' + g.lastRight + 'つ合っています（まちがい ' + g.wrong + '回）';
  else if (g.selE >= 0) msg = (g.selE + 1) + '番は、だれの1年？';
  else if (g.selP >= 0) msg = LETTERS[g.selP] + ' の人の出来事は、どれ？';
  else if (left === 4) msg = '出来事と人を、1つずつ組にします';
  else if (left > 0) msg = 'あと ' + left + 'つ';
  else msg = '決まりました。答え合わせへ';
  $('msg').textContent = msg;
}

function assign(e, p) {
  for (let i = 0; i < 4; i++) if (g.guess[i] === p) g.guess[i] = -1;
  g.guess[e] = p;
  g.selE = -1;
  g.selP = -1;
  g.touched = true;
}
function tapEntry(i) {
  if (!g || g.done) return;
  if (g.selP >= 0) return assign(i, g.selP), render();
  if (g.guess[i] >= 0 && g.selE < 0) {
    g.guess[i] = -1;
    g.touched = true;
  } else g.selE = g.selE === i ? -1 : i;
  render();
}
function tapPerson(p) {
  if (!g || g.done) return;
  if (g.selE >= 0) return assign(g.selE, p), render();
  const e = g.guess.indexOf(p);
  if (e >= 0 && g.selP < 0) {
    g.guess[e] = -1;
    g.touched = true;
  } else g.selP = g.selP === p ? -1 : p;
  render();
}

function check() {
  if (!g || g.done || g.guess.some((x) => x < 0)) return;
  const right = countRight(g.puzzle, g.guess);
  if (right === 4) return finish(false);
  g.wrong++;
  g.lastRight = right;
  g.touched = false;
  if (g.mode === 'daily') saveDaily({ date: g.date, wrong: g.wrong, finished: false, revealed: false });
  if (g.wrong >= MAX_WRONG) {
    g.guess = g.puzzle.entries.map((e) => e.answer);
    return finish(true);
  }
  render();
  $('msg').textContent = '4つのうち ' + right + 'つ合っています（まちがい ' + g.wrong + '回・あと ' + (MAX_WRONG - g.wrong) + '回）';
}

function finish(revealed) {
  g.done = true;
  g.revealed = revealed;
  if (g.mode === 'daily') {
    saveDaily({ date: g.date, wrong: g.wrong, finished: true, revealed });
    addDay(g.date);
    publishRecord();
  }
  const where = g.mode === 'daily' ? mdOf(g.date) : 'れんしゅう';
  postResult('同じ年の4人 ' + where + '（' + g.puzzle.year + '年）' + (revealed ? '答えを見ました' : 'まちがい' + g.wrong + '回'));
  showResult(false);
}

/** 4人がおたがいの一生に出てくるところ（すれちがい）を、結果の下に出す。 */
function crossingsHtml(p) {
  const list = findCrossings(DATA, p);
  const who = (slug) => p.people.find((x) => x.slug === slug);
  if (!list.length) return '<div class="r-cross"><h3>すれちがい</h3><p class="r-cross-none">この4人は、まだおたがいの一生に出てきません。</p></div>';
  const rows = list
    .map((c) => {
      const a = who(c.from);
      const b = who(c.to);
      const head = c.same ? 'この年' : c.year + '年';
      return (
        '<li class="hue" style="--hue:' + a.hue + '"><p><span class="r-cross-year">' + head + '</span>' +
        esc(a.short) + 'の一生に、<b class="hue" style="--hue:' + b.hue + '">' + esc(b.short) + '</b>が出てきます</p>' +
        '<a class="r-read" href="../../lives/' + encodeURIComponent(c.from) + '/#age-' + c.age + '" target="_top">' + esc(a.short) + 'の' + c.age + '歳を読む</a></li>'
      );
    })
    .join('');
  return '<div class="r-cross"><h3>すれちがい</h3><ul>' + rows + '</ul></div>';
}

function showResult(replay) {
  const p = g.puzzle;
  const mistakes = g.wrong;
  const daily = g.mode === 'daily';
  const title = g.revealed ? '答えはこうでした' : mistakes === 0 ? '4人とも、ひと目で当たり' : '4人とも当たり';
  const sub = g.revealed ? '3回まちがえたので、答えを出しました（今日の分は済みです）' : 'まちがい ' + mistakes + '回';
  const items = p.entries
    .map((e) => ({ e, x: p.people[e.answer] }))
    .sort((a, b) => a.x.age - b.x.age)
    .map(
      ({ e, x }) =>
        '<li class="r-item hue" style="--hue:' + x.hue + '"><div class="r-who"><b>' + esc(x.name) + '</b><span>' + x.age + '歳・' + esc(x.country) + '</span></div>' +
        '<div class="r-lines">' + linesHtml(e.lines) + '</div>' +
        '<a class="r-read" href="../../lives/' + encodeURIComponent(x.slug) + '/#age-' + x.age + '" target="_top">この年を読む</a></li>',
    )
    .join('');
  const st = currentStreak();
  const cross = crossingsHtml(p);
  const foot = daily ? '<p class="r-note">' + streakLine(st) + '・あしたは別の年です</p>' : '';
  $('resultIn').innerHTML =
    '<div class="r-head"><p class="r-year">' + p.year + '年</p><h2>' + title + '</h2><p>' + sub + '</p></div>' +
    '<ol class="r-list">' + items + '</ol>' + cross +
    '<div class="r-btns"><button class="btn hi" id="rMore">' + (daily ? 'れんしゅうで もう1問' : 'もう1問') + '</button>' +
    '<button class="btn quiet" id="rHome">タイトルへ</button></div>' + foot;
  $('rMore').onclick = () => start('practice');
  $('rHome').onclick = renderTitle;
  setScreen('result');
  if (replay) $('rHome').focus({ preventScroll: true });
}

// ---------- つなぐ ----------
$('goDaily').addEventListener('click', () => start('daily'));
$('goPractice').addEventListener('click', () => start('practice'));
$('btnHome').addEventListener('click', renderTitle);
$('btnCheck').addEventListener('click', check);
$('app').addEventListener('click', (ev) => {
  const t = ev.target instanceof Element ? ev.target : null;
  const eb = t && t.closest('[data-e]');
  const pb = t && t.closest('[data-p]');
  if (eb) tapEntry(Number(eb.dataset.e));
  else if (pb) tapPerson(Number(pb.dataset.p));
});
document.addEventListener('keydown', (ev) => {
  if (ev.ctrlKey || ev.metaKey || ev.altKey) return;
  const onBtn = ev.target instanceof Element && ev.target.closest('button, a');
  if (ev.key === ' ' && !onBtn) ev.preventDefault();
  if (app.dataset.screen !== 'play' || !g || g.done) return;
  const k = ev.key.toLowerCase();
  if (k >= '1' && k <= '4') {
    tapEntry(Number(k) - 1);
    ev.preventDefault();
  } else if (k >= 'a' && k <= 'd') {
    tapPerson(k.charCodeAt(0) - 97);
    ev.preventDefault();
  } else if (k === 'enter' && !onBtn) {
    check();
    ev.preventDefault();
  }
});

if (!DATA || !DATA.people) {
  $('dailySub').textContent = '読みこめませんでした。ページを開きなおしてください';
  $('goDaily').disabled = true;
  $('goPractice').disabled = true;
} else renderTitle();
publishRecord();
