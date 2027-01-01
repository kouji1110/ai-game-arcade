import { ASKS, placeOf } from './asks.js';
import { FAILS, STAGES, TOTAL, begin, failsOf, granted, passed, send, spareOf, tallOf, tick } from './logic.js';
import { INK, NUMBER, PAPER, at, boxOf, frameOf, paint, scenery } from './draw.js';
import { hush, sfx, sound } from './sound.js';
import { HEADS, YEARS, beginYear, effect, headsOf, lineOf, lostOf, summary } from './years.js';
import { AFTER, CRY, LEAVE, askReason, noteOf, reason, tagOf, titleOf } from './words.js';

const $ = (id) => document.getElementById(id);
const SLUG = 'self-timer';
const app = $('app');
const cv = $('view');
const c = cv.getContext('2d');
const FONT = "'Rock', sans-serif";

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
const num = (v) => (Number.isFinite(v) && v >= 0 ? Math.floor(v) : 0);
const save = (() => {
  const d = read(`${SLUG}:rolls`) ?? {};
  return {
    spots: STAGES.map((_, n) => ({ tries: num(d.spots?.[n]?.tries), best: num(d.spots?.[n]?.best), ok: d.spots?.[n]?.ok === true, full: d.spots?.[n]?.full === true })),
    album: d.album && typeof d.album === 'object' ? d.album : {},
    years: Array.isArray(d.years) ? d.years.slice(0, YEARS.length) : [],
    bestYears: num(d.bestYears),
    told: Array.isArray(d.told) ? d.told : [],
    asks: Object.fromEntries(ASKS.map(({ id }) => [id, { tries: num(d.asks?.[id]?.tries), shot: d.asks?.[id]?.shot ?? null }])),
  };
})();
sound.on = read(`${SLUG}:muted`) !== true;
const isOpen = (n) => n === 0 || save.spots[n].tries > 0 || save.spots[n - 1].ok || save.spots[n - 1].tries >= 3;
const kept = () => FAILS.filter((f) => save.album[f.id]).length;
/* たのまれた1枚は、その場所を1度通ると とどく */
const spotIx = (k) => STAGES.findIndex((st) => st.id === placeOf(k));
const came = (k) => save.spots[spotIx(k)].ok && (!k.at || !!save.asks[k.at].shot);
const given = () => ASKS.filter((k) => save.asks[k.id].shot).length;
const nextAsk = () => ASKS.find((k) => came(k) && !save.asks[k.id].shot);
function keep() {
  write(`${SLUG}:rolls`, save);
  const n = save.spots.filter((s) => s.full).length;
  const m = given();
  const old = save.spots[0].tries ? `全員写った ${n}枚・${m ? `たのまれた ${m}枚・` : ''}失敗 ${kept()}枚` : '';
  const label = [save.bestYears ? `4年に1枚 ${save.bestYears}／${HEADS}人` : '', old].filter(Boolean).join('・');
  if (label) write(`arcade:record:${SLUG}`, { label, updatedAt: Date.now() });
}

/* ---- いまの場所 ---- */
let i = 0;
let g = null;
let v = null;
let sc = null;
/** set: 押すまえ / run: 10秒 / shot: 写ったところ / end */
let mode = 'set';
let now = 0;
let acc = 0;
let beat = 0;
let foot = 0;
let pops = [];
let hold = 0;
let pick = null; // キーボードでえらんでいる相手
let lesson = null; // はじめての場所で時計を止めて教えていること
let demo = null;
let ask = null; // たのまれた1枚
let after = 0;
let [spare, spareAt, spareFor] = [0, -1, ''];
let year = null; // 「4年に1枚」の何枚めか
const mineName = () => g.st.by?.who ?? 'わたし';
/** その場面の人たちの、もつ秒数がもう分かっているか */
const known = () => (year === null ? save.spots[i].tries : year || save.bestYears);

const targets = () => [...g.all.filter((q) => !['dog', 'still'].includes(q.kind)).map((q) => q.i), 'me', ...(g.st.tilt ? ['cam'] : [])];
const order = () => `${ask.from}「${ask.say}」`;
function open(n, model = false, asked = null) {
  i = n;
  year = null;
  ask = asked;
  $('sheet').hidden = $('end').hidden = true;
  app.dataset.screen = 'play';
  g = begin(n);
  mode = 'set';
  acc = beat = foot = 0;
  pops = [];
  pick = lesson = null;
  demo = model ? [...(ask ?? g.st).way] : null;
  $('shutter').hidden = false;
  $('place').textContent = `${ask ? 'たのまれた1枚・' : ''}${g.st.name}${model ? '（お手本）' : ''}`;
  if (ask && !model) tell(order(), 1e9);
  else tell(model ? '' : save.spots[n].tries ? '押すと、その人のくせが読める' : n === 0 ? '赤い服が わたし。シャッターを押すと10秒' : '', 9);
  fit();
  $('shutter').focus({ preventScroll: true });
  $('live').textContent = `${g.st.name}。${g.all.length + 1}人の写真。${ask ? order() : ''}シャッターを押すと10秒。`;
  if (model) press();
}
/** 「4年に1枚」の n 枚め。撮りなおしはないので、とったところで記録する */
function openYear(n) {
  i = 0;
  year = n;
  ask = demo = null;
  $('sheet').hidden = $('end').hidden = true;
  app.dataset.screen = 'play';
  g = beginYear(n, save.years[n - 1]?.lost ?? []);
  mode = 'set';
  acc = beat = foot = 0;
  pops = [];
  pick = lesson = null;
  $('shutter').hidden = false;
  const [old, kid] = YEARS[n].ages;
  $('place').textContent = `${n + 1}／${YEARS.length}枚め じいちゃん${old}さい 弟${kid}さい`;
  const first = g.st.by ? 'こんどは、じいちゃんが走る。足はおそい' : n === 0 ? '赤い服が わたし。シャッターを押すと10秒' : YEARS[n].next;
  tell(first, 1e9);
  fit();
  $('shutter').focus({ preventScroll: true });
  $('live').textContent = `${n + 1}枚め。${headsOf(n)}人の写真。${first}。シャッターを押すと10秒。`;
}
function fit() {
  if (!g) return;
  const px = Math.min(2, devicePixelRatio || 1);
  cv.width = Math.round(innerWidth * px);
  cv.height = Math.round(innerHeight * px);
  v = frameOf(innerWidth, innerHeight, px, $('bar').offsetHeight || 50);
  sc = scenery(v, g.st.bg, g.st.tilt ? Math.round(Math.max(innerWidth, innerHeight) * 0.42) : 0, g.st.age);
}
addEventListener('resize', fit);
document.fonts?.ready.then(fit);

function tell(text, sec = 3) {
  $('say').textContent = text;
  hold = text ? sec : 0;
}
function press() {
  if (mode !== 'set') return;
  mode = 'run';
  sfx.wake();
  sfx.press();
  tell('');
  $('shutter').hidden = true;
  cv.focus({ preventScroll: true });
}
$('shutter').onclick = press;
// 2回めからは、待つあいだを早送りできる
let skip = false;
$('skip').onpointerdown = (e) => {
  e.preventDefault();
  skip = true;
};
for (const n of ['pointerup', 'pointercancel', 'blur']) addEventListener(n, () => (skip = false));

/* ---- だれを押したか ---- */
function spotOf(id) {
  if (id === 'cam') return { x: v.w / 2, y: v.h - 52, half: 60, top: v.h - 96, bottom: v.h };
  if (id === 'me') {
    const b = boxOf(v, g.st.me, 1.55);
    return { ...b, y: (b.top + b.bottom) / 2 };
  }
  const q = g.all[id];
  const p = q.hat && !q.hat.on && g.you.hat !== id ? null : q;
  const b = boxOf(v, q, q.up ? 1.25 : Math.max(0.6, tallOf(q)));
  return p ? { ...b, y: (b.top + b.bottom) / 2 } : { ...b, y: (b.top + b.bottom) / 2, also: at(v, q.hat.x, 0.15, q.hat.z) };
}
/** 手前の人から順に。体に当たらなければ、いちばん近い相手（44px まで） */
function hit(X, Y) {
  if (g.st.tilt && Y > v.h - 100 && Math.abs(X - v.w / 2) < 90) return 'cam';
  const list = targets().filter((id) => id !== 'cam' && !(id === 'me' && g.you.there));
  if (mode === 'set') for (const q of g.all) if (!list.includes(q.i)) list.push(q.i);
  const depth = (id) => (id === 'me' ? g.st.me.z : g.all[id].z);
  // カメラがかたむいていたら、指の場所も同じだけ回して読む
  const a = g.cam.tilt;
  const [dx, dy] = [X - v.w / 2, Y - v.h / 2];
  const x = a ? dx * Math.cos(a) - dy * Math.sin(a) + v.w / 2 : X;
  const y = a ? dx * Math.sin(a) + dy * Math.cos(a) + v.h / 2 - a * v.h * 0.05 : Y;
  let best = null;
  let near = 44;
  for (const id of list.sort((p, q) => depth(p) - depth(q))) {
    const s = spotOf(id);
    if (Math.abs(x - s.x) < s.half * 0.85 && y > s.top && y < s.bottom) return id;
    const d = Math.min(Math.hypot(Math.max(0, Math.abs(x - s.x) - s.half * 0.85), Math.max(0, s.top - y, y - s.bottom)), s.also ? Math.hypot(x - s.also[0], y - s.also[1]) - 20 : 99);
    if (d < near) (near = d), (best = id);
  }
  return best;
}
function choose(id) {
  if (id === null || id === undefined || demo) return;
  if (mode === 'set') {
    if (typeof id === 'number') tell(known() || g.all[id].kind === 'warau' ? noteOf(g.all[id].p) : `${g.all[id].p.who}。まずシャッターを押す`, 4);
    return;
  }
  if (mode !== 'run') return;
  // 教えているあいだも、ほかの人を押したら その人が先。時計は動きだす

  if (g.all[id]?.kind === 'warau') return tell(noteOf(g.all[id].p), 3.4);
  if (!send(g, id)) return;
  sfx.pick();
  if (lesson && lesson.id !== id) {
    lesson = null;
    FirstHand.hide();
  }
  if (lesson) {
    save.told.push(lesson.key);
    lesson = null;
    FirstHand.hide();
  }
}
cv.addEventListener('pointerdown', (e) => {
  if (!g) return;
  e.preventDefault();
  pick = null;
  choose(hit(e.clientX, e.clientY));
});
addEventListener('keydown', (e) => {
  const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
  if (key === 'm') return toggle();
  if (key === 'Escape') {
    if (!$('sheet').hidden) $('sheet').hidden = true;
    else if (app.dataset.screen === 'play') title();
    return;
  }
  if (app.dataset.screen !== 'play' || !$('sheet').hidden || mode === 'end') return;
  if (key === 'f') skip = true;
  const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: 1, ArrowDown: -1 }[key];
  if (step) {
    e.preventDefault();
    const list = targets().sort((a, b) => (a === 'cam' ? 1 : b === 'cam' ? -1 : spotOf(a).x - spotOf(b).x));
    const at0 = list.indexOf(pick);
    pick = at0 < 0 ? list[step > 0 ? 0 : list.length - 1] : list[(at0 + step + list.length) % list.length];
    $('live').textContent = pick === 'me' ? '自分の場所' : pick === 'cam' ? 'カメラ' : g.all[pick].p.who;
    if (mode === 'set') choose(pick);
  } else if ((key === ' ' || key === 'Enter') && document.activeElement?.tagName !== 'BUTTON') {
    e.preventDefault();
    if (mode === 'set') press();
    else choose(pick);
  }
});

addEventListener('keyup', (e) => e.key.toLowerCase() === 'f' && (skip = false));

/* ---- はじめての1枚: くずれたところで時計を止めて、1つずつ ---- */
function teach() {
  if (demo || ask || year || i !== 0 || lesson || g.you.job || g.you.queue.length) return;
  const said = (k) => save.told.includes(k);
  const at0 = (q) => () => {
    const b = boxOf(v, q, tallOf(q));
    // 押す所の四角だけを渡す（絵の中の人なので、要素はない）
    const r = { left: b.x - 22, top: b.top + 6, width: 44, height: 44, bottom: b.top + 50 };
    return { isConnected: true, getBoundingClientRect: () => r };
  };
  const show = (key, id, q, text) => {
    lesson = { key, id };
    FirstHand.show({ at: at0(q), text, side: 'up' });
    $('live').textContent = text;
  };
  const old = g.all[0];
  const kid = g.all.find((q) => q.kind === 'face');
  if (old.bad && !said('wake')) show('wake', 0, old, '押すと、起こしに走る');
  else if (kid.bad && said('wake') && !said('kid') && g.t < 7) show('kid', 1, kid, 'こっちも');
  else if (g.t > 6.4 && (said('kid') || (said('wake') && g.t >= 7)) && !said('me') && !g.you.there) show('me', 'me', { ...old, x: g.st.me.x, z: g.st.me.z, p: {}, kind: '' }, '自分も写る');
}

/* ---- できごと ---- */
function happened(e) {
  if (e.type === 'bad') {
    sfx[e.kind]?.();
    if (CRY[e.kind] && !ask?.bad.includes(e.i)) pops.push({ i: e.i, text: CRY[e.kind], t: 0 });
    if (e.kind === 'warau' && !save.told.includes('warau')) {
      save.told.push('warau');
      tell('そばを走ると、おじさんが笑う', 3.4);
    }
  } else if (e.type === 'fix') {
    sfx.fix();
    pops = pops.filter((p) => p.i !== e.i);
  } else if (e.type === 'up') sfx.baby();
  else if (e.type === 'cam') sfx.fix();
  else if (e.type === 'place') sfx.place();
  else if (e.type === 'gust') pops.push({ wind: true, t: 0 });
  else if (e.type === 'tilt') {
    sfx.tilt();
    if (!save.told.includes('cam') && !ask) {
      save.told.push('cam');
      tell('カメラがかたむく！ 下のカメラを押す', 3.4);
    }
  } else if (e.type === 'flash') shoot();
}

/* ---- 1こま ---- */
function word(text, x, y, size, col = PAPER, line = INK) {
  c.font = `400 ${size}px ${FONT}`;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.lineJoin = 'round';
  const w = c.measureText(text).width / 2 + 6;
  const X = Math.max(w, Math.min(v.w - w, x));
  if (line) {
    c.lineWidth = size * 0.3;
    c.strokeStyle = line;
    c.strokeText(text, X, y);
  }
  c.fillStyle = col;
  c.fillText(text, X, y);
}
function label(text, x, y, size, back0, col) {
  c.font = `400 ${size}px ${FONT}`;
  const w = c.measureText(text).width + 10;
  const X = Math.max(w / 2 + 2, Math.min(v.w - w / 2 - 2, x));
  c.fillStyle = back0;
  c.fillRect(X - w / 2, y - size * 0.72, w, size * 1.44);
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillStyle = col;
  c.fillText(text, X, y + 0.5);
}
function sky() {
  // うしろの空に、のこりの秒
  const n = Math.max(0, Math.ceil(TOTAL - g.t - 1e-6));
  const top = $('bar').offsetHeight || 50;
  const [, roof] = at(v, 0, 1.65, 4.4);
  const size = Math.min((roof - top) * 1.02, v.w * 0.66);
  const pulse = mode === 'run' ? 1 + 0.12 * Math.max(0, 1 - ((g.t % 1) * 5)) : 1;
  c.save();
  c.translate(v.w / 2, top + (roof - top) * 0.52);
  c.scale(pulse, pulse);
  c.font = `400 ${size}px ${FONT}`;
  c.textAlign = 'center';
  c.textBaseline = 'alphabetic';
  const m = c.measureText('0');
  c.fillStyle = NUMBER[g.st.bg];
  c.fillText(String(n), 0, (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2);
  c.restore();
}
function over() {
  // 行き先の順番
  const all = [...(g.you.job ? [g.you.job.id] : []), ...g.you.queue];
  all.forEach((id, n) => {
    if (id === 'cam') return;
    const s = spotOf(id);
    const [x, y] = s.also ?? [s.x, s.top - 6];
    c.beginPath();
    c.arc(x, y - 12, 13, 0, 7);
    c.fillStyle = INK;
    c.fill();
    word(String(n + 1), x, y - 11.5, 16, '#ffd02e', null);
  });
  if ((mode === 'set' || mode === 'run') && known() && !demo) {
    for (const q of g.all) {
      const text = tagOf(q.p);
      if (!text || q.bad || q.away || q.held || all.includes(q.i)) continue;
      const b = boxOf(v, q, tallOf(q));
      const front = q.home.z < 4.1;
      if (q.kind === 'chat' && q.i > q.p.with) continue;
      if (ask?.bad.includes(q.i) && !front) continue;
      label(text, b.x, front ? b.bottom + 13 : b.top - 13, 13, INK, PAPER);
    }
  }
  // たのまれた人: くずれたら、もうさわらない
  if (ask && !(mode === 'run' && TOTAL - g.t < 0.8)) {
    for (const id of ask.bad) {
      if (all.includes(id)) continue;
      const q = g.all[id];
      const b = boxOf(v, q.hat ? q.home : q, tallOf(q));
      label(LEAVE[q.kind], b.x, b.top - 13, 14, '#ffd02e', INK);
    }
  }
  // まわる人をえらんだら、自分が写るまでのよゆうが出る
  if (mode === 'run' && !demo && !g.you.there && all.length) {
    if (!(Math.abs(g.t - spareAt) < 0.2) || spareFor !== all.join()) [spareAt, spareFor, spare] = [g.t, all.join(), spareOf(g)];
    const b = boxOf(v, g.st.me, 1.55);
    label(spare < 0 ? '間に合わない' : `よゆう ${spare.toFixed(1)}秒`, b.x, b.top + b.s * 0.85, 14, spare < 0 ? '#f2452f' : '#ffd02e', INK);
  }
  if (!g.you.there && !all.includes('me')) {
    const b = boxOf(v, g.st.me, 1.55);
    word(mineName(), b.x, b.top - 10, 15);
  }
  if (pick !== null && pick !== 'cam') {
    const s = spotOf(pick);
    c.lineWidth = 4;
    c.strokeStyle = '#ffd02e';
    c.strokeRect(s.x - s.half, s.top - 4, s.half * 2, s.bottom - s.top + 8);
  }
  for (const p of pops) {
    if (p.wind) {
      c.lineWidth = 4;
      c.strokeStyle = '#fff';
      for (let n = 0; n < 5; n++) {
        const y = v.hy - 90 + n * 45;
        const x = v.w * (1.2 - p.t * 2.1) + ((n * 83) % 120);
        c.beginPath();
        c.moveTo(x, y);
        c.bezierCurveTo(x + 60, y - 16, x + 110, y + 14, x + 190, y);
        c.stroke();
      }
      continue;
    }
    if (all.includes(p.i)) continue;
    const q = g.all[p.i];
    const b = boxOf(v, q, tallOf(q));
    word(CRY[q.kind], b.x + b.half * 0.75, b.top - 6 - Math.min(1, p.t * 6) * 8, Math.max(17, b.s * 0.2) * Math.min(1, 0.5 + p.t * 4));
  }
}
/** かたむきを直すカメラは、画面と一緒には回らない */
function camera() {
  if (!g.st.tilt || mode === 'set' || mode === 'shot') return;
  const [x, y] = [v.w / 2, v.h - 48];
  c.save();
  c.translate(x, y);
  c.rotate(g.cam.tilt * 0.5);
  c.fillStyle = INK;
  c.beginPath();
  c.roundRect(-46, -30, 92, 60, 12);
  c.roundRect(-18, -42, 36, 16, 5);
  c.fill();
  c.fillStyle = g.cam.bad ? '#f2452f' : '#6a6078';
  c.beginPath();
  c.arc(0, 0, 22, 0, 7);
  c.fill();
  c.fillStyle = PAPER;
  c.beginPath();
  c.arc(-7, -7, 6, 0, 7);
  c.fill();
  c.restore();
  const n = [...(g.you.job ? [g.you.job.id] : []), ...g.you.queue].indexOf('cam');
  if (ask?.tilt && n < 0) label('ななめのまま', x, y - 56, 14, '#ffd02e', INK);
  if (n >= 0) word(String(n + 1), x, y - 52, 20, '#ffd02e');
  if (pick === 'cam') (c.lineWidth = 4), (c.strokeStyle = '#ffd02e'), c.strokeRect(x - 56, y - 50, 112, 92);
}
function frame(ms) {
  requestAnimationFrame(frame);
  const t = ms / 1000;
  const dt = Math.min(0.05, t - now);
  now = t;
  if (app.dataset.screen !== 'play' || !g || !v || mode === 'end') return;
  if (hold > 0 && (hold -= dt) <= 0) ask && mode === 'set' && !demo ? tell(order(), 1e9) : ($('say').textContent = '');
  $('skip').hidden = mode !== 'run' || !!demo || !known() || !!g.you.job || g.you.there;
  if (mode === 'run' && !lesson) {
    acc += skip && !$('skip').hidden ? dt * 3 : dt;
    while (acc >= 1 / 60 && !g.over) {
      while (demo?.length && demo[0][0] <= g.t + 1e-6) send(g, demo.shift()[1]);
      tick(g, 1 / 60);
      acc -= 1 / 60;
    }
    const left = TOTAL - g.t;
    const n = left > 2.5 ? Math.ceil(left) : 100 + Math.ceil(left * 5);
    if (n !== beat && left > 0.05) sfx.beep(left < 2.5);
    beat = n;
    if (g.you.run && (foot += dt) > 0.13) {
      foot = 0;
      sfx.step((ms / 130) | 0);
    }
    for (const e of g.events.splice(0)) happened(e);
    for (const p of pops) p.t += dt;
    pops = pops.filter((p) => p.t < (p.wind ? 0.9 : 1.3) && (p.wind || g.all[p.i].bad));
    if (mode === 'run') teach();
  }
  // 写ったあとは、その場面のまま
  const still = mode === 'shot';
  paint(c, g, v, sc, still ? after : t, still ? { shot: true, eyes: true } : { sky, over, busy: mode === 'run' || !!known(), eyes: mode === 'set' || TOTAL - g.t < 1.2 });
  if (!still) {
    c.setTransform(v.px, 0, 0, v.px, 0, 0);
    camera();
  }
}

/* ---- 写った ---- */
function shoot() {
  mode = 'shot';
  after = now;
  FirstHand.hide();
  tell('');
  sfx.flash();
  const el = $('flash');
  el.getAnimations().forEach((a) => a.cancel());
  el.animate([{ opacity: 1 }, { opacity: 1, offset: 0.12 }, { opacity: 0 }], { duration: 700, easing: 'ease-out' });
  if (year !== null) {
    const mine = g;
    const lost = lostOf(g);
    save.years[year] = { lost, shot: { ...snap(g), y: year, last: save.years[year - 1]?.lost ?? [] } };
    if (year === YEARS.length - 1) save.bestYears = Math.max(save.bestYears, HEADS - save.years.flatMap((y) => y.lost).length);
    keep();
    setTimeout(() => g === mine && mode === 'shot' && afterYear(lost), 1250);
    return;
  }
  const shot = g.shot;
  const ids = demo ? [] : failsOf(g);
  const fresh = ids.filter((id) => !save.album[id]);
  const d = save.spots[i];
  const wish = ask && granted(shot, ask);
  if (!demo && ask) {
    const a = save.asks[ask.id];
    a.tries++;
    if (wish.yes) a.shot ??= snap(g);
    for (const id of fresh) save.album[id] = snap(g);
    keep();
  } else if (!demo) {
    d.tries++;
    d.best = Math.max(d.best, shot.ok);
    d.ok ||= passed(shot);
    d.full ||= shot.full;
    for (const id of fresh) save.album[id] = snap(g);
    keep();
  }
  const name = ask ? (wish.yes ? ask.name : 'これじゃない') : titleOf(g, FAILS.find((f) => f.id === (fresh[0] ?? ids[0]))?.name);
  const mine = g;
  setTimeout(() => {
    if (g === mine && mode === 'shot') ask ? handOver(name, fresh, wish) : finish(name, fresh);
  }, 1250);
}
/** アルバムに残すのは、だれがどこにいたかだけ。絵は、見るときにもう1度描く */
const r2 = (n) => Math.round(n * 100) / 100;
const snap = (s) => ({
  n: i, t: r2(now % 100), tilt: r2(s.cam.tilt),
  you: { x: r2(s.you.x), z: r2(s.you.z), there: s.you.there, run: s.you.run, dir: s.you.dir, hat: s.you.hat, work: s.you.job?.work > 0, id: s.you.job?.id ?? null, step: s.you.job?.step ?? null },
  all: s.all.map((q) => [r2(q.x), r2(q.z), q.bad ? 1 : 0, q.away ? 1 : 0, q.held ? 1 : 0, q.up ? 2 : q.moving ? 1 : 0, q.side, ...(q.hat ? [q.hat.on ? 1 : 0, r2(q.hat.x), r2(q.hat.z), r2(q.hat.fly)] : [])]),
});
function wake(d) {
  const s = d.y === undefined ? begin(d.n) : beginYear(d.y, d.last);
  s.cam.tilt = d.tilt;
  Object.assign(s.you, d.you, { job: d.you.id === null ? null : { id: d.you.id, step: d.you.step, work: d.you.work ? 1 : 0 } });
  s.all.forEach((q, k) => {
    const [x, z, bad, away, held, moving, side, on, hx, hz, fly] = d.all[k];
    Object.assign(q, { x, z, bad: !!bad, away: !!away, held: !!held, moving: moving === 1, up: moving === 2, side });
    if (q.hat) q.hat = { on: !!on, x: hx, z: hz, fly };
  });
  return s;
}
/** marks: 赤えんぴつでかこむ相手（番号、'me'） */
function print(el, s, t, marks = []) {
  const p = el.getContext('2d');
  const f = frameOf(el.width, el.height, 1, 0);
  f.f = el.width * 0.97;
  f.hy = el.height * 0.44;
  paint(p, s, f, scenery(f, s.st.bg, s.cam.tilt ? Math.round(el.width * 0.6) : 0, s.st.age), t, { shot: true, eyes: true, over: marks.length ? () => pencil(p, s, f, marks) : undefined });
  p.setTransform(1, 0, 0, 1, 0, 0);
}
/** 赤えんぴつの丸: だめだった人を、ひとりずつかこむ。写真を送るときは付けない */
function pencil(p, s, f, marks) {
  const ring = (x, y, r, seed) => {
    p.beginPath();
    for (let k = 0; k <= 44; k++) {
      const a = -1.9 + (k / 44) * Math.PI * 2.16;
      const q = r * (1 + 0.05 * Math.sin(a * 2 + seed) + (k / 44) * 0.07);
      p.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q * 0.95);
    }
    p.lineCap = p.lineJoin = 'round';
    p.lineWidth = 15;
    p.strokeStyle = '#fffdf7';
    p.stroke();
    p.lineWidth = 9;
    p.strokeStyle = '#e02418';
    p.stroke();
  };
  for (const q of s.all) {
    if (!marks.includes(q.i)) continue;
    const [x, y, k] = at(f, q.x, (q.up ? 1.2 : tallOf(q)) - (['cat', 'dog'].includes(q.kind) ? 0.18 : 0.26), q.z);
    ring(x, y, (['cat', 'dog'].includes(q.kind) ? 0.32 : 0.36) * k, q.i * 1.7);
  }
  if (marks.includes('me')) {
    const [x, y, k] = at(f, s.st.me.x, 1.3, s.st.me.z);
    ring(x, y, 0.36 * k, 5);
    p.font = `400 ${0.17 * k}px ${FONT}`;
    p.textAlign = 'center';
    p.textBaseline = 'middle';
    p.lineWidth = 0.05 * k;
    p.strokeStyle = '#fffdf7';
    const name = s.st.by?.who ?? 'わたし';
    p.strokeText(name, x, y);
    p.fillStyle = '#e02418';
    p.fillText(name, x, y);
  }
}
/** 「4年に1枚」を1枚とったあと */
function afterYear(lost) {
  mode = 'end';
  const n = year;
  const name = titleOf(g, '');
  lost.length ? sfx.ok() : sfx.win();
  print($('print'), g, after, [...g.shot.people.filter((p) => !p.ok).map((p) => p.i), ...(g.shot.me ? [] : ['me'])]);
  $('print').setAttribute('aria-label', `写真。${name}`);
  $('endTitle').textContent = name;
  $('endCount').textContent = `${headsOf(n)}人のうち ${headsOf(n) - lost.length}人`;
  $('endLine').textContent = lineOf(n, lost);
  $('endNote').textContent = effect(n, lost);
  const last = n === YEARS.length - 1;
  $('on').textContent = last ? '7枚をならべる' : '4年後の写真へ';
  $('on').onclick = () => (last ? yearsAlbum() : openYear(n + 1));
  $('again').hidden = $('model').hidden = $('asked').hidden = true;
  showEnd(name);
  if (last) postYears();
}
const yearsLeft = () => HEADS - save.years.flatMap((y) => y.lost).length;
/** 7枚を1枚の紙に。送る絵も、画面のアルバムも同じ写真 */
function yearsAlbum() {
  const pic = (n) => `<div class="shot${n === YEARS.length - 1 ? ' big' : ''}"><canvas width="${n === YEARS.length - 1 ? 720 : 360}" height="${n === YEARS.length - 1 ? 540 : 270}" data-y="${n}"></canvas><span>弟 ${YEARS[n].ages[1]}さい</span></div>`;
  card(
    `<h2 id="cardTitle">4年に1枚</h2><div class="years">${YEARS.map((_, n) => pic(n)).join('')}</div><p class="sum"><b>${HEADS}人のうち ${yearsLeft()}人</b>${save.bestYears > yearsLeft() ? `　さいこう ${save.bestYears}人` : ''}<br />${summary(save.years.map((y) => y.lost))}</p><div class="row"><button class="btn main" id="yearsAgain">1枚めから</button><button class="btn" data-close>とじる</button></div>`,
    () => {
      for (const el of $('card').querySelectorAll('[data-y]')) printYear(el);
      $('yearsAgain').onclick = () => {
        save.years = [];
        keep();
        openYear(0);
      };
      $('card').querySelector('[data-close]').onclick = title;
    },
  );
}
function printYear(el) {
  try {
    const d = save.years[Number(el.dataset.y)].shot;
    print(el, wake(d), d.t);
  } catch {
    /* 読めない写真は、白いまま */
  }
}
function postYears() {
  const text = `セルフタイマー10秒「4年に1枚」\n家族の写真を7枚。${HEADS}人のうち${yearsLeft()}人が、ちゃんと写った\n${summary(save.years.map((y) => y.lost))}`;
  let image = null;
  try {
    const q = Object.assign(document.createElement('canvas'), { width: 1280, height: 800 });
    const p = q.getContext('2d');
    p.fillStyle = INK;
    p.fillRect(0, 0, 1280, 800);
    YEARS.forEach((_, n) => {
      const big = n === YEARS.length - 1;
      const el = Object.assign(document.createElement('canvas'), { width: big ? 680 : 264, height: big ? 510 : 198 });
      el.dataset.y = n;
      printYear(el);
      const [x, y] = big ? [574, 136] : [20 + (n % 2) * 276, 78 + Math.floor(n / 2) * 222];
      p.fillStyle = '#fffdf7';
      p.fillRect(x - 6, y - 6, el.width + 12, el.height + 12);
      p.drawImage(el, x, y);
    });
    p.fillStyle = '#ffd02e';
    p.font = `400 40px ${FONT}`;
    p.textAlign = 'center';
    p.fillText('4年に1枚', 914, 96);
    p.fillText(`${HEADS}人のうち ${yearsLeft()}人`, 914, 716);
    image = q.toDataURL('image/jpeg', 0.86);
  } catch {
    /* 絵がなくても、文は送る */
  }
  try {
    parent.postMessage({ type: 'arcade:result', slug: SLUG, text, ...(image ? { image } : {}) }, location.origin);
  } catch {
    /* ひとりで開いているとき */
  }
}
function finish(name, fresh) {
  mode = 'end';
  const shot = g.shot;
  const d = save.spots[i];
  const ok = passed(shot);
  shot.full ? sfx.win() : ok ? sfx.ok() : sfx.over();
  print($('print'), g, after, [...shot.people.filter((p) => !p.ok).map((p) => p.i), ...(shot.me ? [] : ['me'])]);
  $('print').setAttribute('aria-label', `写真。${name}`);
  $('endTitle').textContent = name;
  $('endCount').textContent = demo ? 'お手本' : `${shot.all}人のうち ${shot.ok}人`;
  $('endLine').textContent = shot.full ? AFTER[g.st.id] : reason(g);
  const last = i === STAGES.length - 1;
  const next = !last && isOpen(i + 1);
  $('endNote').textContent = demo ? '' : [fresh.length ? `失敗アルバムに入った（${kept()}／${FAILS.length}）` : '', shot.full ? '' : ok && next ? 'くずれた人が1人までなら、つぎへ行ける' : last ? '' : 'わたしが写って、くずれた人が1人までなら つぎへ'].filter(Boolean).join('\n');
  const go = ok && next && !demo;
  $('on').textContent = demo ? '自分でとる' : go ? `つぎは${STAGES[i + 1].name}` : 'もう一度';
  $('on').onclick = () => open(go ? i + 1 : i);
  const other = go ? 'もう一度' : !demo && next ? 'つぎの場所' : '';
  $('again').hidden = !other;
  $('again').textContent = other;
  $('again').onclick = () => open(go ? i : i + 1);
  $('model').hidden = !!demo || d.full || d.tries < 3;
  const from = ASKS.find((k) => placeOf(k) === g.st.id && came(k) && !save.asks[k.id].shot);
  $('asked').hidden = !!demo || !d.ok || !from;
  if (from) $('asked').textContent = `${from.from}から、1枚たのまれた`;
  $('asked').onclick = () => open(i, false, from);
  showEnd(name);
  if (!demo) post(name, `${shot.all}人のうち ${shot.ok}人、ちゃんと写った`);
}
/** たのまれた1枚を、わたす */
function handOver(name, fresh, wish) {
  mode = 'end';
  const a = save.asks[ask.id];
  wish.yes ? sfx.win() : sfx.over();
  print($('print'), g, after, wish.wrong);
  $('print').setAttribute('aria-label', `写真。${name}`);
  $('endTitle').textContent = name;
  $('endCount').textContent = demo ? 'お手本' : wish.yes ? `${ask.from}にわたした` : `ちがうところ ${wish.wrong.length}つ`;
  $('endLine').textContent = wish.yes ? (demo ? '' : ask.after) : askReason(g, ask, wish.wrong);
  $('endNote').textContent = demo ? '' : [wish.yes ? `たのまれた写真 ${given()}／${ASKS.length}` : `${ask.from}「${ask.say}」`, fresh.length ? `失敗アルバムにも入った（${kept()}／${FAILS.length}）` : ''].filter(Boolean).join('\n');
  const mine = ask;
  const next = nextAsk();
  const go = wish.yes && !demo && next;
  $('on').textContent = demo ? '自分でとる' : go ? `つぎは${next.from}` : wish.yes ? 'たのまれた1枚をえらぶ' : 'もう一度';
  $('on').onclick = () => (go ? open(spotIx(next), false, next) : wish.yes && !demo ? (title(), askList()) : open(i, false, mine));
  $('again').hidden = !!demo || !wish.yes;
  $('again').textContent = 'もう一度';
  $('again').onclick = () => open(i, false, mine);
  $('model').hidden = !!demo || !!a.shot || a.tries < 3;
  $('asked').hidden = true;
  showEnd(name);
  if (!demo) post(name, wish.yes ? `${ask.from}「${ask.say}」\nたのまれたとおりに写った` : `${ask.from}「${ask.say}」\nちがうところ ${wish.wrong.length}つ`);
}
function showEnd(name) {
  $('end').classList.toggle('years', year !== null);
  $('live').textContent = `${name}。${$('endCount').textContent}。${$('endLine').textContent}`;
  $('end').hidden = false;
  $('end').querySelector('figure').animate([{ transform: 'translateY(-60px) rotate(5deg)', opacity: 0 }, { transform: 'rotate(-1.2deg)', opacity: 1 }], { duration: 380, easing: 'cubic-bezier(.2,.9,.3,1.2)' });
  $('on').focus({ preventScroll: true });
}
function post(name, line) {
  const image = photo(name);
  const text = `セルフタイマー10秒（${g.st.name}）\n「${name}」\n${line}`;
  try {
    parent.postMessage({ type: 'arcade:result', slug: SLUG, text, ...(image ? { image } : {}) }, location.origin);
  } catch {
    /* ひとりで開いているとき */
  }
}
$('model').onclick = () => open(i, true, ask);
/** 送る絵: 白いふちの写真に、名前。 */
function photo(name) {
  try {
    const q = Object.assign(document.createElement('canvas'), { width: 1280, height: 800 });
    const p = q.getContext('2d');
    const inner = Object.assign(document.createElement('canvas'), { width: 1220, height: 660 });
    const f = frameOf(1220, 660, 1, 0);
    f.f = 860;
    f.hy = 285;
    paint(inner.getContext('2d'), g, f, scenery(f, g.st.bg, g.cam.tilt ? 700 : 0), after, { shot: true, eyes: true });
    p.fillStyle = '#fffdf7';
    p.fillRect(0, 0, 1280, 800);
    p.drawImage(inner, 30, 30);
    p.fillStyle = INK;
    p.textAlign = 'center';
    p.textBaseline = 'middle';
    p.font = `400 ${Math.min(64, 1180 / name.length)}px ${FONT}`;
    p.fillText(name, 640, 746);
    return q.toDataURL('image/jpeg', 0.86);
  } catch {
    return null;
  }
}

/* ---- えらぶ・アルバム・遊び方 ---- */
function card(html, wire) {
  $('card').innerHTML = html;
  $('sheet').hidden = false;
  $('card').querySelectorAll('[data-close]').forEach((b) => (b.onclick = () => ($('sheet').hidden = true)));
  wire?.();
  $('card').querySelector('button:not(:disabled)')?.focus({ preventScroll: true });
}
const CLOSE = '<button class="btn" data-close>とじる</button>';
$('goList').onclick = () =>
  card(
    `<h2 id="cardTitle">場所をえらぶ</h2><div class="places">${STAGES.map((st, n) => {
      const s = save.spots[n];
      return `<button class="spot${s.full ? ' done' : ''}" data-i="${n}"${isOpen(n) ? '' : ' disabled'}><b>${st.name}</b><span>${s.full ? '全員、写った' : s.tries ? `${st.people.length + 1}人のうち ${s.best}人` : isOpen(n) ? `${st.people.length + 1}人` : 'まだ'}</span></button>`;
    }).join('')}</div>${CLOSE}`,
    () => $('card').querySelectorAll('[data-i]').forEach((b) => (b.onclick = () => open(Number(b.dataset.i)))),
  );
function askList() {
  card(
    `<h2 id="cardTitle">たのまれた1枚 ${given()}／${ASKS.length}</h2><div class="places asks">${ASKS.map((k) => {
      const done = save.asks[k.id].shot;
      return `<button class="spot${done ? ' done' : ''}" data-k="${k.id}"${came(k) ? '' : ' disabled'}>${done ? '<canvas width="240" height="180"></canvas>' : ''}<b>${came(k) ? k.from : STAGES[spotIx(k)].name}</b><span>${done ? k.name : came(k) ? STAGES[spotIx(k)].name : k.at ? '1枚めのあとで' : 'ここを通ると、とどく'}</span></button>`;
    }).join('')}</div>${CLOSE}`,
    () => {
      for (const b of $('card').querySelectorAll('[data-k]')) {
        const k = ASKS.find((w) => w.id === b.dataset.k);
        const d = save.asks[k.id].shot;
        b.onclick = () => open(spotIx(k), false, k);
        try {
          if (d) print(b.querySelector('canvas'), wake(d), d.t);
        } catch {
          /* 読めない写真は、白いまま */
        }
      }
    },
  );
}
$('goAsks').onclick = askList;
$('goAlbum').onclick = () =>
  card(`<h2 id="cardTitle">失敗アルバム ${kept()}／${FAILS.length}</h2><div class="album">${FAILS.map((f) => `<div class="shot${save.album[f.id] ? '' : ' none'}"><canvas width="240" height="180" data-f="${f.id}"></canvas><span>${f.name}</span></div>`).join('')}</div>${CLOSE}`, () => {
    for (const el of $('card').querySelectorAll('[data-f]')) {
      const d = save.album[el.dataset.f];
      try {
        if (d) print(el, wake(d), d.t);
      } catch {
        /* 読めない写真は、白いまま */
      }
    }
  });
$('goHelp').onclick = () =>
  card(`<h2 id="cardTitle">遊び方</h2><ul><li>シャッターを押すと、10秒あとに写る。それまでに家族がつぎつぎにくずれる。</li><li>くずれた人を押すと、直しに走る。つづけて押すと、押した順にまわる。</li><li>直しても、またくずれる。何秒もつかは人と場所で決まっている。いちどとると、頭の上に出る。</li><li>さいごに点線の場所を押して、自分も写る。くずれた人が1人までなら、つぎの場所へ行ける。</li><li>「4年に1枚」は7枚つづき。撮りなおしはない。くずれて写った人は、つぎの写真ではくずれない。</li><li>失敗した写真もいいのはアルバムに残る。通った場所では、「じいちゃんは寝たままで」のような1枚をたのまれる。</li><li class="keys">キーボードは左右の矢印でえらんで、スペースで走る。Fで早送り。</li></ul>${CLOSE}`);
const nextSpot = () => {
  const n = STAGES.findIndex((_, k) => !save.spots[k].ok && isOpen(k));
  const m = STAGES.findIndex((_, k) => !save.spots[k].full);
  return n >= 0 ? n : m >= 0 ? m : 0;
};
/** 11の場所がぜんぶ写ったら、大きいボタンは たのまれた1枚へ */
const askNow = () => (save.spots.every((s) => s.full) ? nextAsk() : null);
$('go').onclick = () => (save.years.length === YEARS.length ? yearsAlbum() : openYear(save.years.length));
$('goNext').onclick = () => {
  const k = askNow();
  k ? open(spotIx(k), false, k) : open(nextSpot());
};
function title() {
  app.dataset.screen = 'title';
  year = null;
  g = null;
  FirstHand.hide();
  $('sheet').hidden = $('end').hidden = true;
  const k = askNow();
  const n = save.years.length;
  $('goNote').textContent = n === YEARS.length ? '7枚のアルバム' : n ? `${n + 1}枚めから` : '撮りなおしなし';
  $('goNext').textContent = k ? `${k.from}にたのまれた` : `場所で遊ぶ（${STAGES[nextSpot()].name}）`;
  $('goAsks').hidden = !ASKS.some(came);
  $('goAlbum').hidden = !kept();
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
{
  // ?basho=9 で、その場所からひらく
  const a = Number(new URLSearchParams(location.search).get('basho'));
  // ?toshi=3 で、「4年に1枚」の3枚めからひらく（前の写真は、全員そろったことに）
  const b = Number(new URLSearchParams(location.search).get('toshi'));
  if (b >= 1 && b <= YEARS.length) {
    save.years = Array.from({ length: b - 1 }, (_, n) => save.years[n] ?? { lost: [], shot: null });
    openYear(b - 1);
  }
  // &tanomu=1 で、その場所のたのまれた1枚
  if (a >= 1 && a <= STAGES.length) open(a - 1, false, new URLSearchParams(location.search).has('tanomu') ? ASKS.find((k) => spotIx(k) === a - 1) : null);
}
