// 降水確率: 画面の動きと保存。天気の決まりは logic.js。
import { photo } from './photo.js';
import {
  DAILY_DAYS,
  FREE_DAYS,
  addHist,
  dailyRound,
  dayScore,
  effectTag,
  effectWord,
  readWord,
  readSummary,
  histRows,
  makeRound,
  signText,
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
/** 今日の7日の結果 { date, score, half, calc, gap } */
function loadToday() {
  const o = readJson(SLUG + ':today');
  if (o && o.date === jstYmd() && typeof o.score === 'number') return o;
  return null;
}
function loadBest() {
  const n = parseInt(lsGet(SLUG + ':best') || '0', 10);
  return n > 0 && n <= FREE_DAYS * 100 ? n : 0;
}
const loadHist = () => readJson(SLUG + ':hist');
function publishRecord() {
  const today = loadToday();
  const best = loadBest();
  let label = '';
  if (today) label = '今日の7日 ' + today.score + '点' + (typeof today.gap === 'number' ? '・ずれ' + today.gap + '%' : '');
  else if (best) label = '14日 さいこう ' + best + '点';
  else return;
  const st = currentStreak();
  if (today && st >= 2) label += '・' + st + '日続けています';
  else if (today && best) label += '・14日 ' + best + '点';
  try {
    localStorage.setItem('arcade:record:' + SLUG, JSON.stringify({ label: label.slice(0, 40), updatedAt: Date.now() }));
  } catch (e) {}
}
function postResult(text) {
  let image;
  try {
    image = photo(S.days, S.ps, S.days.map((d, i) => dayScore(S.ps[i], d.rained)));
  } catch (e) {} // 絵がなくても、文は送れる
  try {
    parent.postMessage({ type: 'arcade:result', slug: SLUG, text: text, image: image }, location.origin);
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
  sky: '#26304a',
  sky2: '#344062',
  sunset: '#ef8a55',
  sunset2: '#f6b26b',
  grey: '#59627a',
  far: '#3b4766',
  near: '#1c2235',
  town: '#12161f',
  win: '#ffe500',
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
    p.push(`<path d="M0 ${H * 0.55}H${W * 0.7}V${H * 0.75}H0z" fill="${SC.sunset}"/>`);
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
  teach: false, // はじめて遊ぶ人の1日目だけ、しるしの意味を先に見せる
};

function show(screen) {
  app.dataset.screen = screen;
}

function renderStrip() {
  const ol = $('strip');
  ol.innerHTML = '';
  S.days.forEach((d, i) => {
    const li = document.createElement('li');
    if (i < S.ps.length) {
      li.className = d.rained ? 'wet' : 'dry';
      li.textContent = d.rained ? '雨' : '晴';
      li.title = i + 1 + '日目 ' + S.ps[i] + '%';
    } else {
      li.className = i === S.i ? 'now' : '';
      li.textContent = String(i + 1);
    }
    ol.appendChild(li);
  });
}

function total() {
  return S.ps.reduce((a, p, i) => a + dayScore(p, S.days[i].rained), 0);
}

function setPct(v, silent) {
  const n = snap(v);
  if (n !== S.pct && !silent) tick();
  S.pct = n;
  $('pct').innerHTML = n + '<small>%</small>';
  const sc = $('scale');
  sc.setAttribute('aria-valuenow', String(n));
  sc.setAttribute('aria-valuetext', n + '%');
  sc.style.setProperty('--v', String(n));
  sc.querySelectorAll('i').forEach((el) => el.classList.toggle('on', Number(el.dataset.p) <= n));
  $('ifs').innerHTML = `降れば <b>${dayScore(n, true)}点</b>　降らなければ <b>${dayScore(n, false)}点</b>`;
  $('minus').disabled = n <= 0;
  $('plus').disabled = n >= 100;
}

/** しるしのカードに、効きめの札を付ける（あくる朝。はじめての人の1日目は、夕方から）。 */
function tagSigns() {
  const d = S.days[S.i];
  [...$('signs').children].forEach((li, i) => {
    const t = effectTag(d.obs[i].id, d.obs[i].s);
    const em = document.createElement('em');
    em.className = t.dir > 0 ? 'wet' : t.dir < 0 ? 'dry' : '';
    em.textContent = t.word;
    li.appendChild(em);
  });
}

function renderDay() {
  const d = S.days[S.i];
  S.phase = 'evening';
  $('modeLabel').textContent = S.mode === 'daily' ? '今日の7日' : '14日つづける';
  $('dayLabel').textContent = S.i + 1 + '日目の夕方（' + S.days.length + '日のうち）';
  $('totalBox').textContent = total() + '点';
  $('scene').innerHTML = sceneSvg(d.obs, 360, 130);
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
  if (S.teach && !S.i) {
    tagSigns();
    $('scene').insertAdjacentHTML('beforeend', '<p>1日目だけ、しるしの意味が見えます</p>');
  }
  $('evening').hidden = false;
  $('morning').hidden = true;
  renderStrip();
  setPct(S.ps.length ? S.ps[S.ps.length - 1] : 50, true);
}

const VOICES = {
  wetHigh: ['傘を持って出た人が、ちゃんと助かりました。', '「ゆうべの放送のとおりだね」と、駅の人。'],
  wetLow: ['八百屋さんの店先が、びしょぬれです。', '「傘、持ってなかったよ」と、郵便屋さん。'],
  dryHigh: ['布団を干さなかった人が、空を見上げています。', '「傘、一日じゅう持って歩いたよ」と、郵便屋さん。'],
  dryLow: ['洗濯物が、よく乾きました。', '「ゆうべの放送、たすかったよ」と、パン屋さん。'],
  mid: ['「で、結局どっちだったの」と、パン屋さん。', '半分の人が傘を持ち、半分の人が持たずに出ました。'],
};

function send() {
  if (S.phase !== 'evening') return;
  wake();
  const d = S.days[S.i];
  const p = S.pct;
  S.ps.push(p);
  S.phase = 'morning';
  lsSet(SLUG + ':hist', JSON.stringify(addHist(loadHist(), p, d.rained)));
  const mine = dayScore(p, d.rained);
  const calc = Math.round(d.chance * 100);
  const calcScore = dayScore(calc, d.rained);
  const v = $('verdict');
  v.className = 'verdict ' + (d.rained ? 'wet' : 'dry');
  v.textContent = d.rained ? 'あくる日、降りました' : 'あくる日、降りませんでした';
  $('mineP').textContent = p + '%';
  $('mineS').textContent = mine + '点';
  $('calcP').textContent = calc + '%';
  $('calcS').textContent = calcScore + '点';
  let key = 'mid';
  if (p >= 60) key = d.rained ? 'wetHigh' : 'dryHigh';
  else if (p <= 40) key = d.rained ? 'wetLow' : 'dryLow';
  $('voice').textContent = VOICES[key][S.i % 2];
  $('next').textContent = S.i + 1 >= S.days.length ? '結果を見る' : '次の夕方へ';
  if (!$('signs').querySelector('em')) tagSigns();
  $('evening').hidden = true;
  $('morning').hidden = false;
  $('totalBox').textContent = total() + '点';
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
  S.i = 0;
  S.ps = [];
  S.teach = !histRows(loadHist()).length;
  show('play');
  renderDay();
}

function bar(label, value, max, cls) {
  const w = Math.max(2, Math.round((100 * value) / max));
  return `<div class="cmp ${cls || ''}"><span>${label}</span><div class="track"><i style="width:${w}%"></i></div><b>${value}点</b></div>`;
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
      return `<li><span class="hp">${r.p}%</span><div class="htrack"><i class="said" style="left:${r.p}%"></i><i class="real" style="left:${r.rate}%"></i></div><span class="hn">${r.n}日で${r.wet}日降った<br /><b>${word}</b></span></li>`;
    })
    .join('');
  return `<p class="note">これまで <b>${n}日</b> 放送しました。黒い線があなたの言った%、黄色い丸が本当に降ったわりあい。重なるほど正直です。</p><ul class="honest">${lines}</ul>`;
}

function finish() {
  const n = S.days.length;
  const mine = total();
  const half = S.days.reduce((a, d) => a + dayScore(50, d.rained), 0);
  const calc = S.days.reduce((a, d) => a + dayScore(Math.round(d.chance * 100), d.rained), 0);
  const max = n * 100;
  const rd = readSummary(S.ps, S.days);
  let headline = '';
  if (S.mode === 'daily') {
    const first = !loadToday();
    if (first) lsSet(SLUG + ':today', JSON.stringify({ date: S.ymd, score: mine, half, calc, gap: rd.gap }));
    addDay(S.ymd);
  } else if (mine > loadBest()) {
    lsSet(SLUG + ':best', String(mine));
    headline = '<p class="badge">14日の、さいこうの点です</p>';
  }
  publishRecord();
  const luck = mine - rd.mine;
  const say = readWord(S.ps, rd);
  // 見たしるしの効きめ（強い順）
  const seen = new Map();
  S.days.forEach((d) =>
    d.obs.forEach((o) => {
      const k = o.id + ':' + o.s;
      if (!seen.has(k)) seen.set(k, o);
    }),
  );
  const effects = Array.from(seen.values())
    .map((o) => ({ o, t: signText(o.id, o.s), e: effectWord(o.id, o.s) }))
    .sort((a, b) => b.e.dir - a.e.dir);
  const eff = effects
    .map(
      (x) =>
        `<li class="d${x.e.dir < 0 ? 'm' + -x.e.dir : x.e.dir}"><span>${x.t.name}が<br /><b>${x.t.text}</b></span><em>${x.e.word}</em></li>`,
    )
    .join('');
  const dayRows = S.days
    .map((d, i) => {
      const p = S.ps[i];
      return `<li class="${d.rained ? 'wet' : 'dry'}"><span>${i + 1}日目</span><b>${p}%</b><em>${d.rained ? '雨' : '晴'}</em><i>${dayScore(p, d.rained)}点</i><small>計算 ${Math.round(d.chance * 100)}%</small></li>`;
    })
    .join('');
  const st = currentStreak();
  $('resultIn').innerHTML = `
    <p class="eyebrow">${S.mode === 'daily' ? S.ymd.slice(5).replace('-', '月') + '日の、今日の7日' : '14日つづける'}</p>
    <h2 class="score"><b>${mine}</b>点<small>／${max}</small></h2>
    ${headline}
    <div class="luck">
      <p><span>読みの点</span><b>${rd.mine}点</b></p>
      <p><span>運で動いた点</span><b class="${luck < 0 ? 'minus' : 'plus'}">${luck < 0 ? '−' + -luck : '＋' + luck}点</b></p>
      <p><span>計算した%との差</span><b>1日 ${rd.gap}%</b></p>
    </div>
    <p class="say">${say}</p>
    <p class="note">「読みの点」は、同じ空の日が何百回もあったら平均で何点になるか、です。たまたま降った・降らなかったは入りません。</p>
    <h3>読みの点でくらべる</h3>
    <div class="cmps">
      ${bar('あなた', rd.mine, max, 'me')}
      ${bar('いつも50%と言う人', rd.half, max)}
      ${bar('しるしから計算した%で言う人', rd.best, max)}
    </div>
    <p class="note">降った・降らなかったを入れた点では、「いつも50%」は${half}点、「計算した%」は${calc}点でした。</p>
    ${S.mode === 'daily' ? `<p class="streak">${st >= 2 ? st + '日続けています' : '今日が1日目。あしたは別の空です'}</p>` : ''}
    <h3>放送した日</h3>
    <ol class="days">${dayRows}</ol>
    <h3>しるしの強さ（今回見たもの）</h3>
    <p class="note">この町の決まりです。ねこや茶柱には、何の関係もありません。</p>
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
      mine +
      '点（読みの点' +
      rd.mine +
      '点・計算との差' +
      rd.gap +
      '%）\n' +
      S.ps.join(' ') +
      '\n' +
      strip,
  );
  show('result');
  $('result').scrollTop = 0;
  chime();
}

// ---------- タイトル ----------
function toTitle() {
  const today = loadToday();
  $('dailySub').textContent = today ? '今日は済み ' + today.score + '点' : '今日はだれでも同じ空';
  $('goDaily').classList.toggle('main', !today);
  $('goFree').classList.toggle('main', !!today);
  const best = loadBest();
  $('freeSub').textContent = best ? 'さいこう ' + best + '点' : '毎回ちがう空';
  const st = currentStreak();
  const sl = $('streakLine');
  sl.hidden = !loadDays().length;
  sl.textContent = st >= 2 ? st + '日続けています' : '今日の7日を' + loadDays().length + '日';
  $('goHonest').hidden = !histRows(loadHist()).length;
  show('title');
}

// ---------- 紙（遊び方・正直さ） ----------
let sheetBack = null;
let sheetGo = null; // きまりを出している間だけ、Enter で始められる
/** はじめての人にだけ、遊ぶ前にきまりを1回出す。 */
function begin(mode) {
  const seen = lsGet(SLUG + ':rules') === '1' || loadDays().length > 0 || loadBest() > 0 || loadHist() !== null || lsGet(SLUG + ':today') !== null || lsGet('arcade:record:' + SLUG) !== null;
  lsSet(SLUG + ':rules', '1');
  if (seen) return start(mode);
  openSheet(
    '<h2 id="sheetTitle">きまりは3つ</h2><ol class="how">' +
    '<li><b>1</b><span>夕方の空と町のようすを見る。<em>天気に関係ないしるし</em>もまじっている</span></li>' +
    '<li><b>2</b><span>あした降る確率を、0〜100%で言う</span></li>' +
    '<li><b>3</b><span>当たれば高い点。<em>言い切って外す</em>と大きく減る。どのしるしが効いたかは、あくる朝に分かる</span></li>' +
    '</ol><button class="go" id="sheetGo">はじめる</button>',
  );
  sheetGo = () => {
    closeSheet();
    start(mode);
  };
  $('sheetGo').addEventListener('click', sheetGo);
  $('sheetGo').focus({ preventScroll: true });
}
function openSheet(html) {
  sheetGo = null;
  sheetBack = document.activeElement;
  $('sheetCard').innerHTML = html + '<button class="go" id="sheetClose">とじる</button>';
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
  <p>1日の点は、あなたの言った%と、本当に降ったかで決まります。</p>
  <table class="pts"><thead><tr><th>言った%</th><th>降った日</th><th>降らなかった日</th></tr></thead><tbody>
  ${[0, 20, 50, 80, 100].map((p) => `<tr><td>${p}%</td><td>${dayScore(p, true)}点</td><td>${dayScore(p, false)}点</td></tr>`).join('')}
  </tbody></table>
  <p><b>50%はいつも75点</b>。言い切ると、当たれば少し増え、外れると大きく減ります。だから「本当にそう思う%」をそのまま言うのが、いちばん点が伸びます。</p>
  <p>町の空には決まりがあります。効くしるしと、何の関係もないしるしがまじっています。どちらだったかは、あくる朝、しるしの札で分かります。</p>
  <p>7日だけだと、たまたま外れる日もあります。終わりの画面の<b>「読みの点」</b>は、同じ空の日が何百回もあったら平均で何点になるか、です。たまたま降った・降らなかったは入りません。</p>
  <p class="small">操作: ＋−のボタン、下の目もりを押す・なぞる。キーボードは ←→ で10%ずつ、数字キーで 0〜90%、Enter で放送。</p>`;
}

// ---------- 目もり ----------
function buildScale() {
  const sc = $('scale');
  sc.innerHTML = '';
  for (let p = 0; p <= 100; p += 10) {
    const i = document.createElement('i');
    i.dataset.p = String(p);
    if (p % 50 === 0) i.innerHTML = `<span>${p}</span>`;
    sc.appendChild(i);
  }
  let dragging = false;
  const fromX = (x) => {
    const r = sc.getBoundingClientRect();
    setPct(((x - r.left) / r.width) * 110 - 5);
  };
  sc.addEventListener('pointerdown', (e) => {
    if (S.phase !== 'evening') return;
    dragging = true;
    wake();
    try {
      sc.setPointerCapture(e.pointerId);
    } catch (err) {}
    fromX(e.clientX);
    e.preventDefault();
  });
  sc.addEventListener('pointermove', (e) => {
    if (dragging) fromX(e.clientX);
  });
  const end = () => (dragging = false);
  sc.addEventListener('pointerup', end);
  sc.addEventListener('pointercancel', end);
}

// ---------- 入力 ----------
$('goDaily').addEventListener('click', () => begin('daily'));
$('goFree').addEventListener('click', () => begin('free'));
$('goHelp').addEventListener('click', () => openSheet(helpHtml()));
$('goHonest').addEventListener('click', () => openSheet('<h2 id="sheetTitle">言った%と、本当に降ったわりあい</h2>' + honestHtml()));
$('btnHome').addEventListener('click', toTitle);
$('btnSound').addEventListener('click', () => setSound(!soundOn));
$('minus').addEventListener('click', () => setPct(S.pct - 10));
$('plus').addEventListener('click', () => setPct(S.pct + 10));
$('send').addEventListener('click', send);
$('next').addEventListener('click', next);
$('sheet').addEventListener('click', (e) => {
  if (e.target === $('sheet')) closeSheet();
});
window.addEventListener('keydown', (e) => {
  if (!$('sheet').hidden) {
    if (e.key === 'Escape' || e.key === 'Enter') {
      e.preventDefault();
      if (e.key === 'Enter' && sheetGo && document.activeElement === $('sheetGo')) sheetGo();
      else closeSheet();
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
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      next();
    }
  } else if (e.key === ' ' || e.key.startsWith('Arrow')) {
    if (scr === 'title' || scr === 'result') return; // 画面の中をスクロールできるように
  }
});

buildScale();
setSound(soundOn);
publishRecord();
toTitle();
