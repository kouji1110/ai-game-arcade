import { GOODS, PAIRS, PEOPLE, byId } from './goods.js';
import { GIFT, broken, make, nameOf, open, pack, solve, unpack } from './logic.js';
import { STAGES } from './stages.js';
import { KINDS, MARKS, face, good, joined, rope, sack } from './draw.js';
import { play, sound } from './sound.js';

const $ = (id) => document.getElementById(id);
const SLUG = 'uri-nokori';
const app = $('app');
const Hand = window.FirstHand;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const yen = (g) => `${g.yen.toLocaleString('ja-JP')}円`;
const HEART = 'M12 21C3 14 2 10 2 7.500 2 4.500 4.300 3 6.800 3 9 3 11 4.200 12 6c1-1.800 3-3 5.200-3C19.700 3 22 4.500 22 7.500 22 10 21 14 12 21z';
const heart = (on) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${HEART}" fill="${on ? '#e0312b' : 'none'}" stroke="${on ? '#e0312b' : '#2a1512'}" stroke-width="2"/></svg>`;
const hearts = (n, want) => `<span class="hearts" role="img" aria-label="ハート${want}つのうち${Math.max(0, n)}つ">${Array.from({ length: Math.max(want, n) }, (_, i) => heart(i < n)).join('')}</span>`;
const markOf = (g) => (g.heavy ? 'heavy' : g.frail ? 'frail' : g.soft ? 'soft' : '');
const MARK_SAY = { heavy: '重い', frail: 'われもの', soft: 'やわらかい' };
const mark = (g) => (markOf(g) ? `<span class="mark ${markOf(g)}">${MARKS[markOf(g)]}</span>` : '');
/** すみのしるしの意味。品物を押したときに、言葉で出す */
const MARK_DOES = { heavy: '下の、われものをわります。', frail: '重いものの下に入れると、われます。', soft: '重いものと、われもののあいだに入れると、守ります。' };
/** この店に2つともあるそろい。同じ色と番号の札が、相手を教える */
const pairsHere = () => PAIRS.filter((p) => p.of.every((id) => stage.goods.includes(id)));
const pairNo = (id) => pairsHere().findIndex((p) => p.of.includes(id));
const mate = (id) => {
  const k = pairNo(id);
  return k < 0 ? '' : `<span class="mate m${k % 3}">そろい${pairsHere().length > 1 ? k + 1 : ''}</span>`;
};
/** いま来ている客が好きな種類にだけ、品物の右上にしるし。客の言葉の横にも、同じしるし */
const likeMark = (kind) => (KINDS[kind] && stage.who.some((w) => PEOPLE[w.id].like === kind) ? `<span class="kind k-${kind}">${KINDS[kind]}</span>` : '');
const label = (g) => `${g.name}、${yen(g)}${markOf(g) ? `、${MARK_SAY[markOf(g)]}` : ''}${pairNo(g.id) < 0 ? '' : '、そろい'}`;

/* ---- 記録 ---- */
const KEY = `${SLUG}:save`;
const save = (() => {
  let d = {};
  try {
    d = JSON.parse(localStorage.getItem(KEY)) ?? {};
  } catch { /* はじめから */ }
  const num = (v) => (Number.isInteger(v) && v > 0 ? v : 0);
  return { done: STAGES.map((_, i) => num(d.done?.[i])), more: num(d.more), mute: d.mute === true };
})();
const cleared = () => save.done.filter(Boolean).length;
const keep = () => {
  try {
    localStorage.setItem(KEY, JSON.stringify(save));
    if (cleared()) localStorage.setItem(`arcade:record:${SLUG}`, JSON.stringify({ label: cleared() === STAGES.length ? `${STAGES.length}組、ぜんぶ笑顔${save.more ? `・つぎつぎ ${save.more}組` : ''}` : `${cleared()}組めまで笑顔`, updatedAt: Date.now() }));
  } catch { /* 記録なしで遊べる */ }
};
sound.on = !save.mute;

/* ---- いまの1組 ---- */
let mode = { kind: 'stage', n: 0 };
let stage = STAGES[0];
let bags = [];
let sel = null; // 選んでいる品物の id
let tries = 0;
let hints = 0;
let marks = null; // 前にあけたときの、それぞれの出かた
let clue = '';
let token = 0; // 画面を移ったら、前の動きを止める

const shelfOf = () => stage.goods.filter((id) => !bags.some((b) => b.includes(id)));
const whereIs = (id) => { const w = bags.findIndex((b) => b.includes(id)); return w < 0 ? null : { w, i: bags[w].indexOf(id) }; };
const full = () => bags.every((b) => b.length === stage.size);
const firstTime = () => mode.kind === 'stage' && mode.n === 0 && !save.done[0];

function screen(name) {
  token++;
  Hand.hide();
  app.dataset.screen = name;
}
function start(m) {
  mode = m;
  if (m.kind === 'stage') stage = STAGES[m.n];
  else {
    // 種は、いま何組めか。同じ番号なら、だれにでも同じ客が来る
    const pool = Object.keys(PEOPLE);
    let s = null;
    for (let seed = 5000 + m.n * 31; !s; seed++) s = make(seed, { people: { pool, n: 3 }, size: 3, low: 0.004, high: 0.03 });
    stage = s;
  }
  bags = stage.who.map(() => []);
  sel = null;
  tries = 0;
  hints = 0;
  marks = null;
  clue = '';
  screen('play');
  draw();
}

const NEW = {
  ko: '子どもが来ました。<b>おもちゃ</b>は、どんなに高いものよりうれしい。',
  baa: 'おばあさんが来ました。<b>食べもの</b>は、どんなに高いものよりうれしい。食べもののあとだと、ほかはがっかり。',
  kane: 'お金持ちが来ました。高いものは見あきていて、<b>安いほどうれしい</b>。',
  cat: 'ねこが来ました。値段は読めません。<b>やわらかいもの</b>だけ、うれしい。',
  yaku: '厄年（やくどし）の人が来ました。<b>われもの</b>がわれていると、厄が落ちて、♥が2つ。',
  samui: '寒がりの人が来ました。<b>着るもの</b>が、いちばんうれしい。',
  engi: 'えんぎをかつぐ人が来ました。<b>えんぎもの</b>（まねきねこ、かがみもち、カレンダー、かぎ）が、いちばん。',
};
function talk() {
  if (clue) return clue;
  if (sel) {
    const g = byId[sel];
    const kind = { food: '食べもの', toy: 'おもちゃ', wear: '着るもの', tool: 'どうぐ', luck: 'えんぎもの' }[g.kind];
    const mates = PAIRS.filter((p) => p.of.includes(sel)).map((p) => p.of.find((o) => o !== sel)).filter((o) => stage.goods.includes(o));
    const does = MARK_DOES[markOf(g)];
    return `<span><b>${g.name}</b>　${yen(g)}・${kind}${markOf(g) ? `・<b>${MARK_SAY[markOf(g)]}</b>` : ''}${mates.length ? `<br><b>${mates.map((o) => byId[o].name).join('、')}</b>と、そろい。` : ''}${does ? `<br>${does}` : mates.length ? '' : '<br>入れる袋を押してください。'}</span>`;
  }
  if (marks) return `<span>${whatWentWrong()}</span>`;
  if (mode.kind === 'stage' && mode.n === 0) return '<span>客は<b>上から1つずつ</b>出します。<br>さっきより高いものが出ると、うれしい。</span>';
  if (mode.kind === 'stage' && mode.n === 1) return '<span>こんどは2人。品物を押して、つぎに<b>入れる袋</b>を押します。<br>上から1つずつ出て、<b>さっきより</b>高いとうれしい。<br><b>重いもの</b>を<b>われもの</b>より上に入れると、われます。</span>';
  if (mode.kind === 'stage' && mode.n === 2) return `<span>${NEW.ko}<br><b>そろいの2つ</b>は、同じ袋ならはなれていても♥が2つ。</span>`;
  if (mode.kind === 'stage') {
    const come = stage.who.find((w) => NEW[w.id] && !STAGES.slice(0, mode.n).some((s) => s.who.some((v) => v.id === w.id)));
    if (come) return `<span>${NEW[come.id]}</span>`;
  }
  return '<span>品物をぜんぶ、袋につめてください。</span>';
}
/** がっかりした最初の1つを、言葉で。値段だけでは分からないこと（好きなもの、お金持ち）があるので。 */
function whatWentWrong() {
  const w = marks.findIndex((m, i) => m.reduce((n, s) => n + s.gain, 0) < stage.who[i].want);
  const who = `<b>${PEOPLE[stage.who[w].id].name}</b>：`;
  const k = marks[w].findIndex((s) => s.gain < 0);
  if (PEOPLE[stage.who[w].id].smash && !marks[w].some((s) => s.why === 'smash')) return `${who}何もわれていません。<br>重いものの下にわれものを。`;
  if (k < 0) return `${who}♥が、足りません。${stage.who[w].want >= stage.size ? '<br>「そろい」の2つなら、♥が2つ。' : ''}`;
  const now = byId[marks[w][k].id].name;
  return marks[w][k].why === 'broken' ? `${who}${now}が、われていました。` : `${who}${byId[marks[w][k - 1].id].name}のあとに、<br>${now}でがっかり。`;
}
/** 客のひとこと。その人の好みで決まったときは、わけが分かるように言う。 */
function lineOf(steps, k, id) {
  const s = steps[k];
  const [g, was] = [byId[s.id], k && byId[steps[k - 1].id]];
  if (s.why === 'broken') return SMASH[k % 2];
  if (s.why === 'smash') return 'われてる！ 厄が落ちた！';
  if (id === 'cat') return CAT[s.why];
  if (s.why === 'pair') return s.pair.cry;
  if (s.why === 'same') return '同じくらい。';
  if (id === 'kane' && s.why === 'up') return `たった${yen(g)}！ めずらしい！`;
  if (id === 'kane' && s.why === 'down') return `${yen(g)}か。 高いのは見あきた。`;
  const like = { food: '食べもの', toy: 'おもちゃ', wear: '着るもの', luck: 'えんぎもの' }[PEOPLE[id].like];
  if (s.why === 'up' && g.kind === PEOPLE[id].like && steps[k - 1].why !== 'broken' && was.yen >= g.yen) return `${like}だ！ これがいい！`;
  if (s.why === 'down' && g.yen >= was.yen) return `${like}のほうが、 よかった。`;
  return g[s.why];
}
const SAID = { first: '', up: '♥', pair: '♥♥', down: '↓', same: '＝', broken: '↓', smash: '♥♥' };
function draw(fell) {
  $('where').textContent = mode.kind === 'stage' ? `${mode.n + 1}組め` : `つぎつぎ ${mode.n + 1}組め`;
  $('hint').hidden = mode.kind === 'stage' && mode.n < 2 && tries < 2;
  $('shop').innerHTML = stage.who.map((w, i) => {
    const bag = bags[i];
    const bad = new Set(broken(bag));
    const was = marks?.[i];
    const joy = was ? was.reduce((n, s) => n + s.gain, 0) : 0;
    const gap = stage.size - bag.length;
    const slots = Array.from({ length: stage.size }, (_, k) => {
      const id = bag[k - gap];
      if (!id) return `<button class="slot" data-w="${i}" data-empty aria-label="${PEOPLE[w.id].name}の袋、あいている所"></button>`;
      const g = byId[id];
      const s = was?.[k - gap];
      const said = s && SAID[s.why] ? `<span class="said${s.gain < 0 ? ' bad' : ''}">${SAID[s.why]}</span>` : '';
      return `<button class="slot has${sel === id ? ' pick' : ''}${fell === id ? ' drop' : ''}" data-w="${i}" data-id="${id}" aria-label="${PEOPLE[w.id].name}の袋、上から${k - gap + 1}つめ、${label(g)}${bad.has(k - gap) ? '、われている' : ''}"><span class="thing">${good(id, bad.has(k - gap))}<span class="price">${mate(id)}<span class="tag">${yen(g)}</span></span></span>${mark(g)}${likeMark(g.kind)}${said}</button>`;
    }).join('');
    return `<div class="col"><div class="cust"><i>${face(w.id, was ? (joy >= w.want ? 2 : -1) : 0)}</i><b>${PEOPLE[w.id].like ? `<span>${likeMark(PEOPLE[w.id].like)}${PEOPLE[w.id].wish}</span>` : PEOPLE[w.id].wish}</b>${hearts(joy, w.want)}</div><div class="bag${sel ? ' aim' : ''}${stage.size > 3 ? ' four' : ''}" data-bag="${i}"><div class="slots">${slots}</div><div class="face">${rope(bag.length ? (bad.size && !PEOPLE[w.id].smash ? -0.6 : 0.2) : 0)}</div></div></div>`;
  }).join('');
  const n = stage.goods.length;
  $('shelf').style.setProperty('--n', n <= 5 ? Math.max(n, 3) : Math.ceil(n / 2));
  $('shelf').innerHTML = stage.goods.map((id) => {
    if (whereIs(id)) return '<div class="ware gone"></div>';
    const g = byId[id];
    return `<button class="ware${sel === id ? ' pick' : ''}" data-id="${id}" aria-label="${label(g)}" aria-pressed="${sel === id}">${good(id)}${mate(id)}<span class="tag">${yen(g)}</span>${mark(g)}${likeMark(g.kind)}</button>`;
  }).join('');
  $('msg').innerHTML = talk();
  $('sell').disabled = !full();
  $('clear').disabled = bags.every((b) => !b.length);
  document.querySelectorAll('.sound').forEach((b) => b.setAttribute('aria-pressed', String(sound.on)));
  lead();
}
/** はじめての1組だけ、指が見せる。3つとも、押すと上から落ちる。いちばんいいものは底。 */
function lead() {
  Hand.hide();
  // 2組めから袋が2つ。押しただけでは入らないので、つぎは袋だと見せる
  if (mode.kind === 'stage' && mode.n === 1 && !save.done[1] && !tries && sel && bags.every((b) => !b.length)) return Hand.show({ at: () => document.querySelector('.bag[data-bag="0"]'), text: 'どちらかの袋へ' });
  if (!firstTime() || tries) return;
  if (full()) return Hand.show({ at: () => $('sell'), text: 'お客にわたす' });
  if (!bags[0].length) Hand.show({ at: () => document.querySelector('.ware[data-id="radio"]'), text: 'いいものは底へ',
    // 指は値札の下から。値段をかくさない
    y: 1.02, label: () => { const r = document.querySelector('.slots').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height * 0.8 }; } });
}

/* ---- 入れる・動かす ---- */
const take = (id) => { const at = whereIs(id); if (at) bags[at.w].splice(at.i, 1); };
function moved(id) {
  marks = null;
  clue = '';
  sel = null;
  const at = id && whereIs(id);
  play.put(id && byId[id].heavy);
  draw(at ? id : undefined);
  // 袋が1つの組は、押すとすぐ入る。しるしの意味は、入ったときに言う
  if (at && bags.length === 1 && markOf(byId[id])) $('msg').innerHTML = `<span><b>${byId[id].name}</b>は<b>${MARK_SAY[markOf(byId[id])]}</b>。<br>${MARK_DOES[markOf(byId[id])]}</span>`;
  if (at && broken(bags[at.w]).length) {
    play.crack();
    clue = `<span><b>みしっ。</b> ${broken(bags[at.w]).map((i) => byId[bags[at.w][i]].name).join('と')}がわれました。<br>${PEOPLE[stage.who[at.w].id].smash ? 'この人はそれを待っていました。' : '出せば、もとにもどります。'}</span>`;
    $('msg').innerHTML = clue;
    clue = '';
    document.querySelectorAll('.bag')[at.w].classList.add('crack');
  }
}
const stuffed = () => { $('msg').innerHTML = '<span>その袋はいっぱいです。品物を押すと、入れかわります。</span>'; };
/** 袋 w の、i 番めの所へ。いっぱいなら、そこにあるものと入れかえる。 */
function put(id, w, i = 0) {
  const from = whereIs(id);
  if (from?.w === w) {
    bags[w].splice(from.i, 1);
    bags[w].splice(Math.min(i, bags[w].length), 0, id);
  } else if (bags[w].length < stage.size) {
    take(id);
    bags[w].splice(Math.min(i, bags[w].length), 0, id);
  } else if (bags[w][i]) return swap(id, bags[w][i]);
  else return stuffed();
  moved(id);
}
function swap(a, b) {
  const [p, q] = [whereIs(a), whereIs(b)];
  if (p) bags[p.w][p.i] = b;
  if (q) bags[q.w][q.i] = a;
  moved(a);
}
function pressGood(id) {
  const at = whereIs(id);
  if (sel === id) {
    // もう1回押すと、袋の中のものは棚へ
    if (at) { take(id); return moved(); }
    sel = null;
    return draw();
  }
  if (sel && at) {
    const from = whereIs(sel);
    if (!from && bags[at.w].length < stage.size) return put(sel, at.w, 0);
    return swap(sel, id);
  }
  if (!at && bags.length === 1) return put(id, 0, 0);
  sel = id;
  play.pick();
  draw();
  document.querySelector(`[data-id="${id}"]`)?.focus({ preventScroll: true });
}
function pressBag(w) {
  if (sel) return put(sel, w, 0);
}

/* 押すか、なぞるか。8px 動いたら、なぞっている */
let drag = null;
$('play').addEventListener('pointerdown', (ev) => {
  const el = ev.target.closest('[data-id]');
  if (!el || ev.button) return;
  drag = { id: el.dataset.id, x: ev.clientX, y: ev.clientY, ghost: null, pointer: ev.pointerId };
});
addEventListener('pointermove', (ev) => {
  if (!drag || ev.pointerId !== drag.pointer) return;
  if (!drag.ghost) {
    if (Math.hypot(ev.clientX - drag.x, ev.clientY - drag.y) < 8) return;
    drag.ghost = Object.assign(document.createElement('div'), { id: 'ghost', innerHTML: good(drag.id) });
    document.body.append(drag.ghost);
    Hand.hide();
    play.pick();
  }
  drag.ghost.style.left = `${ev.clientX}px`;
  drag.ghost.style.top = `${ev.clientY}px`;
  document.querySelectorAll('.bag').forEach((b) => b.classList.toggle('aim', over(ev)?.bag === b));
});
const over = (ev) => {
  const el = document.elementFromPoint(ev.clientX, ev.clientY - 14);
  return { bag: el?.closest('.bag') ?? el?.closest('.col')?.querySelector('.bag'), shelf: el?.closest('#shelf, #foot, #msg') };
};
let dragged = 0;
function letGo(ev) {
  if (!drag || ev.pointerId !== drag.pointer) return;
  const d = drag;
  drag = null;
  if (!d.ghost) return;
  d.ghost.remove();
  dragged = performance.now();
  if (ev.type === 'pointercancel') return draw();
  const { bag, shelf } = over(ev);
  if (bag) {
    const w = Number(bag.dataset.bag);
    const list = [...bag.querySelectorAll('.slot')];
    const gap = stage.size - bags[w].length;
    let k = list.findIndex((s) => ev.clientY - 14 < s.getBoundingClientRect().bottom);
    if (k < 0) k = list.length - 1;
    return put(d.id, w, Math.max(0, k - gap));
  }
  if (shelf && whereIs(d.id)) { take(d.id); return moved(); }
  sel = null;
  draw();
}
addEventListener('pointerup', letGo);
addEventListener('pointercancel', letGo);
$('play').addEventListener('click', (ev) => {
  if (performance.now() - dragged < 60) return;
  const el = ev.target.closest('[data-id]');
  if (el) return pressGood(el.dataset.id);
  const bag = ev.target.closest('.bag') ?? ev.target.closest('.col')?.querySelector('.bag');
  if (bag) pressBag(Number(bag.dataset.bag));
});
$('clear').onclick = (ev) => { ev.stopPropagation(); bags = stage.who.map(() => []); moved(); };
$('hint').onclick = () => {
  const { one } = solve(stage);
  // 底から順に、1つずつ。もう合っている所は、とばす
  const all = [];
  for (let k = stage.size - 1; k >= 0; k--) one.forEach((b, w) => all.push([w, k, b[k]]));
  const left = all.filter(([w, k, id]) => bags[w][k - (stage.size - bags[w].length)] !== id);
  if (!left.length) clue = '<span>もうつめおわっています。店をあけましょう。</span>';
  else {
    const [w, k, id] = left[0];
    hints++;
    clue = `<span>たとえば、<b>${byId[id].name}</b>は、<br>${stage.who.length > 1 ? `${['左', stage.who.length > 2 ? 'まんなか' : '右', '右'][w]}の` : ''}<b>${PEOPLE[stage.who[w].id].name}</b>の袋の${k === stage.size - 1 ? 'いちばん底' : `上から${k + 1}つめ`}。</span>`;
  }
  sel = null;
  draw();
};

/* ---- あける ---- */
const wait = (ms, t) => new Promise((done) => {
  const id = setTimeout(end, ms);
  function end() { clearTimeout(id); $('show').onclick = null; if (t === token) done(); }
  $('show').onclick = end;
});
const STEP = {
  up: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21C3 14 2 10 2 7.500 2 4.500 4.300 3 6.800 3 9 3 11 4.200 12 6c1-1.800 3-3 5.200-3C19.700 3 22 4.500 22 7.500 22 10 21 14 12 21z" fill="#e0312b"/></svg>',
  down: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v15M5 12l7 8 7-8" fill="none" stroke="#2a1512" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
};
STEP.broken = STEP.down;
STEP.pair = STEP.up + STEP.up;
STEP.smash = STEP.pair;
STEP.same = '＝';
const CAT = { first: '（くんくん）', up: '（すりすりすり）', down: '（ぷい）', same: '（見ていない）' };
const SMASH = ['…われてる。', 'ガシャッて いった。'];
async function sell() {
  if (!full()) return;
  tries++;
  screen('show');
  const t = token;
  const shows = stage.who.map((w, i) => open(bags[i], w.id));
  const sums = shows.map((s) => s.reduce((n, x) => n + x.gain, 0));
  for (let w = 0; w < shows.length; w++) {
    const { id, want } = stage.who[w];
    let joy = 0;
    const paint = (steps, words, mood, jolt) => {
      $('show').innerHTML = `<div class="queue">${stage.who.map((v, k) => `<i class="${k === w ? 'now' : k < w ? 'done' : ''}">${face(v.id, k < w ? (sums[k] >= stage.who[k].want ? 2 : -2) : 0)}</i>`).join('')}</div>
      <div class="stage"><div class="big"><i>${face(id, mood)}</i><p class="word" role="status">${words.split(' ').map((v) => `<span>${v}</span>`).join(' ')}</p></div>${hearts(joy, want)}
      <div class="pulled">${steps.map((s, k) => `${k ? `<span class="step">${STEP[s.why] ?? ''}</span>` : ''}<span class="one${k === steps.length - 1 && jolt ? ' new' : ''}">${s.pair ? joined(s.pair) : good(s.id, s.why === 'broken' || s.why === 'smash')}<span class="tag">${yen(byId[s.id])}</span></span>`).join('')}</div></div>
      <div class="sack${jolt ? ' jolt' : ''}" style="align-self:center">${sack(joy > 0 ? 1 : steps.at(-1)?.gain < 0 ? -0.6 : 0.2)}</div>`;
    };
    paint([], id === 'cat' ? '（福袋を見ている）' : w ? 'わたしのは何かな。' : 'あけてもいい？', 0);
    await wait(tries > 1 ? 350 : 900, t);
    for (let k = 0; k < shows[w].length; k++) {
      const s = shows[w][k];
      joy += s.gain;
      play.bag();
      if (s.why === 'smash') { play.crack(); play.pair(); }
      else if (s.why === 'pair') play.pair();
      else if (s.why === 'up') play.up(joy);
      else if (s.why === 'first') play.first();
      else { play.down(); if (s.why === 'broken') play.crack(); }
      paint(shows[w].slice(0, k + 1), lineOf(shows[w], k, id), s.gain > 1 ? 2 : s.gain === 1 ? 2 : s.gain < 0 ? -2 : 0, true);
      await wait(tries > 1 ? 900 : 1500, t);
    }
    const ok = joy >= want;
    paint(shows[w], ok ? (id === 'cat' ? '（袋に入った）' : ['また来ます！', 'いい袋だった！', '来年も買う！'][w % 3]) : id === 'cat' ? '（帰った）' : 'うーん。', ok ? 2 : -1);
    await wait(tries > 1 ? 700 : ok ? 1000 : 1400, t);
  }
  finish(shows, sums);
}
/** 終わったあとの1行。袋の中身にふれるものは、本当にそうなったときだけ。 */
const END = ['いいものは底へ。この店の、ひみつです。', '石が売れたのは開店いらいです。', '', '', '', 'ねこはお代のかわりに毛を少し置いていきました。', '', '', '', 'ねこは常連になりました。', '', '棚はからっぽ。…と思ったら、奥から左の長ぐつが、もう1つ。', '厄年の人はわれたものをていねいに持って帰りました。', 'こわしてほめられたのは、店でも、はじめてです。'];
const after = () => {
  const of = (id) => bags[stage.who.findIndex((w) => w.id === id)] ?? [];
  if (of('kane').at(-1) === 'koyomi') return 'お金持ちはカレンダーにいちばん感動していました。';
  if (of('kane').includes('tawashi')) return 'お金持ちはたわしをハンカチにくるんで帰りました。';
  if (of('cat').includes('kuma')) return 'ねこはくまをくわえて帰りました。';
  if (of('ko').includes('ishi')) return '子どもは石に名前をつけました。';
  return (mode.kind === 'stage' && END[mode.n]) || '';
};
function finish(shows, sums) {
  const ok = stage.who.every((w, i) => sums[i] >= w.want);
  screen('show');
  const crowd = `<div class="crowd">${stage.who.map((w, i) => `<div>${face(w.id, sums[i] >= w.want ? 2 : -2)}<span>${sums[i] >= w.want ? '笑顔！' : sums[i] < 0 ? 'がっかりの ほうが多い' : `♥が、あと${w.want - sums[i]}つ`}</span></div>`).join('')}</div>`;
  if (!ok) {
    marks = shows;
    $('show').innerHTML = `<div class="end"><h2>もう少し！</h2>${crowd}<div class="row"><button class="btn big main" id="again">つめなおす</button></div></div>`;
    $('again').onclick = () => { screen('play'); draw(); };
    $('again').focus({ preventScroll: true });
    return;
  }
  play.win();
  const last = mode.kind === 'stage' && mode.n === STAGES.length - 1;
  const clean = tries === 1 && !hints;
  if (mode.kind === 'stage') {
    const best = save.done[mode.n];
    save.done[mode.n] = best ? Math.min(best, tries + hints) : tries + hints;
  } else save.more = Math.max(save.more, mode.n + 1);
  keep();
  const where = mode.kind === 'stage' ? `${mode.n + 1}組め` : `つぎつぎ ${mode.n + 1}組め`;
  const story = after();
  $('show').innerHTML = `<div class="end"><h2>${stage.who.length > 1 ? '全員、笑顔！' : '笑顔！'}</h2>${crowd}<p>${clean ? '1回で、できました。' : `${tries}回めで、できました。`}${story ? `<br>${story}` : ''}</p>
  <div class="row"><button class="btn big main" id="next">${last ? 'つぎつぎ来る' : 'つぎの客'}</button></div><div class="row"><button class="btn big white" id="toGift">だれかに送る</button><button class="btn big white" id="toTop">はじめの画面</button></div></div>`;
  $('next').onclick = () => start(mode.kind === 'stage' && !last ? { kind: 'stage', n: mode.n + 1 } : { kind: 'more', n: mode.kind === 'more' ? mode.n + 1 : save.more });
  $('toGift').onclick = gift;
  $('toTop').onclick = title;
  $('next').focus({ preventScroll: true });
  report(`「売れ残りで、福袋」${where}\n${clean ? '1回で' : `${tries}回めで`}、${stage.who.length > 1 ? `客${stage.who.length}人がみんな笑顔` : 'お客が笑顔'}\n${bags.map((b) => byId[b.at(-1)].name).join('・')}は底に入れました`);
}
/** 結果の絵: つめた袋と、笑った客。 */
async function report(text) {
  const t = token;
  let image;
  try {
    const c = Object.assign(document.createElement('canvas'), { width: 1280, height: 800 });
    const g = c.getContext('2d');
    g.fillStyle = '#a8dbe6';
    g.fillRect(0, 0, 1280, 800);
    g.fillStyle = '#7fbfce';
    g.fillRect(0, 600, 1280, 200);
    const put = async (svg, x, y, w, h) => {
      const img = new Image();
      img.src = `data:image/svg+xml,${encodeURIComponent(svg.replace('<svg ', `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" `))}`;
      await img.decode();
      g.drawImage(img, x, y, w, h);
    };
    const step = 1240 / bags.length;
    for (const [i, bag] of bags.entries()) {
      const mid = 20 + step * (i + 0.5);
      const h = 480 / bag.length;
      g.fillStyle = '#e0312b';
      g.fillRect(mid - 150, 250, 300, 530);
      g.fillStyle = '#fdeed3';
      g.fillRect(mid - 134, 264, 268, 500);
      await put(face(stage.who[i].id, 2), mid - 100, 34, 200, 217);
      for (const [k, id] of bag.entries()) await put(good(id), mid - Math.min(h, 200) / 2 + 6, 274 + h * k + 6, Math.min(h, 200) - 12, Math.min(h, 200) - 12);
    }
    image = c.toDataURL('image/jpeg', 0.86);
  } catch { /* 絵がなくても言葉は送る */ }
  if (t !== token) return;
  try {
    parent.postMessage({ type: 'arcade:result', slug: SLUG, text, ...(image ? { image } : {}) }, location.origin);
  } catch { /* サイトの外 */ }
}

/* ---- 1人に送る福袋 ---- */
const today = () => Math.floor((Date.now() + 9 * 3600e3) / 864e5) - Math.floor(Date.UTC(2026, 0, 1) / 864e5);
let present = [];
let giftSel = null;
const barOf = (name) => `<header class="bar"><button class="icon home" aria-label="はじめの画面へもどる">${document.querySelector('.home').innerHTML}</button><strong>${name}</strong></header>`;
function gift() {
  screen('gift');
  $('gift').innerHTML = `${barOf('福袋を送る')}<div id="giftBag"><div id="giftRow"></div>${rope(1)}</div><p id="giftName" role="status"></p><div id="giftShelf"></div><p id="giftSay" role="status"></p><input id="giftUrl" readonly aria-label="送るリンク" hidden /><div class="row"><button class="btn big" id="any">おまかせ</button><button class="btn big main" id="send">送る</button></div>`;
  $('any').onclick = () => {
    const rest = GOODS.map((g) => g.id);
    present = Array.from({ length: GIFT }, () => rest.splice(Math.floor(Math.random() * rest.length), 1)[0]);
    giftSel = null;
    play.put();
    drawGift();
  };
  $('send').onclick = send;
  drawGift();
}
function drawGift(said = '') {
  $('giftRow').innerHTML = Array.from({ length: GIFT }, (_, i) => {
    const id = present[i];
    const bad = id && broken(present).includes(i);
    return `<button class="${id ? 'has' : ''}${giftSel === i ? ' pick' : ''}" data-i="${i}" aria-label="${i + 1}つめに出る${id ? `、${byId[id].name}` : '、あいている'}"><small>${i + 1}つめ${i === GIFT - 1 ? '（底）' : ''}</small>${id ? good(id, bad) : ''}</button>`;
  }).join('');
  const done = present.length === GIFT;
  $('giftName').innerHTML = done ? `「${nameOf(present)}」` : `あと${GIFT - present.length}つ、えらんでください`;
  $('giftShelf').innerHTML = GOODS.map((g) => `<button data-id="${g.id}" aria-pressed="${present.includes(g.id)}" aria-label="${g.name}">${good(g.id)}</button>`).join('');
  $('giftSay').innerHTML = said || (done ? '<span>相手は、1つめから順に押して出します。<br>袋の中を2つ押すと、入れかわります。</span>' : '<span>店の売れ残りから、4つ。<br>ひとことは店が付けておきます。</span>');
  $('send').disabled = !done;
  $('giftUrl').hidden = true;
}
$('gift').addEventListener('click', (ev) => {
  const el = ev.target.closest('[data-id], [data-i]');
  if (!el) return;
  if (el.dataset.i !== undefined) {
    const i = Number(el.dataset.i);
    if (!present[i]) return;
    if (giftSel === null) giftSel = i;
    else if (giftSel === i) { present.splice(i, 1); giftSel = null; }
    else { [present[i], present[giftSel]] = [present[giftSel], present[i]]; giftSel = null; }
    play.pick();
    return drawGift(giftSel === null ? '' : `<span><b>${byId[present[giftSel]].name}</b>「${byId[present[giftSel]].pop}」<br>もう1回押すと、棚にもどります。</span>`);
  }
  const id = el.dataset.id;
  if (present.includes(id)) present = present.filter((x) => x !== id);
  else if (giftSel !== null) { present[giftSel] = id; giftSel = null; }
  else if (present.length < GIFT) present.push(id);
  else return drawGift('<span>4つ、入っています。袋の中を1つ押してから選ぶと、入れかわります。</span>');
  play.put(byId[id].heavy);
  drawGift(present.includes(id) ? `<span><b>${byId[id].name}</b>「${byId[id].pop}」</span>` : '');
});
async function send() {
  const url = `${new URL('../../games/uri-nokori/', location.href).href.replace(/[?#].*$/, '')}#${pack(present, today())}`;
  const text = '福袋をどうぞ。中身はあけるまで言えません。';
  $('giftUrl').value = url;
  $('giftUrl').hidden = false;
  try {
    if (matchMedia('(pointer: coarse)').matches && navigator.share) { await navigator.share({ text, url }); return; }
    await navigator.clipboard.writeText(`${text}\n${url}`);
    $('giftSay').innerHTML = '<span><b>リンクをコピーしました。</b><br>トークなどに貼って、送ってください。</span>';
  } catch (err) {
    if (err?.name === 'AbortError') return;
    $('giftUrl').focus();
    $('giftUrl').select();
    $('giftSay').innerHTML = '<span>下のリンクをコピーして、送ってください。</span>';
  }
}

/* ---- とどいた福袋 ---- */
let came = (() => {
  const here = unpack(location.hash);
  if (here) return here;
  try {
    return unpack(parent.location.hash);
  } catch {
    return null; // サイトの外
  }
})();
let uncover = () => {};
/** スマホのページでは「遊ぶ」を押すまでゲームが見えないので、ページの絵の所に、とどいた袋を出す。 */
async function onCover() {
  try {
    const cover = parent !== window && parent.document.getElementById('play-cover');
    const [img, note] = [cover?.querySelector('img'), cover?.querySelector('.play-cover-note')];
    if (!img || !note) return;
    const old = [img.src, img.srcset, note.textContent];
    const sources = [...cover.querySelectorAll('source')].map((s) => [s, s.srcset]);
    uncover = () => { [img.src, img.srcset, note.textContent] = old; for (const [s, v] of sources) s.srcset = v; };
    const words = `<svg xmlns="http://www.w3.org/2000/svg" width="900" height="1200" viewBox="0 0 300 400"><path d="M0 0h300v400H0z" fill="#a8dbe6"/><path d="M0 330h300v70H0z" fill="#7fbfce"/><g transform="translate(40 110) scale(1)">${sack(1)}</g><text x="150" y="48" font-size="25" font-weight="900" text-anchor="middle" font-family="'Hiragino Sans','Noto Sans JP',sans-serif" fill="#2a1512">福袋が、1つ</text><text x="150" y="82" font-size="25" font-weight="900" text-anchor="middle" font-family="'Hiragino Sans','Noto Sans JP',sans-serif" fill="#2a1512">とどいています</text></svg>`.replace('<svg viewBox', '<svg width="220" height="250" viewBox');
    for (const [s] of sources) s.srcset = '';
    img.srcset = '';
    img.src = `data:image/svg+xml,${encodeURIComponent(words)}`;
    note.textContent = 'あなたへの福袋をあけます';
  } catch { /* サイトの外で遊んでいるとき */ }
}
function got() {
  const { bag } = came;
  let k = -1;
  screen('got');
  const steps = open(bag, 'hito');
  const show = () => {
    const s = steps[k];
    const g = s && byId[s.id];
    const line = `<div class="line">${bag.slice(0, Math.max(0, k)).map((id, i) => `<i>${good(id, steps[i].why === 'broken')}</i>`).join('')}</div>`;
    if (k < 0) $('got').innerHTML = `<div class="mid"><h2>あなたに、<br>福袋がとどきました</h2><button class="sackbtn first" id="pull" aria-label="袋をあける">${sack(1)}</button></div>`;
    else if (k < bag.length) $('got').innerHTML = `${line}<div class="mid">${s.pair ? `<p class="cry">${s.pair.cry}</p>` : ''}<div class="bigger new">${s.pair ? joined(s.pair) : good(s.id, s.why === 'broken')}</div><div class="pop" role="status"><b>${g.name}</b><span>${s.why === 'broken' ? 'われています。つめた人に言ってください。' : g.pop}</span></div></div><button class="sackbtn" id="pull" aria-label="${k < bag.length - 1 ? 'つぎを出す' : '袋の名前を見る'}">${sack(k === bag.length - 1 ? -0.2 : 1)}</button>`;
    else {
      $('got').innerHTML = `<div class="mid"><h2>「${nameOf(bag)}」<br>でした</h2><div class="line">${bag.map((id, i) => `<i>${steps[i].pair ? joined(steps[i].pair) : good(id, steps[i].why === 'broken')}</i>`).join('')}</div><p>4つとも、店の売れ残りです。<br>つめたのは、あなたの知っている人。</p></div><div class="row"><button class="btn big main" id="back">お返しをつめる</button></div><div class="row" style="padding-top:8px"><button class="btn big white" id="solveIt">つめるパズルで遊ぶ</button></div>`;
      play.win();
      done();
      $('back').onclick = () => { present = []; gift(); };
      $('solveIt').onclick = () => start({ kind: 'stage', n: Math.min(cleared(), STAGES.length - 1) });
      return;
    }
    if (!calm) Hand.show({ at: () => (k < 0 ? $('pull') : null), text: '押してあける', y: 0.55, side: 'down' });
    if (k >= 0) Hand.hide();
    $('pull').onclick = () => {
      k++;
      play.bag();
      if (steps[k]) (steps[k].why === 'pair' ? play.pair() : steps[k].why === 'broken' ? play.crack() : play.up(k));
      show();
    };
  };
  show();
}
function done() {
  came = null;
  uncover();
  try {
    parent.history.replaceState(parent.history.state, '', parent.location.pathname);
  } catch { /* サイトの外 */ }
}

/* ---- はじめの画面・説明・一覧 ---- */
function title() {
  screen('title');
  const n = cleared();
  $('goName').textContent = n === STAGES.length ? 'つぎつぎ来る' : n ? 'つづきから' : 'はじめる';
  $('goNote').textContent = n === STAGES.length ? `${save.more}組めまで` : n ? `${save.done.findIndex((d) => !d) + 1}組め` : '';
  $('goMore').hidden = n < 5 || n === STAGES.length;
  $('goList').hidden = !n;
}
const more = () => start({ kind: 'more', n: save.more });
$('go').onclick = () => { const n = save.done.findIndex((d) => !d); if (n < 0) more(); else start({ kind: 'stage', n }); };
$('goMore').onclick = more;
$('goGift').onclick = gift;
$('sell').onclick = (ev) => { ev.stopPropagation(); sell(); };
let back = null;
function sheet(html) {
  back = document.activeElement;
  Hand.hide();
  $('card').innerHTML = html;
  $('sheet').hidden = false;
  $('card').querySelector('.close').onclick = shut;
  $('card').querySelector('.close').focus({ preventScroll: true });
}
function shut() {
  $('sheet').hidden = true;
  back?.focus?.({ preventScroll: true });
  if (app.dataset.screen === 'play') lead();
}
$('sheet').onclick = (ev) => { if (ev.target === $('sheet')) shut(); };
$('how').onclick = () => sheet(`<h2 id="cardTitle">遊び方</h2><ul><li>客は袋の<b>上から1つずつ</b>出します。</li><li><b>さっきより</b>うれしいものが出ると♥が1つ。さっきのほうがよければ、♥が1つへります。1つめは、くらべません。</li><li>何がうれしいかは、客の下に書いてあります。</li><li><b>そろいの2つ</b>（みかんとかがみもち、電池とラジオなど）はあとから出たほうで♥が2つ。</li><li><span class="key" style="color:#4d5663">${MARKS.heavy}</span>重いものの下の<span class="key" style="color:#1678a8">${MARKS.frail}</span>われものは、われます。あいだに<span class="key" style="color:#8c3f8f">${MARKS.soft}</span>やわらかいものがあれば、われません。われたもののあとは、何が出てもうれしい。</li><li>全員の♥がいっぱいになれば、笑顔。</li></ul><button class="btn big main close">とじる</button>`);
$('goList').onclick = () => {
  const upto = save.done.findIndex((d) => !d);
  sheet(`<h2 id="cardTitle">お客の一覧</h2><div class="list">${STAGES.map((_, i) => `<button data-n="${i}" class="${save.done[i] ? 'ok' : ''}"${upto >= 0 && i > upto ? ' disabled' : ''}>${i + 1}<small>${save.done[i] === 1 ? '1回で笑顔' : save.done[i] ? '笑顔' : ''}</small></button>`).join('')}</div><button class="btn big main close">とじる</button>`);
  $('card').querySelectorAll('[data-n]').forEach((b) => (b.onclick = () => { $('sheet').hidden = true; start({ kind: 'stage', n: Number(b.dataset.n) }); }));
};
document.addEventListener('click', (ev) => {
  if (ev.target.closest('.home')) return title();
  if (ev.target.closest('.sound')) {
    sound.on = !sound.on;
    save.mute = !sound.on;
    keep();
    draw();
    play.pick();
  }
});
addEventListener('keydown', (ev) => {
  if (ev.key === 'Escape') {
    if (!$('sheet').hidden) shut();
    else if (sel) { sel = null; draw(); }
  }
  if (['ArrowUp', 'ArrowDown', ' '].includes(ev.key)) { if (ev.key === ' ' && document.activeElement?.tagName === 'BUTTON') return; ev.preventDefault(); }
  if (app.dataset.screen === 'show' && [' ', 'Enter'].includes(ev.key) && $('show').onclick) { ev.preventDefault(); $('show').onclick(); }
});
title();
if (came) { onCover(); got(); }
