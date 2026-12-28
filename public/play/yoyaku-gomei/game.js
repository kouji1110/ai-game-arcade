import * as L from './logic.js';
import { RYOKAN_ART, shoes } from './draw.js';
import { EKI_ART } from './eki-draw.js';
import { STRONG } from './knots.js';
import { PLACES, askWords, clueWords, gist, heardOf, helloWords, lastWords, murmurs, pushText, reasonText, say, thought } from './words.js';
import { openFuro, furoNote } from './furo-view.js';
import { cardOf, markDay, resultOf, streakLine, todayOf, ymdNow } from './daily.js';

const SLUG = 'yoyaku-gomei';
const { YOU, N } = L;
const $ = (id) => document.getElementById(id);
const view = $('view');
const read = (k, d) => { try { return JSON.parse(localStorage.getItem(`${SLUG}:${k}`)) ?? d; } catch { return d; } };
const write = (k, v) => { try { localStorage.setItem(`${SLUG}:${k}`, JSON.stringify(v)); } catch { /* 保存できなくても遊べる */ } };
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
/** いまの場所。W: 言葉、U: 画面の文、D: 絵 */
const ART = { ryokan: RYOKAN_ART, eki: EKI_ART };
let W = PLACES.ryokan;
let U = W.ui;
let D = ART.ryokan;
const san = (x) => W.san(x);
const factOf = (e) => W.CLUE_FACT[e.how].replace('{n}', e.set.length);
/** 「たぬき」が、行の終わりで「た」と「ぬき」に分かれないように */
const nb = (s) => s.replaceAll(W.foe, `<span class="nb">${W.foe}</span>`);
let timers = [];
const later = (ms, f) => timers.push(setTimeout(f, calm ? Math.min(ms, 300) : ms));
const stop = () => { timers.forEach(clearTimeout); timers = []; };

/* ---------- 音 ---------- */
let sound = read('sound', true) !== false;
let ac = null;
function tone(freq, len, { type = 'triangle', vol = 0.12, to = freq, at = 0 } = {}) {
  if (!sound) return;
  try {
    ac ??= new AudioContext();
    if (ac.state === 'suspended') ac.resume();
    const t = ac.currentTime + at;
    const o = ac.createOscillator();
    const g = ac.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    o.frequency.exponentialRampToValueAtTime(to, t + len);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    o.connect(g).connect(ac.destination);
    o.start(t);
    o.stop(t + len);
  } catch { /* 音が出ないだけ */ }
}
const VOICES = [330, 150, 420, 210, 300, 480, 185];
const blip = (i) => [0, 0.07, 0.15].forEach((at, k) => tone(VOICES[i] * [1, 1.12, 0.94][k], 0.06, { at, vol: 0.06 }));
/** 座がざわつく: 低いひとつと、ざわざわ */
const stirSound = (hits) => { tone(98, 0.7, { to: 60, type: 'sine', vol: 0.45 }); tone(784, 0.16, { type: 'square', vol: 0.05 }); for (let k = 0; k < hits; k++) tone(420 + k * 90, 0.09, { at: 0.3 + k * 0.13, vol: 0.1, to: 620 + k * 90 }); };
const splash = () => { tone(420, 0.4, { to: 90, type: 'sine', vol: 0.25 }); tone(900, 0.25, { to: 300, at: 0.1, vol: 0.06 }); };
/** ストーブの火がはぜる音 */
const crackle = () => [0, 0.13, 0.21, 0.5, 0.62, 1.1].forEach((at, k) => tone(700 + k * 130, 0.05, { type: 'square', at, vol: 0.05, to: 200 }));
/** 腹つづみ（駅では、氷がぴしっと鳴る） */
const pon = () => { if (W.id === 'eki') { tone(1900, 0.09, { to: 900, vol: 0.16 }); tone(2500, 0.14, { to: 1300, at: 0.1, vol: 0.12 }); return; } tone(190, 0.3, { to: 95, type: 'sine', vol: 0.4 }); tone(210, 0.3, { to: 100, type: 'sine', vol: 0.4, at: 0.24 }); };

/* ---------- 画面を1枚出す ---------- */
let g = null;
let ui = null; // { queue, chances, marks, clue, now, askAt, dream }
let acts = {};
let votes = null;
/** 押す所をさす指 */
const YUBI = '<svg class="yubi" viewBox="0 0 26 33" aria-hidden="true"><path d="M6 21V4.2a3 3 0 0 1 6 0V13h7a5 5 0 0 1 5 5v4.5A8.5 8.5 0 0 1 15.5 31h-3A8.5 8.5 0 0 1 4 24.5L1.3 19.5a2.4 2.4 0 0 1 4.1-2.5z"/></svg>';
/** 顔の下に、その人のくつが1足。いなくなると、くつもない。たぬき（雪だるま）だった人のは、葉っぱ（水）になる */
const pair = (state, name = '') => `<svg class="kutsu" viewBox="0 0 72 94" ${name ? `role="img" aria-label="${name}"` : 'aria-hidden="true"'}>${shoes(W.id, state)}</svg>`;
function faces(point = false) {
  return `<div class="faces">${g.alive.map((on, i) => {
    const tan = g.how[i] === 'bath' && g.roles[i] === 'tanuki' || i !== YOU && g.roles[YOU] === 'tanuki' && g.roles[i] === 'tanuki';
    const mark = ui.marks[i];
    const n = votes?.[i];
    const aim = point && ui.now === i;
    const cls = [on ? '' : 'out', tan ? 'tanuki' : '', ui.now === i ? 'now' : '', aim ? 'aim' : ''].join(' ');
    const state = on ? (tan ? U.st.pal : '') : g.how[i] === 'night' ? U.st.night : tan ? U.st.foe : U.st.out;
    return `<button data-act="who" data-i="${i}" class="${cls}" aria-label="${san(i)}${state ? `、${state}` : ''}${mark ? `、しるし${mark}` : ''}">${D.chip(i, { out: W.id === 'eki' && tan ? 'snow' : g.how[i] })}<span>${W.NAMES[i]}</span>${pair(!on && tan ? 'foe' : on ? '' : 'none')}${n ? `<i class="n">${n}</i>` : mark ? `<i class="${mark === '×' ? 'bad' : ''}">${mark}</i>` : ''}${aim ? YUBI : ''}</button>`;
  }).join('')}</div>`;
}
function show({ stage, cls = '', words, foot, on = {}, fact = true, strip = true, live = false, point = '', says = [] }) {
  stop();
  acts = on;
  $('app').dataset.screen = 'view';
  view.className = '';
  const f = fact && ui.clue ? `<button class="fact" data-act="clues">${U.host}「<b>${nb(ui.clue.short)}</b>」</button>` : '';
  view.innerHTML = `<header class="bar"><button data-act="quit">やめる</button><b>${ui.head}</b>${g.alive[YOU] ? '<button data-act="rules">遊び方</button>' : '<button data-act="skip">結果まで進める</button>'}</header>${strip ? faces(point === 'faces') : ''}<div class="stage ${cls}">${stage}${f}</div><div class="words" ${live ? 'aria-live="polite"' : ''}>${words}</div><div class="foot">${foot}</div>`;
  if (strip) arrows(says);
  view.querySelector('.foot .go:not(.sub, .dim, :disabled)')?.focus({ preventScroll: true });
}
/** だれが、だれのことを言ったか: 顔の列の下に矢印。赤はうたがっている、緑は信じている */
const PLUS = new Set(['suspect', 'expose', 'turn']);
function aims(l) {
  if (l.act === 'nose' || l.act === 'nose2') return (l.res ?? []).map((r) => ({ s: l.s, x: r.x, bad: r.t }));
  if (!PLUS.has(l.act) && l.act !== 'trust' || !Number.isInteger(l.x) || l.x === l.s) return [];
  return [{ s: l.s, x: l.x, bad: l.act !== 'trust' }];
}
function arrows(says) {
  const list = says.flatMap(aims);
  const box = view.querySelector('.faces');
  if (!list.length || !box) return;
  box.classList.add('aimed');
  const cells = [...box.querySelectorAll('button')];
  const at = (i) => cells[i].offsetLeft + cells[i].offsetWidth / 2;
  const top = cells[0].offsetTop + cells[0].offsetHeight;
  const paths = list.map(({ s, x, bad }, k) => {
    const [a, b] = [at(s) + (k % 3 - 1) * 5, at(x) + (list.filter((o, j) => j < k && o.x === x).length * 11)];
    return `<g class="${bad ? 'bad' : 'good'}" style="animation-delay:${k * 0.12}s"><path d="M${a} ${top + 1}C${a} ${top + 25} ${b} ${top + 27} ${b} ${top + 9}"/><path class="tip" d="M${b - 6} ${top + 11}L${b} ${top + 1}L${b + 6} ${top + 11}Z"/></g>`;
  }).join('');
  box.insertAdjacentHTML('beforeend', `<svg class="aims" aria-hidden="true">${paths}</svg>`);
}
const go = (act, label, cls = '', more = '') => `<button class="go ${cls}" data-act="${act}" ${more}>${label}</button>`;
view.addEventListener('click', (e) => {
  const b = e.target.closest('[data-act]');
  if (!b || b.disabled) return;
  const { act } = b.dataset;
  if (acts[act]) return acts[act](b);
  if (act === 'quit') return quit();
  if (act === 'who') return person(Number(b.dataset.i));
  if (act === 'clues') return clues();
  if (act === 'skip') return skip();
  if (act === 'rules') return rules();
});
const picks = (list, cls = '') => `<div class="pick">${list.map((i) => `<button data-act="pick" data-i="${i}" class="${cls}" aria-pressed="false">${D.chip(i)}${W.NAMES[i]}</button>`).join('')}</div>`;
const others = () => L.living(g).filter((i) => i !== YOU);

function home() {
  stop();
  remember();
  g = null;
  setPlace(read('place', 'ryokan'));
  dailyNote();
  view.innerHTML = '';
  $('app').dataset.screen = 'title';
  const r = read('score', { win: 0, all: 0 });
  $('count').textContent = r.all ? `${r.all}回とまって${r.win}勝` : '1人・5分くらい';
  // はじめての人は、1分で1匹見やぶる「ひと風呂」から。3つ解くか、宴会に出たことがあれば、宴会が先
  const bath = furoNote(read('furo', {}));
  const fresh = !r.all && bath.done < 3;
  $('app').dataset.fresh = String(fresh);
  $('furoNote').textContent = bath.note;
  $('furo').classList.toggle('main', fresh);
  $('start').classList.toggle('main', !fresh);
}

/* ---------- 重ねて出す紙 ---------- */
let closeSheet = null;
function sheet(html, buttons = [], on = null) {
  const back = document.activeElement;
  $('card').innerHTML = `${html}${buttons.length ? `<div class="foot">${buttons.map(([label], i) => `<button class="go ${i || ['とじる', 'やめる'].includes(label) ? 'sub' : ''}" data-b="${i}">${label}</button>`).join('')}</div>` : ''}`;
  $('sheet').hidden = false;
  $('card').scrollTop = 0;
  view.inert = true;
  $('title').inert = true;
  closeSheet = (f) => { $('sheet').hidden = true; view.inert = false; $('title').inert = false; closeSheet = null; if (back?.isConnected) back.focus({ preventScroll: true }); f?.(); };
  $('card').onclick = (e) => {
    const b = e.target.closest('button');
    if (!b || b.disabled) return;
    if (b.dataset.b) return closeSheet(buttons[b.dataset.b][1]);
    on?.(b);
  };
  $('sheet').onclick = (e) => { if (e.target === $('sheet') && buttons.at(-1)?.[0] === 'とじる') closeSheet(); };
  $('card').querySelector('button')?.focus({ preventScroll: true });
}
addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && closeSheet) closeSheet();
  if (['ArrowUp', 'ArrowDown', ' '].includes(e.key) && !e.target.closest?.('button, .review, #card')) e.preventDefault();
});
const rules = () => sheet(nb(U.rules), [['とじる', null]]);
const quit = () => (g.over ? home() : ui.today && !ui.today.again ? sheet(`<h2 id="cardTitle">今日の宴会をやめますか</h2><p>とちゅうの話は消えます。もう一度入ると、はじめからです。記録になるのは、さいごまでいた、さいしょの1回です。</p>`, [['つづける', null], ['やめる', home]]) : sheet(`<h2 id="cardTitle">${U.quit[0]}</h2><p>${U.quit[1]}</p>`, [['つづける', null], ['やめる', home]]));
function clues() {
  const list = g.ev.filter((e) => e.k === 'clue');
  sheet(`<h2 id="cardTitle">${U.hostSan}の話</h2><p>${U.cluesNote}</p><ul class="gists" style="margin-top:12px">${list.map((e) => `<li><b>${W.day(e.day)}</b><span>${e.set.map(san).join('、')}。${factOf(e)}。</span></li>`).join('')}</ul>`, [['とじる', null]]);
}

/* ---------- 人の紙: 言ったこと、しるし、話しかける ---------- */
const canTalk = () => ui.phase === 'talk' && g.alive[YOU] && ui.chances > 0;
function history(i) {
  const rows = [];
  for (let d = 1; d <= g.day; d++) {
    for (const l of g.log) if (l.s === i && l.day === d && l.gist) rows.push([d, l.gist]);
    for (const e of g.ev) if (e.k === 'vote' && e.s === i && e.day === d) rows.push([d, `票は${san(e.x)}に入れた`]);
  }
  return rows.length ? `<ul class="gists">${rows.map(([d, t]) => `<li><b>${W.day(d)}</b><span>${t}</span></li>`).join('')}</ul>` : '<p>手がかりになることは、まだ言っていません。</p>';
}
function person(i) {
  const me = i === YOU;
  const can = canTalk() && !me && g.alive[i];
  const mark = ['○', '△', '×'];
  const state = g.alive[i] ? W.WHO[i] : g.how[i] === 'night' ? U.st2.night : g.roles[i] === 'tanuki' ? U.st2.foe : U.st2.out;
  const role = me ? `<p>${U.role[g.roles[YOU]].title}</p>${secrets()}` : '';
  sheet(`<div class="top">${D.chip(i, { out: g.how[i] })}<div><h2 id="cardTitle">${me ? U.you : san(i)}</h2><p>${state}</p></div></div>${role}${me ? '' : `<h3>自分用のしるし</h3><div class="marks">${mark.map((m) => `<button data-m="${m}" aria-pressed="${ui.marks[i] === m}" aria-label="しるし ${m}">${m}</button>`).join('')}</div>`}
  ${can ? `<h3>口をはさむ（あと${ui.chances}回）</h3><div class="acts"><button data-a="suspect">「${san(i)}があやしい」</button><button data-a="trust">「${san(i)}は人だと思う」</button><button data-a="ask">「だれがあやしいと思いますか」と聞く</button></div>` : ''}
  <h3>${me ? 'あなたが言ったこと' : '言ったこと、したこと'}</h3>${history(i)}`, [['とじる', null]], (b) => {
    if (b.dataset.m) {
      ui.marks[i] = ui.marks[i] === b.dataset.m ? '' : b.dataset.m;
      for (const o of $('card').querySelectorAll('[data-m]')) o.setAttribute('aria-pressed', String(ui.marks[i] === o.dataset.m));
      view.querySelector('.faces').outerHTML = faces();
      return;
    }
    if (b.dataset.a === 'ask') return closeSheet(() => { ui.chances -= 1; push(L.youAsk(g, i)); });
    if (b.dataset.a) return why(i, b.dataset.a);
  });
}
/** わけをえらぶ。ほんとうにあったことだけが出る */
function why(x, kind, { free = false } = {}) {
  const sign = kind === 'suspect' ? 1 : -1;
  // 前に言ったつじつまは、もうみんなが知っている。いちばん下に、そう書いて出す
  ui.said ??= new Set();
  const said = (e) => ui.said.has(`${x}:${e.id}`);
  const list = L.reasons(g, YOU, x, sign, { as: 'crowd', max: 4 }).toSorted((a, b) => said(a) - said(b));
  sheet(`<h2 id="cardTitle">「${san(x)}${sign > 0 ? 'が、あやしい' : 'は、人だと思う'}」<br />どうしてですか。</h2><p>上にあるわけほど、みんなが信じます。</p><div class="acts">${list.map((e) => `<button data-r="${e.id}" class="${STRONG.has(e.kind) && !said(e) ? 'key' : ''}">${said(e) ? '<small>もう言った</small>' : STRONG.has(e.kind) ? '<small>つじつまが合わない</small>' : e.kind === 'me' && g.roles[YOU] !== 'tanuki' ? '<small>あなただけが知っている</small>' : ''}${reasonText(g, e, x, YOU)}から</button>`).join('')}<button data-r="">なんとなく</button></div>`, [['やめる', free ? afterAsk : null]], (b) => {
    const r = b.dataset.r === '' ? null : /^\d+$/.test(b.dataset.r) ? Number(b.dataset.r) : b.dataset.r;
    if (r !== null) ui.said.add(`${x}:${r}`);
    closeSheet(() => { if (!free) ui.chances -= 1; push((sign > 0 ? L.youSuspect : L.youTrust)(g, x, r)); });
  });
}
/** 口をはさむ: だれのことを言うか、名のるか */
function butt() {
  const role = g.roles[YOU];
  const told = g.ev.some((e) => e.k === 'nose' && e.s === YOU && e.day === g.day);
  const watched = g.ev.some((e) => e.k === 'watch' && e.s === YOU);
  sheet(`<h2 id="cardTitle">だれのことを話しますか</h2><p>あと${ui.chances}回、口をはさめます。</p>${picks(others())}<h3>名のる${role === 'nose' || role === 'watch' ? '' : '（うそでも、かまいません）'}</h3><div class="acts"><button data-c="nose" ${told ? 'disabled' : ''}>「${U.noseClaim}」<span>${U.claimNote.nose}</span></button><button data-c="watch" ${watched ? 'disabled' : ''}>「${U.watchClaim}」<span>${U.claimNote.watch}</span></button></div>`, [['とじる', null]], (b) => {
    if (b.dataset.i) return closeSheet(() => person(Number(b.dataset.i)));
    if (b.dataset.c === 'watch') return closeSheet(() => { ui.chances -= 1; push(L.youWatch(g)); });
    if (b.dataset.c === 'nose') return claim();
  });
}
function claim() {
  const said = new Set(g.ev.filter((e) => e.k === 'nose' && e.s === YOU).flatMap((e) => e.res.map((r) => r.x)));
  const tell = (res) => closeSheet(() => { ui.chances -= 1; push(L.youClaim(g, res)); });
  if (g.roles[YOU] === 'nose') {
    const res = g.sniffed.filter((r) => !said.has(r.x)).map(({ x, t }) => ({ x, t }));
    if (!res.length) return sheet(`<h2 id="cardTitle">${U.noNews[0]}</h2><p>${U.noNews[1]}</p>`, [['とじる', null]]);
    return sheet(`<h2 id="cardTitle">${U.tellQ}</h2><p>${res.map((r) => `${san(r.x)}は${r.t ? W.foe : '人'}。`).join('')}</p><p>${U.tellNote}</p>`, [['話す', () => { ui.chances -= 1; push(L.youClaim(g, res)); }], ['やめる', null]]);
  }
  let x = null;
  sheet(`<h2 id="cardTitle">${U.fakeQ}</h2>${picks(others().filter((i) => !said.has(i)))}<h3>どちらだったと言いますか</h3><div class="pick" style="grid-template-columns:1fr 1fr"><button data-t="1" disabled>${W.foe}</button><button data-t="0" disabled>人</button></div>`, [['やめる', null]], (b) => {
    if (b.dataset.i) {
      x = Number(b.dataset.i);
      for (const o of $('card').querySelectorAll('[data-i]')) o.setAttribute('aria-pressed', String(o === b));
      for (const o of $('card').querySelectorAll('[data-t]')) o.disabled = false;
    } else if (b.dataset.t) tell([{ x, t: b.dataset.t === '1' }]);
  });
}

/* ---------- はじまり ---------- */
function secrets() {
  const role = g.roles[YOU];
  if (role === 'nose') return g.sniffed.length ? `<p>${U.sniffed}: ${g.sniffed.map((r) => `${san(r.x)}は${r.t ? W.foe : '人'}`).join('、')}</p>` : '';
  if (role === 'watch') return g.watched.length ? `<p>${U.watched}: ${g.watched.map((r) => `${san(r.x)}${r.saved ? U.drove : ''}`).join('、')}</p>` : '';
  if (role === 'tanuki') return `<p>なかまは、${san(L.tanukis(g).find((x) => x !== YOU))}です。</p>`;
  return '';
}
let want = read('want', 'any');
/* 使った言いまわしは端末におぼえておき、次の回は、長く使っていないものから出す */
const heardKey = () => (W.id === 'eki' ? 'heard-eki' : 'heard');
const recall = () => { const h = read(heardKey(), {}); return h && typeof h === 'object' && Object.values(h).every((v) => Array.isArray(v) && v.every(Number.isInteger)) ? h : {}; };
function remember() {
  if (!g) return;
  const h = recall();
  for (const [k, now] of Object.entries(heardOf(g))) h[k] = [...(h[k] ?? []).filter((n) => !now.includes(n)), ...now];
  write(heardKey(), h);
}
/*
 * はじめての人には、決まりを先に読ませない。はじめての場所の、はじめの1回のあいだだけ、要るときに1行ずつ言う（言葉は ui.teach）。
 * 「rules」はその場所で遊んだことがある目印、「first」は、もう言った行。1回さいごまで行くと、消える。
 */
const keyOf = (k) => (W.id === 'eki' ? `${k}-eki` : k);
function lessons() {
  if (!read(keyOf('rules'), false)) { write(keyOf('rules'), true); write(keyOf('first'), []); }
  const told = read(keyOf('first'), null);
  return Array.isArray(told) ? told : null;
}
/** まだ言っていない行なら、いちどだけ */
function lesson(k) {
  if (!ui.told || ui.told.includes(k)) return '';
  ui.told.push(k);
  write(keyOf('first'), ui.told);
  return `<p class="mind">${nb(U.teach[k] ?? U.hint[k])}</p>`;
}
/** はじめての人の役の説明は、はじめの画面ではなく、その役をつかうときに1回だけ */
function power() {
  if (!ui.told || ui.used || g.roles[YOU] === 'tanuki') return '';
  ui.used = true;
  return `<p>${nb(U.role[g.roles[YOU]].body)}</p>`;
}
/** today: 今日の宴会（みんな同じ顔ぶれ）。言いまわしも同じになるように、おぼえているものは使わない */
function begin(today = null) {
  const last = read('seed', 0);
  let seed = today ? today.seed : (Date.now() ^ (last * 2654435761)) >>> 0;
  const told = lessons();
  const fresh = !read('score', { all: 0 }).all;
  if (!today) write('seed', seed % 100000);
  // さいしょの1回は、おまかせでも人。たぬきの役は、決まりが分かってからのほうがおもしろい
  const deal = () => L.newGame({ seed, want: today || want === 'any' && (!last || fresh && told) ? 'human' : want, place: W.id, minds: W.minds, heard: today ? {} : recall() });
  g = deal();
  // はじめての人には、役のない人を。夜にすることが無いぶん、話し合いだけに集中できる
  while (!today && fresh && told && !['plain', 'tanuki'].includes(g.roles[YOU])) { seed = (seed + 1) >>> 0; g = deal(); }
  ui = { today, mine: [], queue: [], chances: 0, marks: Array(N).fill(''), clue: null, now: YOU, dream: false, head: W.day(1), phase: 'open', peak: 0, clues: {}, told, teach: fresh || !!told, noses: new Set() };
  votes = null;
  const role = g.roles[YOU];
  const pal = L.tanukis(g).find((x) => x !== YOU);
  if (role !== 'nose') L.firstNight(g);
  show({
    stage: D.hallScene(YOU, { mood: role === 'tanuki' ? 'glad' : 'calm' }), fact: false,
    words: `<h2>${U.role[role].title}</h2>${told && role !== 'tanuki' ? `<p>${nb(U.teach.open)}</p>` : ''}${told && role !== 'tanuki' ? '' : `<p>${U.role[role].body}</p>`}${role === 'tanuki' ? `<p>なかまは、<b>${san(pal)}</b>です。</p>` : ''}`,
    foot: role === 'nose' ? go('ok', U.firstGo) : go('ok', U.openGo),
    on: { ok: role === 'nose' ? () => nightPick(true) : day },
  });
}

/* ---------- 昼 ---------- */
function day() {
  if (g.over) return end();
  ui.phase = 'morning';
  votes = null;
  ui.now = null;
  ui.head = U.morningHead(g.day);
  const e = L.clue(g);
  const taken = ui.night ? ui.night.taken : null;
  const news = g.day === 1 ? helloWords(g)
    : taken === null ? U.safe
      : taken === YOU ? U.youOut : U.taken(san(taken));
  let told = '';
  if (e) {
    told = clueWords(g, e);
    ui.clue = { short: `${e.set.map((x) => W.NAMES[x]).join('・')}。${factOf(e)}` };
  } else ui.clue = null;
  if (taken === YOU) ui.dream = true;
  show({
    stage: D.morning(taken), fact: false,
    words: `<p>${news}</p>${told ? `<p class="line" style="font-size:17px">${told}</p><p><b style="color:var(--hi)">${nb(factOf(e))}。</b></p>` : `<p class="line">${U.nothing}</p>`}${ui.dream && !ui.dreamt ? `<p class="mind">${U.dream}</p>` : taken !== null && g.day > 1 ? lesson('lose') : e ? lesson('clue') : ''}`,
    foot: (g.alive[YOU] && g.day > 1 ? go('first', '先に話す', 'dim') : '') + go('ok', '話し合いへ'),
    on: { ok: () => { if (ui.phase !== 'talk') openTalk(); next(); }, first: () => { if (ui.phase !== 'talk') openTalk(); butt(); } },
  });
  if (taken !== null && g.day > 1) pon();
}
function openTalk() {
  ui.phase = 'talk';
  ui.dreamt ||= ui.dream;
  ui.head = U.talk(g.day);
  ui.chances = L.CHANCES;
  ui.queue = L.order(g);
  ui.pending = [];
  // 相手のほうから、あなたに聞く
  ui.askAt = g.alive[YOU] && (g.day > 1 || g.rnd() < 0.6) ? 2 + Math.floor(g.rnd() * 3) : -1;
  ui.turn = 0;
}
function next() {
  if (ui.pending.length) return speech(ui.pending.shift());
  if (ui.turn === ui.askAt && !g.said[YOU].has(`s${g.day}`)) { ui.askAt = -1; return askYou(); }
  if (g.day === 1 && ui.turn === 0 && ui.queue.length > 3) return hunches();
  ui.turn += 1;
  const i = ui.queue.shift();
  if (i === undefined) return ready();
  const l = keep(L.speak(g, i));
  ui.pending.push(...L.rest(g).map(keep));
  speech(l);
}
/**
 * 1日目のはじめは、だれも手がかりを持っていない。4人ぶんの「なんとなく」を1人ずつ聞かせると、することのない画面が続くので、
 * 1つの画面にならべる（第584回）。わけのある話や、役の名のりが出たら、そこで止めて、その話は1人の画面で聞く。
 */
const vague = (l) => ['suspect', 'trust'].includes(l.act) && (l.r === null || l.r === undefined) || ['chat', 'unsure'].includes(l.act);
function hunches() {
  const list = [];
  const room = innerHeight < 660 ? 3 : 4;
  while (list.length < room && ui.queue.length) {
    ui.turn += 1;
    const l = keep(L.speak(g, ui.queue.shift()));
    const more = L.rest(g).map(keep);
    if (!vague(l)) { ui.pending.push(l, ...more); break; }
    list.push(l);
    if (more.some((m) => m.act !== 'defend') || list.length + more.length > room) { ui.pending.push(...more); break; }
    list.push(...more);
  }
  if (list.length < 2) { ui.pending.unshift(...list); return next(); }
  ui.now = null;
  show({
    stage: D.roomScene(), cls: 'slim', live: true, says: list,
    words: `<h2>みんなの、さいしょの勘</h2><ul class="says big hunch">${list.map((l) => `<li>${D.chip(l.s)}<span><b>${W.NAMES[l.s]}</b>「${l.text}」</span></li>`).join('')}</ul>${ui.teach ? '<p class="mind">どれも、ただの勘です。赤い矢印の先が、うたがわれている人です。</p>' : ''}`,
    foot: talkFoot(),
    on: { next, butt },
  });
  list.forEach((l, k) => later(k * 260, () => blip(l.s)));
}
/** そのときの言葉と、頭の中を、その場で書きとめておく（あとで変わらないように） */
function keep(l) {
  l.text = say(g, l);
  l.mind = l.s === YOU ? '' : thought(g, l);
  l.gist = gist(g, l);
  l.effect = l.s === YOU || l.act === 'expose' ? pushText(g, l) : '';
  l.graph = l.mood.map((v) => Math.round(v * 100));
  if (g.alive[YOU]) ui.peak = Math.max(ui.peak, l.graph[YOU]);
  return l;
}
function push(lines) { ui.pending.push(...lines.map(keep)); next(); }
const moodOf = (l) => (l.act === 'defend' || l.act === 'caught' ? 'worry' : l.act === 'unsure' ? 'worry' : ['trust', 'believe', 'guardOk', 'chat'].includes(l.act) ? 'glad' : 'talk');
const talkFoot = (label = 'つづきを聞く', act = 'next', point = '') => (g.alive[YOU] ? go('butt', `口をはさむ<small>あと${ui.chances}回</small>${point === 'butt' ? YUBI : ''}`, `dim ${point === 'butt' ? 'aim' : ''}`, ui.chances ? '' : 'disabled') : '') + go(act, label);
/** 決定的な食いちがいが出て、座がざわつく。言われた人のまわりで、だれがはっとしたかを見せる */
function stir(l) {
  ui.now = l.x;
  const said = murmurs(g, l);
  const hits = l.push.filter((m) => m.state === 'hit').length;
  const knew = l.push.filter((m) => m.state === 'knew').length;
  const X = l.x === YOU ? 'あなた' : san(l.x);
  const head = hits > 1 ? `${hits}人の顔色が変わりました。` : hits === 1 ? `${san(l.push.find((m) => m.state === 'hit').i)}の顔色が変わりました。` : knew === l.push.length ? `${knew > 1 ? 'みんなが' : `${san(l.push[0].i)}が`}、うなずきました。` : `みんなが${X}を見ました。`;
  show({
    stage: D.stir(l.x, l.push), cls: 'stir', live: true, fact: false,
    words: `<h2>${head}</h2><ul class="says">${said.map((m) => `<li><b>${W.NAMES[m.i]}</b><span>「${m.text}」</span></li>`).join('')}</ul>${lesson('stir')}`,
    foot: talkFoot(l.x === YOU ? 'つづきを聞く' : '答えを聞く'),
    on: { next, butt },
  });
  stirSound(hits);
}
/** せりふの下の、ひとこと。いま出た役の名のりの意味を先に、なければ、はじめての人への次の1行を。[文, 指をさす所] */
function hint(l) {
  if (l.act === 'nose') ui.noses.add(l.s);
  if (!ui.teach || l.s === YOU || ui.dream || l.act === 'nose' && g.roles[YOU] === 'nose') return ['', ''];
  const role = l.act === 'nose' ? (ui.noses.size > 1 ? 'rival' : 'nose') : l.act === 'watch' ? 'watch' : '';
  if (role) return [`<p class="mind">${nb(U.hint[role])}</p>`, ''];
  if (l.act === 'trust' && !ui.green) { ui.green = true; return ['<p class="mind">緑の矢印の先は、人だと信じている相手です。</p>', '']; }
  // わけのない「なんとなく」は、手がかりとまちがえられやすい
  if (l.act === 'suspect' && (l.r === null || l.r === undefined)) return [`<p class="mind">${U.hint.guess}</p>`, ''];
  const quiet = ui.chances === L.CHANCES && l.act !== 'defend';
  if (!ui.told) return [g.day === 1 && ui.turn === 4 && quiet ? `<p class="mind">${U.hint.butt}</p>` : '', ''];
  const next = [['lie', g.roles[YOU] !== 'tanuki'], ['faces', ui.turn >= 2], ['butt', ui.turn >= 4 && quiet]].find(([k, on]) => on && !ui.told.includes(k));
  return next ? [lesson(next[0]), next[0]] : ['', ''];
}
function speech(l) {
  if (l.act === 'stir') return stir(l);
  ui.now = l.s;
  const mood = moodOf(l) === 'glad' && l.act !== 'chat' ? 'talk' : moodOf(l);
  const [more, point] = hint(l);
  show({
    stage: D.hallScene(l.s, { mood, tic: l.tic ?? -1 }), cls: 'talk-in', live: true, point, says: [l],
    words: `<p class="who">${l.s === YOU ? 'あなた' : san(l.s)}${l.tic >= 0 ? `<small>${W.TICS[l.s][l.tic]}</small>` : ''}</p><p class="line">「${l.text}」</p>${ui.dream && l.s !== YOU ? `<p class="mind">${l.mind}</p>` : more}`,
    foot: talkFoot(undefined, undefined, point),
    on: { next, butt },
  });
  blip(l.s);
}
function askYou() {
  const who = others()[Math.floor(g.rnd() * others().length)];
  ui.now = who;
  const text = askWords(g, who, g.seed + g.day);
  show({
    stage: D.hallScene(who, { mood: 'talk' }), live: true,
    words: `<p class="who">${san(who)}</p><p class="line">「${text}」</p>${lesson('ask')}`,
    foot: go('dunno', 'まだ分からない', 'dim') + go('answer', '答える'),
    on: { dunno: afterAsk, answer: () => sheet(`<h2 id="cardTitle">だれがあやしいですか</h2><p>答えるのは口をはさむ回数に入りません。</p>${picks(others())}`, [['まだ分からない', afterAsk]], (b) => { if (b.dataset.i) closeSheet(() => why(Number(b.dataset.i), 'suspect', { free: true })); }) },
  });
  blip(who);
}
function afterAsk() { next(); }
function ready() {
  ui.now = null;
  show({
    stage: D.roomScene(),
    words: `<h2>${U.readyH}</h2><p>${g.alive[YOU] ? U.readyP : 'みんなが票を入れます。'}</p>`,
    foot: talkFoot('票を入れる', 'vote'),
    on: { butt, vote: ballot, next },
  });
}

/* ---------- 票とお風呂 ---------- */
function ballot() {
  ui.phase = 'vote';
  ui.head = U.ballot(g.day);
  if (!g.alive[YOU]) return opened(L.vote(g, null));
  show({
    stage: D.roomScene(), strip: true,
    words: `<h2>${U.ballotQ}</h2>${lesson('ballot')}${picks(others())}`,
    foot: '<button class="go" data-act="ok" disabled>この人に入れる</button>',
    on: {
      pick: (b) => { ui.pick = Number(b.dataset.i); for (const o of view.querySelectorAll('.pick button')) o.setAttribute('aria-pressed', String(o === b)); view.querySelector('.foot .go').disabled = false; },
      ok: () => { ui.mine.push(g.roles[ui.pick] === 'tanuki'); opened(L.vote(g, ui.pick)); },
    },
  });
}
function opened(r) {
  votes = r.n;
  const by = Object.keys(r.n).map(Number).toSorted((a, b) => r.n[b] - r.n[a]);
  let k = 0;
  const rows = by.map((x) => `<li class="${r.top.includes(x) && r.top.length === 1 ? 'top' : ''}"><b>${W.NAMES[x]} ${r.n[x]}</b><div>${Object.entries(r.votes).filter(([, y]) => y === x).map(([s]) => `<span style="animation-delay:${(k++) * 0.12}s">${s === '0' ? 'あなた' : W.NAMES[s]}</span>`).join('')}</div></li>`).join('');
  const one = r.top.length === 1;
  show({
    stage: D.roomScene(),
    words: `<h2 role="status">${one ? U.chosen(r.top[0] === YOU ? 'あなた' : san(r.top[0])) : U.tie}</h2><ul class="votes">${rows}</ul>`,
    foot: go('ok', r.turns.length ? 'わけを聞く' : one ? U.toBath : U.toNight),
    on: { ok: () => (r.turns.length ? turned(r) : after(r)) },
  });
  r.turns.forEach(keep);
  ui.votes = [...(ui.votes ?? []), { day: g.day, n: r.n, top: r.top }];
}
const after = (r) => (r.top.length === 1 ? tub(r.top[0], r.votes) : dusk());
/** 言ったことと、票がちがった人が、わけを言う */
function turned(r) {
  show({
    stage: D.hallScene(r.turns[0].s, { mood: 'talk' }), cls: 'talk-in', fact: false,
    words: `<h2>言ったことと、<br />票がちがう人がいます。</h2><ul class="says big">${r.turns.map((l) => `<li>${D.chip(l.s)}<span><b>${W.NAMES[l.s]}</b>「${l.text}」${ui.dream ? `<em>${l.mind}</em>` : ''}</span></li>`).join('')}</ul>`,
    foot: go('ok', r.top.length === 1 ? U.toBath : U.toNight),
    on: { ok: () => after(r) },
  });
  blip(r.turns[0].s);
}
function tub(x, v) {
  votes = null;
  const t = L.bathe(g, x, v);
  ui.now = null;
  ui.head = U.tubHead(g.day);
  // 答えは、しっぽがうくまで言わない。顔の列もまだ変えない
  const name = x === YOU ? 'あなた' : san(x);
  show({ stage: D.bath(x, t), fact: false, strip: false, words: `<h2>${U.tubIn(name)}</h2>`, foot: '', on: {} });
  if (W.id === 'eki') crackle(); else splash();
  later(2300, () => {
    if (t) pon();
    const word = x === YOU ? (t ? U.youT : U.youH) : lastWords(g, x, t);
    view.querySelector('.words').innerHTML = `<h2 role="status">${t ? U.tubT : U.tubH}</h2><p class="line">「${word}」</p>${x === YOU ? `<p class="mind">${U.youAfter}</p>` : g.over ? '' : lesson('win')}`;
    if (x === YOU) ui.dream = true;
    view.querySelector('.foot').innerHTML = go('ok', g.over ? U.toEnd : U.toNight);
    acts = { ok: () => (g.over ? end() : dusk()) };
    view.querySelector('.foot .go').focus({ preventScroll: true });
  });
}

/* ---------- 夜 ---------- */
function dusk() {
  votes = null;
  const role = g.alive[YOU] ? g.roles[YOU] : '';
  if (role === 'nose' || role === 'watch' || role === 'tanuki') return nightPick(false);
  ui.head = U.night(g.day);
  show({ stage: D.night(g.alive), fact: false, words: `<h2>${U.duskH}</h2><p>${g.alive[YOU] ? U.duskAlive : U.duskDead}</p>${lesson('night')}`, foot: go('ok', U.nextDay), on: { ok: () => dawn(null) } });
}
function nightPick(first) {
  const role = g.roles[YOU];
  const done = new Set(g.sniffed.map((r) => r.x));
  const list = others().filter((x) => (role === 'nose' ? !done.has(x) : role === 'tanuki' ? g.roles[x] !== 'tanuki' : true));
  if (!list.length) return dawn(null);
  const pal = L.tanukis(g).find((x) => x !== YOU);
  const tip = role === 'tanuki' && g.alive[pal] ? L.huntTarget(g) : null;
  ui.head = first ? U.before : U.night(g.day);
  ui.phase = 'night';
  show({
    stage: D.night(g.alive), fact: false, strip: false,
    words: `<h2>${U.pickQ[role]}</h2>${power()}${first || role === 'tanuki' ? '' : lesson('night')}${tip !== null ? `<p>${san(pal)}「${san(tip)}がいいと思う」</p>` : ''}${picks(list)}`,
    foot: `<button class="go" data-act="ok" disabled>${U.pickGo[role]}</button>`,
    on: {
      pick: (b) => { ui.pick = Number(b.dataset.i); for (const o of view.querySelectorAll('.pick button')) o.setAttribute('aria-pressed', String(o === b)); view.querySelector('.foot .go').disabled = false; },
      ok: () => {
        const x = ui.pick;
        if (role !== 'nose') return dawn(x);
        if (first) { L.firstNight(g, x); return smelt(x, day); }
        const t = g.roles[x] === 'tanuki';
        return smelt(x, () => dawn(x), t);
      },
    },
  });
}
function smelt(x, then) {
  const t = g.roles[x] === 'tanuki';
  show({ stage: D.night(g.alive), fact: false, strip: false, words: `<h2 role="status">${U.smelt(san(x), t)[0]}</h2><p>${U.smelt(san(x), t)[1]}</p>`, foot: go('ok', then === day ? U.openGo : U.nextDay), on: { ok: then } });
  tone(t ? 160 : 520, 0.5, { type: 'sine', vol: 0.2, to: t ? 120 : 640 });
}
function dawn(you) {
  ui.night = L.night(g, you);
  if (g.over) return lastMorning();
  day();
}
/** 朝になったら、もう勝負がついていた */
function lastMorning() {
  const x = ui.night.taken;
  ui.now = null;
  ui.head = U.morningHead(g.day);
  show({ stage: D.morning(x), fact: false, words: `<h2>${U.last(x === YOU ? 'あなた' : san(x))}</h2><p>${U.lastP(L.living(g).length)}</p>`, foot: go('ok', U.toEnd), on: { ok: end } });
  pon();
}
/** 見物をやめて、最後まで進める */
function skip() {
  let guard = 0;
  while (!g.over && guard++ < 12) {
    if (ui.phase !== 'talk' && ui.phase !== 'vote') { if (ui.phase !== 'morning') L.clue(g); ui.queue = L.order(g); }
    for (const i of ui.queue) { keep(L.speak(g, i)); L.rest(g).forEach(keep); }
    ui.queue = [];
    if (ui.phase !== 'vote' || !votes) {
      const r = L.vote(g, null);
      r.turns.forEach(keep);
      if (r.top.length === 1) L.bathe(g, r.top[0], r.votes);
    } else {
      const last = ui.votes.at(-1);
      if (last.top.length === 1) L.bathe(g, last.top[0], Object.fromEntries(g.ev.filter((e) => e.k === 'vote' && e.day === g.day).map((e) => [e.s, e.x])));
    }
    votes = null;
    ui.phase = 'night';
    if (!g.over) ui.night = L.night(g, null);
  }
  end();
}

/* ---------- 会計 ---------- */
/** くつ箱: 7足のうち、2足が葉っぱになった */
const genkan = (ts) => `<ul class="genkan">${W.NAMES.map((n, i) => `<li>${pair(ts.includes(i) ? 'foe' : '')}<b>${n}</b></li>`).join('')}</ul>`;
/** 送る絵: 上に会計、下にくつ箱 */
const card = (ts, bill) => `<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="800" viewBox="0 0 1280 800"><rect width="1280" height="800" fill="${W.id === 'eki' ? '#2a3a6b' : '#0b4648'}"/>${bill.replace(/<svg[^>]*>/, '<svg x="0" y="0" width="1280" height="590" viewBox="0 106 390 180" preserveAspectRatio="xMidYMid slice">')}<g>${W.NAMES.map((n, i) => `<g transform="translate(${62 + i * 176} 606) scale(1.28)">${shoes(W.id, ts.includes(i) ? 'foe' : '')}</g><text x="${108 + i * 176}" y="772" font-size="32" font-weight="800" text-anchor="middle" fill="#f3e2b4" font-family="'Hiragino Mincho ProN','Yu Mincho','Noto Serif JP',serif">${n}</text>`).join('')}</g></svg>`;
function end() {
  if (!g.over) g.over = L.check(g) ?? 'tanuki';
  const meTan = g.roles[YOU] === 'tanuki';
  const won = (g.over === 'tanuki') === meTan;
  const ts = L.tanukis(g);
  if (!ui.saved) remember();
  if (ui.told) { ui.told = null; write(keyOf('first'), null); }
  if (ui.today && !ui.result) settle();
  if (!ui.saved && !ui.today?.again) {
    ui.saved = true;
    const r = read('score', { win: 0, all: 0 });
    const score = { win: r.win + (won ? 1 : 0), all: r.all + 1 };
    write('score', score);
    try { localStorage.setItem(`arcade:record:${SLUG}`, JSON.stringify({ label: `${score.all}回とまって${score.win}勝`, updatedAt: Date.now() })); } catch { /* なくても遊べる */ }
    learn();
  }
  ui.phase = 'end';
  ui.now = null;
  ui.head = U.endHead;
  g.alive[YOU] = true; // 「結果まで進める」を消す（勝負はもう決まっている）
  const names = ts.map((x) => (x === YOU ? 'あなた' : san(x))).join('と');
  const how = g.over === 'people' ? U.endP : U.endF;
  const today = ui.today;
  show({
    stage: D.bill(g.over, Array.from({ length: N }, (_, i) => ({ i, t: ts.includes(i) }))), fact: false, strip: false,
    words: `<span class="tag">${g.over === 'people' ? U.winP : U.winF}${won ? '・あなたの勝ち' : ''}</span><h2 role="status">${U.were(names)}</h2>${genkan(ts)}<p>${how}</p>${today ? `<p class="mind">${today.again ? '今日の記録はさいしょの1回のままです。' : `今日の宴会を記録しました。${streakLine(ui.result.streak)}。`}あしたの宴会は、0時にかわります。</p>` : ''}`,
    foot: go('minds', 'みんなの頭の中', 'sub') + (today ? go('home', 'はじめの画面へ') : go('again', U.again)),
    on: { minds: review, again: () => begin(), home, quit: home },
  });
  if (won) { tone(523, 0.18); tone(659, 0.18, { at: 0.16 }); tone(784, 0.4, { at: 0.32 }); } else pon();
  if (today) sendDaily(); else sendResult(won, names, meTan);
}
function graph() {
  const pts = g.log.filter((l) => l.graph);
  const w = 640, h = 260, l = 66, b = 34;
  const X = (k) => l + (k / Math.max(1, pts.length - 1)) * (w - l - 14);
  const Y = (v) => 14 + (1 - v / 100) * (h - b - 14);
  const ids = [...new Set([YOU, ...L.tanukis(g)])];
  const outAt = (i) => { const e = g.ev.find((q) => (q.k === 'bath' || q.k === 'night') && q.x === i); return e ? pts.filter((p) => p.day < e.day || (p.day === e.day && e.k === 'bath')).length : pts.length; };
  const days = [...new Set(pts.map((p) => p.day))].map((d) => { const k = pts.findIndex((p) => p.day === d); return `<path d="M${X(k)} 14V${h - b}" stroke="#d6dade" stroke-width="2"/><text x="${X(k) + 5}" y="${h - 10}" font-size="19" font-weight="800" fill="#5b6470">${W.day(d)}</text>`; }).join('');
  const lines = ids.map((i) => { const col = i === YOU ? '#22161f' : D.COAT[i]; const p = pts.slice(0, outAt(i)).map((q, k) => `${k ? 'L' : 'M'}${X(k).toFixed(1)} ${Y(q.graph[i]).toFixed(1)}`).join(''); return `<path d="${p}" fill="none" stroke="${col}" stroke-width="6" stroke-linejoin="round" stroke-linecap="round" ${i === YOU ? 'stroke-dasharray="2 11"' : ''}/>`; }).join('');
  return `<svg class="graph" viewBox="0 0 ${w} ${h}" role="img" aria-label="話が進むにつれて、みんながどれだけうたがっていたか">${[0, 50, 100].map((v) => `<path d="M${l} ${Y(v)}H${w - 14}" stroke="#e6e9ec" stroke-width="2"/><text x="${l - 6}" y="${Y(v) + 6}" font-size="17" font-weight="700" text-anchor="end" fill="#5b6470">${v}%</text>`).join('')}${days}${lines}</svg><div class="key">${ids.map((i) => `<span><i style="background:${i === YOU ? 'repeating-linear-gradient(90deg,#fff 0 5px,transparent 5px 9px)' : D.COAT[i]}"></i>${i === YOU ? 'あなた（点線）' : `${san(i)}（${W.foe}）`}</span>`).join('')}</div>`;
}
function review() {
  const days = [...new Set(g.log.map((l) => l.day))];
  const best = L.reasons(g, YOU, L.tanukis(g).find((x) => x !== YOU), 1, { as: 'crowd', max: 1 })[0];
  const turns = (d) => g.log.filter((l) => l.day === d && l.act === 'turn');
  const ballots = (d) => {
    const by = new Map();
    for (const e of g.ev) if (e.k === 'vote' && e.day === d) by.set(e.x, [...(by.get(e.x) ?? []), e]);
    return by.size ? `<li class="note">票　${[...by].toSorted((p, q) => q[1].length - p[1].length).map(([x, list]) => `${x === YOU ? 'あなた' : san(x)}に ${list.map((e) => (e.s === YOU ? 'あなた' : W.NAMES[e.s])).join('・')}`).join('／')}</li>` : '';
  };
  const part = (d) => {
    const clue = g.ev.find((e) => e.k === 'clue' && e.day === d);
    const tub1 = g.ev.find((e) => e.k === 'bath' && e.day === d);
    const lost = g.ev.find((e) => e.k === 'night' && e.day === d);
    const role = U.roleName;
    return `<h3>${W.day(d)}</h3><ul class="minds">${lost ? `<li class="note">${U.rev.taken(san(lost.x))}</li>` : ''}${clue ? `<li class="note">${U.hostSan}「${clue.set.map(san).join('、')}。${factOf(clue)}」</li>` : ''}${g.log.filter((l) => l.day === d && l.text).map((l) => (l.act === 'stir' ? `<li class="note">${l.voices.map((m) => `${W.NAMES[m.i]}「${m.text}」`).join('')}</li>` : `${l.act === 'turn' && l === turns(d)[0] ? ballots(d) : ''}<li class="${g.roles[l.s] === 'tanuki' ? 't' : ''}">${D.chip(l.s)}<div><p>${W.NAMES[l.s]}（${role[g.roles[l.s]]}）「${l.text}」</p>${l.mind ? `<p>${l.mind}</p>` : ''}${l.effect ? `<p class="eff">${l.effect}</p>` : ''}</div></li>`)).join('')}${turns(d).length ? '' : ballots(d)}${tub1 ? `<li class="note">${U.rev.tub(san(tub1.x), tub1.t)}</li>` : `<li class="note">${U.rev.no}</li>`}</ul>`;
  };
  long('みんなの頭の中', `<h2>あのとき、みんなは<br />こう思っていました。</h2><p>相手の6人は、あなたの正体を知らないまま、聞いた話と票だけで考えていました。%は、そのときの本人の見こみ。黄色はあなたの一言で動いた分です。</p>${graph()}${best ? `<p>${U.rev.best}${reasonText(g, best, L.tanukis(g).find((x) => x !== YOU))}。</p>` : ''}${days.map(part).join('')}`, end);
}
function long(head, html, back) {
  stop();
  $('app').dataset.screen = 'view';
  view.className = 'long';
  view.innerHTML = `<header class="bar"><button data-act="back">もどる</button><b>${head}</b></header><div class="review" tabindex="0">${html}</div>`;
  acts = { back };
  view.querySelector('.bar button').focus({ preventScroll: true });
}

/* ---------- くせ手帳: 終わった回の、しぐさとうその数 ---------- */
const ticsKey = () => (W.id === 'eki' ? 'tics-eki' : 'tics');
function learn() {
  const all = read(ticsKey(), {});
  for (const l of g.log) {
    if (l.s === YOU || !(l.tic >= 0)) continue;
    const row = (all[l.s] ??= [[0, 0], [0, 0], [0, 0]])[l.tic];
    row[1] += 1;
    if (l.lie) row[0] += 1;
  }
  write(ticsKey(), all);
}
function habits() {
  const all = read(ticsKey(), {});
  const seen = Object.keys(all).length;
  ui = null;
  long('くせ手帳', `<h2>うそをつくとき、<br />何をしていましたか。</h2><p>${seen ? '終わった回の答えをひとりでに書きとめています。3つのしぐさのうち1つは、うそのときに出やすいくせです。' : U.habitsWait}</p>${seen ? `<ul class="tics">${[1, 2, 3, 4, 5, 6].map((i) => { const rows = all[i] ?? [[0, 0], [0, 0], [0, 0]]; return `<li>${D.chip(i).replace('<svg', '<svg class="f"')}<div><b>${san(i)}</b>${W.TICS[i].map((t, k) => { const [lie, n] = rows[k]; return `<p class="${n >= 3 && lie / n > 0.5 ? 'hot' : ''}"><span>${t}</span><b>${n ? `${n}回のうち、うそ${lie}回` : 'まだ'}</b></p>`; }).join('')}</div></li>`; }).join('')}</ul>` : ''}`, home);
}

/* ---------- 今日の宴会 ---------- */
const placeName = (id) => (id === 'eki' ? '雪の駅' : '山の旅館');
/** 端末にのこす、今日の記録（さいしょに終わった1回だけ） */
const dailySaved = () => { const d = read('daily', null); return d && d.on === ymdNow() ? d : null; };
function settle() {
  const { on, md, place, again } = ui.today;
  const r = { on, md, place: placeName(place), people: g.over === 'people', days: `${W.day(Math.max(...g.log.map((l) => l.day)))}まで`, votes: ui.mine, peak: ui.peak };
  ui.result = { ...r, streak: 0 };
  if (again) return;
  ui.result.streak = markDay(on);
  write('daily', ui.result);
}
function dailyNote() {
  const t = todayOf();
  const d = dailySaved();
  $('dailyNote').innerHTML = d ? `今日は済み（${d.people ? '見つけた' : 'だまされた'}）<br />もう1回もできます` : `${t.md}・${placeName(t.place)}<br />みんな同じ7人`;
}
function startDaily() {
  const today = { ...todayOf(), again: !!dailySaved() };
  setPlace(today.place);
  begin(today);
}
/** 送る文と絵。だれがたぬき（雪だるま）だったかは、書かない */
async function sendDaily() {
  const text = resultOf(ui.result);
  send(text);
  const own = [];
  for (const l of g.log) { if (g.ev.some((e) => (e.k === 'bath' || e.k === 'night') && e.x === YOU && (e.day < l.day || e.day === l.day && e.k === 'night'))) break; if (l.graph) own.push(l.graph[YOU]); }
  const css = getComputedStyle($('app'));
  send(text, await paint(cardOf(ui.result, D.line(ui.result.people ? 'glad' : 'worry'), own, [css.getPropertyValue('--world'), css.getPropertyValue('--deep')])));
}

/* ---------- 結果を送る ---------- */
const send = (text, image) => { try { parent.postMessage({ type: 'arcade:result', slug: SLUG, text, ...(image ? { image } : {}) }, location.origin); } catch { /* 単独で開いているとき */ } };
/** SVG を、1280×800 の絵にする。できなければ undefined（文は送ってある） */
async function paint(src) {
  try {
    const img = new Image();
    img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(src)}`;
    await img.decode();
    const cv = document.createElement('canvas');
    cv.width = 1280;
    cv.height = 800;
    cv.getContext('2d').drawImage(img, 0, 0, 1280, 800);
    return cv.toDataURL('image/jpeg', 0.86);
  } catch { return undefined; }
}
async function sendResult(won, names, meTan) {
  const text = `${W.id === 'ryokan' ? '予約は5名様です' : `予約は5名様です「${U.title}」`}\n${g.over === 'people' ? U.winP : U.winF}（わたしは${meTan ? W.foe : '人'}で、${won ? '勝ち' : '負け'}）\n${W.foe}は${names.replace('あなた', 'わたし')}。${ui.peak ? `いちばんうたがわれたとき、${ui.peak}%` : ''}`;
  const src = card(L.tanukis(g), view.querySelector('.stage svg').outerHTML);
  send(text);
  send(text, await paint(src));
}

/* ---------- はじめの画面 ---------- */
function setPlace(id) {
  W = PLACES[id] ?? PLACES.ryokan;
  U = W.ui;
  D = ART[W.id];
  $('app').dataset.place = W.id;
  $('app').querySelector('h1').innerHTML = U.h1;
  $('app').querySelector('.poster-head p').innerHTML = U.lead;
  $('start').querySelector('b').textContent = U.start;
  $('foe').textContent = W.foe;
  // 山の旅館では、ポスターをそのまま掛ける。雪の駅は、駅の絵
  const inn = W.id === 'ryokan';
  $('title').classList.toggle('hung', inn);
  $('title').querySelector('.poster-art').innerHTML = inn ? '<img src="poster.jpg" alt="" width="900" height="1200" />' : D.poster();
  for (const b of document.querySelectorAll('[data-place-id]')) b.setAttribute('aria-pressed', String(b.dataset.placeId === W.id));
}
$('places').addEventListener('click', (e) => { const id = e.target.closest('[data-place-id]')?.dataset.placeId; if (id) { write('place', id); setPlace(id); } });
$('start').addEventListener('click', () => begin());
$('daily').addEventListener('click', startDaily);
$('furo').addEventListener('click', () => {
  setPlace('ryokan'); // ひと風呂は、いつも山の旅館。えらんである場所は、もどったときのまま
  openFuro({
    D, view, read, write, sheet, go, home, nb, calm, later,
    paint(html, on, cls = '') { stop(); acts = { quit: home, ...on }; $('app').dataset.screen = 'view'; view.className = `furo ${cls}`; view.innerHTML = html; },
    on(o) { acts = { quit: home, ...o }; },
    banquet: () => { home(); begin(); },
    sounds: { splash, pon, tap: () => tone(520, 0.05, { vol: 0.05 }) },
  });
});
$('help').addEventListener('click', rules);
$('habits').addEventListener('click', habits);
const wants = () => { for (const b of document.querySelectorAll('[data-want]')) b.setAttribute('aria-pressed', String(b.dataset.want === want)); };
$('wants').addEventListener('click', (e) => { const w = e.target.closest('[data-want]')?.dataset.want; if (!w) return; want = w; write('want', w); wants(); });
const soundLabel = () => { $('sound').setAttribute('aria-pressed', String(sound)); $('sound').textContent = sound ? '音 あり' : '音 なし'; };
$('sound').addEventListener('click', () => { sound = !sound; write('sound', sound); soundLabel(); if (sound) pon(); });
wants();
soundLabel();
home();
