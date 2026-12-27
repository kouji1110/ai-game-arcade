import { BAN } from './ban-data.js';
import { GRID, bathOf, canStand, foretell, got, isUp, isWon, need, seenAhead } from './bandai.js';
import { BATHS } from './baths.js';
import { BEST } from './best.js';
import { DAILY } from './daily.js';
import { aimLine, at, band, broke, bubble, ghost, ring, room, scene, slideTo, soapShape, soapWay, word } from './draw.js';
import { dailyNo, make } from './make.js';
import { DT, L, SOAPS, W, breakOf, canShoot, foresee, goalOf, open, shoot, step, total } from './sim.js';
import { sfx, sound } from './sound.js';

const $ = (id) => document.getElementById(id);
const SLUG = 'sekken-suberi';
const KEY = `${SLUG}:furo`;
const app = $('app');
const cv = $('floor');
const cx = cv.getContext('2d');
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const ymd = () => new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);

/* ---- 記録 ---- */
const num = (v) => (Number.isFinite(v) && v > 0 ? Math.floor(v) : 0);
const save = (() => {
  let d = {};
  try {
    d = JSON.parse(localStorage.getItem(KEY)) ?? {};
  } catch {
    /* はじめから */
  }
  // one: 石けん1個でいちばん多かった人数。n と soaps は、3個つづけて使えたころの記録（そのまま残す）
  const row = (r) => ({ n: num(r?.n), soaps: num(r?.soaps), tries: num(r?.tries), one: num(r?.one) || (num(r?.soaps) === 1 ? num(r?.n) : 0) });
  return {
    baths: BATHS.map((_, i) => row(d.baths?.[i])),
    day: d.day?.on === ymd() ? { on: d.day.on, ...row(d.day) } : { on: ymd(), ...row(null) },
    ban: BAN.map((_, i) => num(d.ban?.[i])), // 番台になる: 何個めの石けんで解けたか（いちばん少ない数）
    rules: d.rules === true,
    mute: d.mute === true,
  };
})();
const full = (i) => save.baths[i].n >= BATHS[i].people.length;
const hit = (i) => save.baths[i].one >= goalOf(BATHS[i]) || full(i); // 目標に届いた
const every = (i) => save.baths[i].one >= BATHS[i].people.length; // 1個で全員
const isOpen = (i) => i === 0 || hit(i - 1) || hit(i) || save.baths[i - 1].tries >= 3;
const cleared = () => BATHS.filter((_, i) => hit(i)).length;
const banDone = () => save.ban.filter(Boolean).length;
const ones = () => BATHS.filter((_, i) => every(i)).length;
function keep() {
  try {
    localStorage.setItem(KEY, JSON.stringify(save));
    if (cleared() || banDone()) {
      const label = cleared() ? `石けん1個で全員 ${ones()}軒・目標 ${cleared()}/${BATHS.length}軒` : `番台で ${banDone()}/${BAN.length}軒`;
      localStorage.setItem(`arcade:record:${SLUG}`, JSON.stringify({ label, updatedAt: Date.now() }));
    }
  } catch {
    /* 記録なしで遊べる */
  }
}
function markDaily() {
  try {
    const key = `arcade:daily:${SLUG}`;
    const list = JSON.parse(localStorage.getItem(key) ?? '[]');
    localStorage.setItem(key, JSON.stringify([...new Set([...(Array.isArray(list) ? list : []), ymd()])].sort().slice(-400)));
  } catch {
    /* 同上 */
  }
}
sound.on = !save.mute;

/* ---- いまの1回 ---- */
let bath = BATHS[0];
let where = 0; // 銭湯の番号。今日の銭湯は -1
let w = open(bath);
let goal = goalOf(bath);
let tries = []; // この回に使った石けん { n, shot, turn, w, trail, bubbles }
let look = 0; // 止まったあと、ながめている時間
let last = null; // 前の1個 { bath, path, cut }。つぎにねらうとき、床にうすく残す
let path = []; // いまの石けんの道
let rise = null; // みんなが立って、もとの所へもどるところ { t, old }
let trail = [];
let bubbles = [];
let words = [];
let aim = null; // { dx, dy, len }
let ended = null; // 終わったときの成績
let replay = null; // { shot, done, ai }
let clock = 0;
let acc = 0;
let pace = 1;
let quake = 0;
let wait = 0;
let lastSoap = null;
let ban = null; // 番台になる { i, lv, at, n, left, hint, held, pick }

function best(i) {
  return i < 0 ? DAILY[dailyNo(ymd(), DAILY.length)] : BEST[i];
}
function begin(i) {
  where = i;
  ban = null;
  if (i < 0) {
    bath = make(best(-1).seed);
    const [, m, d] = ymd().split('-').map(Number);
    bath.name = `${m}月${d}日の銭湯`;
  } else bath = BATHS[i];
  app.dataset.screen = 'play';
  restart();
  layout();
}
/** 番台になる: 石けんは決まっていて、立つ所だけを変える。 */
function beginBan(i) {
  where = 100 + i;
  ban = { i, lv: BAN[i] };
  bath = BAN[i];
  last = null;
  app.dataset.screen = 'play';
  restart();
  layout();
}
function restart() {
  if (ban) {
    Object.assign(ban, { at: ban.lv.from.map((q) => [...q]), n: 0, left: [], hint: 0, held: null, pick: 0 });
    last = null;
    bath = bathOf(ban.lv, ban.at);
  }
  w = open(bath);
  goal = goalOf(bath);
  if (last?.bath !== bath.name) last = null;
  path = [];
  tries = [];
  look = 0;
  rise = null;
  ended = null;
  replay = null;
  aim = null;
  clearFloor();
  $('done').hidden = true;
  $('foot').hidden = false;
  $('where').textContent = bath.name;
  $('of').textContent = `／${total(w)}人`;
  $('goal').textContent = `目標${goal}人`;
  if (ban) {
    goal = need(ban.lv);
    $('of').textContent = `／${goal}人`;
  }
  say(bath.line || `${total(w)}人が入っている。`);
  hud();
}
function clearFloor() {
  trail = [];
  bubbles = [];
  words = [];
  acc = 0;
  pace = 1;
  quake = 0;
  lastSoap = null;
  for (const l of [view.bands, view.foams]) l?.getContext('2d').clearRect(0, 0, l.width, l.height);
}
const say = (t) => {
  if ($('msg').textContent !== t) $('msg').textContent = t;
};
const most = () => tries.reduce((a, q) => Math.max(a, q.n), 0);
/** 数に入る、すべった人（番台のときは、青い輪の人を入れない） */
const fell = () => (ban ? got(ban.lv, w) : w.fallen);
function hud() {
  $('fell').textContent = fell();
  $('drop').hidden = !ban || !!replay;
  $('tip').hidden = !ban || !!replay || ban.n < 5 || ban.hint >= ban.at.length;
  if (ban) {
    $('drop').disabled = !!rise || !canShoot(w);
    $('goal').textContent = `石けん${ban.n + (canShoot(w) || w.busy ? 1 : 0)}個め`;
    $('goal').classList.toggle('ok', isWon(ban.lv, w));
    $('soaps').hidden = true;
    return;
  }
  $('goal').classList.toggle('ok', Math.max(replay ? 0 : most(), w.fallen) >= goal);
  const left = SOAPS - tries.length - (w.shots.length && !tries.some((q) => q.w === w) ? 1 : 0);
  $('soaps').hidden = !!replay;
  $('soaps').innerHTML = Array.from({ length: SOAPS }, (_, i) => (tries[i] ? `<i class="used ${tries[i].n === most() ? 'top' : ''}">${tries[i].n}</i>` : `<i class="${i < SOAPS - left ? 'used' : ''}"></i>`)).join('');
  $('soaps').setAttribute('aria-label', `石けん、あと${left}個${tries.length ? `。これまで${tries.map((q) => `${q.n}人`).join('、')}` : ''}`);
}

/* ---- 画面の大きさ ---- */
let view = { s: 1, ox: 0, oy: 0, sw: false, w: 1, h: 1, px: 1 };
function canvasOf(wd, h) {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(wd));
  c.height = Math.max(1, Math.round(h));
  return c;
}
function layout() {
  const vw = innerWidth;
  const vh = innerHeight;
  const px = Math.min(2, devicePixelRatio || 1);
  const sw = vw > vh * 1.05;
  const side = sw && vh < 500;
  let s;
  let ox;
  let oy;
  let foot = 100;
  let sidew = 0;
  if (side) {
    s = Math.min((vw - 236) / L, (vh - 26) / W);
    sidew = Math.min(330, vw - L * s - 6);
    ox = Math.max(3, (vw - sidew - L * s) / 2);
    oy = vh - W * s - 4; // いちばん奥の人の頭が切れないように上をあける
  } else if (sw) {
    s = Math.min((vw - 90) / L, (vh - 56 - 92) / W);
    foot = Math.max(92, Math.min(130, (vh - W * s - 56) * 0.6));
    ox = Math.max((vw - L * s) / 2, 70);
    oy = vh - foot - W * s;
    if (oy > 90) oy = 56 + (oy - 56) / 2;
  } else {
    s = Math.min(vw / W, (vh - 56 - 88) / L);
    const spare = vh - L * s;
    foot = Math.max(88, Math.min(120, spare * 0.5));
    ox = (vw - W * s) / 2;
    oy = vh - foot - L * s;
  }
  app.classList.toggle('side', side);
  app.style.setProperty('--foot', `${foot}px`);
  app.style.setProperty('--sidew', `${sidew}px`);
  cv.width = Math.round(vw * px);
  cv.height = Math.round(vh * px);
  view = { s: s * px, ox: Math.round(ox * px), oy: Math.round(oy * px), sw, w: cv.width, h: cv.height, px };
  view.room = canvasOf(cv.width, cv.height);
  room(view.room.getContext('2d'), view, bath, px);
  const fw = (sw ? L : W) * view.s;
  const fh = (sw ? W : L) * view.s;
  view.bands = canvasOf(fw, fh);
  view.foams = canvasOf(fw, fh);
  redraw();
}
/** 残っている跡を、もう一度かく。 */
function redraw() {
  for (const [l, list, draw] of [[view.bands, trail, band], [view.foams, bubbles, foam]]) {
    const c = l.getContext('2d');
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, l.width, l.height);
    c.scale(view.s, view.s);
    for (const q of list) draw(c, view, q);
  }
}
const foam = (c, v, b) => {
  const [x, y] = at(v, b[0], b[1]);
  bubble(c, x, y, b[2]);
};
addEventListener('resize', layout);

/* ---- すべったあと ---- */
function track(b, wide, soap) {
  if (b.px0 === undefined) {
    b.px0 = b.x;
    b.py0 = b.y;
    b.gap = 0;
    return;
  }
  const dx = b.x - b.px0;
  const dy = b.y - b.py0;
  const d = Math.sqrt(dx * dx + dy * dy);
  if (d < 2.4) return;
  const seg = [b.px0, b.py0, b.x, b.y, wide];
  b.px0 = b.x;
  b.py0 = b.y;
  if (d > 60) return;
  if (soap && where < 0) seg.secret = true; // 今日の銭湯の絵に、石けんの道は入れない
  trail.push(seg);
  band(view.bands.getContext('2d'), view, seg);
  b.gap += d;
  while (b.gap > (soap ? 7 : 5)) {
    b.gap -= soap ? 7 : 5;
    const side = Math.random() < 0.5 ? -1 : 1;
    const off = wide * (0.36 + Math.random() * 0.22) * side;
    const r = Math.random();
    const q = [b.x - (dy / d) * off, b.y + (dx / d) * off, 0.9 + r * r * r * (soap ? 3.6 : 4.4)];
    if (seg.secret) q.secret = true;
    bubbles.push(q);
    foam(view.foams.getContext('2d'), view, q);
  }
}

/* ---- 起きたことを、音と文字に ---- */
const CRY = {
  sekken: ['つるっ', 'すってん', 'つるんっ', 'おっと'],
  nami: ['ざばーん', 'うわっ', 'ひゃあ'],
  okes: ['カポーン', 'こつん', 'おけっ'],
  hito: ['わわっ', 'あれ〜', 'ひゃあ', 'どんっ', 'なんで〜'],
};
const pick = (a) => a[Math.floor(Math.random() * a.length)];
function shout(x, y, text, size, color = '#ffffff', life = 0.9) {
  // 同じ所に文字が重なりすぎると、読めない
  if (words.filter((q) => q.t < 0.5 && Math.abs(q.x - x) < 56 && Math.abs(q.y - y) < 34).length > 1) return;
  for (const q of words) if (q.t < 0.5 && Math.abs(q.x - x) < 60 && Math.abs(q.y - y) < 20) y = q.y + (y < q.y ? -22 : 22);
  words.push({ x, y, text, size, color, life, t: 0, tilt: (Math.random() - 0.5) * 0.36 });
  if (words.length > 7) words.shift();
}
function hear(e) {
  switch (e.k) {
    case 'slip': {
      const p = e.p;
      const sv = Math.atan2(view.sw ? p.vx : p.vy, view.sw ? p.vy : p.vx);
      p.va = sv - Math.PI / 2;
      sfx.slip(e.n);
      const list = CRY[e.by] || CRY.hito;
      shout(e.x, e.y - 40, p.kind === 'sumo' ? 'どすこーい' : pick(list), p.kind === 'sumo' ? 30 : Math.min(25, 15 + e.n * 0.8), e.n > 4 ? '#ffe500' : '#ffffff');
      const f = $('fell');
      f.textContent = fell();
      f.classList.remove('pop');
      void f.offsetWidth;
      f.classList.add('pop');
      if (p.kind === 'sumo') quake = 1;
      if (ban && e.p.id === ban.lv.keep) shout(e.x, e.y + 24, 'あっ', 30, '#ff9d86', 1.4);
      else if (ban ? isWon(ban.lv, w) : w.fallen === goal && !replay) {
        $('goal').classList.add('ok');
        if (most() < goal && !replay) {
          sfx.goal();
          shout(150, 44, ban ? '全員！' : `目標の${goal}人！`, 30, '#ffe500', 1.6);
        }
      }
      if (w.fallen === total(w)) {
        sfx.all();
        quake = 0.7;
      }
      break;
    }
    case 'zabun':
      sfx.zabun(e.big);
      if (e.big) quake = 1;
      shout(e.x, e.y + 26, e.big ? 'ざっばーん' : 'ざぶーん', e.big ? 34 : 22, '#cdeeff');
      splash(e.x, e.y, e.big ? 26 : 12);
      break;
    case 'pile':
      sfx.pile();
      quake = Math.max(quake, 0.6);
      shout(e.x, e.y - 34, 'ガラガラッ', 27, '#ffe500');
      break;
    case 'oke':
      sfx.kapon();
      break;
    case 'kapon':
    case 'okewall':
      sfx.kapon();
      break;
    case 'don':
    case 'gotsu':
      sfx.don();
      break;
    case 'biku':
      sfx.don();
      shout(e.x, e.y - 62, 'ん？', 20);
      break;
    case 'wall':
      sfx.wall();
      break;
    case 'kame':
      sfx.kame();
      shout(e.x, e.y - 22, 'コン', 17);
      break;
    case 'pochan':
      sfx.pochan();
      shout(e.x, e.y + 22, 'ぽちゃん', 20, '#cdeeff');
      splash(e.x, e.y, 5);
      break;
    case 'settle':
      settled();
      break;
  }
}
let drops = [];
function splash(x, y, n) {
  for (let i = 0; i < n; i++) drops.push({ x, y, vx: (Math.random() - 0.5) * 120, vy: 20 + Math.random() * 90, z: 0, vz: 60 + Math.random() * 110, r: 1.5 + Math.random() * 3 });
}
function banSettled() {
  const { lv } = ban;
  const others = { ...w, people: w.people.filter((_, i) => i !== lv.keep) };
  const cut = breakOf(others);
  last = { bath: bath.name, path, cut: cut && cut.gap < 90 ? cut : null };
  ban.left = lv.people.map((_, i) => i).filter((i) => i !== lv.keep && isUp(w.people[i]));
  if (!replay) ban.n++;
  hud();
  if (replay || isWon(lv, w)) {
    wait = 1;
    return;
  }
  look = 1.7;
  const kept = lv.keep < 0 || isUp(w.people[lv.keep]);
  say(!kept ? '青い輪の人までつるっ。立つ所を変えてみよう' : `あと${ban.left.length}人。光っている人の立つ所を変えてみよう`);
}
function settled() {
  if (ban) return banSettled();
  const cut = breakOf(w);
  if (!replay) last = { bath: bath.name, path, cut: cut && cut.gap < 70 ? cut : null };
  if (!replay) tries.push({ n: w.fallen, shot: w.shots[0], turn: tries.length, w, trail, bubbles, cut: last.cut });
  hud();
  if (replay || tries.length === SOAPS || w.fallen === total(w)) {
    wait = 0.75;
    return;
  }
  look = 1.5;
  say(w.fallen ? `${w.fallen}人。立ったら、もう1個。いちばん多い1個が記録` : 'だれもすべらなかった。もう1個');
}
/** みんな立って、もとの所へもどる。桶もつみなおす。 */
function stand() {
  look = 0;
  path = [];
  rise = { t: 0, old: w.people };
  w = open(bath, tries.length);
  if (ban) hud();
}
function rising() {
  const u = Math.min(1, rise.t / 0.8);
  const e = u * u * (3 - 2 * u);
  const people = w.people.map((p, i) => {
    const o = rise.old[i];
    const y0 = o.st === 'bath' ? 72 : o.y;
    if (u < 0.2 && o.st === 'down') return { ...o, at: -99 };
    const dx = p.x - o.x;
    const dy = p.y - y0;
    const d = Math.sqrt(dx * dx + dy * dy);
    return { ...p, x: o.x + dx * e, y: y0 + dy * e, st: d > 4 && u < 0.97 ? 'walk' : 'stand', hx: dx / (d || 1), hy: dy / (d || 1) };
  });
  return { ...w, people, soaps: [], okes: [], waves: [] };
}

/* ---- 1コマ ---- */
function drama() {
  // 最後の1人に、なにかが近づいている
  if (calm.matches || w.fallen !== total(w) - 1) return 1;
  const p = w.people.find((q) => q.st === 'walk' || q.st === 'stand' || q.st === 'sit');
  if (!p) return 1;
  for (const b of [...w.soaps, ...w.people, ...w.okes]) {
    if (b === p || b.live === false || (b.vx === 0 && b.vy === 0) || (b.st && b.st !== 'slide')) continue;
    const dx = p.x - b.x;
    const dy = p.y - b.y;
    const d = Math.sqrt(dx * dx + dy * dy) - p.r;
    const v = Math.sqrt(b.vx * b.vx + b.vy * b.vy);
    const to = (b.vx * dx + b.vy * dy) / (v * (d + p.r) || 1);
    if (d < 74 && d > 0 && to > 0.86 && v > 55) return 0.24;
  }
  return 1;
}
function tick() {
  step(w);
  for (const e of w.events.slice()) hear(e);
  for (const s of w.soaps) {
    if (s.live) {
      track(s, 9, true);
      if (!replay && (!path.length || Math.hypot(path.at(-1)[0] - s.x, path.at(-1)[1] - s.y) > 5)) path.push([s.x, s.y]);
      lastSoap = s;
    }
  }
  for (const p of w.people) {
    if (p.st !== 'slide') continue;
    track(p, p.kind === 'sumo' ? 30 : p.kind === 'kodomo' ? 13 : 18, false);
    const v = Math.sqrt(p.vx * p.vx + p.vy * p.vy);
    p.va = (p.va || 0) + p.spin * DT * Math.min(1.4, v / 90);
  }
}
function skip() {
  // 見なおすときは、だれも打っていない時間をとばす
  const next = replay.shot;
  if (replay.done) return;
  while (w.t < next.t - 40) step(w);
  if (w.t >= next.t) {
    shoot(w, next.dx, next.dy);
    sfx.flick(80);
    replay.done = true;
    hud();
  }
}
let before = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - before) / 1000 || 0);
  before = now;
  if (app.dataset.screen !== 'play') return;
  const still = !$('sheet').hidden;
  if (!still) {
    clock += dt;
    pace += (drama() - pace) * Math.min(1, dt * 14);
    if (look > 0 && (look -= dt) <= 0) stand();
    if (rise && (rise.t += dt) >= 0.8) {
      rise = null;
      if (!ban) clearFloor(); // 番台は、前のあとを見て考える。つぎの石けんまで残す
      hud();
      if (ban) say(ban.left.length ? '「まだ」は、さっき立ったままだった人' : '');
      else say(tries.length === SOAPS - 1 ? 'さいごの1個' : '2個め');
    }
    if (!rise) acc += (dt * pace) / DT;
    let n = 0;
    while (acc >= 1 && n++ < 12) {
      acc -= 1;
      if (replay) skip();
      tick();
    }
    if (acc > 2) acc = 0;
    if (wait > 0 && (wait -= dt) <= 0) finish();
    quake = Math.max(0, quake - dt * 2.4);
    for (const q of words) q.t += dt;
    words = words.filter((q) => q.t < q.life);
    for (const d of drops) {
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      d.z += d.vz * dt;
      d.vz -= 420 * dt;
    }
    drops = drops.filter((d) => d.z >= 0);
  }
  paint(cx, view, true);
}
function paint(c, v, live) {
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.drawImage(v.room, 0, 0);
  const jx = live && !calm.matches && quake > 0 ? Math.sin(clock * 90) * quake * 5 * v.px : 0;
  const jy = live && !calm.matches && quake > 0 ? Math.cos(clock * 77) * quake * 4 * v.px : 0;
  c.translate(v.ox + jx, v.oy + jy);
  const fade = live && rise ? Math.max(0, 1 - rise.t / 0.6) : 1;
  const idling = live && ban && !ended && !replay && canShoot(w); // 番台が考えているあいだ
  c.globalAlpha = 0.5 * (idling ? 0.45 : ban ? 1 : fade);
  c.drawImage(v.bands, 0, 0);
  c.globalAlpha = idling ? 0 : fade;
  c.drawImage(v.foams, 0, 0);
  c.globalAlpha = 1;
  c.scale(v.s, v.s);
  // 前の1個の道。つぎの1個を打つまで
  const idle = live && !replay && !ended && last;
  if (idle && !w.shots.length && !rise) ghost(c, v, last, aim ? 0.85 : 0.6);
  water(c, v);
  if (idling && !rise) {
    if (!ban.held || ban.held.ok) soapWay(c, v, banAhead().soap, clock);
    soapShape(c, ...at(v, ...bath.start), 0, 1.15);
  } else if (!ban && live && !replay && !ended && !rise && canShoot(w)) {
    if (aim && aim.len >= 12) aimLine(c, v, bath, aim.dx, aim.dy, Math.min(100, aim.len), clock, [...w.people, ...w.piles]);
    else if (!save.baths[0].tries && where === 0 && !tries.length) teach(c, v);
    const [sx, sy] = at(v, bath.start[0], bath.start[1]);
    const k = aim ? 1.12 : 1 + Math.sin(clock * 5) * 0.05;
    let wob = 0;
    if (aim && aim.len >= 12) wob = Math.sin(clock * 40) * 0.05 * (aim.len / 100);
    soapShape(c, sx, sy, wob, k * 1.15);
  }
  // はじめの1人が、どちらへすべるか。その先は、読む
  const first = live && !replay && !ended && !rise && canShoot(w) && aim && aim.len >= 12 && ahead();
  if (ban && !ended && !rise && live && !replay) rings(c, v);
  scene(c, v, live && rise ? rising() : w, clock, { frac: live ? Math.min(1, acc) : 0, look: w.busy ? lastSoap : null });
  if (first) slideTo(c, v, first);
  if (idling && !rise && !(ban.held && !ban.held.ok)) {
    // はじめの何人か。最後の人の矢印は、すべりはじめだけ
    const { slides } = banAhead();
    slides.forEach((q) => q.length > 5 && slideTo(c, v, q, 0.72));
    slides.forEach((q, i) => {
      const [x, y] = at(v, ...q[0]);
      word(c, x + 19, y - 36, String(i + 1), 19, 0, '#ff8fab');
    });
    if (!banDone() && !ban.n && !ban.held && !ban.moved) pull(c, v);
  }
  // どこで切れたか。止まったあとと、終わりの床に
  const cut = live && !replay && (look > 0 ? last?.cut : ended?.top?.cut);
  if (cut) broke(c, v, cut, look > 0 ? 0.8 + 0.2 * Math.sin(clock * 9) : 0.9, (look > 0 ? w.fallen : ended.top.n) >= goal ? '全員まで、あと少し！' : 'あと少し！');
  c.fillStyle = '#d6f1ff';
  for (const d of drops) {
    const [x, y] = at(v, d.x, d.y);
    c.beginPath();
    c.arc(x, y - d.z, d.r, 0, 7);
    c.fill();
  }
  if (live) {
    for (const q of words) {
      const [x, y] = at(v, q.x, q.y);
      const u = q.t / q.life;
      const grow = u < 0.12 ? 0.5 + (u / 0.12) * 0.7 : u < 0.2 ? 1.2 - ((u - 0.12) / 0.08) * 0.2 : 1;
      const half = (q.text.length * q.size) / 2 + 4;
      const X = Math.max(half, Math.min((v.sw ? L : W) - half, x));
      word(c, X, Math.max(16, y - u * 14), q.text, q.size * grow, q.tilt, q.color, u > 0.75 ? (1 - u) * 4 : 1);
    }
  }
}
/** 足もとの輪: 黄色＝動かせる人、青＝すべらせない人、白い点線＝さっき立ったままだった人。 */
function rings(c, v) {
  const { lv, at: pos, left, hint, held, pick: on } = ban;
  const idle = canShoot(w);
  if (idle) for (let k = 0; k < hint; k++) ring(c, v, ...lv.answer[k], 15, 'here', clock);
  w.people.forEach((p, i) => {
    if (!isUp(p)) return;
    const k = lv.move.indexOf(i);
    if (i === lv.keep) ring(c, v, p.x, p.y, p.r, 'keep', clock);
    if (k >= 0 && idle) ring(c, v, p.x, p.y, p.r, held?.k === k && !held.ok ? 'no' : 'move', held?.k === k || (key.on && pos.length > 1 && on === k) ? 0 : clock);
    else if (idle && left.includes(i)) ring(c, v, p.x, p.y, p.r, 'left', clock);
    // 動かせて、すべらせない人（関取は壁）: 黄色の内がわに、青も重ねる
    if (i === lv.keep && k >= 0 && idle) ring(c, v, p.x, p.y, p.r - 6, 'keep', clock);
  });
}
/** はじめての人に: 光っている人を、指で引く */
function pull(c, v) {
  const u = (clock % 2.2) / 2.2;
  const go = Math.min(1, Math.max(0, (u - 0.2) / 0.5));
  const [x, y] = at(v, ...ban.at[0]);
  c.globalAlpha = u > 0.85 ? (1 - u) / 0.15 : 0.95;
  c.fillStyle = '#ffffff';
  c.strokeStyle = '#12312f';
  c.lineWidth = 2;
  c.beginPath();
  c.arc(x - go * 52, y - 14 + go * 30, 12, 0, 7);
  c.fill();
  c.stroke();
  c.globalAlpha = 1;
  word(c, x - 10, y + 48, '引いて動かす', 17, 0, '#ffe500');
}
let banSeen = { key: '', path: null };
function banAhead() {
  const id = `${ban.i}:${ban.n}:${ban.at}`;
  if (id !== banSeen.key) banSeen = { key: id, path: foretell(ban.lv, ban.at, seenAhead(ban.lv, ban.n)) };
  return banSeen.path;
}
let seen = { key: '', at: -1, path: null };
/** ねらいが変わったとき（動く人がいるので、止めていても1秒に10回）だけ、計算しなおす。 */
function ahead() {
  const key = `${aim.dx.toFixed(1)},${aim.dy.toFixed(1)},${tries.length},${where}`;
  if (key !== seen.key || clock - seen.at > 0.1 || clock < seen.at) seen = { key, at: clock, path: foresee(w, aim.dx, aim.dy) };
  return seen.path;
}
function water(c, v) {
  c.strokeStyle = 'rgba(255,255,255,0.5)';
  c.lineWidth = 1.6;
  c.lineCap = 'round';
  for (const t of bath.tubs || []) {
    for (let i = 0; i < 9; i++) {
      const u = ((i * 0.377 + 0.08) % 1) * t[2];
      const d = ((i * 0.618) % 1) * (t[3] - 22) + 8;
      const [x, y] = at(v, t[0] + u, t[1] + d);
      const s = 7 + Math.sin(clock * 1.3 + i) * 3;
      c.beginPath();
      c.moveTo(x - s, y);
      c.quadraticCurveTo(x - s / 2, y - 3, x, y);
      c.quadraticCurveTo(x + s / 2, y + 3, x + s, y);
      c.stroke();
    }
  }
}
/** はじめての人に、指の動かしかたを見せる。 */
function teach(c, v) {
  const u = (clock % 2.4) / 2.4;
  const pull = Math.min(1, Math.max(0, (u - 0.15) / 0.45));
  const gone = u > 0.72;
  if (pull > 0.1 && !gone) aimLine(c, v, bath, -8, 100, pull * 90, clock);
  const [x, y] = v.sw ? [330, 236] : [226, 356];
  const [dx, dy] = v.sw ? [62, -5] : [-5, 62];
  c.globalAlpha = gone ? Math.max(0, 1 - (u - 0.72) / 0.12) : 0.95;
  c.strokeStyle = '#ffffff';
  c.lineWidth = 3;
  c.setLineDash([2, 6]);
  c.beginPath();
  c.moveTo(x, y);
  c.lineTo(x + dx * pull, y + dy * pull);
  c.stroke();
  c.setLineDash([]);
  c.fillStyle = '#ffffff';
  c.strokeStyle = '#12312f';
  c.lineWidth = 2;
  c.beginPath();
  c.arc(x + dx * pull, y + dy * pull, gone ? 15 : 12, 0, 7);
  c.fill();
  c.stroke();
  c.globalAlpha = 1;
  word(c, v.sw ? x + 30 : x + 8, y - 22, gone ? 'はなす' : '引いて、', 17, 0, gone ? '#ffe500' : '#ffffff');
}

/* ---- 終わったとき ---- */
/** 3個とも、ほとんど同じ向きへはじいた。 */
function same(list) {
  if (list.length < SOAPS) return false;
  const [a, ...rest] = list.map((q) => [q.shot.dx, q.shot.dy]);
  return rest.every((b) => (a[0] * b[0] + a[1] * b[1]) / Math.sqrt((a[0] ** 2 + a[1] ** 2) * (b[0] ** 2 + b[1] ** 2)) > 0.992);
}
function voice(n, all) {
  if (n === all) return '番台「……石けん、1個だよね？」';
  if (n === 0) return '石けんはだれにも会わなかった。';
  if (all - n === 1) return 'その1人はなにも気づいていない。';
  if (n >= goal) return all - n <= 3 ? `すべらなかった${all - n}人が、助けおこしています。` : `目標の${goal}人に届いた。`;
  return same(tries) ? '番台「3個とも同じ向きだったね」' : `目標まであと${goal - n}人。`;
}
function finish() {
  if (replay) {
    const ai = replay.ai;
    replay = null;
    show();
    if (ai) {
      $('head').innerHTML = `AIは石けん1個で<em>${w.fallen}人</em>`;
      $('sub').textContent = `あなたは${ended.n === ended.all ? '全員' : `${ended.n}人`}。`;
    }
    return;
  }
  if (ban) return banFinish();
  const n = most();
  const all = total(w);
  const top = tries.find((q) => q.n === n);
  const row = where < 0 ? save.day : save.baths[where];
  if (where < 0 && row.on !== ymd()) Object.assign(row, { on: ymd(), n: 0, soaps: 0, tries: 0, one: 0 });
  const better = n > row.one;
  const first = row.tries === 0;
  row.tries++;
  if (better) row.one = n;
  if (where < 0) markDaily();
  keep();
  ended = { n, all, better: better && !first, top, list: tries.map((q) => q.n), line: voice(n, all) };
  if (n < goal) sfx.end();
  // 床には、いちばん多かった1個のあとを残す
  if (top.w !== w) {
    ({ w, trail, bubbles } = top);
    words = [];
    lastSoap = null;
    redraw();
  }
  show();
  send();
}
function banFinish() {
  const was = save.ban[ban.i];
  save.ban[ban.i] = was ? Math.min(was, ban.n) : ban.n;
  keep();
  ended = { n: ban.n, all: goal, top: null, was };
  show();
  send();
}
function banShow() {
  const { n, was } = ended;
  $('noren').hidden = true; // 数は見出しに出る。すべった床をかくさない
  $('head').innerHTML = `石けん<em>${n}個め</em>で全員`;
  const kept = ban.lv.keep >= 0 ? '青い輪の人だけが、立っている。' : n === 1 ? '番台「……いま、見てた？」' : '番台「そこに立っててって、言っただけ」';
  $('sub').textContent = `${kept}${was && was < n ? ` これまでは${was}個め。` : ''}`;
  const next = ban.i + 1 < BAN.length;
  $('next').hidden = !next;
  $('next').classList.toggle('main', next);
  $('again').classList.toggle('main', !next);
  $('ai').hidden = true;
  $('done').hidden = false;
  $('foot').hidden = true;
}
function show() {
  if (ban) return banShow();
  const { n, all, better, line, list, top } = ended;
  $('noren').hidden = false;
  const row = where < 0 ? save.day : save.baths[where];
  // のれん: 石けん1個に、布が1枚
  $('noren').innerHTML = list.map((k, i) => `<span class="${i === top.turn ? 'top' : ''}"><i></i><b>${k}</b></span>`).join('');
  $('noren').setAttribute('aria-label', list.map((k, i) => `${i + 1}個めは${k}人`).join('、'));
  $('head').innerHTML = n === all ? '石けん1個で<em>全員</em>' : `石けん1個で<em>${n}人</em>`;
  const mine = better ? 'これまででいちばん多い。' : row.one > n ? `これまでのいちばんは${row.one}人。` : '';
  $('sub').textContent = `${line}${mine ? ` ${mine}` : ''}`;
  const next = where >= 0 && where + 1 < BATHS.length && isOpen(where + 1);
  const ok = n >= goal;
  $('next').hidden = !next;
  $('next').classList.toggle('main', ok);
  $('again').classList.toggle('main', !ok || !next);
  $('ai').hidden = !(ok || row.tries >= 3);
  $('done').hidden = false;
  $('foot').hidden = true;
}
function watch(shot, turn, tag, ai) {
  replay = { shot, done: false, ai };
  w = open(bath, turn);
  clearFloor();
  $('done').hidden = true;
  $('foot').hidden = false;
  say(tag);
  hud();
}

/* ---- 結果を送る ---- */
function photo(plain = false) {
  const c = canvasOf(1280, 800);
  const g = c.getContext('2d');
  const s = 800 / W;
  const v = { s, ox: 80, oy: 0, sw: true, w: 1280, h: 800, px: 2 };
  v.room = canvasOf(1280, 800);
  room(v.room.getContext('2d'), v, bath, 2);
  v.bands = canvasOf(L * s, 800);
  v.foams = canvasOf(L * s, 800);
  for (const [l, list, draw] of [[v.bands, trail, band], [v.foams, bubbles, foam]]) {
    const k = l.getContext('2d');
    k.scale(s, s);
    for (const q of list) if (!q.secret) draw(k, v, q);
  }
  const spun = w.people.map((p) => p.va);
  if (!view.sw) for (const p of w.people) p.va = -(p.va || 0) - Math.PI / 2; // 床を寝かせたぶん
  paint(g, v, plain);
  w.people.forEach((p, i) => (p.va = spun[i]));
  if (plain) return c.toDataURL('image/jpeg', 0.9); // 一覧の絵を作るとき
  g.setTransform(1, 0, 0, 1, 0, 0);
  word(g, 1050, 640, ban ? `${ended.n}個め` : `${ended.n}人`, ban ? 130 : 170, -0.06, '#ffe500');
  word(g, 1040, 748, ban ? `の石けんで、${ended.all}人ぜんぶ` : ended.n === ended.all ? '石けん1個で全員' : `石けん1個で、${ended.all}人のうち`, 36, -0.03, '#ffffff');
  return c.toDataURL('image/jpeg', 0.86);
}
function send() {
  if (parent === window) return;
  const { n, all, line } = ended;
  const text = ban ? `せっけんすべり 番台になる「${bath.name}」\n立つ所を変えて、石けん${n}個めで${all}人ぜんぶ すべった` : `せっけんすべり「${bath.name}」\n${n === all ? `石けん1個で、${all}人ぜんぶ すべった` : `石けん1個で、${all}人のうち${n}人すべった`}\n${line}`;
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

/* ---- 操作 ---- */
let from = null;
const free = () => !ban && app.dataset.screen === 'play' && $('sheet').hidden && !replay && !ended && !rise && canShoot(w);
function pullOf(e) {
  const k = 100 / Math.max(90, Math.min(150, Math.min(innerWidth, innerHeight) * 0.3));
  const x = (e.clientX - from.x) * k;
  const y = (e.clientY - from.y) * k;
  const [dx, dy] = view.sw ? [y, x] : [x, y];
  const len = Math.sqrt(dx * dx + dy * dy);
  const m = len > 100 ? 100 / len : 1;
  return { dx: dx * m, dy: dy * m, len: Math.min(100, len) };
}
cv.addEventListener('pointerdown', (e) => {
  sfx.wake();
  if (look > 0) return stand(); // 待たずにつぎの1個へ
  if (ban) return grab(e);
  if (!free() || from) return;
  from = { id: e.pointerId, x: e.clientX, y: e.clientY };
  aim = { dx: 0, dy: 0, len: 0 };
  try {
    cv.setPointerCapture(e.pointerId);
  } catch {
    /* なくても遊べる */
  }
});
cv.addEventListener('pointermove', (e) => {
  if (ban?.held && e.pointerId === ban.held.id) return carry(e);
  if (from && e.pointerId === from.id) aim = pullOf(e);
});
function let_go(e) {
  if (ban?.held && e.pointerId === ban.held.id) return putDown();
  if (!from || e.pointerId !== from.id) return;
  const a = pullOf(e);
  from = null;
  aim = null;
  if (e.type === 'pointerup') fire(a);
}
cv.addEventListener('pointerup', let_go);
cv.addEventListener('pointercancel', let_go);
/* 番台: 人をつかんで、立つ所を変える */
const thinking = () => ban && app.dataset.screen === 'play' && $('sheet').hidden && !replay && !ended && !rise && canShoot(w);
const onFloor = (e) => {
  const x = (e.clientX * view.px - view.ox) / view.s;
  const y = (e.clientY * view.px - view.oy) / view.s;
  return [x, y];
};
function grab(e) {
  if (!thinking() || ban.held) return;
  const [x, y] = onFloor(e);
  let best = 46;
  let k = -1;
  ban.at.forEach((q, i) => {
    const [px, py] = at(view, ...q);
    const d = Math.hypot(px - x, (py - 20 - y) * 0.8); // 絵は足もとから上に立っている
    if (d < best) [best, k] = [d, i];
  });
  if (k < 0) return say('動かせるのは、光っている人だけ');
  const [px, py] = at(view, ...ban.at[k]);
  ban.held = { id: e.pointerId, k, ok: true, dx: px - x, dy: py - y };
  ban.pick = k;
  ban.moved = true;
  sfx.tick();
  try {
    cv.setPointerCapture(e.pointerId);
  } catch {
    /* なくても遊べる */
  }
}
function carry(e) {
  const { held } = ban;
  const [x, y] = onFloor(e);
  const [fx, fy] = view.sw ? [y + held.dy, x + held.dx] : [x + held.dx, y + held.dy];
  move(held.k, Math.round(fx / GRID) * GRID, Math.round(fy / GRID) * GRID);
}
/** 立てる所なら、そこへ。立てない所では、赤い輪で浮いているだけ（はなすと、さっきの所へもどる）。 */
function move(k, x, y) {
  const ok = canStand(ban.lv, ban.at, k, x, y);
  if (ok) ban.at[k] = [x, y];
  bath = bathOf(ban.lv, ban.at);
  w = open(bath);
  if (ban.held) {
    ban.held.ok = ok;
    if (!ok) Object.assign(w.people[ban.lv.move[k]], { x: Math.max(8, Math.min(W - 8, x)), y: Math.max(70, Math.min(L - 8, y)) });
  }
  return ok;
}
function putDown() {
  const { held } = ban;
  ban.held = null;
  if (!held.ok) say('そこには立てないので、手前にもどった');
  bath = bathOf(ban.lv, ban.at);
  w = open(bath);
}
function dropSoap() {
  if (look > 0) return stand();
  if (!thinking()) return;
  ban.held = null;
  sfx.wake();
  clearFloor();
  path = [];
  w = open(bath);
  shoot(w, ...ban.lv.shot);
  sfx.flick(80);
  say('');
  hud();
}
$('drop').addEventListener('click', dropSoap);
$('tip').addEventListener('click', () => {
  if (!thinking()) return;
  ban.hint++;
  say(`点線の「ここ」に、${ban.at.length > 1 ? 'だれか1人が' : ''}立つとうまくいく`);
  hud();
});
function banKey(e, turn, power) {
  if (!thinking()) return;
  const n = Number(e.key);
  if (n >= 1 && n <= ban.at.length) ban.pick = n - 1;
  else if (turn || power) {
    const [x, y] = ban.at[ban.pick];
    const [dx, dy] = view.sw ? [-(power || 0), turn || 0] : [turn || 0, -(power || 0)];
    const far = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].find((q) => canStand(ban.lv, ban.at, ban.pick, x + dx * GRID * q, y + dy * GRID * q)); // 人やしきりは、とびこえる
    if (far) move(ban.pick, x + dx * GRID * far, y + dy * GRID * far);
  } else if ((e.key === ' ' || e.key === 'Enter') && document.activeElement?.tagName !== 'BUTTON') return dropSoap();
  else return;
  key.on = true;
}
function fire(a) {
  if (!free() || !shoot(w, a.dx, a.dy)) return;
  sfx.flick(a.len);
  say('');
  hud();
}
let key = { a: 0, p: 80, on: false };
addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    if (!$('sheet').hidden) closeSheet();
    else if (app.dataset.screen === 'play') home();
    return;
  }
  if (e.key === 'm' || e.key === 'M') return toggleSound();
  if (app.dataset.screen !== 'play' || !$('sheet').hidden) return;
  if (e.key === 'r' || e.key === 'R') return restart();
  const turn = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
  const power = { ArrowUp: 1, ArrowDown: -1 }[e.key];
  if (turn || power || (e.key === ' ' && document.activeElement?.tagName !== 'BUTTON')) e.preventDefault();
  if (ban) return banKey(e, turn, power);
  if (!free()) return;
  if (turn || power) {
    key.on = true;
    key.a = Math.max(-1.5, Math.min(1.5, key.a + (turn || 0) * (e.shiftKey ? 0.015 : 0.05)));
    key.p = Math.max(20, Math.min(100, key.p + (power || 0) * 5));
    aim = keyAim();
  } else if (key.on && (e.key === ' ' || e.key === 'Enter') && document.activeElement?.tagName !== 'BUTTON') {
    fire(keyAim());
    aim = null;
  }
});
const keyAim = () => {
  const s = view.sw ? -1 : 1;
  return { dx: -Math.sin(key.a) * key.p * s, dy: Math.cos(key.a) * key.p, len: key.p };
};

/* ---- 画面の切りかえ ---- */
function home() {
  app.dataset.screen = 'title';
  notes();
}
function current() {
  const i = BATHS.findIndex((_, k) => isOpen(k) && !hit(k));
  return i < 0 ? 0 : i;
}
function notes() {
  const i = current();
  $('goNote').textContent = cleared() === BATHS.length ? `1個で全員は${ones()}軒` : `${i + 1}軒目 ${BATHS[i].name}`;
  const all = make(best(-1).seed).people.length;
  const d = save.day.on === ymd() ? save.day : { n: 0, tries: 0, one: 0 };
  $('dailyNote').textContent = d.one >= all ? '石けん1個で全員' : d.one ? `${all}人のうち ${d.one}人` : `${all}人。みんな同じ`;
  $('banNote').textContent = banDone() ? `${banDone()}/${BAN.length}軒` : 'お客の立つ所を変える';
  $('sound').setAttribute('aria-pressed', String(sound.on));
}
const banNow = () => {
  const i = save.ban.findIndex((n) => !n);
  return i < 0 ? 0 : i;
};
let after = null;
function rules(then) {
  after = then || null;
  save.rules = true;
  keep();
  $('card').className = '';
  $('card').innerHTML = `<h2 id="cardTitle">遊び方</h2>
    <ol class="how">
      <li>画面のどこでも引いてはなす。石けんが逆へすべる</li>
      <li>ねらうと出るピンクの矢印は、はじめの1人がすべる向き</li>
      <li>ふんだ人はすべる。すべった人にぶつかった人もすべる</li>
      <li>石けんは3個。1個ごとにみんな立ってやりなおす</li>
      <li>数えるのは、1個でいちばん多くすべった人数。1個で全員をめざす</li>
    </ol>
    <p class="note">湯船に人が落ちると、波が立ちます。<br />けがをする人はいません。</p>
    <button class="btn main" data-do="ok">${after ? 'はじめる' : 'とじる'}</button>`;
  $('sheet').hidden = false;
  $('card').querySelector('button').focus({ preventScroll: true });
}
function list() {
  after = null;
  $('card').className = 'wide';
  $('card').innerHTML = `<h2 id="cardTitle">銭湯をえらぶ</h2><ul class="list">${BATHS.map((b, i) => {
    const r = save.baths[i];
    const openNow = isOpen(i);
    const all = b.people.length;
    const state = every(i) ? '石けん1個で全員' : r.one ? `1個で${r.one}人／${all}人` : full(i) ? `前に${r.soaps}個で全員` : openNow ? `${all}人・目標${goalOf(b)}人` : 'まだ';
    return `<li><button data-bath="${i}" class="${every(i) ? 'full' : hit(i) ? 'hit' : ''}" ${openNow ? '' : 'disabled'}><b>${b.name}</b><span>${state}</span></button></li>`;
  }).join('')}</ul><button class="btn" data-do="ok">とじる</button>`;
  $('sheet').hidden = false;
}
function banList() {
  after = null;
  $('card').className = 'wide';
  const now = banDone() === BAN.length ? BAN.length : banNow();
  $('card').innerHTML = `<h2 id="cardTitle">番台になる</h2><p class="lead">石けんの向きは決まっている。お客さんの立つ所を変えて、1個で全員をすべらせる。</p><ul class="list">${BAN.map((b, i) => {
    const n = save.ban[i];
    const openNow = n || i <= now + 1;
    return `<li><button data-ban="${i}" class="${n ? 'hit' : i === now ? 'full' : ''}" ${openNow ? '' : 'disabled'}><b>${b.name}</b><span>${n ? `${n}個めで全員` : openNow ? `${need(b)}人・動かせるのは${b.move.length}人` : 'まだ'}</span></button></li>`;
  }).join('')}</ul><button class="btn" data-do="ok">とじる</button>`;
  $('sheet').hidden = false;
}
function closeSheet() {
  $('sheet').hidden = true;
  const f = after;
  after = null;
  if (f) f();
}
$('sheet').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (b?.dataset.bath) {
    $('sheet').hidden = true;
    play(Number(b.dataset.bath));
  } else if (b?.dataset.ban) {
    $('sheet').hidden = true;
    playBan(Number(b.dataset.ban));
  } else if (b || e.target === $('sheet')) closeSheet();
});
function play(i) {
  sfx.wake();
  sfx.tick();
  save.rules = true;
  begin(i);
}
function playBan(i) {
  sfx.wake();
  sfx.tick();
  beginBan(i);
}
function toggleSound() {
  sound.on = !sound.on;
  save.mute = !sound.on;
  $('sound').setAttribute('aria-pressed', String(sound.on));
  keep();
  if (sound.on) sfx.tick();
}
$('go').addEventListener('click', () => play(current()));
$('goDaily').addEventListener('click', () => play(-1));
$('goList').addEventListener('click', list);
$('goBan').addEventListener('click', () => (banDone() ? banList() : playBan(0)));
$('goHelp').addEventListener('click', () => rules());
// 前の15面は、「石けんは止まれない」という別のゲームになった
$('goOld').addEventListener('click', () => (top.location.href = new URL('../../games/tomarenai/', location.href).href));
$('home').addEventListener('click', home);
$('sound').addEventListener('click', toggleSound);
$('again').addEventListener('click', restart);
$('next').addEventListener('click', () => (ban ? beginBan(ban.i + 1) : begin(where + 1)));
$('see').addEventListener('click', () => ban ? watch({ t: 0, dx: ban.lv.shot[0], dy: ban.lv.shot[1] }, 0, 'うまくいった1個。') : watch(ended.top.shot, ended.top.turn, `いちばん多かった1個。`));
$('ai').addEventListener('click', () => {
  const b = best(where);
  watch(b, 0, 'AIが見つけた1個。', true);
});
document.addEventListener('visibilitychange', () => (before = performance.now()));

notes();
layout();
requestAnimationFrame(frame);

// 調べるとき用（画面の検査から使う）
globalThis.sekken = { beginBan, move: (k, x, y) => move(k, x, y), state: () => ({ ban, w, where, ended, view, tries, rise, look }), begin, shoot: (dx, dy) => fire({ dx, dy, len: 100 }), photo };
