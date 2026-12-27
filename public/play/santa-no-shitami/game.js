import { AWAKE, FOOT, H, HOUSES, KINDS, REACH, START, W, best, build, gap, houseOf, open, shave, step } from './logic.js';
import { BLACK, CREAM, RED, WALL, crayon, lookOf, room, santa, scratchBeds, scratchLine, scratchSole, scrub, sole, thing, walker, walls } from './draw.js';
import { CAUGHT, HELP, joyOf, result } from './words.js';
import { hush, sfx, sound } from './sound.js';

const $ = (id) => document.getElementById(id);
const SLUG = 'santa-no-shitami';
const app = $('app');
const cv = $('room');
const cx = cv.getContext('2d');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const ease = (k) => k * k * (3 - 2 * k);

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
  const d = read(`${SLUG}:night`) ?? {};
  const list = Array.isArray(d.houses) ? d.houses : [];
  return { houses: HOUSES.map((_, i) => ({ tries: num(list[i]?.tries), steps: num(list[i]?.steps), noise: num(list[i]?.noise) })), first: d.first === true, day: d.day && Number.isFinite(d.day.no) ? { no: d.day.no, steps: num(d.day.steps), noise: num(d.day.noise) } : null };
})();
sound.on = read(`${SLUG}:muted`) !== true;
const delivered = () => save.houses.filter((h) => h.steps).length;
const isOpen = (i) => i === 0 || save.houses[i].steps || save.houses[i - 1].steps || save.houses[i - 1].tries >= 3;
function keep() {
  write(`${SLUG}:night`, save);
  const n = delivered();
  const quiet = save.houses.filter((h) => h.steps && !h.noise).length;
  if (n) write(`arcade:record:${SLUG}`, { label: `${n}軒に とどけた${quiet ? `・音なし ${quiet}軒` : ''}`, updatedAt: Date.now() });
}

/* ---- 何軒目か ---- */
const today = () => Math.floor((Date.now() + 9 * 3600e3) / 864e5);
/** クリスマスがすんだら、来年の練習。 */
const past = () => {
  const d = new Date(Date.now() + 9 * 3600e3);
  return !(d.getUTCMonth() === 11 && d.getUTCDate() <= 25);
};
let mode = { kind: 'round', i: 0 };
let house = null;
let par = 0;
let g = null;
let phase = 'idle';
let pt = 0; // その場面に入ってからの秒
let now = 0;
let fast = 1;
let plan = []; // 夕方にだれが何をするか
let cries = []; // 足もとの字
let moving = null; // 足を出しているところ
let queue = [];
let busAt = -9;
let breath = 0;
let aim = null;
let finish = null;

function begin(m, again = false) {
  mode = m;
  if (!again) {
    house = m.kind === 'round' ? build(HOUSES[m.i]) : m.kind === 'day' ? houseOf(today()) : houseOf(m.no);
    par = best(house)?.length ?? 0;
  }
  fast = again ? 1.7 : 1;
  g = open(house);
  cries = [];
  queue = [];
  moving = aim = finish = null;
  busAt = -9;
  plan = evening(house);
  app.dataset.screen = 'play';
  $('sheet').hidden = $('end').hidden = true;
  $('where').textContent = m.kind === 'day' ? `今日の家・${house.name}` : house.name;
  tell(house.tip ?? '');
  go('eve');
  layout();
  FirstHand.hide();
  cv.focus({ preventScroll: true });
}
function go(p) {
  phase = p;
  pt = 0;
}
function tell(text) {
  $('say').textContent = text;
  if (text) $('live').textContent = text;
}

/* ---- 夕方: 子どもが、おもちゃを置いていく ---- */
const FIXED = new Set(['futon', 'tree', 'table', 'dad', 'cat', 'kame']);
function evening(h) {
  const jobs = h.things.filter((t) => !FIXED.has(t.kind));
  const kids = h.goals.map((_, i) => ({ x: 50 + (i ? 12 : -12) * (h.goals.length - 1), y: 70, look: lookOf(h, i) }));
  const acts = [];
  const end = kids.map(() => 0.5);
  const big = { x: 108, y: 60, t: 0.4 };
  for (const t of jobs) {
    if (t.kind === 'creak') {
      // おばあちゃんが、上を通る
      const mid = { x: t.x + t.w / 2, y: t.y + t.h / 2 };
      acts.push({ who: 'big', t: big.t, d: 0.95, from: { x: big.x, y: big.y }, to: mid, thing: t });
      big.t += 1.35;
      big.x = mid.x;
      big.y = mid.y;
      continue;
    }
    const i = end.indexOf(Math.min(...end));
    const k = kids[i];
    const to = { x: t.x, y: t.y };
    const far = Math.hypot(to.x - k.x, to.y - k.y);
    const d = 0.2 + far / 190;
    acts.push({ who: i, t: end[i], d, from: { x: k.x, y: k.y }, to, thing: t });
    end[i] += d + 0.2;
    k.x = to.x;
    k.y = to.y;
    if (t.kind === 'string') {
      acts.push({ who: i, t: end[i], d: 0.6, from: to, to: { x: t.x2, y: t.y2 }, pull: t });
      end[i] += 0.75;
      k.x = t.x2;
      k.y = t.y2;
    }
  }
  const last = Math.max(...end, big.t) + 0.25;
  kids.forEach((k, i) => {
    const f = h.things.filter((t) => t.kind === 'futon')[i];
    acts.push({ who: i, t: last, d: 0.7, from: { x: k.x, y: k.y }, to: { x: f.x + f.w / 2, y: f.y + 24 }, sleep: true });
  });
  if (big.t > 0.4) acts.push({ who: 'big', t: big.t, d: 0.9, from: { x: big.x, y: big.y }, to: { x: 112, y: 60 } });
  return { acts, bed: last + 0.7, dark: last + (fast > 1 ? 1.1 : 1.9), kids };
}
let lastPut = 0;
function eveningAt(t) {
  const shown = house.things.filter((q) => FIXED.has(q.kind));
  const who = new Map();
  let n = 0;
  for (const a of plan.acts) {
    if (t < a.t) continue;
    const k = clamp((t - a.t) / a.d);
    const x = a.from.x + (a.to.x - a.from.x) * ease(k);
    const y = a.from.y + (a.to.y - a.from.y) * ease(k);
    who.set(a.who, { x, y, a: Math.atan2(a.to.y - a.from.y, a.to.x - a.from.x), k: k < 1 ? t * 26 : 0, gone: a.sleep && k >= 1 });
    if (a.thing && k >= 1) {
      n++;
      if (a.thing.kind === 'string') {
        const p = plan.acts.find((q) => q.pull === a.thing);
        const s = clamp((t - p.t) / p.d);
        if (s > 0) shown.push({ ...a.thing, x2: a.thing.x + (a.thing.x2 - a.thing.x) * ease(s), y2: a.thing.y + (a.thing.y2 - a.thing.y) * ease(s) });
      } else shown.push(a.thing);
    }
  }
  return { shown, who, n };
}

/* ---- 紙: 下の絵（明るい部屋）と、上の黒 ---- */
let V = null;
const sheet = () => Object.assign(document.createElement('canvas'), { width: V.pw, height: V.ph });
function pen(canvas) {
  const c = canvas.getContext('2d');
  c.setTransform(V.k, 0, 0, V.k, V.k * (WALL + 2), V.k * (WALL + 2));
  return c;
}
function layout() {
  const vw = innerWidth;
  const vh = innerHeight;
  const px = Math.min(2.5, devicePixelRatio || 1);
  const wide = vw > vh * 1.12;
  app.toggleAttribute('data-wide', wide);
  const tw = W + WALL * 2 + 4;
  const th = H + WALL * 2 + 4;
  const top = wide ? 8 : 50;
  const foot = wide ? 0 : clamp(vh * 0.19, 146, 190);
  const s = Math.min((wide ? vw * 0.62 : vw) / tw, (vh - top - foot - (wide ? 8 : 0)) / th);
  const left = wide ? Math.max(56, (vw - tw * s - 440) / 2) : (vw - tw * s) / 2;
  const y = wide ? (vh - th * s) / 2 : top + (vh - top - foot - th * s) * 0.5;
  V = { s, px, k: s * px, pw: Math.ceil(tw * s * px), ph: Math.ceil(th * s * px), ox: (left + (WALL + 2) * s) * px, oy: (y + (WALL + 2) * s) * px, left, y };
  app.style.setProperty('--foot', `${foot}px`);
  app.style.setProperty('--side', `${left + tw * s}px`);
  cv.width = Math.round(vw * px);
  cv.height = Math.round(vh * px);
  V.lit = sheet();
  V.dark = sheet();
  V.tmp = sheet();
  repaint();
}
/** 下の絵をかきなおし、黒い紙には、いままでの足あとをもう一度つける。 */
function repaint() {
  paintLit();
  const d = pen(V.dark);
  d.clearRect(-20, -20, W + 40, H + 40);
  crayon(d, house.seed ?? 3);
  scratchBeds(d, house);
  scratchLine(d, [[22, H + 0.4], [0, H], [0.4, 0], [W, 0.4], [W - 0.4, H], [78, H + 0.4]], 0.6);
  scratchLine(d, [[22, H + 1], [78, H + 1]], 1);
  scratchLine(d, [[22, H + 4.6], [78, H + 4.6]], 1);
  g.feet.forEach((f, i) => i && mark(d, f, i));
  g.feet.forEach((f) => f.slide && scratchLine(d, [[f.slide.x, f.slide.y], [f.x, f.y]], 5));
}
const turnOf = (f) => (f.from ? Math.atan2(f.y - f.from.y, f.x - f.from.x) : -Math.PI / 2);
const mark = (d, f, i) => scratchSole(d, f.x, f.y, turnOf(f), i);
function paintLit() {
  const c = pen(V.lit);
  c.clearRect(-20, -20, W + 40, H + 40);
  const up = phase === 'caught' ? 'up' : 'asleep';
  c.save();
  c.beginPath();
  c.rect(0, 0, W, H);
  c.clip();
  room(c, house, { things: g.things, beds: finish === 'morning' ? 'empty' : up, full: finish === 'morning' ? house.goals.map((_, i) => i) : [] });
  c.restore();
  walls(c);
}
addEventListener('resize', () => {
  if (app.dataset.screen === 'play') layout();
});

/* ---- 1歩 ---- */
const toRoom = (e) => ({ x: (e.clientX * V.px - V.ox) / V.k, y: (e.clientY * V.px - V.oy) / V.k });
function tread(x, y) {
  if (phase !== 'night') return;
  if (moving) {
    if (queue.length < 1) queue.push([x, y]);
    return;
  }
  FirstHand.hide();
  const before = { ...g.at };
  const heard = step(g, x, y);
  const slide = heard.find((q) => q.slide);
  const hit = heard.find((q) => q.hit);
  const to = slide ? slide.from : hit && KINDS[hit.hit.kind].solid ? { x: hit.x, y: hit.y } : { ...g.at };
  moving = { t: 0, d: 0.2, from: before, to, heard, slide, back: hit && KINDS[hit.hit.kind].solid ? { ...g.at } : null };
}
/** 足がついたとき。 */
function landed(m) {
  const d = pen(V.dark);
  const f = g.feet[g.feet.length - 1];
  if (!m.back) {
    if (m.slide) {
      f.slide = m.slide.from;
      scratchLine(d, [[m.slide.from.x, m.slide.from.y], [f.x, f.y]], 5);
    }
    mark(d, f, g.feet.length - 1);
    sfx.scratch();
  } else scratchSole(d, m.to.x, m.to.y, Math.atan2(m.to.y - m.from.y, m.to.x - m.from.x), g.steps);
  sfx.step();
  const near = !m.heard.some((q) => q.hit) && f.close && f.close.d < 1.2 && !m.back;
  if (near) cries.push({ x: f.x, y: f.y - 9, text: 'ひやっ', t: 0, small: true });
  let n = 0;
  for (const q of m.heard) {
    if (q.hit) {
      const kind = KINDS[q.hit.kind];
      const wait = n++ * 0.28;
      setTimeout(() => sfx.hit(q.hit.kind), wait * 1000);
      cries.push({ x: q.x, y: q.y - 11 - n * 3, text: kind.cry, t: -wait, noise: kind.noise });
      if (kind.noise) sfx.stir();
      $('live').textContent = `${kind.name}。${kind.cry}`;
    }
    if (q.gift !== undefined) {
      cries.push({ x: house.goals[q.gift].x, y: house.goals[q.gift].y + 12, text: 'そっと', t: 0, small: true });
      sfx.gift();
    }
  }
  tell('');
  if (house.bus && g.steps === house.bus && !g.over) {
    busAt = now;
    sfx.bus();
    tell('バスが 通る');
  }
  if (g.over) setTimeout(() => (g.over === 'awake' ? caught() : done()), g.over === 'awake' ? 900 : 750);
}
function caught() {
  if (phase !== 'night') return;
  if (mode.kind === 'round') save.houses[mode.i].tries++;
  keep();
  go('caught');
  sfx.click();
  sfx.caught();
  paintLit();
  tell('');
  setTimeout(() => phase === 'caught' && ending(), 1500);
}
function done() {
  if (phase !== 'night') return;
  if (mode.kind === 'round') {
    const h = save.houses[mode.i];
    h.tries++;
    if (!h.steps || g.noise < h.noise || (g.noise === h.noise && g.steps < h.steps)) Object.assign(h, { steps: g.steps, noise: g.noise });
  }
  if (mode.kind === 'day') {
    const d = save.day;
    if (d?.no !== today() || g.noise < d.noise || (g.noise === d.noise && g.steps < d.steps)) save.day = { no: today(), steps: g.steps, noise: g.noise };
  }
  save.first = true;
  keep();
  finish = 'morning';
  paintLit();
  go('dawn');
  sfx.scrub(calm ? 0.3 : 1.5);
}
const SCRUB = calm ? 0.01 : 1.5;

/* ---- おわり ---- */
const quietly = () => (g.noise ? `音 ${g.hits.filter((h) => KINDS[h.kind].noise).length}回` : '音なし');
/** なにで見つかったか。暗い中では、踏んだ物が見えないので、あとで言う。 */
const loud = () => {
  const h = g.hits.filter((x) => KINDS[x.kind].noise).at(-1);
  return h ? CAUGHT.replace('\n', `（${h.step}歩めの ${KINDS[h.kind].name}）\n`) : CAUGHT;
};
function ending() {
  const won = g.over === 'done';
  const near = shave(g);
  $('endTitle').textContent = won ? `${g.steps}歩・${quietly()}` : '見つかった！';
  $('endLine').textContent = won ? `${joyOf(house.id, g.noise)}\n${result(g, par, near, near && KINDS[near.kind].name)}` : loud();
  const on = mode.kind === 'round' && won && mode.i + 1 < HOUSES.length;
  $('next').textContent = !won ? '夕方から もう一度' : on ? 'つぎの 家へ' : 'べつの 家へ';
  $('again').textContent = won ? 'もう一度' : '家を えらぶ';
  tell('');
  $('end').hidden = false;
  $('live').textContent = `${$('endTitle').textContent} ${$('endLine').textContent}`;
  report(won);
}
$('next').onclick = () => {
  if (g.over !== 'done') begin(mode, true);
  else if (mode.kind === 'round' && mode.i + 1 < HOUSES.length) begin({ kind: 'round', i: mode.i + 1 });
  else begin({ kind: 'any', no: 1000 + Math.floor(Math.random() * 8999) });
};
$('again').onclick = () => (g.over === 'done' ? begin(mode, true) : houses());

function report(won) {
  try {
    const text = `サンタの下見「${house.name}」\n${won ? `${g.steps}歩・${quietly()}` : `${g.steps}歩めで 見つかった`}`;
    let image;
    try {
      image = photo(won);
    } catch {
      /* 絵がなくても、字は送る */
    }
    parent.postMessage({ type: 'arcade:result', slug: SLUG, text, ...(image ? { image } : {}) }, location.origin);
  } catch {
    /* ひとりで開いている */
  }
}
/** 送る絵: 黒い紙に、足あとの形にだけ見えた部屋。今日の家の、物の場所はもらさない。 */
function photo(won) {
  const c = Object.assign(document.createElement('canvas'), { width: 1280, height: 800 });
  const p = c.getContext('2d');
  p.fillStyle = BLACK;
  p.fillRect(0, 0, 1280, 800);
  const s = 780 / V.ph;
  p.save();
  p.translate(90, 10);
  p.scale(s, s);
  p.drawImage(V.lit, 0, 0);
  if (V.kept) p.drawImage(V.kept, 0, 0);
  p.restore();
  p.fillStyle = CREAM;
  p.textAlign = 'left';
  p.font = "400 74px 'Tego', sans-serif";
  const x = 110 + V.pw * s + 30;
  p.fillText(house.name, x, 250, 1230 - x);
  p.fillStyle = '#ffd21c';
  p.font = "400 150px 'Tego', sans-serif";
  p.fillText(won ? `${g.steps}歩` : `${g.steps}歩め`, x, 450, 1230 - x);
  p.fillStyle = won && !g.noise ? '#ffd21c' : '#ff8a70';
  p.font = "400 74px 'Tego', sans-serif";
  p.fillText(won ? quietly() : '見つかった', x, 570, 1230 - x);
  return c.toDataURL('image/jpeg', 0.86);
}

/* ---- 絵 ---- */
function letters(c, text, x, y, size, col, edge = BLACK) {
  c.font = `400 ${size}px 'Tego', sans-serif`;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.lineJoin = 'round';
  const w = c.measureText(text).width / 2 + 1;
  const px = clamp(x, w, W - w);
  c.strokeStyle = edge;
  c.lineWidth = size * 0.3;
  c.strokeText(text, px, y);
  c.fillStyle = col;
  c.strokeStyle = col;
  c.lineWidth = size * 0.045;
  c.fillText(text, px, y);
  c.strokeText(text, px, y);
}
function body() {
  const n = g.feet.length;
  const a = g.feet[n - 1];
  const b = g.feet[n - 2] ?? { x: a.x, y: a.y + 9 };
  return { x: b.x + (a.x - b.x) * 0.45, y: b.y + (a.y - b.y) * 0.45, a: turnOf(a) };
}
let stood = null;
function drawSanta(c, t) {
  const to = body();
  if (!stood || g.feet.length === 1) stood = { ...to };
  let arms = 0.5 + Math.sin(t * 1.7) * 0.12;
  let hop = 0;
  if (moving) arms = 1;
  else {
    const k = 0.22;
    stood.x += (to.x - stood.x) * k;
    stood.y += (to.y - stood.y) * k;
    let da = to.a - stood.a;
    da = Math.atan2(Math.sin(da), Math.cos(da));
    stood.a += da * k;
  }
  const ouch = cries.find((q) => q.noise && q.t >= 0 && q.t < 0.5);
  if (ouch) hop = Math.sin(ouch.t * 40) * 1.1;
  // 出している足
  c.fillStyle = '#3a2417';
  for (const f of g.feet.slice(-2)) {
    if (moving && f === g.feet[g.feet.length - 1] && !moving.back) continue;
    sole(c, f.x, f.y, turnOf(f), 1);
    c.fill();
  }
  if (moving) {
    const k = ease(clamp(moving.t / moving.d));
    const x = moving.from.x + (moving.to.x - moving.from.x) * k;
    const y = moving.from.y + (moving.to.y - moving.from.y) * k;
    sole(c, x, y, Math.atan2(moving.to.y - moving.from.y, moving.to.x - moving.from.x), 1 + Math.sin(k * Math.PI) * 0.25);
    c.fill();
  }
  santa(c, stood.x + hop, stood.y, stood.a, { arms });
}
/** 眠りの深さ。Z が3つ、音がするたびに減る。 */
function sleep(c, t) {
  for (const f of house.things.filter((q) => q.kind === 'futon')) {
    for (let i = 0; i < AWAKE; i++) {
      const on = i < AWAKE - g.noise;
      const x = f.x + 4 + i * (house.goals.length > 1 ? 7 : 8.6);
      const y = f.y + f.h - 8 - i * 2.4 + Math.sin(t * 1.4 + i) * 0.7;
      c.globalAlpha = on ? 1 : 0.22;
      letters(c, 'Z', x, y, 9 + i * 1.6, on ? '#9fd8ff' : CREAM);
    }
    c.globalAlpha = 1;
  }
}
function frame(ms) {
  requestAnimationFrame(frame);
  const t = ms / 1000;
  const dt = Math.min(0.05, t - now);
  now = t;
  if (app.dataset.screen !== 'play' || !V) return;
  pt += dt * (phase === 'eve' ? fast : 1);
  const c = cx;
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.fillStyle = BLACK;
  c.fillRect(0, 0, cv.width, cv.height);
  const into = () => c.setTransform(V.k, 0, 0, V.k, V.ox, V.oy);
  const lay = (img) => c.drawImage(img, V.ox - V.k * (WALL + 2), V.oy - V.k * (WALL + 2));

  if (phase === 'eve') {
    const { shown, who, n } = eveningAt(pt);
    if (n > lastPut) (plan.acts.filter((a) => a.thing && pt >= a.t + a.d).at(-1)?.thing.kind === 'creak' ? sfx.creak : () => sfx.put(n))();
    lastPut = n;
    into();
    c.save();
    c.beginPath();
    c.rect(0, 0, W, H);
    c.clip();
    room(c, house, { things: shown, beds: pt >= plan.bed ? 'asleep' : 'empty' });
    // いま置いたものは、すこし大きく見えてから落ちつく
    for (const a of plan.acts) {
      const s = pt - a.t - a.d;
      if (!a.thing || s < 0 || s > 0.7) continue;
      if (a.thing.kind === 'creak') letters(c, 'ギシッ', a.thing.x + a.thing.w / 2, a.thing.y - 5 - s * 3, 9, CREAM);
      else if (s < 0.22 && a.thing.x2 === undefined) {
        c.save();
        c.translate(a.thing.x, a.thing.y);
        c.scale(1 + (0.22 - s) * 2.4, 1 + (0.22 - s) * 2.4);
        c.translate(-a.thing.x, -a.thing.y);
        thing(c, a.thing);
        c.restore();
      }
    }
    for (const [k, p] of who) {
      if (p.gone) continue;
      if (k === 'big') walker(c, p.x, p.y, p.a, p.k, { hair: '#d9d6d0', shirt: '#7a5aa6', bun: true, size: 1.12 });
      else walker(c, p.x, p.y, p.a, p.k, { ...plan.kids[k].look, size: 0.98 });
    }
    c.restore();
    walls(c);
    // 窓の外から、のぞいている
    santa(c, START.x + Math.sin(pt * 1.3) * 2, H + 11, -Math.PI / 2, { arms: 0.2 });
    if (pt >= plan.dark) {
      go('dusk');
      sfx.click();
      sfx.scrub(SCRUB * 0.55);
      tell('');
      paintLit();
      stood = null;
    }
  } else if (phase === 'dusk') {
    lay(V.lit);
    const q = pen(V.tmp);
    q.clearRect(-20, -20, W + 40, H + 40);
    const k = clamp(pt / (SCRUB * 0.55));
    scrub(q, k, false);
    lay(V.tmp);
    if (k >= 1) {
      go('night');
      aim = { x: START.x, y: START.y - 20, shown: false };
      if (!save.first && mode.kind === 'round' && mode.i === 0) teach();
    }
  } else if (phase === 'night') {
    lay(V.lit);
    // バスの明かりが、かべから床へ流れる
    const b = (now - busAt) / 1.9;
    if (b > 0 && b < 1) {
      const q = pen(V.tmp);
      q.globalCompositeOperation = 'source-over';
      q.clearRect(-20, -20, W + 40, H + 40);
      q.drawImage(V.dark, -WALL - 2, -WALL - 2, V.pw / V.k, V.ph / V.k);
      q.globalCompositeOperation = 'destination-out';
      const x = -60 + b * 230;
      q.beginPath();
      q.moveTo(x, H);
      q.lineTo(x + 34, H);
      q.lineTo(x + 8, 0);
      q.lineTo(x - 52, 0);
      q.fill();
      q.globalCompositeOperation = 'source-over';
      lay(V.tmp);
    } else lay(V.dark);
    into();
    if (moving) {
      moving.t += dt;
      if (moving.t >= moving.d) {
        const m = moving;
        moving = null;
        landed(m);
        const nx = queue.shift();
        if (nx && !g.over) tread(...nx);
      }
    }
    if (!g.over && !moving) {
      // 1歩で届く所
      c.setLineDash([1.6, 3.4]);
      c.lineCap = 'round';
      c.lineWidth = 0.7;
      c.strokeStyle = 'rgba(255,244,216,.55)';
      c.save();
      c.beginPath();
      c.rect(0, 0, W, H);
      c.clip();
      c.beginPath();
      c.arc(g.at.x, g.at.y, REACH, 0, 7);
      c.stroke();
      c.restore();
      c.setLineDash([]);
      if (aim?.shown) {
        c.strokeStyle = '#ffd21c';
        c.lineWidth = 1;
        sole(c, aim.x, aim.y, Math.atan2(aim.y - g.at.y, aim.x - g.at.x), 1.15);
        c.stroke();
      }
    }
    sleep(c, t);
    drawSanta(c, t);
    if (now - breath > 3.6 && !g.over) {
      breath = now;
      sfx.breath();
    }
  } else if (phase === 'caught') {
    lay(V.lit);
    into();
    santa(c, stood.x, stood.y, -Math.PI / 2, { arms: 1.3 });
    if (pt > 0.35) for (const [r, f] of [[2.6, BLACK], [1.5, CREAM]]) for (const d of [-6, 0, 6]) {
      c.beginPath();
      c.arc(stood.x + d, stood.y - 17, r, 0, 7);
      c.fillStyle = f;
      c.fill();
    }
    const f = house.things.find((q) => q.kind === 'futon');
    if (pt > 0.2) letters(c, '！', f.x + f.w / 2 + 11, f.y + 7, 15, '#ffd21c');
  } else if (phase === 'dawn' || phase === 'day') {
    const q = pen(V.tmp);
    if (phase === 'dawn') {
      if (!V.kept || V.keptFor !== g) {
        V.kept = sheet();
        V.kept.getContext('2d').drawImage(V.dark, 0, 0);
        V.keptFor = g;
      }
      q.clearRect(-20, -20, W + 40, H + 40);
      q.drawImage(V.dark, -WALL - 2, -WALL - 2, V.pw / V.k, V.ph / V.k);
      scrub(q, clamp(pt / SCRUB), true);
    }
    lay(V.lit);
    into();
    trail(c);
    kidsUp(c, t);
    if (phase === 'dawn') {
      lay(V.tmp);
      if (pt >= SCRUB) {
        go('day');
        sfx.morning();
        setTimeout(() => phase === 'day' && ending(), calm ? 100 : 700);
      }
    }
  }
  if (phase === 'night' || phase === 'caught') {
    into();
    for (const q of cries) {
      q.t += dt;
      if (q.t < 0) continue;
      const pop = q.t < 0.12 ? 0.6 + q.t * 4 : 1;
      const size = (q.small ? 7.5 : q.noise === 2 ? 15 : q.noise ? 12 : 8.5) * pop;
      c.globalAlpha = clamp((1.25 - q.t) * 4);
      letters(c, q.text, q.x, Math.max(9, q.y) - q.t * 2, size, q.noise ? (q.noise === 2 ? '#ff6a4d' : '#ffd21c') : CREAM);
      c.globalAlpha = 1;
    }
    cries = cries.filter((q) => q.t < 1.25);
  }
}
/** 朝の答えあわせ: 長ぐつのあとと、歩いた順。 */
function trail(c) {
  for (const h of g.hits.filter((q) => KINDS[q.kind].noise)) {
    c.strokeStyle = RED;
    c.lineWidth = 1.5;
    c.beginPath();
    for (let i = 0; i < 16; i++) {
      const a = (i * Math.PI) / 8;
      const r = i % 2 ? 9 : 12.5;
      c[i ? 'lineTo' : 'moveTo'](h.x + Math.cos(a) * r, h.y + Math.sin(a) * r);
    }
    c.closePath();
    c.stroke();
  }
  g.feet.forEach((f, i) => {
    if (!i) return;
    sole(c, f.x, f.y, turnOf(f), 1.12);
    c.fillStyle = '#ffffff';
    c.strokeStyle = '#2b1d14';
    c.lineWidth = 0.9;
    c.stroke();
    c.fill();
    const a = turnOf(f);
    c.font = '900 4.6px sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillStyle = '#2b1d14';
    c.fillText(String(i), f.x + Math.cos(a) * 1.7, f.y + Math.sin(a) * 1.7 + 0.2);
  });
}
function kidsUp(c, t) {
  house.goals.forEach((q, i) => {
    const jump = calm ? 0 : Math.abs(Math.sin(t * 7 + i * 1.3)) * 0.12;
    const s = q.x < 50 ? 1 : -1;
    walker(c, q.x - s * 15 + (house.goals.length > 1 ? s * 2 : 0), q.y + 5, s > 0 ? -0.35 : Math.PI + 0.35, 0, { ...lookOf(house, i), up: true, size: 1 + jump });
  });
}

/* ---- 手引き（はじめの1軒だけ） ---- */
function teach() {
  const way = best(house);
  const p = way?.[0] ?? { x: START.x, y: START.y - 22 };
  const spot = { x: START.x + (p.x - START.x) * 0.98, y: START.y + (p.y - START.y) * 0.98 };
  const px = () => ({ left: (V.ox + spot.x * V.k) / V.px, top: (V.oy + spot.y * V.k) / V.px });
  const box = document.createElement('i');
  box.style.cssText = 'position:absolute;width:20px;height:20px;margin:-10px;pointer-events:none';
  $('play').querySelector('#hint')?.remove();
  box.id = 'hint';
  $('play').append(box);
  FirstHand.show({
    at: () => {
      const q = px();
      box.style.left = `${q.left}px`;
      box.style.top = `${q.top}px`;
      return phase === 'night' && g.steps === 0 ? box : null;
    },
    text: '押した所に 足を おく',
  });
  $('live').textContent = '押した所に足をおきます。くつ下までそっと。';
}

/* ---- 入力 ---- */
cv.addEventListener('pointerdown', (e) => {
  sfx.wake();
  if (aim) aim.shown = false;
  const p = toRoom(e);
  tread(p.x, p.y);
});
cv.addEventListener('pointermove', (e) => {
  if (e.pointerType !== 'mouse' || !aim) return;
  const p = toRoom(e);
  point(p.x, p.y);
});
function point(x, y) {
  const d = Math.hypot(x - g.at.x, y - g.at.y) || 1;
  const k = Math.min(1, REACH / d);
  aim = { x: clamp(g.at.x + (x - g.at.x) * k, FOOT, W - FOOT), y: clamp(g.at.y + (y - g.at.y) * k, FOOT, H - 5), shown: true };
}
const ARROWS = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] };
addEventListener('keydown', (e) => {
  if (e.key === 'm' || e.key === 'M') return toggle();
  if (e.key === 'Escape') {
    if (!$('sheet').hidden) $('sheet').hidden = true;
    else if (app.dataset.screen === 'play') title();
    return;
  }
  if (app.dataset.screen !== 'play' || !$('sheet').hidden) return;
  const a = ARROWS[e.key];
  if (a) {
    e.preventDefault();
    if (phase === 'night' && aim) point((aim.shown ? aim.x : g.at.x) + a[0] * 4, (aim.shown ? aim.y : g.at.y) + a[1] * 4);
  } else if ((e.key === ' ' || e.key === 'Enter') && phase === 'night') {
    e.preventDefault();
    sfx.wake();
    if (aim?.shown) tread(aim.x, aim.y);
  }
});

/* ---- 札 ---- */
function open2(html, wire) {
  $('card').innerHTML = html;
  $('sheet').hidden = false;
  $('card').querySelectorAll('[data-close]').forEach((b) => (b.onclick = () => ($('sheet').hidden = true)));
  wire?.();
  $('card').querySelector('button:not(:disabled)')?.focus({ preventScroll: true });
}
$('sheet').onclick = (e) => {
  if (e.target === $('sheet')) $('sheet').hidden = true;
};
const scoreOf = (h) => (h.steps ? `${h.steps}歩・${h.noise ? '音あり' : '音なし'}` : '');
function houses() {
  const day = save.day?.no === today() ? save.day : null;
  open2(
    `<h2 id="cardTitle">家を えらぶ</h2><div class="houses">${HOUSES.map((h, i) => `<button class="house${save.houses[i].steps ? ' done' : ''}" data-i="${i}"${isOpen(i) ? '' : ' disabled'}><b>${h.name}</b><span>${scoreOf(save.houses[i]) || (isOpen(i) ? 'まだ' : 'まえの 家の あとで')}</span></button>`).join('')}
    <button class="house${day ? ' done' : ''}" data-day><b>今日の 家</b><span>${day ? scoreOf(day) : past() ? '来年の 練習' : '毎日 1軒'}</span></button><button class="house" data-any><b>べつの 家</b><span>何軒でも</span></button></div>
    <button class="btn" data-close>とじる</button>`,
    () => {
      $('card').querySelectorAll('[data-i]').forEach((b) => (b.onclick = () => begin({ kind: 'round', i: Number(b.dataset.i) })));
      $('card').querySelector('[data-day]').onclick = () => begin({ kind: 'day' });
      $('card').querySelector('[data-any]').onclick = () => begin({ kind: 'any', no: 1000 + Math.floor(Math.random() * 8999) });
    },
  );
}
$('goList').onclick = houses;
$('goHelp').onclick = () =>
  open2(`<h2 id="cardTitle">遊び方</h2>${HELP}<button class="btn" data-close>とじる</button>`);
const firstOpen = () => {
  const i = save.houses.findIndex((h) => !h.steps);
  return i < 0 ? null : i;
};
$('go').onclick = () => {
  sfx.wake();
  const i = firstOpen();
  begin(i === null ? { kind: 'day' } : { kind: 'round', i: isOpen(i) ? i : 0 });
};
function title() {
  app.dataset.screen = 'title';
  phase = 'idle';
  FirstHand.hide();
  $('sheet').hidden = true;
  const i = firstOpen();
  $('goNote').textContent = i === null ? '今日の家' : i ? HOUSES[i].name : '';
}
$('home').onclick = title;
function toggle() {
  hush(sound.on);
  write(`${SLUG}:muted`, !sound.on);
  shown();
}
function shown() {
  $('sound').setAttribute('aria-pressed', String(sound.on));
  $('titleSound').setAttribute('aria-pressed', String(sound.on));
  $('titleSound').textContent = sound.on ? '音 入' : '音 切';
}
$('sound').onclick = $('titleSound').onclick = toggle;
shown();
title();
requestAnimationFrame(frame);
