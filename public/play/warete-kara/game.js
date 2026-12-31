import { STAGES, broken, daily, donors, fewest, flow, headStart, heart, inside, join, makeRoom, pair, place, scatter, turn, unplace, whole, why } from './logic.js';
import { ART_NAMES, EDGE, GOLD, goldSegs, mended, outline, patch, plateArt, rimPath } from './draw.js';
import { hush, sfx, sound } from './sound.js';

const $ = (id) => document.getElementById(id);
const SLUG = 'warete-kara';
const app = $('app');
const play = $('play');
const cv = $('view');
const c = cv.getContext('2d');
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const NIGHT = '#141e36';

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
const count = (v) => (Number.isFinite(v) && v > 0 ? Math.min(999, Math.round(v)) : 0);
const okPatch = (d) => (d && Object.hasOwn(ART_NAMES, d.art) && [d.x, d.y, d.r].every(Number.isFinite) ? { art: d.art, x: d.x, y: d.y, r: d.r } : null);
const save = (() => {
  const d = read(`${SLUG}:shelf`) ?? {};
  const best = {};
  for (const q of STAGES) if (count(d.best?.[q.id]?.m)) best[q.id] = { m: count(d.best[q.id].m), patch: okPatch(d.best[q.id].patch) };
  const day = d.day?.date ? { date: String(d.day.date), m: count(d.day.m), patch: okPatch(d.day.patch) } : null;
  const free = (Array.isArray(d.free) ? d.free : []).filter((f) => f && Object.hasOwn(ART_NAMES, f.art) && Array.isArray(f.hit) && f.hit.every(Number.isFinite) && [5, 9, 14].includes(f.n) && Number.isFinite(f.seed)).slice(-6);
  return { best, day, free, days: count(d.days), told: d.told === true };
})();
sound.on = read(`${SLUG}:muted`) !== true;
const cleared = (i) => !!save.best[STAGES[i].id];
const done = () => STAGES.filter((_, i) => cleared(i)).length;
function keep() {
  write(`${SLUG}:shelf`, save);
  const n = done() + save.days + save.free.length;
  if (n) write(`arcade:record:${SLUG}`, { label: `直した皿 ${done()}／${STAGES.length}${save.days ? `・今日の皿 ${save.days}枚` : ''}`, updatedAt: Date.now() });
}

/* ---- いま ---- */
let mode = { kind: 'stage', i: 0 };
let spec = null;
let table = null; // { plates, groups }
let phase = 'look'; // look 割れる前 / fall 落ちる / mend つなぐ / lend 借りる / gold 金 / done
let view = null; // { S 半径1の画面の長さ, x, y, w, h 机, px }
let moves = 0;
let hints = 0;
let joined = 0;
let hold = null; // { id, g, dx, dy, sx, sy, moved }
let sel = null;
let asked = null; // ヒントで見せた2つ
let told = null; // 「向きがちがう」と言った2つ
let glow = null; // { a, b, t } 合う所
let flash = []; // つながった所が光る
let since = 0;
let late = null; // つなぎ終わったあとの皿の置き場所
let light = 0.8;
let hintStep = 9;
let back = null;
let clothes = null;

const now = () => performance.now();
const wide = () => innerWidth > innerHeight;
function fit() {
  const [W, H] = [innerWidth, innerHeight];
  const px = Math.min(2.5, devicePixelRatio || 1);
  cv.width = Math.round(W * px);
  cv.height = Math.round(H * px);
  clothes = null;
  if (!table) return;
  const low = H < 480;
  const box = { x: 0, y: low ? 46 : 98, w: W, h: H - (low ? 46 : 98) - (low ? 62 : 82) };
  const n = table.plates.length;
  const S = Math.min(Math.sqrt((box.w * box.h * (n > 1 ? 0.29 : table.plates[0].n < 7 ? 0.27 : 0.3)) / Math.PI / n), Math.min(box.w, box.h) / 2 - 12, 300);
  const old = view;
  view = { ...box, S, px, W, H };
  if (old && table.groups.length) for (const g of table.groups) {
    const h = heart(table, g);
    const to = [(h[0] * old.S * box.w) / old.w / S, (h[1] * old.S * box.h) / old.h / S];
    g.x += to[0] - h[0];
    g.y += to[1] - h[1];
  }
  stand();
}
addEventListener('resize', fit);

/** つなぎ終わった皿の置き場所（画面の点） */
function stand() {
  const { W, H } = view;
  const n = table.plates.length;
  const low = H < 480;
  const box = low && phase !== 'gold' ? { x: 0, y: 50, w: W * 0.56, h: H - 60 } : { x: 0, y: low ? 50 : 96, w: W, h: H - (low ? 60 : phase === 'done' ? 300 : 276) };
  const row = box.w > box.h;
  const R = Math.min(330, row ? Math.min(box.h / 2 - 6, box.w / n / 2 - 14) : Math.min(box.w / 2 - 16, box.h / n / 2 - 8));
  late = table.plates.map((_, i) => ({ R, x: box.x + (row ? (box.w * (i + 0.5)) / n : box.w / 2), y: box.y + (row ? box.h / 2 : (box.h * (i + 0.5)) / n) }));
}

function setPhase(p) {
  phase = p;
  play.dataset.phase = p;
  since = now();
}
const tell = (text) => {
  $('say').textContent = text;
  if (text) $('live').textContent = text;
};
const md = (d) => `${Number(d.slice(5, 7))}/${Number(d.slice(8))}`;

function start(m) {
  mode = m;
  spec = m.kind === 'stage' ? STAGES[m.i] : m.kind === 'daily' ? daily(today()) : { id: 'free', name: '自分で割った皿', plates: [m.plate] };
  $('sheet').hidden = true;
  $('end').hidden = true;
  app.dataset.screen = 'play';
  $('who').textContent = m.kind === 'stage' ? `${m.i + 1}／${STAGES.length}　${spec.name}` : m.kind === 'daily' ? `今日の皿 ${md(today())}` : spec.name;
  table = { plates: spec.plates.map((p) => (m.kind === 'free' && !p.hit ? { ...p, pieces: [], cracks: [] } : broken(p))), groups: [] };
  moves = joined = hints = 0;
  hold = sel = glow = back = told = asked = null;
  flash = [];
  view = null;
  hintStep = m.kind === 'stage' && m.i === 0 && !save.told ? 0 : 9;
  FirstHand.hide();
  setPhase('look');
  fit();
  sfx.wake();
  tell(m.kind === 'stage' ? `${spec.who}「${spec.why}」` : m.kind === 'daily' ? `かけらは ${table.plates[0].pieces.length}つ` : '割りたい所を押す');
}
/** 割れて、散らばる */
function drop() {
  const seed = (spec.plates[0].seed ?? 1) + 7;
  const [w, h] = [view.w / view.S, view.h / view.S];
  const first = mode.kind === 'stage' && mode.i === 0;
  const s = scatter(table.plates, { w, h, seed, turned: !first });
  if (first) turn(s.groups[s.groups.length - 1], 6, heart(table, s.groups[s.groups.length - 1]));
  table.groups = s.groups;
  table.given = spec.given ? headStart(table, spec.given, w, h) : 0;
  for (const g of table.groups) {
    const l = late[g.plate];
    const p = unplace(g, heart(table, g));
    g.fly = { x: (l.x + p[0] * l.R - view.x) / view.S, y: (l.y + p[1] * l.R - view.y) / view.S, s: l.R / view.S };
  }
  $('moto').replaceChildren(before(spec.plates[0], 120));
  setPhase('fall');
  sfx.crash(table.groups.length);
}
const left = () => table.groups.length - table.plates.length;
function status() {
  if (left() > 0) tell(table.plates.length > 1 ? `2枚ぶん、まざっています。あと${left()}か所` : `あと${left()}か所`);
}
const lost = () => table.plates.findIndex((p) => p.lost >= 0);

/* ---- つなぐ ---- */
// はじめの1枚は、指が少しずれてもつながる
const tol = () => Math.max((spec.id === 'sakana' ? 36 : 25) / view.S, 0.095);
function settle(g, turnOnly) {
  fitIn(g, turnOnly);
  if (phase !== 'mend') return;
  clampIn(g);
  if (!turnOnly || g.ids.length > 1) {
    // つながって大きくなった分、まわりのかけらを、よけさせる
    const rest = table.groups.filter((o) => o !== g).sort((a, b) => b.ids.length - a.ids.length);
    if (g.ids.length > 1) for (const [o, dx, dy] of makeRoom(table, rest, [g], view.w / view.S, view.h / view.S)) o.slide = [(o.slide?.[0] ?? 0) - dx, (o.slide?.[1] ?? 0) - dy];
  }
  // 大きなかたまりが、小さなかけらをかくさないように
  table.groups.sort((a, b) => b.ids.length - a.ids.length);
}
function fitIn(g, turnOnly) {
  const before = g.ids.length;
  const n = join(table, g, tol());
  if (!n) {
    if (!turnOnly) sfx.put();
    // つながらなかったわけを、ひとことで
    const w = why(table, g, tol());
    if (w?.kind === 'turn') told = { g, mate: w.mate };
    // 「向きがちがう」と言われてまわしたら、合ったときに知らせる
    else if (turnOnly && told?.g === g && table.groups.includes(told.mate)) {
      const right = told.mate.r === g.r;
      return tell(right ? '向きが合った。割れ目へ重ねる' : '相手は合っている。向きがちがう');
    }
    if (w && !(turnOnly && w.kind === 'other')) tell({ turn: '相手は合っている。向きがちがう', near: 'おしい。あと少しずれている', other: 'この2つは、となりではない' }[w.kind]);
    else if (hintStep === 9 && !glow) status();
    return;
  }
  joined += n;
  sfx.join(joined - 1);
  try {
    navigator.vibrate?.(12);
  } catch {
    /* ふるえない端末 */
  }
  flash.push({ g, mine: g.ids.slice(0, before), t: now() });
  glow = null;
  // つぎに「まわす」を押したとき、大きいほうがまわらないように
  if (!hold) sel = null;
  $('say').textContent = '';
  if (whole(table)) return ready();
  status();
  if (hintStep === 0) {
    hintStep = 1;
    setTimeout(teach, 400);
  } else if (hintStep === 1) teach();
}
function rotate(g, by, pivot) {
  const p = unplace(g, pivot);
  turn(g, by, pivot);
  g.spin = { p, a: (g.spin?.a ?? 0) - (by * Math.PI) / 4 };
  sfx.turn();
}
/** 机からはみ出さないように、すべらせてもどす。かたまりは、できるだけ全部が見える所へ */
function clampIn(g) {
  const [w, h] = [view.w / view.S, view.h / view.S];
  const box = [Infinity, Infinity, -Infinity, -Infinity];
  for (const id of g.ids)
    for (const o of table.plates[g.plate].pieces[id].outline) {
      const [x, y] = place(g, o);
      box[0] = Math.min(box[0], x);
      box[1] = Math.min(box[1], y);
      box[2] = Math.max(box[2], x);
      box[3] = Math.max(box[3], y);
    }
  const edge = 6 / view.S;
  const into = (lo, hi, size) => (hi - lo > size - edge * 2 ? size / 2 - (lo + hi) / 2 : lo < edge ? edge - lo : hi > size - edge ? size - edge - hi : 0);
  const [dx, dy] = [into(box[0], box[2], w), into(box[1], box[3], h)];
  if (!dx && !dy) return;
  g.x += dx;
  g.y += dy;
  g.slide = [(g.slide?.[0] ?? 0) - dx, (g.slide?.[1] ?? 0) - dy];
}
/** ぜんぶつながった。なくしたかけらがあれば、借りに */
function ready() {
  FirstHand.hide();
  sel = null;
  tell('');
  for (const g of table.groups) {
    const a = place(g, [0, 0]);
    g.home = { x: view.x + a[0] * view.S, y: view.y + a[1] * view.S, a: ((g.r > 4 ? g.r - 8 : g.r) * Math.PI) / 4, S: view.S };
  }
  if (lost() >= 0) {
    setPhase('lend');
    stand();
    const i = lost();
    const list = donors(spec, table.plates[i].seed);
    $('donors').replaceChildren(
      ...list.map((art) => {
        const b = document.createElement('button');
        b.setAttribute('aria-pressed', 'false');
        b.setAttribute('aria-label', `${ART_NAMES[art]}の皿から借りる`);
        const k = document.createElement('canvas');
        k.width = k.height = 180;
        const g = k.getContext('2d');
        g.drawImage(plateArt(art, 'maru', 172), 0, 0, 180, 180);
        b.append(k);
        b.onclick = () => {
          table.plates[i].patch = { art, x: 0, y: 0, r: 0 };
          for (const o of $('donors').children) o.setAttribute('aria-pressed', String(o === b));
          $('lendOk').disabled = false;
          sfx.join(3);
          tell('なぞると、もようがずれる。押すと、まわる');
        };
        return b;
      }),
    );
    $('lendOk').disabled = true;
    setTimeout(() => phase === 'lend' && tell('1つ足りない。ほかの割れた皿から借りる'), 500);
  } else goldTime();
}
$('lendOk').onclick = () => goldTime();
function goldTime() {
  setPhase('gold');
  stand();
  tell('割れ目を押すと、金が流れる');
  if (hintStep < 9) {
    hintStep = 2;
    setTimeout(teach, 700);
  }
}
const SPEED = 1.05;
function pour(i, at) {
  const p = table.plates[i];
  if (p.gold) return;
  const f = flow(p.cracks, at);
  if (f.away > 0.3) return tell('割れ目の、すぐ上を押す');
  p.gold = { ...f, t: now(), i: 0 };
  FirstHand.hide();
  tell('');
  hintStep = 9;
  save.told = true;
}

/* ---- 指 ---- */
const toTable = (X, Y) => [(X - view.x) / view.S, (Y - view.y) / view.S];
function find(q) {
  for (let i = table.groups.length - 1; i >= 0; i--) {
    const g = table.groups[i];
    const p = unplace(g, q);
    if (g.ids.some((id) => inside(table.plates[g.plate].pieces[id].outline, p))) return g;
  }
  // 指が少しはずれても、いちばん近いかけら
  let best = null;
  let far = 20 / view.S;
  for (const g of table.groups) {
    const p = unplace(g, q);
    for (const id of g.ids)
      for (const o of table.plates[g.plate].pieces[id].outline) {
        const d = Math.hypot(o[0] - p[0], o[1] - p[1]);
        if (d < far) [best, far] = [g, d];
      }
  }
  return best;
}
const top = (g) => {
  table.groups.splice(table.groups.indexOf(g), 1);
  table.groups.push(g);
};
const onPlate = (X, Y) => {
  const i = late.findIndex((l) => Math.hypot(X - l.x, Y - l.y) < l.R * 1.12);
  return i < 0 ? null : { i, p: [(X - late[i].x) / late[i].R, (Y - late[i].y) / late[i].R] };
};
cv.addEventListener('pointerdown', (e) => {
  if (app.dataset.screen !== 'play' || !$('sheet').hidden || e.button > 0 || hold) return;
  e.preventDefault();
  const [X, Y] = [e.clientX, e.clientY];
  const grab = (o) => {
    hold = { id: e.pointerId, sx: X, sy: Y, moved: false, ...o };
    try {
      cv.setPointerCapture(e.pointerId);
    } catch {
      /* 指がもう離れている */
    }
  };
  if (phase === 'look') {
    if (mode.kind !== 'free') return void (now() - since > 350 && drop());
    const hit = onPlate(X, Y);
    if (!hit || Math.hypot(...hit.p) > 0.78) return tell('皿の、もう少し内がわを');
    const plate = { ...spec.plates[0], hit: hit.p.map((v) => Math.round(v * 1000) / 1000), seed: 1 + Math.floor(Math.random() * 99999) };
    spec.plates = mode.plates = [plate];
    mode.plate = { ...plate, hit: undefined };
    table = { plates: [broken(plate)], groups: [] };
    return drop();
  }
  if (phase === 'mend') {
    const q = toTable(X, Y);
    const g = find(q);
    if (!g) return void (sel = null);
    // はじめて押したときは、えらぶだけ。えらんであるかけらを押すと、まわる
    const chosen = sel === g;
    sel = g;
    top(g);
    // ヒントの2つをさわっているあいだは、線を残す
    if (glow && g !== glow.a && g !== glow.b) glow = null;
    grab({ g, dx: g.x - q[0], dy: g.y - q[1], q, chosen });
    return sfx.pick();
  }
  if (phase === 'lend') {
    const p = table.plates[lost()];
    if (p.patch && onPlate(X, Y)) grab({ patch: p.patch, dx: p.patch.x, dy: p.patch.y });
    return;
  }
  if (phase === 'gold') {
    const hit = onPlate(X, Y);
    if (hit) pour(hit.i, hit.p);
  }
});
cv.addEventListener('pointermove', (e) => {
  if (phase === 'done' || phase === 'gold') light = 0.8 + ((e.clientX - view.W / 2) / view.W) * 3 + ((e.clientY - view.H / 2) / view.H) * 2;
  if (!hold || e.pointerId !== hold.id) return;
  if (!hold.moved && Math.hypot(e.clientX - hold.sx, e.clientY - hold.sy) < 7) return;
  hold.moved = true;
  if (hold.patch) {
    const R = late[lost()].R;
    let [x, y] = [hold.dx + (e.clientX - hold.sx) / R, hold.dy + (e.clientY - hold.sy) / R];
    const d = Math.hypot(x, y);
    if (d > 0.5) [x, y] = [(x / d) * 0.5, (y / d) * 0.5];
    Object.assign(hold.patch, { x, y });
    return;
  }
  const q = toTable(e.clientX, e.clientY);
  hold.g.x = q[0] + hold.dx;
  hold.g.y = q[1] + hold.dy;
});
const up = (e) => {
  if (!hold || e.pointerId !== hold.id) return;
  const h = hold;
  hold = null;
  if (h.patch) {
    if (!h.moved) {
      h.patch.r = (h.patch.r + 1) % 8;
      sfx.turn();
    }
    return;
  }
  if (phase !== 'mend') return;
  if (h.moved) moves++;
  else if (e.type === 'pointerup') {
    if (!h.chosen) return void (hintStep >= 9 && tell('もう一度押すと、まわる'));
    rotate(h.g, 1, h.q);
  }
  settle(h.g, !h.moved);
};
cv.addEventListener('pointerup', up);
cv.addEventListener('pointercancel', up);
cv.addEventListener('contextmenu', (e) => e.preventDefault());
const spinSel = (by) => {
  if (phase === 'lend' && table.plates[lost()].patch) {
    const d = table.plates[lost()].patch;
    d.r = (d.r + by + 8) % 8;
    return sfx.turn();
  }
  if (phase !== 'mend') return;
  sel ??= table.groups[table.groups.length - 1];
  rotate(sel, by, heart(table, sel));
  settle(sel, true);
};
$('left').onclick = () => spinSel(-1);
$('right').onclick = () => spinSel(1);
$('hint').onclick = () => {
  const p = phase === 'mend' && pair(table);
  if (p) {
    // 1回めは、どの2つか。もう一度押すと、向きがそろい、合う所に線が出る。つながるまで、何度でも見られる
    const step = asked?.a === p[0] && asked.b === p[1] ? 2 : 1;
    if (step === 1) hints++;
    if (step === 2 && p[0].r !== p[1].r) rotate(p[1], ((p[0].r - p[1].r + 12) % 8) - 4, heart(table, p[1]));
    asked = { a: p[0], b: p[1] };
    glow = { ...asked, t: now(), at: step > 1 };
    tell(['この2つが、つながる（もう一度で、向き）', '向きが合った。オレンジの線を重ねる'][step - 1]);
    top(p[1]);
    sel = p[1];
    if (p[0].r !== p[1].r) $('live').textContent = '向きがちがいます';
  }
};
addEventListener('keydown', (e) => {
  if (app.dataset.screen !== 'play' || !$('sheet').hidden) {
    if (e.key === 'Escape' && !$('sheet').hidden) $('sheet').hidden = true;
    return;
  }
  const k = e.key.toLowerCase();
  if (k === 'escape') return title();
  if (k === 'm') return mute();
  const free = document.activeElement?.tagName !== 'BUTTON';
  if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k) && (free || k !== ' ')) e.preventDefault();
  if (phase === 'look' && mode.kind !== 'free' && free && (k === 'enter' || k === ' ')) return drop();
  if (phase === 'gold' && free && (k === 'enter' || k === ' ')) return table.plates.forEach((p, i) => pour(i, p.hit));
  const step = { arrowup: [0, -1], arrowdown: [0, 1], arrowleft: [-1, 0], arrowright: [1, 0] }[k];
  if (phase === 'lend' && table.plates[lost()].patch) {
    const d = table.plates[lost()].patch;
    if (step) [d.x, d.y] = [Math.max(-0.35, Math.min(0.35, d.x + step[0] * 0.04)), Math.max(-0.35, Math.min(0.35, d.y + step[1] * 0.04))];
    if (k === 'r') spinSel(e.shiftKey ? -1 : 1);
    return;
  }
  if (phase !== 'mend') return;
  if (k === 'n') {
    const key = (g) => g.plate * 100 + Math.min(...g.ids);
    const list = [...table.groups].sort((a, b) => key(a) - key(b));
    sel = list[(list.indexOf(sel) + 1) % list.length];
    top(sel);
    sfx.pick();
  } else if (k === 'r') spinSel(e.shiftKey ? -1 : 1);
  else if (k === 'h') $('hint').click();
  else if (step && sel) {
    const d = (e.shiftKey ? 4 : 14) / view.S;
    sel.x += step[0] * d;
    sel.y += step[1] * d;
    sel.keyed = true;
  } else if (k === 'enter' && free && sel) {
    if (sel.keyed) moves++;
    sel.keyed = false;
    settle(sel);
  }
});

/* ---- はじめの1枚 ---- */
const toPx = (q) => ({ x: view.x + q[0] * view.S, y: view.y + q[1] * view.S });
function teach() {
  if (phase === 'gold' && hintStep === 2) {
    const l = late[0];
    const h = table.plates[0].hit;
    return FirstHand.show({ at: () => spot(l.x + h[0] * l.R, l.y + h[1] * l.R), text: '割れ目を 押す', side: 'up', label: () => ({ x: l.x, y: l.y + l.R + 34 }) });
  }
  if (phase !== 'mend') return FirstHand.hide();
  if (hintStep === 0) {
    const flat = table.groups.filter((g) => g.r === 0);
    for (const a of flat)
      for (const b of flat) {
        if (a === b || !table.plates[0].pieces[a.ids[0]].next.includes(b.ids[0])) continue;
        const at = () => {
          const [from, to] = [toPx(heart(table, b)), toPx(place(a, table.plates[0].pieces[b.ids[0]].c))];
          return Array.from({ length: 14 }, (_, i) => ({ x: from.x + ((to.x - from.x) * i) / 13, y: from.y + ((to.y - from.y) * i) / 13 }));
        };
        return FirstHand.show({ at, text: '割れ目を 合わせる', side: 'up', label: () => ({ x: view.W / 2, y: view.y + view.h - 8 }) });
      }
  }
  if (hintStep === 1) {
    const g = table.groups.find((o) => o.r !== table.groups.reduce((m, b) => (b.ids.length > m.ids.length ? b : m)).r);
    if (!g) return FirstHand.hide();
    sel = g;
    FirstHand.show({
      at: () => {
        const p = toPx(heart(table, g));
        return spot(p.x, p.y);
      },
      text: '押すと まわる',
      side: 'up',
      label: () => ({ x: view.W / 2, y: view.y + view.h - 8 }),
    });
  }
}
function spot(x, y) {
  $('spot').style.transform = `translate(${x - 22}px, ${y - 22}px)`;
  return $('spot');
}

/* ---- 描く ---- */
/** 机の布: 刺し子の十字 */
function cloth() {
  clothes = Object.assign(document.createElement('canvas'), { width: cv.width, height: cv.height });
  const g = clothes.getContext('2d');
  g.scale(view.px, view.px);
  g.fillStyle = NIGHT;
  g.fillRect(0, 0, view.W, view.H);
  g.strokeStyle = 'rgba(150,176,226,.17)';
  g.lineWidth = 1.6;
  g.lineCap = 'round';
  g.beginPath();
  const s = 26;
  for (let y = -1; y < view.H / s + 1; y++)
    for (let x = -1; x < view.W / s + 1; x++) {
      const [X, Y] = [x * s + (y % 2 ? s / 2 : 0), y * s];
      g.moveTo(X - 5, Y);
      g.lineTo(X + 5, Y);
      g.moveTo(X, Y - 5);
      g.lineTo(X, Y + 5);
    }
  g.stroke();
}
/** かたまりを、いまの場所に置く筆の向き */
function pose(g, k) {
  const q = seat(g, k);
  if (g.slide) [q.x, q.y] = [q.x + g.slide[0] * view.S, q.y + g.slide[1] * view.S];
  return q;
}
function seat(g, k) {
  const { S } = view;
  let angle = (g.r * Math.PI) / 4;
  if (g.fly && k < 1) {
    const h = heart(table, g);
    const pc = table.plates[g.plate].pieces[g.ids[0]].c;
    const e = 1 - (1 - k) ** 3;
    const a = (g.r > 4 ? g.r - 8 : g.r) * (Math.PI / 4) * e;
    const s = S * (g.fly.s + (1 - g.fly.s) * e);
    return { x: view.x + (g.fly.x + (h[0] - g.fly.x) * e) * S, y: view.y + (g.fly.y + (h[1] - g.fly.y) * e) * S - Math.sin(Math.PI * k) * 26, a, s, p: pc };
  }
  if (g.spin) {
    angle += g.spin.a;
    const q = place(g, g.spin.p);
    return { x: view.x + q[0] * S, y: view.y + q[1] * S, a: angle, s: S, p: g.spin.p };
  }
  return { x: view.x + g.x * S, y: view.y + g.y * S, a: angle, s: S, p: [0, 0] };
}
const seams = new WeakMap();
/** となりどうしの割れ目: { a, b, i, j } */
function shared(plate) {
  if (!seams.has(plate)) {
    const by = new Map();
    for (const p of plate.pieces)
      p.outline.forEach((a, i) => {
        const b = p.outline[(i + 1) % p.outline.length];
        const key = [String(a), String(b)].sort().join('|');
        if (by.has(key)) by.get(key).j = p.id;
        else by.set(key, { a, b, i: p.id, j: -1 });
      });
    seams.set(plate, [...by.values()].filter((s) => s.j >= 0));
  }
  return seams.get(plate);
}
const run = (g, segs) => {
  g.beginPath();
  for (const s of segs) {
    g.moveTo(s.a[0], s.a[1]);
    g.lineTo(s.b[0], s.b[1]);
  }
};
function chunk(g, plate, ids, q, lift, size) {
  const enter = (dx = 0, dy = 0) => {
    g.save();
    g.translate(q.x + dx, q.y + dy);
    g.rotate(q.a);
    g.scale(q.s, q.s);
    g.translate(-q.p[0], -q.p[1]);
  };
  const path = () => {
    g.beginPath();
    for (const id of ids) {
      plate.pieces[id].outline.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
      g.closePath();
    }
  };
  const thick = Math.max(3, q.s * 0.034);
  for (const [d, a] of lift ? [[16, 0.2], [11, 0.26]] : [[6, 0.42]]) {
    enter(d * 0.4, thick + d * 0.7);
    path();
    g.fillStyle = `rgba(4,8,20,${a})`;
    g.fill();
    g.restore();
  }
  const up = lift ? -5 : 0;
  enter(0, up + thick);
  path();
  g.fillStyle = '#b08d68';
  g.strokeStyle = '#8f6d4c';
  g.lineWidth = 0.014;
  g.lineJoin = 'round';
  g.fill();
  g.stroke();
  g.restore();
  enter(0, up);
  path();
  g.save();
  g.clip();
  g.drawImage(plateArt(plate.art, plate.shape ?? 'maru', size), -EDGE, -EDGE, EDGE * 2, EDGE * 2);
  g.restore();
  g.strokeStyle = 'rgba(255,255,255,.55)';
  g.lineWidth = 0.009;
  g.stroke();
  run(g, shared(plate).filter((s) => ids.includes(s.i) && ids.includes(s.j)));
  g.strokeStyle = 'rgba(58,40,28,.85)';
  g.lineWidth = 0.013;
  g.lineCap = 'round';
  g.stroke();
  g.restore();
  return { enter: () => enter(0, up), path };
}
const texture = () => Math.min(1100, Math.round(Math.max(late[0].R, view.S) * 2 * view.px));
const lerp = (a, b, k) => a + (b - a) * k;
function frame(t) {
  requestAnimationFrame(frame);
  if (app.dataset.screen !== 'play' || !table || !view) return;
  if (!clothes) cloth();
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.drawImage(clothes, 0, 0);
  c.setTransform(view.px, 0, 0, view.px, 0, 0);
  const size = texture();
  const s = (t - since) / 1000;
  if (phase === 'look') return look(s, size);
  if (phase === 'fall' || phase === 'mend') {
    const k = phase === 'fall' ? (still ? 1 : Math.min(1, s / 0.62)) : 1;
    for (const g of table.groups) {
      if (g.spin) {
        g.spin.a *= 0.74;
        if (Math.abs(g.spin.a) < 0.01 || still) g.spin = null;
      }
      if (g.slide) {
        g.slide = g.slide.map((v) => v * 0.8);
        if (Math.hypot(...g.slide) < 0.004 || still) g.slide = null;
      }
      const plate = table.plates[g.plate];
      const q = pose(g, k);
      const d = chunk(c, plate, g.ids, q, hold?.g === g && hold.moved, size);
      if (sel === g && phase === 'mend') {
        d.enter();
        d.path();
        c.strokeStyle = '#ffd95a';
        c.lineWidth = 4 / q.s;
        c.stroke();
        c.restore();
      }
      if (glow && !glow.at && (g === glow.a || g === glow.b)) {
        d.enter();
        d.path();
        c.strokeStyle = `rgba(255,120,80,${0.65 + 0.35 * Math.sin((t - glow.t) / 130)})`;
        c.lineWidth = 5 / q.s;
        c.stroke();
        c.restore();
      } else if (glow && (g === glow.a || g === glow.b)) {
        const o = g === glow.a ? glow.b : glow.a;
        d.enter();
        run(c, shared(plate).filter((e) => (g.ids.includes(e.i) && o.ids.includes(e.j)) || (g.ids.includes(e.j) && o.ids.includes(e.i))));
        c.strokeStyle = `rgba(255,120,80,${0.65 + 0.35 * Math.sin((t - glow.t) / 130)})`;
        c.lineWidth = 7 / q.s;
        c.lineCap = 'round';
        c.stroke();
        c.restore();
      }
      for (const f of flash) {
        if (f.g !== g) continue;
        const a = 1 - (t - f.t) / 520;
        if (a <= 0) continue;
        d.enter();
        run(c, shared(plate).filter((e) => g.ids.includes(e.i) && g.ids.includes(e.j) && f.mine.includes(e.i) !== f.mine.includes(e.j)));
        c.strokeStyle = `rgba(255,255,255,${a})`;
        c.lineWidth = (3 + 7 * a) / q.s;
        c.stroke();
        c.restore();
      }
    }
    flash = flash.filter((f) => t - f.t < 520);
    if (glow && !glow.at && t - glow.t > 6000) glow = null;
    if (phase === 'fall' && k >= 1) {
      for (const g of table.groups) g.fly = null;
      setPhase('mend');
      if (hintStep === 0) teach();
      else if (spec.id === 'mae') tell('3つはつないであります。前の金の線をたどって、となりへ');
      else if (table.given) tell('3つはつないであります。そのとなりから');
      else if (mode.kind === 'free') status();
    }
    return;
  }
  finished(t, s, size);
}
/** 割れる前の1枚 */
function look(s, size) {
  const wait = 1.5;
  table.plates.forEach((p, i) => {
    const l = late[i];
    const k = mode.kind === 'free' || still ? 1 : Math.min(1, s / 0.5);
    // 机のはしで、ぐらり
    const wob = mode.kind === 'free' || still ? 0 : Math.sin(s * 21) * 0.035 * Math.max(0, (s - 0.7) / (wait - 0.7));
    c.save();
    c.translate(l.x, l.y - (1 - k) * 40);
    c.globalAlpha = k;
    c.rotate(wob);
    c.scale(l.R, l.R);
    c.save();
    c.translate(0.03, 0.09);
    rimPath(c, p.shape);
    c.fillStyle = 'rgba(4,8,20,.5)';
    c.fill();
    c.restore();
    c.save();
    c.translate(0, 0.034);
    rimPath(c, p.shape);
    c.fillStyle = '#8f7a63';
    c.fill();
    c.restore();
    c.drawImage(plateArt(p.art, p.shape ?? 'maru', size), -EDGE, -EDGE, EDGE * 2, EDGE * 2);
    c.restore();
  });
  if (mode.kind !== 'free' && s > wait) drop();
}
/** つながった皿: 借りる・金・できあがり */
function finished(t, s, size) {
  const k = still ? 1 : 1 - (1 - Math.min(1, back ? 1 : s / 0.7)) ** 3;
  let all = true;
  for (const g of table.groups) {
    const p = table.plates[g.plate];
    const l = late[g.plate];
    if (g.last && g.last.R !== l.R) g.home = { x: g.last.x, y: g.last.y, a: 0, S: g.last.R };
    const h = g.home;
    const q = { x: lerp(h.x, l.x, k), y: lerp(h.y, l.y, k), a: h.a * (1 - k), s: lerp(h.S, l.R, k), p: [0, 0] };
    if (k >= 1) g.last = { ...l };
    const d = chunk(c, p, g.ids, q, false, size);
    d.enter();
    if (p.lost >= 0) {
      const hole = p.pieces[p.lost];
      if (p.patch) patch(c, hole, p.patch, size);
      if (phase === 'lend' || p.patch) {
        outline(c, hole.outline);
        c.strokeStyle = phase === 'lend' ? '#ffd95a' : 'rgba(58,40,28,.85)';
        c.lineWidth = phase === 'lend' ? 3 / q.s : 0.013;
        c.setLineDash(phase === 'lend' && !p.patch ? [0.05, 0.05] : []);
        c.stroke();
        c.setLineDash([]);
      }
    }
    if (p.gold) {
      const run = phase === 'done' ? 99 : ((t - p.gold.t) / 1000) * SPEED * (still ? 9 : 1);
      const segs = p.gold.segs.filter((e) => e.d < run).map((e) => (e.d + e.len > run ? { a: e.a, b: [lerp(e.a[0], e.b[0], (run - e.d) / e.len), lerp(e.a[1], e.b[1], (run - e.d) / e.len)] } : e));
      const shine = light + (phase === 'done' ? Math.sin(t / 1400) * 0.5 : run * 1.6);
      goldSegs(c, segs, GOLD, shine);
      if (run < p.gold.far) {
        all = false;
        // 先を走る、金のしずく
        c.fillStyle = '#fff3b0';
        for (const e of segs) if (!e.len) {
          c.beginPath();
          c.arc(e.b[0], e.b[1], 0.026, 0, 7);
          c.fill();
        }
        const beat = Math.floor(run * 6);
        if (beat > p.gold.i) sfx.pour((p.gold.i = beat));
      } else if (run < p.gold.far + 0.5) all = false;
    } else all = false;
    c.restore();
  }
  if (phase === 'gold' && all) finish();
}

/* ---- おわり ---- */
function finish() {
  for (const g of table.groups) g.home = { ...late[g.plate], S: late[g.plate].R, a: 0 };
  setPhase('done');
  stand();
  sfx.done();
  const min = fewest(table.plates) - (table.given ?? 0);
  const p = table.plates[Math.max(0, lost())];
  const rec = { m: moves, patch: p.patch ? { ...p.patch } : null };
  const old = mode.kind === 'stage' ? save.best[spec.id] : mode.kind === 'daily' && save.day?.date === today() ? save.day : null;
  if (mode.kind === 'stage') save.best[spec.id] = { ...rec, m: old ? Math.min(old.m, moves) : moves };
  if (mode.kind === 'daily') {
    if (!old) save.days++;
    save.day = { date: today(), ...rec, m: old ? Math.min(old.m, moves) : moves };
  }
  if (mode.kind === 'free') save.free = [...save.free, { ...spec.plates[0] }].slice(-6);
  keep();
  notes();
  const straight = moves <= min && !hints;
  $('endLine').textContent = mode.kind === 'stage' ? `「${spec.after}」` : straight ? '一度もまちがえずに直りました' : '直りました';
  const pieces = table.plates.reduce((s, q) => s + q.pieces.length - (q.lost >= 0 ? 1 : 0), 0);
  $('endMore').textContent = `${pieces}かけらを${moves}手で${straight ? '。これより少ない手はありません' : hints ? `（ヒント ${hints}回）` : `（まよわなければ ${min}手）`}`;
  const next = mode.kind === 'stage' && mode.i + 1 < STAGES.length;
  $('on').textContent = next ? '次の皿' : mode.kind === 'free' ? '別の皿を割る' : '食器棚に しまう';
  $('on').onclick = () => (next ? start({ kind: 'stage', i: mode.i + 1 }) : mode.kind === 'free' ? choose() : (title(), shelf()));
  $('again').onclick = () => start(mode.kind === 'free' ? { kind: 'free', plate: mode.plate } : mode);
  $('end').hidden = false;
  $('live').textContent = `${$('endLine').textContent}。${$('endMore').textContent}`;
  const image = photo();
  const name = mode.kind === 'daily' ? `今日の皿 ${md(today())}` : mode.kind === 'free' ? spec.name : `「${spec.name}」`;
  try {
    parent.postMessage({ type: 'arcade:result', slug: SLUG, text: `割れてからの皿\n${name} ${pieces}かけらを ${moves}手で\n${straight ? '一度もまちがえずに直りました' : '金でつないで直りました'}\n${straight ? '割ったことは、まだ言っていません' : '前より、いい皿に見えてきました'}`, ...(image ? { image } : {}) }, location.origin);
  } catch {
    /* ひとりで開いているとき */
  }
}
/** 送る絵。今日の皿は、みかんを盛って、割れ方をかくす */
function photo() {
  try {
    const k = Object.assign(document.createElement('canvas'), { width: 1280, height: 800 });
    const g = k.getContext('2d');
    g.fillStyle = NIGHT;
    g.fillRect(0, 0, 1280, 800);
    const n = table.plates.length;
    table.plates.forEach((p, i) => {
      const R = n > 1 ? 290 : 350;
      g.save();
      g.translate(n > 1 ? 340 + i * 600 : 640, 400);
      g.scale(R, R);
      g.save();
      g.translate(0.03, 0.07);
      rimPath(g, p.shape);
      g.fillStyle = 'rgba(4,8,20,.55)';
      g.fill();
      g.restore();
      mended(g, p, p.gold.segs, R * 2);
      if (mode.kind === 'daily')
        for (const [x, y, r] of [[-0.42, 0.16, 0.27], [0.06, 0.34, 0.28], [0.44, 0.06, 0.27], [-0.3, -0.3, 0.26], [0.2, -0.36, 0.27], [0, 0, 0.29]]) {
          g.beginPath();
          g.arc(x + 0.03, y + 0.05, r, 0, 7);
          g.fillStyle = 'rgba(40,20,10,.35)';
          g.fill();
          g.beginPath();
          g.arc(x, y, r, 0, 7);
          g.fillStyle = '#f0922b';
          g.fill();
          g.beginPath();
          g.arc(x - r * 0.3, y - r * 0.32, r * 0.4, 0, 7);
          g.fillStyle = '#f9b457';
          g.fill();
          g.beginPath();
          g.arc(x + r * 0.1, y - r * 0.15, 0.022, 0, 7);
          g.fillStyle = '#3f7550';
          g.fill();
        }
      g.restore();
    });
    return k.toDataURL('image/jpeg', 0.86);
  } catch {
    return null;
  }
}

/* ---- 紙 ---- */
function card(html) {
  $('card').innerHTML = html;
  $('sheet').hidden = false;
  $('card').scrollTop = 0;
  const x = $('card').querySelector('[data-close]');
  if (x) x.onclick = () => ($('sheet').hidden = true);
}
$('sheet').addEventListener('click', (e) => e.target === $('sheet') && ($('sheet').hidden = true));
/** 小さな絵: 直した皿か、まだの皿 */
function small(plates, patchOf, isDone) {
  const k = document.createElement('canvas');
  k.width = k.height = 220;
  const g = k.getContext('2d');
  plates.forEach((p, i) => {
    const R = plates.length > 1 ? 72 : 104;
    g.save();
    g.translate(plates.length > 1 ? 76 + i * 68 : 110, plates.length > 1 ? 76 + i * 68 : 110);
    g.scale(R, R);
    if (isDone) {
      const b = broken(p);
      if (b.lost >= 0) b.patch = patchOf;
      mended(g, b, flow(b.cracks, p.hit).segs, R * 2);
    } else {
      rimPath(g, p.shape, 0.94);
      g.setLineDash([0.1, 0.09]);
      g.strokeStyle = 'rgba(255,255,255,.45)';
      g.lineWidth = 0.03;
      g.stroke();
    }
    g.restore();
  });
  return k;
}
function shelf() {
  card('<h2 id="cardTitle">食器棚</h2><div class="plates" id="plates"></div><button class="btn main" data-close>とじる</button>');
  const add = (k, name, note, go) => {
    const b = document.createElement('button');
    b.append(k);
    const n = document.createElement('b');
    n.textContent = name;
    const s = document.createElement('small');
    s.textContent = note;
    b.append(n, s);
    if (go) b.onclick = go;
    else b.disabled = true;
    $('plates').append(b);
  };
  STAGES.forEach((q, i) => {
    const r = save.best[q.id];
    const open = i === 0 || cleared(i - 1) || !!r;
    add(small(q.plates, r?.patch, !!r), r || open ? q.name : `${i + 1}枚め`, r ? `${r.m}手` : open ? 'これから' : 'まだ', open && (() => start({ kind: 'stage', i })));
  });
  if (save.day?.date === today()) add(small(daily(today()).plates, save.day.patch, true), '今日の皿', `${save.day.m}手`, () => start({ kind: 'daily' }));
  for (const f of save.free) add(small([f], null, true), `${ART_NAMES[f.art]}の皿`, '自分で割った', () => start({ kind: 'free', plate: { ...f, hit: undefined } }));
}
/** 割れる前の皿。なおすあいだ、いつでも見られる */
const before = (p, size) => {
  const k = document.createElement('canvas');
  k.width = k.height = size;
  k.getContext('2d').drawImage(plateArt(p.art, p.shape ?? 'maru', size * 0.94), size * 0.03, size * 0.03, size * 0.94, size * 0.94);
  return k;
};
$('moto').onclick = () => {
  card(`<h2 id="cardTitle">割れる前</h2><div class="moto" style="--n:${spec.plates.length}"></div><button class="btn main" data-close>つづける</button>`);
  $('card').querySelector('.moto').append(...spec.plates.map((p) => before(p, 600)));
};
let pieces = 9;
function choose() {
  const arts = ['sakana', 'shima', 'tsubaki', 'nami', 'karakusa', 'tsuki', 'yama', 'mizutama', 'ichimatsu'];
  const shapes = { tsubaki: 'kiku', yama: 'kaku', nami: 'daen', ichimatsu: 'kaku', mizutama: 'kiku' };
  card(`<h2 id="cardTitle">どれを割りますか</h2><div class="seg" role="group" aria-label="かけらの数">${[5, 9, 14].map((n) => `<button data-n="${n}" aria-pressed="${n === pieces}">${n}かけら</button>`).join('')}</div><div class="plates" id="plates"></div><button class="btn" data-close>やめる</button>`);
  for (const b of $('card').querySelectorAll('[data-n]'))
    b.onclick = () => {
      pieces = Number(b.dataset.n);
      for (const o of $('card').querySelectorAll('[data-n]')) o.setAttribute('aria-pressed', String(o === b));
    };
  for (const art of arts) {
    const k = document.createElement('canvas');
    k.width = k.height = 220;
    k.getContext('2d').drawImage(plateArt(art, shapes[art] ?? 'maru', 206), 2, 2, 216, 216);
    const b = document.createElement('button');
    const n = document.createElement('b');
    n.textContent = ART_NAMES[art];
    b.append(k, n);
    b.onclick = () => start({ kind: 'free', plate: { art, shape: shapes[art] ?? 'maru', n: pieces } });
    $('plates').append(b);
  }
}
function help() {
  card(`<h2 id="cardTitle">遊び方</h2><ul>
    <li>かけらをなぞって動かし、割れ目どうしを合わせて、はなすとつながります。</li>
    <li>かけらを押すと、えらべます。もう一度押すと、右へ45度まわります。</li>
    <li>ぜんぶつながったら、割れ目を押すと金が流れます。</li>
  </ul><details class="more"><summary style="padding:12px 0;font-weight:700;cursor:pointer">くわしく</summary><ul>
    <li>つながらないときは、向きがちがうのか、少しずれているのか、となりではないのかが上に出ます。</li>
    <li>「ヒント」は、1回めでどの2つかを見せ、2回めで向きをそろえて、合う所に線を出します。</li>
    <li>かけらが足りない皿は、ほかの割れた皿から、もようを選んで借ります。昔からある直し方で、「呼び継ぎ」といいます。</li>
    <li>左下の小さな皿を押すと、割れる前の皿が見られます。</li>
    <li>動かした回数が「手」です。まわすのは数えません。</li>
    <li>キーボード: N 次のかけら／矢印 動かす／R まわす／Enter 置く／H ヒント</li>
  </ul></details><button class="btn main" data-close>とじる</button>`);
}
function notes() {
  const i = STAGES.findIndex((_, k) => !cleared(k));
  $('goNote').textContent = done() ? (i < 0 ? '8枚とも直りました' : `${i + 1}枚め ${STAGES[i].name}`) : '';
  const day = save.day?.date === today() ? save.day : null;
  $('dayNote').textContent = day ? `${day.m}手で直した` : `${md(today())}`;
}
function title() {
  FirstHand.hide();
  hold = null;
  table = null;
  $('end').hidden = true;
  $('sheet').hidden = true;
  app.dataset.screen = 'title';
  notes();
}
$('go').onclick = () => {
  const i = STAGES.findIndex((_, k) => !cleared(k));
  if (i < 0) return shelf();
  start({ kind: 'stage', i });
};
$('goDaily').onclick = () => start({ kind: 'daily' });
$('goFree').onclick = choose;
$('goShelf').onclick = shelf;
$('goHelp').onclick = help;
$('home').onclick = title;
function mute() {
  sound.on = !sound.on;
  hush(!sound.on);
  write(`${SLUG}:muted`, !sound.on);
  soundLook();
}
function soundLook() {
  $('sound').setAttribute('aria-pressed', String(sound.on));
  $('titleSound').setAttribute('aria-pressed', String(sound.on));
  $('titleSound').textContent = sound.on ? '音 入' : '音 切';
}
$('sound').onclick = mute;
$('titleSound').onclick = mute;
soundLook();
notes();
requestAnimationFrame(frame);
// 確かめるときだけ使う
if (new URLSearchParams(location.search).has('look')) window.look = { state: () => ({ phase, table, view, late, moves }), start, wide };
