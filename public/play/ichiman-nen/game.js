import { createArt } from './art.js';
import { createDirector, createLight, lotAt } from './auto.js';
import { LAST, awayStory, partly, since, waiting } from './away.js';
import { LATER, effect, later, measure } from './change.js';
import { CRAYONS, INK, creature, css, stroke } from './draw.js';
import { okStrokes, packEgg, readEgg } from './egg.js';
import { AGES, LATE, found } from './evolve.js';
import { FINDS } from './finds.js';
import { bodyOf, gaitLength, random } from './genome.js';
import { createHori } from './hori-play.js';
import { icon } from './icons.js';
import { needed, pack, toEngine, unpack } from './keep.js';
import { heads, poster, thumb } from './poster.js';
import { MAX_STROKES, PAPER, lengthOf } from './rig.js';
import { STARTERS } from './sample.js';
import { PAINT, airOf, backdrop, behind, birds, dusk, front, gusts, land, nightOf, strip } from './scene.js';
import { FAVS, KEEP, createShelf, okPast } from './shelf.js';
import { FPS, createSim } from './sim.js';
import { RUBBER, erase, mirror, toolRow } from './tools.js';
import { drawTree, forget, portrait } from './tree.js';
import { createWhole } from './whole.js';
import { closing, nearName, remark, whyOf, yearOf } from './words.js';
import { EVENTS, HOMES, LAND, WIDE, ground, newIsland, placeOf } from './world.js';

const SLUG = 'ichiman-nen';
const $ = (id) => document.getElementById(id);
const app = $('app');
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const esc = (s) => String(s).replace(/[&<>"']/g, (ch) => `&#${ch.charCodeAt(0)};`);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/* ---- 記録 ---- */
const read = (key) => {
  try {
    return JSON.parse(localStorage.getItem(`${SLUG}:${key}`));
  } catch {
    return null;
  }
};
/** 書けたら true。 */
const write = (key, value) => {
  try {
    if (value === null) localStorage.removeItem(`${SLUG}:${key}`);
    else localStorage.setItem(`${SLUG}:${key}`, JSON.stringify(value));
    return true;
  } catch {
    return false; // 記録なしで遊べる
  }
};
const save = (() => {
  const d = read('save') || {};
  return { finds: d.finds && typeof d.finds === 'object' ? d.finds : {}, past: (Array.isArray(d.past) ? d.past : []).filter(okPast).slice(-KEEP), mute: d.mute === true, told: d.told === true, auto: d.auto === true };
})();
const shelf = createShelf(save.past, { put: write, get: read, drop: (key) => write(key, null) });
const foundCount = () => FINDS.filter((f) => save.finds[f.id]).length;
function keep() {
  write('save', save);
  try {
    if (save.past.length || foundCount()) localStorage.setItem(`arcade:record:${SLUG}`, JSON.stringify({ label: `見つけたこと ${FINDS.length}のうち${foundCount()}つ${save.past.length ? `・育てた島 ${save.past.length}つ` : ''}`, updatedAt: Date.now() }));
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
/** 年を、短く。1万年ちょうどなら「1万年」。 */
const span4 = (gen) => (gen && gen % 100 === 0 ? `${gen / 100}万年` : yearOf(gen));
let artEgg = null;
/** 待っている年の合計。はじめの画面を開いたまま時間がたったら、出しなおす。 */
const owed = () => save.past.reduce((sum, p) => sum + (p.id ? since(p, Date.now()).gens : 0), 0);
let [titled, looked] = [0, 0];
function refreshTitle() {
  const run = read('run');
  const now = Date.now();
  // 端末の時計がもどっていたら、そこから数えなおす
  const odd = save.past.filter((p) => p.id && since(p, now).broken);
  odd.forEach((p) => (p.at = now));
  if (odd.length) keep();
  const wait = egg ? null : waiting(save.past, run, now);
  titled = owed();
  $('goSeeIsle').hidden = !wait;
  // いちばん目立つボタンは、いつも1つ
  $('goSeeIsle').classList.toggle('main', !!wait);
  $('goDraw').classList.toggle('main', !wait);
  if (wait) {
    $('isleNote').innerHTML = `「${esc(wait.p.name)}」の島は、<br />あれから${yearOf(wait.gens)}`;
    $('goSeeIsle').onclick = () => openPast(wait.p);
  }
  $('goOn').hidden = !run;
  if (run) $('onNote').textContent = `「${run.name}」の島・${yearOf(run.gen)}`;
  $('findCount').textContent = ` ${foundCount()} / ${FINDS.length}`;
  $('goDrawWord').textContent = egg ? 'たまごをかえす' : '生きものをかく';
  $('goDrawNote').textContent = egg ? '友だちの島から' : `線は${MAX_STROKES}本まで`;
  $('lead').innerHTML = egg ? `「${esc(egg.name)}」のたまごが、<br />友だちの島から届きました。` : 'かいた生きものを島に放します。<br />1万年たつと、子孫はどんな姿に？';
  if (artEgg !== egg) {
    artEgg = egg;
    art.only(egg, egg && `「${egg.name}」`);
  }
  $('lead').hidden = !!wait;
  $('shelf').hidden = !save.past.length || !!egg || (!!wait && save.past.length === 1);
  const more = (p) => (p.id && p.id !== run?.id ? since(p, now).gens : 0);
  $('shelfRow').innerHTML = save.past.map((p, i) => `<button data-p="${i}" aria-label="「${esc(p.name)}」の島をひらく"><canvas></canvas><b>${esc(p.name)}</b><span>${p.fav ? '★ ' : ''}${span4(p.years)}</span>${more(p) ? `<span class="more">＋${yearOf(more(p))}</span>` : ''}</button>`).reverse().join('');
  $('shelfRow').querySelectorAll('button').forEach((b) => {
    const p = save.past[b.dataset.p];
    const { c, w, h } = fit(b.querySelector('canvas'));
    if (w) thumb(p, c, w, h);
    b.onclick = () => openPast(p);
  });
}

/* ---- かく ---- */
let strokes = [];
let color = 1;
let pen = null;
let past = [];
const TIPS = {
  empty: '島に放す1ぴきをかきます。まると線2本でもへびでも、いすでも。',
  small: '小さすぎて立てません。もう少し大きくかいてください。',
  stiff: 'まだ動かせる所がありません。線をつけると、手足になります。',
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
  $('tip').textContent = !strokes.length ? TIPS.empty : !long ? TIPS.small : !n ? TIPS.stiff : strokes.length >= MAX_STROKES ? TIPS.full : `曲がる所が ${n}か所。この子を島に放せます。`;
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
  $('tip').textContent = now.rubber ? 'こすった所が消えて、線はそこで切れます。' : now.w < 1 ? '細い線は軽い。力は弱い。風には、よくのります。' : now.w > 1 ? '太い線は重くて、力が強い。腹もへります。' : 'ふつうの太さです。';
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
/** いっしょに放せる子: とどいたたまご、いままでの島の子孫（どちらも、もう進化した子なので、あとから着く）、おまかせ。 */
function rivals() {
  const list = [];
  if (partner) list.push({ ...partner, late: true });
  for (const p of save.past.slice().reverse()) for (const q of p.folk.slice(0, 2)) {
    if (list.length < 7 && !list.some((o) => o.name === q.name)) list.push({ name: q.name, strokes: q.strokes, face: !!q.face, gait: Array.isArray(q.gait) ? q.gait : null, late: true });
  }
  const names = ['まんまる', 'いぬっぽい', 'にょろり', 'くもあし', 'ひとがた', 'いすのあし', 'くびなが', 'さかな'];
  for (let i = 0; list.length < 8 && i < 4; i++) {
    const k = (lent + i * 3) % STARTERS.length;
    list.push({ ...found(STARTERS[k], CRAYONS), name: names[k] });
  }
  return list.filter((q) => {
    const rig = bodyOf(q.strokes, q.face);
    if (rig && q.gait && q.gait.length !== gaitLength(rig)) q.gait = null;
    return rig;
  });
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
    <div class="field">もう1ぴき、いっしょに放しますか？<div class="rivals" role="group" aria-label="いっしょに放す子"><button data-r="-1">なし</button>${others.map((q, i) => `<button data-r="${i}"><canvas></canvas>${esc(q.name)}</button>`).join('')}</div></div>
    <p id="guestNote" role="status"></p>
    ${read('run') ? '<p>とちゅうの島はなくなります。</p>' : ''}
    <button class="btn main big" id="release">島に放す</button><button class="btn" data-close>まだ</button>`);
  walker($('portrait'), { ...first, gait: null }, 'hara');
  const mark = () => {
    $('card').querySelectorAll('[data-r]').forEach((b) => b.setAttribute('aria-pressed', String((others[b.dataset.r] ?? null) === guest)));
    $('guestNote').hidden = !guest;
    $('guestNote').textContent = !guest ? '' : guest.late ? `もう進化した子なので、1000年あとに草原へ流れつきます。` : `かいた子は草原に、「${guest.name}」は林に着きます。`;
  };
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
let isleFrom = 'end'; // 1万年たった島を見ているとき、「もどる」で帰る画面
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
  $('newsText').textContent = '島まで泳がせています…';
  const snap = await ask('start', { ancestor: { strokes: first.strokes, gait: first.gait || null, fang: 0, face: first.face, name: first.name }, guest: guest && { strokes: guest.strokes, gait: guest.gait || null, face: guest.face, name: guest.name, late: !!guest.late }, seed: 1 + Math.floor(Math.random() * 1e9) });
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
  isl = { first, guest, name: first.name, gen: 0, folk: new Map(), book: new Map(), kinds: [], lines: [], isle: newIsland(), goal: AGES, used: [], finds: {}, history: [], kills: 0, births: 0, fresh: [], more: {} };
  actors.clear();
  forget();
  $('see').hidden = $('effect').hidden = true;
  queued = null;
  busy = true;
  hold = false;
  playing = true;
  timer = 0;
  [cam, camTo] = [2400, null];
  film.clear();
  [zoom, zoomTo, touched] = [1, 1, -1e9];
  for (const t of ['0', '1']) $('count').dataset[`n${t}`] = '';
  $('news').disabled = false;
  $('newsYear').textContent = '';
  buttons();
}
function buttons() {
  $('play').textContent = isl?.done ? 'もう1万年' : playing ? 'とめる' : 'すすめる';
  $('speed').hidden = !!isl?.done;
  $('speed').setAttribute('aria-pressed', String(fast));
  $('speed').textContent = fast ? 'ゆっくり' : 'はやく';
  $('auto').hidden = !!isl?.done;
  $('auto').setAttribute('aria-pressed', String(save.auto));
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
  const one = { q, rig, strokes: q.strokes, fang: q.fang, sim: null, t: near ? 0 : 1, gone: null, still: 0, last: x, flip: 1, lane: q.id % ROWS, stroll: 5 + Math.random() * 14 };
  one.sim = createSim(rig, q.gait, placeOf(q.home, isl.isle), { at: x, dir, warm: Math.random() * 4 });
  actors.set(q.id, one);
}
function turn(one, dir) {
  const [a, b] = span(one.q.home);
  one.flip = -1;
  one.still = 0;
  one.sim = createSim(one.rig, one.q.gait, placeOf(one.q.home, isl.isle), { at: clamp(one.sim.where(), a, b), dir, warm: one.sim.t, ...((one.q.home === 'tani' || one.q.home === 'umi') && { high: one.sim.middle() }) });
}

/** 計算のほうから来た1世代を、島に入れる（まだ、画面には何も出さない）。 */
function absorb(snap) {
  isl.gen = snap.gen;
  isl.kinds = snap.kinds;
  isl.kills = snap.kills;
  isl.births = snap.births;
  isl.more = snap.more;
  const changed = JSON.stringify(snap.isle) !== JSON.stringify(isl.isle);
  if (changed && !snap.old && !calm.matches) isl.morph = { from: { ...isl.isle, food: { ...isl.isle.food } }, t: 0 };
  isl.isle = { ...snap.isle, food: { ...snap.isle.food } };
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
    isl.book.set(q.id, q);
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
}
function apply(snap) {
  absorb(snap);
  if (snap.lines.some((l) => l.type === 'arrive')) isl.arrived = snap.lines.find((l) => l.type === 'arrive').id;
  const after = afterwards();
  if (after) isl.lines.push(after);
  tell(after ? [...snap.lines, after] : snap.lines);
  if (save.auto) lastOnes();
  if ($('effect').hidden === false && isl.gen > isl.effectAt + (fast ? 4 : 1)) $('effect').hidden = true;
  $('year').textContent = yearOf(isl.gen);
  const kinds = isl.kinds.filter((k) => k.known && k.alive).length;
  $('count').textContent = `${heads(isl.folk.size)}・${kinds}種類`;
  if (isl.kinds[1]?.root === 1) {
    const n = [0, 0];
    for (const q of isl.folk.values()) n[isl.kinds[q.kind].root]++;
    $('count').textContent += `\n「${isl.kinds[0].name}」の子孫 ${n[0]}\n「${isl.kinds[1].name}」${isl.more?.due ? `は、${(LATE * 100).toLocaleString('ja-JP')}年に着く` : `の子孫 ${n[1]}`}`;
  }
  // 鳴る音は、数と世代から
  if (isl.gen && !fast) tone(SCALE[(isl.gen * 2) % 5] / 2, 0, 0.5, 'sine', 0.05);
  if (isl.gen && isl.gen % 10 === 0) store();
}
/** 前にえらんだできごとの、500年たった、その後。 */
function afterwards() {
  const one = isl.watch;
  if (!one || isl.gen < one.gen + LATER) return null;
  isl.watch = null;
  return { gen: isl.gen, type: 'after', text: later(one.id, one.before, measure([...isl.folk.values()], isl.isle, isl.kills)), place: one.place };
}
/** 下の帯に出す文。id は、「見に行く」で行ける子。 */
function news(small, text, id = null) {
  $('newsYear').textContent = small;
  $('newsText').textContent = text;
  isl.see = id;
  $('see').hidden = save.auto || !actors.has(id);
}
const yearly = (gen) => `${yearOf(gen)}　くわしい年表`;
function jingle(line) {
  if (line.type === 'find' && isl.fresh.some((f) => f.find === line.find)) chime([4, 5, 7], 0.08);
  else if (line.type === 'kind' || line.type === 'land') chime([2, 4], 0.09, 0.06);
  else if (line.type === 'event') chime([4, 2, 0], 0.14);
}
/** いちばん言いたいことを1つ、下の帯に。 */
function tell(lines) {
  // 自動のときは、カメラの番が、1つずつ見せる
  if (save.auto && !isl.done) {
    for (const l of lines) {
      const q = isl.folk.get(l.id);
      if (l.type !== 'event') film.cue({ ...l, kind: q?.kind ?? l.kind, home: q?.home ?? l.place ?? isl.kinds[l.kind]?.home });
    }
    lines.forEach(jingle);
    return;
  }
  const order = ['start', 'arrive', 'end', 'event', 'after', 'land', 'find', 'kind', 'lost'];
  const top = lines.slice().sort((a, b) => Number(!!b.big) - Number(!!a.big) || order.indexOf(a.type) - order.indexOf(b.type))[0];
  if (!top) return;
  news(yearly(top.gen), top.text, top.id ?? null);
  // しばらくだれもさわっていなければ、画面のほうから見に行く（同じ景色のまま、時間だけが過ぎないように）
  const now = performance.now();
  if (!calm.matches && isl.gen > 0 && !hold && now - touched > 9000 && now - moved > (fast ? 7000 : 4000)) {
    if (top.type === 'after' && top.place) camTo = middleOf(top.place);
    else if (actors.has(isl.see) && Math.abs(actors.get(isl.see).sim.where() - cam) > 500) visit(actors.get(isl.see));
    if (camTo !== null) moved = now;
  }
  jingle(top);
}
/** とちゅうの島をしまう。いつ閉じても、同じ年から始められるように。 */
function store() {
  if (!isl || isl.done || !isl.gen || isl.gen >= isl.goal || !isl.folk.size) return;
  const { name, gen, first, guest, id, watch } = isl;
  write('run', { v: 2, name, gen, id, watch, first: { strokes: first.strokes, face: first.face, name }, guest: guest && { strokes: guest.strokes, face: guest.face, name: guest.name }, island: pack(isl) });
  const need = needed(isl.kinds, isl.folk.values(), isl.book);
  for (const key of isl.book.keys()) if (!need.has(key)) isl.book.delete(key);
}
/** しまってあった形（keep.js の unpack）から、島を組みなおす。 */
function revive(u, first, guest) {
  reset(first, guest);
  Object.assign(isl, u, { folk: new Map(), used: u.used || [], births: u.births || 0 });
}
$('goOn').onclick = async () => {
  const run = read('run');
  if (!run || !okStrokes(run.first?.strokes)) return write('run', null), refreshTitle();
  connect();
  show('island');
  try {
    let data;
    if (run.data) {
      // 前の版が、そのままの形でしまった島
      reset(run.first, run.guest || null);
      Object.assign(isl, { goal: run.goal || AGES, used: run.used || [], asked: run.asked, lines: run.lines || [], history: run.data.world.history, book: new Map(run.data.world.book.map((c) => [c.id, c])) });
      data = run.data;
    } else {
      const u = unpack(run.island);
      data = toEngine(u);
      revive(u, run.first, run.guest || null);
      Object.assign(isl, { id: run.id, watch: run.watch });
    }
    isl.name = run.name;
    const snap = await ask('restore', { data });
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
/** 島に、いま起こせることを3つ。同じ島の同じ年なら、いつも同じ3つ。 */
function offers() {
  const rnd = random(isl.gen * 7919 + (isl.births || 1) * 31 + isl.used.length);
  const pool = EVENTS.filter((e) => (!e.ok || e.ok(isl.isle)) && !(e.once && isl.used.includes(e.id)) && !(e.crash && isl.folk.size < 30) && isl.used[isl.used.length - 1] !== e.id);
  const list = [];
  while (list.length < 3 && pool.length) list.push(pool.splice(Math.floor(rnd() * pool.length), 1)[0]);
  return { list, rnd };
}
const choiceOf = (e) => `<button class="choice" data-e="${e.id}">${icon(e.id)}<b>${e.name}</b><span>${e.note}</span></button>`;
function choose() {
  hold = true;
  timer = 0;
  if (isl.arrived) return arrival();
  const { list, rnd } = offers();
  sheet(`<h2 id="cardTitle">${yearOf(isl.gen)}たちました。島に何を起こしますか？</h2>
    ${list.map(choiceOf).join('')}
    <div class="grid2"><button class="btn" data-e="">何もしない</button><button class="btn" id="byLot"></button></div><p id="lotSay" role="status"></p>`, false);
  const buttons = [...$('card').querySelectorAll('[data-e]')];
  buttons.forEach((b) => (b.onclick = () => happen(b.dataset.e)));
  isl.lot = { t: 0, buttons, win: Math.floor(rnd() * buttons.length) };
  lotState();
  $('byLot').onclick = () => {
    setAuto(!save.auto);
    lotState();
  };
}
/** 自動のときは、くじで決まる。そのことを、札にも書く。 */
function lotState() {
  isl.lot.t = 0;
  isl.lot.buttons.forEach((b) => b.classList.remove('on'));
  $('byLot').textContent = save.auto ? '自動をやめる' : '自動で進む';
  $('lotSay').textContent = save.auto ? 'くじで決まります。押せば、えらべます。' : '「自動で進む」にすると、ここもくじで決まり、見ているだけで1万年たちます。';
}
function drawLot(dt) {
  const { lot } = isl;
  if (!lot || !save.auto || $('sheet').hidden || !hold) return;
  lot.t += dt;
  const { on, over } = lotAt(lot.t, lot.buttons.length, lot.win, fast ? 'fast' : 'slow', calm.matches);
  if (on !== lot.on) {
    lot.on = on;
    lot.buttons.forEach((b, i) => b.classList.toggle('on', i === on));
    if (on >= 0) tone(SCALE[on * 2], 0, 0.08, 'triangle', 0.05);
  }
  if (over) happen(lot.buttons[lot.win].dataset.e);
}
async function happen(id) {
  if (!hold) return;
  closeSheet();
  isl.lot = null;
  const mine = isl;
  if (id) {
    busy = true;
    const before = measure([...isl.folk.values()], isl.isle, isl.kills);
    const snap = await ask('happen', { id });
    if (mine !== isl) return;
    busy = false;
    isl.used.push(id);
    if (id === 'inseki') isl.flash = 1;
    if (id === 'jishin' && !calm.matches) isl.shake = 1.4;
    apply(snap);
    const now = measure([...isl.folk.values()], isl.isle, isl.kills);
    const { place, rows } = effect(id, before, now);
    // 数がへるできごとは、へった後からの500年を見る
    isl.watch = { id, gen: isl.gen, place, before: EVENTS.find((e) => e.id === id).crash || id === 'hashika' ? now : before };
    showEffect(id, rows);
    const fang = id === 'kiba' && [...isl.folk.values()].filter((q) => q.fang > 0.35).sort((a, b) => b.id - a.id)[0];
    // 数がへったときは、のこった子がいちばん多い所へ
    const most = (id === 'inseki' || id === 'hashika') && HOMES.reduce((p, q) => (now.here[q] > now.here[p] ? q : p));
    if (save.auto) {
      film.clear();
      film.cue({ ...snap.lines.find((l) => l.type === 'event'), id: fang?.id, home: place || most || undefined });
    } else if (place || most) camTo = middleOf(place || most);
    else if (fang && actors.has(fang.id)) visit(actors.get(fang.id));
    moved = performance.now();
  } else {
    const none = { gen: isl.gen, type: 'none', text: 'この1000年は、何も起こしませんでした。' };
    isl.lines.push(none);
    tell([none]);
  }
  isl.asked = isl.gen;
  hold = false;
  // 変わったところを見るあいだ、少し待つ
  timer = id ? (fast ? -1.2 : -2) : 0;
}
/** 何が変わったかを、前と後の数で、景色の上に出す。 */
function showEffect(id, rows) {
  isl.effectAt = isl.gen;
  $('effect').innerHTML = `${icon(id)}<div>${rows.map(([what, a, b]) => `<p>${what}<b>${a}${b === undefined ? '' : `<i aria-label="から">→</i>${b}`}</b></p>`).join('')}</div>`;
  $('effect').hidden = false;
}
/** 1000年目に、友だちのたまごが着いたとき。 */
function arrival() {
  const q = isl.folk.get(isl.arrived) || [...isl.folk.values()].find((o) => isl.kinds[o.kind].root === 1);
  isl.arrived = null;
  isl.lot = null;
  const n = [...isl.folk.values()].filter((o) => isl.kinds[o.kind].root === 0).length;
  const [a, b] = [0, 1].map((k) => esc(isl.kinds[k].name));
  sheet(`<h2 id="cardTitle">「${b}」のたまごが流れつきました</h2><canvas id="portrait"></canvas>
    <p>草原で8ぴきかえりました。いま島にいる「${a}」の子孫は${heads(n)}です。ここからは同じ食べものを分けあいます。</p>
    <button class="btn main big" id="goSee">見に行く</button>`, false);
  walker($('portrait'), q, 'hara');
  $('goSee').onclick = () => {
    isl.wait = null;
    closeSheet();
    isl.asked = isl.gen;
    hold = false;
    timer = -1.5;
    const o = actors.get(q.id);
    if (o) visit(o);
  };
  if (save.auto) isl.wait = { t: 0, go: $('goSee').onclick };
}
const middleOf = (home) => (LAND[home].x0 + LAND[home].x1) / 2 - (home === 'umi' ? 60 : 0);
/** その子を、画面のまん中に。 */
function visit(o) {
  camTo = o.sim.where();
  o.ring = 3;
}

/* ---- 自動で進む（auto.js） ---- */
const film = createDirector();
const light = createLight();
/** 画面にさわった人がいれば、しばらくカメラをまかせる。 */
const handsOff = () => performance.now() - touched > 8000;
function setAuto(on) {
  save.auto = on;
  keep();
  film.clear();
  [zoomTo, camTo] = [1, null];
  if (on) {
    [playing, touched] = [true, -1e9];
    if (isl?.lines.length) film.cue({ ...isl.lines[isl.lines.length - 1], gen: isl.gen });
  } else if (isl) news(yearly(isl.gen), '自動をやめました。1000年に1度、手でえらびます。');
  buttons();
}
$('auto').onclick = () => {
  setAuto(!save.auto);
  tone(SCALE[save.auto ? 5 : 2], 0, 0.14);
};
/** 名前のある種類の、さいごの1ぴきになったとき。 */
function lastOnes() {
  for (const k of isl.kinds) {
    if (!k.known || k.alive > 3) (isl.lasts ??= new Set()).delete(k.id);
    if (!k.known || k.alive !== 1 || k.peak < 8 || isl.lasts?.has(k.id)) continue;
    (isl.lasts ??= new Set()).add(k.id);
    const q = [...isl.folk.values()].find((c) => c.kind === k.id);
    if (q) film.cue({ type: 'last', gen: isl.gen, id: q.id, kind: k.id, still: () => isl.kinds[k.id]?.alive === 1 && isl.folk.has(q.id), text: `「${k.name}」は、いま、この1ぴきだけ。いちばん多いときは、${heads(k.peak)}いました。` });
  }
}
/** 見まわりの場面に付ける文。 */
function words(shot) {
  if (shot.type === 'wide') {
    const here = [...isl.folk.values()].filter((q) => q.home === shot.home);
    const top = isl.kinds.filter((k) => k.name).map((k) => [k, here.filter((q) => q.kind === k.id).length]).sort((a, b) => b[1] - a[1])[0];
    return { small: LAND[shot.home].name, text: `いま、${heads(here.length)}が暮らしています。${top?.[1] ? `いちばん多いのは${top[0].name}。` : ''}` };
  }
  const q = isl.folk.get(shot.id);
  const kind = isl.kinds[q.kind];
  return { small: `${nearName(kind, isl.kinds)}${kind.name ? '' : 'の、変わった子'}　${LAND[q.home].name}`, text: remark(q, { isle: isl.isle }) };
}
/** カメラを、いまの場面へ。遠いところへは、流れずに切りかわる。 */
function shoot(shot) {
  news(shot.small ?? yearly(shot.gen), shot.text);
  if (!handsOff()) return;
  const o = actors.get(shot.id);
  if (!o && !shot.home) return void (zoomTo = 1);
  camTo = o ? o.sim.where() : middleOf(shot.home);
  const { half } = viewOf($('view').clientWidth, $('view').clientHeight);
  zoomTo = o && !calm.matches ? closeTo(o) : 1;
  if (calm.matches || Math.abs(camTo - cam) > half * 2.4) {
    [cam, camTo, zoom] = [camTo, null, o ? 1 + (zoomTo - 1) * 0.5 : 1];
    level = null;
  }
  if (o && !shot.small) o.ring = 3;
}
function autoTick(dt) {
  if (!isl || !save.auto) return;
  if (isl.wait && !$('sheet').hidden) {
    isl.wait.t += dt;
    if (isl.wait.t > (fast ? 3 : 6)) isl.wait.go();
    return;
  }
  drawLot(dt);
  if (isl.done || !playing || hold || !$('sheet').hidden) return;
  const shot = film.step(dt, { gen: isl.gen, fast, words, folk: [...actors.values()].filter((o) => !o.gone).map((o) => o.q) });
  if (shot) shoot(shot);
  // 追っている子が動けば、カメラも動く
  const o = actors.get(film.now?.id);
  if (!o || !handsOff()) return;
  if (o.gone && !o.seen) {
    o.seen = true;
    film.gone();
  }
  camTo = o.sim.where();
}

/* ---- 島を見る ---- */
let [zoom, zoomTo] = [1, 1];
const viewOf = (w, h) => {
  const deck = $('deck').offsetHeight;
  const wide = w > h;
  const k = zoom * (wide ? clamp((h - deck) / 640, 0.34, 0.95) : clamp(w / 1000, 0.34, 0.8));
  const base = (h - deck) * (wide ? 0.76 : 0.82);
  return { k, base, half: w / 2 / k };
};
/** 1ぴきに寄るときの大きさ: 小さい子ほど、近くへ。 */
function closeTo(o) {
  const [w, h] = [$('view').clientWidth, $('view').clientHeight];
  const { k, base } = viewOf(w, h);
  const size = Math.max(o.q.h, o.q.w * 0.8, 90);
  return clamp(Math.min(base * 0.42, w * 0.5) / (size * (k / zoom)), 1.1, 1.9);
}
/** 画面にさわった時と、画面がひとりで動いた時。 */
let [touched, moved] = [0, 0];
/** 絵にかく島。できごとのあとは、前の形から少しずつ変わっていくところを見せる（計算のほうは、もう変わっている）。 */
let scenery = null;
const MIX = ['fruit', 'roof', 'step', 'wind', 'tide'];
function drawn(dt) {
  const { isle, morph } = isl;
  if (!morph) return isle;
  morph.t += dt / 1.8;
  if (morph.t >= 1) return (isl.morph = null), isle;
  const k = morph.t * morph.t * (3 - 2 * morph.t);
  const mix = (a, b) => a + (b - a) * k;
  return { ...isle, ...Object.fromEntries(MIX.map((key) => [key, mix(morph.from[key], isle[key])])), food: Object.fromEntries(HOMES.map((h) => [h, mix(morph.from.food[h], isle.food[h])])) };
}
/** 奥から手前へ、5列。奥の子は、少し小さく、うすく。段や天井のある所では、ほとんど重ねて立つ。 */
const ROWS = 5;
const DEPTH = { hara: 1, mori: 1, ana: 0.07, iwa: 0.08, umi: 0.3, tani: 0 };
let field = 200; // 草原と林の、奥行き（画面の下の空きに合わせる）
const rowY = (home, lane) => (DEPTH[home] * field * lane) / (ROWS - 1);
const near = (lane) => lane / (ROWS - 1);
let level = 0;
const levelAt = (x) => {
  let sum = 0;
  for (let i = -2; i <= 2; i++) {
    const at = clamp(x + i * 130, 0, WIDE);
    sum += at > 8560 ? 70 : Math.min(200, ground(at, scenery));
  }
  return sum / 5;
};
function paintIsland(dt, time) {
  const { c, w, h } = fit($('view'));
  zoom += (zoomTo - zoom) * Math.min(1, dt * 1.8);
  const { k, base, half } = viewOf(w, h);
  const isle = (scenery = drawn(dt));
  if (camTo !== null) {
    cam += (camTo - cam) * Math.min(1, dt * 3);
    if (Math.abs(camTo - cam) < 4) camTo = null;
  }
  const lo = Math.min(half, WIDE / 2);
  cam = clamp(cam, lo, WIDE - lo);
  level = level === null ? levelAt(cam) : level + (levelAt(cam) - level) * Math.min(1, dt * 5);
  const y1 = level + (h - base) / k + 20;
  const view = { x0: cam - half, x1: cam + half, y1, isle };
  const night = calm.matches ? 0 : nightOf(time - (isl.dawn ??= time));
  backdrop(c, w, h, isle, cam * k, time, base - level * k, night);
  c.save();
  c.translate(w / 2, base);
  if (isl.shake > 0) {
    isl.shake -= dt;
    c.translate(Math.sin(time * 61) * 7 * isl.shake, Math.sin(time * 47) * 4 * isl.shake);
  }
  c.scale(k, k);
  c.translate(-cam, -level);
  behind(c, view, time);
  birds(c, view, time);
  gusts(c, view, time);
  // 洞くつの岩は、地面といっしょに先に描き、生きものはその手前に
  land(c, view, time);
  field = clamp((h - $('deck').offsetHeight - base) / k - 26, 60, 210);
  const air = Object.fromEntries(HOMES.map((q) => [q, airOf(q, isle, night)]));
  const seen = [...actors.values()].filter((o) => Math.abs(o.sim.where() - cam) < half + 220);
  for (const o of seen.sort((a, b) => a.lane - b.lane || a.q.id - b.q.id)) paintOne(c, Object.assign(o, { air: air[o.q.home] }), time);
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
  strip(s.c, s.w, s.h, isle, [...actors.values()].filter((o) => !o.gone).map((o) => ({ x: o.sim.where(), y: Math.min(300, ground(o.sim.where(), isl.isle)), color: css({ ...o.q.tone, s: Math.max(0.35, o.q.tone.s), l: clamp(o.q.tone.l, 0.3, 0.6) }) })), view);
  placesState();
}
const blinks = (id, time) => (time * 0.9 + id * 1.37) % 4.2 < 0.13;
function paintOne(c, o, time) {
  const { sim } = o;
  const { home } = o.q;
  const x = sim.center();
  const foot = ground(sim.where(), isl.isle);
  c.save();
  // 島の形が変わっているとちゅうは、足もとも、絵の地面に合わせる
  c.translate(sim.at, rowY(home, o.lane) + ground(sim.where(), scenery) - foot);
  c.scale(sim.dir, 1);
  const size = 0.78 + 0.24 * near(o.lane);
  c.translate(x, foot);
  c.scale(size, size);
  c.translate(-x, -foot);
  if (home !== 'umi' && home !== 'tani' && !o.gone) {
    c.fillStyle = 'rgb(29 36 48 / 15%)';
    c.beginPath();
    c.ellipse(x, foot + 5, Math.max(34, o.q.w * 0.42) * o.t, 9, 0, 0, 7);
    c.fill();
  }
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
  creature(c, o, sim, { blink: !!o.gone || blinks(o.q.id, time), far: o.lane < ROWS - 1 ? { to: o.air, amount: 0.56 * (1 - near(o.lane)) } : null });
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
      // 気がむいたら、すいているほうへ。みんなが同じ所に集まらないように
      o.stroll = 6 + Math.random() * 12;
      const side = [0, 0];
      for (const p of actors.values()) {
        const d = p.sim.where() - x;
        if (p !== o && !p.gone && p.q.home === o.q.home && Math.abs(d) < 700) side[d > 0 ? 1 : 0] += 1 - Math.abs(d) / 700;
      }
      if (x - a < 350) side[0] += 3;
      if (b - x < 350) side[1] += 3;
      const dir = side[1] < side[0] ? 1 : -1;
      if (dir !== o.sim.dir) turn(o, dir);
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
$('places').innerHTML = HOMES.map((q) => `<button data-h="${q}">${LAND[q].name.replace('吹きあげ', '')}</button>`).join('');
$('places').querySelectorAll('button').forEach((b) => (b.onclick = () => {
  [touched, zoomTo] = [performance.now(), 1];
  camTo = middleOf(b.dataset.h);
}));

let drag = null;
$('view').addEventListener('pointerdown', (e) => {
  drag = { id: e.pointerId, x: e.clientX, y: e.clientY, cam, moved: false };
  touched = performance.now();
  $('view').setPointerCapture(e.pointerId);
});
$('view').addEventListener('pointermove', (e) => {
  if (!drag || drag.id !== e.pointerId) return;
  const d = e.clientX - drag.x;
  if (Math.hypot(d, e.clientY - drag.y) > 8) drag.moved = true;
  if (!drag.moved) return;
  [camTo, zoomTo] = [null, 1];
  cam = drag.cam - d / viewOf($('view').clientWidth, $('view').clientHeight).k;
});
$('view').addEventListener('pointerup', (e) => {
  if (!drag || drag.id !== e.pointerId) return;
  const tap = !drag.moved;
  drag = null;
  touched = performance.now();
  if (!tap || !isl) return;
  const b = $('view').getBoundingClientRect();
  const { k, base } = viewOf(b.width, b.height);
  const [x, y] = [cam + (e.clientX - b.left - b.width / 2) / k, level + (e.clientY - b.top - base) / k];
  let best = null;
  for (const o of actors.values()) {
    if (o.gone) continue;
    for (let i = 0; i < o.sim.x.length; i++) {
      const d = Math.hypot(o.sim.at + o.sim.dir * o.sim.x[i] - x, o.sim.y[i] + rowY(o.q.home, o.lane) - y);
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
$('sheet').onclick = (e) => void (e.target === $('sheet') && $('sheet').dataset.can === 'true' && closeSheet());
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
    <button class="btn main big" id="back">この子の先祖をたどる</button>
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
  const live = [...isl.folk.values()].filter((q) => q.kind === k.id).sort((a, b) => b.age - a.age);
  const pick = live.find((q) => q.home === k.home) || live[0] || k.type;
  sheet(`<h2 id="cardTitle">${esc(k.name)}</h2><canvas id="portrait"></canvas>
    <p>${k.alive ? `${LAND[k.home].name}で見つかった種類です。いま${heads(k.alive)}います。` : `${yearOf(k.born)}から${yearOf(k.died)}までいました。いちばん多いときで${heads(k.peak)}。いなくなったわけで、いちばん多いのは「${whyOf(k)}」です。`}${k.from === null ? '' : `もとは${esc(nearName(isl.kinds[k.from], isl.kinds))}です。`}</p>
    <button class="btn main big" id="back">先祖をたどる</button>
    <div class="grid2">${live.length ? '<button class="btn" id="egg">たまごを送る</button>' : ''}<button class="btn" data-close>とじる</button></div>`);
  walker($('portrait'), pick, pick.home || k.home);
  $('back').onclick = () => {
    closeSheet();
    trace(pick.id, k.name);
  };
  if (live.length) $('egg').onclick = () => sendEgg(pick, k.name);
}
$('see').onclick = () => {
  const o = actors.get(isl?.see);
  if (!o) return ($('see').hidden = true);
  touched = performance.now();
  visit(o);
};
$('news').onclick = () => {
  if (!isl) return;
  const rows = isl.lines.slice().reverse();
  sheet(`<h2 id="cardTitle">「${esc(isl.name)}」の島の年表</h2><button class="btn" data-close>とじる</button>
    <ul class="log">${rows.map((l) => `<li${l.big ? ' class="big"' : ''}><b>${yearOf(l.gen)}</b><span>${esc(l.text)}</span></li>`).join('')}</ul>`);
};
function findsSheet() {
  sheet(`<h2 id="cardTitle">図鑑　${foundCount()} / ${FINDS.length}</h2><p>島で本当に起きると、うまります。</p>
    <div class="finds">${FINDS.map((f) => `<div class="${save.finds[f.id] ? 'on' : ''}"><b>${save.finds[f.id] ? f.name : '？'}</b>${f.note}</div>`).join('')}</div>
    <button class="btn" data-close>とじる</button>`);
  $('card').className = 'wide-card';
}
$('showFinds').onclick = $('goFinds').onclick = findsSheet;
$('play').onclick = () => {
  if (isl?.done) return goOnward();
  playing = !playing;
  buttons();
};
$('speed').onclick = () => {
  fast = !fast;
  buttons();
};
$('leave').onclick = () => {
  if (isl?.done) return show(isleFrom);
  store();
  isl = null;
  show('title');
};

/* ---- 先祖をたどる ---- */
let trail = null;
let cameFrom = 'island';
/** この子から、はじめの子まで。 */
function lineOf(id) {
  const list = [];
  for (let q = isl.book.get(id); q; q = isl.book.get(q.mom)) list.unshift(q);
  return list;
}
function trace(id, name) {
  const list = lineOf(id);
  if (!list.length) return;
  cameFrom = screen;
  const names = list.map((q) => nearName(isl.kinds[q.kind], isl.kinds));
  trail = { list, names, i: 0, t: 0, run: true, sim: null, rig: null, x: 0, per: clamp(34 / list.length, 0.45, 1.3), warm: 0, hue: 0 };
  $('marchName').textContent = `「${name}」の先祖`;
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
  $('marchText').textContent = `${trail.names[i]}・${LAND[q.home].name}\n背 ${(q.h / 100).toFixed(1)}m・線 ${q.strokes.length}本・1秒に ${q.v.toFixed(1)}m`;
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
  $('marchText').textContent.split('\n').forEach((t, i) => c.fillText(t, 44, 186 + i * 44, 630));
  c.fillStyle = '#ffffff';
  c.font = `800 26px ${font}`;
  c.fillText('らくがきの、1万年後　ai.degucha.com', 40, 872);
  $('marchFilm').textContent = `とっています ${trail.i + 1}/${trail.list.length}`;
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
  sheet(`<h2 id="cardTitle">動画ができました</h2><video id="movie" src="${url}" controls playsinline muted loop autoplay></video>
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
const short = (s) => ({ pts: s.pts, h: Math.round(s.h * 10) / 10, s: Math.round(s.s * 100) / 100, l: Math.round(s.l * 100) / 100, ...(s.w !== undefined && { w: s.w }) });
/** 絵にするぶんだけの1ぴき。 */
const slim = (q, more) => ({ strokes: q.strokes.map(short), gait: q.gait, face: !!q.face, fang: Math.round((q.fang || 0) * 100) / 100, ...more });
const livingKinds = () => isl.kinds.filter((k) => k.known && k.alive).sort((a, b) => b.alive - a.alive);
/** その種類の、見せる1ぴき。 */
function sampleOf(k) {
  const live = [...isl.folk.values()].filter((q) => q.kind === k.id).sort((a, b) => b.age - a.age);
  return live.find((q) => q.home === k.home) || live[0];
}
/** たどって見せる1ぴき: かいた子の子孫で、いちばん多い種類から。もういなければ、いま、いちばん多い種類から。 */
function pickLine() {
  const alive = livingKinds();
  const kind = alive.find((k) => k.root === 0) || alive[0];
  const line = kind ? lineOf(sampleOf(kind).id) : [];
  return line.length ? { kind, line, from: isl.kinds[line[0].kind].name || isl.name } : null;
}
/** いまの島を、「いままでの島」の1つにする。 */
function entryOf() {
  const alive = livingKinds();
  const all = [...isl.folk.values()];
  const folk = alive.slice(0, 4).map((k) => {
    const q = sampleOf(k);
    return { id: q.id, ...slim(q, { name: k.name, home: q.home, n: k.alive }) };
  });
  // いちばん多い種類の暮らす場所に、いま本当にいる子を、種類がちがう順に
  const hero = folk[0];
  const near = hero ? all.filter((q) => q.home === hero.home && q.id !== hero.id) : [];
  const others = [...new Map(near.filter((q) => q.kind !== alive[0].id).map((q) => [q.kind, q])).values(), ...near].slice(0, 2);
  const first = isl.kinds[0].type;
  const two = isl.kinds[1]?.root === 1 && isl.kinds[1].type;
  const { food, ...land } = isl.isle;
  return {
    id: isl.id || `${Date.now().toString(36)}${Math.floor(Math.random() * 1296).toString(36)}`, at: Date.now(), name: isl.name, years: isl.gen, cold: land.cold, isle: { ...land, food },
    first: slim(first), guest: two ? slim(two, { name: isl.kinds[1].name }) : null, folk, crowd: hero ? [hero, ...others.map((q) => slim(q, { home: q.home }))] : [],
    heads: two ? [0, 1].map((root) => all.filter((q) => isl.kinds[q.kind].root === root).length) : null,
    kinds: alive.length, lost: isl.kinds.filter((k) => k.known && !k.alive).length, births: isl.births, words: closing(isl.kinds, first, all),
  };
}
const drawEntry = (canvas, p) => poster(canvas, { ...p, years: span4(p.years), closing: String(p.words || ''), isle: p.isle || { cold: Number(p.cold) || 0 }, guest: p.guest && okStrokes(p.guest.strokes) ? p.guest : null });
/** はじめの画面と、サイトのトップを歩く先祖たち。 */
function keepMine() {
  const { line = [], from } = pickLine() || {};
  const steps = [...new Set(Array.from({ length: 13 }, (_, i) => line[Math.round((i * (line.length - 1)) / 12)]))].filter(Boolean);
  if (steps.length > 1) write('mine', { name: from, id: isl.id, line: steps.map((q, i) => [i === steps.length - 1 ? isl.gen : q.gen, q.home, q.fang, packEgg(q, '')]) });
  art.mine();
}
function finish() {
  isl.done = true;
  timer = 0;
  const news = isl.newFinds || [];
  const fav = save.past.some((p) => p.id && p.id === isl.id && p.fav);
  isl.entry = entryOf();
  if (fav) isl.entry.fav = true;
  isl.id = isl.entry.id;
  const whole = shelf.add(isl.entry, pack(isl));
  keepMine();
  keep();
  write('run', null);
  paintEnd({ news, note: whole ? `この島は「いままでの島」に残りました。${KEEP}つまで残り、それより前の島は、お気に入りのほかは消えていきます。` : 'この端末に空きがないため、残せたのは絵だけです。家系図と先祖は、いまのうちに見てください。' });
  chime([0, 2, 4, 5, 7], 0.13);
}
function paintEnd({ news = [], note = '' } = {}) {
  const p = isl.entry;
  const years = span4(p.years);
  const alive = livingKinds();
  const top = p.folk[0];
  const way = pickLine();
  const buried = hori.many(isl);
  $('endTitle').textContent = `「${p.name}」の${years}後`;
  drawEntry($('poster'), p);
  $('poster').setAttribute('aria-label', `「${p.name}」の${years}後の絵。${p.words}`);
  $('endWords').innerHTML = `<h2>${esc(p.words)}</h2>
    ${news.length ? `<p class="new"><b>図鑑が${news.length}ますうまりました。</b>${news.slice(0, 5).map((id) => `「${FINDS.find((f) => f.id === id).name}」`).join('')}${news.length > 5 ? 'など' : ''}</p>` : ''}
    ${p.id && isl.gen < LAST ? '<p class="going">この島は閉じているあいだも、1時間で100年ずつ進みます。</p>' : ''}
    ${way ? `<button class="btn main big" id="eTrace">「${esc(way.from)}」からの${span4(isl.gen - way.line[0].gen)}を見る</button>` : ''}
    ${buried ? `<button class="btn big" id="eHori">地面を掘る<small>${buried}つ埋まっています</small></button>` : ''}
    <div class="grid2"><button class="btn" id="eTree">家系図</button><button class="btn" id="eIsle">島を見る</button><button class="btn" id="eMore">もう1万年</button><button class="btn" id="eEgg">たまごを送る</button></div>
    <h3>いま島にいる${alive.length}種類</h3>
    <div class="kinds">${alive.map((k) => `<button data-k="${k.id}"><canvas></canvas><b>${esc(k.name)}</b><span>${LAND[sampleOf(k).home].name}</span><span>${heads(k.alive)}</span></button>`).join('')}</div>
    <div class="nums"><div>生まれた子<b>${isl.births.toLocaleString('ja-JP')}</b></div><div>いまいる種類<b>${alive.length}</b></div><div>消えた種類<b>${p.lost ?? isl.kinds.filter((k) => k.known && !k.alive).length}</b></div></div>
    ${wishBox()}
    ${note ? `<p>${note}</p>` : ''}
    <div class="grid2"><button class="btn" id="eNew">新しい島</button><button class="btn" id="eDrop">この島を消す</button></div>`;
  if (way) $('eTrace').onclick = () => trace(way.line[way.line.length - 1].id, way.kind.name);
  $('eTree').onclick = openTree;
  if (buried) $('eHori').onclick = openHori;
  $('eIsle').onclick = () => {
    isleFrom = 'end';
    show('island');
  };
  $('eEgg').onclick = () => sendEgg(isl.folk.get(top.id), top.name);
  $('eMore').onclick = () => goOnward();
  $('eNew').onclick = () => {
    isl = null;
    [strokes, past] = [[], []];
    show('draw');
  };
  $('eDrop').onclick = () => {
    sheet(`<h2 id="cardTitle">「${esc(p.name)}」の島を消しますか？</h2><p>家系図も先祖の行列も、見られなくなります。もとにはもどせません。</p><button class="btn main big" data-close>残しておく</button><button class="btn big" id="drop">消す</button>`);
    $('drop').onclick = () => {
      closeSheet();
      forgetIsle(isl.shelved ?? p);
      show('title');
    };
  };
  $('endWords').querySelectorAll('[data-k]').forEach((b) => (b.onclick = () => kindCard(isl.kinds[b.dataset.k])));
  wishReady($('endWords'));
  star();
  buttons();
  show('end');
  $('endBox').scrollTop = 0;
  $('endWords').querySelectorAll('[data-k]').forEach((b) => {
    const { c, w, h } = fit(b.querySelector('canvas'));
    portrait(c, sampleOf(isl.kinds[b.dataset.k]), w / 2, h - 3, w - 6, 1, h - 4);
  });
  const msg = { type: 'arcade:result', slug: SLUG, text: `らくがき「${p.name}」の${years}後\n${p.words}`.slice(0, 190) };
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
/* 地面を掘る（hori-play.js） */
const hori = createHori({
  $, fit, esc, tone, chime, calm,
  leave: () => {
    show('end');
    $('eHori').focus({ preventScroll: true });
  },
  keep: (dug) => {
    isl.entry.dug = dug;
    keep();
  },
});
function openHori() {
  show('hori');
  hori.start(isl, isl.entry.dug);
}
/** お気に入りの島は、9つめが来ても消えない。 */
function star() {
  const on = !!isl.entry.fav;
  $('star').hidden = !isl.entry.id;
  $('star').setAttribute('aria-pressed', String(on));
  $('star').textContent = on ? '★ お気に入り' : '☆ お気に入り';
}
$('star').onclick = () => {
  if (!shelf.star(isl.entry, !isl.entry.fav)) return sheet(`<h2 id="cardTitle">お気に入りは${FAVS}つまでです</h2><p>ほかの島のお気に入りをやめると、この島を入れられます。</p><button class="btn main big" data-close>とじる</button>`);
  star();
  keep();
};
$('endBack').onclick = () => {
  isl = null;
  show('title');
};
function forgetIsle(p) {
  shelf.remove(p);
  if (read('mine')?.id === p.id) write('mine', null);
  art.mine();
  isl = null;
  keep();
}
/** 1万年のつづき。棚からひらいた島は、計算のほうにも島を渡してから。 */
async function goOnward(sure = false) {
  const mine = isl;
  const other = read('run');
  if (other && sure !== true) {
    sheet(`<h2 id="cardTitle">とちゅうの島があります</h2><p>「${esc(other.name)}」の島（${yearOf(other.gen)}）はなくなります。「${esc(isl.name)}」の島をすすめますか？</p><button class="btn main big" data-close>やめる</button><button class="btn big" id="sure">すすめる</button>`);
    $('sure').onclick = () => {
      closeSheet();
      write('run', null);
      goOnward(true);
    };
    return;
  }
  if (isl.shut) {
    connect();
    busy = true;
    const snap = await ask('restore', { data: toEngine(isl) });
    if (mine !== isl) return;
    isl.shut = false;
    apply(snap);
  }
  busy = false;
  queued = null;
  Object.assign(isl, { goal: isl.gen + AGES, done: false, newFinds: [] });
  [playing, hold, timer] = [true, false, 0];
  buttons();
  show('island');
  // 起こしておくと決めたことがあれば、まず、それから
  if (EVENTS.some((e) => e.id === isl.entry.wish)) {
    hold = true;
    happen(isl.entry.wish);
  }
}

/* ---- いままでの島 ---- */
function openPast(p) {
  let u = null;
  try {
    u = p.id && unpack(shelf.load(p));
  } catch {
    u = null;
  }
  if (!u) return openPicture(p);
  revive(u, { ...u.kinds[0].type, name: p.name }, p.guest);
  const time = since(p, Date.now());
  if (time.gens && read('run')?.id !== p.id) return catchUp(p, u, time);
  Object.assign(isl, { folk: u.folk, done: true, shut: true, id: p.id, entry: p });
  for (const q of isl.folk.values()) enter(q, false);
  $('year').textContent = yearOf(isl.gen);
  $('count').textContent = `${heads(isl.folk.size)}・${livingKinds().length}種類`;
  tell(isl.lines.slice(-1));
  paintEnd();
}
/* ---- 見ていないあいだの時間（away.js） ---- */
const whole = createWhole();
let gapNow = null; // 早送りの途中（told になる前）と、そのあとの知らせ
const SLOW = 8000; // これより長くかかる端末では、途中で見ることもできる
const halt = (ms) => new Promise((ok) => setTimeout(ok, ms));
/** 閉じていたぶんを、いま計算する。見せるのは、計算できた世代だけ。途中でやめたら、何も残さない（次に、同じことが起きる）。 */
async function catchUp(p, u, time) {
  Object.assign(isl, { done: true, id: p.id, entry: p, newFinds: [] });
  const mine = isl;
  const [gen0, from] = [isl.gen, isl.lines.length];
  gapNow = { told: false };
  $('while').className = '';
  $('whileStop').hidden = true;
  $('report').hidden = true;
  $('whole').hidden = false;
  const count = () => {
    $('whileYear').textContent = yearOf(isl.gen - gen0);
    $('whileNote').textContent = `いま${yearOf(isl.gen)}・${heads(isl.folk.size)}・${livingKinds().length}種類`;
  };
  $('whileNote').textContent = '';
  $('whileYear').textContent = yearOf(0);
  show('while');
  connect();
  const step = async (name, args) => {
    const snap = await ask(name, args);
    if (mine !== isl) return false;
    absorb(snap);
    count();
    return true;
  };
  try {
    if (!(await step('restore', { data: toEngine(u) }))) return;
    await halt(900);
    if (mine !== isl) return;
    const wish = EVENTS.find((e) => e.id === p.wish);
    let before = null;
    if (wish) {
      if (!wish.crash && !wish.plague) before = measure([...isl.folk.values()], isl.isle, isl.kills);
      if (!(await step('happen', { id: wish.id }))) return;
      isl.used.push(wish.id);
      // 数がへるできごとは、へった後からをくらべる
      before ??= measure([...isl.folk.values()], isl.isle, isl.kills);
      await halt(700);
    }
    const pace = clamp(4800 / time.gens, 190, 620);
    const began = performance.now();
    let done = 0;
    for (; done < time.gens && !gapNow.stop; done++) {
      $('whileStop').hidden = performance.now() - began < SLOW || time.gens - done < 3;
      const next = performance.now() + pace;
      if (!(await step('age'))) return;
      tone(SCALE[(done * 2) % 5] / 2, 0, 0.3, 'sine', 0.05);
      await halt(Math.max(0, next - performance.now()));
      if (mine !== isl) return;
    }
    $('whileStop').hidden = true;
    const after = wish && later(wish.id, before, measure([...isl.folk.values()], isl.isle, isl.kills), done);
    if (after) isl.lines.push({ gen: isl.gen, type: 'after', text: after });
    const story = awayStory(isl, gen0, from);
    const entry = { ...entryOf(), at: partly(time, done), ...(p.fav && { fav: true }) };
    const kept = shelf.renew(p, entry, pack(isl));
    isl.entry = entry;
    if (!kept) {
      delete entry.id; // しまえなかった。棚には前のままの島が残っている
      isl.shelved = p;
    }
    if (kept && [undefined, isl.id].includes(read('mine')?.id)) keepMine();
    keep();
    await halt(700);
    if (mine === isl) tellAway(story, { full: time.full && done === time.gens, rest: time.gens - done, kept, wish, after });
  } catch {
    if (mine !== isl) return;
    isl = null;
    show('title');
  }
}
const kindButton = (k, words, lost) => `<button data-k="${k.id}"${lost ? ' class="lost"' : ''}><canvas></canvas><b>${esc(k.name)}</b>${words.map((t) => `<span>${t}</span>`).join('')}</button>`;
function tellAway(s, { full, rest, kept, wish, after }) {
  const { most } = s;
  const now = yearOf(isl.gen);
  $('whileYear').textContent = yearOf(s.years);
  $('whileNote').innerHTML = `たちました。${esc(`「${isl.name}」`)}の島は<span class="nw">いま${now}です。</span>${full ? '<br />これより先は進まずに待っていました。' : rest ? `<br />のこりの${yearOf(rest)}は次にひらいたときに。` : ''}`;
  const lived = (k) => `${yearOf(k.died - k.born)}いた`;
  const part = (title, list, words, lost, note = '') => (list.length ? `<h3>${title} <i>${list.length}</i></h3>${note && `<p>${note}</p>`}<div class="kinds">${list.map((k) => kindButton(k, words(k), lost)).join('')}</div>` : '');
  $('report').innerHTML = `${most ? '<canvas id="turn"></canvas>' : ''}<div id="reportWords">
    <h2>${most ? `いちばん変わったのは、<span>${esc(most.kind.from === null ? `「${most.kind.name}」` : most.kind.name)}の</span><span>1ぴき。</span>` : '姿の変わった子はまだいません。'}</h2>
    ${most ? (most.rows.length ? `<div class="turned">${most.rows.map(([what, a, b]) => `<div>${what}<b${/\d/.test(b) || b.length < 4 ? '' : ' class="long"'}><s>${a}</s>${b}</b></div>`).join('')}</div>` : '<p>それでも、見た目はほとんど同じです。</p>') : ''}
    <div class="grid2" id="reportGo"><button class="btn main" id="rIsle">島を見に行く</button><button class="btn" id="rEnd">${now}の記録</button></div>
    ${after ? `<div class="came">${icon(wish.id)}<p>${esc(after)}</p></div>` : ''}
    ${part('新しい種類', s.born, (k) => [LAND[k.home].name, heads(k.alive)])}
    ${part('いなくなった種類', s.lost, (k) => [lived(k)], true)}
    ${part('会えなかった種類', s.missed, (k) => [lived(k)], true, 'いないあいだに生まれて、いなくなりました。')}
    ${s.born.length + s.lost.length + s.missed.length ? '' : '<p>新しい種類も、いなくなった種類も、ありませんでした。</p>'}
    ${wishBox()}
    ${s.lines.length ? `<h3>そのあいだの年表</h3><ul class="log">${s.lines.map((l) => `<li${l.big ? ' class="big"' : ''}><b>${yearOf(l.gen)}</b><span>${esc(l.text)}</span></li>`).join('')}</ul>` : ''}
    ${kept ? '' : '<p>この端末に空きがないため、進んだぶんは、しまえませんでした。古い島を消すと、しまえるようになります。</p>'}
  </div>`;
  $('whole').hidden = true;
  $('report').hidden = false;
  $('while').className = 'told';
  $('while').scrollTop = $('whileMain').scrollTop = 0;
  gapNow = { told: true, turn: most && createTurn(most.line, isl.gen, isl.gen - s.years) };
  if (most) $('turn').setAttribute('aria-label', `${now}の${most.kind.name}と、その${yearOf(s.years)}前の先祖の絵`);
  $('report').querySelectorAll('[data-k]').forEach((b) => {
    const k = isl.kinds[b.dataset.k];
    const { c, w, h } = fit(b.querySelector('canvas'));
    portrait(c, k.alive ? sampleOf(k) : k.type, w / 2, h - 3, w - 6, 1, h - 4);
    b.onclick = () => kindCard(k);
  });
  $('rIsle').onclick = () => {
    isleFrom = 'while';
    show('island');
    buttons();
    $('year').textContent = now;
    $('count').textContent = `${heads(isl.folk.size)}・${livingKinds().length}種類`;
    const last = most?.line.at(-1);
    news(last ? most.kind.name : '島', last ? remark(last, { isle: isl.isle }) : '', last?.id);
    if (last && actors.has(last.id)) visit(actors.get(last.id));
  };
  $('rEnd').onclick = () => paintEnd();
  wishReady($('report'));
  chime([0, 2, 4, 7], 0.12);
}
$('whileStop').onclick = () => {
  gapNow.stop = true;
  $('whileStop').hidden = true;
};
$('whileBack').onclick = () => {
  [isl, gapNow] = [null, null];
  show('title');
};
/** 次に来るまでに、島に起こしておくこと。 */
function wishBox() {
  if (!isl.entry?.id) return '';
  if (isl.gen >= LAST) return '<h3>この島はもう待っているだけです</h3><p>10万年をこえた島は、見ていないあいだは進みません。</p>';
  return `<h3>次に来るまでに起こしておくこと</h3><p>島は閉じているあいだに、1時間で100年ずつ進みます。1つえらんでおくと、まずそれが起きます。</p>
    <div class="wish">${offers().list.map(choiceOf).join('')}</div><p class="wished" role="status"></p>`;
}
function wishReady(box) {
  const list = [...box.querySelectorAll('.wish [data-e]')];
  if (!list.length) return;
  const p = isl.entry;
  const mark = () => {
    list.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.e === p.wish)));
    box.querySelector('.wished').textContent = p.wish ? `「${EVENTS.find((e) => e.id === p.wish).name}」にしました。どうなったかは次に来たときに。もう一度押すと、やめられます。` : '';
  };
  list.forEach((b) => (b.onclick = () => {
    if (p.wish === b.dataset.e) delete p.wish;
    else p.wish = b.dataset.e;
    keep();
    mark();
    tone(SCALE[p.wish ? 5 : 2], 0, 0.14);
  }));
  mark();
}
/** 前とあと。左は、島を出たときにそこにいた先祖。右は、その先祖から、いまの子まで、本当にいた子を順に。 */
function createTurn(line, gen, gen0) {
  const make = (q, old) => {
    const rig = bodyOf(q.strokes, q.face);
    return { q, rig, sim: createSim(rig, q.gait, stand(q.home), { warm: old?.sim.t ?? 0 }), off: old ? old.off + old.cx : 0, cx: 0, y: null };
  };
  const big = (get) => Math.max(...line.map(get), 60);
  const [tall, wide] = [big((q) => q.h), big((q) => q.w)];
  return { line, gen, gen0, tall, wide, make, a: make(line[0]), b: make(line[calm.matches ? line.length - 1 : 0]), i: calm.matches ? line.length - 1 : 0, t: -0.6 };
}
function paintTurn(steps, dt, time) {
  const s = gapNow.turn;
  const last = s.line.length - 1;
  s.t += dt;
  if (!calm.matches && s.t > (s.i === last ? 5 : clamp(4 / last, 0.32, 0.9))) {
    s.i = s.i === last ? 0 : s.i + 1;
    s.t = s.i ? 0 : -0.6;
    s.b = s.make(s.line[s.i], s.b);
  }
  const { c, w, h } = fit($('turn'));
  // 上の 74 は、年と場所の札
  const k = Math.min((h * 0.84 - 74) / s.tall, (h - 92) / Math.max(s.tall, s.wide * 0.75), (w * 0.42) / s.wide, 1.4);
  for (const [o, x] of [[s.a, 0], [s.b, w / 2]]) {
    for (let i = 0; i < steps; i++) o.sim.step();
    o.cx += (o.sim.center() - o.cx) * 0.25;
    const up = floats(o.q.home);
    const mid = up ? o.sim.middle() : 0;
    o.y = o.y === null ? mid : o.y + (mid - o.y) * 0.1;
    const floor = up ? h - 18 : h * 0.84;
    c.save();
    c.beginPath();
    c.rect(x, 0, w / 2, h);
    c.clip();
    c.translate(x, 0);
    c.fillStyle = wallOf(o.q.home);
    c.fillRect(0, 0, w / 2, h);
    c.fillStyle = PAINT[o.q.home];
    c.fillRect(0, floor, w / 2, h);
    c.fillStyle = 'rgb(29 36 48 / 16%)';
    const off = ((((o.off + o.cx) * k) % 70) + 70) % 70;
    if (!up) for (let i = -1; i < w / 140 + 1; i++) c.fillRect(i * 70 - off, floor + 12, 28, 6);
    if (o.q.home === 'tani') {
      c.strokeStyle = '#ffffff';
      c.lineWidth = 4;
      c.lineCap = 'round';
      for (let i = 0; i < 6; i++) {
        const y = floor - ((time * 150 + i * 97) % (floor + 40));
        c.beginPath();
        c.moveTo(((i * 71) % (w / 2 - 20)) + 10, y);
        c.lineTo(((i * 71) % (w / 2 - 20)) + 12, y - 24);
        c.stroke();
      }
    }
    c.translate(w / 4, up ? h / 2 + 28 : floor);
    c.scale(k, k);
    c.translate(-o.cx, -(up ? o.y : 0));
    creature(c, { rig: o.rig, strokes: o.q.strokes, fang: o.q.fang }, o.sim, { blink: blinks(o === s.a ? 1 : 2, time) });
    c.restore();
  }
  const label = (gen, home, x, hot) => {
    c.font = "900 22px 'Hiragino Sans','Noto Sans JP','Yu Gothic UI',sans-serif";
    const wide = c.measureText(yearOf(gen)).width;
    c.fillStyle = hot ? '#ffe500' : '#fffaf3';
    c.beginPath();
    c.roundRect(x, 12, wide + 24, 36, 18);
    c.fill();
    c.fillStyle = INK;
    c.textAlign = 'left';
    c.textBaseline = 'middle';
    c.fillText(yearOf(gen), x + 12, 31);
    c.font = "800 14px 'Hiragino Sans','Noto Sans JP','Yu Gothic UI',sans-serif";
    c.fillText(LAND[home].name, x + 12, 63);
  };
  label(s.gen0, s.a.q.home, 12, false);
  label(s.i === last ? s.gen : Math.max(s.gen0, s.b.q.gen), s.b.q.home, w / 2 + 12, s.i === last);
}
function paintWhole(time) {
  const { c, w, h, r } = fit($('whole'));
  if (!w || !h) return;
  [scenery, field] = [isl.isle, 60];
  const air = Object.fromEntries(HOMES.map((q) => [q, airOf(q, isl.isle, 0)]));
  const all = [...actors.values()].sort((a, b) => a.lane - b.lane || a.q.id - b.q.id);
  whole(c, w, h, r, isl.isle, time, {
    count: (home) => all.filter((o) => o.q.home === home && !o.gone).length,
    draw: (home) => all.filter((o) => o.q.home === home).forEach((o) => paintOne(c, Object.assign(o, { air: air[home] }), time)),
  });
}

/** 前の版の島と、空きが足りなかった島は、絵だけ。 */
function openPicture(p) {
  sheet(`<h2 id="cardTitle">「${esc(p.name)}」の${span4(p.years)}後</h2><canvas id="picture"></canvas><p>${esc(p.words || '')}</p><p>この島は絵だけが残っています。</p>
    <div class="grid2"><button class="btn" id="drop">この絵を消す</button><button class="btn" data-close>とじる</button></div>`);
  $('card').className = 'wide-card';
  drawEntry($('picture'), p);
  $('drop').onclick = () => {
    closeSheet();
    forgetIsle(p);
    refreshTitle();
  };
}

/* ---- たまご: 1ぴきをリンクに入れて送る（egg.js）。サーバーには何も送らない ---- */
let egg = null;
let partner = null; // 自分の子といっしょに放す、とどいたたまご
function sendEgg(q, name) {
  const page = (() => {
    try {
      return parent.location.pathname.includes('/games/') ? parent.location.origin + parent.location.pathname : null;
    } catch {
      return null;
    }
  })();
  const url = `${page || location.origin + location.pathname}#tamago=${packEgg(q, name)}`;
  sheet(`<h2 id="cardTitle">「${esc(name)}」のたまご</h2><canvas id="portrait"></canvas>
    <p>このリンクを開いた人の島でかえります。その人がかいた子と、いっしょに暮らせます。</p>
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
      $('eggSaid').textContent = '上のリンクをコピーしてください。';
    }
  };
}
function findEgg() {
  if (location.hash.includes('tamago=')) return readEgg(location.hash);
  try {
    return readEgg(parent.location.hash);
  } catch {
    return null; // サイトの外
  }
}
/**
 * スマホのページでは、「遊ぶ」を押すまでゲームが見えない。押す前に、だれのたまごが来たかを、ページの絵のところに出す。
 * （ページは、# のついたリンクで開かれたとき、ゲームを先に読んでおく）
 */
let uncover = () => {};
function eggOnCover() {
  try {
    const cover = parent !== window && parent.document.getElementById('play-cover');
    if (!cover || !egg) return;
    const [img, note] = [cover.querySelector('img'), cover.querySelector('.play-cover-note')];
    const [src, words] = [img.src, note.textContent];
    uncover = () => {
      img.src = src;
      note.textContent = words;
    };
    const canvas = Object.assign(document.createElement('canvas'), { width: 1280, height: 800 });
    const c = canvas.getContext('2d');
    const font = "'Hiragino Sans','Noto Sans JP','Yu Gothic UI',sans-serif";
    c.fillStyle = '#8fd3c1';
    c.fillRect(0, 0, 1280, 800);
    c.fillStyle = '#7dbb57';
    c.fillRect(0, 640, 1280, 160);
    portrait(c, egg, 900, 652, 420, 2);
    c.fillStyle = INK;
    c.textAlign = 'left';
    c.font = `900 84px ${font}`;
    c.fillText(egg.name, 64, 330, 560);
    c.font = `800 52px ${font}`;
    c.fillText('友だちの島から', 64, 210, 560);
    c.fillText('のたまごが届きました', 64, 420, 560);
    img.src = canvas.toDataURL('image/jpeg', 0.9);
    note.textContent = `「${egg.name}」のたまごを開きます`;
  } catch {
    /* サイトの外で遊んでいるとき */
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
  sheet(`<h2 id="cardTitle">「${esc(first.name)}」のたまご</h2><canvas id="portrait"></canvas>
    <p>友だちの島で進化した子です。どうしますか？</p>
    <button class="btn main big" id="both">自分もかいていっしょに放す</button>
    <button class="btn" id="alone">この子だけ放す</button><button class="btn" data-close>あとで</button>`);
  walker($('portrait'), first, 'hara');
  $('both').onclick = () => {
    closeSheet();
    [partner, egg] = [first, null];
    uncover();
    [strokes, past] = [[], []];
    show('draw');
  };
  $('alone').onclick = () => {
    closeSheet();
    egg = null;
    uncover();
    refreshTitle();
    ready(first);
  };
}

/* ---- 遊び方・音・キー ---- */
$('goHelp').onclick = () => sheet(`<h2 id="cardTitle">遊び方</h2><ul>
  <li>生きものを1ぴきかいて、島に放します。絵は、本物の重さと関節をもつ体になります。</li>
  <li>子どもは、親を少しだけかきまちがえた絵です。線がずれたり、ふえたり、色が変わったりします。</li>
  <li>食べものを取れた子だけが、次の子どもをのこします。どんな形が生きのこるかは、作ったAIも知りません。</li>
  <li>1000年に1度、島に起こすことを1つえらべます。</li></ul><details class="more"><summary style="padding:12px 0;font-weight:700;cursor:pointer">くわしく</summary><ul><li>「自動で進む」にすると、えらぶ所はくじで決まり、見ているだけで1万年まで進みます。いつでも、やめられます。</li>
  <li>生きものを押すと、その子の先祖をかいた1ぴきまでたどれます。</li>
  <li>太い線は重くて力が強く、細い線は軽くて風にのります。太さも子どもに伝わります。</li>
  <li>1万年たった島は、${KEEP}つまでこの端末に残ります。閉じているあいだも、1時間で100年ずつ進みます（いちどに2,400年まで）。とちゅうの島は閉じると止まります。</li></ul></details><button class="btn main big" data-close>とじる</button>`);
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
  else if (e.key === 'Escape' && screen === 'hori') hori.back();
  else if (e.key.toLowerCase() === 'z' && screen === 'draw') undo();
  else if (e.key.toLowerCase() === 'm') $('sound').click();
  else if (screen === 'island' && $('sheet').hidden && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) camTo = clamp((camTo ?? cam) + (e.key === 'ArrowLeft' ? -500 : 500), 0, WIDE);
  if (/^(Arrow|Page| $)/.test(e.key) && !e.target.matches?.('button, summary, #treeBox, #endBox')) e.preventDefault();
});

/* ---- はじめの画面の絵: ほんとうに1万年たった、ある子の先祖たち ---- */
const art = createArt($('art'), { calm: calm.matches, wideAt: 0.73 });

/* ---- 時計 ---- */
let before = 0;
let due = 0;
/**
 * 見ていないあいだは、島の時間も止める。スマホで「とじる」を押すと、ゲームの枠は見えなくなるだけで動きつづけるので、
 * 枠が隠れているか（または、画面の外に流れたか）を見て止め、とちゅうの島をしまっておく。
 */
let onScreen = true;
let asleep = false;
let look = 0;
try {
  new IntersectionObserver((list) => (onScreen = list[list.length - 1].isIntersecting)).observe(app);
} catch {
  /* いつも見えていることにする */
}
function shut() {
  if (!onScreen || document.hidden) return true;
  try {
    return !!frameElement && parent.getComputedStyle(frameElement).visibility === 'hidden';
  } catch {
    return false; // サイトの外の枠
  }
}
function frame(now) {
  requestAnimationFrame(frame);
  if (now - look > 200) {
    look = now;
    const gone = shut();
    if (gone && !asleep && screen === 'island') store();
    // 開いたまま、時間がたっていたとき
    if (screen === 'title' && !gone && (asleep || now - looked > 20000)) {
      looked = now;
      if (owed() !== titled) refreshTitle();
    }
    asleep = gone;
    light(!gone && save.auto && screen === 'island' && playing && !!isl && !isl.done);
  }
  if (asleep) return void (before = now);
  const dt = Math.min(0.05, (now - before) / 1000 || 0);
  before = now;
  due = Math.min(3, due + dt * FPS);
  const steps = Math.floor(due);
  due -= steps;
  const time = now / 1000;
  if (screen === 'title') art(steps, dt, time);
  else if (screen === 'island' && isl) {
    autoTick(dt);
    march(dt);
    const w = $('view').clientWidth;
    stepActors(dt, steps, viewOf(w, $('view').clientHeight).half);
    if (isl) paintIsland(dt, time);
  } else if (screen === 'march' && trail) paintMarch(steps, dt, time);
  else if (screen === 'hori') hori.paint(dt, time);
  else if (screen === 'while' && isl && gapNow) {
    if (gapNow.turn) paintTurn(steps, dt, time);
    else if (!gapNow.told) {
      stepActors(dt, steps, Infinity);
      paintWhole(time);
    }
  }
  if (paintCard && !$('sheet').hidden) paintCard(steps, time);
}
addEventListener('resize', () => {
  if (screen === 'draw') paintPaper();
  if (screen === 'march') paintFilm();
  if (screen === 'hori') hori.resize();
  if (screen === 'tree') openTreeAgain();
  if (screen === 'title') refreshTitle();
});
const openTreeAgain = () => (hitTree = drawTree($('treeView'), $('treeAxis'), { kinds: isl.kinds, history: isl.history, lines: isl.lines, wide: $('treeBox').clientWidth }));
addEventListener('pagehide', store);
document.addEventListener('visibilitychange', () => document.hidden && store());
egg = findEgg();
if (egg) eggOnCover();
sound();
refreshTitle();
requestAnimationFrame(frame);
