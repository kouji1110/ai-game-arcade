import { begin, canGo, cleared, clock, dailyTown, effect, go, missed, prep, sideOf, solve, turningPoint } from './logic.js';
import { bank, bus, dirOf, homesOf, laid, layout, light, openRoad, person, plow, say, town, treesOf } from './draw.js';
import { AFTER, AFTER_YEAR, THANKS, CRY, CRY_KID, OWN } from './words.js';
import { STAGES as WINTER } from './stages.js';
import { YEAR } from './year.js';
import { DAYS } from './days.js';
import { DEPOT_DAYS } from './depot-days.js';
import { hush, sfx, sound } from './sound.js';

/** 12晩のあとに、年明けの8晩（車庫のある町） */
const STAGES = [...WINTER, ...YEAR];
const LINES = [...AFTER, ...AFTER_YEAR];
const nameOf = (i) => (i < WINTER.length ? `${i + 1}晩め` : `年明け${i - WINTER.length + 1}晩め`);
const $ = (id) => document.getElementById(id);
const SLUG = 'yuki-okanaide';
const app = $('app');
const view = $('view');
const g = view.getContext('2d');
const base = document.createElement('canvas');
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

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
const today = () => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Tokyo' }).format(new Date());
const townToday = () => dailyTown(today(), DAYS, DEPOT_DAYS);
const count = (v) => (Number.isInteger(v) && v > 0 ? Math.min(v, 99) : 0);
/** won: 晩ごとに、いちばん少なかった回数（0 はまだ） */
const save = (() => {
  const d = read(`${SLUG}:save`) ?? {};
  return { won: STAGES.map((_, i) => count(d.won?.[i])), day: d.day?.date ? { date: String(d.day.date), won: count(d.day.won) } : null };
})();
sound.on = read(`${SLUG}:muted`) !== true;
const done = () => save.won.filter(Boolean).length;
const neat = () => save.won.filter((n, i) => n && n <= STAGES[i].best).length;
function keep() {
  write(`${SLUG}:save`, save);
  if (done()) write(`arcade:record:${SLUG}`, { label: `雪かき ${done()}／${STAGES.length}晩・むだなし ${neat()}`, updatedAt: Date.now() });
}

/* ---- いま ---- */
let mode = { kind: 'stage', i: 0 };
let p = null;
let s = null;
let past = []; // { s, sides }
let path = [];
let sides = []; // 道ごとの、雪を置いた側
let phase = 'title'; // drive, win, lose
let geo = null;
let homes = [];
let trees = [];
let move = null; // 走っているところ
let wish = null; // 走っているあいだに押された、つぎの道
let bits = []; // 雪のつぶ
let folk = null; // 出てきた人
let asked = 0;
let cross = 0; // 投げ返された回数
let arrow = null;
let note = null; // 絵の上の1行
let slip = 0;
let face = { x: 1, y: 0 };
let stuck = null;
let lesson = 9;

const wayTo = (way) => dirOf(geo, s.at, way.to);
const lit = (h) => (h.kid ? h.got : !h.own && (h.seed % 3 !== 0 || phase === 'win' || (folk && folk.h === h)));

/* ---- 絵 ---- */
function fit() {
  if (!p || app.dataset.screen !== 'play') return;
  const W = view.clientWidth;
  const H = view.clientHeight;
  if (!W || !H) return;
  const old = geo?.turn;
  geo = layout(p, W, H);
  homes = homesOf(p, geo);
  trees = treesOf(p, geo, homes);
  if (folk) folk.h = homes.find((h) => h.e === folk.h.e && h.own === folk.h.own);
  bits = [];
  if (old !== geo.turn) aim();
  paint();
  teach();
}
addEventListener('resize', fit);
/** 止まっているときの向き: 来た向き、はじめは、入れる道の向き */
function aim() {
  const before = past.at(-1)?.s;
  const last = before && before.at !== s.at ? dirOf(geo, before.at, s.at) : null;
  const first = p.next[s.at].find((w) => canGo(p, s, w)) ?? p.next[s.at][0];
  face = last ? last.f : wayTo(first).f;
}
function size(c) {
  const k = Math.min(devicePixelRatio || 1, 2);
  if (c.width !== Math.round(geo.W * k) || c.height !== Math.round(geo.H * k)) {
    c.width = Math.round(geo.W * k);
    c.height = Math.round(geo.H * k);
  }
  const x = c.getContext('2d');
  x.setTransform(k, 0, 0, k, 0, 0);
  return x;
}
function paint() {
  if (!geo) return;
  for (const h of homes) h.got = h.kid && !!(s.mask & (1 << h.e));
  town(size(base), p, geo, s, { homes, trees, sides, lit });
  size(view);
}
let turned = -1e9; // 車庫で、板の向きをかえた時刻
const turning = (now) => (still || now - turned > 260 ? s.flip : s.flip ^ 1);
const ease = (k) => (k < 0.5 ? 2 * k * k : 1 - 2 * (1 - k) * (1 - k));
const SANS = "'Hiragino Sans', 'Noto Sans JP', 'Yu Gothic UI', Meiryo, sans-serif";
const LONG = still ? 260 : 460;
function throwBit(x, y, vx, vy, vz, r) {
  if (bits.length < 170) bits.push({ x, y, z: geo.rw * 0.2, vx, vy, vz, r, a: 1 });
}
let last = 0;
function frame(now) {
  requestAnimationFrame(frame);
  if (app.dataset.screen !== 'play' || !geo || document.hidden) return;
  const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
  last = now;
  const t = now / 1000;
  const { c, rw } = geo;
  g.save();
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.drawImage(base, 0, 0);
  g.restore();
  let at = { ...geo.node(s.at) };
  let k = 1;
  if (move) {
    k = Math.min(1, (now - move.t0) / LONG);
    const w = move.w;
    const u = ease(k);
    at = { x: w.p.x + w.f.x * w.d * u, y: w.p.y + w.f.y * w.d * u };
    face = w.f;
    if (move.kind === 'done') {
      openRoad(g, geo, w.p, at);
      bank(g, geo, move.lay, u, move.way.e + 1);
    }
    if (move.kind !== 'clean' && !still && u > 0.06 && u < 0.92)
      for (let i = 0; i < 2; i++) {
        const v = c * (0.7 + Math.random() * 0.8);
        throwBit(at.x + w.f.x * rw * 0.35, at.y + w.f.y * rw * 0.35, move.lay.l.x * v + w.f.x * v * 0.5, move.lay.l.y * v + w.f.y * v * 0.5, c * (0.5 + Math.random() * 0.6), rw * (0.05 + Math.random() * 0.09));
      }
    if (move.kind === 'back' && !folk && u > 0.45) answer(move);
  }
  // 出てきた人
  if (folk && folk.h) {
    const age = (now - folk.t0) / 1000;
    const swing = folk.own ? 0 : Math.max(0, Math.sin(Math.min(age, 1.3) * 9.6));
    const { door, v } = folk.h;
    person(g, folk.h.foot.x + (v.y ? c * 0.02 : 0), folk.h.foot.y + c * 0.06, c * 0.19, folk.h.seed, swing);
    if (!folk.own && age < 1.2 && !still && Math.random() < 0.6)
      throwBit(door.x, door.y, -v.x * c * (0.5 + Math.random() * 0.6) + (Math.random() - 0.5) * c * 0.5, -v.y * c * (0.5 + Math.random() * 0.6) + (Math.random() - 0.5) * c * 0.5, c * (0.7 + Math.random() * 0.5), rw * (0.07 + Math.random() * 0.1));
    if (age > 1.9) {
      folk = null;
      teach();
    }
  }
  if (phase === 'win') homes.forEach((h, i) => person(g, h.foot.x, h.foot.y + c * 0.05, c * 0.19, h.seed, still ? 0 : t + i, true));
  // 雪のつぶ
  for (const b of bits) {
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.vz -= c * 4.2 * dt;
    b.z += b.vz * dt;
    if (b.z <= 0) b.a -= dt * 5;
    if (b.z <= 0) (b.z = 0), (b.vx = b.vy = 0);
    g.globalAlpha = Math.max(0, b.a);
    g.fillStyle = '#fff';
    g.beginPath();
    g.arc(b.x, b.y - b.z, b.r, 0, 7);
    g.fill();
  }
  g.globalAlpha = 1;
  bits = bits.filter((b) => b.a > 0);
  // 車
  const shake = slip && now - slip < 380 ? Math.sin((now - slip) / 22) * rw * 0.08 : 0;
  const lane = phase === 'win' ? { x: at.x, y: at.y } : at;
  if (stuck) drawBus(now);
  const spent = Math.min(1, Math.max(0, (s.t - 1 + k) / p.q.T));
  light(g, geo, phase === 'win' ? 1 : spent * 0.93, { homes, lit, angry: folk && !folk.own ? folk.h : null, mask: phase === 'win' ? 0 : s.mask, depot: p.depot }, at, t, still);
  plow(g, lane.x + shake, lane.y, face, rw * 1.02, t, still, turning(now));
  if (phase === 'drive' && !move) hints(t);
  marks();
  if (folk && folk.h) say(g, geo, folk.text, folk.h.foot.x, folk.h.foot.y - c * 0.16, { size: Math.max(14, Math.min(20, c * 0.14)) });
  if (note && now < note.until) say(g, geo, note.text, note.x ?? at.x, (note.y ?? at.y) - rw * 0.75, { size: Math.max(14, Math.min(20, c * 0.14)), back: '#23283d', ink: '#fff', flat: note.flat, font: SANS });
  if (move && k >= 1) arrive();
}
requestAnimationFrame(frame);

/** つぎに行ける道に、雪がどこへ行くかを見せる */
function hints(t) {
  const { c, rw } = geo;
  for (const way of p.next[s.at]) {
    const kind = effect(p, s, way);
    const w = wayTo(way);
    const ok = canGo(p, s, way);
    const { l } = laid(w, s.flip);
    if (arrow === way.e) {
      const u = still ? 0.5 : (t * 0.9) % 1;
      g.strokeStyle = '#ffc02e';
      g.lineWidth = rw * 0.2;
      g.lineCap = g.lineJoin = 'round';
      for (const q of [0, 0.33, 0.66]) {
        const z = 0.25 + ((u + q) % 1) * 0.5;
        const m = { x: w.p.x + w.f.x * w.d * z, y: w.p.y + w.f.y * w.d * z };
        g.beginPath();
        g.moveTo(m.x + (w.l.x - w.f.x) * rw * 0.28, m.y + (w.l.y - w.f.y) * rw * 0.28);
        g.lineTo(m.x, m.y);
        g.lineTo(m.x - (w.l.x + w.f.x) * rw * 0.28, m.y - (w.l.y + w.f.y) * rw * 0.28);
        g.stroke();
      }
    }
    if (!ok || kind === 'clean') continue;
    const off = rw * 0.5 + c * 0.08;
    const [a, b] = [0.27, 0.73].map((z) => ({ x: w.p.x + w.f.x * w.d * z + l.x * off, y: w.p.y + w.f.y * w.d * z + l.y * off }));
    g.lineCap = 'round';
    if (kind === 'done') {
      // これから雪が積もる所: 白い点の列だと「行ける道」に、止まった山だと、もう積もった雪に見えた。走る向きへ、くりかえし伸びる
      const u = still ? 1 : (t * 0.55) % 1.35;
      g.globalAlpha = still ? 0.45 : 0.6 * Math.min(1, (1.35 - u) * 4);
      bank(g, geo, laid(w, s.flip), Math.min(1, u), way.e + 1);
      g.globalAlpha = 1;
    } else {
      const m = { x: (a.x + b.x) / 2 - l.x * c * 0.02, y: (a.y + b.y) / 2 - l.y * c * 0.02 };
      const r = c * 0.065;
      g.fillStyle = '#e2304a';
      g.beginPath();
      g.arc(m.x, m.y, r * 1.5, 0, 7);
      g.fill();
      // 道へもどってくる矢印: 通れるが、雪は返される
      g.save();
      g.translate(m.x, m.y);
      g.rotate(Math.atan2(-l.y, -l.x));
      g.strokeStyle = g.fillStyle = '#fff';
      g.lineWidth = r * 0.36;
      g.beginPath();
      g.moveTo(r * 0.75, -r * 0.5);
      g.lineTo(-r * 0.1, -r * 0.5);
      g.arc(-r * 0.1, 0, r * 0.5, -Math.PI / 2, Math.PI / 2, true);
      g.lineTo(r * 0.35, r * 0.5);
      g.stroke();
      g.beginPath();
      g.moveTo(r * 0.98, r * 0.5);
      g.lineTo(r * 0.28, r * 0.02);
      g.lineTo(r * 0.28, r * 0.98);
      g.fill();
      g.restore();
    }
  }
}
/** しめきりの時刻と、自分の家 */
function marks() {
  const size = Math.max(13, Math.min(18, geo.c * 0.125));
  p.edges.forEach((e, i) => {
    if (!e.by || s.mask & (1 << i) || phase !== 'drive') return;
    const w = dirOf(geo, e.a, e.b);
    const soon = e.by - s.t <= 2;
    say(g, geo, clock(p.q, e.by), (w.p.x + w.q.x) / 2, (w.p.y + w.q.y) / 2 + size * 0.87, { size, flat: true, back: soon ? '#e2304a' : '#fff', ink: soon ? '#fff' : '#23283d' });
  });
  for (const h of homes) if (h.own) say(g, geo, '自分の家', h.x, h.y - h.s * 1.05, { size: Math.max(13, size * 0.9), back: '#23283d', ink: '#fff', font: SANS });
}
function drawBus(now) {
  const { rw } = geo;
  if (stuck.road !== undefined) {
    const e = p.edges[stuck.road];
    const w = dirOf(geo, e.a, e.b);
    const z = -0.02 + (still ? 0 : Math.sin(now / 90) * 0.003);
    const at = { x: w.p.x + w.f.x * w.d * (z + 0.24), y: w.p.y + w.f.y * w.d * (z + 0.24) };
    bus(g, at.x, at.y, w.f, rw * 0.78, stuck.milk);
    return;
  }
  // 朝のバスが、あいた道を回っている
  const u = Math.min(1, (now - stuck.t0) / 900);
  const w = dirOf(geo, stuck.a, stuck.b);
  bus(g, w.p.x + w.f.x * w.d * u, w.p.y + w.f.y * w.d * u, w.f, rw * 0.78);
  if (u >= 1 && !still) {
    const ways = p.next[stuck.b].filter((x) => x.to !== stuck.a);
    const list = ways.length ? ways : p.next[stuck.b];
    stuck = { a: stuck.b, b: list[Math.floor(Math.random() * list.length)].to, t0: now };
  }
}

/* ---- 走る ---- */
function answer(m) {
  const e = p.edges[m.way.e];
  const h = homes.find((x) => x.e === m.way.e && !x.own && (sideOf(m.s, m.way) ? e.home & 2 : e.home & 1) && !x.kid) ?? homes.find((x) => x.e === m.way.e);
  if (!h) return;
  folk = { h, t0: performance.now(), text: h.kid ? CRY_KID[cross % CRY_KID.length] : CRY[cross % CRY.length] };
  cross++;
  sfx.back();
}
function drive(way) {
  if (phase !== 'drive') return;
  if (move) {
    wish = way.back === undefined ? null : way;
    return;
  }
  arrow = null;
  window.FirstHand?.hide();
  if (!canGo(p, s, way)) {
    slip = performance.now();
    face = wayTo(way).f;
    sfx.slip();
    note = { text: '雪の坂はのぼれない', until: performance.now() + 1500 };
    $('live').textContent = '雪の坂はのぼれない';
    return;
  }
  const kind = effect(p, s, way);
  folk = null;
  note = null;
  move = { way, kind, s, w: wayTo(way), lay: laid(wayTo(way), s.flip), t0: performance.now() };
  kind === 'clean' ? sfx.drive() : sfx.push();
}
function arrive() {
  const { way, kind } = move;
  past.push({ s, sides });
  path.push(way.to);
  if (kind === 'done') {
    sides = [...sides];
    sides[way.e] = way.back + 2 * s.flip; // 走った向きと、置いた側
  }
  s = go(p, s, way);
  move = null;
  if (way.to === p.depot && !cleared(p, s)) {
    turned = performance.now();
    sfx.turn();
    note = { text: s.flip ? 'これから、雪は右へ' : 'これから、雪は左へ', until: turned + 1500 };
  }
  if (kind === 'back' && cross === 1 && !done()) note = { text: '通れるけれど、雪は道にもどる', until: performance.now() + 3600, x: geo.W / 2, y: geo.H + geo.rw * 0.75 - 6, flat: true };
  const own = kind === 'done' && homes.find((h) => h.own && h.e === way.e && sideOf(past.at(-1).s, way));
  const kid = kind === 'done' && homes.find((h) => h.kid && h.e === way.e);
  if (kid) folk = { h: kid, own: true, t0: performance.now(), text: THANKS[way.e % THANKS.length] };
  if (own) {
    folk = { h: own, own: true, t0: performance.now(), text: OWN };
  }
  paint();
  hud();
  const left = p.q.T - s.t;
  if (cleared(p, s)) return finish(true);
  const m = missed(p, s);
  if (m >= 0) return finish(false, m);
  if (left <= 0) return finish(false);
  $('live').textContent = `${kind === 'back' ? '玄関がふさがって、投げ返された。' : kind === 'done' ? '雪がどいた。' : ''}あと${left}回。${around()}`;
  teach();
  look();
  if (wish) {
    const w = p.next[s.at].find((x) => x.e === wish.e);
    wish = null;
    if (w) drive(w);
  }
}
const COMPASS = (f) => (Math.abs(f.x) > Math.abs(f.y) ? (f.x > 0 ? '右' : '左') : f.y > 0 ? '下' : '上');
const around = () => p.next[s.at].map((w) => `${COMPASS(wayTo(w).f)}は${!canGo(p, s, w) ? 'のぼれない坂' : { clean: 'きれいな道', done: '雪の道', back: s.flip ? '右に置くと返される道' : '左に玄関' }[effect(p, s, w)]}`).join('、');
function hud() {
  const left = p.q.T - s.t;
  $('left').innerHTML = phase === 'drive' ? `始発まであと<b>${left}</b>回` : '';
  $('now').textContent = clock(p.q, s.t);
  $('lay').hidden = p.depot < 0 || phase !== 'drive';
  $('lay').textContent = s.flip ? '雪は右へ' : '雪は左へ';
  $('lay').dataset.flip = s.flip;
  const late = new Set(p.edges.filter((e) => e.by).map((e) => e.by));
  $('ticks').innerHTML = Array.from({ length: p.q.T }, (_, i) => `<i class="${i < s.t ? 'gone' : ''}${late.has(i + 1) ? ' late' : ''}"></i>`).join('') + '<span></span>';
  $('undo').disabled = !past.length;
  $('undo').textContent = '1つもどす';
  $('undo').classList.remove('late');
  over = 0;
}
/** もう間にあわない道に入って、2回走ったら、もどす所を言う（1回めは、自分で気づくのを待つ） */
let over = 0;
function look() {
  const from = s;
  setTimeout(() => {
    if (s !== from || phase !== 'drive' || solve(p, s)) return;
    const at = turningPoint(p, path);
    const n = path.length - at;
    if (at < 0 || n < 2) return;
    over = n;
    $('undo').textContent = `${n}つもどす`;
    $('undo').classList.add('late');
    if (n === 2) {
      note = { text: 'この道だと、始発に間にあわない', until: performance.now() + 2600, x: geo.W / 2, y: geo.H + geo.rw * 0.75 - 6, flat: true };
      $('live').textContent = `この道だと、始発に間にあわない。${n}つもどすと、間にあう。`;
    }
  }, 30);
}
function undo(n = 1) {
  if (move || !past.length) return;
  let was = null;
  for (let i = 0; i < n && past.length; i++) (was = past.pop()), path.pop();
  s = was.s;
  sides = was.sides;
  phase = 'drive';
  folk = arrow = note = stuck = wish = null;
  sfx.undo();
  $('end').hidden = true;
  $('tools').hidden = false;
  hud();
  fit();
  aim();
}
$('undo').onclick = () => undo(over || 1);
$('ask').onclick = () => {
  if (move || phase !== 'drive') return;
  const way = solve(p, s);
  const now = performance.now();
  if (!way) {
    const at = turningPoint(p, path);
    note = { text: `部長「……${path.length - at}つ、もどしてください」`, until: now + 3200 };
  } else {
    asked++;
    arrow = p.next[s.at].find((w) => w.to === way[0]).e;
    note = { text: '部長「……こちらです」', until: now + 1800 };
  }
  $('live').textContent = way ? `部長は${COMPASS(dirOf(geo, s.at, way[0]).f)}をさしている` : note.text;
};

/* ---- おわり ---- */
function finish(won, late = -1) {
  phase = won ? 'win' : 'lose';
  window.FirstHand?.hide();
  wish = null;
  hud();
  const best = p.q.best;
  const on = $('on');
  const again = $('again');
  let head;
  let more;
  again.hidden = false;
  if (won) {
    sfx.win();
    const n = s.t;
    head = `${clock(p.q, n)}、町じゅうの道があいた`;
    more = n <= best ? `${n}回。これより少ない回り方はない。` : `${n}回。いちばん少ないと、${best}回。`;
    if (mode.kind === 'stage') {
      const old = save.won[mode.i];
      if (!old || n < old) save.won[mode.i] = n;
      more += `<br />${LINES[mode.i]}`;
    } else {
      if (!save.day?.won || n < save.day.won) save.day = { date: today(), won: n };
      daily();
    }
    keep();
    stuck = { a: p.start, b: p.next[p.start][0].to, t0: performance.now() };
    again.textContent = 'もう一度';
    again.onclick = () => start(mode);
    const end = mode.kind !== 'stage' || mode.i === STAGES.length - 1;
    on.textContent = end ? 'はじめの画面へ' : mode.i === WINTER.length - 1 ? '年明けの町へ' : 'つぎの晩';
    on.onclick = () => (end ? title() : start({ kind: 'stage', i: mode.i + 1 }));
  } else {
    sfx.lose();
    const road = late >= 0 ? late : p.edges.findIndex((_, i) => !(s.mask & (1 << i)));
    stuck = { road, milk: late >= 0 };
    head = late >= 0 ? `${clock(p.q, s.t)}、牛乳屋さんが通れない` : '6:46、バスが通れない';
    const rest = p.edges.filter((_, i) => !(s.mask & (1 << i))).length;
    const at = turningPoint(p, path);
    more = late >= 0 ? '時刻のついた道はその時刻までに。' : `雪の道があと${rest}本。`;
    more += `<br />${at > 0 ? `${at}回めまでは間にあう道だった。` : '1歩めから向きを変えてみて。'}`;
    again.hidden = at <= 0;
    again.textContent = 'はじめから';
    again.onclick = () => start(mode);
    on.textContent = at > 0 ? '分かれめから' : 'はじめから';
    on.onclick = () => undo(path.length - Math.max(0, at));
  }
  $('endLine').textContent = head;
  $('endMore').innerHTML = more;
  $('tools').hidden = true;
  $('end').hidden = false;
  fit();
  $('live').textContent = `${head}。${more.replace('<br />', '')}`;
  if (won) tell(head);
}
function daily() {
  const key = `arcade:daily:${SLUG}`;
  const list = read(key);
  const days = Array.isArray(list) ? list.filter((d) => typeof d === 'string') : [];
  if (!days.includes(today())) write(key, [...days, today()].slice(-400));
}
/** 送る絵: 朝の道に、除雪車と、置いてきた雪。どの道をどちら向きに走ったかは、かかない */
async function tell(head) {
  const day = today();
  const name = mode.kind === 'daily' ? `今日の町 ${Number(day.slice(5, 7))}/${Number(day.slice(8))}${p.depot >= 0 ? '（車庫のある町）' : ''}` : nameOf(mode.i);
  const n = s.t;
  const how = `${n}回${n <= p.q.best ? '（むだなし）' : ''}・投げ返された雪 ${cross}回`;
  let image;
  try {
    await document.fonts.load("40px 'Dela'", head);
    const c = Object.assign(document.createElement('canvas'), { width: 1280, height: 800 });
    const x = c.getContext('2d');
    x.fillStyle = '#7d1a28';
    x.fillRect(0, 0, 1280, 800);
    x.fillStyle = '#f3f7fd';
    x.fillRect(0, 330, 1280, 470);
    const G = { c: 620, rw: 190, W: 1280, H: 800, node: (i) => ({ x: i ? 1500 : -160, y: 590 }) };
    openRoad(x, G, { x: -160, y: 590 }, { x: 1500, y: 590 });
    const w = { p: { x: -260, y: 590 }, f: { x: 1, y: 0 }, l: { x: 0, y: -1 }, d: 1560 };
    bank(x, { ...G, c: 700 }, w, 0.76, n + p.q.T);
    // 投げ返した人の数だけ、道のわきに
    for (let i = 0; i < Math.min(cross, 8); i++) person(x, 120 + i * 135, 405, 130, i, 0.4);
    plow(x, 1010, 590, { x: 1, y: 0 }, 205, 0, true);
    x.fillStyle = '#fff';
    x.textAlign = 'left';
    x.font = "64px 'Dela', sans-serif";
    x.fillText(head, 60, 130, 1160);
    x.font = "40px 'Dela', sans-serif";
    x.fillText(how, 60, 215, 1160);
    image = c.toDataURL('image/jpeg', 0.86);
  } catch {
    image = undefined;
  }
  try {
    parent.postMessage({ type: 'arcade:result', slug: SLUG, text: `雪、うちの前に置かないで\n${name}\n${how}\n${head}`, ...(image ? { image } : {}) }, location.origin);
  } catch {
    /* ひとりで開いているとき */
  }
}

/* ---- はじめての人: 1つずつ、その場で ---- */
function teach() {
  const hand = window.FirstHand;
  if (!geo || phase !== 'drive' || move || folk) return hand?.hide();
  if (lesson > 5) {
    // 今日の町に車庫がある日は、走りだすまで、何をする所かを出しておく
    if (mode.kind === 'daily' && p.depot >= 0 && !s.t) {
      note = { text: '黄色い車庫で、雪を置く側がかわる', x: geo.W / 2, y: geo.H + geo.rw * 0.75 - 6, flat: true, until: Infinity };
      $('live').textContent = note.text;
      return;
    }
    if (s.t || mode.kind !== 'stage' || save.won[mode.i]) return;
    // 新しいものが町に出た晩だけ、そのそばで1行
    const hill = p.edges.find((e) => e.hill);
    const milk = p.edges.find((e) => e.by);
    const first = (f) => (mode.i < WINTER.length ? WINTER : YEAR).findIndex((q) => q.e.some(f)) === mode.i % WINTER.length;
    // 家にも道にもかからないように、絵の下のはしで
    const at = { x: geo.W / 2, y: geo.H + geo.rw * 0.75 - 6, flat: true, until: performance.now() + 12000 };
    if (p.depot >= 0 && mode.i === WINTER.length) note = { ...at, text: '黄色い車庫で、雪を置く側がかわる' };
    else if (p.edges.some((e) => e.home >= 8) && first((e) => e[3] >= 8)) note = { ...at, text: '手をふる子は、雪がほしい' };
    else if (mode.i >= WINTER.length) return;
    else if (hill && first((e) => e[4])) note = { ...at, text: '青い山形は坂。雪があると、下りだけ' };
    else if (milk && first((e) => e[5])) note = { ...at, text: '時刻の道は牛乳屋さんが通る' };
    return;
  }
  const way = solve(p, s)?.[0];
  if (way === undefined || s.t > 1) return hand?.hide();
  const w = dirOf(geo, s.at, way);
  $('mark').style.left = `${(w.p.x + w.q.x) / 2}px`;
  $('mark').style.top = `${(w.p.y + w.q.y) / 2}px`;
  hand?.show({ key: `go${s.t}`, at: () => $('mark'), text: s.t ? '雪はいつも車の左へ' : '行きたい道を押す', side: 'up' });
}

/* ---- 指とキー ---- */
let down = null;
const point = (e) => {
  const r = view.getBoundingClientRect();
  const k = view.clientWidth / r.width;
  return { x: (e.clientX - r.left) * k, y: (e.clientY - r.top) * k };
};
/** 向きに、いちばん近い道 */
function toward(from, dx, dy) {
  const d = Math.hypot(dx, dy);
  let best = null;
  let top = 0.55;
  for (const w of p.next[from]) {
    const { f } = dirOf(geo, from, w.to);
    const k = (f.x * dx + f.y * dy) / d;
    if (k > top) (top = k), (best = w);
  }
  return best;
}
const standing = () => (move ? move.way.to : s.at);
view.addEventListener('pointerdown', (e) => {
  if (phase !== 'drive') return;
  sfx.wake();
  down = { ...point(e), id: e.pointerId };
});
view.addEventListener('pointerup', (e) => {
  if (!down || down.id !== e.pointerId) return;
  const q = point(e);
  const [dx, dy] = [q.x - down.x, q.y - down.y];
  down = null;
  const from = standing();
  const at = geo.node(from);
  const swipe = Math.hypot(dx, dy) > 26;
  if (!swipe && Math.hypot(q.x - at.x, q.y - at.y) < geo.rw * 0.5) return;
  const way = swipe ? toward(from, dx, dy) : toward(from, q.x - at.x, q.y - at.y);
  if (way) drive(way);
});
view.addEventListener('pointercancel', () => (down = null));
addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    if (!$('sheet').hidden) $('sheet').hidden = true;
    else if (app.dataset.screen === 'play') title();
    return;
  }
  if (e.key === 'm' || e.key === 'M') return mute();
  if (app.dataset.screen !== 'play' || !$('sheet').hidden) return;
  const go4 = { ArrowLeft: [-1, 0], ArrowUp: [0, -1], ArrowRight: [1, 0], ArrowDown: [0, 1] }[e.key];
  if (go4) {
    e.preventDefault();
    if (phase !== 'drive' || e.repeat) return;
    const way = toward(standing(), ...go4);
    if (way) drive(way);
  }
  if (e.key === ' ' && !e.target.closest('button, summary')) e.preventDefault();
  if (e.key === 'z' || e.key === 'Z') undo();
  if (e.key === 'h' || e.key === 'H') $('ask').click();
});

/* ---- 画面 ---- */
function start(m) {
  mode = m;
  sfx.wake();
  p = prep(m.kind === 'stage' ? STAGES[m.i] : townToday());
  s = begin(p);
  past = [];
  path = [];
  sides = [];
  bits = [];
  move = wish = folk = arrow = note = stuck = null;
  asked = cross = 0;
  phase = 'drive';
  geo = null;
  lesson = m.kind === 'stage' && m.i === 0 && !save.won[0] ? 0 : 9;
  app.dataset.screen = 'play';
  $('sheet').hidden = $('end').hidden = true;
  $('tools').hidden = false;
  $('where').textContent = m.kind === 'stage' ? nameOf(m.i) : p.depot >= 0 ? '今日は車庫のある町' : '今日の町';
  hud();
  fit();
  view.focus({ preventScroll: true });
}
const next = () => {
  const i = save.won.findIndex((n) => !n);
  return i < 0 ? 0 : i;
};
function title() {
  window.FirstHand?.hide();
  p = geo = move = null;
  phase = 'title';
  app.dataset.screen = 'title';
  $('sheet').hidden = true;
  $('goNote').textContent = done() ? (done() < STAGES.length ? nameOf(next()) : 'もう一度') : '';
  $('dayNote').textContent = [townToday().g ? '車庫のある町' : '', save.day?.date === today() && save.day.won ? `${save.day.won}回であけた` : ''].filter(Boolean).join('・');
}
function open(html) {
  $('card').innerHTML = html;
  $('sheet').hidden = false;
  $('card').querySelectorAll('[data-close]').forEach((b) => (b.onclick = () => ($('sheet').hidden = true)));
  $('card').querySelector('button:not(:disabled)')?.focus({ preventScroll: true });
}
$('go').onclick = () => start({ kind: 'stage', i: next() });
$('goDaily').onclick = () => start({ kind: 'daily' });
$('goList').onclick = () => {
  const shut = (i) => i > 0 && i !== WINTER.length && !save.won[i - 1] && !save.won[i];
  open(
    `<h2 id="cardTitle">どの晩にする？</h2>${[[0, WINTER.length], [WINTER.length, STAGES.length]].map(([from, to]) => `${from ? '<h3>年明けの町<small>車庫に着くと、雪を置く側がかわる</small></h3>' : ''}<div class="picks">${STAGES.slice(from, to).map((q, k) => [q, from + k]).map(([q, i]) => `<button data-i="${i}" ${shut(i) ? 'disabled' : ''}>${i - from + 1}<small>${save.won[i] ? (save.won[i] <= q.best ? 'むだなし' : `${save.won[i]}回`) : shut(i) ? 'まだ' : 'これから'}</small></button>`).join('')}</div>`).join('')}<button class="btn" data-close>とじる</button>`,
  );
  $('card').querySelectorAll('[data-i]').forEach((b) => (b.onclick = () => start({ kind: 'stage', i: Number(b.dataset.i) })));
};
$('goHelp').onclick = () =>
  open(
    '<h2 id="cardTitle">遊び方</h2><ul><li>始発のバスが来る前に、町じゅうの雪の道を走ってあけます。</li><li>除雪車は、雪をいつも進む向きの左へ置きます。左に玄関があると、家の人が雪を道へ投げ返すので、道はあきません。反対向きに走れば、だいじょうぶ。</li></ul><details class="more"><summary style="padding:12px 0;font-weight:700;cursor:pointer">くわしく</summary><ul><li>くりかえし伸びる雪は、これから雪を置く所。始発に間にあわない道に入ると、「もどす」が黄色くなります。押せば、間にあう所までもどります。赤い矢印はだれかの玄関。通れますが、雪は道へもどされます。</li><li>どの道も、1本走ると2分。あいた道も、何度でも通れます。</li><li>青い山形は坂。雪があるうちは下りにしか通れません。</li><li>時刻のついた道は、その時刻までにあけます。牛乳屋さんが通ります。</li><li>年明けの町と、車庫のある今日の町には、黄色い車庫があります。着くたびに、雪を置く側が左と右で入れかわります。小さいかまくらの子は、雪を待っています。</li><li>「部長に聞く」と、つぎの道を教えてくれます。</li></ul></details><button class="btn" data-close>とじる</button>',
  );
$('home').onclick = title;
function mute() {
  hush(sound.on);
  write(`${SLUG}:muted`, !sound.on);
  shown();
}
function shown() {
  $('sound').setAttribute('aria-pressed', String(sound.on));
  $('titleSound').setAttribute('aria-pressed', String(sound.on));
  $('titleSound').textContent = sound.on ? '音 入' : '音 切';
}
$('sound').onclick = $('titleSound').onclick = mute;
shown();
title();
