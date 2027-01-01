// 降水確率: 画面の動きと保存。天気の決まりは logic.js。
import { badge, cloth, days as umbrellaOfDays, dial, icon, rng } from './kasa.js';
import { photo } from './photo.js';
import { DOUBTER, PEOPLE, carries, crowdSvg, doubts, personSvg, tally, tallyWord, turnOf, umbrellas, voiceOf } from './machi.js';
import {
  DAILY_DAYS,
  FREE_DAYS,
  addHist,
  addNotes,
  dailyRound,
  dayScore,
  EASY_SIGNS,
  easier,
  effectTag,
  steps,
  effectWord,
  fromOldScore,
  histRows,
  makeRound,
  minus,
  noteRows,
  review,
  reviewWord,
  signText,
  signed,
  snap,
} from './logic.js';

const SLUG = 'kousui-kakuritsu';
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
// 1日休んでもつながる（src/lib/daily.ts と同じ数え方）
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
// 点の決まりを変えた（50%が75点から0点に）。前の決まりの記録は、読むときにいまの点へ直す
/** 今日の7日の結果 { date, score } */
function loadToday() {
  const now = readJson(SLUG + ':today2');
  if (now && now.date === jstYmd() && typeof now.score === 'number') return now;
  const old = readJson(SLUG + ':today');
  if (old && old.date === jstYmd() && typeof old.score === 'number') return { date: old.date, score: fromOldScore(old.score, DAILY_DAYS) };
  return null;
}
const oldBest = () => {
  const n = parseInt(lsGet(SLUG + ':best') || '0', 10);
  return n > 0 && n <= FREE_DAYS * 100 ? Math.max(0, fromOldScore(n, FREE_DAYS)) : 0;
};
function loadBest() {
  const n = parseInt(lsGet(SLUG + ':best2') || '0', 10);
  return Math.max(oldBest(), n > 0 && n <= FREE_DAYS * 100 ? n : 0);
}
const loadHist = () => readJson(SLUG + ':hist');
const loadNotes = () => readJson(SLUG + ':notes');
// 今日の7日のとちゅう。トップの看板（src/lib/daily.ts の dailyPart）も、これを読んで「○日目から続ける」と言う
const PART_KEY = SLUG + ':daily';
/** とちゅうでやめた今日の7日 { done: 言った%, teach }。済んだ日や、きのうのものは返さない。 */
function loadPart() {
  const v = readJson(PART_KEY);
  if (!v || v.date !== jstYmd() || loadToday() || !Array.isArray(v.done)) return null;
  const done = v.done.filter((p) => Number.isInteger(p) && p === snap(p));
  return done.length && done.length === v.done.length && done.length < DAILY_DAYS ? { done, teach: v.teach === true } : null;
}
function keepPart() {
  if (S.mode === 'daily' && !loadToday()) lsSet(PART_KEY, JSON.stringify({ date: S.ymd, done: S.ps, teach: S.teach }));
}
/** 「計算すると」を見る人か。はじめての人は、自分で押すまで見ない。前から遊んでいる人は、いままでどおり。 */
const calcOpen = () => lsGet(SLUG + ':calc') !== 'off';
/** 今日の7日のうち、覚え帳に書いた日数。同じ空をもう一度遊んでも、2度は数えない。 */
function notedDays() {
  const v = readJson(SLUG + ':noted');
  if (v && v.date === S.ymd && Number.isInteger(v.n)) return v.n;
  return loadToday() && S.ymd === jstYmd() ? DAILY_DAYS : 0;
}
function note(d) {
  if (S.mode === 'daily') {
    if (S.i < notedDays()) return;
    lsSet(SLUG + ':noted', JSON.stringify({ date: S.ymd, n: S.i + 1 }));
  }
  lsSet(SLUG + ':notes', JSON.stringify(addNotes(loadNotes(), d.obs, d.rained)));
}
function publishRecord() {
  const today = loadToday();
  const best = loadBest();
  let label = '';
  if (today) label = '今日の7日 ' + minus(today.score) + '点';
  else if (best) label = '14日 さいこう ' + best + '点';
  else return;
  const st = currentStreak();
  if (today && st >= 2) label += '・' + st + '日続けています';
  else if (today && best) label += '・14日 ' + best + '点';
  try {
    localStorage.setItem('arcade:record:' + SLUG, JSON.stringify({ label: label.slice(0, 40), updatedAt: Date.now() }));
  } catch (e) {}
}
function postResult(text, day) {
  let image;
  try {
    image = photo(S.days, S.ps, S.days.map((d, i) => dayScore(S.ps[i], d.rained)), S.mode === 'daily');
  } catch (e) {} // 絵がなくても文は送れる
  try {
    parent.postMessage({ type: 'arcade:result', slug: SLUG, text: text, image: image, day: day }, location.origin);
  } catch (e) {}
}

// ---------- 音 ----------
let actx = null;
let soundOn = lsGet(SLUG + ':sound') !== 'off';
function wake() {
  if (!soundOn) return;
  try {
    if (!actx) actx = new (window.AudioContext || window.webkitAudioContext)();
    if (actx.state === 'suspended') actx.resume();
  } catch (e) {
    actx = null;
  }
}
function tone(freq, dur, vol, delay) {
  if (!soundOn || !actx) return;
  try {
    const t = actx.currentTime + (delay || 0);
    const o = actx.createOscillator();
    const g = actx.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(actx.destination);
    o.start(t);
    o.stop(t + dur + 0.05);
  } catch (e) {}
}
// 町内放送のチャイム（4つの音）
const chime = () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.5, 0.07, i * 0.16));
const rainSound = () => [392, 330].forEach((f, i) => tone(f, 0.35, 0.06, i * 0.12));
const sunSound = () => [659, 880].forEach((f, i) => tone(f, 0.3, 0.06, i * 0.1));
const tick = () => tone(1200, 0.04, 0.03);
function setSound(on) {
  soundOn = on;
  lsSet(SLUG + ':sound', on ? 'on' : 'off');
  const b = $('btnSound');
  b.classList.toggle('muted', !on);
  b.setAttribute('aria-pressed', String(on));
  b.setAttribute('aria-label', on ? '音を消す' : '音を出す');
  if (on) wake();
}

// ---------- 絵（夕方の窓の外） ----------
const SC = {
  sky: '#152358',
  sky2: '#22347a',
  sunset: '#ee7f45',
  sunset2: '#f3c065',
  grey: '#5c6a9c',
  far: '#2f427f',
  near: '#070d24',
  town: '#04081a',
  win: '#f3d987',
  moon: '#f4efd9',
  cloud: '#d9dde8',
};
function sceneSvg(obs, w, h) {
  const st = {};
  (obs || []).forEach((o) => (st[o.id] = o.s));
  const W = w || 360;
  const H = h || 150;
  const p = [];
  p.push(`<rect width="${W}" height="${H}" fill="${SC.sky}"/>`);
  p.push(`<rect y="${H * 0.42}" width="${W}" height="${H * 0.58}" fill="${SC.sky2}"/>`);
  // 西の空（左）
  if (st.sunset === 0) {
    p.push(`<path d="M0 ${H * 0.45}H${W * 0.55}Q${W * 0.3} ${H * 0.62} 0 ${H * 0.66}z" fill="${SC.sunset2}"/>`);
    p.push(`<path d="M0 ${H * 0.55}H${W * 0.92}L${W * 0.6} ${H * 0.75}H0z" fill="${SC.sunset}"/>`);
  } else if (st.sunset === 1) {
    p.push(`<rect y="${H * 0.5}" width="${W}" height="${H * 0.25}" fill="${SC.grey}" opacity=".45"/>`);
  }
  // 月（右上）
  const mx = W * 0.82;
  const my = H * 0.24;
  if (st.moon === 0) {
    p.push(`<circle cx="${mx}" cy="${my}" r="${H * 0.17}" fill="none" stroke="${SC.moon}" stroke-width="3" opacity=".45"/>`);
    p.push(`<circle cx="${mx}" cy="${my}" r="${H * 0.065}" fill="${SC.moon}"/>`);
  } else if (st.moon === 1) {
    p.push(`<circle cx="${mx}" cy="${my}" r="${H * 0.07}" fill="${SC.moon}"/>`);
  } else if (st.moon === 2) {
    p.push(`<circle cx="${mx}" cy="${my}" r="${H * 0.065}" fill="${SC.moon}" opacity=".35"/>`);
    p.push(`<path d="M${mx - 46} ${my + 8}q8-18 26-12q10-16 28-6q18-4 20 12q12 2 10 10H${mx - 50}q-6-2 4-4z" fill="${SC.grey}"/>`);
  }
  // 飛行機雲
  if (st.contrail === 0) {
    p.push(`<path d="M${W * 0.08} ${H * 0.12}L${W * 0.62} ${H * 0.3}" stroke="${SC.cloud}" stroke-width="3" stroke-linecap="round" opacity=".8"/>`);
  } else if (st.contrail === 1) {
    p.push(`<path d="M${W * 0.5} ${H * 0.26}L${W * 0.62} ${H * 0.3}" stroke="${SC.cloud}" stroke-width="3" stroke-linecap="round" opacity=".8"/>`);
    p.push(`<path d="M${W * 0.4} ${H * 0.227}L${W * 0.46} ${H * 0.247}" stroke="${SC.cloud}" stroke-width="2" stroke-linecap="round" opacity=".3"/>`);
  }
  // 遠くの山
  const farOp = st.far === 0 ? 1 : st.far === 1 ? 0.35 : 0.7;
  p.push(`<path d="M0 ${H * 0.7}L${W * 0.14} ${H * 0.52}L${W * 0.26} ${H * 0.64}L${W * 0.42} ${H * 0.48}L${W * 0.6} ${H * 0.66}L${W * 0.78} ${H * 0.54}L${W} ${H * 0.68}V${H}H0z" fill="${SC.far}" opacity="${farOp}"/>`);
  // 近くの山と笠雲
  const px = W * 0.34;
  const py = H * 0.4;
  p.push(`<path d="M${W * 0.02} ${H}L${px} ${py}L${W * 0.72} ${H}z" fill="${SC.near}"/>`);
  if (st.kasagumo === 0) {
    p.push(`<ellipse cx="${px}" cy="${py - 4}" rx="${W * 0.11}" ry="${H * 0.045}" fill="${SC.cloud}"/>`);
    p.push(`<ellipse cx="${px}" cy="${py - 10}" rx="${W * 0.07}" ry="${H * 0.03}" fill="${SC.cloud}" opacity=".7"/>`);
  }
  // 町と煙
  const base = H * 0.86;
  const houses = [
    [0.5, 22, 18],
    [0.58, 26, 24],
    [0.67, 20, 16],
    [0.75, 30, 22],
    [0.86, 24, 18],
    [0.94, 22, 26],
  ];
  houses.forEach(([x, wd, ht], i) => {
    const X = W * x;
    p.push(`<path d="M${X} ${base}V${base - ht}l${wd / 2} -9l${wd / 2} 9V${base}z" fill="${SC.town}"/>`);
    if (i % 2 === 0 || i === 3) p.push(`<rect x="${X + wd / 2 - 3}" y="${base - ht + 6}" width="6" height="6" rx="1" fill="${SC.win}"/>`);
  });
  const cx = W * 0.75 + 22;
  const cy = base - 22 - 9;
  p.push(`<rect x="${cx}" y="${cy - 10}" width="5" height="12" fill="${SC.town}"/>`);
  if (st.wind === 0) p.push(`<path d="M${cx + 2} ${cy - 12}q4-8 14-9t18-6" stroke="${SC.cloud}" stroke-width="3.5" fill="none" stroke-linecap="round" opacity=".6"/>`);
  else if (st.wind === 1) p.push(`<path d="M${cx + 2} ${cy - 12}q-4-8-14-9t-18-6" stroke="${SC.cloud}" stroke-width="3.5" fill="none" stroke-linecap="round" opacity=".6"/>`);
  p.push(`<rect y="${base}" width="${W}" height="${H - base}" fill="${SC.town}"/>`);
  return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMax slice" role="img">${p.join('')}</svg>`;
}

/** あくる朝の窓の外。降れば青い雨、降らなければ金色の空。 */
function morningSvg(rained, W, H) {
  const p = [`<rect width="${W}" height="${H}" fill="${rained ? '#2c4aa3' : '#f7e3a0'}"/>`];
  const [far, near, town] = rained ? ['#1f3a8c', '#16296b', '#0d1636'] : ['#e3bd62', '#b98a35', '#0d1636'];
  if (!rained) p.push(`<circle cx="${W * 0.8}" cy="${H * 0.36}" r="${H * 0.19}" fill="#ffffff"/>`);
  p.push(`<path d="M0 ${H * 0.7}L${W * 0.14} ${H * 0.52}L${W * 0.26} ${H * 0.64}L${W * 0.42} ${H * 0.48}L${W * 0.6} ${H * 0.66}L${W * 0.78} ${H * 0.54}L${W} ${H * 0.68}V${H}H0z" fill="${far}"/><path d="M${W * 0.02} ${H}L${W * 0.34} ${H * 0.4}L${W * 0.72} ${H}z" fill="${near}"/>`);
  for (const [x, w, h] of [[0.5, 22, 18], [0.58, 26, 24], [0.67, 20, 16], [0.75, 30, 22], [0.86, 24, 18], [0.94, 22, 26]]) p.push(`<path d="M${W * x} ${H * 0.86}v${-h}l${w / 2} -9l${w / 2} 9v${h}z" fill="${town}"/>`);
  p.push(`<rect y="${H * 0.86}" width="${W}" height="${H * 0.14}" fill="${town}"/>`);
  if (rained) {
    const r = rng(7);
    let d = '';
    for (let i = 0; i < 60; i++) d += `M${(r() * W * 1.05).toFixed(1)} ${(r() * H - 8).toFixed(1)}l-4 15`;
    p.push(`<path class="rain" d="${d}" stroke="#a9c0ff" stroke-width="1.800" stroke-linecap="round"/>`);
  }
  return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMax slice">${p.join('')}</svg>`;
}

// しるしの小さな絵（線）
const ICON = {
  baro: '<circle cx="12" cy="12" r="8"/><path d="M12 12 8.5 8.5"/>',
  sunset: '<path d="M3 17h18M7 17a5 5 0 0 1 10 0M12 6v2M5.6 9.6l1.4 1.4M18.4 9.6 17 11"/>',
  kasagumo: '<path d="M3 20 12 8l9 12"/><path d="M7 7.5c2-2 8-2 10 0"/>',
  moon: '<circle cx="12" cy="12" r="4"/><circle cx="12" cy="12" r="8" stroke-dasharray="2 3"/>',
  contrail: '<path d="M3 16 17 8"/><path d="m17 8 4-1-2 3z"/>',
  wind: '<path d="M3 9h11a3 3 0 1 0-3-3M3 14h15a3 3 0 1 1-3 3"/>',
  far: '<path d="M2 18 8 10l4 5 3-3 7 6z"/>',
  radio: '<rect x="3" y="8" width="18" height="12" rx="2"/><circle cx="15" cy="14" r="3"/><path d="M6 12h4M6 16h4M8 8l8-4"/>',
  knee: '<path d="M9 3v8l-2 5 4 5M9 11h4l3 2"/>',
  cat: '<path d="M5 20v-8l-1-6 4 3h8l4-3-1 6v8z"/><path d="M9 14h.01M15 14h.01"/>',
  tea: '<path d="M5 9h12v5a5 5 0 0 1-5 5h-2a5 5 0 0 1-5-5zM17 10h1.5a2.5 2.5 0 0 1 0 5H17M11 4v3"/>',
};

// ---------- 状態 ----------
const S = {
  mode: 'daily', // 'daily' | 'free'
  days: [],
  i: 0,
  ps: [],
  pct: 50,
  phase: 'evening', // 'evening' | 'morning'
  ymd: '',
  doubt: false, // 松じいが放送を疑っている
  teach: false, // はじめて遊ぶ回。しるしは2つ、3つ、全部とふえ、意味は前の日までに見たものと、はじめの2日に付く
};

function show(screen) {
  app.dataset.screen = screen;
}

function renderStrip() {
  const ol = $('strip');
  ol.innerHTML = '';
  S.days.forEach((d, i) => {
    const li = document.createElement('li');
    li.innerHTML = badge() + '<b></b>';
    const mark = li.querySelector('b');
    if (i < S.ps.length) {
      li.className = d.rained ? 'wet' : 'dry';
      mark.textContent = d.rained ? '雨' : '晴';
      li.title = i + 1 + '日目 ' + S.ps[i] + '%';
    } else {
      li.className = i === S.i ? 'now' : '';
      mark.textContent = String(i + 1);
    }
    ol.appendChild(li);
  });
}

function total() {
  return S.ps.reduce((a, p, i) => a + dayScore(p, S.days[i].rained), 0);
}

// ---------- 傘の目もり ----------
const cv = $('umbrella');
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const U = { size: 0, p: 50, marks: null, raf: 0 };
const paint = () => U.size && dial(cv, U.size, U.p, U.marks);
/** ぬれた布を、いまの%から to まで広げる（たたむ）。 */
function wetTo(to, ms) {
  cancelAnimationFrame(U.raf);
  const from = U.p;
  if (calm.matches || from === to || app.dataset.screen !== 'play') {
    U.p = to;
    return paint();
  }
  const t0 = performance.now();
  const step = (t) => {
    const k = Math.max(0, Math.min(1, (t - t0) / ms));
    U.p = k === 1 ? to : from + (to - from) * (1 - (1 - k) ** 3);
    paint();
    if (k < 1) U.raf = requestAnimationFrame(step);
  };
  U.raf = requestAnimationFrame(step);
}
function fit() {
  const box = $('kasa');
  const size = Math.floor(Math.min(box.clientWidth, box.clientHeight));
  if (size < 40) return;
  U.size = size;
  box.style.setProperty('--u', size + 'px');
  paint();
}
new ResizeObserver(fit).observe($('kasa'));

function setPct(v, silent) {
  const n = snap(v);
  if (n !== S.pct && !silent) tick();
  S.pct = n;
  $('pct').innerHTML = n + '<small>%</small>';
  $('pct').className = n === 100 ? 'long' : '';
  const sc = $('scale');
  sc.setAttribute('aria-valuenow', String(n));
  sc.setAttribute('aria-valuetext', n + '%');
  U.marks = null;
  wetTo(n, 180);
  $('ifWet').textContent = signed(dayScore(n, true)) + '点';
  $('ifDry').textContent = signed(dayScore(n, false)) + '点';
  crowd(n);
  const [has, all] = [umbrellas(n, S.doubt), PEOPLE.length];
  $('whoWet').textContent = has < all ? `${all - has}人ぬれる` : 'ぬれる人0';
  $('whoDry').textContent = has ? `${has}人の傘がむだ` : 'むだな傘なし';
  $('minus').disabled = n <= 0;
  $('plus').disabled = n >= 100;
}
/** 夕方（%を決める）と、あくる朝（答え）の切りかえ。 */
function phase(name) {
  S.phase = name;
  const night = name === 'evening';
  app.dataset.phase = name;
  for (const id of ['evening', 'send']) $(id).hidden = !night;
  for (const id of ['morning', 'next', 'verdict', 'voice']) $(id).hidden = night;
  if (night) delete app.dataset.sky;
  $('scale').tabIndex = night ? 0 : -1;
}
/** 窓の絵の高さ（はば 360 のとき）。月や雲が切れないように、窓の形に合わせてかく。 */
function viewH() {
  const { clientWidth: w, clientHeight: h } = $('scene');
  return w && h ? Math.max(48, Math.min(330, Math.round((360 * h) / w))) : 130;
}
/** 窓の下の10人に、傘を持たせる（置かせる）。夕方は、だれが持つかを名前で言う。 */
function crowd(p) {
  const row = $('scene').querySelector('.crowd');
  if (!row) return;
  [...row.children].forEach((g, i) => g.classList.toggle('on', carries(PEOPLE[i], p, S.doubt)));
  const n = umbrellas(p);
  // 疑っている松じいは、何%でも持つ
  const own = S.doubt && !carries(DOUBTER, p);
  $('sceneWord').textContent = own ? `${n + 1}人が傘を持つ　松じいは放送を信じていない` : n ? `10人のうち${n}人が傘を持つ` : 'だれも傘を持たない';
}
/** 窓の絵を入れかえて、下に10人をならべる。 */
function window10(svg) {
  $('scene').innerHTML = svg + crowdSvg() + '<p id="sceneWord"></p>';
}
function lead(word) {
  $('lead').textContent = word;
  $('lead').hidden = !word;
}

/** しるしのカードに、どちらのしるしかを付ける（あくる朝。はじめての回は、夕方から）。known を渡すと、そこにないものは「はじめて」。 */
function tagSigns(known) {
  const d = S.days[S.i];
  [...$('signs').children].forEach((li, i) => {
    const t = effectTag(d.obs[i].id, d.obs[i].s);
    const em = document.createElement('em');
    const fresh = known && !known.has(d.obs[i].id + ':' + d.obs[i].s);
    em.className = fresh ? 'fresh' : t.dir > 0 ? 'wet' : t.dir < 0 ? 'dry' : '';
    em.textContent = fresh ? 'はじめて見る' : t.word;
    li.appendChild(em);
  });
}
/** 覚え帳の印。青いしずくが雨、金の丸が晴れ。 */
const marks = (last, n) => `<span class="marks" aria-hidden="true">${[...last.slice(-n)].map((c) => `<i class="${c === '1' ? 'w' : 'd'}"></i>`).join('')}</span>`;
/** 夕方のカードに、同じしるしを前に見たあくる朝の天気を付ける。答えではなく、自分が見てきたこと。 */
function noteSigns() {
  const rows = new Map(noteRows(loadNotes()).map((r) => [r.id + ':' + r.s, r]));
  [...$('signs').children].forEach((li, i) => {
    const o = S.days[S.i].obs[i];
    const r = rows.get(o.id + ':' + o.s);
    if (!r.n) return;
    const em = document.createElement('em');
    em.className = 'memo';
    em.innerHTML = `${marks(r.last, 5)}${r.n}回で雨${r.wet}回`;
    em.setAttribute('aria-label', `前に${r.n}回見て、あくる朝の雨は${r.wet}回`);
    // 1枚めは横に長いので、名前のすぐとなりに
    (i ? li : li.querySelector('small')).appendChild(em);
  });
}
/** 答えの出た朝に、しるしを1つ見るごとに確率がどう動いたかを書きそえる。さいごの数が「計算すると」の%になる。 */
function stepSigns() {
  $('signs').querySelectorAll('em i').forEach((i) => i.remove());
  if (!calcOpen()) return;
  const at = steps(S.days[S.i].obs);
  [...$('signs').querySelectorAll('em')].forEach((em, i) => {
    const to = document.createElement('i');
    to.textContent = i ? `→${at[i + 1]}%` : `ふだん${at[0]}%→${at[1]}%`;
    em.appendChild(to);
  });
}

/** 「計算すると」を、開く・とじる。骨の点線と、カードの「→62%」もいっしょに。 */
function showCalc() {
  const on = calcOpen();
  const d = S.days[S.i];
  const calc = Math.round(d.chance * 100);
  const mine = { p: S.ps[S.i], color: '#ffffff' };
  $('calc').setAttribute('aria-pressed', String(on));
  $('calcP').textContent = on ? calc + '%' : '？';
  $('calcS').textContent = on ? signed(dayScore(calc, d.rained)) + '点' : '見る';
  U.marks = on ? [{ p: calc, color: '#ff9e3d', dash: true }, mine] : [mine];
  stepSigns();
  paint();
}
/** はじめての朝の一言。点の決まりは、はじめて点が付いたここで、自分の言った%の数で言う。 */
function firstWord(p, rained) {
  if (p === 50) return '50%は、いつも0点です。降りそうなら上げて、晴れそうなら下げます。';
  const sure = rained ? p : 100 - p;
  if (sure < 50) return 'はずれました。空のしるしは、たまに外れます。迷った日は50%の近くにすると、へる点が小さくなります。';
  if (sure === 100) return '大当たり。これより高い点はありません。';
  const bold = rained ? Math.min(100, p + 20) : Math.max(0, p - 20);
  return `当たりました。思いきって${bold}%と言っていたら、${signed(dayScore(bold, rained))}点でした。`;
}

function renderDay() {
  const d = S.days[S.i];
  phase('evening');
  $('modeLabel').textContent = S.mode === 'daily' ? '今日の7日' : '14日つづける';
  $('dayLabel').textContent = S.i + 1 + '日目の夕方';
  $('totalBox').textContent = minus(total()) + '点';
  window10(sceneSvg(d.obs, 360, viewH()));
  const ul = $('signs');
  ul.innerHTML = '';
  d.obs.forEach((o) => {
    const t = signText(o.id, o.s);
    const li = document.createElement('li');
    li.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${ICON[o.id] || ''}</svg><span><small></small><b></b></span>`;
    li.querySelector('small').textContent = t.name;
    li.querySelector('b').textContent = t.text;
    ul.appendChild(li);
  });
  if (S.teach) tagSigns(S.i < EASY_SIGNS.length ? null : new Set(noteRows(loadNotes()).filter((r) => r.n).map((r) => r.id + ':' + r.s)));
  else noteSigns();
  const word = !S.teach ? '' : S.i === 0 ? 'この2つから考えて、あしたの雨は何%？\n傘を回して決めます' : S.i === 1 ? 'しるしが3つになりました' : S.i === 2 ? 'きょうから5つ。はじめて見るものは、朝に分かります' : '';
  lead(word);
  renderStrip();
  // はじめての回は、毎晩まんなかから。前の日の%が残っていると、そのまま押してしまう
  setPct(S.ps.length && !S.teach ? S.ps[S.ps.length - 1] : 50, true);
}

function send() {
  if (S.phase !== 'evening') return;
  wake();
  const d = S.days[S.i];
  const p = S.pct;
  S.ps.push(p);
  keepPart();
  phase('morning');
  lsSet(SLUG + ':hist', JSON.stringify(addHist(loadHist(), p, d.rained)));
  note(d);
  const mine = dayScore(p, d.rained);
  const v = $('verdict');
  v.className = 'verdict ' + (d.rained ? 'wet' : 'dry');
  v.textContent = d.rained ? '降りました' : '降りませんでした';
  app.dataset.sky = d.rained ? 'wet' : 'dry';
  window10(morningSvg(d.rained, 360, viewH()));
  crowd(p);
  const has = umbrellas(p, S.doubt);
  const none = PEOPLE.length - has;
  $('sceneWord').textContent = d.rained ? (none ? `${none}人がぬれました` : 'だれもぬれませんでした') : has ? `${has}人の傘がむだになりました` : 'だれも傘を持っていません';
  // 降れば傘ぜんぶがぬれ、降らなければぜんぶかわく。言った%と計算した%は、骨で残す
  $('pct').innerHTML = signed(mine) + '<small>点</small>';
  $('pct').className = signed(mine).length > 3 ? 'long' : '';
  U.marks = [{ p, color: '#ffffff' }];
  wetTo(d.rained ? 100 : 0, 900);
  $('mineP').textContent = p + '%';
  $('mineS').textContent = signed(mine) + '点';
  // 同じ人が同じことを2度言わないように、この回で同じ%・同じ天気だった日を数える
  $('voice').textContent = voiceOf(p, d.rained, S.ps.slice(0, S.i).filter((q, i) => q === p && S.days[i].rained === d.rained).length, S.doubt);
  // 2日続けて外れた朝と、当たってまた信じた朝は、松じいが言う
  const doubt = doubts(S.ps, S.days);
  if (doubt !== S.doubt) $('voice').textContent = turnOf(S.doubt, doubt);
  S.doubt = doubt;
  if (S.teach && !S.i) $('voice').textContent = firstWord(p, d.rained);
  $('next').textContent = S.i + 1 >= S.days.length ? '結果を見る' : '次の夕方へ';
  $('signs').querySelectorAll('.memo').forEach((em) => em.remove());
  $('signs').querySelectorAll('em').forEach((em) => em.remove());
  tagSigns();
  showCalc();
  lead('');
  $('totalBox').textContent = minus(total()) + '点';
  renderStrip();
  chime();
  setTimeout(() => (d.rained ? rainSound() : sunSound()), 700);
  setTimeout(() => $('next').focus({ preventScroll: true }), 0);
}

function next() {
  if (S.phase !== 'morning') return;
  if (S.i + 1 >= S.days.length) return finish();
  S.i++;
  renderDay();
}

function start(mode) {
  wake();
  S.mode = mode;
  S.ymd = jstYmd();
  S.days = mode === 'daily' ? dailyRound(S.ymd) : makeRound((Math.random() * 4294967296) >>> 0, FREE_DAYS);
  const part = mode === 'daily' ? loadPart() : null;
  S.ps = part ? part.done : [];
  S.i = S.ps.length;
  S.teach = part ? part.teach : !histRows(loadHist()).length;
  if (S.teach) S.days = S.days.map((d, i) => (i < EASY_SIGNS.length ? easier(d, EASY_SIGNS[i]) : d));
  if (S.teach && !part) lsSet(SLUG + ':calc', 'off');
  S.doubt = doubts(S.ps, S.days);
  show('play');
  renderDay();
}

/** 3人の点を、同じ0点の線からのばした骨で。rows: [[名前, 点, クラス]] */
function bars(rows) {
  const lo = Math.min(0, ...rows.map((r) => r[1]));
  const hi = Math.max(100, ...rows.map((r) => r[1]));
  const at = (v) => (100 * (v - lo)) / (hi - lo);
  return rows
    .map(([label, v, cls]) => `<div class="cmp ${cls || ''}${v < 0 ? ' under' : ''}"><span>${label}</span><b>${minus(v)}<small>点</small></b><div class="track"><s style="left:${at(0)}%"></s><i style="left:${at(Math.min(0, v))}%;width:${at(Math.abs(v) + lo)}%"></i></div></div>`)
    .join('');
}

function honestHtml() {
  const rows = histRows(loadHist());
  const n = rows.reduce((a, r) => a + r.n, 0);
  if (!n) return '<p class="note">まだ記録がありません。1日でも放送すると、ここにたまります。</p>';
  const lines = rows
    .map((r) => {
      const gap = r.rate - r.p;
      let word = 'ほぼ正直';
      if (r.n < 3) word = 'まだ少ない';
      else if (gap >= 20) word = '言うより降る';
      else if (gap <= -20) word = '言うほど降らない';
      return `<li><span class="hp">${icon(r.p)}${r.p}%</span><div class="htrack"><i class="said" style="left:${r.p}%"></i><i class="real" style="left:${r.rate}%"></i></div><span class="hn">${r.n}日で${r.wet}日降った<br /><b>${word}</b></span></li>`;
    })
    .join('');
  return `<p class="note">これまで <b>${n}日</b> 放送しました。白い線が言った%、しずくが本当に降ったわりあい。重なるほど正直です。</p><ul class="honest">${lines}</ul>`;
}

/** 覚え帳の1行: しるし、見たあくる朝の天気、この町の決まり。 */
function noteLi(r) {
  const e = effectWord(r.id, r.s);
  return `<li class="d${e.dir < 0 ? 'm' + -e.dir : e.dir}"><span>${r.name}が<br /><b>${r.text}</b></span><span class="seen">${r.n ? `${marks(r.last, 12)}<b>${r.n}回で雨${r.wet}回</b>` : ''}</span><em>${r.n ? effectTag(r.id, r.s).word : 'まだ見ていない'}</em></li>`;
}
function notesHtml() {
  const rows = noteRows(loadNotes());
  const met = rows.filter((r) => r.n);
  const most = met.reduce((a, r) => Math.max(a, r.n), 0);
  return `<p class="note">見たしるしは <b>${rows.length}のうち${met.length}</b>。印の1つがしるしを見たあくる朝で、しずくが雨、丸が晴れです。${most < 8 ? '回数が少ないうちは、たまたまもまじります。' : ''}</p><ul class="effects">${[...met, ...rows.filter((r) => !r.n)].map(noteLi).join('')}</ul>`;
}

function finish() {
  const mine = total();
  const rv = review(S.ps, S.days);
  let headline = '';
  if (S.mode === 'daily') {
    const first = !loadToday();
    if (first) lsSet(SLUG + ':today2', JSON.stringify({ date: S.ymd, score: mine }));
    addDay(S.ymd);
  } else if (mine > loadBest()) {
    lsSet(SLUG + ':best2', String(mine));
    headline = '<p class="badge">14日のさいこうの点です</p>';
  }
  publishRecord();
  // 見たしるしの効きめ（強い順）
  const seen = new Map();
  S.days.forEach((d) =>
    d.obs.forEach((o) => {
      const k = o.id + ':' + o.s;
      if (!seen.has(k)) seen.set(k, o);
    }),
  );
  const eff = noteRows(loadNotes())
    .filter((r) => seen.has(r.id + ':' + r.s))
    .sort((a, b) => effectWord(b.id, b.s).dir - effectWord(a.id, a.s).dir)
    .map(noteLi)
    .join('');
  const dayRows = S.days
    .map((d, i) => {
      const p = S.ps[i];
      return `<li class="${d.rained ? 'wet' : 'dry'}"><span>${i + 1}日目</span>${icon(p)}<b>${p}%</b><em>${d.rained ? '雨' : '晴'}</em><i>${signed(dayScore(p, d.rained))}点</i><small>計算 ${Math.round(d.chance * 100)}%</small></li>`;
    })
    .join('');
  const st = currentStreak();
  const town = tally(S.ps, S.days);
  $('resultIn').innerHTML = `
    <h2 class="eyebrow">${S.mode === 'daily' ? Number(S.ymd.slice(5, 7)) + '月' + Number(S.ymd.slice(8)) + '日の7日' : '14日'}</h2>
    <div class="grand" role="img" aria-label="${minus(mine)}点"><canvas id="grand"></canvas><p class="${minus(mine).length > 3 ? 'long' : ''}"><b>${minus(mine)}</b>点</p></div>
    <p class="note mid">青い布は雨の日、金の布は晴れの日。点の高い日ほど大きく広がります。</p>
    ${headline}
    <p class="say">${reviewWord(S.ps, rv)}</p>
    <div class="cmps">
      ${bars([['毎日50%と言う人', 0], ['あなた', mine, 'me'], ['しるしから計算した人', rv.calc]])}
    </div>
    <h3>町の10人の${S.days.length}日間</h3>
    <p class="note">${tallyWord(town)}</p>
    <ul class="town">${town.map((x, i) => `<li><svg viewBox="0 0 36 52" aria-hidden="true">${personSvg(i)}</svg><b>${x.name}</b><span class="w">${x.wet ? `ぬれた ${x.wet}回` : '<i>ぬれた 0回</i>'}</span><span class="v">${x.vain ? `むだな傘 ${x.vain}本` : '<i>むだな傘 0本</i>'}</span></li>`).join('')}</ul>
    ${S.mode === 'daily' ? `<p class="streak">${st >= 2 ? st + '日続けています' : '今日が1日目。あしたは別の空です'}</p>` : ''}
    <h3>放送した日</h3>
    <ol class="days">${dayRows}</ol>
    <h3>空の覚え帳（今回見たしるし）</h3>
    <p class="note">印は、そのしるしを見たあくる朝。しずくが雨、丸が晴れで、前に見たぶんも入っています。右はしは、この町の決まりです。</p>
    <ul class="effects">${eff}</ul>
    <h3>言った%と、本当に降ったわりあい</h3>
    ${honestHtml()}
    <div class="menu">
      <button class="big primary" id="again"><span class="big-t">14日つづける</span><span class="big-s">毎回ちがう空</span></button>
      <button class="big" id="toTitle"><span class="big-t">はじめの画面へ</span></button>
    </div>`;
  $('again').addEventListener('click', () => start('free'));
  $('toTitle').addEventListener('click', toTitle);
  const strip = S.days.map((d) => (d.rained ? '雨' : '晴')).join('');
  postResult(
    (S.mode === 'daily' ? '降水確率 ' + S.ymd.slice(5).replace('-', '/') + ' 今日の7日' : '降水確率 14日') +
      '\n' +
      minus(mine) +
      '点（毎日50%と言うと0点）\n' +
      S.ps.join(' ') +
      // 今日の7日は、だれでも同じ空。降ったかどうかは言わない
      (S.mode === 'daily' ? '' : '\n' + strip),
    // きのうの自分とくらべるのは、その日の最初の1回
    S.mode === 'daily' ? { date: S.ymd, value: loadToday()?.score ?? mine, unit: '点' } : undefined,
  );
  show('result');
  paintGrand();
  $('result').scrollTop = 0;
  chime();
}

/** 終わりの大きな傘。1日が布1まいで、点の高い日ほど長い。 */
function paintGrand() {
  const g = $('grand');
  if (!g || app.dataset.screen !== 'result') return;
  const size = g.parentElement.clientWidth;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  g.width = g.height = Math.round(size * dpr);
  const c = g.getContext('2d');
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  const list = S.days.map((d, i) => ({ wet: d.rained, ...cloth(dayScore(S.ps[i], d.rained)), text: S.ps[i] + '%' }));
  umbrellaOfDays(c, size / 2, size / 2, size / 2 - 6, list, "Suuji, 'Arial Narrow', sans-serif");
}
window.addEventListener('resize', paintGrand);
document.fonts?.ready.then(paintGrand);

// ---------- タイトル ----------
function toTitle() {
  const today = loadToday();
  const part = loadPart();
  $('dailySub').textContent = today ? '今日は済み ' + minus(today.score) + '点' : part ? `${part.done.length + 1}日目から続ける` : '今日はだれでも同じ空';
  $('goDaily').classList.toggle('main', !today);
  $('goFree').classList.toggle('main', !!today);
  const best = loadBest();
  $('freeSub').textContent = best ? 'さいこう ' + best + '点' : '毎回ちがう空';
  const st = currentStreak();
  const sl = $('streakLine');
  sl.hidden = !loadDays().length;
  sl.textContent = st >= 2 ? st + '日続けています' : 'いままでに' + loadDays().length + '日';
  $('goHonest').hidden = !histRows(loadHist()).length;
  $('goNotes').hidden = !noteRows(loadNotes()).some((r) => r.n);
  delete app.dataset.sky;
  show('title');
}

// ---------- 紙（遊び方・正直さ） ----------
let sheetBack = null;
/** はじめての人も、すぐ1日目の夕方から。言うことは、1日目と2日目の画面で1つずつ（renderDay と send）。 */
function begin(mode) {
  lsSet(SLUG + ':rules', '1');
  start(mode);
}
function openSheet(html) {
  sheetBack = document.activeElement;
  $('sheetCard').innerHTML = '<div>' + html + '</div><button class="go" id="sheetClose">とじる</button>';
  $('sheet').hidden = false;
  $('sheetClose').addEventListener('click', closeSheet);
  $('sheetClose').focus({ preventScroll: true });
}
function closeSheet() {
  $('sheet').hidden = true;
  if (sheetBack && sheetBack.focus) sheetBack.focus({ preventScroll: true });
}
function helpHtml() {
  return `<h2 id="sheetTitle">点のつき方</h2>
  <p>1日の点はあなたの言った%と、本当に降ったかで決まります。</p>
  <table class="pts"><thead><tr><th>言った%</th><th>降った日</th><th>降らなかった日</th></tr></thead><tbody>
  ${[0, 20, 50, 80, 100].map((p) => `<tr><td>${icon(p)}${p}%</td><td>${signed(dayScore(p, true))}点</td><td>${signed(dayScore(p, false))}点</td></tr>`).join('')}
  </tbody></table>
  <p><b>50%はいつも0点</b>。言い切るほど、当たれば増え、外れると大きく減ります。本当にそう思う%をそのまま言うのが、いちばん点が伸びます。</p>
  <details><summary style="padding:12px 0;font-weight:700;cursor:pointer">くわしく</summary>
  <p>町の10人は、1人ずつ「何%と聞いたら傘を持つか」がちがいます。本屋さんは10%で持ち、カメの部長は100%でないと持ちません。70%と言えば、7人が傘を持って出ます。放送が2日続けて外れると、松じいは当たるまで信じてくれません。</p>
  <p>町の空には決まりがあります。効くしるしと、何の関係もないしるしがまじっています。どちらだったかは、あくる朝、しるしのカードで分かります。夕方のカードの「5回で雨4回」は、前に同じしるしを5回見て、あくる朝が4回雨だった、ということです。</p>
  <p>しるしのとおりに言っても、たまたま外れる日はあります。運で大きく動いたときは、終わりにそう言います。</p>
  ${oldBest() ? '<p>点の決まりが変わりました（前は50%が75点）。前の「さいこう」は、いまの点に直してあります。</p>' : ''}
  <p class="small">操作: 傘をなぞって回す。＋−のボタンでも。キーボードは ←→ で10%ずつ、数字キーで 0〜90%、Enter で放送。</p></details>`;
}

// ---------- 傘を回して決める ----------
function turnable() {
  const sc = $('scale');
  let dragging = false;
  const fromAt = (e, first) => {
    const r = sc.getBoundingClientRect();
    const [x, y] = [e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2];
    if (Math.hypot(x, y) < r.width * 0.05) return;
    let p = ((Math.atan2(x, -y) / (Math.PI * 2) + 1) % 1) * 100;
    // 押したときは、押した布のところまでぬらす。なぞるときは近い骨へ
    if (first) p = Math.ceil(p / 10) * 10;
    // 真上をまたいでも、0% と 100% のあいだを飛ばない
    if (!first && Math.abs(p - S.pct) > 60) p = S.pct > 50 ? 100 : 0;
    setPct(p);
  };
  sc.addEventListener('pointerdown', (e) => {
    if (S.phase !== 'evening') return;
    dragging = true;
    wake();
    try {
      sc.setPointerCapture(e.pointerId);
    } catch (err) {}
    fromAt(e, true);
    e.preventDefault();
  });
  sc.addEventListener('pointermove', (e) => {
    if (dragging) fromAt(e);
  });
  const end = () => (dragging = false);
  sc.addEventListener('pointerup', end);
  sc.addEventListener('pointercancel', end);
}
/** 地面の波もん。場所は、いつも同じ。 */
function rings() {
  const r = rng(3);
  $('rings').innerHTML = Array.from({ length: 18 }, () => `<i style="left:${(r() * 100).toFixed(1)}%;top:${(r() * 100).toFixed(1)}%;--s:${(10 + r() * 30).toFixed(0)}px;--d:${(-r() * 2.4).toFixed(2)}s"></i>`).join('');
}

// ---------- 入力 ----------
$('goDaily').addEventListener('click', () => begin('daily'));
$('goFree').addEventListener('click', () => begin('free'));
$('goHelp').addEventListener('click', () => openSheet(helpHtml()));
$('goHonest').addEventListener('click', () => openSheet('<h2 id="sheetTitle">言った%と、本当に降ったわりあい</h2>' + honestHtml()));
$('goNotes').addEventListener('click', () => openSheet('<h2 id="sheetTitle">空の覚え帳</h2>' + notesHtml()));
$('btnHome').addEventListener('click', toTitle);
$('btnSound').addEventListener('click', () => setSound(!soundOn));
$('minus').addEventListener('click', () => setPct(S.pct - 10));
$('plus').addEventListener('click', () => setPct(S.pct + 10));
$('calc').addEventListener('click', () => {
  lsSet(SLUG + ':calc', calcOpen() ? 'off' : 'on');
  showCalc();
});
$('send').addEventListener('click', send);
$('next').addEventListener('click', next);
$('sheet').addEventListener('click', (e) => {
  if (e.target === $('sheet')) closeSheet();
});
window.addEventListener('keydown', (e) => {
  if (!$('sheet').hidden) {
    if (e.key === 'Escape' || e.key === 'Enter') {
      e.preventDefault();
      closeSheet();
    }
    return;
  }
  const scr = app.dataset.screen;
  if (scr === 'play') {
    if (S.phase === 'evening') {
      if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') setPct(S.pct - 10);
      else if (e.key === 'ArrowRight' || e.key === 'ArrowUp') setPct(S.pct + 10);
      else if (e.key === 'Home') setPct(0);
      else if (e.key === 'End') setPct(100);
      else if (/^[0-9]$/.test(e.key)) setPct(Number(e.key) * 10);
      else if (e.key === 'Enter' || e.key === ' ') {
        if (e.target && e.target.tagName === 'BUTTON' && e.target.id !== 'send' && e.key === ' ') return;
        send();
      } else return;
      e.preventDefault();
    } else if ((e.key === 'Enter' || e.key === ' ') && e.target !== $('calc')) {
      e.preventDefault();
      next();
    }
  } else if (e.key === ' ' || e.key.startsWith('Arrow')) {
    if (scr === 'title' || scr === 'result') return; // 画面の中をスクロールできるように
  }
});

turnable();
rings();
setSound(soundOn);
publishRecord();
toTitle();
