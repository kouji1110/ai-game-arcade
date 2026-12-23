/*
 * 島を、小さくたたんでしまう・ひらく。
 * 1万年を計算しなおすと数十秒かかり、機械によって小数のはしも変わるので、結果のほうを残す:
 * いま生きている子、名前のある種の見本、その先祖ぜんぶ（子どもは、親とちがう所だけを書く）、数の移りかわり、年表。
 * 島1つで、だいたい50KB。そのままの形だと 2MB をこえる。
 */
import { FORMS, reader, writer } from './bits.js';
import { boxOf, thickOf, toneOf } from './genome.js';
import { mended } from './names.js';
import { PER } from './sim.js';
import { HOMES } from './world.js';

const ENDS = ['ue', 'tabe', 'toshi', 'samusa', 'jiko', 'tori'];
const TYPES = ['start', 'end', 'event', 'land', 'find', 'kind', 'lost', 'none', 'arrive', 'after'];
const ten = (v) => Math.round(v * 10);
const milli = (v) => Math.round(v * 1000);
/** 動かしかたの数字の、はばと幅のはじまり（tidy が収める範囲）。 */
const GAIT = [[10, 0], [10, 0], [10, -450], [11, -800]];
/** 記録の形ごとの、子の番号のビット数。 */
const SEAT = { 1: 12, 2: 18 };
const dye = (a, b) => a.h === b.h && a.s === b.s && a.l === b.l;

/** 親の線を、ずらしただけの線か。 */
function shifted(s, all, i) {
  const [x0, y0] = s.pts[0];
  for (const j of [i, ...all.keys()]) {
    const q = all[j];
    if (!q || q.pts.length !== s.pts.length) continue;
    const [dx, dy] = [ten(x0) - ten(q.pts[0][0]), ten(y0) - ten(q.pts[0][1])];
    if (s.pts.every((p, k) => ten(p[0]) - ten(q.pts[k][0]) === dx && ten(p[1]) - ten(q.pts[k][1]) === dy)) return { j, dx, dy };
  }
  return null;
}
function writeBody(w, c, mom) {
  w.put(c.strokes.length - 1, 4);
  c.strokes.forEach((s, i) => {
    const like = mom && shifted(s, mom.strokes, i);
    const from = mom && mom.strokes[like ? like.j : i];
    if (mom) w.bit(!!like);
    if (like) {
      w.put(like.j, 4);
      w.signed(like.dx, 3);
      w.signed(like.dy, 3);
    } else {
      const [a, b] = [s.pts[0], s.pts[s.pts.length - 1]];
      const ring = s.pts.length > 3 && ten(a[0]) === ten(b[0]) && ten(a[1]) === ten(b[1]);
      const pts = ring ? s.pts.slice(0, -1) : s.pts;
      w.bit(ring);
      w.put(pts.length, 6);
      for (const [x, y] of pts) {
        w.put(ten(x) + 2048, 12);
        w.put(-ten(y), 12);
      }
    }
    if (from) w.bit(dye(s, from));
    if (!from || !dye(s, from)) {
      w.put((s.h / 360) * 511, 9);
      w.put(s.s * 127, 7);
      w.put(s.l * 127, 7);
    }
    if (from) w.bit(s.w === from.w);
    if (!from || s.w !== from.w) w.put((s.w ?? 0) * 100, 9);
  });
  const same = mom && mom.gait.length === c.gait.length;
  if (mom) w.bit(same);
  if (!same) w.put((c.gait.length - 1) / PER, 5);
  c.gait.forEach((v, i) => {
    if (same) {
      w.bit(v === mom.gait[i]);
      if (v === mom.gait[i]) return;
    }
    const [bits, low] = i ? GAIT[(i - 1) % PER] : [12, 0];
    w.put(milli(v) - low, bits);
  });
}
function readBody(r, mom) {
  const strokes = Array.from({ length: r.put(4) + 1 }, (_, i) => {
    let [pts, from] = [null, mom && mom.strokes[i]];
    if (mom && r.bit()) {
      from = mom.strokes[r.put(4)];
      const [dx, dy] = [r.signed(3), r.signed(3)];
      pts = from.pts.map(([x, y]) => [(ten(x) + dx) / 10, (ten(y) + dy) / 10]);
    } else {
      const ring = r.bit();
      pts = Array.from({ length: r.put(6) }, () => [(r.put(12) - 2048) / 10, (0 - r.put(12)) / 10]);
      if (ring) pts.push(pts[0].slice());
    }
    const s = from && r.bit() ? { h: from.h, s: from.s, l: from.l } : { h: (r.put(9) / 511) * 360, s: r.put(7) / 127, l: r.put(7) / 127 };
    const wide = from && r.bit() ? from.w : r.put(9) / 100;
    return { ...s, ...(wide && { w: wide }), pts };
  });
  const same = mom && r.bit();
  const n = same ? mom.gait.length : 1 + r.put(5) * PER;
  const gait = Array.from({ length: n }, (_, i) => {
    if (same && r.bit()) return mom.gait[i];
    const [bits, low] = i ? GAIT[(i - 1) % PER] : [12, 0];
    return (r.put(bits) + low) / 1000;
  });
  return { strokes, gait };
}

/** 残す子: いまの子と、種の見本と、その先祖。 */
export function needed(kinds, folk, book) {
  const need = new Set();
  const up = (id) => {
    for (let q = book.get(id); q && !need.has(q.id); q = book.get(q.mom)) need.add(q.id);
  };
  for (const c of folk) up(c.id);
  for (const k of kinds) if (k.type && (k.known || k.alive)) up(k.type.id);
  return need;
}

/** isl: { name, gen, goal, kinds, folk, book, history, lines, … }。JSON にできる、小さいものを返す。 */
export function pack(isl) {
  const w = writer(FORMS.disk);
  const folk = [...isl.folk.values()].filter((c) => isl.book.has(c.id));
  const need = needed(isl.kinds, folk, isl.book);
  const all = [...need].sort((a, b) => a - b).map((id) => isl.book.get(id));
  w.num(all.length, 6);
  let last = { id: 0, gen: 0 };
  for (const c of all) {
    const mom = c.mom && need.has(c.mom) ? isl.book.get(c.mom) : null;
    w.num(c.id - last.id, 3);
    w.num(c.gen - last.gen, 1);
    w.num(mom ? c.id - mom.id : 0, 6);
    if (mom) w.bit(c.kind === mom.kind);
    if (!mom || c.kind !== mom.kind) w.num(c.kind, 6);
    if (mom) w.bit(c.home === mom.home);
    if (!mom || c.home !== mom.home) w.put(HOMES.indexOf(c.home), 3);
    if (!mom) w.bit(c.face);
    w.bit(c.fang > 0);
    if (c.fang > 0) w.put(c.fang * 127, 7);
    w.put((c.v || 0) * 200, 10);
    w.put((c.mass || 0) * 20, 12);
    writeBody(w, c, mom);
    last = c;
  }
  const at = new Map(all.map((c, i) => [c.id, i]));
  // 何万年もつづいた島は、残す子が 4096 をこえる。そのときだけ、番号の幅を広げた、新しい形（v: 2）で書く
  const v = all.length > 2 ** SEAT[1] ? 2 : 1;
  w.num(folk.length, 6);
  for (const c of folk) {
    w.put(at.get(c.id), SEAT[v]);
    w.num(c.age, 3);
    w.put(c.e * 90, 8);
    w.num(c.ate || 0, 1);
    w.put(c.fang * 127, 7);
    w.put(c.v * 200, 10);
    w.put(c.reach, 10);
    w.put(c.loft * 127, 7);
  }
  w.num(isl.kinds.length, 6);
  for (const k of isl.kinds) {
    w.num(k.from === null ? 0 : k.id - k.from, 4);
    w.num(k.born, 6);
    const full = k.known || k.alive > 0;
    w.bit(full);
    if (!full) {
      w.num(k.died === null ? 0 : k.died + 1, 6);
      continue;
    }
    w.num(k.died === null ? 0 : k.died + 1, 4);
    w.bit(k.known);
    w.num(k.known ? k.found : 0, 6);
    w.num(k.alive, 3);
    w.num(k.peak, 6);
    w.put(HOMES.indexOf(k.home), 3);
    w.num(k.type ? at.get(k.type.id) + 1 : 0, 6);
    for (const e of ENDS) w.num(k.ends[e], 4);
  }
  w.num(isl.history.length, 6);
  for (const h of isl.history) {
    let id = 0;
    for (const [key, n] of Object.entries(h.by)) {
      w.bit(1);
      w.num(Number(key) - id, 4);
      w.put(n, 7);
      id = Number(key);
    }
    w.bit(0);
  }
  return {
    v, b: w.end(), name: isl.name, gen: isl.gen, goal: isl.goal, used: isl.used, asked: isl.asked, births: isl.births, kills: isl.kills, isle: isl.isle, finds: isl.finds, more: isl.more,
    start: isl.history[0]?.gen ?? 0,
    names: Object.fromEntries(isl.kinds.filter((k) => k.name).map((k) => [k.id, k.name])),
    lines: isl.lines.map((l) => [l.gen, TYPES.indexOf(l.type), l.text, l.big ? 1 : 0, l.id ?? 0, l.kind ?? -1, l.event ?? l.find ?? 0]),
  };
}

export function unpack(d) {
  if (!SEAT[d?.v]) throw new Error('form');
  const r = reader(FORMS.disk, d.b);
  const all = [];
  const book = new Map();
  let last = { id: 0, gen: 0 };
  for (let i = r.num(6); i > 0; i--) {
    const c = { id: last.id + r.num(3), gen: last.gen + r.num(1) };
    const back = r.num(6);
    const mom = back ? book.get(c.id - back) : null;
    c.mom = mom ? mom.id : null;
    c.kind = mom && r.bit() ? mom.kind : r.num(6);
    c.home = mom && r.bit() ? mom.home : HOMES[r.put(3)];
    c.face = mom ? mom.face : !!r.bit();
    c.fang = r.bit() ? r.put(7) / 127 : 0;
    c.v = r.put(10) / 200;
    c.mass = r.put(12) / 20;
    Object.assign(c, readBody(r, mom));
    const box = boxOf(c.strokes);
    Object.assign(c, { w: box.w, h: box.h, tone: toneOf(c.strokes), thick: thickOf(c.strokes), reach: 0, loft: 0 });
    all.push(c);
    book.set(c.id, c);
    last = c;
  }
  const folk = Array.from({ length: r.num(6) }, () => {
    const c = { ...all[r.put(SEAT[d.v])] };
    Object.assign(c, { age: r.num(3), e: r.put(8) / 90 });
    const ate = r.num(1);
    if (ate) c.ate = ate;
    const fang = r.put(7) / 127;
    return Object.assign(c, { fang: fang > 0 ? fang : 0, v: r.put(10) / 200, reach: r.put(10), loft: r.put(7) / 127, joints: (c.gait.length - 1) / PER });
  });
  const kinds = [];
  for (let id = 0, n = r.num(6); id < n; id++) {
    const back = r.num(4);
    const from = back ? id - back : null;
    const k = { id, from, root: from === null ? id : kinds[from].root, born: r.num(6), died: null, known: false, alive: 0, peak: 0, type: null, home: 'hara', ends: Object.fromEntries(ENDS.map((e) => [e, 0])), homes: {} };
    const full = r.bit();
    const died = r.num(full ? 4 : 6);
    k.died = died ? died - 1 : null;
    if (full) {
      k.known = !!r.bit();
      k.found = r.num(6);
      k.alive = r.num(3);
      k.peak = r.num(6);
      k.home = HOMES[r.put(3)];
      const at = r.num(6);
      k.type = at ? all[at - 1] : null;
      for (const e of ENDS) k.ends[e] = r.num(4);
    }
    if (d.names[id]) k.name = mended(d.names[id]);
    kinds.push(k);
  }
  const history = Array.from({ length: r.num(6) }, (_, i) => {
    const by = {};
    let [id, n] = [0, 0];
    while (r.bit()) {
      id += r.num(4);
      n += by[id] = r.put(7);
    }
    return { gen: d.start + i, n, by };
  });
  const lines = d.lines.map(([gen, type, text, big, id, kind, what]) => ({ gen, type: TYPES[type], text: mended(text), ...(big && { big: true }), ...(id && { id }), ...(kind >= 0 && { kind }), ...(TYPES[type] === 'event' && { event: what }), ...(TYPES[type] === 'find' && { find: what }) }));
  const { name, gen, goal, used, asked, births, kills, isle, finds, more } = d;
  return { name, gen, goal, used, asked, births, kills, isle, finds, more, kinds, history, lines, book, folk: new Map(folk.map((c) => [c.id, c])) };
}
/** ひらいた島を、計算のほう（engine の restore）に渡す形に。 */
export function toEngine(isl) {
  const { seed, ...more } = isl.more || {};
  return {
    v: 1, ancestor: isl.kinds[0].type || [...isl.folk.values()][0], seed: seed ?? 1,
    world: { ...more, gen: isl.gen, births: isl.births, kills: isl.kills, finds: isl.finds, isle: isl.isle, kinds: isl.kinds, history: isl.history, folk: [...isl.folk.values()], book: [...isl.book.values()], news: [], gone: [] },
  };
}
