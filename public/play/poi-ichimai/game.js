import { said } from './diary.js';
import { BRUSH, INK, P, PAPER, RED, STAMP, SUMI, WATER, arrow, bowl, burst, canvasOf, cracks, fish, newSheet, newWater, outline, poi as drawPoi, poiShade, prepare, tag, water } from './draw.js';
import { KAMI, N, R, above, fishShare, fits, hint, isBig, kanji, note, open, scoop, seenBy, skin, step, stop, tip, uncle, weak } from './logic.js';
import { hush, sfx, sound } from './sound.js';

const $ = (id) => document.getElementById(id);
const SLUG = 'poi-ichimai';
const KEY = `${SLUG}:kami`;
const KIDS = new URLSearchParams(location.search).get('kodomo') === '1';
const app = $('app');
const cv = $('tub');
const cx = cv.getContext('2d');
const calm = matchMedia('(prefers-reduced-motion: reduce)');

/* ---- 記録 ---- */
const read = (k) => {
  try {
    return JSON.parse(localStorage.getItem(k));
  } catch {
    return null;
  }
};
const write = (k, v) => {
  try {
    localStorage.setItem(k, JSON.stringify(v));
  } catch {
    /* 記録なしで遊べる */
  }
};
const num = (v) => (Number.isFinite(v) && v > 0 ? Math.floor(v) : 0);
const save = (() => {
  const d = read(KEY) ?? {};
  return { best: num(d.best), plays: num(d.plays), wet: d.wet === true, red: num(d.red), rim: d.rim === true, big: d.big === true, kami: KAMI[d.kami] ? d.kami : 'washi', others: Object.fromEntries(Object.keys(KAMI).filter((k) => k !== 'washi').map((k) => [k, num(d.others?.[k])])) };
})();
const before = read(`${SLUG}:v1`) ?? {}; // 前の「ポイ一枚」（点をあつめるゲーム）の記録。消さない
function keep() {
  if (KIDS) return;
  write(KEY, save);
  if (save.best) write(`arcade:record:${SLUG}`, { label: `紙1枚で ${save.best}匹`, updatedAt: Date.now() });
}
sound.on = KIDS || (read(`${SLUG}:muted`) ?? before.muted) !== true;

/* ---- 紙の種類 ---- */
const ABOUT = { washi: '水はじわじわ広がる', shinbun: '水はたてに走る。次は横どなりへ', monaka: 'にじまないけれど、まん中からふやける', mushi: 'はじめから穴がある', tissue: 'やぶれると、下からもう1枚' };
const bestOf = (k) => (k === 'washi' ? save.best : save.others[k]);
/** 5つの紙。1枚使い終わった人にだけ見せる（はじめての人は、ふつうの紙から） */
const kamis = () => `<div class="kamis" role="group" aria-label="紙をえらぶ">${Object.entries(KAMI)
  .map(([k, o]) => `<button data-kami="${k}" aria-pressed="${k === save.kami}"><i class="kami-${k}" aria-hidden="true"></i><b>${o.name}</b><small>${bestOf(k) ? `${bestOf(k)}匹` : 'まだ'}</small></button>`)
  .join('')}</div><p class="kami-say">${ABOUT[save.kami]}</p>`;
function choose(k) {
  save.kami = k;
  keep();
  sfx.tick();
  for (const b of document.querySelectorAll('[data-kami]')) b.setAttribute('aria-pressed', String(b.dataset.kami === k));
  for (const p of document.querySelectorAll('.kami-say')) p.textContent = ABOUT[k];
}

/* ---- いまの1枚 ---- */
let g = open(1, { kids: KIDS });
let sheet = null;
let clock = 0;
let mode = 'title'; // title | play | end
let V = {};
let on = []; // いま紙の上にいる金魚
let spot = null;
let stopping = false;
function shut(v) {
  stopping = v;
  $('stop').hidden = !v;
  app.classList.toggle('stopping', v);
}
let goal = null; // のらない金魚がのる所 { f, x, y, t }
let want = 0; // はなしたとき、まだ手が空いていなければ、少し待ってすくう
let flies = [];
let rings = [];
let drops = [];
let words = [];
let chunks = [];
let shown = 0; // おわんに入った数
let quake = 0;
let freeze = 0; // やぶれた瞬間、ひと息だけ止める
let punch = null;
let closing = 0;
let ended = null;
let endU = 0;
let touch = matchMedia('(hover: none)').matches;
let tell = { text: '', t: 0 };

const sea = newWater();
const rand = (a, b) => a + Math.random() * (b - a);
const ease = (u) => 1 - (1 - u) ** 3;

function layout() {
  const vw = innerWidth;
  const vh = innerHeight;
  const px = Math.min(2, devicePixelRatio || 1);
  cv.width = Math.round(vw * px);
  cv.height = Math.round(vh * px);
  const wide = vw > vh * 1.05;
  const s = wide ? vh / (vh < 480 ? 326 : 400) : Math.min(vw / 326, vh / 480);
  V = { vw, vh, px, wide, s: s * px, w: vw / s, h: vh / s };
  app.classList.toggle('side', wide);
  // おわんは、数の札の左
  const box = $('count').getBoundingClientRect();
  const r = KIDS ? 38 : vh < 480 ? 24 : 30;
  if (box.width) V.bowl = { x: (box.left - 7 - r) / s, y: (box.top + box.height / 2) / s, r: r / s };
}
function begin(seed = Math.floor(Math.random() * 1e6) + 1) {
  const kami = KIDS ? 'washi' : save.kami;
  app.dataset.screen = 'play';
  app.classList.remove('done');
  $('end').hidden = true;
  mode = 'play';
  shown = 0;
  hud();
  layout();
  g = open(seed, { w: V.w, h: V.h, kids: KIDS, kami, top: KIDS || V.wide ? 8 : 62 / (V.s / V.px) });
  if (KIDS) for (const f of g.fish) f.size *= 1.12;
  sheet = newSheet(g.paper);
  flies = [];
  rings = [];
  drops = [];
  words = [];
  chunks = [];
  on = [];
  goal = null;
  nudge = null;
  want = quake = closing = endU = freeze = 0;
  punch = null;
  ended = null;
  tell = { text: '', t: 0 };
  fuyake = 0;
  if (kami !== 'washi' && !bestOf(kami)) say(`${ABOUT[kami]}`, 3.5, 0.4);
  shut(false);
}
function hud() {
  $('n').textContent = shown;
}
addEventListener('resize', () => {
  if (mode === 'title') return;
  const { w, h } = V;
  layout();
  g.w = V.w;
  g.h = V.h;
  const move = (o, a, b) => {
    o[a] *= V.w / w;
    o[b] *= V.h / h;
  };
  move(g.poi, 'x', 'y');
  move(g.poi, 'tx', 'ty');
  for (const f of g.fish) move(f, 'x', 'y');
  if (ended) place();
});

/* ---- 起きたこと ---- */
const say = (text, sec = 3, delay = 0) => (tell = { text, t: sec + delay, sec });
function pop(x, y, text, size, color = INK, life = 1, delay = 0) {
  words.push({ x, y, text, size, color, life, t: -delay, tilt: rand(-0.12, 0.12) });
}
function splash(x, y, n, power) {
  for (let i = 0; i < n; i++) {
    const a = rand(0, 6.28);
    const v = rand(0.4, 1) * power;
    drops.push({ x: x + Math.cos(a) * 60 * Math.random(), y: y + Math.sin(a) * 60 * Math.random(), vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, t: 0, life: rand(0.35, 0.7), r: rand(1.4, 3.6), c: '#e9f8ff' });
  }
}
function hear(e) {
  const p = g.poi;
  if (e.k === 'scoop') {
    sfx.lift(e.n);
    rings.push({ x: p.x, y: p.y, r: R * 0.92, to: R * 1.7, t: 0, life: 0.9 });
    rings.push({ x: p.x, y: p.y, r: R * 0.7, to: R * 1.35, t: -0.12, life: 0.8 });
    splash(p.x, p.y, 8 + e.n * 5, 190);
    if (e.n > 1) {
      pop(p.x, p.y - R - 26, `${e.n > 9 ? e.n : '零一二三四五六七八九'[e.n]}匹いっぺん！`, 27, INK, 1.4);
      sfx.many(e.n);
    }
  } else if (e.k === 'on') {
    sfx.flop(e.f.size * 100 > 90);
    sheet.print(e.f, e.f.ox, e.f.oy, KIDS ? STAMP[e.f.kind] : SUMI);
    if (!KIDS) sheet.all();
    if (KIDS) return;
    if (e.rim && !save.rim) {
      save.rim = true;
      keep();
      say('わくにかかった金魚はわくがささえる。\n紙が長もちする', 3, 0.5);
    } else if (e.tight) pop(e.f.x, e.f.y - 34, 'ぎりぎり', 23, INK, 1);
    if (isBig(e.f.kind) && !save.big) {
      save.big = true;
      keep();
      say('大きい金魚は紙をたくさん使う', 2.6, 0.7);
    }
  } else if (e.k === 'creak') {
    sfx.creak();
    pop(p.x, p.y - R - 24, 'みしっ……', 26, INK, 0.6);
  } else if (e.k === 'tear') {
    sfx.tear();
    navigator.vibrate?.([30, 40, 70]);
    quake = 1.3;
    freeze = 0.14;
    punch = { x: e.f.x, y: e.f.y, t: 0 };
    if (e.fell.length > 20) {
      chunks.push(cutOut(e.fell));
      sfx.fall();
    }
    sheet.all();
    pop(p.x, p.y - R - 24, g.paper.bare && !e.cells.some((i) => g.paper.hole[i]) ? 'ぺろっ' : 'びりっ', 52, RED, 1.5, 0.12);
    // ちぎれた紙
    for (let i = 0; i < 26; i++) {
      const a = rand(0, 6.28);
      const v = rand(40, 170);
      drops.push({ x: e.f.x + Math.cos(a) * 22, y: e.f.y + Math.sin(a) * 14, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 70, t: 0, life: rand(0.7, 1.3), r: rand(3, 8), c: i % 3 ? PAPER : '#d3e9ee', scrap: rand(0, 6) });
    }
    // 1回めは、しぶき。2回めは、たるみ。どちらも、いま目の前で起きたこと
    say(WHY[e.f.why] + ((g.paper.bare ? ['', '\n上の1枚がはがれて、下の紙が出た', '\n白い所は、下のかわいた紙'] : ['', '\nしぶきで、まわりもぬれた', '\n穴のぶん、紙ぜんぶがたるんだ'])[g.lost] ?? ''), 2.8, 1.1);
  } else if (e.k === 'peel') {
    say('もう、のる所がない\nわざとやぶれば、下の紙が出る', 4);
  } else if (e.k === 'leap') {
    const q = g.got.find((o) => o.look === e.f.look) ?? { kind: e.f.kind };
    flies.push({ f: { ...e.f }, q, x: e.f.x, y: e.f.y, t: 0 });
    if (KIDS) sheet.all();
  } else if (e.k === 'over') {
    closing = KIDS ? 1.1 : 1.7;
    if (!KIDS) say(e.by === 'self' ? 'この紙はここまで' : 'のせられる所がもうない', 3);
  }
}
/** やぶれたわけ。計算で、いちばん多くかかっていたもの。 */
let asked = -9; // 「もう1回押すと」を出したとき
let fuyake = 0; // もなかのふやけをどこまで知らせたか
const WHY = { fuyake: 'もなかがふやけて、もうささえられない', ato: 'あとの上はもう弱い', mizu: '水のにじんだ所も、もう弱い', ana: '穴のふちは、ささえがない' };
/** 枠から切りはなされて落ちる紙を、いまの絵から切りとる。 */
function cutOut(cells) {
  const c = canvasOf(P, P);
  const q = c.getContext('2d');
  const k = P / N;
  q.fillStyle = '#000';
  for (const i of cells) q.fillRect((i % N) * k - 0.5, Math.floor(i / N) * k - 0.5, k + 1, k + 1);
  q.globalCompositeOperation = 'source-in';
  q.drawImage(sheet.full, 0, 0);
  return { c, x: g.poi.x, y: g.poi.y, t: 0, a: rand(-0.4, 0.4) };
}
const drain = () => {
  for (const e of g.events.splice(0)) hear(e);
};

/* ---- 手 ---- */
const ready = () => mode === 'play' && !g.over && $('sheet').hidden;
let hand = null; // { id, x, y, px, py, moved }
let dragged = false; // 1回でも、指をすべらせて紙を動かした
let nudge = null; // 金魚を押しただけの人に動かし方を絵で見せる { f, t }
const unit = () => V.px / V.s;
cv.addEventListener('pointerdown', (e) => {
  sfx.wake();
  if (!ready()) return;
  touch = e.pointerType !== 'mouse';
  if (KIDS) {
    if (hand) return;
    hand = { id: e.pointerId };
    g.poi.tx = e.clientX * unit();
    g.poi.ty = e.clientY * unit();
  } else if (!touch) return void (want = 0.35);
  else if (!hand) hand = { id: e.pointerId, x: e.clientX, y: e.clientY, px: g.poi.tx, py: g.poi.ty };
  try {
    cv.setPointerCapture(e.pointerId);
  } catch {
    /* なくても遊べる */
  }
});
addEventListener('pointermove', (e) => {
  if (!ready()) return;
  if (KIDS) {
    if (hand?.id !== e.pointerId) return;
    g.poi.tx = e.clientX * unit();
    g.poi.ty = e.clientY * unit();
  } else if (e.pointerType === 'mouse') {
    touch = false;
    aim(e.clientX * unit(), e.clientY * unit());
  } else if (hand?.id === e.pointerId) {
    if (Math.hypot(e.clientX - hand.x, e.clientY - hand.y) > 12) {
      hand.moved = dragged = true;
      nudge = null;
    }
    aim(hand.px + (e.clientX - hand.x) * unit() * 1.5, hand.py + (e.clientY - hand.y) * unit() * 1.5);
  }
});
/** 紙は、画面の外へ出さない（まん中が、いつも見えている）。 */
function aim(x, y) {
  const m = touch ? 46 : 0;
  g.poi.tx = Math.max(m, Math.min(g.w - m, x));
  g.poi.ty = Math.max(touch && !V.wide ? g.top + 62 : m, Math.min(g.h - m, y));
}
/** すくったあと、指がはなれていれば、紙ぜんたいが見える所へもどす。 */
function rest() {
  if (hand || !touch || KIDS || !g.scoops.length || g.poi.busy > 0 || g.over) return;
  const m = R + 14;
  g.poi.tx = Math.max(Math.min(m, g.w / 2), Math.min(Math.max(g.w - m, g.w / 2), g.poi.tx));
  g.poi.ty = Math.max(V.wide ? m : g.top + m, Math.min(g.h - m - (V.wide ? 0 : 40), g.poi.ty));
}
function release(e) {
  if (hand?.id !== e.pointerId) return;
  const h = hand;
  hand = null;
  if (e.type !== 'pointerup' || !ready()) return;
  if (!KIDS && !h.moved && pressedOnly(e.clientX * unit(), e.clientY * unit())) return;
  want = 0.4;
}
/**
 * 指を動かさずに、はなした。紙に何ものっていないか、はなれた金魚を押しただけ（まだ1回も動かしていない人）なら、
 * すくわずに、動かし方を見せる。紙の上の金魚を、そのばで押してすくうのは、今までどおり。
 */
function pressedOnly(x, y) {
  const p = g.poi;
  const gap = (f, qx, qy) => Math.hypot(f.x - qx, f.y - qy);
  const swim = g.fish.filter((f) => f.state === 'swim');
  const touched = swim.filter((f) => gap(f, x, y) < 48 && gap(f, p.x, p.y) > R + 16).sort((a, b) => gap(a, x, y) - gap(b, x, y))[0];
  if (above(g).length && (dragged || !touched)) return false;
  const f = touched ?? swim.sort((a, b) => gap(a, p.x, p.y) - gap(b, p.x, p.y))[0];
  if (!f) return false;
  nudge = { f, t: 0 };
  say('指をすべらせると、紙が動く。\n金魚の下へ動かしてはなす', 3.2);
  return true;
}
addEventListener('pointerup', release);
addEventListener('pointercancel', release);
const keys = new Set();
const ARROWS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
const onButton = () => document.activeElement?.tagName === 'BUTTON';
addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !KIDS) {
    if (!$('sheet').hidden) $('sheet').hidden = true;
    else if (mode !== 'title') $('home').click();
    return;
  }
  if ((e.key === 'm' || e.key === 'M') && !KIDS) return toggleSound();
  if (ARROWS[e.key]) {
    if (mode === 'play') e.preventDefault();
    keys.add(e.key);
    touch = false;
  }
  if (e.key !== ' ' && e.key !== 'Enter' && !(KIDS && e.key.length === 1)) return;
  if (KIDS && mode === 'end') return void begin();
  if (onButton() || mode !== 'play') return;
  e.preventDefault();
  if (!e.repeat && ready()) want = 0.35;
});
addEventListener('keyup', (e) => keys.delete(e.key));
addEventListener('blur', () => {
  keys.clear();
  hand = null;
});

/* ---- 1コマ ---- */
let prev = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - prev) / 1000 || 0);
  prev = now;
  if (mode === 'title') return void prepare();
  run(dt);
  paint(cx);
}
function run(dt) {
  if (freeze > 0) {
    freeze -= dt;
    dt *= 0.05;
  }
  clock += dt;
  if (!$('sheet').hidden) return;
  if (mode === 'play') {
    for (const k of keys) aim(g.poi.tx + ARROWS[k][0] * 210 * dt, g.poi.ty + ARROWS[k][1] * 210 * dt);
    step(g, dt);
    if (want > 0) {
      want -= dt;
      const near = Math.abs(g.poi.x - g.poi.tx) + Math.abs(g.poi.y - g.poi.ty) < 14;
      if (g.poi.busy <= 0 && (near || !KIDS || want <= 0)) {
        want = 0;
        scoop(g);
      } else if (KIDS && want <= 0) want = 0.05;
    }
    drain();
    if (g.paper.soft > [0.08, 0.17, 9][fuyake]) say(['ふやけてきた。\nまん中はもうすぐのらなくなる', 'まん中はもうのらない。\nわくにしっぽをかければ、まだのる'][fuyake++], 3.4);
    on = g.over || g.poi.busy > 0.2 ? [] : above(g);
    note(g, on);
    rest();
    spot = hint(g);
    const bad = on.find((q) => !q.ok);
    if (!bad || KIDS) goal = null;
    else if (goal?.f !== bad.f || clock - goal.t > 0.3) {
      const at = fits(g, bad.f);
      goal = { f: bad.f, x: at?.x, y: at?.y, t: clock };
    }
    // 一度出したら、その1匹がのるまで、引っこめない
    if (spot && !stopping) shut(true);
    else if (stopping && (g.over || g.t - g.last < 8)) shut(false);
    if (closing > 0 && (closing -= dt) <= 0) finish();
  } else if (mode === 'end') {
    endU = Math.min(1, endU + dt / 0.75);
    step(g, dt);
    g.events.length = 0;
  }
  sheet.tick();
  quake = Math.max(0, quake - dt * 2.6);
  for (const f of g.fish) if (f.state === 'creak') quake = Math.max(quake, 0.5 - f.t * 0.6);
  if (punch && (punch.t += dt) > 0.7) punch = null;
  if (nudge && (nudge.t += dt) > 3.2) nudge = null;
  for (const l of [rings, drops, words, chunks]) for (const q of l) q.t += dt;
  rings = rings.filter((q) => q.t < q.life);
  drops = drops.filter((q) => q.t < q.life);
  words = words.filter((q) => q.t < q.life);
  chunks = chunks.filter((q) => q.t < 1.5);
  for (const q of drops) {
    q.x += q.vx * dt;
    q.y += q.vy * dt;
    q.vy += 260 * dt;
  }
  for (const q of flies) {
    q.t += dt / 0.5;
    if (q.t < 1) continue;
    shown++;
    hud();
    sfx.plop(shown);
    $('count').classList.remove('hop');
    void $('count').offsetWidth;
    $('count').classList.add('hop');
    q.done = true;
  }
  flies = flies.filter((q) => !q.done);
  tell.t -= dt;
  teach();
}
const WEAK = 'ぬれた所に、もう1匹はのらない。\nいますくうと、やぶれる';
/** 下の1行。はじめての人にだけ、いま起きたことを短く。 */
function teach() {
  if (KIDS) return;
  // 弱い所から紙をどけたら、「やぶれる」の注意は引っこめる
  if (tell.text === WEAK && !on.some((q) => !q.ok)) tell.t = Math.min(tell.t, 0.4);
  let text = tell.t > 0 && tell.t <= tell.sec && mode === 'play' ? tell.text : '';
  if (!text && mode === 'play' && !g.over) {
    if (!g.scoops.length && save.plays < 3) text = touch ? 'おしたまま、紙を金魚の下へ。\nはなすと、すくう' : '紙を金魚の下へ動かして、\nクリックですくう';
    else if (g.got.length === 1 && !save.wet) text = '金魚の形に紙がぬれた。\n次はかわいた所へ';
    else if (g.got.length > 1 && !save.wet) {
      save.wet = true;
      keep();
    } else if (save.red < 2 && on.some((q) => !q.ok)) {
      save.red++;
      keep();
      say(WEAK, 3);
    } else if (spot) text = 'まだ点線の所にのる';
  }
  const box = $('say');
  const p = g.poi;
  // ポイに重ねない: いつも、紙のない側へ
  // 動かし方を見せているあいだは、行き先の金魚にも重ねない
  const q = nudge ? nudge.f : p;
  const u = V.wide ? q.x / V.w : q.y / V.h;
  if (box.textContent !== text || Math.abs(u - 0.5) > 0.1) box.className = V.wide ? (u < 0.5 ? 'right' : 'left') : u < 0.5 ? 'down' : 'up';
  if (box.textContent !== text) box.textContent = text;
}

/* ---- かく ---- */
function paint(c) {
  const s = V.s;
  const jolt = calm.matches ? 0 : quake * 5;
  const net = sea(V.w, V.h, calm.matches ? 0 : clock);
  c.setTransform(s, 0, 0, s, 0, 0);
  c.drawImage(net, 0, 0, V.w, V.h);
  c.setTransform(s, 0, 0, s, Math.sin(clock * 90) * jolt * V.px, Math.cos(clock * 77) * jolt * V.px);
  if (punch && !calm.matches) {
    // やぶれた所へ、ぐっと寄る
    const k = 1 + 0.1 * Math.sin(Math.min(1, punch.t / 0.7) * Math.PI) * (punch.t < 0.35 ? 1 : 0.9);
    c.translate(punch.x, punch.y);
    c.scale(k, k);
    c.translate(-punch.x, -punch.y);
  }
  const p = g.poi;
  const swim = g.fish.filter((f) => f.state === 'swim');
  const skins = new Map(g.fish.map((f) => [f, skin(f)]));
  // 舟の底の影
  c.fillStyle = 'rgba(10,74,110,0.3)';
  for (const f of swim) {
    c.save();
    c.translate(9, 13);
    outline(c, skins.get(f));
    c.fill();
    c.restore();
  }
  const mine = mode !== 'end';
  if (mine) {
    poiShade(c, sheet, p.x, p.y, p.lift);
    const front = p.lift > 0.3;
    if (!front) {
      drawPoi(c, sheet, p.x, p.y, p.lift, { net, w: V.w, h: V.h });
      onPaper(c, skins);
    }
    for (const f of swim) fish(c, f, { s: skins.get(f) });
    if (!front && !KIDS) onWet(c);
    if (on.length && !front) tag(c, Math.max(52, Math.min(V.w - 52, p.x)), p.y - R - 13 < 70 * unit() ? p.y + 2 * R + 40 : p.y, on.length, on.some((q) => !q.ok), Math.sin(clock * 9));
    if (front) drawPoi(c, sheet, p.x, p.y, p.lift, { net, w: V.w, h: V.h });
    for (const q of chunks) {
      const u = q.t / 1.5;
      c.save();
      c.globalAlpha = 0.9 * (1 - u) ** 0.7;
      c.translate(q.x + u * 26, q.y + 14 + u * 60);
      c.rotate(q.a * u);
      c.scale(1 - u * 0.12, 1 - u * 0.12);
      c.drawImage(q.c, -R, -R, 2 * R, 2 * R);
      c.restore();
    }
    for (const f of g.fish) {
      if (f.state === 'swim') continue;
      if (f.state === 'creak') cracks(c, f, 1 - f.t / 0.62);
      const hop = Math.abs(Math.sin(f.phase * 0.62)) * 5 + 3;
      c.save();
      c.fillStyle = 'rgba(10,54,84,0.22)';
      c.translate(4, 5 + hop * 0.5);
      outline(c, skins.get(f));
      c.fill();
      c.restore();
      c.save();
      c.translate(0, -hop);
      fish(c, f, { s: skins.get(f) });
      c.restore();
    }
  } else for (const f of swim) fish(c, f, { s: skins.get(f) });
  for (const q of rings) {
    if (q.t < 0) continue;
    const u = q.t / q.life;
    c.strokeStyle = `rgba(222,246,255,${(1 - u) * 0.8})`;
    c.lineWidth = 3.4 * (1 - u) + 0.6;
    const r = q.r + (q.to - q.r) * ease(u);
    for (let i = 0; i < 7; i++) {
      const a = i * 0.9 + q.x;
      c.beginPath();
      c.arc(q.x, q.y, r + (i % 3) * 3.5, a, a + 0.34 + (i % 3) * 0.16);
      c.stroke();
    }
  }
  for (const q of drops) {
    const u = q.t / q.life;
    c.fillStyle = q.c;
    c.globalAlpha = 1 - u * u;
    c.beginPath();
    if (q.scrap === undefined) c.arc(q.x, q.y, q.r * (1 - u * 0.4), 0, 7);
    else for (let i = 0; i < 5; i++) c.lineTo(q.x + Math.cos(q.scrap + i * 1.26 + u * 4) * q.r * (i % 2 ? 1.5 : 0.8), q.y + Math.sin(q.scrap + i * 1.26 + u * 4) * q.r);
    c.fill();
  }
  c.globalAlpha = 1;
  c.setTransform(s, 0, 0, s, 0, 0);
  if (mode === 'end') last(c);
  else if (V.bowl) bowl(c, V.bowl.x, V.bowl.y, V.bowl.r, g.got.slice(0, shown), clock);
  if (V.bowl)
    for (const q of flies) {
      const u = Math.min(1, q.t);
      const x = q.x + (V.bowl.x - q.x) * u;
      const y = q.y + (V.bowl.y - q.y) * u - Math.sin(u * Math.PI) * 46;
      const k = 1 + Math.sin(u * Math.PI) * 0.25 - u * 0.62;
      c.save();
      c.translate(x, y);
      c.scale(k, k);
      fish(c, { ...q.f, x: 0, y: 0, a: q.f.a + u * 5, wag: 0.2, bend: 0.3, phase: clock * 22 });
      c.restore();
    }
  if (mode === 'play' && nudge) slide(c);
  else if (mode === 'play' && !g.scoops.length && !hand) {
    if (KIDS) poke(c);
    else if (!save.plays) lead(c);
  }
  for (const q of words) {
    if (q.t < 0) continue;
    const u = q.t / q.life;
    const k = u < 0.12 ? 0.6 + (u / 0.12) * 0.55 : u < 0.22 ? 1.15 - ((u - 0.12) / 0.1) * 0.15 : 1;
    const half = (q.text.length * q.size) / 2;
    c.save();
    c.globalAlpha = u > 0.75 ? (1 - u) * 4 : 1;
    word(c, Math.max(half + 4, Math.min(V.w - half - 4, q.x)), Math.max(74, q.y - u * 12), q.text, q.size * k, q.color, q.tilt);
    c.restore();
  }
}
/** 墨の字。白いふちつき。 */
function word(c, x, y, text, size, color, tilt) {
  c.save();
  c.translate(x, y);
  c.rotate(tilt);
  c.font = `400 ${size}px ${BRUSH}`;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.lineJoin = 'round';
  c.lineWidth = size * 0.3;
  c.strokeStyle = PAPER;
  c.strokeText(text, 0, 0);
  c.fillStyle = color;
  c.fillText(text, 0, 0);
  c.restore();
}
/** 紙の上を泳ぐ金魚の影。ぬれた所にかかっているのは、赤くふちどる。 */
function onPaper(c, skins) {
  const p = g.poi;
  c.save();
  c.beginPath();
  c.arc(p.x, p.y, R, 0, 7);
  c.clip();
  c.fillStyle = 'rgba(26,60,84,0.2)';
  for (const q of on) {
    c.save();
    c.translate(3, 4.5);
    outline(c, skins.get(q.f));
    c.fill();
    c.restore();
  }
  c.restore();
  c.lineJoin = 'round';
  if (goal?.x !== undefined && g.fish.includes(goal.f)) {
    // この金魚が、ここに来れば、のる
    const at = skin({ ...goal.f, x: p.x + goal.x, y: p.y + goal.y });
    c.setLineDash([6, 5]);
    c.lineDashOffset = -clock * 14;
    for (const [w, color] of [[5, PAPER], [2.4, INK]]) {
      c.strokeStyle = color;
      c.lineWidth = w;
      outline(c, at);
      c.stroke();
    }
    c.setLineDash([]);
  } else if (spot) {
    // あと、のるのはここ
    c.strokeStyle = INK;
    c.lineWidth = 2;
    c.setLineDash([6, 5]);
    c.lineDashOffset = -clock * 10;
    outline(c, skin({ kind: 'koaka', size: 0.96, x: p.x + spot.x, y: p.y + spot.y, a: spot.a, wag: 0, bend: 0, phase: 0 }));
    c.stroke();
    c.setLineDash([]);
  }
  for (const q of on) {
    if (q.ok) continue;
    c.strokeStyle = PAPER;
    c.lineWidth = 5;
    outline(c, skins.get(q.f));
    c.stroke();
  }
}
/** 弱い所にかかっている分だけ、金魚の上に黄色く。ここをよければ、のる */
function onWet(c) {
  const p = g.poi;
  const cell = (2 * R) / N;
  c.fillStyle = `rgba(255,229,0,${0.8 + 0.15 * Math.sin(clock * 9)})`;
  for (const q of on) if (!q.ok) for (const i of q.laid.cells) if (weak(g.paper, i)) c.fillRect(p.x - R + (i % N) * cell, p.y - R + Math.floor(i / N) * cell, cell + 0.4, cell + 0.4);
}
/** 手。先が (0,0)。 */
function finger(c, x, y, down) {
  c.save();
  c.translate(x, y + (down ? 0 : 9));
  c.scale(2.1, 2.1);
  if (down) {
    c.strokeStyle = PAPER;
    c.lineWidth = 2.4;
    c.beginPath();
    c.arc(0, 0, 9, 0, 7);
    c.stroke();
  }
  c.fillStyle = PAPER;
  c.strokeStyle = INK;
  c.lineWidth = 2;
  c.beginPath();
  c.roundRect(-3.4, 0, 6.8, 17, 3.4);
  c.roundRect(-8, 11, 16, 14, 5);
  c.stroke();
  c.fill();
  c.restore();
}
/** こども向け: トン、と押す指。 */
function poke(c) {
  const u = (clock * 0.8) % 1;
  const f = g.fish[0];
  finger(c, f.x + 6, f.y + 6, u > 0.45 && u < 0.7);
}
/** はじめての人に: 押したまま動かして、金魚の下ではなす。手本を、くり返し見せる。 */
let guide = null;
function lead(c) {
  const p = g.poi;
  const u = (clock * 0.42) % 1;
  if (!guide || u < guide.u) {
    const near = g.fish.filter((f) => f.x > 70 && f.x < g.w - 70 && f.y > 110 && f.y < g.h - 90).sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y));
    guide = { f: near.find((f) => Math.hypot(f.x - p.x, f.y - p.y) > 105 && (!V.wide || f.x > p.x)) ?? near.at(-1) ?? g.fish[0], u };
  }
  guide.u = u;
  const { f } = guide;
  const v = Math.max(0, Math.min(1, (u - 0.18) / 0.44));
  const k = v * v * (3 - 2 * v);
  const x = p.x + (f.x - p.x) * k;
  const y = p.y + (f.y - p.y) * k;
  const down = u > 0.1 && u < 0.7;
  // 字は、画面のはしで切れない所に
  const inside = (at) => Math.max(92, Math.min(V.w - 100, at));
  c.save();
  c.globalAlpha = u > 0.92 ? (1 - u) / 0.08 : Math.min(1, u / 0.08);
  arrow(c, p, f);
  if (touch) {
    finger(c, x, y + 6, down);
    word(c, inside(x), y + 78, down || u < 0.5 ? 'おしたまま' : 'ここではなす', 23, INK, 0);
  } else if (u > 0.55) word(c, inside(f.x), f.y + 44, 'ここでクリック', 23, INK, 0);
  c.restore();
}
/** 紙から金魚への矢印と、紙の下の水の上を、同じ向きにすべる指（はなれた所で動かせる、と分かるように）。 */
function slide(c) {
  const p = g.poi;
  const { f, t } = nudge;
  const u = (t % 1.4) / 1.4;
  const v = Math.max(0, Math.min(1, (u - 0.15) / 0.65));
  const k = v * v * (3 - 2 * v);
  // 紙は指の1.5倍動く。長すぎる道は、ちぢめる
  const dx = (f.x - p.x) / 1.5;
  const dy = (f.y - p.y) / 1.5;
  const cut = Math.min(1, 90 / (Math.hypot(dx, dy) || 1));
  // 指の道のまん中が、紙の下に来るように
  const y = Math.min(g.h - 140, p.y + R + 55);
  const at = (q, size) => Math.max(24, Math.min(size - 60, q));
  c.save();
  arrow(c, p, f);
  finger(c, at(p.x + dx * cut * (k - 0.5), g.w), at(y + dy * cut * (k - 0.5), g.h), u > 0.08 && u < 0.85);
  c.restore();
}
/** 終わり: 使い終わった紙を、大きく。 */
function place() {
  const box = $('end').getBoundingClientRect();
  const k = V.px / V.s;
  const wide = V.wide && !KIDS;
  const w = wide ? box.left : V.vw;
  const top = $('end').firstElementChild.getBoundingClientRect().top;
  const h = wide ? V.vh : top;
  const r = Math.min(w * 0.45, (h - 16) * 0.47);
  V.last = { x: (w / 2) * k, y: (wide ? h / 2 : h / 2 + 2) * k, r: ((r * k) / (R + RIMW)) * 1 };
}
const RIMW = 11;
function last(c) {
  if (!V.last) return;
  const u = ease(endU);
  const q = V.last;
  const x = g.poi.x + (q.x - g.poi.x) * u;
  const y = g.poi.y + (q.y - g.poi.y) * u;
  const k = 1 + (q.r - 1) * u;
  c.save();
  c.translate(x, y);
  c.scale(k, k);
  poiShade(c, sheet, 0, 0, 0.5);
  drawPoi(c, sheet, 0, 0, 0);
  c.restore();
}

/* ---- 終わったとき ---- */
const ROPE = '#c79a55';
const REDO = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12a7 7 0 1 1-2.2-5.1" /><path d="M17.4 2.8v4.6h-4.6" /></svg>';
function finish() {
  mode = 'end';
  app.classList.add('done');
  endU = 0;
  sfx.over();
  $('say').textContent = '';
  const n = g.got.length;
  if (KIDS) {
    ended = { n };
    toDiary(said(g), kidsPicture);
    $('end').innerHTML = `<button class="btn main" data-do="again">${REDO}もういちど</button>`;
  } else {
    const k = g.paper.kind;
    const first = !bestOf(k);
    const better = n > bestOf(k);
    save.plays++;
    if (k === 'washi') save.best = Math.max(save.best, n);
    else save.others[k] = Math.max(save.others[k], n);
    keep();
    ended = { n, better: better && !first, best: bestOf(k), share: fishShare(g), told: seenBy(g) ?? uncle(n) };
    const strip = (label, text, cls = '') => `<p class="${cls}">${label ? `<small>${label}</small>` : ''}${text}</p>`;
    // 夜店の短冊: 数、やぶった回数、おじさんの数、いちばん
    $('end').innerHTML = `<div class="strips">
        <h2 id="endTitle">${kanji(n)}匹</h2>
        ${k === 'washi' ? '' : strip('', KAMI[k].name)}
        ${strip('やぶれ', g.lost ? `${kanji(g.lost)}回` : 'なし', g.lost ? 'red' : '')}
        ${strip('おじさん', `${kanji(KAMI[k].uncle)}匹`)}
        ${first ? '' : ended.better ? strip('', '新記録', 'red') : strip('いちばん', `${kanji(ended.best)}匹`)}
      </div>
      <div class="told"><b>おじさん「${ended.told}」</b><span>${tip(g)}</span></div>
      <div class="pick">${kamis()}${k === 'mushi' ? '<button class="same" data-do="same">同じ穴の紙でもう1回</button>' : ''}</div>
      <div class="row"><button class="btn main" data-do="again">もう1枚</button><button class="btn" data-do="home">おわる</button></div>`;
    $('live').textContent = `${n}匹`;
    send();
  }
  $('end').hidden = false;
  place();
  $('end').querySelector('.main').focus({ preventScroll: true });
}
function photo() {
  const W = 1280;
  const H = 800;
  const q = canvasOf(W, H);
  const c = q.getContext('2d');
  c.fillStyle = WATER;
  c.fillRect(0, 0, W, H);
  water(c, W, H, 3.2, 2);
  c.save();
  c.translate(436, 412);
  c.scale(3.36, 3.36);
  poiShade(c, sheet, 0, 0, 0.4, false);
  drawPoi(c, sheet, 0, 0, 0, { grip: false });
  c.restore();
  // 右に、夜店の短冊
  c.fillStyle = ROPE;
  c.fillRect(846, 64, 434, 7);
  const strip = (x, y, w, h, text, size, color = INK, tilt = 0) => {
    c.save();
    c.translate(x, y);
    c.rotate(tilt);
    c.fillStyle = PAPER;
    c.fillRect(-w / 2, 0, w, h);
    c.fillStyle = color;
    c.fillRect(-w / 2, 0, w, 12);
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = `400 ${size}px ${BRUSH}`;
    [...text].forEach((ch, i, l) => c.fillText(ch, 0, h / 2 + 6 + (i - (l.length - 1) / 2) * size * 1.02));
    c.restore();
  };
  const t = `${kanji(ended.n)}匹`;
  strip(960, 66, 210, 650, t, Math.min(196, 580 / t.length), INK, 0.012);
  strip(1160, 66, 104, 470, g.lost ? `やぶれ${kanji(g.lost)}回` : 'やぶれなし', 74, g.lost ? RED : INK, -0.02);
  return q.toDataURL('image/jpeg', 0.86);
}
/** すくった金魚の おわんと、色のついた あとが のこった紙。 */
function kidsPicture(c, w, h) {
  c.fillStyle = WATER;
  c.fillRect(0, 0, w, h);
  water(c, w, h, 2.6, 2);
  c.save();
  c.translate(w * 0.33, h * 0.42);
  c.rotate(-0.35);
  c.scale(2.35, 2.35);
  poiShade(c, sheet, 0, 0, 0.4);
  drawPoi(c, sheet, 0, 0, 0);
  c.restore();
  bowl(c, w * 0.735, h * 0.64, h * 0.29, g.got, 1.2);
}
/** こどもの えにっき（/kodomo/）へ: この1回の絵と、1文。 */
function toDiary(kids, paint) {
  if (parent === window) return;
  let image;
  try {
    const q = canvasOf(960, 720);
    paint(q.getContext('2d'), 960, 720);
    image = q.toDataURL('image/jpeg', 0.88);
  } catch {
    /* 絵が作れなくても、文は送る */
  }
  try {
    parent.postMessage({ type: 'arcade:result', slug: SLUG, text: kids, kids, image }, location.origin);
  } catch {
    /* サイトの外 */
  }
}
function send() {
  if (parent === window) return;
  const { n, share, told } = ended;
  const text = `ポイ一枚 ${g.paper.kind === 'washi' ? '紙' : g.paper.kind === 'mushi' ? '虫食いの紙' : KAMI[g.paper.kind].name}1枚で、${n}匹${g.lost ? `（やぶいたのは${g.lost}回）` : '（一度もやぶらず）'}\n${n ? `紙の${share}％が金魚の形にぬれた\n` : ''}おじさん「${told}」`;
  let image;
  try {
    image = photo();
  } catch {
    /* 絵が作れなくても、文は送る */
  }
  try {
    parent.postMessage({ type: 'arcade:result', slug: SLUG, text, image }, location.origin);
  } catch {
    /* サイトの外 */
  }
}

/* ---- 遊び方 ---- */
const PICTURES = [
  // のせる
  (c) => {
    const p = open(3).paper;
    const s = newSheet(p);
    drawPoi(c, s, 0, 0, 0);
    fish(c, { kind: 'koaka', size: 1.5, x: 0, y: 0, a: -0.7, wag: 0.1, bend: 0.1, phase: 1, look: 3 });
  },
  // 跡
  (c) => {
    const s = demo();
    drawPoi(c, s, 0, 0, 0);
  },
  // 赤
  (c) => {
    const s = demo();
    drawPoi(c, s, 0, 0, 0);
    const f = { kind: 'koaka', size: 1.3, x: 6, y: 14, a: 0.7, wag: 0.1, bend: 0, phase: 2, look: 9 };
    burst(c, f);
    fish(c, f);
    tag(c, 0, 0, 1, true, 0);
  },
  // ふち
  (c) => {
    const s = demo();
    drawPoi(c, s, 0, 0, 0);
    fish(c, { kind: 'sarasa', size: 1.3, x: 66, y: -50, a: 2.5, wag: 0.1, bend: 0, phase: 2, look: 8 });
  },
];
function demo() {
  const t = open(3);
  t.poi.x = t.poi.y = 0;
  t.fish = [{ kind: 'koaka', size: 1.5, x: -8, y: 4, a: -0.7, wag: 0.1, bend: 0.1, phase: 1, look: 3, state: 'swim' }];
  scoop(t);
  const s = newSheet(t.paper);
  s.print(t.fish[0], -8, 4);
  for (let i = 0; i < 40; i++) step(t, 0.1);
  s.all();
  return s;
}
function help() {
  const old = num(before.best) ? `<p class="keys">前の「ポイ一枚」（点をあつめるゲーム）の記録: ${num(before.best)}点・${num(before.bestCount)}匹</p>` : '';
  $('card').innerHTML = `<h2 id="cardTitle">遊び方</h2><ul>
    <li><canvas width="148" height="148"></canvas>紙を金魚の下へ動かして、はなすと、すくう</li>
    <li><canvas width="148" height="148"></canvas>金魚の形に紙がぬれてあとがつく。水はじわじわ広がる</li>
    <li><canvas width="148" height="148"></canvas>「やぶれる」の文字は弱い所に金魚がいるしるし。まだすくわない</li>
    <li><canvas width="148" height="148"></canvas>しっぽは、わくにかけてもいい。紙がへらない</li></ul>
    <p class="keys">のせる所がなくなったら、おしまい。キーは矢印で動かす、Spaceですくう、Mで音。</p>${old}
    <button class="btn main" data-do="ok">とじる</button>`;
  $('sheet').hidden = false;
  [...$('card').querySelectorAll('canvas')].forEach((q, i) => {
    const c = q.getContext('2d');
    c.fillStyle = WATER;
    c.fillRect(0, 0, 148, 148);
    c.translate(74, 74);
    c.scale(0.62, 0.62);
    PICTURES[i](c);
  });
  $('card').querySelector('.main').focus({ preventScroll: true });
}

/* ---- 画面の切りかえ ---- */
function goHome() {
  app.classList.remove('done');
  mode = 'title';
  hand = null;
  $('end').hidden = true;
  $('sheet').hidden = true;
  app.dataset.screen = 'title';
  refresh();
}
function refresh() {
  $('kamis').innerHTML = save.plays ? kamis() : '';
  $('goNote').textContent = save.best && !save.plays ? `いちばんは ${save.best}匹` : '';
  $('titleSound').textContent = sound.on ? '音 入' : '音 切';
  for (const b of ['titleSound', 'sound']) $(b).setAttribute('aria-pressed', String(sound.on));
}
function toggleSound() {
  sound.on = !sound.on;
  write(`${SLUG}:muted`, !sound.on);
  hush(!sound.on);
  refresh();
  if (sound.on) sfx.tick();
}
$('go').addEventListener('click', () => {
  sfx.wake();
  sfx.tick();
  begin();
});
$('kamis').addEventListener('click', (e) => {
  const b = e.target.closest('[data-kami]');
  if (b) choose(b.dataset.kami);
});
$('goHelp').addEventListener('click', help);
$('titleSound').addEventListener('click', toggleSound);
$('sound').addEventListener('click', toggleSound);
$('home').addEventListener('click', () => {
  // すくった金魚がいるうちは、だまって捨てない。この紙をおしまいにして、結果を見せる
  if (mode === 'play' && !KIDS && g.got.length && !g.over) {
    g.poi.busy = 0;
    // まだすくえるうちは、1回で終わらせない（まちがえて押した人の紙を、捨てない）
    if (!stopping && clock - asked > 3.5) {
      asked = clock;
      return void say('もう1回押すと、この紙はおしまい', 3.5);
    }
    asked = -9;
    return stop(g);
  }
  if (mode === 'play' && g.over) return;
  goHome();
});
$('stop').addEventListener('click', () => {
  stop(g);
  shut(false);
});
$('sheet').addEventListener('click', (e) => {
  if (e.target === $('sheet') || e.target.closest('[data-do=ok]')) $('sheet').hidden = true;
});
$('end').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (b?.dataset.kami) return choose(b.dataset.kami);
  if (b?.dataset.do === 'same') {
    save.kami = 'mushi';
    begin(g.seed);
  } else if (b?.dataset.do === 'again') begin();
  else if (b?.dataset.do === 'home') goHome();
});
document.addEventListener('visibilitychange', () => {
  prev = performance.now();
  hush(document.hidden || !sound.on);
});
document.fonts?.load(`40px PoiBrush`, '一匹').catch(() => {});

if (KIDS) {
  app.classList.add('kids');
  begin();
} else refresh();
requestAnimationFrame(frame);

// 調べるとき用（画面の検査から使う）
globalThis.poi = { state: () => ({ g, V, mode, ended, on, save, goal }), begin, photo, run, paint: () => paint(cx), finish: () => finish(), scoop: () => (scoop(g), drain()) };
