import { createArt } from './art.js';
import { CRAYONS, INK, creature, css, stroke } from './draw.js';
import { AGES, found } from './evolve.js';
import { FINDS } from './finds.js';
import { bodyOf, gaitLength, isRing, random } from './genome.js';
import { icon } from './icons.js';
import { MAX_STROKES, PAPER, lengthOf } from './rig.js';
import { STARTERS } from './sample.js';
import { PAINT, backdrop, behind, birds, dusk, front, gusts, land, nightOf, strip } from './scene.js';
import { FPS, createSim } from './sim.js';
import { RUBBER, erase, mirror, toolRow } from './tools.js';
import { drawTree, forget, portrait, poster } from './tree.js';
import { closing, nearName, remark, whyOf, yearOf } from './words.js';
import { EVENTS, HOMES, LAND, WIDE, ground, newIsland, placeOf } from './world.js';

const SLUG = 'ichiman-nen';
const $ = (id) => document.getElementById(id);
const app = $('app');
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const esc = (s) => String(s).replace(/[&<>"']/g, (ch) => `&#${ch.charCodeAt(0)};`);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/** ひき・びき・ぴき。 */
const count = (n) => `${n}${[1, 6, 8, 0].includes(n % 10) ? 'ぴき' : n % 10 === 3 ? 'びき' : 'ひき'}`;

/* ---- 記録 ---- */
const okPoint = (p) => Array.isArray(p) && p.length === 2 && p.every((v) => Number.isFinite(v) && Math.abs(v) < 1000);
const okStroke = (s) => s && Array.isArray(s.pts) && s.pts.length > 1 && s.pts.length <= 40 && s.pts.every(okPoint) && [s.h, s.s, s.l].every(Number.isFinite) && (s.w === undefined || (s.w >= 0.3 && s.w <= 3));
const okStrokes = (v) => Array.isArray(v) && v.length > 0 && v.length <= MAX_STROKES && v.every(okStroke);
const read = (key) => {
  try {
    return JSON.parse(localStorage.getItem(`${SLUG}:${key}`));
  } catch {
    return null;
  }
};
const write = (key, value) => {
  try {
    if (value === null) localStorage.removeItem(`${SLUG}:${key}`);
    else localStorage.setItem(`${SLUG}:${key}`, JSON.stringify(value));
  } catch {
    /* 記録なしで遊べる */
  }
};
const save = (() => {
  const d = read('save') || {};
  return { finds: d.finds && typeof d.finds === 'object' ? d.finds : {}, past: (Array.isArray(d.past) ? d.past : []).filter((p) => p && okStrokes(p.first?.strokes) && Array.isArray(p.folk) && p.folk.every((q) => okStrokes(q?.strokes))).slice(-8), mute: d.mute === true, told: d.told === true };
})();
const foundCount = () => FINDS.filter((f) => save.finds[f.id]).length;
function keep() {
  write('save', save);
  try {
    if (save.past.length || foundCount()) localStorage.setItem(`arcade:record:${SLUG}`, JSON.stringify({ label: `図鑑 ${foundCount()} / ${FINDS.length}・島 ${save.past.length}つ`, updatedAt: Date.now() }));
  } catch {
    /* 同上 */
  }
}

/* ---- 音 ---- */
let ac;
function tone(freq, at = 0, len = 0.14, type = 'triangle', vol = 0.08) {
  if (save.mute) return;
  try {
    ac ??= new AudioContext();
    if (ac.state === 'suspended') ac.resume();
    const t = ac.currentTime + at;
    const o = ac.createOscillator();
    const g = ac.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0008, t + len);
    o.connect(g).connect(ac.destination);
    o.start(t);
    o.stop(t + len);
  } catch {
    /* 音なしで遊べる */
  }
}
const SCALE = [262, 294, 330, 392, 440, 523, 587, 659, 784];
const chime = (list, step = 0.1, vol = 0.09) => list.forEach((i, k) => tone(SCALE[i], k * step, 0.32, 'triangle', vol));

/* ---- 島の計算（Worker） ---- */
let ask = null;
function connect() {
  if (ask) return;
  const waiting = new Map();
  let n = 0;
  let local = null;
  const here = async (name, args) => {
    local ??= (await import('./engine.js')).createEngine();
    return local[name](args || {});
  };
  let worker = null;
  let alive = false;
  try {
    worker = new Worker(new URL('worker.js', import.meta.url), { type: 'module' });
    worker.onmessage = ({ data }) => {
      alive = true;
      waiting.get(data.n)?.ok(data.out);
      waiting.delete(data.n);
    };
    worker.onerror = () => {
      worker = null;
      if (!alive) for (const [k, q] of waiting) {
        waiting.delete(k);
        here(q.name, q.args).then(q.ok, q.no);
      }
      else for (const q of waiting.values()) q.no(new Error('stopped'));
    };
  } catch {
    worker = null;
  }
  ask = (name, args) => {
    if (!worker) return here(name, args);
    return new Promise((ok, no) => {
      waiting.set(++n, { ok, no, name, args });
      worker.postMessage({ n, name, args });
    });
  };
}

/* ---- 画面 ---- */
let screen = 'title';
function show(name) {
  screen = name;
  app.dataset.screen = name;
  if (name === 'title') refreshTitle();
  if (name === 'draw') paintPaper();
}
function fit(canvas) {
  const r = Math.min(2, window.devicePixelRatio || 1);
  const [w, h] = [canvas.clientWidth, canvas.clientHeight];
  if (canvas.width !== Math.round(w * r) || canvas.height !== Math.round(h * r)) Object.assign(canvas, { width: Math.round(w * r), height: Math.round(h * r) });
  const c = canvas.getContext('2d');
  c.setTransform(r, 0, 0, r, 0, 0);
  return { c, w, h, r };
}
function refreshTitle() {
  const run = read('run');
  $('goOn').hidden = !run;
  if (run) $('onNote').textContent = `「${run.name}」の島・${yearOf(run.gen)}`;
  $('findCount').textContent = ` ${foundCount()} / ${FINDS.length}`;
  $('goPast').hidden = !save.past.length;
  $('goDrawWord').textContent = egg ? 'たまごを、かえす' : 'かく';
  $('goDrawNote').textContent = egg ? '友だちの島から、とどきました' : '線は、何本でも';
}

/* ---- かく ---- */
let strokes = [];
let color = 1;
let pen = null;
let past = [];
const TIPS = {
  empty: '島の、最初の1ぴきです。まると線2本でも、へびでも、いすでも。',
  small: '小さすぎて、立てません。もう少し大きく。',
  stiff: 'まだ、かたいだけの体です。線をつけると、手足になります。',
  full: `線は${MAX_STROKES}本までです。`,
};
const bodyFrom = (list) => (list.length ? bodyOf(list.map((s) => ({ ...CRAYONS[s.c], w: s.w, pts: s.pts })), false) : null);
function paintPaper() {
  const { c, w } = fit($('paper'));
  c.clearRect(0, 0, w, w);
  const k = w / PAPER.w;
  c.scale(k, k);
  c.fillStyle = '#e4efd6';
  c.fillRect(0, 262, PAPER.w, 40);
  if (!strokes.length && !pen) {
    c.save();
    c.globalAlpha = 0.14;
    c.setLineDash([12, 12]);
    c.lineWidth = 7;
    c.lineCap = 'round';
    c.strokeStyle = INK;
    c.beginPath();
    c.ellipse(180, 130, 62, 44, 0, 0, 7);
    c.moveTo(156, 172);
    c.lineTo(146, 256);
    c.moveTo(204, 172);
    c.lineTo(214, 256);
    c.stroke();
    c.restore();
  }
  for (const s of strokes) stroke(c, s.pts, css(CRAYONS[s.c]), isRingish(s.pts), false, s.w);
  const rig = bodyFrom(strokes);
  if (rig) for (const j of new Set(rig.hinges.map((q) => q[1]))) {
    c.beginPath();
    c.arc(rig.nodes[j].x, rig.nodes[j].y, 5.5, 0, 7);
    c.fillStyle = '#ffe500';
    c.fill();
    c.lineWidth = 2.5;
    c.strokeStyle = INK;
    c.stroke();
  }
  if (pen && !pen.rubber && pen.pts.length > 1) stroke(c, pen.pts, css(CRAYONS[pen.c]), false, false, pen.w);
  if (pen?.rubber) rubber(c, pen.pts[0]);
  const n = rig ? new Set(rig.hinges.map((q) => q[1])).size : 0;
  const long = strokes.some((s) => lengthOf(s.pts) > 40);
  $('tip').textContent = !strokes.length ? TIPS.empty : !long ? TIPS.small : !n ? TIPS.stiff : strokes.length >= MAX_STROKES ? TIPS.full : `曲がる所が ${n}か所。この子から、1万年が始まります。`;
  $('toIsland').setAttribute('aria-disabled', String(!n));
  $('flip').setAttribute('aria-disabled', String(!strokes.length || strokes.length >= MAX_STROKES));
  $('undo').setAttribute('aria-disabled', String(!past.length));
  $('clear').setAttribute('aria-disabled', String(!strokes.length));
}
const isRingish = (pts) => {
  const len = lengthOf(pts);
  return len > 50 && Math.hypot(pts[0][0] - pts[pts.length - 1][0], pts[0][1] - pts[pts.length - 1][1]) < Math.max(16, len * 0.13);
};
function at(e) {
  const b = $('paper').getBoundingClientRect();
  const v = (n, max) => Math.round(clamp(n, 6, max - 6));
  return [v(((e.clientX - b.left) / b.width) * PAPER.w, PAPER.w), v(((e.clientY - b.top) / b.height) * PAPER.h, 268)];
}
const pens = toolRow($('pens'), (now) => {
  $('tip').textContent = now.rubber ? 'こすった所が消えて、線はそこで切れます。' : now.w < 1 ? '細い線は、軽い。力は弱い。風には、よくのります。' : now.w > 1 ? '太い線は、重くて、力が強い。腹もへります。' : 'ふつうの太さです。';
});
function rubber(c, p) {
  c.beginPath();
  c.arc(p[0], p[1], RUBBER, 0, 7);
  c.lineWidth = 2;
  c.strokeStyle = INK;
  c.stroke();
}
function rub(p) {
  pen.pts = [p];
  strokes = erase(strokes, p, MAX_STROKES);
}
const change = (next) => {
  past.push(strokes);
  past = past.slice(-40);
  strokes = next;
  paintPaper();
};
$('paper').addEventListener('pointerdown', (e) => {
  e.preventDefault();
  if (pen || (!pens.rubber && strokes.length >= MAX_STROKES)) return;
  $('paper').setPointerCapture(e.pointerId);
  pen = { id: e.pointerId, c: color, w: pens.w, rubber: pens.rubber, before: strokes, pts: [at(e)] };
  if (pen.rubber) rub(pen.pts[0]);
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
  const { c, w, pts, rubber: gone, before } = pen;
  pen = null;
  if (gone) {
    if (before !== strokes) past = [...past, before].slice(-40);
    if (!strokes.length) pens.stop();
    return paintPaper();
  }
  if (pts.length > 1 && lengthOf(pts) >= 14) {
    change([...strokes, { c, w, pts }]);
    tone(SCALE[strokes.length % 9], 0, 0.1);
  } else paintPaper();
};
$('paper').addEventListener('pointerup', lift);
$('paper').addEventListener('pointercancel', lift);
['くろ', 'あか', 'あお', 'きいろ', 'みどり', 'オレンジ', 'みずいろ', 'むらさき', 'ピンク', 'ちゃいろ'].forEach((name, i) => {
  const b = document.createElement('button');
  b.style.setProperty('--c', css(CRAYONS[i]));
  b.setAttribute('aria-label', name);
  b.setAttribute('aria-pressed', String(i === color));
  b.onclick = () => {
    color = i;
    pens.stop();
    [...$('crayons').children].forEach((x, k) => x.setAttribute('aria-pressed', String(k === i)));
  };
  $('crayons').append(b);
});
const undo = () => {
  if (!past.length) return;
  strokes = past.pop();
  paintPaper();
};
$('undo').onclick = undo;
$('flip').onclick = () => {
  if ($('flip').getAttribute('aria-disabled') === 'true') return;
  const twin = mirror(strokes);
  if (twin) change([...strokes, twin]);
  else $('tip').textContent = 'まん中の線なので、反対がわも同じです。';
};
$('clear').onclick = () => strokes.length && change([]);
let lent = Math.floor(Math.random() * STARTERS.length);
$('borrow').onclick = () => change(STARTERS[lent++ % STARTERS.length].map((s) => ({ c: s.c, pts: s.pts.map((p) => p.slice()) })));
$('goDraw').onclick = () => {
  if (egg) return hatch();
  strokes = [];
  past = [];
  show('draw');
};
$('toIsland').onclick = () => {
  if ($('toIsland').getAttribute('aria-disabled') === 'true') return;
  const first = found(strokes, CRAYONS);
  if (!bodyOf(first.strokes, first.face)) return;
  ready(first);
};
/** いっしょに放せる子: とどいたたまご、前の島の子孫、おまかせ。 */
function rivals() {
  const list = [];
  if (partner) list.push({ ...partner, tag: 'たまご' });
  for (const p of save.past.slice().reverse()) for (const q of p.folk.slice(0, 2)) {
    if (list.length < 7 && !list.some((o) => o.name === q.name)) list.push({ name: q.name, strokes: q.strokes, face: !!q.face, gait: null });
  }
  const names = ['まんまる', 'いぬっぽい', 'にょろり', 'くもあし', 'ひとがた', 'いすのあし', 'くびなが', 'さかな'];
  for (let i = 0; list.length < 8 && i < 4; i++) {
    const k = (lent + i * 3) % STARTERS.length;
    list.push({ ...found(STARTERS[k], CRAYONS), name: names[k] });
  }
  return list.filter((q) => bodyOf(q.strokes, q.face));
}
/** 名前をつけて、放す。 */
function ready(first) {
  const others = rivals();
  let guest = partner ? others[0] : null;
  const go = () => {
    const name = ($('nm').value.trim() || 'はじめのこ').slice(0, 10);
    closeSheet();
    partner = null;
    begin({ ...first, name }, guest && { ...guest, name: guest.name === name ? `${guest.name.slice(0, 8)}・客` : guest.name });
  };
  sheet(`<h2 id="cardTitle">この子の名前は？</h2><canvas id="portrait"></canvas>
    <label class="field">なまえ<input id="nm" maxlength="10" autocomplete="off" enterkeyhint="done" placeholder="はじめのこ" value="${esc(first.name || '')}" /></label>
    <div class="field">もう1ぴき、いっしょに放す？<div class="rivals" role="group" aria-label="いっしょに放す子"><button data-r="-1">なし</button>${others.map((q, i) => `<button data-r="${i}"><canvas></canvas>${esc(q.name)}</button>`).join('')}</div></div>
    ${read('run') ? '<p>前の島の「つづき」は、なくなります。</p>' : ''}
    <button class="btn main big" id="release">島に放す</button><button class="btn" data-close>まだ</button>`);
  walker($('portrait'), { ...first, gait: null }, 'hara');
  const mark = () => $('card').querySelectorAll('[data-r]').forEach((b) => b.setAttribute('aria-pressed', String((others[b.dataset.r] ?? null) === guest)));
  $('card').querySelectorAll('[data-r]').forEach((b) => {
    const q = others[b.dataset.r];
    if (q) {
      const { c, w, h } = fit(b.querySelector('canvas'));
      portrait(c, q, w / 2, h - 3, Math.min(w, h) - 2, 1);
    }
    b.onclick = () => {
      guest = q ?? null;
      mark();
      tone(SCALE[(Number(b.dataset.r) + 1) % 9], 0, 0.12);
    };
  });
  mark();
  $('release').onclick = go;
  $('nm').onkeydown = (e) => e.key === 'Enter' && !e.isComposing && go();
}

/* ---- 島 ---- */
let isl = null;
let queued = null;
let busy = false;
let playing = true;
let fast = false;
let timer = 0;
let cam = 2300;
let camTo = null;
let hold = false; // できごとをえらんでいるあいだ
const PACE = () => (fast ? 0.55 : 2.5);

async function begin(first, guest = null) {
  connect();
  show('island');
  reset(first, guest);
  $('newsText').textContent = '島まで、泳がせています…';
  const snap = await ask('start', { ancestor: { strokes: first.strokes, gait: first.gait || null, fang: 0, face: first.face, name: first.name }, guest: guest && { strokes: guest.strokes, gait: guest.gait || null, face: guest.face, name: guest.name }, seed: 1 + Math.floor(Math.random() * 1e9) });
  if (!snap) {
    show('draw');
    $('tip').textContent = 'この絵は、島では立てませんでした。線の形を変えてみてください。';
    return;
  }
  busy = false;
  apply(snap);
  chime([0, 2, 4, 5]);
}
function reset(first, guest = null) {
  isl = { first, guest, name: first.name, gen: 0, folk: new Map(), kinds: [], lines: [], isle: newIsland(), goal: AGES, used: [], finds: {}, history: [], kills: 0, births: 0, fresh: [] };
  actors.clear();
  forget();
  $('see').hidden = true;
  queued = null;
  busy = true;
  hold = false;
  playing = true;
  timer = 0;
  [cam, camTo] = [2400, null];
  for (const t of ['0', '1']) $('count').dataset[`n${t}`] = '';
  $('news').disabled = false;
  $('newsYear').textContent = '';
  buttons();
}
function buttons() {
  $('play').textContent = playing ? 'とめる' : 'すすめる';
  $('speed').setAttribute('aria-pressed', String(fast));
  $('speed').textContent = fast ? 'ゆっくり' : 'はやく';
}

/* 島にいる子。体は、ほんとうに計算して動かす */
const actors = new Map();
const span = (home) => (home === 'umi' ? [120, 1480] : home === 'tani' ? [8700, 10110] : home === 'iwa' ? [6740, 8420] : home === 'ana' ? [5010, 6620] : [LAND[home].x0 + 90, LAND[home].x1 - 90]);
function enter(q, near) {
  const rig = bodyOf(q.strokes, q.face);
  if (!rig || gaitLength(rig) !== q.gait.length) return;
  const [a, b] = span(q.home);
  const mom = near && actors.get(q.mom);
  const x = mom && mom.q.home === q.home ? clamp(mom.sim.where() + (Math.random() - 0.5) * 620, a, b) : a + Math.random() * (b - a);
  const dir = Math.random() < 0.5 ? -1 : 1;
  const one = { q, rig, strokes: q.strokes, fang: q.fang, sim: null, t: near ? 0 : 1, gone: null, still: 0, last: x, flip: 1, lane: q.id % 4, stroll: 5 + Math.random() * 14 };
  one.sim = createSim(rig, q.gait, placeOf(q.home, isl.isle), { at: x, dir, warm: Math.random() * 4 });
  actors.set(q.id, one);
}
function turn(one, dir) {
  const [a, b] = span(one.q.home);
  one.flip = -1;
  one.still = 0;
  one.sim = createSim(one.rig, one.q.gait, placeOf(one.q.home, isl.isle), { at: clamp(one.sim.where(), a, b), dir, warm: one.sim.t, ...((one.q.home === 'tani' || one.q.home === 'umi') && { high: one.sim.middle() }) });
}

function apply(snap) {
  isl.gen = snap.gen;
  isl.kinds = snap.kinds;
  isl.kills = snap.kills;
  isl.births = snap.births;
  const changed = JSON.stringify(snap.isle) !== JSON.stringify(isl.isle);
  isl.isle = snap.isle;
  isl.fresh = snap.lines.filter((l) => l.type === 'find' && !save.finds[l.find]);
  if (snap.past && isl.history[isl.history.length - 1]?.gen !== snap.past.gen) isl.history.push(snap.past);
  const alive = new Set(snap.folk.map((q) => q.id));
  const why = new Map(snap.gone.map((g) => [g.id, g]));
  for (const [id, one] of actors) if (!alive.has(id) && !one.gone) one.gone = { t: 0, ...(why.get(id) || { why: 'toshi' }) };
  for (const id of isl.folk.keys()) if (!alive.has(id)) isl.folk.delete(id);
  for (const part of snap.folk) {
    const before = isl.folk.get(part.id);
    const q = before ? Object.assign(before, part) : part;
    isl.folk.set(q.id, q);
    if (!before) enter(q, isl.gen > 0 && !snap.old);
    const one = actors.get(q.id);
    if (one) one.fang = q.fang;
  }
  if (changed) for (const one of actors.values()) if (!one.gone && one.sim.frame > 0) turn(one, one.sim.dir);
  for (const l of snap.lines) isl.lines.push(l);
  for (const [id, gen] of Object.entries(snap.finds)) {
    isl.finds[id] = gen;
    if (!save.finds[id]) {
      save.finds[id] = 1;
      isl.newFinds = [...(isl.newFinds || []), id];
      keep();
    }
  }
  tell(snap.lines);
  $('year').textContent = yearOf(isl.gen);
  const kinds = isl.kinds.filter((k) => k.known && k.alive).length;
  $('count').textContent = `${count(isl.folk.size)}・${kinds}種類`;
  if (isl.kinds[1]?.root === 1) {
    const n = [0, 0];
    for (const q of isl.folk.values()) n[isl.kinds[q.kind].root]++;
    $('count').textContent += `\n「${isl.kinds[0].name}」の子孫 ${n[0]}\n「${isl.kinds[1].name}」の子孫 ${n[1]}`;
  }
  // 鳴る音は、数と世代から
  if (isl.gen && !fast) tone(SCALE[(isl.gen * 2) % 5] / 2, 0, 0.5, 'sine', 0.05);
  if (isl.gen && isl.gen % 10 === 0) store();
}
/** いちばん言いたいことを1つ、下の帯に。 */
function tell(lines) {
  const order = ['start', 'end', 'event', 'land', 'find', 'kind', 'lost'];
  const top = lines.slice().sort((a, b) => Number(!!b.big) - Number(!!a.big) || order.indexOf(a.type) - order.indexOf(b.type))[0];
  if (!top) return;
  $('newsYear').textContent = `${yearOf(top.gen)}　年表を見る`;
  $('newsText').textContent = top.text;
  isl.see = top.id ?? null;
  $('see').hidden = !actors.has(isl.see);
  if (top.type === 'find' && isl.fresh.some((f) => f.find === top.find)) chime([4, 5, 7], 0.08);
  else if (top.type === 'kind' || top.type === 'land') chime([2, 4], 0.09, 0.06);
  else if (top.type === 'event') chime([4, 2, 0], 0.14);
}
async function store() {
  if (isl.gen >= isl.goal) return;
  const [mine, ahead] = [isl, queued];
  const data = await ask('dump');
  // 新しい島が始まっていたら、書かない
  if (isl && mine !== isl) return;
  // 計算は、画面より1世代だけ先に進んでいることがある
  const lines = ahead && data.world.gen > mine.gen ? [...mine.lines, ...ahead.lines] : mine.lines;
  write('run', { v: 1, name: mine.name, gen: data.world.gen, goal: mine.goal, first: mine.first, guest: mine.guest, lines, used: mine.used, asked: mine.asked, data });
  if (screen === 'title') refreshTitle();
}
$('goOn').onclick = async () => {
  const run = read('run');
  if (!run || !okStrokes(run.first?.strokes)) return write('run', null), refreshTitle();
  connect();
  show('island');
  reset(run.first, run.guest || null);
  Object.assign(isl, { goal: run.goal || AGES, used: run.used || [], asked: run.asked, lines: run.lines || [] });
  try {
    const snap = await ask('restore', { data: run.data });
    isl.history = await ask('history');
    busy = false;
    apply(snap);
    tell(isl.lines.slice(-1));
  } catch {
    write('run', null);
    show('title');
  }
};

/** 次の世代を、先に1つだけ計算しておく。 */
function pump() {
  if (busy || queued || hold || !isl || isl.gen >= isl.goal) return;
  if (isl.gen && isl.gen % 10 === 0 && isl.asked !== isl.gen) return;
  busy = true;
  const mine = isl;
  ask('age').then((snap) => {
    if (mine !== isl) return;
    queued = snap;
    busy = false;
  }, () => { busy = false; });
}
function march(dt) {
  if (!isl || hold || busy === null || !$('sheet').hidden) return;
  if (isl.gen >= isl.goal && !isl.done) {
    timer += dt;
    if (timer > 2.4) finish();
    return;
  }
  if (isl.gen && isl.gen % 10 === 0 && isl.asked !== isl.gen && isl.gen < isl.goal) {
    timer += dt;
    if (timer > (fast ? 0.7 : 1.8) && playing) choose();
    return;
  }
  pump();
  if (!playing) return;
  timer += dt;
  if (queued && timer >= PACE()) {
    timer = 0;
    const snap = queued;
    queued = null;
    apply(snap);
    pump();
  }
}

/* 1000年に1度のできごと */
function choose() {
  hold = true;
  timer = 0;
  const rnd = random(isl.gen * 7919 + (isl.births || 1) * 31 + isl.used.length);
  const pool = EVENTS.filter((e) => (!e.ok || e.ok(isl.isle)) && !(e.once && isl.used.includes(e.id)) && !(e.crash && isl.folk.size < 30) && isl.used[isl.used.length - 1] !== e.id);
  const list = [];
  while (list.length < 3 && pool.length) list.push(pool.splice(Math.floor(rnd() * pool.length), 1)[0]);
  sheet(`<h2 id="cardTitle">${yearOf(isl.gen)}。島に、何を起こしますか？</h2>
    ${list.map((e) => `<button class="choice" data-e="${e.id}">${icon(e.id)}<b>${e.name}</b><span>${e.note}</span></button>`).join('')}
    <button class="btn" data-e="">何もしない</button>`, false);
  $('card').querySelectorAll('[data-e]').forEach((b) => (b.onclick = async () => {
    closeSheet();
    isl.asked = isl.gen;
    const { e: id } = b.dataset;
    if (id) {
      isl.used.push(id);
      busy = true;
      const mine = isl;
      const snap = await ask('happen', { id });
      if (mine !== isl) return;
      busy = false;
      look(id);
      if (id === 'inseki') isl.flash = 1;
      apply(snap);
    } else {
      isl.lines.push({ gen: isl.gen, type: 'none', text: 'この1000年は、何も起こさなかった。' });
      tell([{ gen: isl.gen, type: 'none', text: 'この1000年は、何も起こさなかった。' }]);
    }
    hold = false;
    timer = 0;
  }));
}
/** できごとの起きた場所を見せる。 */
function look(id) {
  const where = { takaku: 4200, hikuku: 4200, uminosachi: 900, hideri: 2600, kusa: 2600, rakuban: 5700, kinoko: 5700, jishin: 7300, kaze: 9300 }[id];
  if (where) camTo = where;
}

/* ---- 島を見る ---- */
const viewOf = (w, h) => {
  const deck = $('deck').offsetHeight;
  const wide = w > h;
  const k = wide ? clamp((h - deck) / 640, 0.34, 0.95) : clamp(w / 1000, 0.34, 0.8);
  const base = (h - deck) * (wide ? 0.76 : 0.82);
  return { k, base, half: w / 2 / k };
};
let level = 0;
const levelAt = (x) => {
  let sum = 0;
  for (let i = -2; i <= 2; i++) {
    const at = clamp(x + i * 130, 0, WIDE);
    sum += at > 8560 ? 70 : Math.min(200, ground(at, isl.isle));
  }
  return sum / 5;
};
function paintIsland(dt, time) {
  const { c, w, h } = fit($('view'));
  const { k, base, half } = viewOf(w, h);
  if (camTo !== null) {
    cam += (camTo - cam) * Math.min(1, dt * 3);
    if (Math.abs(camTo - cam) < 4) camTo = null;
  }
  const lo = Math.min(half, WIDE / 2);
  cam = clamp(cam, lo, WIDE - lo);
  level += (levelAt(cam) - level) * Math.min(1, dt * 5);
  const y1 = level + (h - base) / k + 20;
  const view = { x0: cam - half, x1: cam + half, y1, isle: isl.isle };
  const night = calm.matches ? 0 : nightOf(time - (isl.dawn ??= time));
  backdrop(c, w, h, isl.isle, cam * k, time, base - level * k, night);
  c.save();
  c.translate(w / 2, base);
  c.scale(k, k);
  c.translate(-cam, -level);
  behind(c, view, time);
  birds(c, view, time);
  gusts(c, view, time);
  // 洞くつの岩は、地面といっしょに先に描き、生きものはその手前に
  land(c, view, time);
  const seen = [...actors.values()].filter((o) => Math.abs(o.sim.where() - cam) < half + 220);
  for (const o of seen.sort((a, b) => a.lane - b.lane || a.q.id - b.q.id)) paintOne(c, o, time);
  front(c, view, time);
  c.restore();
  dusk(c, w, h - $('deck').offsetHeight, night, time);
  $('meter').classList.toggle('is-night', night > 0.45);
  if (isl.flash > 0) {
    isl.flash -= dt * 0.7;
    c.fillStyle = `rgb(255 255 255 / ${clamp(isl.flash, 0, 1)})`;
    c.fillRect(0, 0, w, h);
  }
  // 細い地図
  const s = fit($('strip'));
  strip(s.c, s.w, s.h, isl.isle, [...actors.values()].filter((o) => !o.gone).map((o) => ({ x: o.sim.where(), y: Math.min(300, ground(o.sim.where(), isl.isle)), color: css({ ...o.q.tone, s: Math.max(0.35, o.q.tone.s), l: clamp(o.q.tone.l, 0.3, 0.6) }) })), view);
  placesState();
}
const blinks = (id, time) => (time * 0.9 + id * 1.37) % 4.2 < 0.13;
function paintOne(c, o, time) {
  const { sim } = o;
  c.save();
  // 奥から手前へ、4つの列
  c.translate(sim.at, o.q.home === 'umi' || o.q.home === 'tani' ? 0 : o.lane * 9);
  c.scale(sim.dir, 1);
  const x = sim.center();
  const foot = ground(sim.where(), isl.isle);
  if (o.flip < 1) {
    c.translate(x, 0);
    c.scale(Math.max(0.05, Math.abs(o.flip)) * Math.sign(o.flip || 1), 1);
    c.translate(-x, 0);
  }
  if (o.t < 1) {
    const s = 0.15 + 0.85 * (1 - (1 - o.t) ** 3);
    c.translate(x, foot);
    c.scale(s, s);
    c.translate(-x, -foot);
  }
  if (o.gone) {
    const t = o.gone.t;
    if (o.gone.why === 'tori') {
      c.translate(0, -t * t * 900 - t * 60);
    } else {
      c.globalAlpha = Math.max(0, 1 - t);
      const s = o.gone.why === 'tabe' ? Math.max(0.05, 1 - t * 1.6) : 1 - t * 0.12;
      c.translate(x, foot);
      c.scale(s, s);
      c.translate(-x, -foot);
    }
  }
  if (o.ring > 0) {
    // 「見に行く」で来たとき、どの子かを示す輪
    c.fillStyle = '#ffe500';
    c.globalAlpha = Math.min(1, o.ring) * 0.75;
    c.beginPath();
    c.ellipse(x, foot + 6, Math.max(70, o.q.w * 0.6), 17, 0, 0, 7);
    c.fill();
    c.globalAlpha = 1;
  }
  creature(c, o, sim, { blink: !!o.gone || blinks(o.q.id, time) });
  if (o.gone?.why === 'tori') {
    // さらっていく鳥
    const top = Math.min(...sim.y);
    const f = Math.sin(time * 16) * 22;
    c.strokeStyle = INK;
    c.lineWidth = 10;
    c.lineCap = c.lineJoin = 'round';
    c.beginPath();
    c.moveTo(x - 62, top - 24 - f);
    c.quadraticCurveTo(x - 26, top - 44, x, top - 14);
    c.quadraticCurveTo(x + 26, top - 44, x + 62, top - 24 - f);
    c.stroke();
  }
  c.restore();
}
function stepActors(dt, steps, half) {
  for (const [id, o] of actors) {
    if (o.gone) {
      o.gone.t += dt * (o.gone.why === 'tori' ? 0.75 : 1.1);
      if (o.gone.t > 1.3) {
        actors.delete(id);
        continue;
      }
    }
    o.t = Math.min(1, o.t + dt * 1.8);
    if (o.ring > 0) o.ring -= dt;
    if (o.flip < 1) o.flip = Math.min(1, o.flip + dt * 6);
    if (Math.abs(o.sim.where() - cam) > half + 420) continue;
    for (let i = 0; i < steps; i++) o.sim.step();
    if (!o.sim.ok()) {
      actors.delete(id);
      continue;
    }
    if (o.gone) continue;
    const x = o.sim.where();
    const [a, b] = span(o.q.home);
    o.still += dt;
    o.stroll -= dt;
    if (o.stroll < 0 && o.q.home !== 'ana') {
      // 気がむいたら、向きを変える。みんなが同じ所に集まらないように
      o.stroll = 6 + Math.random() * 16;
      turn(o, -o.sim.dir);
      continue;
    }
    if (x > b && o.sim.dir > 0) turn(o, -1);
    else if (x < a && o.sim.dir < 0) turn(o, 1);
    else if (o.still > 9) {
      // 9秒で30cmも進まない子は、向きを変えてみる
      if (Math.abs(x - o.last) < 30 && Math.random() < 0.5) turn(o, -o.sim.dir);
      o.still = 0;
      o.last = x;
    }
  }
}
let placeNow = '';
function placesState() {
  const home = HOMES.find((q) => cam < LAND[q].x1) || 'iwa';
  if (home === placeNow) return;
  placeNow = home;
  $('places').querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.h === home)));
}
$('places').innerHTML = HOMES.map((q) => `<button data-h="${q}">${LAND[q].name}</button>`).join('');
$('places').querySelectorAll('button').forEach((b) => (b.onclick = () => {
  const { x0, x1 } = LAND[b.dataset.h];
  camTo = (x0 + x1) / 2 - (b.dataset.h === 'umi' ? 60 : 0);
}));

let drag = null;
$('view').addEventListener('pointerdown', (e) => {
  drag = { id: e.pointerId, x: e.clientX, y: e.clientY, cam, moved: false };
  $('view').setPointerCapture(e.pointerId);
});
$('view').addEventListener('pointermove', (e) => {
  if (!drag || drag.id !== e.pointerId) return;
  const d = e.clientX - drag.x;
  if (Math.hypot(d, e.clientY - drag.y) > 8) drag.moved = true;
  if (!drag.moved) return;
  camTo = null;
  cam = drag.cam - d / viewOf($('view').clientWidth, $('view').clientHeight).k;
});
$('view').addEventListener('pointerup', (e) => {
  if (!drag || drag.id !== e.pointerId) return;
  const tap = !drag.moved;
  drag = null;
  if (!tap || !isl) return;
  const b = $('view').getBoundingClientRect();
  const { k, base } = viewOf(b.width, b.height);
  const [x, y] = [cam + (e.clientX - b.left - b.width / 2) / k, level + (e.clientY - b.top - base) / k];
  let best = null;
  for (const o of actors.values()) {
    if (o.gone) continue;
    for (let i = 0; i < o.sim.x.length; i++) {
      const d = Math.hypot(o.sim.at + o.sim.dir * o.sim.x[i] - x, o.sim.y[i] - y);
      if (d < 60 / Math.min(1, k * 1.6) && (!best || d < best.d)) best = { d, o };
    }
  }
  if (best) meet(best.o.q);
});
$('view').addEventListener('pointercancel', () => (drag = null));

/* ---- 札 ---- */
let opener = null;
let paintCard = null;
function sheet(html, canClose = true) {
  opener = document.activeElement;
  $('card').className = '';
  $('card').innerHTML = html;
  $('sheet').hidden = false;
  $('sheet').dataset.can = String(canClose);
  $('card').scrollTop = 0;
  $('card').querySelectorAll('[data-close]').forEach((b) => (b.onclick = closeSheet));
  $('card').querySelector('button')?.focus({ preventScroll: true });
}
function closeSheet() {
  $('sheet').hidden = true;
  paintCard = null;
  opener?.focus?.({ preventScroll: true });
}
$('sheet').onclick = (e) => e.target === $('sheet') && $('sheet').dataset.can === 'true' && closeSheet();
/** 札や行列の中の、せまい舞台。海の子は水、谷の子は風の中。 */
const stand = (home) => (home === 'umi' ? { y: () => 330, water: -60, mu: 1 } : home === 'tani' ? { y: () => 330, wind: 560, lift: 0, mu: 1 } : { y: () => 0, mu: 1 });
const floats = (home) => home === 'umi' || home === 'tani';
const wallOf = (home) => (home === 'umi' ? '#5fb4d6' : home === 'ana' ? '#a99fc6' : home === 'tani' ? '#cfe6ee' : PAINT.sky.plain);
/** 札の中で、1ぴきを歩かせる。gait がなければ、立っているだけ。 */
function walker(canvas, one, home) {
  const rig = bodyOf(one.strokes, one.face);
  if (!rig) return;
  const place = stand(home);
  const moving = one.gait && gaitLength(rig) === one.gait.length;
  const sim = createSim(rig, moving ? one.gait : Array(gaitLength(rig)).fill(0), place);
  let x = 0;
  paintCard = (steps, time) => {
    const { c, w, h } = fit(canvas);
    if (moving) for (let i = 0; i < steps; i++) sim.step();
    x += (sim.center() - x) * 0.2;
    const k = Math.min((h - 40) / Math.max(120, rig.box.y1 - rig.box.y0 + 60), w / 380, 1);
    c.fillStyle = wallOf(home);
    c.fillRect(0, 0, w, h);
    const mid = floats(home) ? sim.y.reduce((a, b) => a + b, 0) / sim.y.length : 0;
    c.save();
    c.translate(w / 2, floats(home) ? h * 0.52 : h - 26);
    c.scale(k, k);
    c.fillStyle = PAINT[home];
    if (!floats(home)) {
      c.fillRect(-w / k, 0, (w * 2) / k, 200);
      c.fillStyle = 'rgb(29 36 48 / 16%)';
      const off = ((x % 120) + 120) % 120;
      for (let i = -12; i < 12; i++) c.fillRect(i * 120 - off, 10, 46, 7);
    }
    c.translate(-x, -mid);
    creature(c, { rig, strokes: one.strokes, fang: one.fang }, sim, { blink: blinks(1, time) });
    c.restore();
  };
}
function meet(q) {
  const kind = isl.kinds[q.kind];
  const name = kind.name || nearName(kind, isl.kinds).replace(/[「」]/g, '');
  const mine = playing;
  sheet(`<h2 id="cardTitle">${esc(name)}${kind.name ? '' : 'の、変わった子'}</h2><canvas id="portrait"></canvas>
    <div class="stats"><div>速さ<b>${q.v.toFixed(1)}</b>m/秒</div><div>背<b>${(q.h / 100).toFixed(1)}</b>m</div><div>重さ<b>${Math.round(q.mass)}</b>kg</div><div>生まれて<b>${q.age ? q.age * 100 : '0'}</b>年</div></div>
    <p>${esc(remark(q, { isle: isl.isle }))}</p>
    <button class="btn main big" id="back">この子の先祖を、たどる</button>
    <div class="grid2"><button class="btn" id="egg">たまごを送る</button><button class="btn" data-close>とじる</button></div>`);
  walker($('portrait'), q, q.home);
  $('back').onclick = () => {
    closeSheet();
    trace(q.id, name);
  };
  $('egg').onclick = () => sendEgg(q, name);
  tone(SCALE[q.id % 9], 0, 0.2);
  playing = mine;
}
function kindCard(k) {
  const live = [...isl.folk.values()].filter((q) => q.kind === k.id);
  const pick = live[0] || k.type;
  sheet(`<h2 id="cardTitle">${esc(k.name)}</h2><canvas id="portrait"></canvas>
    <p>${k.alive ? `${LAND[k.home].name}で見つかった種類。いま${count(k.alive)}。` : `${yearOf(k.born)}から${yearOf(k.died)}まで。いちばん多いときで${count(k.peak)}。いなくなったわけで、いちばん多いのは「${whyOf(k)}」。`}${k.from === null ? '' : `もとは、${esc(nearName(isl.kinds[k.from], isl.kinds))}。`}</p>
    <button class="btn main big" id="back">先祖を、たどる</button><button class="btn" data-close>とじる</button>`);
  walker($('portrait'), pick, pick.home || k.home);
  $('back').onclick = () => {
    closeSheet();
    trace(pick.id, k.name);
  };
}
$('see').onclick = () => {
  const o = actors.get(isl?.see);
  if (!o) return ($('see').hidden = true);
  camTo = o.sim.where();
  o.ring = 3;
};
$('news').onclick = () => {
  if (!isl) return;
  const rows = isl.lines.slice().reverse();
  sheet(`<h2 id="cardTitle">「${esc(isl.name)}」の島の、年表</h2><button class="btn" data-close>とじる</button>
    <ul class="log">${rows.map((l) => `<li${l.big ? ' class="big"' : ''}><b>${yearOf(l.gen)}</b><span>${esc(l.text)}</span></li>`).join('')}</ul>`);
};
function findsSheet() {
  sheet(`<h2 id="cardTitle">図鑑　${foundCount()} / ${FINDS.length}</h2><p>島で起きたら、うまります。ねらって起こすことは、できません。</p>
    <div class="finds">${FINDS.map((f) => `<div class="${save.finds[f.id] ? 'on' : ''}"><b>${save.finds[f.id] ? f.name : '？'}</b>${f.note}</div>`).join('')}</div>
    <button class="btn" data-close>とじる</button>`);
  $('card').className = 'wide-card';
}
$('showFinds').onclick = $('goFinds').onclick = findsSheet;
$('play').onclick = () => {
  playing = !playing;
  buttons();
};
$('speed').onclick = () => {
  fast = !fast;
  buttons();
};
$('leave').onclick = () => {
  if (isl && !isl.done && isl.gen < isl.goal && isl.gen > 0) store();
  if (isl?.done) return show('end');
  isl = null;
  show('title');
};

/* ---- 先祖をたどる ---- */
let trail = null;
let cameFrom = 'island';
async function trace(id, name) {
  cameFrom = screen;
  const list = await ask('line', { id });
  if (!list.length) return;
  const names = list.map((q) => nearName(isl.kinds[q.kind], isl.kinds));
  trail = { list, names, i: 0, t: 0, run: true, sim: null, rig: null, x: 0, per: clamp(34 / list.length, 0.45, 1.3), warm: 0, hue: 0 };
  $('marchName').textContent = `「${name}」の、先祖`;
  $('marchRange').max = String(list.length - 1);
  show('march');
  setAncestor(0);
  paintFilm();
  $('marchPlay').textContent = 'とめる';
}
function setAncestor(i) {
  const q = trail.list[i];
  trail.i = i;
  trail.rig = bodyOf(q.strokes, q.face);
  const place = stand(q.home);
  const warm = trail.sim ? trail.sim.t : 0;
  trail.sim = createSim(trail.rig, q.gait, place, { at: 0, warm });
  trail.midY = undefined;
  trail.off = trail.x;
  trail.cx = 0;
  $('marchRange').value = String(i);
  $('marchYear').textContent = yearOf(q.gen);
  $('marchText').textContent = `${trail.names[i]}・${LAND[q.home].name}`;
}
function paintFilm() {
  const { c, w, h } = fit($('film'));
  const n = Math.max(2, Math.floor(w / (h * 1.02)));
  for (let i = 0; i < n; i++) {
    const q = trail.list[Math.round((i * (trail.list.length - 1)) / (n - 1))];
    const x = (w * i) / n;
    c.fillStyle = PAINT[q.home];
    c.globalAlpha = 0.45;
    c.fillRect(x, 0, w / n + 1, h);
    c.globalAlpha = 1;
    portrait(c, q, x + w / n / 2, h - 5, Math.min(w / n, h) - 8);
  }
}
function paintMarch(steps, dt, time) {
  const { c, w, h } = fit($('marchView'));
  trail.t += trail.run ? dt : 0;
  const last = trail.i === trail.list.length - 1;
  const first = trail.i === 0;
  if (trail.run && trail.t > (first ? 1.4 : trail.per) && !last) {
    trail.t = 0;
    setAncestor(trail.i + 1);
    if (trail.i % 3 === 0) tone(SCALE[Math.floor((trail.i / trail.list.length) * 8.9)], 0, 0.18, 'sine', 0.06);
  }
  for (let i = 0; i < steps; i++) trail.sim.step();
  trail.cx += (trail.sim.center() - trail.cx) * 0.25;
  trail.x = trail.off + trail.cx;
  drawTrail(c, w, h, h - $('marchDeck').offsetHeight, time);
  if (trail.film) shootFilm(time, last && trail.t > 2.6);
}
/** 1場面。画面にも、動画にも、同じ絵を描く。bottom は、絵の下のはし。 */
function drawTrail(c, w, h, bottom, time) {
  const q = trail.list[trail.i];
  const up = floats(q.home);
  const floor = up ? bottom - 26 : bottom * 0.84;
  const k = Math.min((bottom * 0.84 - bottom * 0.2) / 340, w / 420, 1.5);
  c.fillStyle = wallOf(q.home);
  c.fillRect(0, 0, w, h);
  c.fillStyle = PAINT[q.home];
  c.fillRect(0, floor, w, h);
  c.fillStyle = 'rgb(29 36 48 / 16%)';
  const gap = 150 * k;
  const off = (((trail.x * k) % gap) + gap) % gap;
  for (let i = -1; i < w / gap + 1; i++) c.fillRect(i * gap - off, floor + 14, gap * 0.4, 8);
  if (q.home === 'tani') {
    c.strokeStyle = '#ffffff';
    c.lineWidth = 5;
    c.lineCap = 'round';
    for (let i = 0; i < 9; i++) {
      const y = floor - ((time * 190 + i * 131) % (floor + 60));
      const x = (((i * 149 - trail.x * k * 0.6) % (w + 60)) + w + 60) % (w + 60);
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x + 3, y - 34);
      c.stroke();
    }
  }
  c.save();
  const midY = up ? trail.sim.middle() : 0;
  trail.midY = trail.midY === undefined ? midY : trail.midY + (midY - trail.midY) * 0.1;
  c.translate(w / 2, up ? bottom * 0.56 : floor);
  c.scale(k, k);
  c.translate(-trail.cx, up ? -trail.midY : 0);
  creature(c, { rig: trail.rig, strokes: q.strokes, fang: q.fang }, trail.sim, { blink: blinks(2, time) });
  c.restore();
}
/* 先祖の行列を、動画にする。その場で録るだけで、どこにも送らない */
const VIDEO = (() => {
  try {
    return typeof HTMLCanvasElement.prototype.captureStream === 'function' ? ['video/mp4;codecs=avc1.42E01E', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm'].find((t) => MediaRecorder.isTypeSupported(t)) : null;
  } catch {
    return null;
  }
})();
$('marchFilm').hidden = !VIDEO;
$('marchFilm').onclick = () => {
  if (trail.film) return stopFilm(false);
  const canvas = Object.assign(document.createElement('canvas'), { width: 720, height: 900 });
  const parts = [];
  const rec = new MediaRecorder(canvas.captureStream(30), { mimeType: VIDEO, videoBitsPerSecond: 3_500_000 });
  rec.ondataavailable = (e) => e.data.size && parts.push(e.data);
  trail.film = { canvas, rec, parts };
  rec.onstop = () => trail && offerFilm(parts);
  setAncestor(0);
  Object.assign(trail, { t: 0, run: true });
  $('marchPlay').textContent = 'とめる';
  shootFilm(0, false);
  rec.start(500);
};
function shootFilm(time, over) {
  const { canvas } = trail.film;
  const c = canvas.getContext('2d');
  drawTrail(c, 720, 900, 900, time);
  c.fillStyle = INK;
  c.textAlign = 'left';
  c.textBaseline = 'alphabetic';
  const font = "'Hiragino Sans','Noto Sans JP','Yu Gothic UI',sans-serif";
  c.font = `900 104px ${font}`;
  c.fillText($('marchYear').textContent, 40, 132);
  c.font = `800 32px ${font}`;
  c.fillText($('marchText').textContent, 44, 186, 630);
  c.fillStyle = '#ffffff';
  c.font = `800 26px ${font}`;
  c.fillText('らくがきの、1万年後　ai.degucha.com', 40, 872);
  $('marchFilm').textContent = `撮っています ${trail.i + 1}/${trail.list.length}`;
  if (over) stopFilm(true);
}
function stopFilm(done) {
  const { film } = trail;
  if (!film) return;
  trail.film = null;
  $('marchFilm').textContent = '動画にする';
  if (!done) film.rec.onstop = null;
  if (film.rec.state !== 'inactive') film.rec.stop();
}
function offerFilm(parts) {
  const type = VIDEO.split(';')[0];
  const file = new File(parts, `ichiman-nen.${type.endsWith('mp4') ? 'mp4' : 'webm'}`, { type });
  const url = URL.createObjectURL(file);
  sheet(`<h2 id="cardTitle">動画が、できました</h2><video id="movie" src="${url}" controls playsinline muted loop autoplay></video>
    <button class="btn main big" id="filmSave">保存する</button><button class="btn" data-close>とじる</button>`);
  $('filmSave').onclick = async () => {
    try {
      if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) return await navigator.share({ files: [file] });
    } catch (e) {
      if (e?.name === 'AbortError') return;
    }
    Object.assign(document.createElement('a'), { href: url, download: file.name }).click();
  };
}
$('marchRange').oninput = () => {
  trail.run = false;
  $('marchPlay').textContent = 'すすめる';
  setAncestor(Number($('marchRange').value));
};
$('marchPlay').onclick = () => {
  trail.run = !trail.run;
  if (trail.run && trail.i === trail.list.length - 1) setAncestor(0);
  trail.t = 0;
  $('marchPlay').textContent = trail.run ? 'とめる' : 'すすめる';
};
$('marchAgain').onclick = () => {
  setAncestor(0);
  Object.assign(trail, { t: 0, run: true });
  $('marchPlay').textContent = 'とめる';
};
$('marchBack').onclick = () => {
  stopFilm(false);
  show(cameFrom === 'march' ? 'island' : cameFrom);
};

/* ---- 家系図 ---- */
let hitTree = null;
let treeFrom = 'island';
function openTree() {
  if (!isl?.history.length) return;
  treeFrom = screen;
  show('tree');
  hitTree = drawTree($('treeView'), $('treeAxis'), { kinds: isl.kinds, history: isl.history, lines: isl.lines, wide: $('treeBox').clientWidth });
  // 最初の子が、まん中に来るところから
  $('treeBox').scrollTo(hitTree.root - $('treeBox').clientWidth / 2, 0);
}
$('showTree').onclick = openTree;
$('treeBack').onclick = () => show(treeFrom);
$('treeView').onclick = (e) => {
  const b = $('treeView').getBoundingClientRect();
  const k = hitTree?.(e.clientX - b.left, e.clientY - b.top);
  if (k) kindCard(k);
};

/* ---- 1万年の記録 ---- */
function finish() {
  isl.done = true;
  timer = 0;
  const alive = isl.kinds.filter((k) => k.known && k.alive).sort((a, b) => b.alive - a.alive);
  const folk = alive.slice(0, 4).map((k) => {
    const live = [...isl.folk.values()].filter((q) => q.kind === k.id).sort((a, b) => b.age - a.age);
    const q = live.find((o) => o.home === k.home) || live[0];
    return { id: q.id, name: k.name, home: q.home, strokes: q.strokes, gait: q.gait, fang: q.fang, face: q.face, n: k.alive };
  });
  const first = isl.kinds[0].type;
  const words = closing(isl.kinds, first, folk[0] ? { ...folk[0] } : first);
  isl.end = { alive, folk, words };
  const guest = isl.kinds[1]?.root === 1 ? { name: isl.kinds[1].name, strokes: isl.kinds[1].type.strokes, face: isl.kinds[1].type.face } : null;
  save.past.push({ name: isl.name, first: { strokes: first.strokes, face: first.face }, guest, folk: folk.map(({ name, home, strokes: s, fang, face, n }) => ({ name, home, strokes: s, fang, face, n })), words, years: isl.gen, cold: isl.isle.cold });
  save.past = save.past.slice(-8);
  keep();
  write('run', null);
  const years = isl.gen % 100 === 0 ? `${isl.gen / 100}万年` : yearOf(isl.gen);
  $('endTitle').textContent = `「${isl.name}」の、${years}後`;
  poster($('poster'), { first: { strokes: first.strokes, face: first.face }, guest, folk, name: isl.name, years, closing: words, isle: isl.isle });
  const lost = isl.kinds.filter((k) => k.known && !k.alive).length;
  const news = isl.newFinds || [];
  $('endWords').innerHTML = `<h2>${esc(words)}</h2>
    <div class="nums"><div>生まれた子<b>${isl.births.toLocaleString('ja-JP')}</b></div><div>のこった種類<b>${alive.length}</b></div><div>消えた種類<b>${lost}</b></div></div>
    ${news.length ? `<p class="new"><b>図鑑が、${news.length}ますうまりました。</b>${news.slice(0, 5).map((id) => `「${FINDS.find((f) => f.id === id).name}」`).join('')}${news.length > 5 ? 'など' : ''}</p>` : ''}
    <button class="btn main big" id="eTrace">「${esc(folk[0]?.name ?? isl.name)}」になるまでを見る</button>
    <div class="grid2"><button class="btn" id="eTree">家系図</button><button class="btn" id="eEgg">たまごを送る</button><button class="btn" id="eMore">もう1万年</button><button class="btn" id="eNew">新しい島</button></div>`;
  $('eTrace').onclick = () => trace(folk[0].id, folk[0].name);
  $('eTree').onclick = openTree;
  $('eEgg').onclick = () => sendEgg(isl.folk.get(folk[0].id), folk[0].name);
  $('eMore').onclick = () => {
    Object.assign(isl, { goal: isl.goal + AGES, done: false, newFinds: [] });
    show('island');
  };
  $('eNew').onclick = () => {
    isl = null;
    strokes = [];
    past = [];
    show('draw');
  };
  $('endBox').scrollTop = 0;
  show('end');
  chime([0, 2, 4, 5, 7], 0.13);
  const msg = { type: 'arcade:result', slug: SLUG, text: `らくがき「${isl.name}」の、${years}後\n${words}`.slice(0, 190) };
  try {
    msg.image = $('poster').toDataURL('image/jpeg', 0.86);
  } catch {
    /* 文字だけ送る */
  }
  try {
    parent.postMessage(msg, location.origin);
  } catch {
    /* サイトの外で遊んでいるとき */
  }
}
$('endBack').onclick = () => show('island');
$('goPast').onclick = () => {
  sheet(`<h2 id="cardTitle">前の島</h2><div class="pasts">${save.past.map((p, i) => `<div><canvas data-p="${i}"></canvas><b>「${esc(p.name)}」${yearOf(p.years)}</b></div>`).reverse().join('')}</div><button class="btn" data-close>とじる</button>`);
  $('card').className = 'wide-card';
  $('card').querySelectorAll('[data-p]').forEach((cv) => {
    const p = save.past[cv.dataset.p];
    poster(cv, { first: p.first, guest: p.guest && okStrokes(p.guest.strokes) ? p.guest : null, folk: p.folk, name: p.name, years: p.years % 100 === 0 ? `${p.years / 100}万年` : yearOf(p.years), closing: String(p.words || ''), isle: { cold: Number(p.cold) || 0 } });
  });
};

/* ---- たまご: 1ぴきをリンクに入れて送る。サーバーには何も送らない ---- */
let egg = null;
let partner = null; // 自分の子といっしょに放す、とどいたたまご
const pack = (o) => btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(o)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unpack = (s) => JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (ch) => ch.charCodeAt(0))));
function sendEgg(q, name) {
  const data = { n: name.slice(0, 11), f: q.face ? 1 : 0, s: q.strokes.map((s) => [Math.round(s.h), Math.round(s.s * 100), Math.round(s.l * 100), ...s.pts.flat().map(Math.round), ...(s.w ? [Math.round(s.w * 100)] : [])]), g: q.gait };
  const page = (() => {
    try {
      return parent.location.pathname.includes('/games/') ? parent.location.origin + parent.location.pathname : null;
    } catch {
      return null;
    }
  })();
  const url = `${page || location.origin + location.pathname}#tamago=${pack(data)}`;
  sheet(`<h2 id="cardTitle">「${esc(name)}」の、たまご</h2><canvas id="portrait"></canvas>
    <p>このリンクを開いた人の島で、かえります。その先の1万年は、別の話になります。</p>
    <label class="field">リンク<input id="eggUrl" readonly value="${esc(url)}" /></label>
    <button class="btn main big" id="eggSend">リンクを送る</button><p id="eggSaid" role="status"></p><button class="btn" data-close>とじる</button>`);
  walker($('portrait'), q, 'hara');
  $('eggSend').onclick = async () => {
    const text = `「${name}」のたまごです。らくがきの、1万年後`;
    try {
      if (matchMedia('(pointer: coarse)').matches && navigator.share) return await navigator.share({ text, url });
      await navigator.clipboard.writeText(`${text}\n${url}`);
      $('eggSaid').textContent = 'コピーしました。';
    } catch (e) {
      if (e?.name === 'AbortError') return;
      $('eggUrl').focus();
      $('eggUrl').select();
      $('eggSaid').textContent = '上のリンクを、コピーしてください。';
    }
  };
}
function findEgg() {
  let hash = location.hash;
  try {
    if (!hash.includes('tamago=')) hash = parent.location.hash;
  } catch {
    /* サイトの外 */
  }
  const code = /tamago=([\w-]{20,9000})/.exec(hash)?.[1];
  if (!code) return null;
  try {
    const d = unpack(code);
    const list = d.s.map(([h, s, l, ...p]) => ({ h: clamp(Number(h), 0, 360), s: clamp(s / 100, 0, 1), l: clamp(l / 100, 0.1, 0.9), ...(p.length % 2 && { w: clamp(p[p.length - 1] / 100, 0.35, 2.8) }), pts: Array.from({ length: Math.floor(p.length / 2) }, (_, i) => [Number(p[i * 2]), Number(p[i * 2 + 1])]) }));
    if (!okStrokes(list)) return null;
    for (const s of list) if (isRing({ pts: s.pts })) s.pts[s.pts.length - 1] = s.pts[0].slice();
    const rig = bodyOf(list, !!d.f);
    if (!rig) return null;
    const gait = Array.isArray(d.g) && d.g.length === gaitLength(rig) && d.g.every((v) => Number.isFinite(v) && Math.abs(v) < 5) ? d.g : null;
    return { name: String(d.n || '').replace(/[<>&"']/g, '').slice(0, 10), strokes: list, gait, face: !!d.f, fang: 0 };
  } catch {
    return null;
  }
}
function hatch() {
  const first = egg;
  try {
    parent.history.replaceState(parent.history.state, '', parent.location.pathname);
  } catch {
    /* サイトの外 */
  }
  isl = null;
  sheet(`<h2 id="cardTitle">「${esc(first.name)}」の、たまご</h2><canvas id="portrait"></canvas>
    <p>友だちの島で、進化した子です。どうしますか？</p>
    <button class="btn main big" id="both">自分もかいて、いっしょに放す</button>
    <button class="btn" id="alone">この子だけ、放す</button><button class="btn" data-close>あとで</button>`);
  walker($('portrait'), first, 'hara');
  $('both').onclick = () => {
    closeSheet();
    [partner, egg] = [first, null];
    strokes = [];
    past = [];
    show('draw');
  };
  $('alone').onclick = () => {
    closeSheet();
    egg = null;
    refreshTitle();
    ready(first);
  };
}

/* ---- 遊び方・音・キー ---- */
$('goHelp').onclick = () => sheet(`<h2 id="cardTitle">遊び方</h2><ul>
  <li>かいた絵は、本物の重さと関節をもつ体になって、島で暮らします。</li>
  <li>子どもは、親を少しだけかきまちがえた絵です。線がずれたり、ふえたり、色が変わったりします。</li>
  <li>太い線は、重くて力が強く、腹がへります。細い線は、軽くて、風によくのります。太さも、子どもに伝わります。</li>
  <li>食べものを取れる子、寒さに負けない子、見つかりにくい子が、のこります。どの形がよいかは、島しか知りません。</li>
  <li>1000年に1度だけ、島に何かを起こせます。</li>
  <li>放すとき、もう1ぴきいっしょに放せます。友だちのたまごや、前の島の子孫と、どちらの子孫がのこるか。</li>
  <li>生きものを押すと、その子の先祖を、はじめの1ぴきまでたどれます。</li></ul><button class="btn main big" data-close>とじる</button>`);
document.querySelectorAll('[data-go]').forEach((b) => (b.onclick = () => show(b.dataset.go)));
const sound = () => $('sound').setAttribute('aria-pressed', String(!save.mute));
$('sound').onclick = () => {
  save.mute = !save.mute;
  sound();
  keep();
};
addEventListener('keydown', (e) => {
  if (e.target.matches?.('input')) return;
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  if (e.key === 'Escape' && !$('sheet').hidden && $('sheet').dataset.can === 'true') closeSheet();
  else if (e.key.toLowerCase() === 'z' && screen === 'draw') undo();
  else if (e.key.toLowerCase() === 'm') $('sound').click();
  else if (screen === 'island' && $('sheet').hidden && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) camTo = clamp((camTo ?? cam) + (e.key === 'ArrowLeft' ? -500 : 500), 0, WIDE);
  if (/^(Arrow|Page| $)/.test(e.key) && !e.target.matches?.('button, #treeBox, #endBox')) e.preventDefault();
});

/* ---- はじめの画面の絵: ほんとうに1万年たった、ある子の先祖たち ---- */
const art = createArt($('art'), { calm: calm.matches, wideAt: 0.73 });

/* ---- 時計 ---- */
let before = 0;
let due = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - before) / 1000 || 0);
  before = now;
  due = Math.min(3, due + dt * FPS);
  const steps = Math.floor(due);
  due -= steps;
  const time = now / 1000;
  if (screen === 'title') art(steps, dt, time);
  else if (screen === 'island' && isl) {
    march(dt);
    const w = $('view').clientWidth;
    stepActors(dt, steps, viewOf(w, $('view').clientHeight).half);
    if (isl) paintIsland(dt, time);
  } else if (screen === 'march' && trail) paintMarch(steps, dt, time);
  if (paintCard && !$('sheet').hidden) paintCard(steps, time);
}
addEventListener('resize', () => {
  if (screen === 'draw') paintPaper();
  if (screen === 'march') paintFilm();
  if (screen === 'tree') openTreeAgain();
});
const openTreeAgain = () => (hitTree = drawTree($('treeView'), $('treeAxis'), { kinds: isl.kinds, history: isl.history, lines: isl.lines, wide: $('treeBox').clientWidth }));
addEventListener('pagehide', () => isl && !isl.done && isl.gen > 0 && !busy && store());
egg = findEgg();
sound();
refreshTitle();
requestAnimationFrame(frame);
