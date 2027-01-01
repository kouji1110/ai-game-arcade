/*
 * 歩いてとどく年賀状（/tools/aruku-nenga/）。
 * かく → 練習する → 一言をそえる → リンクを送る。もらった人は、いまどこを歩いているかを見て、着いたら受けとる。
 */
import { INKS, creature, stroke } from './draw.js';
import { CARD, COLORS, cardWords, paintCard, standing } from './nenga-card.js';
import { LONGEST, clean, pack, slim, unpack } from './nenga-code.js';
import { HERD } from './nenga-herd.js';
import { NEW_YEAR, NIGHT, lightAt, luck, paintHome, paintRoad, parcel } from './nenga-road.js';
import { KINDS, createWalker, kindOf, leftText, lengthText, newYear, paceOf, tomorrow, townText, whereIs } from './nenga-walk.js';
import { MAX_STROKES, PAPER, buildRig, lengthOf } from './rig.js';
import { FPS, courseOf, createSim, geneLength, run } from './sim.js';
import { RUBBER, erase, mirror, toolRow } from './tools.js';
import { startWork } from './work.js';

const $ = (id) => document.getElementById(id);
const page = document.body;
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const css = getComputedStyle(document.documentElement);
const fonts = { display: css.getPropertyValue('--display').trim() || 'sans-serif', sans: css.getPropertyValue('--sans').trim() || 'sans-serif' };
const SENT = 'tool:aruku-nenga:sent';
const BARN = 'rakugaki-aruku:save';
const read = (key) => {
  try {
    return JSON.parse(localStorage.getItem(key));
  } catch {
    return null;
  }
};
const sent = () => {
  const list = read(SENT);
  return (Array.isArray(list) ? list : []).filter((q) => q && typeof q.code === 'string' && Number.isFinite(q.depart) && Number.isFinite(q.due) && q.pace > 0);
};

/* ---- 景色 ---- */
const road = $('road');
const c = road.getContext('2d');
const view = { w: 0, h: 0, mid: 0, low: 0, scale: 1, to: null };
/** 画面にいる子。at は道の場所（100 で 1m）。 */
let actors = [];
let scene = { base: 0, cam: 0, marks: true, light: null, home: null, stop: Infinity, still: false };
let prints = [];
let bubble = null;
let blink = 0;

/** 下（広い画面では右）の案内がない所に、道がおさまるように。 */
function measure(jump = false) {
  const r = Math.min(2, devicePixelRatio || 1);
  const [w, h] = [road.clientWidth, road.clientHeight];
  if (road.width !== Math.round(w * r) || road.height !== Math.round(h * r)) Object.assign(road, { width: Math.round(w * r), height: Math.round(h * r) });
  Object.assign(view, { w, h, r });
  const panel = document.querySelector('.an-step:not([hidden])')?.getBoundingClientRect();
  // 家に着くところは、広い画面でも、案内は下
  const wide = w >= 900 && page.dataset.screen !== 'come';
  const [fw, fh] = wide ? [panel ? panel.left : w, h] : [w, Math.max(120, panel ? panel.top + scrollY : h)];
  const tall = scene.home ? 560 : 440;
  const room = page.dataset.screen === 'write' || page.dataset.screen === 'draw' ? 0.88 : wide ? 0.72 : 0.8;
  const scale = Math.min(w >= 900 ? 1.3 : 1, fw / (scene.home ? 760 : 620), (fh * room) / tall);
  // 道ばたの札が、下の字にかからないように
  const low = wide || !scene.marks ? fh * room : Math.min(fh * room, fh - 158 * scale);
  page.style.setProperty('--free', `${fh}px`);
  view.to = { mid: fw / 2, low, scale };
  if (jump || !view.low || calm.matches) Object.assign(view, view.to);
}
addEventListener('resize', () => measure());
const sizes = new ResizeObserver(() => measure());
for (const s of document.querySelectorAll('.an-step')) sizes.observe(s);

const xOf = (a) => scene.base + (a.walker ? a.walker.at : a.sim.center());
function put(list, more = {}) {
  actors = list;
  prints = [];
  bubble = null;
  scene = { base: 0, marks: true, light: null, home: null, stop: Infinity, still: false, ...more };
  scene.cam = (list.length ? xOf(list[list.length - 1]) : 0) + (more.look || 0);
}
const walking = (rig, genes, more) => ({ rig, walker: createWalker(rig, genes), parcel: true, ...more });

function stepAll() {
  for (const a of actors) {
    if (a.stopped) continue;
    const before = a.walker?.falls;
    const s = a.walker ? (a.walker.step(), a.walker.sim) : (a.sim.step(), a.sim);
    if (a.walker && a.walker.falls !== before) bubble = { text: 'よいしょ', until: performance.now() + 1100 };
    if (a.ghost) continue;
    // 地面についた足が、雪に残る
    s.touching.forEach((on, i) => {
      if (!on) return;
      const x = scene.base + (a.walker ? a.walker.base - s.start : 0) + s.x[i];
      if (!prints.some((p) => Math.abs(p - x) < 16)) prints.push(x);
    });
    if (prints.length > 90) prints = prints.slice(-90);
    if (xOf(a) >= scene.stop && s.gap() < 2) {
      a.stopped = true;
      a.onStop?.();
    }
  }
}
function drawActor(a) {
  const sim = a.walker ? a.walker.sim : a.sim;
  c.save();
  // 画面のまん中が cam。その子の中の座標を、道の場所に合わせる
  c.translate(scene.base + (a.walker ? a.walker.base - sim.start : 0) - scene.cam, 0);
  creature(c, a.rig, sim, { ghost: a.ghost ? '#ffb99a' : '', blink: blink > 0 });
  if (a.parcel && !a.ghost) parcel(c, a.rig, sim, COLORS[letter.color].ground);
  c.restore();
}
function paint(now) {
  const { w, h, r, mid, low, scale } = view;
  c.setTransform(r, 0, 0, r, 0, 0);
  const light = scene.light || lightAt(Date.now());
  const snowy = luck(Math.floor(Date.now() / 7200e3), 3) < 0.45 && !calm.matches;
  paintRoad(c, {
    at: scene.cam, w, h, scale, low, mid, light, marks: scene.marks, prints, t: now / 1000,
    flakes: scene.snow || (snowy && !scene.light) ? Math.min(1, w / 900 + 0.2) : 0,
    sun: scene.light === NEW_YEAR ? { x: mid / w + (scene.home ? -0.1 : 0), y: 0.6, r: 0.2, color: '#e0432b' } : null,
  });
  c.save();
  c.translate(mid, low);
  c.scale(scale, scale);
  if (scene.home) {
    c.save();
    c.translate(scene.home.x - scene.cam, 0);
    paintHome(c, light, scene.home.name, scene.home.kind);
    c.restore();
  }
  actors.forEach(drawActor);
  const a = actors[actors.length - 1];
  if (bubble && bubble.until > now && a) {
    c.font = `800 30px ${fonts.sans}`;
    const wide = c.measureText(bubble.text).width + 44;
    const [x, y] = [xOf(a) - scene.cam + (bubble.dx || 0), bubble.y || -330];
    c.beginPath();
    c.roundRect(x - wide / 2, y, wide, 58, 29);
    c.fillStyle = '#fffdf6';
    c.fill();
    c.lineWidth = 5;
    c.strokeStyle = INKS[0];
    c.stroke();
    c.fillStyle = INKS[0];
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(bubble.text, x, y + 31);
  }
  c.restore();
}
let then = 0;
let late = 0;
let tick = null; // いまの画面がコマごとにすること
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.1, (now - then) / 1000 || 0);
  then = now;
  late += dt;
  while (late >= 1 / FPS) {
    if (!scene.still) stepAll();
    late -= 1 / FPS;
  }
  tick?.(now, dt);
  blink = blink > 0 ? blink - dt : Math.random() < dt / 3.2 ? 0.13 : 0;
  const lead = actors[actors.length - 1];
  const ease = 1 - Math.exp(-dt * 5);
  if (lead) scene.cam += ((scene.look ?? 0) + xOf(lead) - scene.cam) * (scene.home ? 1 - Math.exp(-dt * 2.4) : ease);
  if (view.to) for (const k of ['mid', 'low', 'scale']) view[k] += (view.to[k] - view[k]) * ease;
  paint(now);
}

/* ---- 画面 ---- */
let back = null; // もどる を押したときにすること
function go(name, { prev = null, focus = true } = {}) {
  work?.stop();
  work = null;
  tick = null;
  page.dataset.screen = name;
  for (const s of document.querySelectorAll('.an-step')) s.hidden = s.dataset.step !== name;
  back = prev;
  $('home').hidden = !!prev;
  $('back').hidden = !prev;
  scrollTo(0, 0);
  measure(!view.low);
  if (focus) document.querySelector('.an-step:not([hidden]) h1, .an-step:not([hidden]) h2')?.focus({ preventScroll: true });
}
$('back').onclick = () => back?.();

/* ---- だれに、とどけてもらうか ---- */
/** とどける子と、手紙の中身。 */
const letter = { strokes: null, genes: null, name: '', to: '', from: '', say: '', color: 0, trips: 1, walked: 0, back: false, now: location.search.includes('sugu') };
let rig = null;
let pace = 0;
const pets = (() => {
  const list = read(BARN)?.pets;
  return (Array.isArray(list) ? list : []).flatMap((p) => {
    try {
      const strokes = slim(p.strokes);
      const body = buildRig(strokes);
      if (!body?.hinges.length) return [];
      // 広場で、前へ歩くように練習した動きをさがす
      const g = ['stand:hiroba', 'far+stand:hiroba', 'far:hiroba', 'stand:hiroba:touch', 'far:hiroba:touch'].map((k) => [k, p.learned?.[k]?.g]).find(([k, v]) => Array.isArray(v) && v.length === geneLength(body, k.endsWith(':touch') ? 'touch' : ''))?.[1];
      return [{ name: clean(p.name, LONGEST.name), strokes, genes: g || null }];
    } catch {
      return [];
    }
  }).slice(-8).reverse();
})();
const team = [...HERD, ...pets];
let chosen = null;
function thumb(canvas, strokes) {
  const body = buildRig(strokes);
  const r = Math.min(2, devicePixelRatio || 1);
  Object.assign(canvas, { width: 64 * r, height: 52 * r });
  const k = canvas.getContext('2d');
  const { x0, x1, y0, y1 } = body.box;
  const s = Math.min(54 / (x1 - x0 + 14), 44 / (y1 - y0 + 14));
  const sim = standing(body);
  k.scale(r, r);
  k.translate(32 - ((x0 + x1) / 2 - sim.mid) * s, 26 + ((y1 - y0) / 2) * s);
  k.scale(s, s);
  creature(k, body, sim);
}
function choose(p) {
  chosen = p;
  [...$('team').children].forEach((b) => b.setAttribute('aria-pressed', String(b.pet === p)));
  rig = buildRig(p.strokes);
  put([p.genes ? walking(rig, p.genes) : { rig, sim: standing(rig), parcel: true }], { marks: false, still: !p.genes });
}
for (const p of team) {
  const b = document.createElement('button');
  b.type = 'button';
  b.pet = p;
  const k = document.createElement('canvas');
  b.append(k, Object.assign(document.createElement('span'), { textContent: p.name || 'らくがき' }));
  b.onclick = () => choose(p);
  $('team').append(b);
  thumb(k, p.strokes);
}
function openWho(focus = true) {
  Object.assign(letter, { trips: 1, walked: 0, back: false, to: '', from: letter.from, say: '' });
  go('who', { focus });
  choose(chosen || team[0]);
  const list = sent().filter((q) => q.due > Date.now() - 3 * 86400e3).slice(-3).reverse();
  $('sent').hidden = !list.length;
  $('sentList').replaceChildren(...list.map((q) => {
    const a = document.createElement('a');
    const at = whereIs(q, q.pace, Date.now());
    a.href = `?dashita#${q.code}`;
    a.textContent = `${q.to ? `${q.to}へ` : 'だれかへ'}　${at.arrived ? '着きました' : `いま ${lengthText(at.m)}`}`;
    return a;
  }));
  measure();
}
$('goDraw').onclick = () => openDraw();
$('pick').onclick = () => {
  letter.name = chosen.name;
  letter.strokes = chosen.strokes;
  if (!chosen.genes) return train();
  letter.genes = chosen.genes;
  openWrite(openWho);
};

/* ---- かく ---- */
let strokes = [];
let color = 10;
let pen = null;
let past = [];
const NAMES = ['くろ', 'あか', 'あお', 'きいろ', 'みどり', 'オレンジ', 'みずいろ', 'むらさき', 'ピンク', 'ちゃいろ', 'しろ'];
const ring = (x, y, rx, ry) => Array.from({ length: 40 }, (_, i) => [x + rx * Math.cos((i / 39) * 6.2832), y + ry * Math.sin((i / 39) * 6.2832)]);
const GUIDE = [ring(160, 136, 82, 52), ring(268, 96, 28, 32), [[112, 172], [106, 254]], [[214, 172], [222, 254]]];
const pens = toolRow($('pens'), () => {});
function paintPaper() {
  const p = $('paper');
  const r = Math.min(2, devicePixelRatio || 1);
  const [w, h] = [Math.round(p.clientWidth * r), Math.round(p.clientHeight * r)];
  if (p.width !== w || p.height !== h) Object.assign(p, { width: w, height: h });
  const k = p.getContext('2d');
  k.setTransform(1, 0, 0, 1, 0, 0);
  k.clearRect(0, 0, w, h);
  k.setTransform(w / PAPER.w, 0, 0, w / PAPER.w, 0, 0);
  k.fillStyle = '#fffdf6';
  k.fillRect(0, 262, PAPER.w, 40);
  if (!strokes.length && !pen) {
    k.setLineDash([11, 12]);
    k.lineWidth = 6;
    k.lineCap = 'round';
    k.strokeStyle = 'rgb(29 27 34 / 0.26)';
    for (const line of GUIDE) {
      k.beginPath();
      line.forEach((q, i) => (i ? k.lineTo(q[0], q[1]) : k.moveTo(q[0], q[1])));
      k.stroke();
    }
    k.setLineDash([]);
  }
  const body = strokes.length ? buildRig(strokes) : null;
  if (body) {
    const sim = standing(body);
    k.save();
    k.translate(sim.mid, sim.low);
    creature(k, body, sim);
    k.restore();
  } else for (const s of strokes) stroke(k, s.pts, INKS[s.c], false, false, undefined, s.w);
  if (pen && !pen.rubber && pen.pts.length > 1) stroke(k, pen.pts, INKS[pen.c], false, false, undefined, pen.w);
  if (pen?.rubber) {
    k.beginPath();
    k.arc(pen.pts[0][0], pen.pts[0][1], RUBBER, 0, 7);
    k.lineWidth = 2;
    k.strokeStyle = INKS[0];
    k.stroke();
  }
  const ready = !!body?.hinges.length;
  $('drawTip').textContent = !strokes.length ? '羊でも、羊でなくても。体に足をつけると、歩けます。' : !body ? 'もう少し大きくかくと、立てます。' : !ready ? '体ができました。線をつけると、足になります。' : '歩けます。もっとかきたしても、いいです。';
  $('drawn').setAttribute('aria-disabled', String(!ready));
  $('undo').setAttribute('aria-disabled', String(!past.length));
  $('flip').setAttribute('aria-disabled', String(!strokes.length || strokes.length >= MAX_STROKES));
  $('wipe').setAttribute('aria-disabled', String(!strokes.length));
  return body;
}
/** かいたものが、そのまま上の道に立つ。 */
function stand() {
  const body = paintPaper();
  if (body) put([{ rig: body, sim: standing(body), parcel: true }], { marks: false, still: true });
  else put([], { marks: false, still: true });
}
const at = (e) => {
  const b = $('paper').getBoundingClientRect();
  const v = (n, max) => Math.round(Math.max(6, Math.min(max - 6, n)));
  return [v(((e.clientX - b.left) / b.width) * PAPER.w, PAPER.w), v(((e.clientY - b.top) / b.height) * PAPER.h, 262)];
};
const change = (next) => {
  past = [...past, strokes].slice(-40);
  strokes = next;
  stand();
};
const rub = (p) => {
  pen.pts = [p];
  strokes = erase(strokes, p, MAX_STROKES);
};
// 紙の上だけ、指をなぞっても画面を動かさない。この画面は、いつも1画面に収まる
$('paper').addEventListener('pointerdown', (e) => {
  e.preventDefault();
  if (pen || (!pens.rubber && strokes.length >= MAX_STROKES)) return;
  $('paper').setPointerCapture(e.pointerId);
  pen = { id: e.pointerId, c: color, w: pens.w, rubber: pens.rubber, before: strokes, pts: [at(e)] };
  if (pen.rubber) rub(pen.pts[0]);
  paintPaper();
});
$('paper').addEventListener('pointermove', (e) => {
  if (!pen || e.pointerId !== pen.id) return;
  for (const q of e.getCoalescedEvents?.() || [e]) {
    const p = at(q);
    if (pen.rubber) {
      rub(p);
      continue;
    }
    const last = pen.pts[pen.pts.length - 1];
    if (Math.hypot(p[0] - last[0], p[1] - last[1]) >= 4) pen.pts.push(p);
  }
  paintPaper();
});
const lift = (e) => {
  if (!pen || e.pointerId !== pen.id) return;
  const { c: ink, w, pts, rubber, before } = pen;
  pen = null;
  if (rubber) {
    if (before !== strokes) past = [...past, before].slice(-40);
    if (!strokes.length) pens.stop();
    stand();
  } else if (pts.length > 1 && lengthOf(pts) >= 8) change([...strokes, { c: ink, w, pts }]);
  else paintPaper();
};
$('paper').addEventListener('pointerup', lift);
$('paper').addEventListener('pointercancel', lift);
[10, 0, 1, 5, 3, 4, 6, 2, 7, 8, 9].forEach((i) => {
  const b = document.createElement('button');
  b.type = 'button';
  b.style.setProperty('--c', INKS[i]);
  b.setAttribute('aria-label', NAMES[i]);
  b.setAttribute('aria-pressed', String(i === color));
  b.onclick = () => {
    color = i;
    pens.stop();
    [...$('inks').children].forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
  };
  $('inks').append(b);
});
const off = (id) => $(id).getAttribute('aria-disabled') === 'true';
$('undo').onclick = () => {
  if (!past.length) return;
  strokes = past.pop();
  stand();
};
$('flip').onclick = () => {
  const twin = !off('flip') && mirror(strokes);
  if (twin) change([...strokes, twin]);
};
$('wipe').onclick = () => strokes.length && change([]);
$('drawn').onclick = () => {
  if (off('drawn')) return;
  letter.strokes = slim(strokes);
  letter.name = '';
  train();
};
function openDraw() {
  go('draw', { prev: openWho });
  stand();
}

/* ---- 練習 ---- */
let work = null;
let school = { from: null, floor: -Infinity, base: 0, seed: 1 };
const LOOK = 2.2; // 1つの回を見せる秒数
function train(more = false) {
  const again = strokes.length && letter.name === '' ? openDraw : openWho;
  go('train', { prev: again });
  rig = buildRig(letter.strokes);
  if (!more) school = { from: null, floor: -Infinity, base: 0, seed: 1 + Math.floor(Math.random() * 1e6) };
  const notes = [];
  $('trainDone').hidden = true;
  $('skip').hidden = false;
  $('skip').textContent = 'とばす';
  $('trainBig').textContent = `${school.base + 1}回目`;
  $('trainSay').textContent = more ? 'つづきから、練習します。' : 'まだ歩きかたを知りません。';
  put([{ rig, sim: standing(rig) }], { marks: true, still: true });
  let shown = 0;
  let clock = 0;
  let best = -Infinity;
  let hurry = false;
  $('skip').onclick = () => {
    hurry = true;
    $('skip').textContent = 'いそいで練習しています…';
  };
  work = startWork({ strokes: letter.strokes, course: 'hiroba', praise: 'stand', seed: school.seed + school.base * 131, rounds: 30, from: school.from, floor: school.floor }, (n) => notes.push(n));
  tick = (_, dt) => {
    clock += dt;
    const end = notes.find((n) => n.round === 30);
    if (end && (hurry || (shown === 30 && clock > LOOK))) return learned(end.best);
    const next = !hurry && (clock > LOOK || !shown) && notes.find((n) => n.round > shown);
    if (!next) return;
    shown = next.round;
    clock = 0;
    put([...next.ghosts.map((g) => ({ rig, sim: createSim(rig, g, courseOf('hiroba')), ghost: true })), { rig, sim: createSim(rig, next.hero.genes, courseOf('hiroba')) }], { marks: true });
    $('trainBig').textContent = `${school.base + shown}回目`;
    if (next.hero.score > best + 0.3 && shown > 1) $('trainSay').textContent = 'いままでで、いちばん！';
    else if (shown > 1) $('trainSay').textContent = ['ころんでまた立って。', 'いろいろ、ためしています。', '少しずつ変えています。'][shown % 3];
    best = Math.max(best, next.hero.score);
  };
}
function learned(b) {
  work?.stop();
  tick = null;
  school = { ...school, from: b.genes, floor: b.score, base: school.base + 30 };
  letter.genes = b.genes;
  pace = paceOf(rig, b.genes);
  put([walking(rig, b.genes)], { marks: true });
  $('trainBig').textContent = `1分で ${lengthText(pace)}`;
  $('trainSay').textContent = pace < 8 ? '歩きました。ゆっくりですが、その分だけ早めに出ます。' : `${school.base}回の練習で歩けるようになりました。だれも教えていません。`;
  $('skip').hidden = true;
  $('trainDone').hidden = false;
  measure();
  $('trainGo').focus({ preventScroll: true });
}
$('trainMore').onclick = () => train(true);
$('trainGo').onclick = () => openWrite(train);

/* ---- 書く ---- */
const SAY = { nenga: ['今年もよろしくお願いします', 'ことしも、いっしょに遊ぼうね', '会いに行けないので、代わりに歩いてもらいました'], xmas: ['ケーキはもう食べた？', 'トナカイは休みなので、この子に行ってもらいます', '会いに行けないので、代わりに歩いてもらいました'], letter: ['元気ですか', '近くまで来たので、よりました', '会いに行けないので、代わりに歩いてもらいました'] };
COLORS.forEach((q, i) => {
  const b = document.createElement('button');
  b.type = 'button';
  b.style.setProperty('--c', q.ground);
  b.style.setProperty('--d', q.disc);
  b.setAttribute('aria-label', q.name);
  b.onclick = () => {
    letter.color = i;
    mark();
  };
  $('colors').append(b);
});
const mark = () => {
  [...$('colors').children].forEach((b, i) => b.setAttribute('aria-pressed', String(i === letter.color)));
  $('whenLater').setAttribute('aria-pressed', String(!letter.now));
  $('whenNow').setAttribute('aria-pressed', String(letter.now));
};
for (const [id, now] of [['whenLater', false], ['whenNow', true]]) $(id).onclick = () => {
  letter.now = now;
  mark();
  ideas();
};
let writeFrom = openWho;
if (!newYear(Date.now())) $('lead').textContent = 'リンクを送ると、この羊が相手の所まで歩いて、あしたの朝7時に着きます。';
function openWrite(prev) {
  writeFrom = prev === train ? () => (go('train', { prev: strokes.length && !letter.name ? openDraw : openWho }), put([walking(rig, letter.genes)], { marks: true })) : prev;
  go('write', { prev: writeFrom });
  rig = buildRig(letter.strokes);
  put([walking(rig, letter.genes)], { marks: false });
  pace = paceOf(rig, letter.genes);
  const ny = newYear(Date.now());
  $('whenLater').textContent = ny ? '元日の0時に' : 'あしたの朝7時に';
  $('whenNow').textContent = kindOf(Date.now()) === 'xmas' ? 'すぐに（クリスマス）' : 'すぐに';
  ideas();
  $('to').value = letter.to;
  $('from').value = letter.from;
  $('say').value = letter.say;
  $('pet').value = letter.name;
  mark();
}
/** 着く日に合った一言。 */
function ideas() {
  const words = SAY[kindOf(letter.now ? Date.now() : newYear(Date.now()) || tomorrow(Date.now()))];
  $('say').placeholder = `例: ${words[0]}`;
  $('ideas').replaceChildren(...words.slice(1).map((t) => {
    const b = Object.assign(document.createElement('button'), { type: 'button', textContent: t });
    b.onclick = () => ($('say').value = t);
    return b;
  }));
}
$('write').onsubmit = (e) => {
  e.preventDefault();
  Object.assign(letter, { to: clean($('to').value, LONGEST.to).replace(/へ$/, ''), from: clean($('from').value, LONGEST.from), say: clean($('say').value, LONGEST.say, true), name: clean($('pet').value, LONGEST.name) });
  openSend();
};

/* ---- 送る ---- */
let code = '';
let ready = null;
function openSend() {
  const depart = Math.floor(Date.now() / 60000) * 60000;
  const due = letter.now ? depart : newYear(depart) || tomorrow(depart);
  code = pack({ ...letter, depart, due });
  ready = unpack(code);
  go('send', { prev: () => openWrite(writeFrom) });
  put([], { marks: false });
  const all = whereIs(ready, pace, due).all;
  showCard({ ...ready }, letter.walked + all, false);
  const who = letter.name || 'この子';
  $('sendPre').textContent = letter.now ? '' : `${kindOf(due) === 'nenga' && newYear(depart) ? '元日の0時' : 'あしたの朝7時'}までに歩くのは`;
  $('sendBig').textContent = letter.now ? 'すぐにとどきます' : lengthText(all);
  $('sendSay').textContent = letter.now ? `リンクをひらくと、${who}が歩いて入ってきます。` : 'もらった人はいまどこまで来たかをいつでも見られます。';
  $('cardBox').classList.remove('big');
  $('copied').textContent = '';
  $('look').href = `#${code}`;
  $('share').hidden = !navigator.share;
  $('copy').classList.toggle('btn-hi', !navigator.share);
  measure();
}
const link = () => `${location.origin}${location.pathname}#${code}`;
function remember() {
  const list = sent().filter((q) => q.code !== code);
  try {
    localStorage.setItem(SENT, JSON.stringify([...list, { to: letter.to, name: letter.name, depart: ready.depart, due: ready.due, pace, code }].slice(-20)));
  } catch {
    /* おぼえられなくても、送れる */
  }
}
$('share').onclick = async () => {
  remember();
  try {
    await navigator.share({ title: '歩いてとどく年賀状', text: `${letter.from ? `${letter.from}から、` : ''}${letter.back ? '返事' : KINDS[kindOf(ready.due)]}が歩いてきます。`, url: link() });
    $('copied').textContent = '送りました。いまどこを歩いているかは、このページで見られます。';
  } catch {
    /* やめた */
  }
};
$('copy').onclick = async () => {
  remember();
  try {
    await navigator.clipboard.writeText(link());
    $('copied').textContent = 'リンクをコピーしました。トークやメールに貼ってください。';
  } catch {
    $('linkText').hidden = false;
    $('linkText').value = link();
    $('linkText').select();
    $('copied').textContent = 'このリンクを長押しでコピーしてください。';
  }
};

/* ---- はがき ---- */
function showCard(card, m, fly) {
  const k = $('card');
  Object.assign(k, { width: CARD.w, height: CARD.h });
  const draw = () => paintCard(k.getContext('2d'), card, buildRig(card.strokes), { m, ...fonts });
  draw();
  // 見出しの書体は、あとから届くことがある
  document.fonts?.load(`800 100px ${fonts.display}`, 'あけましておめでとうメリークリスマス歩0123456789').then(draw, () => {});
  k.setAttribute('aria-label', cardWords(card));
  $('cardBox').classList.toggle('fly', fly && !calm.matches);
}
// 送る前に、大きくして読みなおせる
$('cardBox').onclick = () => page.dataset.screen === 'send' && $('cardBox').classList.toggle('big');
$('save').onclick = () => $('card').toBlob(async (blob) => {
  const file = new File([blob], 'nenga.png', { type: 'image/png' });
  try {
    if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) return await navigator.share({ files: [file] });
  } catch {
    return;
  }
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: file.name });
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
});

/* ---- もらった人の画面 ---- */
let got = null;
function openWalk() {
  // 自分が出したものを見るとき
  const mine = location.search.includes('dashita');
  rig = buildRig(got.strokes);
  pace = paceOf(rig, got.genes);
  letter.color = got.color;
  go('walk');
  const kind = got.back ? '返事' : KINDS[kindOf(got.due)];
  $('walkWho').textContent = mine ? `${got.to ? `${got.to}への` : ''}${kind}は、いまここです` : `${got.from ? `${got.from}から、` : ''}${kind}が歩いてきます`;
  const day = new Date(got.due + 9 * 3600e3);
  const h = day.getUTCHours();
  $('walkWhen').textContent = `${day.getUTCMonth() + 1}月${day.getUTCDate()}日の${h}時に着きます。${mine ? '' : '朝になってからでも、だいじょうぶ。送られてきたリンクをもう一度押してください。'}`;
  $('walkSend').hidden = mine;
  $('walkMine').hidden = !mine;
  let last = 0;
  const begin = () => put([walking(rig, got.genes)], { marks: true, base: whereIs(got, pace, Date.now()).m * 100 });
  begin();
  tick = (now) => {
    if (now - last < 400) return;
    last = now;
    const q = whereIs(got, pace, Date.now());
    if (q.arrived) return openArrive();
    const a = actors[0];
    // 長く閉じていたあとは、いまの場所へ
    if (Math.abs(xOf(a) / 100 - q.m) > 30) begin();
    $('walkBig').textContent = `あと ${leftText(q.left)}`;
    $('walkAt').textContent = `${got.name}は出発から ${lengthText(q.m)}。`;
    $('walkTown').textContent = townText(q.m) ? `${townText(q.m)}です。` : '';
  };
  tick(1e9);
  last = 0;
}
$('walkSend').onclick = $('walkMine').onclick = () => {
  history.replaceState(null, '', location.pathname);
  got = null;
  openWho();
};
function openArrive() {
  rig = buildRig(got.strokes);
  pace = paceOf(rig, got.genes);
  letter.color = got.color;
  go('come');
  $('cardBox').classList.remove('open');
  const all = whereIs(got, pace, got.due).all;
  const kind = kindOf(got.due);
  $('comeSay').textContent = `${got.from ? `${got.from}から、` : ''}${got.back ? '返事' : KINDS[kind]}です`;
  $('fetch').hidden = true;
  const total = got.walked + all;
  let done = false;
  const reveal = () => {
    if (done) return;
    done = true;
    bubble = { text: 'ピンポーン', until: performance.now() + 1600, dx: 60, y: -390 };
    setTimeout(() => {
      actors[0].parcel = false;
      showCard(got, total, true);
      openCard(all, total);
    }, calm.matches ? 0 : 1100);
  };
  const a = walking(rig, got.genes, { onStop: reveal });
  // 家の戸口まで、7m。めぐった道の、さいごの所
  put([a], { base: -700, marks: false, light: kind === 'nenga' ? NEW_YEAR : kind === 'xmas' ? NIGHT : null, snow: kind === 'xmas' && !calm.matches, home: { x: 90, name: got.to, kind }, stop: 0, look: 120 });
  measure(true);
  const since = performance.now();
  tick = (now) => {
    if (done || now - since < 15000) return;
    tick = null;
    // 7m を歩ききれない子は、むかえに行く
    $('comeSay').textContent = 'あと少しなのに、進みません';
    $('fetch').hidden = false;
    measure();
  };
  $('fetch').onclick = reveal;
}
function openCard(all, total) {
  go('card');
  scene.still = false;
  const name = got.name;
  $('cardSay').textContent = all >= 1 ? `${name}が${lengthText(all)}歩いてとどけました。${got.trips > 1 ? `これで${got.trips}回目。ここまでにあわせて ${lengthText(total)}歩いています。` : ''}` : `${name}がとどけました。`;
  $('reply').textContent = `${name}に返事をもたせる`;
  measure();
}
$('reply').onclick = () => {
  const all = whereIs(got, pace, got.due).all;
  Object.assign(letter, { strokes: got.strokes, genes: got.genes, name: got.name, to: got.from, from: got.to, say: '', color: (got.color + 1) % COLORS.length, trips: Math.min(64, got.trips + 1), walked: got.walked + all, back: !got.back, now: got.due === got.depart });
  openWrite(openArrive);
};
$('again').onclick = () => openArrive();
$('mine').onclick = () => {
  const d = read(BARN) || {};
  const list = Array.isArray(d.pets) ? d.pets : [];
  const same = JSON.stringify(got.strokes);
  if (list.some((p) => JSON.stringify(p?.strokes) === same)) return ($('barnSay').textContent = `${got.name}は、もうあなたの所にいます。`);
  if (list.length >= 24) return ($('barnSay').textContent = 'ゲームの小屋がいっぱいです。1ぴき出すと、もらえます。');
  const touch = got.genes.length > geneLength(rig);
  const r = run(rig, got.genes, courseOf('hiroba'));
  const next = Number(d.next) || list.length + 1;
  list.push({ id: next, name: got.name, strokes: got.strokes, learned: { [`stand:hiroba${touch ? ':touch' : ''}`]: { g: got.genes, m: r.m, s: r.up * r.up * Math.max(0, r.m) + r.up * 2, n: 30, since: 30, r: { m: r.m, up: r.up, air: r.air } } } });
  try {
    localStorage.setItem(BARN, JSON.stringify({ ...d, pets: list, next: next + 1 }));
    $('barnSay').textContent = `${got.name}をもらいました。練習させたり、かけっこに出したりできます。`;
    $('barnGo').hidden = false;
  } catch {
    $('barnSay').textContent = 'この画面では、おぼえておけませんでした。';
  }
};

/* ---- はじまり ---- */
function start() {
  got = unpack(location.hash);
  if (got) return whereIs(got, 1, Date.now()).arrived ? openArrive() : openWalk();
  if (location.hash.length > 20) return go('lost');
  openWho(false);
}
$('lostGo').onclick = () => {
  history.replaceState(null, '', location.pathname);
  openWho();
};
addEventListener('hashchange', () => location.reload());
start();
requestAnimationFrame(frame);
page.classList.add('on');
