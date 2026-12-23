import * as L from './logic.js';
import { bath, bill, chip, COAT, hallScene, morning, night, poster, roomScene } from './draw.js';
import { CLUES, CLUE_FACT, NAMES, TICS, WHO, gist, reasonText, san, say, thought, VOICE } from './words.js';

const SLUG = 'yoyaku-gomei';
const { YOU, N } = L;
const $ = (id) => document.getElementById(id);
const view = $('view');
const read = (k, d) => { try { return JSON.parse(localStorage.getItem(`${SLUG}:${k}`)) ?? d; } catch { return d; } };
const write = (k, v) => { try { localStorage.setItem(`${SLUG}:${k}`, JSON.stringify(v)); } catch { /* 保存できなくても遊べる */ } };
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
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
const splash = () => { tone(420, 0.4, { to: 90, type: 'sine', vol: 0.25 }); tone(900, 0.25, { to: 300, at: 0.1, vol: 0.06 }); };
/** 腹つづみ */
const pon = () => { tone(190, 0.3, { to: 95, type: 'sine', vol: 0.4 }); tone(210, 0.3, { to: 100, type: 'sine', vol: 0.4, at: 0.24 }); };

/* ---------- 画面を1枚出す ---------- */
let g = null;
let ui = null; // { queue, chances, marks, clue, now, askAt, dream }
let acts = {};
let votes = null;
function faces() {
  return `<div class="faces">${g.alive.map((on, i) => {
    const tan = g.how[i] === 'bath' && g.roles[i] === 'tanuki' || i !== YOU && g.roles[YOU] === 'tanuki' && g.roles[i] === 'tanuki';
    const mark = ui.marks[i];
    const n = votes?.[i];
    const cls = [on ? '' : 'out', tan ? 'tanuki' : '', ui.now === i ? 'now' : ''].join(' ');
    const state = on ? (tan ? 'なかまのたぬき' : '') : g.how[i] === 'night' ? '化かされて寝ている' : tan ? 'たぬきだった' : 'お風呂。人だった';
    return `<button data-act="who" data-i="${i}" class="${cls}" aria-label="${san(i)}${state ? `、${state}` : ''}${mark ? `、しるし${mark}` : ''}">${chip(i, { out: g.how[i] })}<span>${NAMES[i]}</span>${n ? `<i class="n">${n}</i>` : mark ? `<i class="${mark === '×' ? 'bad' : ''}">${mark}</i>` : ''}</button>`;
  }).join('')}</div>`;
}
function show({ stage, cls = '', words, foot, on = {}, fact = true, strip = true, live = false }) {
  stop();
  acts = on;
  $('app').dataset.screen = 'view';
  view.className = '';
  const f = fact && ui.clue ? `<button class="fact" data-act="clues">おかみ「<b>${ui.clue.short}</b>」</button>` : '';
  view.innerHTML = `<header class="bar"><button data-act="quit">やめる</button><b>${ui.head}</b>${g.alive[YOU] ? '' : '<button data-act="skip">結果まで進める</button>'}</header>${strip ? faces() : ''}<div class="stage ${cls}">${stage}${f}</div><div class="words" ${live ? 'aria-live="polite"' : ''}>${words}</div><div class="foot">${foot}</div>`;
  view.querySelector('.foot .go:not(.sub, .dim, :disabled)')?.focus({ preventScroll: true });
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
});
const picks = (list, cls = '') => `<div class="pick">${list.map((i) => `<button data-act="pick" data-i="${i}" class="${cls}" aria-pressed="false">${chip(i)}${NAMES[i]}</button>`).join('')}</div>`;
const others = () => L.living(g).filter((i) => i !== YOU);

function home() {
  stop();
  g = null;
  view.innerHTML = '';
  $('app').dataset.screen = 'title';
  const r = read('score', { win: 0, all: 0 });
  $('count').textContent = r.all ? `${r.all}回とまって${r.win}勝` : '';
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
const RULES = `<h2 id="cardTitle">遊び方</h2><p>旅館の予約は5人。なのに7人います。2人は、たぬきです。1人ずつは、みんな知っている顔です。</p>
<p><b>昼</b>は話し合い。6人が、自分で考えて話します。あなたは1日3回、口をはさめます。顔を押すと、その人が言ったことを見返せます。</p>
<p><b>夕方</b>は票。いちばん多い人がお風呂に入り、たぬきなら、しっぽがうきます。同じ数なら、だれも入りません。</p>
<p><b>夜</b>は、たぬきが1人を化かします。化かされた人は、朝まで寝たままです。</p>
<p>たぬきを2匹ともお風呂に入れたら、人の勝ち。残った人が、たぬきと同じ数になったら、たぬきの勝ち。</p>
<p>役が2つあります。<b>鼻のきく人</b>は、夜に1人をかいで、たぬきか人か分かります。<b>寝ずの番</b>は、夜に1人を守ります。どちらも、1人だけです。</p>`;
const rules = (then) => sheet(RULES, [[then ? 'わかった' : 'とじる', then]]);
const quit = () => (g.over ? home() : sheet('<h2 id="cardTitle">旅館を出ますか</h2><p>この話し合いは、なかったことになります。</p>', [['つづける', null], ['やめる', home]]));
function clues() {
  const list = g.ev.filter((e) => e.k === 'clue');
  sheet(`<h2 id="cardTitle">おかみさんの話</h2><p>おかみさんの話は、いつも本当です。</p><ul class="gists" style="margin-top:12px">${list.map((e) => `<li><b>${e.day}日目</b><span>${e.set.map(san).join('、')}。${CLUE_FACT[e.how].replace('{n}', e.set.length)}。</span></li>`).join('')}</ul>`, [['とじる', null]]);
}

/* ---------- 人の紙: 言ったこと、しるし、話しかける ---------- */
const canTalk = () => ui.phase === 'talk' && g.alive[YOU] && ui.chances > 0;
function history(i) {
  const rows = [];
  for (let d = 1; d <= g.day; d++) {
    for (const l of g.log) if (l.s === i && l.day === d && l.gist) rows.push([d, l.gist]);
    for (const e of g.ev) if (e.k === 'vote' && e.s === i && e.day === d) rows.push([d, `票は、${san(e.x)}に入れた`]);
  }
  return rows.length ? `<ul class="gists">${rows.map(([d, t]) => `<li><b>${d}日目</b><span>${t}</span></li>`).join('')}</ul>` : '<p>まだ、何も言っていません。</p>';
}
function person(i) {
  const me = i === YOU;
  const can = canTalk() && !me && g.alive[i];
  const mark = ['○', '△', '×'];
  const state = g.alive[i] ? WHO[i] : g.how[i] === 'night' ? '化かされて、寝ています。人でした' : g.roles[i] === 'tanuki' ? 'お風呂で、しっぽがうきました' : 'お風呂に入りました。人でした';
  const role = me ? `<p>${ROLE[g.roles[YOU]].title}</p>${secrets()}` : '';
  sheet(`<div class="top">${chip(i, { out: g.how[i] })}<div><h2 id="cardTitle">${me ? 'あなた（幹事）' : san(i)}</h2><p>${state}</p></div></div>${role}${me ? '' : `<h3>自分用のしるし</h3><div class="marks">${mark.map((m) => `<button data-m="${m}" aria-pressed="${ui.marks[i] === m}" aria-label="しるし ${m}">${m}</button>`).join('')}</div>`}
  ${can ? `<h3>口をはさむ（あと${ui.chances}回）</h3><div class="acts"><button data-a="suspect">「${san(i)}が、あやしい」</button><button data-a="trust">「${san(i)}は、人だと思う」</button><button data-a="ask">「だれがあやしいと思いますか」と聞く</button></div>` : ''}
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
  const list = L.reasons(g, YOU, x, sign, { as: 'crowd', min: 0.004, max: 3 });
  sheet(`<h2 id="cardTitle">「${san(x)}${sign > 0 ? 'が、あやしい' : 'は、人だと思う'}」<br />どうしてですか。</h2><p>よくきくわけほど、上に出ます。</p><div class="acts">${list.map((e) => `<button data-r="${e.id}">${reasonText(g, e, x)}から</button>`).join('')}<button data-r="">なんとなく</button></div>`, [['やめる', free ? afterAsk : null]], (b) => {
    const r = b.dataset.r === '' ? null : Number(b.dataset.r);
    closeSheet(() => { if (!free) ui.chances -= 1; push((sign > 0 ? L.youSuspect : L.youTrust)(g, x, r)); });
  });
}
/** 口をはさむ: だれのことを言うか、名のるか */
function butt() {
  const role = g.roles[YOU];
  const told = g.ev.some((e) => e.k === 'nose' && e.s === YOU && e.day === g.day);
  const watched = g.ev.some((e) => e.k === 'watch' && e.s === YOU);
  sheet(`<h2 id="cardTitle">だれのことを話しますか</h2><p>あと${ui.chances}回、口をはさめます。</p>${picks(others())}<h3>名のる${role === 'nose' || role === 'watch' ? '' : '（うそでも、かまいません）'}</h3><div class="acts"><button data-c="nose" ${told ? 'disabled' : ''}>「わたしは、鼻がきく」</button><button data-c="watch" ${watched ? 'disabled' : ''}>「わたしは、寝ずの番」</button></div>`, [['とじる', null]], (b) => {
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
    if (!res.length) return sheet('<h2 id="cardTitle">新しく言えることが、ありません</h2><p>夜に1人かぐと、次の日に言えます。</p>', [['とじる', null]]);
    return sheet(`<h2 id="cardTitle">かいだことを、話しますか</h2><p>${res.map((r) => `${san(r.x)}は、${r.t ? 'たぬき' : '人'}。`).join('')}</p><p>名のると、夜にねらわれやすくなります。</p>`, [['話す', () => { ui.chances -= 1; push(L.youClaim(g, res)); }], ['やめる', null]]);
  }
  let x = null;
  sheet(`<h2 id="cardTitle">だれをかいだことにしますか</h2>${picks(others().filter((i) => !said.has(i)))}<h3>どちらだったと言いますか</h3><div class="pick" style="grid-template-columns:1fr 1fr"><button data-t="1" disabled>たぬき</button><button data-t="0" disabled>人</button></div>`, [['やめる', null]], (b) => {
    if (b.dataset.i) {
      x = Number(b.dataset.i);
      for (const o of $('card').querySelectorAll('[data-i]')) o.setAttribute('aria-pressed', String(o === b));
      for (const o of $('card').querySelectorAll('[data-t]')) o.disabled = false;
    } else if (b.dataset.t) tell([{ x, t: b.dataset.t === '1' }]);
  });
}

/* ---------- はじまり ---------- */
const ROLE = {
  plain: { title: 'あなたは、人です。', body: 'とくべつな役はありません。話を聞いて、2匹のたぬきを見つけてください。' },
  nose: { title: 'あなたは、鼻のきく人です。', body: '夜に1人をかぐと、たぬきか人か分かります。言うか、だまっているかは、あなたしだい。' },
  watch: { title: 'あなたは、寝ずの番です。', body: '夜に1人のふすまの前にすわります。その人は、化かされません。自分は守れません。' },
  tanuki: { title: 'あなたは、たぬきです。', body: '幹事というのは、うそです。人のふりをして、うたがいをほかの人へ向けてください。' },
};
function secrets() {
  const role = g.roles[YOU];
  if (role === 'nose') return g.sniffed.length ? `<p>かいだ人: ${g.sniffed.map((r) => `${san(r.x)}は${r.t ? 'たぬき' : '人'}`).join('、')}</p>` : '';
  if (role === 'watch') return g.watched.length ? `<p>番をした相手: ${g.watched.map((r) => `${san(r.x)}${r.saved ? '（来たので、追いかえした）' : ''}`).join('、')}</p>` : '';
  if (role === 'tanuki') return `<p>なかまは、${san(L.tanukis(g).find((x) => x !== YOU))}です。</p>`;
  return '';
}
let want = read('want', 'any');
function begin() {
  const last = read('seed', 0);
  const seed = (Date.now() ^ (last * 2654435761)) >>> 0;
  write('seed', seed % 100000);
  g = L.newGame({ seed, want });
  ui = { queue: [], chances: 0, marks: Array(N).fill(''), clue: null, now: YOU, dream: false, head: '1日目', phase: 'open', peak: 0, clues: {} };
  votes = null;
  const role = g.roles[YOU];
  const pal = L.tanukis(g).find((x) => x !== YOU);
  if (role !== 'nose') L.firstNight(g);
  show({
    stage: hallScene(YOU, { mood: role === 'tanuki' ? 'glad' : 'calm' }), fact: false,
    words: `<h2>${ROLE[role].title}</h2><p>${ROLE[role].body}</p>${role === 'tanuki' ? `<p>なかまは、<b>${san(pal)}</b>です。</p>` : ''}`,
    foot: role === 'nose' ? go('ok', '1人を、かいでみる') : go('ok', '朝になる'),
    on: { ok: role === 'nose' ? () => nightPick(true) : day },
  });
}

/* ---------- 昼 ---------- */
function day() {
  if (g.over) return end();
  ui.phase = 'morning';
  votes = null;
  ui.now = null;
  ui.head = `${g.day}日目の朝`;
  const e = L.clue(g);
  const taken = ui.night ? ui.night.taken : null;
  const news = g.day === 1 ? 'おかみさんが来ました。「ご予約は5名様ですが、7名様いらっしゃいますね」'
    : taken === null ? 'みんな、ぶじに起きてきました。だれかが、たぬきを追いかえしたようです。'
      : taken === YOU ? 'あなたは、化かされました。ひたいに、葉っぱが1まい。朝まで、起きられません。' : `${san(taken)}が、起きてきません。ひたいに葉っぱが1まい。化かされました。${san(taken)}は、人でした。`;
  let told = '';
  if (e) {
    const set = e.set.map(san).join('、');
    told = CLUES[e.how][(g.seed + g.day) % 2].replace('{set}', set);
    ui.clue = { short: `${e.set.map((x) => NAMES[x]).join('・')}。${CLUE_FACT[e.how].replace('{n}', e.set.length)}` };
  } else ui.clue = null;
  if (taken === YOU) ui.dream = true;
  show({
    stage: morning(taken), fact: false,
    words: `<p>${news}</p>${told ? `<p class="line" style="font-size:17px">${told}</p><p><b style="color:var(--hi)">${CLUE_FACT[e.how].replace('{n}', e.set.length)}。</b></p>` : '<p class="line">「けさは、とくに変わったことはございません」</p>'}${ui.dream && !ui.dreamt ? '<p class="mind">夢の中では、みんなの頭の中が見えます。</p>' : ''}`,
    foot: go('ok', '話し合いへ'),
    on: { ok: talk },
  });
  if (taken !== null && g.day > 1) pon();
}
function talk() {
  ui.phase = 'talk';
  ui.dreamt ||= ui.dream;
  ui.head = `${g.day}日目の話し合い`;
  ui.chances = L.CHANCES;
  ui.queue = L.order(g);
  ui.pending = [];
  // 相手のほうから、あなたに聞く
  ui.askAt = g.alive[YOU] && (g.day > 1 || g.rnd() < 0.6) ? 2 + Math.floor(g.rnd() * 3) : -1;
  ui.turn = 0;
  next();
}
function next() {
  if (ui.pending.length) return speech(ui.pending.shift());
  if (ui.turn === ui.askAt && !g.said[YOU].has(`s${g.day}`)) { ui.askAt = -1; return askYou(); }
  ui.turn += 1;
  const i = ui.queue.shift();
  if (i === undefined) return ready();
  speech(keep(L.speak(g, i)));
}
/** そのときの言葉と、頭の中を、その場で書きとめておく（あとで変わらないように） */
function keep(l) {
  l.text = say(g, l);
  l.mind = l.s === YOU ? '' : thought(g, l);
  l.gist = gist(g, l);
  l.graph = l.mood.map((v) => Math.round(v * 100));
  if (g.alive[YOU]) ui.peak = Math.max(ui.peak, l.graph[YOU]);
  return l;
}
function push(lines) { ui.pending.push(...lines.map(keep)); next(); }
const moodOf = (l) => (l.act === 'defend' ? 'worry' : l.act === 'unsure' ? 'worry' : ['trust', 'believe', 'chat'].includes(l.act) ? 'glad' : 'talk');
const talkFoot = (label = 'つづきを聞く', act = 'next') => (g.alive[YOU] ? go('butt', `口をはさむ<small>あと${ui.chances}回</small>`, 'dim', ui.chances ? '' : 'disabled') : '') + go(act, label);
function speech(l) {
  ui.now = l.s;
  const mood = moodOf(l) === 'glad' && l.act !== 'chat' ? 'talk' : moodOf(l);
  show({
    stage: hallScene(l.s, { mood, tic: l.tic ?? -1 }), cls: 'talk-in', live: true,
    words: `<p class="who">${l.s === YOU ? 'あなた' : san(l.s)}${l.tic >= 0 ? `<small>${TICS[l.s][l.tic]}</small>` : ''}</p><p class="line">「${l.text}」</p>${ui.dream && l.s !== YOU ? `<p class="mind">${l.mind}</p>` : ''}`,
    foot: talkFoot(),
    on: { next, butt },
  });
  blip(l.s);
}
function askYou() {
  const who = others()[Math.floor(g.rnd() * others().length)];
  ui.now = who;
  const text = VOICE[who].ask[0];
  show({
    stage: hallScene(who, { mood: 'talk' }), live: true,
    words: `<p class="who">${san(who)}</p><p class="line">「${text}」</p>`,
    foot: go('dunno', 'まだ分からない', 'dim') + go('answer', '答える'),
    on: { dunno: afterAsk, answer: () => sheet(`<h2 id="cardTitle">だれがあやしいですか</h2><p>答えるのは、口をはさむ回数に入りません。</p>${picks(others())}`, [['まだ分からない', afterAsk]], (b) => { if (b.dataset.i) closeSheet(() => why(Number(b.dataset.i), 'suspect', { free: true })); }) },
  });
  blip(who);
}
function afterAsk() { next(); }
function ready() {
  ui.now = null;
  show({
    stage: roomScene(),
    words: `<h2>日が、くれてきました。</h2><p>${g.alive[YOU] ? 'そろそろ、だれをお風呂に入れるか決めます。言いのこしたことがあれば、いまのうちに。' : 'みんなが、票を入れます。'}</p>`,
    foot: talkFoot('票を入れる', 'vote'),
    on: { butt, vote: ballot, next },
  });
}

/* ---------- 票とお風呂 ---------- */
function ballot() {
  ui.phase = 'vote';
  ui.head = `${g.day}日目の票`;
  if (!g.alive[YOU]) return opened(L.vote(g, null));
  show({
    stage: roomScene(), strip: true,
    words: `<h2>だれを、お風呂に入れますか。</h2>${picks(others())}`,
    foot: '<button class="go" data-act="ok" disabled>この人に入れる</button>',
    on: {
      pick: (b) => { ui.pick = Number(b.dataset.i); for (const o of view.querySelectorAll('.pick button')) o.setAttribute('aria-pressed', String(o === b)); view.querySelector('.foot .go').disabled = false; },
      ok: () => opened(L.vote(g, ui.pick)),
    },
  });
}
function opened(r) {
  votes = r.n;
  const by = Object.keys(r.n).map(Number).toSorted((a, b) => r.n[b] - r.n[a]);
  let k = 0;
  const rows = by.map((x) => `<li class="${r.top.includes(x) && r.top.length === 1 ? 'top' : ''}"><b>${NAMES[x]} ${r.n[x]}</b><div>${Object.entries(r.votes).filter(([, y]) => y === x).map(([s]) => `<span style="animation-delay:${(k++) * 0.12}s">${s === '0' ? 'あなた' : NAMES[s]}</span>`).join('')}</div></li>`).join('');
  const one = r.top.length === 1;
  show({
    stage: roomScene(),
    words: `<h2 role="status">${one ? `お風呂は、${r.top[0] === YOU ? 'あなた' : san(r.top[0])}。` : '同じ数。だれも入りません。'}</h2><ul class="votes">${rows}</ul>`,
    foot: go('ok', one ? 'お風呂へ' : '夜になる'),
    on: { ok: () => (one ? tub(r.top[0], r.votes) : dusk()) },
  });
  ui.votes = [...(ui.votes ?? []), { day: g.day, n: r.n, top: r.top }];
}
function tub(x, v) {
  votes = null;
  const t = L.bathe(g, x, v);
  ui.now = null;
  ui.head = `${g.day}日目の夜`;
  // 答えは、しっぽがうくまで言わない。顔の列もまだ変えない
  const name = x === YOU ? 'あなた' : san(x);
  show({ stage: bath(x, t), fact: false, strip: false, words: `<h2>${name}が、お湯に入りました。</h2>`, foot: '', on: {} });
  splash();
  later(2300, () => {
    if (t) pon();
    const lines = x === YOU ? (t ? ['……ばれてしまいました。'] : ['人です。いいお湯です。']) : VOICE[x][t ? 'tail' : 'out'];
    view.querySelector('.words').innerHTML = `<h2 role="status">${t ? 'しっぽが、うきました。たぬきです。' : 'しっぽは、うきません。人でした。'}</h2><p class="line">「${lines[(g.seed + x) % lines.length]}」</p>${x === YOU ? '<p class="mind">このあとは、長湯をしながら見物です。みんなの頭の中が見えます。</p>' : ''}`;
    if (x === YOU) ui.dream = true;
    view.querySelector('.foot').innerHTML = go('ok', g.over ? '会計へ' : '夜になる');
    acts = { ok: () => (g.over ? end() : dusk()) };
    view.querySelector('.foot .go').focus({ preventScroll: true });
  });
}

/* ---------- 夜 ---------- */
function dusk() {
  votes = null;
  const role = g.alive[YOU] ? g.roles[YOU] : '';
  if (role === 'nose' || role === 'watch' || role === 'tanuki') return nightPick(false);
  ui.head = `${g.day}日目の夜`;
  show({ stage: night(g.alive), fact: false, words: `<h2>みんな、寝しずまりました。</h2><p>${g.alive[YOU] ? '廊下で、だれかの足音がします。あなたは、ふとんの中です。' : '明かりの数だけ、人がいます。人とはかぎりませんが。'}</p>`, foot: go('ok', '朝になる'), on: { ok: () => dawn(null) } });
}
function nightPick(first) {
  const role = g.roles[YOU];
  const done = new Set(g.sniffed.map((r) => r.x));
  const list = others().filter((x) => (role === 'nose' ? !done.has(x) : role === 'tanuki' ? g.roles[x] !== 'tanuki' : true));
  if (!list.length) return dawn(null);
  const pal = L.tanukis(g).find((x) => x !== YOU);
  const tip = role === 'tanuki' && g.alive[pal] ? L.huntTarget(g) : null;
  ui.head = first ? '宴会のまえ' : `${g.day}日目の夜`;
  ui.phase = 'night';
  show({
    stage: night(g.alive), fact: false, strip: false,
    words: `<h2>${{ nose: 'だれの座ぶとんを、かぎますか。', watch: 'だれのふすまの前に、すわりますか。', tanuki: 'だれを、化かしますか。' }[role]}</h2>${tip !== null ? `<p>${san(pal)}「${san(tip)}が、いいと思う」</p>` : ''}${picks(list)}`,
    foot: `<button class="go" data-act="ok" disabled>${{ nose: 'かぐ', watch: '番をする', tanuki: '葉っぱをのせる' }[role]}</button>`,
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
  show({ stage: night(g.alive), fact: false, strip: false, words: `<h2 role="status">${san(x)}の座ぶとんは、<br />${t ? 'たぬきのにおいがします。' : '人のにおいがします。'}</h2><p>${t ? 'まちがいありません。' : 'せっけんと、みかん。人です。'}話すかどうかは、あなたしだいです。</p>`, foot: go('ok', '朝になる'), on: { ok: then } });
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
  ui.head = `${g.day}日目の朝`;
  show({ stage: morning(x), fact: false, words: `<h2>${x === YOU ? 'あなた' : san(x)}が、化かされました。</h2><p>残りは${L.living(g).length}人。その半分が、たぬきです。もう、だれもお風呂に入れられません。</p>`, foot: go('ok', '会計へ'), on: { ok: end } });
  pon();
}
/** 見物をやめて、最後まで進める */
function skip() {
  let guard = 0;
  while (!g.over && guard++ < 12) {
    if (ui.phase !== 'talk' && ui.phase !== 'vote') { L.clue(g); ui.queue = L.order(g); }
    for (const i of ui.queue) keep(L.speak(g, i));
    ui.queue = [];
    if (ui.phase !== 'vote' || !votes) {
      const r = L.vote(g, null);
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
function end() {
  if (!g.over) g.over = L.check(g) ?? 'tanuki';
  const meTan = g.roles[YOU] === 'tanuki';
  const won = (g.over === 'tanuki') === meTan;
  const ts = L.tanukis(g);
  if (!ui.saved) {
    ui.saved = true;
    const r = read('score', { win: 0, all: 0 });
    const score = { win: r.win + (won ? 1 : 0), all: r.all + 1 };
    write('score', score);
    try { localStorage.setItem(`arcade:record:${SLUG}`, JSON.stringify({ label: `${score.all}回とまって${score.win}勝`, updatedAt: Date.now() })); } catch { /* なくても遊べる */ }
    learn();
  }
  ui.phase = 'end';
  ui.now = null;
  ui.head = 'チェックアウト';
  g.alive[YOU] = true; // 「結果まで進める」を消す（勝負はもう決まっている）
  const names = ts.map((x) => (x === YOU ? 'あなた' : san(x))).join('と');
  const how = g.over === 'people' ? '5人ぶんのお会計を、すませました。帰りのバスは、広々です。' : 'お会計は、葉っぱが5まい。おかみさんが気づくのは、あしたの朝です。';
  show({
    stage: bill(g.over, Array.from({ length: N }, (_, i) => ({ i, t: ts.includes(i) }))), fact: false, strip: false,
    words: `<span class="tag">${g.over === 'people' ? '人の勝ち' : 'たぬきの勝ち'}${won ? '・あなたの勝ち' : ''}</span><h2 role="status">たぬきは、${names}でした。</h2><p>${how}</p>`,
    foot: go('minds', 'みんなの頭の中', 'sub') + go('again', 'もう1泊'),
    on: { minds: review, again: begin, quit: home },
  });
  if (won) { tone(523, 0.18); tone(659, 0.18, { at: 0.16 }); tone(784, 0.4, { at: 0.32 }); } else pon();
  sendResult(won, names, meTan);
}
function graph() {
  const pts = g.log.filter((l) => l.graph);
  const w = 640, h = 260, l = 66, b = 34;
  const X = (k) => l + (k / Math.max(1, pts.length - 1)) * (w - l - 14);
  const Y = (v) => 14 + (1 - v / 100) * (h - b - 14);
  const ids = [...new Set([YOU, ...L.tanukis(g)])];
  const outAt = (i) => { const e = g.ev.find((q) => (q.k === 'bath' || q.k === 'night') && q.x === i); return e ? pts.filter((p) => p.day < e.day || (p.day === e.day && e.k === 'bath')).length : pts.length; };
  const days = [...new Set(pts.map((p) => p.day))].map((d) => { const k = pts.findIndex((p) => p.day === d); return `<path d="M${X(k)} 14V${h - b}" stroke="#d6dade" stroke-width="2"/><text x="${X(k) + 5}" y="${h - 10}" font-size="19" font-weight="800" fill="#5b6470">${d}日目</text>`; }).join('');
  const lines = ids.map((i) => { const col = i === YOU ? '#22161f' : COAT[i]; const p = pts.slice(0, outAt(i)).map((q, k) => `${k ? 'L' : 'M'}${X(k).toFixed(1)} ${Y(q.graph[i]).toFixed(1)}`).join(''); return `<path d="${p}" fill="none" stroke="${col}" stroke-width="6" stroke-linejoin="round" stroke-linecap="round" ${i === YOU ? 'stroke-dasharray="2 11"' : ''}/>`; }).join('');
  return `<svg class="graph" viewBox="0 0 ${w} ${h}" role="img" aria-label="話が進むにつれて、みんながどれだけうたがっていたか">${[0, 50, 100].map((v) => `<path d="M${l} ${Y(v)}H${w - 14}" stroke="#e6e9ec" stroke-width="2"/><text x="${l - 6}" y="${Y(v) + 6}" font-size="17" font-weight="700" text-anchor="end" fill="#5b6470">${v}%</text>`).join('')}${days}${lines}</svg><div class="key">${ids.map((i) => `<span><i style="background:${i === YOU ? '#fff' : COAT[i]}"></i>${i === YOU ? 'あなた（点線）' : `${san(i)}（たぬき）`}</span>`).join('')}</div>`;
}
function review() {
  const days = [...new Set(g.log.map((l) => l.day))];
  const best = L.reasons(g, YOU, L.tanukis(g).find((x) => x !== YOU), 1, { as: 'crowd', max: 1 })[0];
  const part = (d) => {
    const clue = g.ev.find((e) => e.k === 'clue' && e.day === d);
    const tub1 = g.ev.find((e) => e.k === 'bath' && e.day === d);
    const lost = g.ev.find((e) => e.k === 'night' && e.day === d);
    const role = { tanuki: 'たぬき', nose: '鼻のきく人', watch: '寝ずの番', plain: '人' };
    return `<h3>${d}日目</h3><ul class="minds">${lost ? `<li class="note">朝、${san(lost.x)}が化かされていた。</li>` : ''}${clue ? `<li class="note">おかみさん「${clue.set.map(san).join('、')}。${CLUE_FACT[clue.how].replace('{n}', clue.set.length)}」</li>` : ''}${g.log.filter((l) => l.day === d && l.text).map((l) => `<li class="${g.roles[l.s] === 'tanuki' ? 't' : ''}">${chip(l.s)}<div><p>${NAMES[l.s]}（${role[g.roles[l.s]]}）「${l.text}」</p>${l.mind ? `<p>${l.mind}</p>` : ''}</div></li>`).join('')}${tub1 ? `<li class="note">夜、${san(tub1.x)}がお風呂へ。${tub1.t ? 'しっぽが、ういた。' : '人だった。'}</li>` : '<li class="note">同じ数で、だれもお風呂に入らなかった。</li>'}</ul>`;
  };
  long('みんなの頭の中', `<h2>あのとき、みんなは<br />こう思っていました。</h2><p>相手の6人は、あなたの正体を知らないまま、聞いた話と票だけで考えていました。下の%は、そのときの本人の見こみです。</p>${graph()}${best ? `<p>たぬきのしっぽが、いちばん出ていた所: ${reasonText(g, best, L.tanukis(g).find((x) => x !== YOU))}。</p>` : ''}${days.map(part).join('')}`, end);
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
function learn() {
  const all = read('tics', {});
  for (const l of g.log) {
    if (l.s === YOU || !(l.tic >= 0)) continue;
    const row = (all[l.s] ??= [[0, 0], [0, 0], [0, 0]])[l.tic];
    row[1] += 1;
    if (l.lie) row[0] += 1;
  }
  write('tics', all);
}
function habits() {
  const all = read('tics', {});
  const seen = Object.keys(all).length;
  ui = null;
  long('くせ手帳', `<h2>うそをつくとき、<br />何をしていましたか。</h2><p>${seen ? '終わった回の答えを、ひとりでに書きとめています。3つのしぐさのうち1つは、うそのときに出やすいくせです。' : '1泊すると、6人のしぐさと、そのときうそをついていたかが、ここにたまります。'}</p>${seen ? `<ul class="tics">${[1, 2, 3, 4, 5, 6].map((i) => { const rows = all[i] ?? [[0, 0], [0, 0], [0, 0]]; return `<li>${chip(i).replace('<svg', '<svg class="f"')}<div><b>${san(i)}</b>${TICS[i].map((t, k) => { const [lie, n] = rows[k]; return `<p class="${n >= 3 && lie / n > 0.5 ? 'hot' : ''}"><span>${t}</span><b>${n ? `${n}回のうち、うそ${lie}回` : 'まだ'}</b></p>`; }).join('')}</div></li>`; }).join('')}</ul>` : ''}`, home);
}

/* ---------- 結果を送る ---------- */
async function sendResult(won, names, meTan) {
  const text = `予約は5名様です\n${g.over === 'people' ? '人の勝ち' : 'たぬきの勝ち'}（わたしは${meTan ? 'たぬき' : '人'}で、${won ? '勝ち' : '負け'}）\nたぬきは${names.replace('あなた', 'わたし')}。${ui.peak ? `いちばんうたがわれたとき、${ui.peak}%` : ''}`;
  const send = (image) => { try { parent.postMessage({ type: 'arcade:result', slug: SLUG, text, ...(image ? { image } : {}) }, location.origin); } catch { /* 単独で開いているとき */ } };
  send(null);
  try {
    const src = view.querySelector('.stage svg').outerHTML.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="800"');
    const img = new Image();
    img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(src)}`;
    await img.decode();
    const cv = document.createElement('canvas');
    cv.width = 1280;
    cv.height = 800;
    const c = cv.getContext('2d');
    c.drawImage(img, 0, 0, 1280, 800);
    send(cv.toDataURL('image/jpeg', 0.86));
  } catch { /* 絵がなくても、文は送ってある */ }
}

/* ---------- はじめの画面 ---------- */
$('art').innerHTML = poster();
$('start').addEventListener('click', () => { if (read('rules', false)) return begin(); rules(() => { write('rules', true); begin(); }); });
$('help').addEventListener('click', () => rules(null));
$('habits').addEventListener('click', habits);
const wants = () => { for (const b of document.querySelectorAll('[data-want]')) b.setAttribute('aria-pressed', String(b.dataset.want === want)); };
$('wants').addEventListener('click', (e) => { const w = e.target.closest('[data-want]')?.dataset.want; if (!w) return; want = w; write('want', w); wants(); });
const soundLabel = () => { $('sound').setAttribute('aria-pressed', String(sound)); $('sound').textContent = sound ? '音 あり' : '音 なし'; };
$('sound').addEventListener('click', () => { sound = !sound; write('sound', sound); soundLabel(); if (sound) pon(); });
wants();
soundLabel();
home();
