import { CASES, QUESTIONS, SAMPLE } from './cases.js';
import { hanareta } from './hanareta.js';
import { MAX, MIN, askerOf, dealLap, defendantOf, ending, pickCase, points, ranking, shuffle, verdict } from './logic.js';
import { bearer, fit, paintRunner } from './runner.js';
import { H, W, coatOf, judge, scene, seat } from './scenes.js';

const SLUG = 'muzai-no-houga';
const $ = (id) => document.getElementById(id);
const view = $('view');
const esc = (s) => String(s).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch]);
const read = (k, d) => { try { return JSON.parse(localStorage.getItem(`${SLUG}:${k}`)) ?? d; } catch { return d; } };
const write = (k, v) => { try { localStorage.setItem(`${SLUG}:${k}`, JSON.stringify(v)); } catch { /* 保存できなくても遊べる */ } };
const later = (ms, f) => { const id = setTimeout(f, matchMedia('(prefers-reduced-motion: reduce)').matches ? Math.min(ms, 300) : ms); timers.push(id); };
let timers = [];

/* ---------- 音 ---------- */
let sound = read('sound', true) !== false;
let ac = null;
function noise(len, freq, vol) {
  if (!sound) return;
  try {
    ac ??= new AudioContext();
    if (ac.state === 'suspended') ac.resume();
    const n = Math.floor(ac.sampleRate * len);
    const buf = ac.createBuffer(1, n, ac.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (len > 0.3 ? Math.sin((Math.PI * i) / n) : (1 - i / n) ** 6);
    const src = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    src.buffer = buf; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = len > 0.3 ? 0.8 : 3; g.gain.value = vol;
    src.connect(f).connect(g).connect(ac.destination);
    src.start();
  } catch { /* 音が出ないだけ */ }
}
const knock = () => { noise(0.16, 420, 2.4); };
const slide = () => noise(0.9, 900, 0.25);

/* ---------- 障子 ---------- */
const svg = (inner, cls = '') => `<svg viewBox="0 0 ${W} ${H}" class="${cls}" aria-hidden="true">${inner}</svg>`;
const LATTICE = `<g fill="none" stroke="#14100e"><path d="M0 60H320M0 120H320M0 180H320M53 0V240M107 0V240M213 0V240M267 0V240" stroke-width="2"/><path d="M160 0V240" stroke-width="9"/><path d="M3 3H317V237H3Z" stroke-width="7"/></g>`;
/** shadow: 障子にうつる影。inside: 開けたときの中。 */
function shoji({ shadow = '', inside = '', extra = '', cls = '', label = '', fresh = false }) {
  const face = svg((shadow ? `<g class="${fresh ? 'shade' : ''}">${shadow}</g>` : '') + LATTICE);
  return `<div class="stage"><div class="shoji ${cls}" ${label ? `role="img" aria-label="${esc(label)}"` : ''}>${inside ? `<div class="inside">${svg(inside)}</div>` : ''}<div class="door l">${face}</div><div class="door r">${face}</div>${extra}</div></div>`;
}
const picture = (id, m, who, say) => `<div class="stage"><div class="shoji"><div class="inside">${svg(scene(id, m, who))}</div><div class="bubble">${esc(say)}</div></div></div>`;

/* ---------- 画面を1枚出す ---------- */
let game = null; // { names, score, round, case, did, step, votes, solo }
let acts = {};
function show({ bar, stage = '', words, foot, two = false, on }) {
  for (const t of timers) clearTimeout(t);
  timers = [];
  acts = on;
  $('app').dataset.screen = 'view';
  view.className = stage ? '' : 'plain';
  view.innerHTML = `<header class="bar"><button data-act="quit">やめる</button><b>${esc(bar)}</b></header>${stage}<div class="words">${words}</div><div class="foot ${two ? 'two' : ''}">${foot}</div>`;
  paper();
  view.querySelector('.foot .go:not(:disabled)')?.focus({ preventScroll: true });
}
/** 紙の字の大きさ。Safari では、文節の区切りが入ったあとに、もう一度 */
function paper() {
  fit(view);
  requestAnimationFrame(() => fit(view));
}
addEventListener('resize', () => fit(view));
document.fonts?.load('400 40px Fude', '罪').then(() => fit(view), () => {});
document.fonts?.load('400 40px Jiken', '食').then(() => fit(view), () => {});
view.addEventListener('click', (e) => {
  const b = e.target.closest('[data-act]');
  if (!b || b.disabled) return;
  if (b.dataset.act === 'quit') return quit();
  acts[b.dataset.act]?.(b);
});
const go = (act, label, cls = '') => `<button class="go ${cls}" data-act="${act}">${label}</button>`;
const san = (i) => (game.solo ? SAMPLE.who : `${game.names[i]}`);
const barText = () => (game.solo ? '見本の裁判' : `${game.round + 1}件目の裁判`);

function home() {
  for (const t of timers) clearTimeout(t);
  timers = [];
  game = null;
  view.innerHTML = '';
  $('app').dataset.screen = 'title';
  const n = read('done', 0);
  $('count').textContent = n ? `これまでの裁判 ${n}件` : '';
}
function sheet(title, body, buttons) {
  $('card').innerHTML = `<h2 id="cardTitle">${title}</h2>${body}<div class="foot">${buttons.map(([label], i) => `<button class="go ${i ? 'sub' : ''}">${label}</button>`).join('')}</div>`;
  $('sheet').hidden = false;
  view.inert = true;
  $('title').inert = true;
  const back = document.activeElement;
  const all = [...$('card').querySelectorAll('button')];
  const close = (f) => { $('sheet').hidden = true; view.inert = false; $('title').inert = false; back?.focus?.({ preventScroll: true }); f?.(); };
  all.forEach((b, i) => b.addEventListener('click', () => close(buttons[i][1])));
  $('sheet').onkeydown = (e) => { if (e.key === 'Escape') close(buttons.at(-1)[1] === home ? null : buttons.at(-1)[1]); };
  all[0].focus({ preventScroll: true });
}
const rules = (then) => sheet('遊び方', '<p>1人が被告人。自分がほんとうにやったのかをスマホでこっそり見ます。</p><p>やった人はうそで切りぬける。やっていない人は、もっとはずかしい「ほんとうのこと」を話して信じてもらう。</p><p>証拠を3つ見たら、ほかの人が「せーの」で有罪か無罪かを決めます。当てたら1点。被告人は無罪の1票ごとに1点。</p>', [[then ? 'わかった' : 'とじる', then]]);
const quit = () => (game?.far ? (game.far.over ? home() : sheet('裁判をやめますか', '<p>この裁判は消えます。</p>', [['つづける', null], ['やめる', home]])) : game && (game.round > 0 || game.step > 0) && !game.over ? sheet('裁判をやめますか', '<p>ここまでの点は消えます。</p>', [['つづける', null], ['やめる', home]]) : home());

/* ---------- 名前 ---------- */
let people = 4;
let names = Array.from({ length: MAX }, () => '');
function members() {
  const rows = Array.from({ length: people }, (_, i) => `<label><i style="background:${coatOf(i)}"></i><input data-i="${i}" maxlength="6" value="${esc(names[i])}" placeholder="${i + 1}番さん" aria-label="${i + 1}人目の名前" autocomplete="off" enterkeyhint="done" /></label>`).join('');
  show({
    bar: 'だれがいますか',
    words: `<h2>何人いますか</h2><div class="num"><button data-act="less" aria-label="1人へらす" ${people <= MIN ? 'disabled' : ''}>−</button><b aria-live="polite">${people}人</b><button data-act="more" aria-label="1人ふやす" ${people >= MAX ? 'disabled' : ''}>＋</button></div><div class="names">${rows}</div><p class="small" style="margin-top:10px">名前はなくてもだいじょうぶ。保存はしません。</p>`,
    foot: go('ok', 'この順にすわる'),
    on: { less: () => { people -= 1; members(); }, more: () => { people += 1; members(); }, ok: begin },
  });
}
view.addEventListener('input', (e) => { if (e.target.dataset.i) names[Number(e.target.dataset.i)] = e.target.value; });
function begin() {
  const list = Array.from({ length: people }, (_, i) => names[i].trim().slice(0, 6) || `${i + 1}番さん`);
  game = { names: list, score: list.map(() => 0), lap: dealLap(list.length), round: 0, solo: false };
  court();
}

/* ---------- 裁判 ---------- */
function court() {
  const used = read('used', []);
  const { id, reset } = pickCase(CASES.map((c) => c.id), used);
  // 名前を入れても、だれの番かは画面の順のまま。事件とやったかどうかだけを、くじで決める。
  Object.assign(game, { case: CASES.find((c) => c.id === id), did: game.lap[defendantOf(game.round, game.names.length)], step: 0, votes: {}, over: false, used: reset ? [id] : [...used, id], ask: shuffle(QUESTIONS), who: defendantOf(game.round, game.names.length) });
  const p = san(game.who);
  show({
    bar: barText(),
    stage: shoji({ extra: svg(seat(game.who), 'sitting') }),
    words: `<h2>被告人は、<br />${esc(p)}</h2><p>スマホを<b class="nb">${esc(p)}</b>にわたす。ほかの人は、見てはいけません。</p>`,
    foot: go('look', '自分だけで見る'),
    on: { look: secret },
  });
}
const proofs = (c) => `<ol class="proofs">${c.proof.map((t, i) => `<li>証拠${i + 1} ${esc(t)}</li>`).join('')}</ol>`;
function secret() {
  const { case: c, did, who } = game;
  // 事件は、本人が見たところで「見た」ことにする
  write('used', game.used);
  game.step = 0.5;
  show({
    bar: `${san(who)}だけが見る画面`,
    stage: picture(c.id, did ? 'guilty' : 'innocent', who, c.say[did ? 0 : 1]),
    words: `<span class="tag">${esc(c.crime)}</span><h2>${did ? 'あなたはやった' : 'あなたは、やっていない'}</h2><p>${esc(did ? c.guilty : c.innocent)}</p>${proofs(c)}<p class="do small">${did ? '証拠3つに合う、べつのわけを作ってください。<b>はずかしい話ほど信じてもらえます。</b>' : 'はずかしくても、ほんとうのことを話してください。<b>作り話だと思われたら、負けです。</b>'}</p>`,
    foot: go('ok', 'おぼえた。みんなに返す'),
    on: { ok: () => { game.step = 1; charge(); } },
  });
}
const KAZU = ['一', '二', '三'];
function charge() {
  const { case: c, solo } = game;
  show({
    bar: barText(),
    stage: bearer(c.crime, { seal: '事件' }),
    words: `<h2 class="sr">${esc(c.crime)}</h2><span class="tag">被告人 ${esc(san(game.who))}</span><p>${esc(c.what)}</p>${solo ? '<p class="talk">「私はやっていません」</p>' : '<p class="do">画面をまん中に置く。<b>被告人は「やっていません」と言う。</b></p>'}`,
    foot: go('next', '1つ目の証拠'),
    on: { next: () => proof(0) },
  });
  knock();
}
function proof(i) {
  const { case: c, solo, who } = game;
  game.step = 1 + i;
  const asker = solo ? '' : game.names[askerOf(game.round, i, game.names.length)];
  const last = i === 2;
  show({
    bar: barText(),
    stage: last ? shoji({ shadow: scene(c.id, 'shadow', who), label: c.proof[2], fresh: true }) : bearer(c.proof[i].replace(/。$/, ''), { seal: `証拠${KAZU[i]}` }),
    words: `${last ? `<span class="tag">証拠三　障子の影</span><h2>${esc(c.proof[2])}</h2>` : `<h2 class="sr">${esc(c.proof[i])}</h2>`}${solo ? `<p class="talk">「${esc(c.talk[i])}」</p>` : `<p class="do"><b>${esc(san(who))}、説明してください。</b><br />そのあと、<b class="nb">${esc(asker)}</b>が1つ質問します。</p><button class="ask" data-act="ask">質問に困ったら</button>`}`,
    foot: go('next', last ? '判決へ' : `${i + 2}つ目の証拠`),
    on: {
      ask: (b) => { const q = game.ask.shift(); game.ask.push(q); b.textContent = `「${q}」`; },
      next: () => (last ? (solo ? soloVote() : ready()) : proof(i + 1)),
    },
  });
}
function ready() {
  show({
    bar: barText(),
    stage: shoji({ shadow: scene(game.case.id, 'shadow', game.who), label: game.case.proof[2] }),
    words: `<h2>最後に、<br />${esc(san(game.who))}から一言</h2><p>聞いたら、ほかの人は「せーの」で同時に指を出します。</p><p class="do"><b>有罪なら、親指を下。</b> <b>無罪なら、親指を上。</b></p>`,
    foot: go('go', 'せーの'),
    on: { go: () => count(3) },
  });
}
function count(n) {
  show({ bar: barText(), stage: bearer(n ? KAZU[n - 1] : 'どっち'), words: `<p class="sr" role="status">${n || 'どっち'}</p>`, foot: '', on: {} });
  noise(0.1, n ? 700 : 1200, 1.4);
  later(n ? 700 : 1300, () => (n ? count(n - 1) : votes()));
}
const thumb = (turn) => `<svg viewBox="0 0 24 28" aria-hidden="true"><path transform="rotate(${turn} 12 14)" d="M3 12H7V26H3ZM9 12L12 2Q17 1 16 6L15 11H20Q23 11 22.5 14L21 24Q20.5 26 18 26H9Z"/></svg>`;
function votes() {
  const jurors = game.names.map((name, i) => ({ name, i })).filter((j) => j.i !== game.who);
  show({
    bar: barText(),
    words: `<h2>出した指は</h2><ul class="votes">${jurors.map((j) => `<li><span>${esc(j.name)}</span><button class="y" data-act="v" data-i="${j.i}" data-v="yuzai" aria-pressed="false" aria-label="${esc(j.name)}、有罪">${thumb(180)}有罪</button><button data-act="v" data-i="${j.i}" data-v="muzai" aria-pressed="false" aria-label="${esc(j.name)}、無罪">${thumb(0)}無罪</button></li>`).join('')}</ul>`,
    foot: '<button class="go" data-act="ok" disabled>判決を聞く</button>',
    on: {
      v: (b) => {
        game.votes[b.dataset.i] = b.dataset.v;
        for (const o of view.querySelectorAll(`[data-i="${b.dataset.i}"]`)) o.setAttribute('aria-pressed', String(o === b));
        view.querySelector('.go').disabled = Object.keys(game.votes).length < jurors.length;
      },
      ok: judgement,
    },
  });
}
function soloVote() {
  show({
    bar: barText(),
    stage: shoji({ shadow: scene(SAMPLE.id, 'shadow', 0), label: SAMPLE.proof[2] }),
    words: `<h2>${esc(SAMPLE.who)}は、やったのか。<br />決めるのはあなた</h2>`,
    foot: go('y', '有罪', 'sub') + go('m', '無罪', 'sub'), two: true,
    on: { y: () => { game.votes = { 1: 'yuzai' }; judgement(); }, m: () => { game.votes = { 1: 'muzai' }; judgement(); } },
  });
}
function judgement() {
  const v = verdict(game.votes);
  game.verdict = v;
  gavel(v.result, `${esc(san(game.who))}は${v.result === 'yuzai' ? '有罪' : '無罪'}`, game.solo ? 'あなたが決めました。' : `有罪${v.yuzai}票、無罪${v.muzai}票${v.yuzai === v.muzai ? '。同じ数なら無罪' : ''}。`, 'ほんとうは？ 障子をあける', truth);
}
/** 木づちが鳴って、判決の紙を持った人が走って出てくる */
function gavel(result, head, line, label, next, extra = '') {
  show({ bar: view.querySelector('.bar b').textContent, stage: shoji({ extra: judge(), cls: 'knock' }), words: '<h2 role="status">判決を言いわたす</h2>', foot: '', on: {} });
  later(1330, knock);
  later(1900, () => {
    view.querySelector('.stage').outerHTML = bearer(result === 'yuzai' ? '有罪' : '無罪', { look: result, run: true });
    view.querySelector('.words').innerHTML = `<h2 role="status">${head}</h2><p>${esc(line)}</p>${extra}`;
    view.querySelector('.foot').innerHTML = go('open', label);
    acts = { open: next };
    paper();
    view.querySelector('.go').focus({ preventScroll: true });
  });
}
function oneMore() {
  const done = read('done', 0) + 1;
  write('done', done);
  try { localStorage.setItem(`arcade:record:${SLUG}`, JSON.stringify({ label: `これまでの裁判 ${done}件`, updatedAt: Date.now() })); } catch { /* 記録なし */ }
}
/** 影を見せてから、障子をあける */
const openDoors = () => requestAnimationFrame(() => later(350, () => view.querySelector('.shoji')?.classList.add('open')));
function truth() {
  const { case: c, did, who, solo, verdict: v } = game;
  const n = solo ? 2 : game.names.length;
  const got = points(game.votes, who, did, n);
  const e = ending(v.result, did, c.sentence);
  if (!solo) {
    game.score = game.score.map((s, i) => s + got[i]);
    oneMore();
  }
  game.over = true;
  const right = v.result === 'yuzai' === did;
  const head = solo ? (right ? 'そのとおり。やっていません。' : 'やっていませんでした。') : e.head;
  const tail = solo ? 'こんどは家の人とどうぞ。自分の番が来ると、もっと困ります。' : e.tail;
  const more = !solo && game.round + 1 < game.names.length;
  show({
    bar: barText(),
    stage: shoji({ shadow: scene(c.id, 'shadow', who), inside: scene(c.id, did ? 'guilty' : 'innocent', who), extra: `<div class="bubble">${esc(c.say[did ? 0 : 1])}</div>`, label: did ? c.guilty : c.innocent }),
    words: `<h2>${head}</h2><p>${esc(did ? c.guilty : `${c.innocent}${c.really}`)}</p><p class="do"><b>${esc(tail)}</b></p>${solo ? '' : `<ul class="pts">${got.map((g, i) => (g ? `<li>${esc(game.names[i])} ＋${g}点</li>` : '')).join('') || '<li>だれも点なし</li>'}</ul>`}`,
    foot: solo ? go('send', 'この裁判を送る') + go('home', 'おわる', 'sub') : more ? go('next', `次の被告人は${esc(game.names[game.round + 1])}`) + go('end', 'ここで終わる', 'sub') : go('end', '点数を見る'),
    on: { home, next: () => { game.round += 1; court(); }, end: result, send: () => parent.postMessage({ type: 'arcade:send', slug: SLUG }, location.origin) },
  });
  if (parent === window) view.querySelector('[data-act="send"]')?.remove();
  slide();
  openDoors();
  post(solo ? `「${c.crime}」の裁判で、${right ? '無罪' : '有罪'}にした。\n${right ? 'やっていなかった。' : 'でも、やっていなかった。'}ほんとうは何をしていたのかのほうが、ずっとはずかしい。` : `「${c.crime}」の裁判。被告人の${san(who)}は有罪${v.yuzai}票・無罪${v.muzai}票で${v.result === 'yuzai' ? '有罪' : '無罪'}。ほんとうにやったかどうかは、本人に聞いてください。`);
}
function result() {
  const rows = ranking(game.names, game.score);
  const top = rows.filter((r) => r.place === 1).map((r) => r.name);
  show({
    bar: 'おつかれさまでした',
    stage: bearer(top.length > 2 ? 'みんな' : top.join('\n'), { seal: '一位' }),
    words: `<h2 class="sr">${esc(top.join('と'))}がいちばん。</h2><ol class="rank">${rows.map((r) => `<li class="${r.place === 1 ? 'top' : ''}"><span>${r.place}位</span><span>${esc(r.name)}</span><span>${r.score}点</span></li>`).join('')}</ol>`,
    foot: go('again', 'もう1周') + go('home', 'おわる', 'sub'),
    on: { again: begin, home },
  });
  game.over = true;
}

/* ---------- 送る絵: 影と判決だけ。ほんとうのことは、かかない ---------- */
async function post(text) {
  let image;
  try {
    const { case: c, who, verdict: v } = game;
    const src = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="1280" height="960"><rect width="${W}" height="${H}" fill="#fffaf0"/>${scene(c.id, 'shadow', who)}${LATTICE}</svg>`;
    const img = new Image();
    img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(src)}`;
    await Promise.all([img.decode(), document.fonts?.load('400 40px Fude', '有罪無')]);
    const cv = document.createElement('canvas');
    cv.width = 1280; cv.height = 800;
    const g = cv.getContext('2d');
    g.fillStyle = '#e3cd9c'; g.fillRect(0, 0, 1280, 800);
    g.drawImage(img, 44, 80, 640, 480);
    const guilty = v.result === 'yuzai';
    if (!game.solo) {
      g.fillStyle = '#14100e';
      g.textAlign = 'center';
      g.font = "400 64px Fude, 'Hiragino Mincho ProN', serif";
      g.fillText(`有罪${v.yuzai}票　無罪${v.muzai}票`, 364, 676);
    }
    paintRunner(g, 690, 10, 0.98, guilty ? '有罪' : '無罪', guilty);
    image = cv.toDataURL('image/jpeg', 0.86);
  } catch { /* 絵がなくても文は送る */ }
  try { parent.postMessage({ type: 'arcade:result', slug: SLUG, text, ...(image ? { image } : {}) }, location.origin); } catch { /* 単独で開いているとき */ }
}

addEventListener('message', (e) => {
  const b = view.querySelector('[data-act="send"]');
  if (b && e.origin === location.origin && e.data?.type === 'arcade:sent') b.textContent = e.data.say;
});

/* ---------- はじめの画面 ---------- */
$('start').addEventListener('click', () => { if (read('rules', false)) return members(); rules(() => { write('rules', true); members(); }); });
$('sample').addEventListener('click', () => { game = { solo: true, names: [], case: SAMPLE, did: false, step: 0, round: 0, votes: {}, who: 0 }; charge(); });
$('help').addEventListener('click', () => rules(null));
const soundLabel = () => { $('sound').setAttribute('aria-pressed', String(sound)); $('sound').textContent = sound ? '音 あり' : '音 なし'; };
$('sound').addEventListener('click', () => { sound = !sound; write('sound', sound); soundLabel(); knock(); });
addEventListener('keydown', (e) => { if (['ArrowUp', 'ArrowDown', ' '].includes(e.key) && !e.target.closest?.('button, input')) e.preventDefault(); });
soundLabel();
home();
/** 出た事件をおぼえる。番号なしで呼ぶと、これまでに出た事件（全部出たら、はじめから） */
function seen(id) {
  const used = read('used', []);
  const list = CASES.every((c) => used.includes(c.id)) ? [] : used;
  if (id && !list.includes(id)) write('used', [...list, id]);
  return list;
}
const far = hanareta({ show, go, esc, shoji, scene, bearer, seat, judge, svg, picture, gavel, home, proofs, slide, seen, start: (t) => { game = { far: t }; }, open: openDoors, count: oneMore });
$('far').addEventListener('click', () => far.accused());
