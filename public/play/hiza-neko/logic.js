/**
 * ひざにねこがいるので: the whole room, with no screen in it. Lengths: 2 units are about a centimetre. The player sits at `SEAT` with a
 * cat on the lap and looks towards −y. Nothing has speed of its own but the robot: what is pulled moves, what lies on it rides along,
 * unless the cloth is pulled away faster than `SLIP`. The cat feels everything (`stir`, 0 asleep … 1 awake).
 */
export const W = 360;
export const H = 560;
export const SEAT = { x: 180, y: 482 };
export const LAP = { x: 180, y: 446, r: 36 };
/** An arm reaches so far without moving the lap, and so far when one leans. */
export const ARM = 150;
export const LEAN = 194;
/** Faster than this a cloth slips away from under what stands on it. */
export const SLIP = 430;
/** The most weight an arm can pull. */
export const HOLD = 3;
/** So near is 「取れた」. */
export const GOT = 106;
const DT = 1 / 60;

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

/** What things are like. r: how much room it takes on the floor; w, h: a flat thing one can put others on; m: weight. */
export const KINDS = {
  mikan: { r: 11, m: 0.1 },
  remote: { r: 11, m: 0.15 },
  phone: { r: 12, m: 0.25 },
  tea: { r: 12, m: 0.3, water: true },
  can: { r: 12, m: 0.1, loud: true },
  suzu: { r: 9, m: 0.05, loud: true },
  hon: { r: 15, m: 0.4 },
  zukan: { r: 24, m: 4 },
  kan: { r: 18, m: 0.5, loud: true },
  kabin: { r: 14, m: 0.9, tall: true },
  hako: { r: 24, m: 0.7 },
  switch: { r: 11, m: 0.1, button: true },
  mago: { r: 9, m: 0.1, tool: 112 },
  houki: { r: 11, m: 0.2, tool: 176 },
  robo: { r: 27, m: 1.2 },
  shinbun: { w: 92, h: 128, m: 0.25, flat: true },
  furoshiki: { w: 118, h: 118, m: 0.25, flat: true },
  rag: { w: 104, h: 168, m: 0.45, flat: true },
  zabuton: { w: 78, h: 78, m: 0.4, flat: true },
  hizakake: { w: 136, h: 112, m: 0.3, flat: true },
  neko: { r: 34, m: 1.4 },
};
/** What never moves, as circles. */
export const FIXED = { stove: { r: 30 }, pot: { r: 24 }, hibachi: { r: 28 }, daruma: { r: 20 } };

export function open(stage, light = 1) {
  const g = {
    stage, light, t: 0, stir: 0, most: 0, touches: 0, over: null, why: '', events: [],
    things: stage.things.map((q, i) => ({ a: 0, z: i, ...KINDS[q.k], ...q, id: q.id ?? q.k, water: KINDS[q.k].water ? 1 : undefined })),
    fixed: (stage.fixed ?? []).map((q) => ({ ...FIXED[q.k], ...q })),
    cords: (stage.cords ?? []).map((c) => lay(c)),
    tool: null, tip: { x: SEAT.x + 46, y: SEAT.y - 34 }, hold: null, down: false, last: null, pet: 0, petOut: 0, quiet: 0,
  };
  return g;
}
/* ---- 起きる前へ もどる ---- */
/**
 * A cat that has been put back sleeps at least this well. Measured over 339 runs lost by a careless hand (median 0.60 before the
 * last pull): from 0.3, a second try a third faster than careful and without petting still got through every one with one cat
 * (from 0.45 three in four). With the kitten, who wakes easier, one has to be careful or pet her.
 */
export const SOUND = 0.3;
/** Everything the room is at this moment, as a copy of its own (the stage never changes and is shared). */
export function snapshot(g) {
  const { stage, ...rest } = g;
  return { stage, ...structuredClone(rest) };
}
/** Worth going back to: the robot stands still (or it would run straight on into the lap) and the tea is still in its cup. */
const calm = (s) => s.things.every((q) => !q.on && !(q.id === s.stage.want && q.water !== undefined && q.water < 0.8));
/**
 * `shots` were taken before each touch, oldest first. Gives the room back as it was before the last touch worth going back to,
 * no finger on it and the cat asleep again, and how many of the shots still lie before that moment.
 */
export function rewind(shots) {
  let i = shots.length - 1;
  while (i > 0 && !calm(shots[i])) i--;
  const g = snapshot(shots[i]);
  Object.assign(g, { over: null, why: '', events: [], down: false, hold: null, ending: undefined, petting: undefined, pet: 0, stir: Math.min(g.stir, SOUND) });
  // The hand (and the stick in it) is back at the lap: it lay on the bell it had just rung.
  g.tip = { x: SEAT.x + 46, y: SEAT.y - 34 };
  return { g, left: i };
}
export const find = (g, id) => g.things.find((q) => q.id === id);
const goalOf = (g) => find(g, g.stage.want);
export const reach = (g) => (g.tool ? find(g, g.tool).tool : 0);

/** A cord lies through the points given, in pieces of about 9. */
function lay(c) {
  const pts = [];
  for (let i = 1; i < c.path.length; i++) {
    const [ax, ay] = c.path[i - 1];
    const [bx, by] = c.path[i];
    const n = Math.max(1, Math.round(Math.hypot(bx - ax, by - ay) / 9));
    for (let k = i === 1 ? 0 : 1; k <= n; k++) pts.push({ x: ax + ((bx - ax) * k) / n, y: ay + ((by - ay) * k) / n });
  }
  return { to: c.to, pts, len: pts.slice(1).map((p, i) => dist(p, pts[i])) };
}

/** Is a point on a flat thing? */
export function inside(q, p, more = 0) {
  if (!q.flat) return dist(q, p) <= q.r + more;
  const c = Math.cos(-q.a);
  const s = Math.sin(-q.a);
  const x = (p.x - q.x) * c - (p.y - q.y) * s;
  const y = (p.x - q.x) * s + (p.y - q.y) * c;
  return Math.abs(x) <= q.w / 2 + more && Math.abs(y) <= q.h / 2 + more;
}
const carries = (q) => q.flat || q.k === 'robo';
/** Everything that lies on a thing, and on what lies on it. */
function ridersOf(g, q) {
  return carries(q) ? g.things.filter((o) => o !== q && o.z > q.z && o.id !== g.tool && inside(q, o, q.flat ? -2 : -8)) : [];
}
export const loadOf = (g, q) => q.m + ridersOf(g, q).reduce((s, o) => s + o.m, 0);

function wake(g, by, why) {
  if (g.over) return;
  g.stir += by * g.light;
  // What woke her a little just now, and what woke her most.
  if (by > 0) g.by = why;
  if (g.stir > g.most) {
    g.most = Math.min(1, g.stir);
    if (by > 0) g.mostBy = why;
  }
  if (g.stir >= 1) {
    g.stir = 1;
    g.over = 'awake';
    g.why = why;
  }
}
function noise(g, q, by, name) {
  if ((q.quietUntil ?? 0) > g.t) return;
  q.quietUntil = g.t + 0.45;
  g.events.push({ kind: name, x: q.x, y: q.y });
  wake(g, by, name);
}
function fail(g, over, why, q) {
  if (g.over) return;
  g.over = over;
  g.why = why;
  g.events.push({ kind: why, x: q.x, y: q.y });
}

/** Moves one thing by so much; walls, furniture, the lap and other things are in its way. Returns how far it really went. */
function put(g, q, dx, dy, by = null, deep = 0) {
  const from = { x: q.x, y: q.y };
  q.x += dx;
  q.y += dy;
  if (q.flat) {
    q.x = clamp(q.x, 10, W - 10);
    q.y = clamp(q.y, 10, H + 20);
    return dist(q, from);
  }
  q.x = clamp(q.x, 14 + q.r, W - 14 - q.r);
  q.y = clamp(q.y, 14 + q.r, H - q.r);
  const v = Math.hypot(dx, dy) / DT;
  const walls = q.k === 'neko' ? g.fixed : g.stage.cat ? g.fixed : [...g.fixed, { ...LAP, lap: true }];
  for (const f of walls) {
    const d = dist(q, f);
    const need = q.r + f.r;
    if (d >= need || d === 0) continue;
    q.x = f.x + ((q.x - f.x) / d) * need;
    q.y = f.y + ((q.y - f.y) / d) * need;
    if (f.lap && v > 60) noise(g, q, 0.16 + q.m * 0.2, 'bump');
    if (!f.lap && q.tall && v > 14) fail(g, 'broken', 'fall', q);
    if (!f.lap && q.loud && v > 60) noise(g, q, 0.28, 'clang');
    if (!f.lap && q.k === 'neko' && v > 8) noise(g, q, 0.3, 'bump');
    q.hit = g.t;
  }
  // Things push each other, unless one lies on the other.
  if (deep < 3)
    for (const o of g.things) {
      if (o === q || o === by || o.flat || o.id === g.tool || (carries(o) && o.z < q.z) || (carries(q) && q.z < o.z && inside(q, o, -8))) continue;
      const d = dist(q, o);
      const need = q.r + o.r;
      if (d >= need || d < 1e-6) continue;
      const k = (need - d) / d;
      const heavy = o.m > HOLD || o.k === 'robo' || (q.k === 'robo' && o.m > 0.4);
      if (!heavy) put(g, o, (o.x - q.x) * k, (o.y - q.y) * k, q, deep + 1);
      const d2 = dist(q, o);
      if (d2 < need - 0.01 && d2 > 0) {
        q.x = o.x + ((q.x - o.x) / d2) * need;
        q.y = o.y + ((q.y - o.y) / d2) * need;
      }
      if (o.loud && v > 24) noise(g, o, 0.3, o.k === 'suzu' ? 'ring' : 'clang');
      if (o.tall && v > 40) fail(g, 'broken', 'fall', o);
    }
  if (q.loud && v > 150) noise(g, q, 0.28, q.k === 'suzu' ? 'ring' : 'clang');
  return dist(q, from);
}
/** Moves a thing with everything on it. A cloth that goes too fast leaves them behind. */
function carry(g, q, dx, dy, da) {
  const on = ridersOf(g, q).sort((a, b) => a.z - b.z);
  const from = { x: q.x, y: q.y };
  const v = Math.hypot(dx, dy) / DT;
  put(g, q, dx, dy);
  q.a += da;
  const mx = q.x - from.x;
  const my = q.y - from.y;
  const c = Math.cos(da) - 1;
  const s = Math.sin(da);
  for (const o of on) {
    const rx = o.x - from.x;
    const ry = o.y - from.y;
    let ox = mx + rx * c - ry * s;
    let oy = my + rx * s + ry * c;
    const ov = Math.hypot(ox, oy) / DT;
    if (ov > SLIP && q.flat) {
      ox *= 0.05;
      oy *= 0.05;
      o.slid = g.t;
    } else {
      o.a += da;
      if (o.water !== undefined && ov > 105) {
        o.water = Math.max(0, o.water - (ov - 105) * DT * 0.02);
        if ((o.wet ?? -1) < g.t - 0.25) {
          o.wet = g.t;
          g.events.push({ kind: 'splash', x: o.x, y: o.y });
        }
      }
      if (o.tall && ov > 130) fail(g, 'broken', 'fall', o);
      if (o.k === 'neko') wake(g, Math.max(0, ov - 26) * DT * 0.02, 'fast');
    }
    put(g, o, ox, oy, q);
  }
  // Its edge pushes what stands before it: nothing gets onto a cloth that way.
  if (q.flat && v > 1)
    for (const o of g.things) {
      if (o.flat || o.z < q.z || on.includes(o) || o.id === g.tool || !inside(q, o, -2)) continue;
      if (o.m > HOLD || o.k === 'robo') continue;
      if (o.loud && v > 24) noise(g, o, 0.3, o.k === 'suzu' ? 'ring' : 'clang');
      for (let i = 0; i < 6 && inside(q, o, -2); i++) put(g, o, mx * 0.6 + (mx ? Math.sign(mx) * 0.4 : 0), my * 0.6 + (my ? Math.sign(my) * 0.4 : 0), q);
    }
  return v;
}

/** How far p is from a stick that lies on the floor (as draw.js shows it: from 34 beyond its middle down to the handle). */
function offStick(q, p) {
  const [ux, uy] = [-Math.sin(q.a), Math.cos(q.a)];
  const t = clamp((p.x - q.x) * ux + (p.y - q.y) * uy, -36, (q.tool + 22) * 0.8 - 34);
  return Math.hypot(p.x - q.x - ux * t, p.y - q.y - uy * t);
}
const off = (q, p) => (q.tool ? offStick(q, p) : dist(q, p));
/** What a finger at p would take: small things first (from the top), then a cord, then the cloth on top. */
export function under(g, p) {
  const small = g.things.filter((q) => !q.flat && q.id !== g.tool && q.k !== 'neko' && off(q, p) < q.r + 9).sort((a, b) => off(a, p) / a.r - off(b, p) / b.r || b.z - a.z);
  const top = small.filter((q) => q.k !== 'robo')[0] ?? small[0];
  if (top) return { thing: top };
  let best = null;
  g.cords.forEach((c, i) => c.pts.forEach((n, k) => {
    const d = dist(n, p);
    if (d < 16 && (!best || d < best.d)) best = { cord: i, node: k, d };
  }));
  if (best) return best;
  const flat = g.things.filter((q) => q.flat && inside(q, p, 4)).sort((a, b) => b.z - a.z)[0];
  return flat ? { thing: flat } : {};
}
/** Where the end of the arm (or of what it holds) comes to when the finger is at p. */
export function tipFor(g, p) {
  const far = LEAN + reach(g);
  const d = dist(SEAT, p);
  const k = d > far ? far / d : 1;
  return { x: SEAT.x + (p.x - SEAT.x) * k, y: SEAT.y + (p.y - SEAT.y) * k, short: d > far + 6 };
}
/** Where the cat is: on the lap, or on the blanket that is being pulled. */
export const catOf = (g) => (g.stage.cat ? find(g, 'neko') : LAP);
const onCat = (g, p) => dist(catOf(g), p) < LAP.r + 2;

/** A finger comes down. Says what it took. */
export function press(g, p) {
  if (g.over) return 'over';
  g.ending = undefined;
  g.down = true;
  g.finger = { ...p };
  g.hold = null;
  if (onCat(g, p)) {
    g.hold = { pet: true, last: { ...p } };
    return 'pet';
  }
  const t = tipFor(g, p);
  g.touches++;
  if (t.short) {
    g.tip = { x: t.x, y: t.y };
    g.hold = { short: true };
    return 'short';
  }
  g.tip = { x: t.x, y: t.y };
  const u = under(g, p);
  if (u.thing) {
    const q = u.thing;
    if (q.button) {
      const r = g.things.find((o) => o.k === 'robo');
      if (r) {
        r.on = !r.on;
        g.events.push({ kind: r.on ? 'robo-on' : 'robo-off', x: r.x, y: r.y });
      }
      g.hold = { pressed: true };
      return 'button';
    }
    // The robot stops and starts when its top is pressed.
    if (q.k === 'robo') {
      q.on = !q.on;
      g.events.push({ kind: q.on ? 'robo-on' : 'robo-off', x: q.x, y: q.y });
      g.hold = { pressed: true };
      return 'button';
    }
    if (q.tool && dist(SEAT, p) <= LEAN + 8) {
      if (g.tool) {
        const old = find(g, g.tool);
        old.x = clamp(SEAT.x - 96, 30, W - 30);
        old.y = SEAT.y + 14;
      }
      g.tool = q.id;
      g.hold = { pressed: true };
      g.events.push({ kind: 'take', x: q.x, y: q.y });
      return 'tool';
    }
    const c = Math.cos(-q.a);
    const s = Math.sin(-q.a);
    const dx = p.x - q.x;
    const dy = p.y - q.y;
    g.hold = { id: q.id, gx: dx * c - dy * s, gy: dx * s + dy * c };
    return q.flat ? 'cloth' : 'thing';
  }
  if (u.cord !== undefined) {
    g.hold = { cord: u.cord, node: u.node };
    return 'cord';
  }
  g.hold = { floor: true };
  return 'floor';
}
export const move = (g, p) => {
  if (g.down) g.finger = { ...p };
};
/** The finger goes up. A quick flick is over before the arm is there: the arm still finishes it. */
export function lift(g) {
  const h = g.hold;
  if (g.down && !g.over && h && !h.pet && !h.pressed && !h.short && g.ending === undefined) {
    const to = tipFor(g, g.finger);
    if (dist(to, g.tip) > 4) {
      g.ending = g.t;
      return;
    }
  }
  g.down = false;
  g.hold = null;
  g.ending = undefined;
}

function pullCord(g, h, to) {
  const c = g.cords[h.cord];
  const q = find(g, c.to);
  const last = c.pts.length - 1; // the end tied to the thing
  c.pts[h.node].x = to.x;
  c.pts[h.node].y = to.y;
  const out = (p) => {
    for (const f of [...g.fixed, LAP]) {
      const d = dist(p, f);
      if (d < f.r + 2 && d > 0) {
        p.x = f.x + ((p.x - f.x) / d) * (f.r + 2);
        p.y = f.y + ((p.y - f.y) / d) * (f.r + 2);
      }
    }
    p.x = clamp(p.x, 14, W - 14);
    p.y = clamp(p.y, 14, H);
  };
  const before = { x: q.x, y: q.y };
  for (let it = 0; it < 30; it++) {
    const pair = (i, j, fixed) => {
      const a = c.pts[i];
      const b = c.pts[j];
      const d = dist(a, b);
      const l = c.len[Math.min(i, j)];
      if (d <= l || d === 0) return;
      const k = (d - l) / d;
      const wa = fixed ? 0 : 0.5;
      a.x += (b.x - a.x) * k * wa;
      a.y += (b.y - a.y) * k * wa;
      b.x -= (b.x - a.x) * k * (fixed ? 1 : 0.5);
      b.y -= (b.y - a.y) * k * (fixed ? 1 : 0.5);
    };
    for (let i = h.node; i < last; i++) pair(i, i + 1, i === h.node);
    for (let i = h.node; i > 0; i--) pair(i, i - 1, i === h.node);
    for (let i = 0; i <= last; i++) if (i !== h.node) out(c.pts[i]);
  }
  const e = c.pts[last];
  const dx = e.x - q.x;
  const dy = e.y - q.y;
  if (Math.hypot(dx, dy) > 0.05) carry(g, q, dx, dy, 0);
  e.x = q.x;
  e.y = q.y;
  // The thing is caught: the cord stays taut and the finger's end gives way.
  let end = c.pts[last - 1];
  for (let i = last; i > h.node; i--) {
    const a = c.pts[i];
    end = c.pts[i - 1];
    const d = dist(a, end);
    const l = c.len[i - 1];
    if (d > l * 1.15) {
      end.x = a.x + ((end.x - a.x) / d) * l * 1.15;
      end.y = a.y + ((end.y - a.y) / d) * l * 1.15;
      if (i - 1 !== h.node) out(end);
    }
  }
  return dist(before, q) / DT;
}

/** The wanted thing lies where the bare hand can take it. */
export const atHand = (g) => !g.stage.cat && dist(goalOf(g), SEAT) < LEAN - 14;
/** What a held cord runs round: the furniture it touches between the hand and its thing. */
export function caught(g) {
  const h = g.hold;
  if (h?.cord === undefined) return [];
  const pts = g.cords[h.cord].pts.slice(h.node + 1, -1);
  return g.fixed.filter((f) => pts.some((p) => dist(p, f) < f.r + 5));
}

/** One sixtieth of a second. */
export function step(g) {
  if (g.over) return;
  g.t += DT;
  if (g.ending !== undefined && (g.t - g.ending > 0.2 || dist(tipFor(g, g.finger), g.tip) < 2)) lift(g);
  const h = g.hold;
  g.strain = 0;
  g.lean = 0;
  let busy = false;
  if (g.down && h?.pet) {
    // なでる: good for the cat for a few seconds, then it has had enough.
    const d = dist(h.last, g.finger);
    h.last = { ...g.finger };
    if (d > 0.4 && onCat(g, g.finger)) {
      g.pet += DT;
      g.petting = g.t;
      if (g.pet < 3.6) g.stir = Math.max(0, g.stir - 0.24 * DT);
      else wake(g, 0.35 * DT, 'pet');
      if (g.pet >= 3.6 && g.pet - DT < 3.6) g.events.push({ kind: 'enough', x: catOf(g).x, y: catOf(g).y });
    }
  } else {
    g.pet = Math.max(0, g.pet - DT * 0.6);
    if (g.down && h && !h.pressed && !h.short) {
      const to = tipFor(g, g.finger);
      let dx = to.x - g.tip.x;
      let dy = to.y - g.tip.y;
      const far = Math.hypot(dx, dy);
      const most = 1500 * DT;
      if (far > most) {
        dx *= most / far;
        dy *= most / far;
      }
      const v = Math.hypot(dx, dy) / DT;
      busy = v > 2;
      if (h.id) {
        const q = find(g, h.id);
        const load = loadOf(g, q);
        const room = q.k === 'hizakake' ? 9 : HOLD;
        if (load > room) {
          // Too heavy: the cloth goes taut and nothing moves.
          g.strain = Math.min(1, far / 40);
          if (far > 5) {
            wake(g, 0.16 * DT * g.strain, 'heavy');
            if (g.t - (h.said ?? -9) > 1.4) {
              h.said = g.t;
              g.events.push({ kind: 'heavy', x: g.tip.x, y: g.tip.y });
            }
          }
          dx = dy = 0;
        } else {
          const c = Math.cos(q.a);
          const s = Math.sin(q.a);
          const px = q.x + h.gx * c - h.gy * s;
          const py = q.y + h.gx * s + h.gy * c;
          let ex = g.tip.x + dx - px;
          let ey = g.tip.y + dy - py;
          const el = Math.hypot(ex, ey);
          if (el > most) {
            ex *= most / el;
            ey *= most / el;
          }
          let da = 0;
          if (q.flat) {
            // Towed at one point, a cloth turns after the hand.
            const rx = px - q.x;
            const ry = py - q.y;
            const I = (q.w * q.w + q.h * q.h) / 7;
            da = clamp((rx * ey - ry * ex) / (I + rx * rx + ry * ry), -0.06, 0.06);
            ex += ry * da;
            ey -= rx * da;
          }
          const slipping = Math.hypot(ex, ey) / DT > SLIP && q.flat;
          const was = { x: q.x, y: q.y };
          carry(g, q, ex, ey, da);
          const moved = dist(was, q) / DT;
          const w = slipping ? q.m : load;
          wake(g, Math.max(0, w * moved - 30) * DT * 0.009, 'jolt');
          // What is stuck behind something slips out of the hand.
          const nx = q.x + h.gx * Math.cos(q.a) - h.gy * Math.sin(q.a);
          const ny = q.y + h.gx * Math.sin(q.a) + h.gy * Math.cos(q.a);
          if (Math.hypot(g.tip.x + dx - nx, g.tip.y + dy - ny) > 34) g.hold = { floor: true };
        }
      } else if (h.cord !== undefined) {
        const moved = pullCord(g, h, { x: g.tip.x + dx, y: g.tip.y + dy });
        const q = find(g, g.cords[h.cord].to);
        wake(g, Math.max(0, loadOf(g, q) * moved - 30) * DT * 0.009, 'jolt');
      } else if (h.floor) {
        // An empty hand (or a hook) on the floor pushes what is in its way.
        const r = g.tool ? 6 : 9;
        const nx = g.tip.x + dx;
        const ny = g.tip.y + dy;
        for (const o of g.things) {
          if (o.flat || o.id === g.tool || o.k === 'robo' || o.k === 'neko' || o.m > HOLD) continue;
          const d = Math.hypot(o.x - nx, o.y - ny);
          if (d < o.r + r && d > 0) {
            const k = (o.r + r - d) / d;
            if (o.loud && v > 24) noise(g, o, 0.3, o.k === 'suzu' ? 'ring' : 'clang');
            if (o.tall && v > 40) fail(g, 'broken', 'fall', o);
            put(g, o, (o.x - nx) * k, (o.y - ny) * k);
          }
        }
      }
      g.tip.x += dx;
      g.tip.y += dy;
    }
    // Leaning out tips the lap.
    if (g.down && h && !h.pressed) {
      const d = dist(SEAT, g.tip) - reach(g);
      g.lean = clamp((d - ARM) / (LEAN - ARM), 0, 1);
      if (g.lean > 0) wake(g, 0.15 * g.lean * DT, 'lean');
    }
  }
  // The cords rest with their things.
  for (const c of g.cords) {
    const q = find(g, c.to);
    const e = c.pts[c.pts.length - 1];
    e.x = q.x;
    e.y = q.y;
  }
  for (const r of g.things) if (r.k === 'robo' && r.on) drive(g, r);
  if (!busy && !g.lean && !(g.petting > g.t - 0.3)) g.stir = Math.max(0, g.stir - 0.045 * DT);

  const goal = goalOf(g);
  if (g.over) return;
  if (g.stage.cat) {
    const s = g.stage.spot;
    if (dist(goal, s) < s.r && !g.down) g.over = 'done';
  } else if (dist(goal, SEAT) < GOT && !g.things.some((r) => r.on && ridersOf(g, r).includes(goal))) {
    if (goal.water !== undefined && goal.water < 0.5) {
      g.over = 'spilt';
      g.why = 'spilt';
    } else g.over = 'done';
  }
}
const WAYS = [[1, 0], [0, 1], [-1, 0], [0, -1]];
/** The robot goes straight on and turns to its right when something stands in its way. */
function drive(g, r) {
  const v = 62;
  const [wx, wy] = WAYS[r.way ?? 0];
  const near = dist(r, LAP);
  if (near < 170) wake(g, 0.05 * DT * (1 - near / 170), 'robo');
  const was = { x: r.x, y: r.y };
  carry(g, r, wx * v * DT, wy * v * DT, 0);
  const went = (r.x - was.x) * wx + (r.y - was.y) * wy;
  if (dist(r, LAP) <= r.r + LAP.r + 0.6 || dist(r, SEAT) < r.r + 46) {
    r.on = false;
    g.events.push({ kind: 'bump', x: r.x, y: r.y });
    wake(g, 0.55, 'robobump');
    return;
  }
  if (went < v * DT * 0.6) {
    r.way = ((r.way ?? 0) + 1) % 4;
    g.events.push({ kind: 'turn', x: r.x, y: r.y });
  }
}

/** How well the cat slept, in words, from the most it stirred. */
export function sleepOf(most) {
  return most < 0.25 ? 'ぐっすり' : most < 0.5 ? 'すやすや' : most < 0.75 ? '耳だけ起きた' : '片目だけあけた';
}
export const stirNow = (g) => (g.stir < 0.25 ? 0 : g.stir < 0.5 ? 1 : g.stir < 0.75 ? 2 : 3);
