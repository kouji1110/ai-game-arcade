/** 坂の参道の絵。論理の幅は 390、高さは 620。左右は、画面が広ければ、そのまま雪の坂がつづく */
import { GUST, W, landing, reach, stairX } from './logic.js';
import { C, LOOKS, cake, dog, person, thingInAir } from './people.js';

export const H = 620;
export const GROUND = [188, 384, 580];
const FONT = "'Potta', 'Hiragino Maru Gothic ProN', sans-serif";
const el = (c, x, y, a, b, f) => { c.fillStyle = f; c.beginPath(); c.ellipse(x, y, a, b, 0, 0, 7); c.fill(); };
const box = (c, x, y, w, h, f, r = 0) => { c.fillStyle = f; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };
const poly = (c, pts, f) => { c.fillStyle = f; c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.fill(); };
const ln = (c, pts, w, s) => { c.strokeStyle = s; c.lineWidth = w; c.lineCap = c.lineJoin = 'round'; c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke(); };
const word = (c, s, x, y, px, f, a = 'center') => { c.font = `400 ${px}px ${FONT}`; c.fillStyle = f; c.textAlign = a; c.textBaseline = 'middle'; c.fillText(s, x, y); };

const FUTSUKA = ['#cfe0f5', '#9fbfe3', '#5d82b5'];
const TIMES = { yasumi: FUTSUKA, gomen: FUTSUKA, shinbun: FUTSUKA, 'kami-sama': ['#f3b98a', '#e98d62', '#b95a45'], futari: ['#f7d9a8', '#eeb277', '#c47a4e'] };
export const skyOf = (stage) => TIMES[stage.id]?.[0] ?? C.sky;
const warm = (stage) => TIMES[stage.id] && TIMES[stage.id] !== FUTSUKA;
/** 動かないものは1枚にかいておく */
export function backdrop(stage, scale, side) {
  const cv = document.createElement('canvas');
  cv.width = Math.ceil((W + side * 2) * scale);
  cv.height = Math.ceil(H * scale);
  const c = cv.getContext('2d');
  c.scale(scale, scale);
  c.translate(side, 0);
  const [l, r] = [-side - 2, W + side + 2];
  const [sky, far, wall] = TIMES[stage.id] ?? [C.sky, '#8fd0bf', C.deep];
  box(c, l, 0, r - l, H, sky);
  if (warm(stage)) el(c, 300, 60, 26, 26, C.red);
  // 遠い山
  for (let x = Math.floor(l / 260) * 260; x < r; x += 260) {
    poly(c, [[x, 150], [x + 90, 44], [x + 130, 76], [x + 170, 50], [x + 290, 150]], far);
    poly(c, [[x + 66, 72], [x + 90, 44], [x + 130, 76], [x + 118, 80], [x + 100, 68], [x + 88, 82], [x + 78, 70]], '#fff');
    poly(c, [[x + 152, 62], [x + 170, 50], [x + 192, 67], [x + 178, 72], [x + 168, 64]], '#fff');
  }
  box(c, l, 132, r - l, 60, far);
  // 3段の坂。段のかべは石がき、その上に雪
  GROUND.forEach((y, n) => {
    const next = GROUND[n + 1] ?? H + 40;
    if (n < 2) {
      box(c, l, y + 8, r - l, next - y, wall);
      c.strokeStyle = far; c.lineWidth = 1.6;
      for (let row = 0; row < 7; row++) for (let x = Math.floor(l / 46) * 46 + (row % 2) * 23; x < r; x += 46) { c.beginPath(); c.roundRect(x + 2, y + 20 + row * 26, 42 - ((x + row * 7) & 5), 22, 6); c.stroke(); }
      // かべの上に、うしろの植えこみ
      for (let x = Math.floor(l / 78) * 78 + 20; x < r; x += 78) { el(c, x, next - 4, 34, 22, C.dark); el(c, x - 2, next - 18, 26, 10, '#fff'); }
    }
    box(c, l, y - 6, r - l, 22, '#fff', 0);
    c.fillStyle = '#fff'; c.beginPath();
    for (let x = Math.floor(l / 30) * 30; x < r; x += 30) c.ellipse(x + 15, y + 15, 17, 6 + ((x / 30) & 3) * 2, 0, 0, 7);
    c.fill();
    box(c, l, y - 4, r - l, 5, warm(stage) ? '#ffe9d2' : C.shade);
  });
  box(c, l, GROUND[2] + 4, r - l, 60, '#fff');
  box(c, l, GROUND[2] + 14, r - l, 40, '#8a97a0');
  for (let x = Math.floor(l / 40) * 40; x < r; x += 40) box(c, x, GROUND[2] + 27, 22, 4, '#fff');
  // 石段
  for (const n of [0, 1]) {
    const x = stairX(n);
    const [a, b] = [GROUND[n], GROUND[n + 1]];
    box(c, x - 27, a - 2, 54, b - a + 2, '#e9eef0');
    for (let y = a + 8; y < b; y += 11) { box(c, x - 24, y, 48, 6.5, '#b7c3c8'); box(c, x - 24, y, 48, 2, '#fff'); }
    for (const s of [-27, 24]) box(c, x + s, a - 26, 3.500, b - a + 26, C.red);
    for (const s of [-27, 24]) el(c, x + s + 1.700, a - 27, 4, 4, C.gold);
  }
  // 上の段: お社と、さい銭箱
  shrine(c, 74, GROUND[0] - 4);
  torii(c, 268, GROUND[0] - 4, 0.8);
  // 中の段: とうろう。下の段: 町の店
  for (const x of [120, 292]) if (!(stage.things ?? []).some((o) => o.tier === 1 && Math.abs(o.x - x) < 50)) lantern(c, x, GROUND[1] - 4);
  const shops = [[62, C.red, 'そば'], [142, C.dark, '本'], [222, '#34507c', 'さけ'], [302, C.wood, 'もち']];
  for (const [x, f, s] of shops) if (!(stage.things ?? []).some((o) => o.tier === 2 && Math.abs(o.x - (o.kind === 'bus' ? 15 : 0) - x) < 76)) shop(c, x, GROUND[2] - 4, f, s);
  if (side > 60) { for (let x = -60; x > l; x -= 80) shop(c, x, GROUND[2] - 4, C.dark, '休'); for (let x = W + 60; x < r; x += 80) shop(c, x, GROUND[2] - 4, C.wood, '休'); }
  if (stage.id === 'ibiki') { box(c, 146, GROUND[1] - 20, 92, 6, C.wood, 2); for (const x of [154, 226]) box(c, x, GROUND[1] - 15, 5, 14, '#7a4426'); }
  return cv;
}
function shrine(c, x, y) {
  box(c, x - 44, y - 10, 88, 10, '#b7c3c8'); box(c, x - 36, y - 66, 72, 56, '#c98a55'); box(c, x - 18, y - 58, 36, 48, '#3a2320');
  for (const s of [-36, 29]) box(c, x + s, y - 66, 7, 56, C.red);
  poly(c, [[x - 66, y - 62], [x - 34, y - 106], [x + 34, y - 106], [x + 66, y - 62], [x + 40, y - 70], [x - 40, y - 70]], C.dark);
  poly(c, [[x - 52, y - 80], [x - 34, y - 109], [x + 34, y - 109], [x + 52, y - 80], [x + 30, y - 92], [x + 6, y - 84], [x - 24, y - 93]], '#fff');
  ln(c, [[x - 30, y - 60], [x, y - 53], [x + 30, y - 60]], 6, C.gold);
  for (const d of [-18, 0, 18]) poly(c, [[x + d, y - 55], [x + d + 6, y - 50], [x + d, y - 46], [x + d + 6, y - 40], [x + d - 3, y - 45], [x + d + 1, y - 50]], '#fff');
  box(c, x + 24, y - 20, 42, 20, C.wood, 2);
  for (let i = 0; i < 5; i++) box(c, x + 27 + i * 8, y - 20, 4, 6, '#5b3420');
}
function torii(c, x, y, s) {
  c.save(); c.translate(x, y); c.scale(s, s);
  for (const d of [-34, 26]) box(c, d, -88, 8, 88, C.red);
  box(c, -44, -74, 88, 7, C.red); poly(c, [[-56, -100], [0, -94], [56, -100], [52, -86], [-52, -86]], C.red); poly(c, [[-58, -105], [0, -98], [58, -105], [56, -98], [0, -92], [-56, -98]], '#fff');
  c.restore();
}
function lantern(c, x, y) {
  box(c, x - 12, y - 6, 24, 6, '#9fb0b5'); box(c, x - 5, y - 36, 10, 30, '#b7c3c8'); box(c, x - 13, y - 56, 26, 20, '#b7c3c8'); box(c, x - 7, y - 52, 14, 13, C.gold);
  poly(c, [[x - 20, y - 55], [x, y - 72], [x + 20, y - 55]], '#9fb0b5'); poly(c, [[x - 15, y - 60], [x, y - 74], [x + 15, y - 60], [x + 5, y - 63], [x - 4, y - 60]], '#fff');
}
function shop(c, x, y, f, s) {
  box(c, x - 36, y - 74, 72, 74, '#efe0c4'); box(c, x - 28, y - 42, 56, 42, '#5a6f73'); box(c, x - 1, y - 42, 2.500, 42, '#efe0c4');
  poly(c, [[x - 42, y - 72], [x - 34, y - 94], [x + 34, y - 94], [x + 42, y - 72]], f); poly(c, [[x - 38, y - 84], [x - 33, y - 98], [x + 33, y - 98], [x + 38, y - 84], [x + 18, y - 88], [x - 8, y - 84]], '#fff');
  box(c, x - 20, y - 66, 40, 18, '#fff', 2); word(c, s, x, y - 56.500, 13, C.ink);
}

const wob = (t, k) => Math.sin(t * k);
/** 1こま。v = { t: 絵の時計, pops, gusts, cursor, ids: 願いの番号, lit: 軽い物をしめしはじめた時 } */
export function paint(c, g, v) {
  const t = g.t;
  for (const o of g.things) things[o.kind]?.(c, o, g, v);
  const order = [...g.people].sort((a, b) => (a.stay ? -1 : 0) - (b.stay ? -1 : 0) || a.tier - b.tier);
  const pins = [];
  let counter = g.things.find((o) => o.kind === 'stall');
  for (const p of order) {
    if (counter && !p.stay) { things.front(c, counter, g, v); counter = null; }
    if (p.gone || p.boarded) continue;
    const y = p.stair ? GROUND[p.stair.from] + (GROUND[p.stair.to] - GROUND[p.stair.from]) * p.stair.k : GROUND[p.tier];
    const x = p.stair ? stairX(Math.min(p.stair.from, p.stair.to)) : p.x;
    c.save();
    c.translate(x, y);
    const m = p.mode?.kind;
    const moved = p.step !== p.last;
    p.last = p.step;
    if (p.dog) dog(c, p, { step: p.step * 1.2, moving: moved, wag: v.t * (g.found || m === 'fetch' ? 18 : 5), cakeIn: false });
    else {
      const L = LOOKS[p.look];
      const held = p.has ? g.items.find((i) => i.id === p.has) : null;
      const benched = g.stage.id === 'ibiki' && (p.id === 'neru' || p.id === 'baa') && !moved && !p.back && m !== 'chase' && m !== 'talk';
      const praying = p.todo[0]?.[0] === 'pray' && !m && !p.back;
      const gotHair = held && held.owner !== p.id && ['wool', 'hat', 'cap', 'scarf'].includes(held.kind);
      person(c, p, L, {
        step: p.step, moving: moved || !!p.stair, run: m === 'chase' || (p.hurry && moved), sit: benched, pray: praying && !gotHair, up: gotHair || p.boarded,
        eyes: m === 'blind' ? 'blind' : m === 'sleep' || (praying && !gotHair) ? 'closed' : gotHair || m === 'talk' || p.offered ? 'happy' : m === 'chase' ? 'wide' : 'open',
        mouth: m === 'chase' || m === 'snow' ? 'o' : gotHair || m === 'talk' || m === 'buy' ? 'smile' : m === 'sleep' ? 'o' : '',
        snow: p.snowed, white: p.snowed, blind: m === 'blind', edge: (x < 32 && p.face < 0) || (x > W - 32 && p.face > 0), nod: m === 'sleep' ? 2 + wob(v.t, 2.4) * 2 : 0, cake: p.ate && !p.offered && !held,
      }, held);
      if (m === 'sleep') word(c, 'Z', 18 + wob(v.t, 2.4) * 3, -72 - ((v.t * 9) % 16), 16, C.ink);
      const n = v.ids?.[p.id];
      if (n) {
        const top = (L.kid ? -60 : -82) - (held && ['wool', 'hat', 'cap'].includes(held.kind) ? (v.hint ? 33 : 14) : 0) + (benched ? 9 : 0) - pins.filter(([a, b]) => Math.abs(a - x) < 20 && Math.abs(b - y) < 9).length * 21;
        pins.push([x, y]);
        el(c, 0, top, 9.5, 9.5, C.red); poly(c, [[-4, top + 8], [4, top + 8], [0, top + 14]], C.red); word(c, String(n), 0, top + 0.500, 13, '#fff');
      }
    }
    c.restore();
  }
  for (const it of g.items) {
    if (it.on || it.burnt) continue;
    let [x, y, turn] = [it.x, GROUND[it.tier] - 8, 0.1];
    if (it.fly) {
      const f = it.fly;
      const k = Math.min(1, (t - f.t0) / f.long);
      const ease = 1 - (1 - k) ** 1.6;
      x = f.x0 + (it.x - f.x0) * ease;
      const a = GROUND[f.tier0] - 58;
      const b = GROUND[it.tier] - 14;
      y = a + (b - a) * (f.tier0 === it.tier ? k * k : Math.max(0, (k - 0.35) / 0.65) ** 1.5) - Math.sin(k * Math.PI) * 34;
      turn = Math.sin(k * 9) * 0.9 * Math.sign(it.x - f.x0);
      x += Math.sin(k * 12) * 3;
    }
    c.save(); c.translate(x, y); thingInAir(c, it, turn); c.restore();
  }
  for (const s of g.smells) {
    const k = (t - s.t) / 1.6;
    if (k < 0 || k > 1.25) continue;
    c.globalAlpha = Math.min(1, (1.25 - k) * 3);
    for (let i = 0; i < 4; i++) {
      const q = Math.max(0, Math.min(1, k) - i * 0.17);
      if (q <= 0) continue;
      const x = s.x + s.dir * 215 * q;
      c.save(); c.translate(x, GROUND[s.tier] - 56 + wob(v.t * 1.5 + i, 3) * 6); c.scale(s.dir * -0.9, 0.9); cake(c); c.restore();
      ln(c, Array.from({ length: 7 }, (_, j) => [x - s.dir * (14 + j * 5), GROUND[s.tier] - 56 + Math.sin(j * 1.1 + v.t * 6) * 4]), 2.4, '#d98a3d');
    }
    c.globalAlpha = 1;
  }
  for (const a of v.aim ?? []) aim(c, g, a, v);
  if (v.lit !== undefined && (v.hint || v.t - v.lit < 2.4)) for (const it of g.items) ring(c, g, it, v.hint ? (v.t - v.lit) % 2 * 0.785 : v.t - v.lit, v.hint);
  // たい焼きのにおいも、風で動く
  if (v.hint) for (const o of g.things) if (o.kind === 'stall') mark(c, o.x, GROUND[o.tier] - 15, 20 + Math.sin(v.t * 5) * 2.5, true);
  for (const w of v.gusts ?? []) gust(c, w, v.t);
  if (v.cursor) cursor(c, v.cursor);
  const taken = [];
  for (const p of v.pops ?? []) bubble(c, p, g, v, taken);
}
const things = {
  stall(c, o, g, v) {
    const y = GROUND[o.tier] - 2;
    box(c, o.x - 34, y - 88, 5, 88, C.wood); box(c, o.x + 29, y - 88, 5, 88, C.wood);
    c.fillStyle = C.red; c.fillRect(o.x - 44, y - 104, 88, 24);
    for (let i = 0; i < 6; i++) el(c, o.x - 36.7 + i * 14.7, y - 80, 7.4, 6, i % 2 ? '#fff' : C.red);
    word(c, 'たい焼き', o.x, y - 92, 16, '#fff');
  },
  front(c, o, g, v) {
    const y = GROUND[o.tier] - 2;
    box(c, o.x - 40, y - 22, 80, 22, '#c98a55', 2); box(c, o.x - 42, y - 25, 84, 5, C.wood);
    for (const d of [-26, -8, 10, 28]) { c.save(); c.translate(o.x + d, y - 11); c.scale(0.8, 0.8); cake(c); c.restore(); }
    c.globalAlpha = 0.8;
    for (const d of [-30, 32]) ln(c, Array.from({ length: 6 }, (_, j) => [o.x + d + Math.sin(j + v.t * 3) * 3, y - 28 - j * 6]), 2.4, '#fff');
    c.globalAlpha = 1;
  },
  bell(c, o, g, v) {
    const y = GROUND[o.tier] - 3;
    const a = o.at !== undefined && g.t - o.at < 3 ? Math.sin(v.t * 13) * 0.35 * (1 - (g.t - o.at) / 3) : 0;
    for (const d of [-24, 20]) box(c, o.x + d, y - 84, 5, 84, C.wood);
    poly(c, [[o.x - 36, y - 82], [o.x, y - 102], [o.x + 36, y - 82]], C.dark); poly(c, [[o.x - 26, y - 90], [o.x, y - 105], [o.x + 26, y - 90], [o.x + 8, y - 93], [o.x - 6, y - 89]], '#fff');
    c.save(); c.translate(o.x, y - 82); c.rotate(a);
    c.fillStyle = C.gold; c.beginPath(); c.moveTo(-9, 6); c.quadraticCurveTo(0, -2, 9, 6); c.lineTo(14, 38); c.lineTo(-14, 38); c.fill(); el(c, 0, 41, 4, 4, C.ink);
    c.restore();
    if (o.at !== undefined && g.t - o.at < 1.6) word(c, 'カラン、コロン', Math.max(60, o.x), y - 116, 17, C.ink);
  },
  pine(c, o, g) {
    const y = GROUND[o.tier] - 3;
    box(c, o.x - 5, y - 46, 10, 46, '#7a4426');
    for (const [d, w] of [[-34, 40], [-62, 32], [-86, 22]]) { poly(c, [[o.x - w, y + d], [o.x, y + d - 38], [o.x + w, y + d]], C.dark); if (!o.used) poly(c, [[o.x - w * 0.92, y + d - 4], [o.x, y + d - 42], [o.x + w * 0.92, y + d - 4], [o.x + w * 0.35, y + d - 10], [o.x - w * 0.2, y + d - 3]], '#fff'); }
    const f = o.at !== undefined ? g.t - o.at : 9;
    if (f < 0.6) for (let i = 0; i < 9; i++) el(c, o.x - 28 + i * 7, y - 100 + f * f * 280 + (i % 3) * 14, 9, 8, '#fff');
    if (o.used && f > 0.5) el(c, o.x, y + 1, 36, 8, '#fff');
  },
  fire(c, o, g, v) {
    const y = GROUND[o.tier] - 2;
    const big = o.at !== undefined && g.t - o.at < 2 ? 1.6 : 1;
    for (const [w, h, f] of [[17, 40, C.red], [11, 28, '#f3862e'], [6, 16, '#ffe07a']]) { const q = wob(v.t + w, 9) * 4; c.fillStyle = f; c.beginPath(); c.moveTo(o.x - w * big, y - 5); c.quadraticCurveTo(o.x - w * big, y - h * 0.6 * big, o.x + q, y - h * big - 5); c.quadraticCurveTo(o.x + w * big, y - h * 0.5 * big, o.x + w * big, y - 5); c.fill(); }
    ln(c, [[o.x - 20, y - 2], [o.x + 20, y - 8]], 7, '#7a4426'); ln(c, [[o.x + 20, y - 2], [o.x - 20, y - 8]], 7, C.wood);
  },
  bus(c, o, g) {
    const y = GROUND[o.tier] + 10;
    if (g.stage.id) { ln(c, [[366, y - 8], [366, y - 104]], 4, C.ink); el(c, 366, y - 108, 14, 14, C.red); word(c, 'バス', 366, y - 108, 11, '#fff'); }
    const gone = o.left === undefined ? 0 : (g.t - o.left) ** 2 * 60;
    if (gone > 700) return;
    const x = o.x - 46 + gone;
    box(c, x - 26, y - 84, 122, 76, '#fff', 10); box(c, x - 26, y - 44, 122, 22, C.red);
    for (const d of [-18, 8, 34]) box(c, x + d, y - 74, 21, 24, '#2f4550', 3);
    box(c, x + 61, y - 74, 30, 60, '#2f4550', 3);
    for (const d of [2, 70]) { el(c, x + d, y - 6, 12, 12, C.ink); el(c, x + d, y - 6, 5, 5, '#b7c3c8'); }
    for (const [i, p] of g.people.filter((q) => q.boarded).entries()) { c.save(); c.beginPath(); c.rect(x - 18 + i * 26, y - 74, 21, 24); c.clip(); el(c, x - 7.5 + i * 26, y - 58, 9, 9, C.skin); el(c, x - 7.5 + i * 26, y - 66, 10, 5, '#3a2a2a'); void p; c.restore(); }
  },
};
/** 風の届く所と、その風で動く物 */
function aim(c, g, a, v) {
  const y = GROUND[a.tier];
  const [x0, x1] = [a.x - a.dir * 22, a.x + a.dir * GUST];
  c.globalAlpha = 0.38;
  box(c, Math.min(x0, x1), y - 104, Math.abs(x1 - x0), 104, '#fff', 12);
  c.globalAlpha = 1;
  for (const d of [-60, -36]) { ln(c, [[a.x, y + d], [x1 - a.dir * 8, y + d]], 3, C.ink); ln(c, [[x1 - a.dir * 18, y + d - 7], [x1 - a.dir * 8, y + d], [x1 - a.dir * 18, y + d + 7]], 3, C.ink); }
  const hit = reach(g, a.tier, a.x, a.dir);
  const ring = (x, yy, r) => { c.lineWidth = 7; c.strokeStyle = C.ink; c.beginPath(); c.arc(x, yy, r, 0, 7); c.stroke(); c.lineWidth = 4; c.strokeStyle = C.gold; c.stroke(); };
  const beat = Math.sin(v.t * 9) * 1.5;
  for (const it of hit.items) {
    const p = it.on ? g.people.find((q) => q.id === it.on) : null;
    const k = p && LOOKS[p.look].kid ? 0.74 : 1;
    if (!p) ring(it.x, y - 10, 19 + beat);
    else if (['hat', 'cap', 'wool'].includes(it.kind)) ring(p.x, y - 72 * k, 19 + beat);
    else if (it.kind === 'scarf') ring(p.x, y - 40 * k, 18 + beat);
    else ring(p.x + p.face * 20 * k, y - 36 * k, 18 + beat);
  }
  // はなす前に、どこへ飛んで落ちるかが見える
  for (const it of hit.items) {
    const x = it.on ? g.people.find((q) => q.id === it.on).x : it.x;
    const to = landing(it.kind, x, a.tier, a.dir);
    const [y1, y2] = [y - (it.on ? 62 : 14), GROUND[to.tier] - 14];
    c.setLineDash([1, 9]);
    for (const [col, w] of [[C.ink, 7], [C.gold, 4]]) { c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.beginPath(); c.moveTo(x + a.dir * 20, y1); c.quadraticCurveTo(to.x, y1 - 30, to.x, y2 - 12); c.stroke(); }
    c.setLineDash([]);
    c.save(); c.globalAlpha = 0.62; c.translate(to.x, y2); thingInAir(c, it, 0.1); c.restore();
  }
  for (const o of hit.things) ring(o.x, y - (o.kind === 'stall' ? 12 : 62), 26 + beat);
}
function gust(c, w, now) {
  const k = (now - w.at) / 0.75;
  if (k < 0 || k > 1) return;
  const y = GROUND[w.tier] - 46;
  c.globalAlpha = Math.min(1, (1 - k) * 2.2);
  for (const [i, d] of [-26, -10, 7, 22].entries()) {
    const a = Math.max(0, k * 1.5 - 0.45 - i * 0.04);
    const b = Math.min(1, k * 1.7 - i * 0.04);
    if (b <= a) continue;
    const pts = [];
    for (let q = a; q <= b + 0.001; q += 0.04) {
      const curl = Math.max(0, q - 0.82) / 0.18;
      const px = -18 + q * 138;
      pts.push([w.x + w.dir * (px - curl * 10), y + d + Math.sin(q * 7 + i) * 4 - Math.sin(curl * Math.PI) * 9]);
    }
    ln(c, pts, 7, '#fff'); ln(c, pts, 3, C.ink);
  }
  c.globalAlpha = 1;
}
/** 風で動く物のしるし。朝のはじめと、風がなににも当たらなかったときに出る。 */
function ring(c, g, it, age, hint) {
  const p = it.on && g.people.find((q) => q.id === it.on);
  if (it.fly || it.burnt || p?.gone || p?.stair || p?.boarded) return;
  const paper = it.kind === 'paper' || it.kind === 'news';
  const kid = p && LOOKS[p.look]?.kid;
  const x = p ? p.x + (paper ? p.face * 15 : 0) : it.x;
  const y = GROUND[p ? p.tier : it.tier] - (!p ? 10 : paper ? 42 : it.kind === 'scarf' ? 42 : kid ? 58 : 76);
  const r = 17 + Math.sin(age * 8) * 2.5;
  c.save(); c.globalAlpha = Math.min(1, (2.4 - age) * 3);
  mark(c, x, y, r, hint);
  c.restore();
}
function mark(c, x, y, r, hint) {
  for (const [col, w] of [[C.ink, 8], [C.gold, 4]]) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.stroke(); }
  // 左右の矢: なでると、どちらへも飛ぶ
  if (hint) for (const d of [-1, 1]) for (const [col, w] of [[C.ink, 8], [C.gold, 4]]) ln(c, [[x + d * (r + 8), y - 8], [x + d * (r + 16), y], [x + d * (r + 8), y + 8]], w, col);
}
function cursor(c, u) {
  const y = GROUND[u.tier] - 40;
  c.setLineDash([5, 5]); c.strokeStyle = C.ink; c.lineWidth = 2.5; c.strokeRect(u.x - 14, y - 34, 28, 74); c.setLineDash([]);
}
/** ふきだし。先に出ているものとは重ならないように、上へよける */
function bubble(c, p, g, v, taken) {
  const age = v.t - p.at;
  if (age > p.long || age < 0) return;
  const q = g.people.find((z) => z.id === p.id);
  if (!q || q.gone) return;
  const y0 = q.stair ? GROUND[q.stair.from] + (GROUND[q.stair.to] - GROUND[q.stair.from]) * q.stair.k : GROUND[q.tier];
  const x0 = q.stair ? stairX(Math.min(q.stair.from, q.stair.to)) : q.x;
  c.font = `400 16px ${FONT}`;
  const w = c.measureText(p.text).width + 18;
  const x = Math.max(w / 2 + 4, Math.min(W - w / 2 - 4, x0));
  let y = y0 - (LOOKS[q.look]?.kid || q.dog ? 98 : 112);
  for (let i = 0; i < taken.length; i++) if (Math.abs(taken[i][0] - x) < (taken[i][2] + w) / 2 + 3 && Math.abs(taken[i][1] - y) < 31) { y = taken[i][1] - 31; i = -1; }
  taken.push([x, y, w]);
  const s = Math.min(1, age * 9);
  c.save(); c.translate(x, y); c.scale(s, s);
  box(c, -w / 2, -14, w, 28, C.ink, 14); poly(c, [[x0 - x - 6, 12], [x0 - x + 6, 12], [x0 - x, 21]], C.ink);
  word(c, p.text, 0, 1, 16, '#fff');
  c.restore();
}
export { word };
