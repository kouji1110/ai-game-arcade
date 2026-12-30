import { DT, ask, grow, later, plan, start, step, why } from './sim.js';
import { LIVE, SPOTS } from './spots.js';
import { flowers, label, paint, size } from './draw.js';
import { play, sound } from './sound.js';
import { interviews } from './talk-play.js';

const SLUG = 'genba-no-mori';
const KEY = `${SLUG}:kiroku`;
const $ = (id) => document.getElementById(id);
const app = $('app');
const tv = $('tv');
const view = $('view');
const pen = view.getContext('2d');
const REPLY = { jump: 'はい、とびます！', duck: 'はい、ふせます！', stop: 'はい、とまります！', go: 'はい、すすみます！', busy: 'いま、手がはなせません！' };
const DOWN = { jump: 'はい、とびます！', duck: 'はい、ふせています！', stop: 'はい、とまっています！' };

let kept = { asks: {}, best: 0, shade: false, talk: {} };
try {
  const raw = JSON.parse(localStorage.getItem(KEY) ?? 'null');
  if (raw && typeof raw === 'object') kept = { asks: raw.asks && typeof raw.asks === 'object' ? raw.asks : {}, best: Number(raw.best) || 0, shade: raw.shade === true, talk: raw.talk && typeof raw.talk === 'object' ? raw.talk : {} };
} catch {
  /* はじめての人 */
}
const save = () => {
  try {
    localStorage.setItem(KEY, JSON.stringify(kept));
    const n = SPOTS.filter((_, i) => kept.asks[i]).length;
    const t = Object.keys(kept.talk.done ?? {}).length;
    const bits = [t ? `インタビュー ${t}/7` : '', n ? `中継 ${n}/${SPOTS.length}` : '', kept.best ? `生中継 ${kept.best}m` : ''].filter(Boolean);
    if (bits.length) localStorage.setItem(`arcade:record:${SLUG}`, JSON.stringify({ label: bits.join('・'), updatedAt: Date.now() }));
  } catch {
    /* 残せなくても遊べる */
  }
};

let n = 0; // -1 = 終わらない生中継
let s = null;
let z = size(390, 500);
let mode = 'off'; // call walk fell card done
let now = 0;
let since = 0;
let said = null;
let call = null;
let tries = 0;
let reason = '';
let last = 0;
let left = 0;
let ghostOn = false;
let greeted = new Set();

const nextSpot = () => {
  const i = SPOTS.findIndex((_, k) => !kept.asks[k]);
  return i < 0 ? 0 : i;
};
const spotOf = (i) => (i >= 0 ? SPOTS[i] : grow({ ...LIVE, things: [{ k: 'hole', x: 8, w: 1 }], end: 9 }, 40, Math.random));

function fit() {
  const r = tv.getBoundingClientRect();
  if (!r.width || !r.height) return;
  const d = Math.min(2, devicePixelRatio || 1);
  view.width = Math.round(r.width * d);
  view.height = Math.round(r.height * d);
  pen.setTransform(d, 0, 0, d, 0, 0);
  z = size(r.width, r.height);
}
function tell(text, tip = '') {
  $('live').textContent = text;
  $('tip').textContent = tip;
  $('tip').hidden = !tip;
}
/** 押したら、すぐ「出した」と分かる。とどくのは あと */
function send(k) {
  if (mode !== 'walk') return;
  ask(s, k);
  let on = s.stop;
  if (k === 'stop') for (const q of s.queue) if (q.k === 'stop') q.say = (on = !on) ? 'stop' : 'go';
  play.send();
  if (k === 'stop') buttons();
}
/** 出したぶんが ぜんぶ届いたとき、とまっているか */
const halts = () => s.queue.filter((q) => q.k === 'stop').length % 2 === (s.stop ? 0 : 1);
function buttons() {
  const desk = $('desk');
  const word = halts() ? 'すすめ' : 'とまれ';
  if (desk.dataset.is === 'say') {
    desk.querySelector('[data-k=stop] b').textContent = word;
    return;
  }
  desk.dataset.is = 'say';
  desk.innerHTML = `<button class="say jump" data-k="jump"><b>とんで</b><small>↑</small></button><button class="say" data-k="duck"><b>ふせて</b><small>↓</small></button><button class="say" data-k="stop"><b>${word}</b><small>Enter</small></button>`;
  for (const b of desk.children) {
    b.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      send(b.dataset.k);
    });
    // 読み上げやキーボードで押したとき
    b.addEventListener('click', (e) => e.detail === 0 && send(b.dataset.k));
  }
}
function choices(list) {
  const desk = $('desk');
  desk.dataset.is = 'after';
  desk.innerHTML = '';
  for (const [text, main, act] of list) {
    const b = document.createElement('button');
    b.className = main ? 'btn main' : 'btn';
    b.textContent = text;
    b.addEventListener('click', act);
    desk.append(b);
  }
}
function begin(i, again = false) {
  if (n !== i) tries = 0;
  n = i;
  s = start(spotOf(i));
  ghostOn = s.spot.seen || (kept.shade && i >= 0);
  said = null;
  call = null;
  app.dataset.screen = 'play';
  $('over').hidden = true;
  $('card').hidden = true;
  $('where').textContent = s.spot.name;
  $('late').textContent = `${s.spot.delay}秒おくれ`;
  $('desk').dataset.is = '';
  buttons();
  fit();
  tv.focus({ preventScroll: true });
  since = now;
  if (again || greeted.has(i)) return walk();
  greeted.add(i);
  mode = 'call';
  call = { k: 'call', at: now + s.spot.delay };
  play.send();
  tell('', `スタジオの声は、${s.spot.delay}秒かけて森さんにとどきます。`);
}
function walk() {
  mode = 'walk';
  call = null;
  since = now;
  if (n < 0) return tell('中継がはじまりました');
  const two = s.spot.things.some((o) => o.k === 'gate') && !kept.asks[n] ? '丸がへって緑になったら、とおれます。手前で「とまれ」。' : '';
  tell('中継がはじまりました', tries < 3 ? (s.spot.tip ?? (ghostOn ? `黒い影は、${s.spot.delay}秒後の森さん。影が穴に着いたら「とんで」。` : two || (n === 1 ? 'ここは影なし。1秒先を思いうかべて。低い看板は「ふせて」。' : ''))) : '');
}
const metres = () => Math.floor(s.x);
function fell() {
  mode = 'fell';
  since = now;
  tries += 1;
  reason = why(s);
  tell(reason);
  if (s.dead === 'hole') play.fall();
  else play.bump();
}
function off() {
  mode = 'card';
  play.off();
  const card = $('card');
  const best = n < 0 && metres() > kept.best;
  if (n < 0) {
    if (best) kept.best = metres();
    save();
  }
  card.className = 'is-off';
  card.innerHTML = `<canvas></canvas><h2>しばらく<br />お待ちください</h2><p>${n < 0 ? `${metres()}メートルまで、中継できました。${best ? 'いちばん長い中継です。' : `いちばん長い中継は、${kept.best}メートル。`}<br />` : ''}${reason}</p>`;
  card.hidden = false;
  const c = card.querySelector('canvas');
  c.width = tv.clientWidth;
  c.height = tv.clientHeight;
  flowers(c.getContext('2d'), c.width, c.height);
  after();
  if (n < 0) report(`終わらない生中継を、${metres()}メートル。\nさいごの返事は、${s.dead === 'hole' ? '穴の中から' : '地面から'}でした。`, `${metres()}m`);
}
function after() {
  const list = [['もう一度', true, () => begin(n, true)]];
  if (n >= 0 && !s.spot.seen && (kept.shade || tries >= 2)) list.push([kept.shade ? '影を消す' : '影を出す', false, () => { kept.shade = !kept.shade; save(); begin(n, true); }]);
  if (n < 0) list.push(['中継先をえらぶ', false, showList]);
  choices(list);
}
function finish() {
  mode = 'done';
  since = now;
  play.done();
  const least = plan(s.spot).out.length;
  const before = kept.asks[n];
  if (!before || s.asked < before) kept.asks[n] = s.asked;
  save();
  const card = $('card');
  card.className = 'is-on';
  card.innerHTML = `<div class="telop"><h2>${s.spot.say}</h2><p>以上、${s.spot.name}から森でした。お願いは${s.asked}回${s.asked <= least ? '。むだが1つもありません。' : `（${least}回でも行けます）。`}</p></div>`;
  card.hidden = false;
  tell(`${s.spot.name}の中継がおわりました。${s.spot.say}`);
  const end = n === SPOTS.length - 1;
  choices([[end ? '終わらない生中継' : 'つぎの中継', true, () => begin(end ? -1 : n + 1)], ['もう一度', false, () => begin(n, true)]]);
  report(`${s.spot.name}（${s.spot.delay}秒おくれ）の中継ができました。\n「${s.spot.say}」`, s.spot.name);
}
function reply(k) {
  const text = s.dead ? DOWN[k] : REPLY[k];
  said = { text, until: now + 1.25 };
  play.reply(s.dead === 'hole');
  if (k === 'stop' || k === 'go') buttons();
}
function tick() {
  if (mode === 'call' && now >= call.at) {
    said = { text: 'はい、森です！', until: now + 1.3 };
    play.reply(false);
    walk();
  }
  if (mode === 'walk' || mode === 'fell') {
    if (n < 0) grow(s.spot, s.x + 40, Math.random);
    if (n < 0) $('where').textContent = `生中継 ${metres()}m`;
    for (const k of step(s)) reply(k);
    if (mode === 'walk' && s.dead) fell();
    else if (mode === 'walk' && s.done) finish();
    // 穴の中からの返事を、ぜんぶ聞いてから切れる
    else if (mode === 'fell' && now - since > 1.5 && !s.queue.length && (!said || now > said.until)) off();
  }
}
function frame(ms) {
  requestAnimationFrame(frame);
  left += Math.min(0.1, (ms - last) / 1000 || 0);
  last = ms;
  if (app.dataset.screen !== 'play' || !$('over').hidden) {
    left = 0;
    return;
  }
  while (left >= DT) {
    left -= DT;
    now += DT;
    tick();
  }
  if (said && now > said.until) said = null;
  const ghost = ghostOn && mode === 'walk' ? later(s) : null;
  paint(pen, z, s, { said, ghost, call, wait: mode === 'call', now, fell: s.dead ? now - since : 0, shake: s.dead ? Math.max(0, 0.4 - (now - since)) : 0 });
}

/* 送る絵: 穴から出たマイクと、返事 */
function photo(big) {
  const c = document.createElement('canvas');
  c.width = 1280;
  c.height = 800;
  const p = c.getContext('2d');
  const y = size(1280, 800);
  const still = { ...s, queue: [], spot: { ...s.spot } };
  paint(p, y, still, { said: { text: s.dead ? 'はい、とびます！' : '以上、現場からでした！' }, now: 0, fell: 9, shake: 0 });
  label(p, big, 1230, 90, 96, still.spot.view === 'moon' ? '#fff6e3' : '#1d1a2b', 'right');
  return c.toDataURL('image/jpeg', 0.82);
}
function report(text, big) {
  let image;
  try {
    image = photo(big);
  } catch {
    /* 絵なしで送る */
  }
  post(text, image);
}
function post(text, image, hash) {
  try {
    parent.postMessage({ type: 'arcade:result', slug: SLUG, text: `現場の森さん、とんで！\n${text}`, ...(image ? { image } : {}), ...(hash ? { hash } : {}) }, location.origin);
  } catch {
    /* ひとりで開いている */
  }
}

/* 紙 */
let back = null;
function sheet(html) {
  back = document.activeElement;
  $('paper').innerHTML = html;
  $('over').hidden = false;
  $('paper').querySelector('button')?.focus({ preventScroll: true });
}
function closeSheet() {
  $('over').hidden = true;
  back?.focus?.({ preventScroll: true });
}
function showList() {
  const upto = nextSpot();
  const all = SPOTS.every((_, i) => kept.asks[i]);
  sheet(`<h2>中継先</h2><div class="list">${SPOTS.map((p, i) => `<button data-i="${i}" ${all || kept.asks[i] || i === upto ? '' : 'disabled'}>${p.name}<small>${p.delay}秒おくれ${kept.asks[i] ? `・お願い${kept.asks[i]}回` : ''}</small></button>`).join('')}</div><button class="btn" data-close>とじる</button>`);
}
function showHelp() {
  sheet(`<h2>遊び方</h2><p>「インタビュー」は、質問の順をならべかえます。返事が1問おくれて聞こえても、話が合う順に。さいごの質問の返事は放送されません。</p><p>「とんで！ ふせて！」は、穴の前で「とんで」、低い看板の前で「ふせて」。声は決まった秒数だけおくれてとどき、取り消せません。</p><p>ぬかるみではゆっくり、犬がいるとはやく歩きます。踏切は、丸が緑のあいだだけ通れます。</p><button class="btn main" data-close>とじる</button>`);
}
$('over').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (b?.dataset.i) begin(Number(b.dataset.i));
  else if (b?.hasAttribute('data-close') || e.target === $('over')) closeSheet();
});
function home() {
  mode = 'off';
  talk.stop();
  app.dataset.screen = 'title';
  notes();
}
const talk = interviews({ app, kept, save, report: post, sheet, closeSheet, home });
function notes() {
  $('talkNote').textContent = talk.note();
  const i = nextSpot();
  const all = SPOTS.every((_, k) => kept.asks[k]);
  $('goNote').textContent = all ? `${SPOTS.length}か所、ぜんぶ中継ずみ` : `${i + 1}か所め・${SPOTS[i].name}`;
  $('liveNote').textContent = kept.best ? `いちばん長くて ${kept.best}m` : '3秒おくれで、どこまで';
}
function mute() {
  sound.on = !sound.on;
  for (const id of ['sound', 'titleSound']) $(id).setAttribute('aria-pressed', String(sound.on));
  $('titleSound').textContent = sound.on ? '音 入' : '音 切';
}
$('go').addEventListener('click', () => talk.begin());
$('goWalk').addEventListener('click', () => begin(nextSpot()));
$('goLive').addEventListener('click', () => begin(-1));
$('goList').addEventListener('click', showList);
$('goHelp').addEventListener('click', showHelp);
$('home').addEventListener('click', home);
$('sound').addEventListener('click', mute);
$('titleSound').addEventListener('click', mute);
addEventListener('keydown', (e) => {
  if (e.key === 'Escape') return !$('over').hidden ? closeSheet() : app.dataset.screen === 'talk' && talk.unhold() ? undefined : home();
  if (e.key === 'm' || e.key === 'M') return mute();
  if (app.dataset.screen === 'talk' && talk.waiting() && (e.key === 'Enter' || e.key === ' ')) {
    e.preventDefault();
    return talk.skip();
  }
  if (app.dataset.screen !== 'play' || !$('over').hidden) return;
  const onButton = document.activeElement?.closest?.('button');
  const k = { ArrowUp: 'jump', w: 'jump', ArrowDown: 'duck', s: 'duck', ArrowLeft: 'stop', ArrowRight: 'stop' }[e.key] ?? (!onButton && { ' ': 'jump', Enter: 'stop' }[e.key]);
  if (!k) return;
  e.preventDefault();
  if (e.repeat) return;
  if (mode === 'walk') send(k);
  else if ((mode === 'card' || (mode === 'done' && now - since > 0.8)) && (e.key === 'Enter' || e.key === ' ')) $('desk').querySelector('button')?.click();
});
addEventListener('resize', () => app.dataset.screen === 'play' && fit());
notes();
talk.arrived();
requestAnimationFrame(frame);
