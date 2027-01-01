import { REAR } from './rear.js';
import { STAGES } from './stages.js';
import { WILD, WORDS, cut, headOf, kana, tailOf } from './words.js';
import { answer, begin, beginBack, canSay, canStick, carry, fits, friendsTurn, kanaOnly, kidsTurn, nextWord, say, solve, solveBack, stick, tailBy, wordOf, wrong } from './logic.js';
import { ICON, KIND, driver, mirror, road, topOf } from './draw.js';
import { play, sound } from './sound.js';
import { BACK, LONGEST, SHEETS, badPaper, driversWord, fill, pack, packBack, plain, plainTail, unpack, unpackBack, LINK } from './kami.js';

const $ = (id) => document.getElementById(id);
const SLUG = 'shiritori';
const app = $('app');
const Hand = window.FirstHand;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const esc = (s) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);

/* ---- 記録 ---- */
const KEY = `${SLUG}:save`;
const save = (() => {
  let d = {};
  try { d = JSON.parse(localStorage.getItem(KEY)) ?? {}; } catch { /* はじめから */ }
  return { done: carry(d.done, STAGES.length), rear: REAR.map((_, i) => d.rear?.[i] === true), free: Number.isInteger(d.free) ? d.free : 0, mute: d.mute === true, papers: Array.isArray(d.papers) ? d.papers.filter((p) => typeof p === 'string').slice(0, SHEETS) : [] };
})();
const cleared = () => save.done.filter(Boolean).length;
/** 「うしろの席で」は、帰り道を8つ終えると開く */
const REAR_FROM = 8;
const rearOpen = () => cleared() >= REAR_FROM || save.rear.some(Boolean);
const rearDone = () => save.rear.filter(Boolean).length;
const keep = () => {
  try {
    localStorage.setItem(KEY, JSON.stringify(save));
    const n = cleared();
    if (n || save.free || rearDone()) localStorage.setItem(`arcade:record:${SLUG}`, JSON.stringify({ label: [n && `帰り道 ${n}/${STAGES.length}`, rearDone() && `うしろの席で ${rearDone()}/${REAR.length}`, save.free && `自分の言葉で ${save.free}回`].filter(Boolean).join('・'), updatedAt: Date.now() }));
  } catch { /* 記録なしで遊べる */ }
};
sound.on = !save.mute;

/* ---- いまの1回 ---- */
let mode = { kind: 'stage', n: 0 };
let stage = STAGES[0];
let past = []; // 1つもどす、のための前の様子。最後がいまの様子
let sel = null;
let mood = 'idle';
let shout = '';
let busy = false;
let tell = null;
let note = '';
let chain = []; // [言葉, 足した言葉]
let token = 0;
const st = () => past.at(-1);
const wait = (ms) => { const t = token; return new Promise((ok) => setTimeout(() => t === token && ok(), calm ? ms * 0.6 : ms)); };

function screen(name) { token++; busy = false; Hand.hide(); app.dataset.screen = name; }
/** 「紙を書く」: 自分の紙で乗る（own）、友だちの紙に自分の言葉で答える（gift） */
const OWN = { age: 27, where: '自分の紙で', sky: 'dusk', back: true, rear: true };
const GIFT = { age: 5, where: '友だちの紙で', sky: 'night', open: 'しりとり' };
const KOTAE = { ...GIFT, where: 'あなたの紙で' };
const given = (() => {
  const mine = unpack(location.hash);
  if (mine) return mine;
  try { return parent.location.hash.startsWith(LINK) ? unpack(parent.location.hash) : null; } catch { return null; }
})();
/** 紙を書いた人に、帰ってきた答え。車の中で、そのまま見る（kotae） */
const answered = (() => {
  const mine = unpackBack(location.hash);
  if (mine) return mine;
  try { return parent.location.hash.startsWith(BACK) ? unpackBack(parent.location.hash) : null; } catch { return null; }
})();
const typed = () => mode.kind === 'free' || mode.kind === 'gift';
const FREE = { age: 5, where: '自分の言葉で', sky: 'night', open: 'しりとり' };
function freeStart() {
  const pick = (list, n) => { const l = [...list]; return Array.from({ length: n }, () => l.splice(Math.floor(Math.random() * l.length), 1)[0]); };
  const papers = [...pick(WILD[0], 3), ...pick(WILD[1], 2), ...pick(WILD[2], 2), ...pick(WILD[3], 3)];
  return { letter: 'り', used: [], papers, turn: 0, done: null, help: 3 };
}
function start(m) {
  mode = m;
  if (m.kind === 'own') OWN.open = driversWord(null, []);
  stage = m.kind === 'stage' ? STAGES[m.n] : m.kind === 'rear' ? REAR[m.n] : { free: FREE, own: OWN, gift: GIFT, kotae: KOTAE }[m.kind];
  past = [m.kind === 'kotae' ? { letter: null, used: [], papers: [...answered.papers], turn: 0, done: null } : m.kind === 'free' ? freeStart() : m.kind === 'gift' ? { letter: 'り', used: [], papers: [...given], turn: 0, done: null, help: 3 } : m.kind === 'own' ? { word: OWN.open, used: [OWN.open], papers: [...save.papers], turn: 0, done: null } : stage.back ? beginBack(stage) : begin(stage)];
  sel = null; tell = null; note = ''; chain = [];
  mood = stage.rear ? 'idle' : stage.age >= 14 ? 'smug' : 'glad';
  shout = stage.back ? `${stage.open}。おわり。` : m.kind === 'stage' && stage.age >= 14 ? `じゃあ、${stage.open}。` : typed() ? 'しりとり！' : `しりとり！ ${stage.open}！`;
  screen('play');
  $('end').hidden = true;
  $('word').value = '';
  draw();
  play.kid(kana(stage.open).length, stage.age);
  if (stage.back && kidsTurn(st())) kidGo(2200);
  if (m.kind === 'kotae') playBack();
}
/** 友だちが言った言葉に、自分の紙が1枚ずつはられていく */
async function playBack() {
  busy = true;
  draw();
  const { papers, words } = answered;
  await wait(900);
  for (const [i, word] of words.entries()) {
    chain.push([word, null]);
    mood = 'think'; shout = '';
    draw();
    play.say(word.length);
    await wait(1150);
    chain[i] = [word, papers[i]];
    past.push({ ...st(), papers: papers.slice(i + 1), turn: i + 1 });
    mood = 'glad'; shout = childLine(papers[i], i);
    draw(true);
    play.slap();
    play.kid(papers[i].length, stage.age);
    await wait(1700);
  }
  const all = words.length === papers.length;
  mood = all ? 'sleep' : 'smug';
  shout = all ? '……すう。' : 'かった！';
  draw();
  endPapers(all ? '5枚ぜんぶ、つながった' : `${words.length}枚、つながった`, chain, 'あなたの紙に、友だちが言った言葉です。', '<button class="btn main" data-do="write">つぎの紙を書く</button>', '<button class="btn" data-do="again">もう1回</button><button class="btn" data-do="home">おわる</button>');
}
function endPapers(title, pairs, text, main, more) {
  $('end').innerHTML = `<h2>${title}</h2>${pairs.length ? `<ol class="made">${pairs.map(([a, b]) => `<li ${fitOf(a + b)}><span>${esc(a)}</span><i>${esc(b)}</i></li>`).join('')}</ol>` : ''}<p id="sent">${text}</p><div class="row">${main}</div><div class="row">${more}</div>`;
  $('end').hidden = false;
  $('end').querySelector('button').focus({ preventScroll: true });
}

/* ---- 描く ---- */
const icons = (of) => `<span class="kinds">${[...of].map((k) => ICON[k]).join('')}</span>`;
const last = (s) => { const cut = s.replace(/ー+$/, '').length - 1; return `${esc(s.slice(0, cut))}<mark>${esc(s[cut])}</mark>${esc(s.slice(cut + 1))}`; };
const fitOf = (text) => `style="--fit:${Math.min(8.4, 78 / Math.max(6, text.length)).toFixed(2)}vw${text.length > 13 ? ';--floor:12px' : ''}"`;
const said = (word, tail, cls = '') => `<span class="said" ${fitOf(word + (tail ?? ''))}>${tail ? esc(word) : word}</span>${tail ? `<span class="stuck ${cls}" ${fitOf(word + tail)}>${cls === 'may' ? esc(tail) : last(tail)}</span>` : ''}`;

function draw(slap = false) {
  const now = st();
  $('play').classList.remove('keys');
  $('where').innerHTML = typed() || ['own', 'kotae'].includes(mode.kind) ? stage.where : `${stage.age}さい<small>${stage.where}</small>`;
  $('road').innerHTML = road(stage.sky, now.turn, stage.rear && topOf(stage.age));
  $('face').innerHTML = stage.rear ? driver(stage, mood) : mirror(stage, mood);
  $('shout').textContent = shout;
  $('shout').classList.toggle('long', shout.split(' ').some((s) => s.length > 7));
  $('back').disabled = busy || past.length < (stage.kidFirst ? 3 : 2);
  $('hint').hidden = $('back').hidden = typed() || ['own', 'kotae'].includes(mode.kind);
  $('sound').setAttribute('aria-pressed', String(sound.on));
  $('signs').hidden = typed() || mode.kind === 'kotae';
  $('typing').hidden = !typed();
  $('signs').classList.toggle('hers', !!stage.back);
  $('papers').classList.toggle('hers', !!stage.back);
  $('papers').classList.remove('two', 'many');
  if (mode.kind === 'kotae') drawKotae(now, slap);
  else if (mode.kind === 'own') drawOwn(now, slap);
  else if (stage.back) drawBack(now, slap);
  else if (typed()) drawFree(now, slap);
  else drawStage(now, slap);
  lead();
}
function boardNow(slap) {
  const end = chain.at(-1);
  $('board').innerHTML = end ? said(end[0], end[1], slap ? 'slap' : '') : said(last(stage.open));
}
function drawStage(now, slap) {
  const can = busy ? [] : canSay(stage, now);
  const will = sel && answer(stage, now, sel);
  const soon = (stage.late ?? []).filter((l) => l.after > now.turn);
  const strip = (p, i) => `<div class="paper${will === p ? ' will' : ''}" style="--r:${[-2, 1.5, -1, 2, -1.5, 1][i % 6]}deg"><span>${cut(p)}</span>${icons(tailBy[p].of)}</div>`;
  const turnOf = friendsTurn(now);
  const row = (name, list, on) => `<div class="hand${on ? ' on' : ''}"><b>${name}</b>${list.map(strip).join('') || '<i>もう紙がない</i>'}</div>`;
  $('papers').classList.toggle('two', !!now.friend);
  $('papers').classList.toggle('many', !now.friend && now.papers.length + soon.length > 5);
  $('papers').innerHTML = now.friend ? row('うちの子', now.papers, !turnOf) + row('ともだち', now.friend, turnOf) : soon.map((l) => `<div class="paper soon"><b>？</b><small>あと${l.after - now.turn}回</small></div>`).reverse().join('')
    + now.papers.map(strip).join('')
    + (now.papers.length || soon.length ? '' : '<p class="count">もう紙がない</p>');
  $('papers').setAttribute('aria-label', '子どもが足す言葉。左から順に使う');
  if (sel) $('board').innerHTML = said(esc(sel), will ?? null, 'may');
  else boardNow(slap);
  const nextLetter = will ? tailOf(will) : null;
  const show = mode.n < 2; // はじめの2つだけ、つぎに言える言葉を光らせる。あとは自分でさがす
  $('signs').innerHTML = stage.words.map((s) => {
    const gone = now.used.includes(s);
    const on = can.includes(s);
    return `<button class="sign${gone ? ' gone' : ''}${sel === s ? ' on' : ''}${show && nextLetter && s !== sel && headOf(s) === nextLetter ? ' next' : ''}${tell === s ? ' tell' : ''}" data-s="${s}" ${on ? '' : 'disabled'} aria-label="${s}、${KIND[wordOf[s].k]}">${ICON[wordOf[s].k]}${cut(s)}</button>`;
  }).join('');
  $('msg').innerHTML = busy ? '' : note || (sel ? sayLine(will, nextLetter, now) : now.letter ? `${markLine(now)}${ruleLine(now)}<b>「${now.letter}」</b>から始まる言葉をえらぶ` : '');
  $('msg').hidden = !$('msg').innerHTML;
}
/** はじめの5つでは、しるしの決まりを、言葉をえらぶ前から出しておく */
function markLine(now) {
  if (mode.n > 4) return '';
  return now.papers.length ? '<b>同じしるし</b>の紙がつく。なければ勝ち<br>' : '紙がないので、つぎを言えば勝ち<br>';
}
/** その帰り道だけの決まりを、1行で */
function ruleLine(now) {
  if (stage.awake) return `ねたら負け。家まであと<b>${stage.awake - now.turn}回</b>、続けさせる<br>`;
  if (stage.within) return `早くねかせたい。<b>あと${stage.within - now.turn}回</b>で終わらせる<br>`;
  if (stage.friend) return `つぎに足すのは、<b>${friendsTurn(now) ? 'ともだち' : 'うちの子'}</b>。紙がつかなければ勝ち<br>`;
  if (stage.smart) return '左からではなく、<b>続く言葉が少ない紙</b><br>';
  return '';
}
function sayLine(will, letter, now) {
  const rest = will && stage.words.some((s) => s !== sel && !now.used.includes(s) && headOf(s) === letter);
  // はじめの3つでは、どの紙がつくのかも言う
  const how = will && mode.n < 3 ? `${ICON[wordOf[sel].k]}のついた、いちばん左の紙がつく<br>` : '';
  const come = !will ? (stage.awake ? '足せる紙がない。ねてしまう！' : '足せる紙がない！') : stage.awake && now.turn + 1 >= stage.awake ? 'これで家に着く！' : stage.within && now.turn + 1 >= stage.within ? 'まだ続いて、家に着いてしまう' : rest || mode.n >= 2 ? `つぎは「${letter}」から` : `「${letter}」から始まる言葉がない`;
  return `${how}${come}<br><button class="btn main" data-say>言う</button>`;
}
function drawBack(now, slap) {
  const can = busy ? [] : canStick(now);
  const next = sel && nextWord(stage, now, sel);
  const mark = (w) => (w === stage.make && !stage.secret ? ' make' : w === stage.never ? ' never' : '');
  $('papers').innerHTML = stage.words.filter((s) => !now.used.includes(s)).map((s) => `<span class="${next === s ? 'next' : ''}${mark(s)}">${ICON[wordOf[s].k]}${s}</span>`).join('');
  $('papers').setAttribute('aria-label', stage.rear ? '運転している人が言いそうな言葉' : 'うしろの席の人が言いそうな言葉');
  if (sel) $('board').innerHTML = said(esc(now.word), sel, 'may');
  else if (busy) boardNow(slap);
  else $('board').innerHTML = said(esc(now.word));
  const after = next && stage.kid ? stick(stage, now, sel) : null;
  const his = after && !after.done && kidsTurn(after) ? canStick(after)[0] : null;
  const hers = now.kid ? `<div class="hand kids${kidsTurn(now) ? ' on' : ''}"><b>となりの子</b>${now.kid.map((p, i) => `<div class="paper${his === p ? ' will' : ''}" style="--r:${[2, -1.5, 1, -2, 1.5][i % 5]}deg"><span>${cut(p)}</span>${icons(tailBy[p].of)}</div>`).join('') || '<i>もう紙がない</i>'}</div>` : '';
  $('signs').innerHTML = hers + stage.tails.map((p, i) => `<button class="paper${now.papers.includes(p) ? '' : ' gone'}${sel === p ? ' will' : ''}${tell === p ? ' tell' : ''}" data-s="${p}" style="--r:${[-1.5, 1, -0.5, 1.5, -1][i % 5]}deg" ${can.includes(p) && !kidsTurn(now) ? '' : 'disabled'} aria-label="${p}"><span>${cut(p)}</span>${icons(tailBy[p].of)}</button>`).join('');
  $('msg').innerHTML = busy ? '' : note || (sel ? `${soonLine(now, next, after, his)}<br><button class="btn main" data-say>足す</button>` : `<b>${ICONWORD(now.word)}</b>に足せる紙をえらぶ<br>${backRule(now)}`);
  $('msg').hidden = !$('msg').innerHTML;
}
/** えらんだ紙を足すと、どうなりそうか */
function soonLine(now, next, after, his) {
  if (!stage.make && now.turn + 1 >= stage.goal) return `${stage.rear ? '家' : '駅'}に着きます`;
  if (!next) return `「${tailOf(sel)}」から始まる言葉がない。ここで終わってしまう`;
  if (after && !kidsTurn(now)) return `つぎは「${next}」。${his ? `となりの子が「${his}」` : 'となりの子の紙がつかない'}`;
  return `${stage.rear && mode.n < 2 ? `「${tailOf(sel)}」で始まる、いちばん左の言葉<br>` : ''}つぎは「${next}」`;
}
/** 紙をはる側の日の決まりを、1行で */
function backRule(now) {
  const left = stage.goal - now.turn;
  if (stage.secret) return `<b>言いたいのに、言えない言葉</b>が1つある<br>あと${left}回のうちに言わせてあげる`;
  if (stage.make) return `あと${left}回のうちに<b>「${stage.make}」</b>と言わせれば勝ち`;
  if (stage.never) return `<b>「${stage.never}」</b>と言われたら負け。家まであと${left}回`;
  if (stage.yawn) return `<b>同じしるし</b>を2回つづけて言うと、負け<br>家まであと${left}回`;
  return `${stage.rear && mode.n === 0 ? '同じしるしのついた紙だけ足せる<br>' : ''}${stage.rear ? '家' : '駅'}まであと${left}回`;
}
/** 自分の紙で: どの紙も、何にでもつく。どれをはるかで、つぎの字が決まる */
function drawOwn(now, slap) {
  $('papers').innerHTML = `<p class="count">${now.papers.length ? `${now.turn ? '' : 'こんどは、あなたがうしろの席。'}紙はあと${now.papers.length}枚` : 'ぜんぶはった'}</p>`;
  $('papers').removeAttribute('aria-label');
  if (sel) $('board').innerHTML = said(esc(now.word), sel, 'may');
  else if (busy) boardNow(slap);
  else $('board').innerHTML = said(esc(now.word));
  $('signs').innerHTML = save.papers.map((p, i) => `<button class="paper${now.papers.includes(p) ? '' : ' gone'}${sel === p ? ' will' : ''}" data-s="${p}" style="--r:${[-1.5, 1, -0.5, 1.5, -1][i % 5]}deg" ${busy || !now.papers.includes(p) ? 'disabled' : ''}><span>${p}</span></button>`).join('');
  $('msg').innerHTML = busy ? '' : sel ? `つぎは「${plainTail(sel)}」から<br><button class="btn main" data-say>足す</button>` : `<b>${ICONWORD(now.word)}</b>に、どの紙を足す？`;
  $('msg').hidden = !$('msg').innerHTML;
}
function drawKotae(now, slap) {
  $('papers').innerHTML = `<p class="count">あなたが書いた紙、あと${now.papers.length}枚</p>`;
  $('papers').removeAttribute('aria-label');
  if (chain.length) boardNow(slap); else $('board').innerHTML = said(esc('しりとり'));
  $('msg').hidden = true;
}
const ICONWORD = (w) => `「${w}」`;
function drawFree(now, slap) {
  $('papers').innerHTML = `<p class="count">${mode.kind === 'gift' ? '友だちが書いた紙' : 'この子の持っている紙'}、あと${now.papers.length}枚</p>`;
  $('papers').removeAttribute('aria-label');
  boardNow(slap);
  $('msg').hidden = busy;
  $('msg').innerHTML = note || `<b>「${now.letter}」</b>から始まって、「ん」で終わる言葉は？`;
  $('word').placeholder = `${now.letter}……ん`;
  $('word').disabled = $('sayIt').disabled = busy;
  $('help3').disabled = busy || !now.help;
  $('help3').textContent = `教えて（${now.help}）`;
  $('giveUp').disabled = busy;
}

/** はじめての帰り道だけ、指が見せる */
function lead() {
  Hand.hide();
  if (busy || mode.kind !== 'stage' || mode.n || save.done[0] || !$('end').hidden) return;
  if (sel) Hand.show({ at: () => document.querySelector('[data-say]'), text: '「ん」で終わらせる', label: () => { const r = document.querySelector('[data-say]').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.bottom + 90 }; } });
  else if (st().turn === 0) Hand.show({ at: () => document.querySelector('.sign:not(:disabled)'), text: '「ら」から始める' });
}

/* ---- 言う ---- */
const GLAD = [(t) => `${t}！`, (t) => `${t}！ まだまだ！`, (t) => `${t}！ おわらないよ！`, (t) => `${t}！ へへ。`];
const TEEN = [(t) => `……${t}。`, (t) => `${t}。はい、つぎ。`, (t) => `${t}。`];
function childLine(tail, n) { const list = stage.age >= 14 ? TEEN : GLAD; return list[n % list.length](tail); }

async function speak(word, next, tail) {
  busy = true; sel = null; tell = null; note = '';
  shout = ''; mood = 'think';
  chain.push([word, null]);
  draw();
  play.say(kana(word).length);
  await wait(850);
  if (!tail) {
    mood = 'stuck'; shout = '……えっと。';
    draw();
    await wait(1100);
    past.push(next);
    return finish(next.done === 'win');
  }
  const friend = friendsTurn(st());
  chain[chain.length - 1] = [word, tail];
  past.push(next);
  mood = friend ? 'friend' : stage.age >= 14 ? 'smug' : 'glad'; shout = friend ? `じゃあ、${tail}！` : childLine(tail, next.turn - 1);
  draw(true);
  play.slap();
  play.kid(kana(tail).length, friend ? 9 : stage.age);
  await wait(next.done ? 900 : 380);
  if (next.done) return finish(next.done === 'win');
  busy = false;
  draw();
}
function sayWord(s) {
  if (mode.kind === 'own') return ownStick(s);
  if (stage.back) return stickIt(s);
  const now = st();
  speak(s, say(stage, now, s), answer(stage, now, s));
}
async function kidGo(ms = 1000) {
  busy = true; sel = null; tell = null;
  draw();
  await wait(ms);
  stickIt(canStick(st())[0], true);
}
async function stickIt(tail, small = false) {
  const now = st();
  const next = stick(stage, now, tail);
  busy = true; sel = null; tell = null; note = ''; shout = small ? `${tail}！` : '';
  mood = small ? 'kid' : 'idle';
  chain.push([now.word, tail]);
  draw(true);
  play.slap();
  if (small) play.kid(kana(tail).length, stage.small); else play.say(kana(tail).length);
  await wait(small ? 1300 : 1000);
  past.push(next);
  if (next.done === 'win' && next.word === now.word) return finish(true);
  if (next.done === 'mute') { mood = 'stuck'; shout = `「${tailOf(tail)}」……思いつかない。`; draw(); await wait(900); return finish(false); }
  mood = next.done === 'yawn' ? 'yawn' : next.turn > 2 ? 'smug' : 'idle';
  shout = next.done === 'yawn' ? `${next.word}……ふああ。` : next.word === stage.make ? `${next.word}……あ。` : next.done === 'never' ? `${next.word}。……${next.word}！` : [`${next.word}。`, `${next.word}。おわり。`, `え。じゃあ、${next.word}。`, `ふふ。${next.word}。`, `${next.word}！`, `まだ？ ${next.word}。`][(next.turn - 1) % 6];
  if (next.word === stage.make) mood = 'stuck';
  play.kid(kana(next.word).length, stage.age);
  if (next.done) { draw(); await wait(1300); return finish(next.done === 'win'); }
  if (kidsTurn(next)) return kidGo();
  busy = false;
  draw();
}

async function ownStick(tail) {
  const now = st();
  busy = true; sel = null; mood = 'idle'; shout = '';
  chain.push([now.word, tail]);
  draw(true);
  play.slap();
  play.say(kana(tail).length);
  await wait(1100);
  const word = driversWord(plainTail(tail), now.used);
  const papers = now.papers.filter((p) => p !== tail);
  past.push({ ...now, papers, turn: now.turn + 1, word: word ?? now.word, used: [...now.used, word] });
  if (!word) { mood = 'stuck'; shout = `「${plainTail(tail)}」……思いつかない。`; draw(); await wait(1100); return finishPapers(true, true); }
  mood = papers.length ? ['think', 'smug', 'idle'][now.turn % 3] : 'glad';
  shout = [`${word}。`, `え。じゃあ、${word}。`, `${word}。おわり。`, `ふふ。${word}。`, `${word}。……着いた。`][papers.length ? now.turn % 4 : 4];
  play.kid(kana(word).length, OWN.age);
  if (!papers.length) { draw(); await wait(1500); return finishPapers(true); }
  busy = false;
  draw();
}

/* ---- 終わり ---- */
/** 「紙を書く」の終わり。own は自分の紙を使いきったとき、gift は友だちの紙に答えたとき */
function finishPapers(won, stuck = false) {
  busy = true;
  Hand.hide();
  const gift = mode.kind === 'gift';
  const pairs = chain.filter((c) => c[1]);
  if (won) play.win(); else play.lose();
  mood = gift ? (won ? 'sleep' : 'smug') : stuck ? 'stuck' : 'glad';
  shout = gift ? (won ? '……すう。' : 'かった！') : '';
  draw();
  const title = gift ? (won ? '紙が、なくなった' : 'つづきは、またこんど') : stuck ? '運転席が、まいった' : '5枚ぜんぶ、はった';
  endPapers(title, pairs,
    stuck ? `「${plainTail(pairs.at(-1)[1])}」から始まる言葉を、運転している人が思いつきませんでした。` : gift ? '友だちは、何につくか分からないまま書きました。' : 'この5枚を、友だちの車にも。友だちが何を言うかは、分かりません。',
    gift ? (pairs.length ? '<button class="btn main" data-do="reply">こうなった、と送る</button>' : '<button class="btn main" data-do="again">はじめから</button>') : '<button class="btn main" data-do="give">友だちに送る</button>',
    `<button class="btn" data-do="write">${gift ? '自分も紙を書く' : '書きなおす'}</button><button class="btn" data-do="${gift ? 'home' : 'again'}">${gift ? 'おわる' : 'もう1回のる'}</button>`);
  report(won, st());
}
async function send(text, url) {
  try {
    if (matchMedia('(pointer: coarse)').matches && navigator.share) return await navigator.share({ text, url });
    await navigator.clipboard.writeText(`${text}\n${url}`);
    $('sent').textContent = 'コピーしました。友だちに、はりつけて送ってください。';
  } catch (err) {
    if (err?.name === 'AbortError') return;
    card('<h2 id="cardTitle">これを送る</h2><p><textarea id="sendText" readonly rows="6" aria-label="送る言葉とリンク"></textarea></p><button class="btn main" data-shut>とじる</button>');
    $('sendText').value = `${text}\n${url}`;
    $('sendText').select();
  }
}
const pageUrl = () => new URL('../../games/shiritori/', location.href).href.replace(/[?#].*$/, '');
const give = () => send('しりとりしよう。「ん」で終わらせても、わたしが書いた紙で続けます。', pageUrl() + pack(save.papers));
const reply = () => {
  const made = chain.filter((c) => c[1]);
  const [a, b] = [...made].sort((x, y) => y.join('').length - x.join('').length)[0];
  return send(`あなたの書いた紙で、しりとりをしました。\n「${a}${b}」${made.length > 1 ? `ほか${made.length - 1}つ。ぜんぶは、車の中で。` : ''}`, pageUrl() + packBack(given, made.map((c) => c[0])));
};

/** 紙を書く画面 */
function write(tidy = false) {
  screen('write');
  $('sheets').innerHTML = Array.from({ length: SHEETS }, (_, i) => `<label class="slip" style="--r:${[-0.8, 0.6, -0.3, 0.9, -0.6][i]}deg"><b>${i + 1}</b><input type="text" maxlength="12" enterkeyhint="${i < SHEETS - 1 ? 'next' : 'done'}" placeholder="${['のくつした', 'だいすき', 'ばくはつ', 'にそっくり', 'はどこだ'][i]}" aria-label="${i + 1}枚めの紙" /></label>`).join('');
  slips().forEach((el, i) => { el.value = save.papers[i] ?? ''; });
  $('slipSay').textContent = '';
  if (!tidy) slips()[0].focus({ preventScroll: true });
}
const slips = () => [...$('sheets').querySelectorAll('input')];
function ride() {
  const all = slips();
  const done = [];
  for (const el of all) {
    const bad = badPaper(el.value, done);
    el.parentElement.classList.toggle('bad', !!bad);
    if (bad) { $('slipSay').textContent = bad; el.focus({ preventScroll: true }); return; }
    done.push(kanaOnly(el.value));
  }
  save.papers = done;
  keep();
  document.activeElement?.blur?.();
  start({ kind: 'own' });
}
$('sheets').addEventListener('input', (ev) => { ev.target.parentElement.classList.remove('bad'); $('slipSay').textContent = ''; });
// 紙には、ひらがなで出る。書いた人が、ここで気づけるように
$('sheets').addEventListener('change', (ev) => { ev.target.value = kanaOnly(ev.target.value) || ev.target.value; });
$('write').addEventListener('submit', (ev) => {
  ev.preventDefault();
  const empty = slips().find((el) => !el.value.trim());
  if (empty && document.activeElement?.tagName === 'INPUT') return empty.focus({ preventScroll: true });
  ride();
});
$('fillIn').onclick = () => { const all = slips(); fill(all.map((el) => el.value)).forEach((v, i) => { all[i].value = v; }); $('slipSay').textContent = ''; };
$('writeHome').onclick = () => title();

const chainHtml = () => chain.map(([a, b]) => `<span>${esc(a)}${b ? `<i>${esc(b)}</i>` : ''}</span>`).join(' → ');
function finish(won) {
  if (mode.kind === 'gift') return finishPapers(won);
  busy = true;
  Hand.hide();
  const free = mode.kind === 'free';
  const now = st();
  let title; let text; let buttons;
  if (stage.rear) {
    if (won) {
      mood = stage.small ? 'glad' : stage.make ? 'stuck' : 'glad'; shout = stage.make ? '' : '着いたよ。';
      title = stage.make ? `「${stage.make}」と言った` : '家に着きました';
      text = stage.after;
    } else {
      const own = ['never', 'yawn', 'home'].includes(now.done);
      if (!own) mood = now.done === 'mute' ? 'stuck' : 'idle';
      title = { never: `「${stage.never}」と言ってしまった`, yawn: 'ねむくなってしまった', home: '言わせる前に着いてしまった' }[now.done] ?? 'しりとりが、おわってしまった';
      text = own ? stage.bad : now.done === 'mute' ? '言葉の出てこない字でわたしてしまいました。' : `「${now.word}」に足せる紙が${kidsTurn(now) ? '、となりの子に' : 'もう'}ありません。`;
    }
  } else if (stage.back) {
    if (won) {
      const l = tailOf(chain.at(-1)[1]);
      mood = 'smug'; shout = `「${l}」かあ。`;
      title = '駅に着きました';
      text = `「つぎ帰ってくるまでに考えとく」<br>みかんの箱はまだうしろの席にあります。ベルトをして。`;
    } else { mood = 'idle'; title = 'しりとりが、おわってしまった'; text = now.done === 'mute' ? '言葉の出てこない字でわたしてしまいました。' : `「${now.word}」に足せる紙がもうありません。`; }
  } else if (won && stage.awake) {
    mood = 'glad'; shout = 'もう着いた？';
    title = 'おきたまま、着きました';
    text = stage.after;
  } else if (now.why === 'asleep') {
    mood = 'sleep'; shout = '……すう。';
    title = 'ねてしまいました';
    text = `家まであと${stage.awake - now.turn + 1}回でした。こういう日は、夜中の2時に、ぱっちり起きます。`;
  } else if (now.why === 'home') {
    mood = 'smug'; shout = 'あ、着いた。';
    title = '家に着いてしまいました';
    text = `ねる時間がありませんでした。${stage.within}回までに終わらせてください。`;
  } else if (won) {
    mood = 'sleep'; shout = stage.age >= 14 ? '……。' : '……すう。';
    title = free ? `${now.turn}回めでおわった` : 'しりとりが、おわった';
    text = free ? '10枚ぜんぶ、使わせました。' : stage.after;
  } else {
    mood = 'smug'; shout = stage.age >= 14 ? 'はい、勝ち。' : 'かった！ もういっかい！';
    title = free ? `${now.turn}回、つづいた` : '負けました';
    text = free ? `「${now.letter}」のつく「ん」の言葉はむずかしい。` : `「${now.letter}」から始まる言葉がもうありません。`;
  }
  if (won) play.win(); else play.lose();
  const wasOpen = rearOpen();
  if (free) save.free = Math.max(save.free, now.turn);
  else if (won) (stage.rear ? save.rear : save.done)[mode.n] = true;
  keep();
  draw();
  const more = !free && won && mode.n < (stage.rear ? REAR : STAGES).length - 1;
  // ちょうど開いたとき、1回だけ知らせる
  const opened = won && !stage.rear && !free && cleared() === REAR_FROM && !wasOpen;
  buttons = won ? `${more ? '<button class="btn main" data-do="next">つぎの帰り道</button>' : free ? '<button class="btn main" data-do="again">もう1回</button>' : stage.rear ? '' : '<button class="btn main" data-do="rear">うしろの席で</button>'}${opened ? '<button class="btn" data-do="rear">うしろの席で</button>' : ''}<button class="btn" data-do="home">おわる</button>`
    : `<button class="btn main" data-do="again">はじめから</button>${free ? '<button class="btn" data-do="home">おわる</button>' : '<button class="btn" data-do="undo">1つもどす</button>'}`;
  $('end').innerHTML = `<h2>${title}</h2><p>${text}</p>${chain.length ? `<p class="chain">${chainHtml()}${won && stage.make ? ` → ${now.word}` : ''}</p>` : ''}${opened ? '<p class="new">こんどは紙をはる側。「うしろの席で」が開きました</p>' : ''}<div class="row">${buttons}</div>`;
  $('end').hidden = false;
  $('end').querySelector('button').focus({ preventScroll: true });
  if (won || free) report(won, now);
}
function report(won, now) {
  const best = chain.filter((c) => c[1]).map((c) => c.join('')).sort((a, b) => b.length - a.length)[0];
  const head = mode.kind === 'own' ? '自分で書いた5枚の紙で' : mode.kind === 'gift' ? '友だちが書いた5枚の紙で' : mode.kind === 'free' ? `自分の言葉で、${now.turn}回「ん」で終わらせた${won ? '。やっと寝た' : ''}` : `${stage.rear ? 'うしろの席で・' : ''}${stage.age}さい・${stage.where}`;
  const text = `しりとりが、おわらない\n${head}${best ? `\nいちばん長かったの:「${best.slice(0, 40)}」` : ''}`;
  let image;
  try { image = photo(best ? chain.filter((c) => c[1]).sort((a, b) => b.join('').length - a.join('').length)[0] : ['しりとりん', null]); } catch { /* 文だけ送る */ }
  try { parent.postMessage({ type: 'arcade:result', slug: SLUG, text, ...(image ? { image } : {}) }, location.origin); } catch { /* 送らなくても遊べる */ }
}
function photo([word, tail]) {
  const c = Object.assign(document.createElement('canvas'), { width: 1280, height: 800 });
  const g = c.getContext('2d');
  g.fillStyle = '#101b38'; g.fillRect(0, 0, 1280, 800);
  g.fillStyle = '#1c2438'; g.beginPath(); g.moveTo(560, 470); g.lineTo(720, 470); g.lineTo(1180, 800); g.lineTo(100, 800); g.fill();
  for (const [x, y, r] of [[600, 520, 10], [660, 520, 10], [540, 590, 17], [650, 590, 17], [650, 700, 30], [850, 700, 30]]) { g.fillStyle = 'rgba(255,59,48,.25)'; g.beginPath(); g.arc(x, y, r * 2, 0, 7); g.fill(); g.fillStyle = '#ff3b30'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
  g.textBaseline = 'middle'; g.textAlign = 'center';
  let size = 120;
  const font = (s) => { g.font = `400 ${s}px Crayon, sans-serif`; };
  const wide = () => { font(size); return g.measureText(word).width + (tail ? g.measureText(tail).width + 60 : 0) + 90; };
  while (wide() > 1140 && size > 30) size -= 4;
  const w1 = g.measureText(word).width + 80;
  const w2 = tail ? g.measureText(tail).width + 60 : 0;
  const x0 = (1280 - w1 - w2 + 20) / 2;
  g.fillStyle = '#0b7a4b'; g.beginPath(); g.roundRect(x0, 230, w1, size * 1.7, 22); g.fill();
  g.strokeStyle = '#fff'; g.lineWidth = 7; g.beginPath(); g.roundRect(x0 + 9, 239, w1 - 18, size * 1.7 - 18, 15); g.stroke();
  g.fillStyle = '#fff'; g.fillText(word, x0 + w1 / 2, 230 + size * 0.85);
  if (tail) { g.save(); g.translate(x0 + w1 - 20 + w2 / 2, 230 + size * 0.85); g.rotate(-0.07); g.fillStyle = '#fff6e2'; g.fillRect(-w2 / 2, -size * 0.8, w2, size * 1.6); g.fillStyle = '#d3352b'; g.fillText(tail, 0, 0); g.restore(); }
  return c.toDataURL('image/jpeg', 0.86);
}

/* ---- 押す ---- */
$('signs').addEventListener('click', (ev) => {
  const b = ev.target.closest('[data-s]');
  if (!b || busy || b.disabled) return;
  if (sel === b.dataset.s) return sayWord(sel);
  sel = b.dataset.s; tell = null; note = '';
  play.pick();
  draw();
  document.querySelector(`[data-s="${sel}"]`)?.focus({ preventScroll: true });
});
$('msg').addEventListener('click', (ev) => { if (ev.target.closest('[data-say]') && sel && !busy) sayWord(sel); });
function undo() {
  if (past.length < 2) return;
  token++; past.pop(); chain.pop();
  if (st().done) { past.pop(); chain.pop(); }
  // となりの子のはった分も、いっしょにもどす（子どもからはじまる日の、はじめの1枚はのこす）
  if (stage.kid) while (past.length > 1 && kidsTurn(st())) { past.pop(); chain.pop(); }
  busy = false; sel = null; tell = null; note = ''; mood = 'idle'; shout = stage.back ? `${st().word}。` : '';
  $('end').hidden = true;
  if (stage.kid && kidsTurn(st())) return kidGo();
  draw();
}
$('back').onclick = undo;
$('hint').onclick = () => {
  if (busy) return;
  const way = stage.back ? solveBack(stage, st()) : solve(stage, st());
  sel = null;
  if (way) { tell = way[0]; note = stage.back ? `<b>「${tell}」</b>${stage.make ? 'なら、言わせられます' : `なら、${stage.rear ? '家' : '駅'}まで続きます`}` : `<b>「${tell}」</b>${stage.awake ? 'なら、家まで続きます' : 'なら、まだ勝てます'}`; } else {
    let k = past.length - 1;
    while (k > 0 && !(stage.back ? solveBack(stage, past[k]) : solve(stage, past[k]))) k--;
    tell = null; note = `この道だと、${stage.make ? '言わせられません' : stage.back ? `${stage.rear ? '家' : '駅'}まで続きません` : '勝てません'}。<b>${past.length - 1 - k}つ</b>もどしてください`;
  }
  draw();
};
$('typing').addEventListener('submit', (ev) => {
  ev.preventDefault();
  if (busy) return;
  const now = st();
  const text = $('word').value;
  const bad = wrong(text, now.letter, now.used, mode.kind === 'gift' ? plain : undefined);
  if (bad) { mood = 'think'; shout = bad; note = ''; draw(); $('word').focus({ preventScroll: true }); return $('word').select(); }
  const word = kanaOnly(text); // 見せるのも、ひらがなで（字の形をぜんぶは持っていない）
  const tail = now.papers[0];
  const next = { letter: tail ? (mode.kind === 'gift' ? plainTail : tailOf)(tail) : null, used: [...now.used, kanaOnly(word)], papers: now.papers.slice(1), turn: now.turn + 1, done: tail && !(mode.kind === 'gift' && now.papers.length === 1) ? null : 'win', help: now.help };
  $('word').value = '';
  $('word').blur();
  speak(word, next, tail);
});
$('word').addEventListener('focus', () => { if (matchMedia('(pointer: coarse)').matches) $('play').classList.add('keys'); });
$('word').addEventListener('blur', () => $('play').classList.remove('keys'));
$('help3').onclick = () => {
  const now = st();
  const list = WORDS.filter((w) => headOf(w.s) === now.letter && !now.used.includes(kanaOnly(w.s)));
  if (!list.length) return;
  now.help--;
  $('word').value = list[Math.floor(Math.random() * list.length)].s;
  note = 'これはどう？ 「言う」で、言えます';
  draw();
};
$('giveUp').onclick = () => { if (!busy) finish(false); };
$('end').addEventListener('click', (ev) => {
  const what = ev.target.closest('[data-do]')?.dataset.do;
  if (what === 'next') start({ kind: mode.kind, n: mode.n + 1 });
  if (what === 'rear') start({ kind: 'rear', n: nextRear() });
  if (what === 'again') start(mode);
  if (what === 'write') write();
  if (what === 'give') give();
  if (what === 'reply') reply();
  if (what === 'free') start({ kind: 'free' });
  if (what === 'undo') undo();
  if (what === 'home') title();
});

/* ---- はじめの画面 ---- */
const nextStage = () => { const i = save.done.indexOf(false); return i < 0 ? 0 : i; };
const nextRear = () => { const i = save.rear.indexOf(false); return i < 0 ? 0 : i; };
function title() {
  screen('title');
  const n = nextStage();
  $('goName').textContent = cleared() ? (cleared() === STAGES.length ? 'もう一度' : 'つづきから') : 'はじめる';
  $('goNote').textContent = n || cleared() ? `${STAGES[n].age}さい・${STAGES[n].where}` : '';
  $('goRear').hidden = !rearOpen();
  $('goRearNote').textContent = rearDone() === REAR.length ? `${REAR.length}こぜんぶ着きました` : rearDone() ? `${REAR[nextRear()].age}さい・${REAR[nextRear()].where}` : 'こんどは紙をはる側';
  const guest = given || answered;
  if (answered) $('goGift').innerHTML = '<b>友だちが、言った</b><span>あなたの紙が、どうなったか</span>';
  $('goGift').hidden = !guest;
  $('goGift').classList.toggle('main', !!guest);
  $('goRear').hidden ||= !!guest;
  $('goFree').hidden = !!guest;
  $('go').classList.toggle('main', !guest);
  $(guest ? 'goGift' : 'go').focus({ preventScroll: true });
}
$('goGift').onclick = () => start({ kind: answered ? 'kotae' : 'gift' });
$('goPaper').onclick = () => write(matchMedia('(pointer: coarse)').matches);
$('goRear').onclick = () => start({ kind: 'rear', n: nextRear() });
$('go').onclick = () => start({ kind: 'stage', n: nextStage() });
$('goFree').onclick = () => start({ kind: 'free' });
$('home').onclick = title;
$('sound').onclick = () => { sound.on = !sound.on; save.mute = !sound.on; keep(); $('sound').setAttribute('aria-pressed', String(sound.on)); };
let from = null;
function card(html) { from = document.activeElement; $('card').innerHTML = html; $('sheet').hidden = false; $('card').querySelector('button:not(:disabled)')?.focus({ preventScroll: true }); }
const shut = () => { $('sheet').hidden = true; from?.focus?.({ preventScroll: true }); };
$('goHelp').onclick = () => card(`<h2 id="cardTitle">遊び方</h2><ul>
<li>「ん」で終わる言葉を言って、しりとりを終わらせます。</li>
<li>うしろの席の子は、紙に書いた言葉を足して続けてきます。足した言葉のさいごの字から、つぎを言います。</li>
<li>紙がつくのは同じしるしの言葉だけ。${ICON.t}食べもの、${ICON.a}生きもの、${ICON.m}もの。</li>
<li>足せる紙がなくなれば、あなたの勝ち。言える言葉がなくなったら、負け。</li></ul><details class="more"><summary style="padding:12px 0;font-weight:700;cursor:pointer">くわしく</summary><ul>
<li>つく紙が何枚もあるときは、いちばん左の紙。1枚は1回だけ。</li>
<li>帰り道によっては、決まりが1つちがいます。そのときは、まん中に出ます。</li>
<li>帰り道を${REAR_FROM}つ終えると、こんどは紙をはる側の「うしろの席で」が開きます。運転している人は、出ている言葉のうち、はじめの字が合う、いちばん左を言います。</li>
<li>「紙を書く」では、足す言葉を5枚、自分で書きます（1枚${LONGEST}字まで）。その紙は、友だちに送れます。</li></ul></details><button class="btn main" data-shut>とじる</button>`);
/** 帰り道の一覧。前のを終えるまで、つぎは「まだ」 */
const listOf = (stages, done, key) => `<div class="list">${stages.map((s, i) => { const shut = i && !done[i - 1] && !done[i]; return `<button data-${key}="${i}" ${shut ? 'disabled' : ''}>${s.age}さい<small>${shut ? 'まだ' : s.where}</small></button>`; }).join('')}</div>`;
const list = (rear) => card(`<h2 id="cardTitle">${rear ? 'うしろの席で' : '帰り道'}</h2>${rear ? listOf(REAR, save.rear, 'r') : listOf(STAGES, save.done, 'n')}<div class="row">${rearOpen() ? `<button class="btn main" data-list="${rear ? '' : 'rear'}">${rear ? '帰り道' : 'うしろの席で'}</button>` : ''}<button class="btn" data-shut>とじる</button></div>`);
$('goList').onclick = () => list(false);
$('sheet').addEventListener('click', (ev) => {
  const n = ev.target.closest('[data-n]');
  if (n) { $('sheet').hidden = true; return start({ kind: 'stage', n: Number(n.dataset.n) }); }
  const other = ev.target.closest('[data-list]');
  if (other) return list(!!other.dataset.list);
  const r = ev.target.closest('[data-r]');
  if (r) { $('sheet').hidden = true; return start({ kind: 'rear', n: Number(r.dataset.r) }); }
  if (ev.target === $('sheet') || ev.target.closest('[data-shut]')) shut();
});
addEventListener('keydown', (ev) => {
  if (ev.key === 'Escape') { if (!$('sheet').hidden) shut(); else if (app.dataset.screen !== 'title') title(); return; }
  if (app.dataset.screen !== 'play' || ev.target === $('word') || !ev.key.startsWith('Arrow') || !$('end').hidden) return;
  ev.preventDefault();
  const all = [...document.querySelectorAll('#signs button:not(:disabled):not(.gone)')];
  if (!all.length) return;
  const i = all.indexOf(document.activeElement);
  all[i < 0 ? 0 : (i + (ev.key === 'ArrowRight' || ev.key === 'ArrowDown' ? 1 : all.length - 1)) % all.length].focus({ preventScroll: true });
});
title();
if (new URLSearchParams(location.search).has('at')) start({ kind: 'stage', n: Number(new URLSearchParams(location.search).get('at')) }); // 手元で確かめるとき

if (new URLSearchParams(location.search).has('rear')) start({ kind: 'rear', n: Number(new URLSearchParams(location.search).get('rear')) }); // 手元で確かめるとき
