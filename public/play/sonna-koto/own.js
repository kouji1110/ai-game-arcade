/* 自分の一言を流す。書く → いま聞く（1人ずつ）／町に流しておく（20分に1人）→ 帰ってきた一言。 */
import { FIELDS, changed, first, say, sentence, tell, walk, words } from './logic.js';
import { ROUND, STEP, clean, progress, routeFor } from './nagasu.js';
import { face } from './faces.js';
import { makeBoard, unit } from './board.js';
import { board, goal, relay, teller, trail } from './teller.js';
import { PEOPLE, PLACES, ROUTE, VERBS, VERB_IDS } from './words.js';
import { readRun, report, writeRun } from './save.js';
import { $, calm, esc, go, live, mode, mouth, openMouth, turnNow, wait, where } from './screen.js';
import { play } from './sound.js';
import { ownPhoto } from './photo.js';

/** 思いつかないとき。だれの家でも、ありそうなこと。 */
const IDEAS = [
  ['わたし', '夕飯のコロッケ', 'tabeta', 5], ['おとうさん', 'リモコン', 'kakushita', 14], ['ねこ', 'ティッシュの箱', 'mita', 14], ['おじいちゃん', '入れ歯', 'otoshita', 12], ['先生', 'チョーク', 'hirotta', 3], ['となりの犬', 'わたし', 'hometa', 13],
  ['おかあさん', 'へそくり', 'kakushita', 4], ['妹', 'わたしのアイス', 'tabeta', 6], ['課長', '会議の資料', 'otoshita', 6], ['弟', 'フライパン', 'kabutta', 14], ['おばあちゃん', '金魚', 'sodateta', 4], ['わたし', '宿題', 'mita', 3], ['おとうさん', '目ざまし時計', 'mochiageta', 4], ['幹事', '社長', 'sasotta', 1],
];
let idea = Math.floor(Math.random() * IDEAS.length);
const pick = (n) => Math.floor(Math.random() * n);
const thing = (s) => { const w = words(s); return `${w.what}を${w.n}、${w.verb}`; };

$('inPlace').innerHTML = ROUTE.map((i) => `<option value="${i}"${i === 6 ? ' selected' : ''}>${PLACES[i]}</option>`).join('');
$('hear').lastElementChild.textContent = `${ROUND}人ぶんをつづけて`;
$('inVerb').innerHTML = VERB_IDS.map((v) => `<option value="${v}">${VERBS[v][0][0]}</option>`).join('');

/** 書く所は、書いた言葉の幅に合わせる（「が」「を」が、言葉のすぐあとに来るように）。 */
function hug() {
  for (const el of $('form').querySelectorAll('input, select')) {
    const text = el.tagName === 'SELECT' ? el.selectedOptions[0].textContent : el.value || el.placeholder;
    el.style.width = `${Math.ceil(unit(text) * parseFloat(getComputedStyle(el).fontSize)) + (el.tagName === 'SELECT' ? 26 : 10)}px`;
  }
}
$('form').addEventListener('input', hug);
$('form').addEventListener('change', hug);

/** はじめの画面のボタン。流してある一言があれば、それを言う。 */
export function ownTitle() {
  const run = readRun();
  const at = run && !run.heard && progress(run, Date.now());
  $('goOwn').classList.toggle('home', Boolean(at?.home));
  $('ownName').textContent = at?.home ? '一言が帰ってきました' : '自分の一言を流す';
  $('ownNote').textContent = at?.home ? 'いま聞く' : at ? `いま、${at.done}人めまで伝わった` : '町をまわって帰ってくる';
}
export function openOwn() {
  const run = readRun();
  if (run && !run.heard) return progress(run, Date.now()).home ? hear(run) : away(run);
  go('own');
  $('form').hidden = false;
  $('away').hidden = true;
  hug();
  return undefined;
}
function written() {
  const from = first({ who: clean($('inWho').value, 'わたし'), what: clean($('inWhat').value, 'プリン'), place: Number($('inPlace').value), v: $('inVerb').value });
  return { from, route: routeFor(from, pick), at: Date.now(), heard: false };
}
$('dice').onclick = () => {
  const [who, what, v, place] = IDEAS[idea++ % IDEAS.length];
  $('inWho').value = who;
  $('inWhat').value = what;
  $('inVerb').value = v;
  $('inPlace').value = String(place);
  hug();
  play('back');
};
$('form').onsubmit = (e) => {
  e.preventDefault();
  document.activeElement?.blur();
  hear(written());
};
$('leave').onclick = () => {
  const run = written();
  writeRun(run);
  play('same');
  away(run);
};

/* ---------- 町に流してある ---------- */
let clock = 0;
function away(run) {
  const me = go('own');
  $('form').hidden = true;
  $('away').hidden = false;
  const at = progress(run, Date.now());
  const id = run.route[Math.min(at.done, run.route.length - 1)];
  const now = walk(run.from, run.route.slice(0, at.done));
  const min = Math.max(1, Math.ceil(at.next / 60e3));
  const all = Math.max(1, Math.round((run.at + run.route.length * STEP - Date.now()) / 60e3));
  const left = all >= 60 ? `${Math.floor(all / 60)}時間${all % 60 ? `${all % 60}分` : ''}` : `${all}分`;
  $('away').innerHTML =
    `<div class="big">${face(id)}</div><h2>${at.done ? `いま、${at.done}人めまで伝わりました` : '町に流しました'}</h2><p class="said">${esc(at.done ? say(PEOPLE[run.route[at.done - 1]], now) : sentence(now))}</p>` +
    `<p class="small">${min}分後につぎの人へ。あと${left}で帰ってきます。<br>トップページの「おかえりなさい」にもお知らせが出ます。</p>` +
    `<button class="btn main" id="rest"><b>つづきをいま聞く</b></button><button class="btn" id="quit"><b>やめて書きなおす</b></button>`;
  $('rest').onclick = () => hear(run);
  $('quit').onclick = () => {
    writeRun(null);
    openOwn();
  };
  clearTimeout(clock);
  clock = setTimeout(() => me === turnNow() && where() === 'own' && openOwn(), Math.min(at.next + 500, 60e3));
}

/* ---------- 聞く ---------- */
let skip = null;
/** 画面を押したら、待たずに次へ。 */
const pause = (ms) => new Promise((done) => {
  const t = setTimeout(done, ms);
  skip = () => {
    clearTimeout(t);
    done();
  };
});
$('after').addEventListener('click', (e) => e.target.closest('#hearing') && skip?.());
$('left').addEventListener('click', () => where() === 'play' && skip?.());

async function hear(run) {
  const me = go('play');
  mode('hear');
  for (const mark of ['data-many', 'data-done']) $('app').removeAttribute(mark);
  skip = null;
  let ended = false;
  const { from, route } = run;
  $('where').textContent = '';
  $('count').textContent = `${route.length}人`;
  trail([], route.length);
  goal(from);
  $('folk').hidden = true;
  $('after').hidden = false;
  $('after').className = '';
  $('after').innerHTML = `<div id="hearing"><div class="big talk"></div><b></b><button class="btn" id="skipAll">さいごまで、とばす</button></div>`;
  $('skipAll').onclick = (e) => {
    e.stopPropagation();
    ended = true;
    skip?.();
  };
  const [big, name] = $('hearing').children;
  let state = from;
  board.set(state, { flip: false });
  teller('', `${from.who}のはじめの一言`);
  live(sentence(state));
  await pause(1300);
  for (const [i, id] of route.entries()) {
    if (me !== turnNow()) return;
    if (ended) break;
    const p = PEOPLE[id];
    // 顔は、毎回あたらしく入ってくる
    const next = big.cloneNode(false);
    next.innerHTML = face(id);
    $('hearing').replaceChild(next, $('hearing').firstChild);
    name.textContent = p.name;
    trail(route.slice(0, i + 1), route.length);
    $('count').textContent = `${i + 1}人め`;
    teller(id);
    play(id);
    const before = state;
    state = tell(id, state);
    await pause(calm() ? 200 : 420);
    if (me !== turnNow()) return;
    const flips = board.set(state);
    live(say(p, state));
    await flips;
    next.classList.remove('talk');
    // 読む長さは、変わったふだの数で。あとの人ほど、少し早口に
    await pause((950 + changed(before, state).length * 220) * Math.max(0.72, 1.12 - i * 0.04));
  }
  if (me !== turnNow()) return;
  skip = null;
  state = walk(from, route);
  if (ended) await board.set(state, { flip: false });
  await wait(ended ? 200 : 500);
  if (me !== turnNow()) return;
  // 町に流してあった一言は、聞いたらおわり
  if (readRun()?.at === run.at) writeRun({ ...run, heard: true });
  back(run, state);
}

/* ---------- 送る ---------- */
async function send(text) {
  const url = new URL('../../games/sonna-koto/', location.href).href.replace(/[?#].*$/, '');
  const say = (t) => {
    const b = $('send');
    if (!b) return;
    b.textContent = t;
    live(t);
  };
  try {
    if (matchMedia('(pointer: coarse)').matches && navigator.share) return void (await navigator.share({ text, url }));
    await navigator.clipboard.writeText(`${text}\n${url}`);
    say('コピーしました');
  } catch (e) {
    if (e?.name !== 'AbortError') say('送れませんでした');
  }
}

/* ---------- 帰ってきた ---------- */
let last = null;
function back(run, end) {
  const me = go('back');
  const { from, route } = run;
  $('back').innerHTML =
    `<header class="bar"><button class="icon" data-home aria-label="はじめの画面へもどる"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14.5 5.5 8 12l6.5 6.5" /></svg></button><strong>帰ってきた一言</strong></header>` +
    `<div class="hero">${mouth(`${esc(from.who)}「そんなこと、言ってない！」`)}<div><h3>はじめの一言</h3><p class="was">${esc(sentence(from))}</p></div></div>` +
    `<div class="words"><h3>${route.length}人に伝わって、こうなりました</h3><div class="board" id="backBoard" role="img" aria-label="${esc(sentence(end))}"></div>` +
    `<div class="pair"><button class="btn" id="trail" aria-expanded="false">どこで変わった？</button><button class="btn" id="more">もう1つ流す</button><button class="btn main" id="send">この一言を送る</button></div><ol class="trail" id="steps" hidden></ol></div>`;
  last?.disconnect();
  const b = makeBoard($('backBoard'), { calm });
  last = b;
  b.set(from, { flip: false });
  relay(b);
  // 大口が開いて、おさまってから、はじめの一言のふだが、いっせいに返る
  if (calm()) b.set(end);
  else {
    for (const el of $('back').querySelectorAll('.words > :not(.pair), .hero > div')) el.animate([{ opacity: 0 }, { opacity: 0, offset: 0.65 }, { opacity: 1 }], 1400);
    setTimeout(() => me === turnNow() && b.set(end).then(() => play('same')), 1500);
  }
  let at = from;
  $('steps').innerHTML = route.map((id) => {
    const next = tell(id, at);
    const [p, n] = [words(at), words(next)];
    const what = FIELDS.filter((f) => p[f] !== n[f]).map((f) => `${esc(p[f])}<i>→</i><u>${esc(n[f])}</u>`);
    at = next;
    return `<li><span>${face(id)}</span><div><b>${PEOPLE[id].name}</b><p>${id === 'kutsu' ? `${esc(p.who)}<i>⇄</i><u>${esc(p.what)}</u>` : what.join('　') || '変わらない'}</p></div></li>`;
  }).join('');
  $('trail').onclick = () => {
    const open = $('steps').hidden;
    $('steps').hidden = !open;
    $('trail').setAttribute('aria-expanded', String(open));
    $('trail').textContent = open ? 'たたむ' : 'どこで変わった？';
    if (open) $('steps').scrollIntoView({ behavior: calm() ? 'auto' : 'smooth', block: 'start' });
  };
  $('more').onclick = () => {
    writeRun(null);
    $('inWho').value = '';
    $('inWhat').value = '';
    openOwn();
  };
  openMouth($('back').querySelector('.mouth'), Math.min(innerHeight, $('back').querySelector('.pair').getBoundingClientRect().top));
  live(`帰ってきた一言。${sentence(end)}`);
  $('send').onclick = () => send(`はじめ「${sentence(from)}」\n${route.length}人あと「${sentence(end)}」\n${from.who}「そんなこと、言ってない！」`);
  $('send').focus({ preventScroll: true });
  ownPhoto(from, end, route.length).then((image) => report(`はじめ「${sentence(from)}」\n${route.length}人あと「${sentence(end)}」\n${from.who}「そんなこと、言ってない！」`, image));
}
