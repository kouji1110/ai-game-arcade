/*
 * ひとりで大そうじ: the rules, without any drawing.
 *
 * A room is swept by several takes of the same person. Every take is a list of steps
 * (U R D L, or W to wait); all takes run at once from the start, one step a tick.
 *
 * Map letters:  # wall   . floor   * dust   S start
 *   1 2 3  furniture that needs that many people side by side (touching letters are one piece)
 *   o p q  the same weights, with dust under that cell
 *   a b    sliding doors, open only while someone (or a piece of furniture) is on the mat A / B
 */
export const DIRS = { U: [0, -1], R: [1, 0], D: [0, 1], L: [-1, 0], W: [0, 0] };
const WEIGHT = { 1: 1, 2: 2, 3: 3, o: 1, p: 2, q: 3 };

export function parseRoom(rows) {
  const h = rows.length;
  const w = rows[0].length;
  const at = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? '#' : rows[y][x]);
  const wall = [];
  const dust = [];
  const doors = [];
  const mats = [];
  const pieces = [];
  let start = 0;
  const seen = new Set();
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const c = at(x, y);
      const i = y * w + x;
      wall[i] = c === '#';
      if (c === 'S') start = i;
      if (c === '*' || c === 'o' || c === 'p' || c === 'q') dust.push(i);
      if (c === 'a' || c === 'b') doors.push({ cell: i, id: c });
      if (c === 'A' || c === 'B') mats.push({ cell: i, id: c.toLowerCase() });
      if (WEIGHT[c] && !seen.has(i)) {
        const weight = WEIGHT[c];
        const cells = [];
        const todo = [[x, y]];
        seen.add(i);
        while (todo.length) {
          const [cx, cy] = todo.pop();
          cells.push([cx - x, cy - y]);
          for (const [dx, dy] of [DIRS.U, DIRS.R, DIRS.D, DIRS.L]) {
            const j = (cy + dy) * w + cx + dx;
            if (WEIGHT[at(cx + dx, cy + dy)] === weight && !seen.has(j)) {
              seen.add(j);
              todo.push([cx + dx, cy + dy]);
            }
          }
        }
        pieces.push({ weight, cells, off: cells.map(([a, b]) => b * w + a), at: i });
      }
    }
  }
  return { w, h, wall, dust, doors, mats, pieces, start, doorAt: new Map(doors.map((d) => [d.cell, d.id])) };
}

export function initial(room, people) {
  const s = { people: Array(people).fill(room.start), pieces: room.pieces.map((p) => p.at), dust: new Set(room.dust) };
  s.dust.delete(room.start);
  return s;
}

/** Which doors are open for this state: a mat held down, or something standing in the doorway. */
export function openDoors(room, s) {
  const open = new Set();
  if (!room.doors.length) return open;
  const busy = new Set(s.people);
  s.pieces.forEach((p, k) => room.pieces[k].off.forEach((o) => busy.add(p + o)));
  for (const m of room.mats) if (busy.has(m.cell)) for (const d of room.doors) if (d.id === m.id) open.add(d.cell);
  for (const d of room.doors) if (busy.has(d.cell)) open.add(d.cell);
  return open;
}

/** One tick. `acts[i]` is the step of person i. Returns the new state and what happened, for the picture. */
export function step(room, s, acts) {
  const { w } = room;
  const open = openDoors(room, s);
  const shut = (c) => room.wall[c] || (room.doorAt.has(c) && !open.has(c));
  const pieces = s.pieces.slice();
  const owner = new Map();
  pieces.forEach((p, k) => room.pieces[k].off.forEach((o) => owner.set(p + o, k)));
  const d = acts.map((a) => (DIRS[a] || DIRS.W)[0] + (DIRS[a] || DIRS.W)[1] * w);
  const standing = new Set(s.people);
  const touching = s.people.map((p, i) => (d[i] ? owner.get(p + d[i]) : undefined));
  const moved = [];
  const strained = [];
  for (let k = 0; k < pieces.length; k++) {
    const by = new Map();
    s.people.forEach((p, i) => {
      if (touching[i] === k) by.set(d[i], (by.get(d[i]) || new Set()).add(p));
    });
    const strong = [...by].filter(([, cells]) => cells.size >= room.pieces[k].weight);
    if (by.size && strong.length !== 1) strained.push(k);
    if (strong.length !== 1) continue;
    const go = strong[0][0];
    const next = room.pieces[k].off.map((o) => pieces[k] + o + go);
    if (next.some((c) => shut(c) || standing.has(c) || (owner.has(c) && owner.get(c) !== k))) {
      strained.push(k);
      continue;
    }
    room.pieces[k].off.forEach((o) => owner.delete(pieces[k] + o));
    pieces[k] += go;
    next.forEach((c) => owner.set(c, k));
    moved.push(k);
  }
  const bumped = [];
  const people = s.people.map((p, i) => {
    if (!d[i]) return p;
    const to = p + d[i];
    if (shut(to) || owner.has(to)) {
      bumped.push(i);
      return p;
    }
    return to;
  });
  const dust = new Set(s.dust);
  const swept = [];
  for (const p of people) if (dust.delete(p)) swept.push(p);
  return { state: { people, pieces, dust }, moved, strained, bumped, swept };
}

/** Runs all takes from the start; a take that has ended stands still. Returns the state after each tick. */
export function run(room, takes, ticks) {
  let s = initial(room, takes.length);
  const states = [s];
  const events = [];
  for (let t = 0; t < ticks; t++) {
    const r = step(room, s, takes.map((k) => k[t] || 'W'));
    s = r.state;
    states.push(s);
    events.push(r);
  }
  return { states, events, cleanAt: states.findIndex((x) => x.dust.size === 0) };
}

/**
 * What the takes that are already printed will do next, as far as it matters to the one walking now:
 * for every self the way that is left, and when it will next lean on a piece of furniture (`cell` from `from`).
 */
export function ahead(room, sim, takes, shown) {
  return takes.map((take, i) => {
    const way = sim.states.slice(shown).map((s) => s.people[i]);
    let push = null;
    for (let t = shown; t < sim.events.length && !push; t++) {
      const [dx, dy] = DIRS[take[t]] || DIRS.W;
      if (!dx && !dy) continue;
      const from = sim.states[t].people[i];
      const cell = from + dy * room.w + dx;
      const k = sim.states[t].pieces.findIndex((p, q) => room.pieces[q].off.some((o) => p + o === cell));
      if (k >= 0 && room.pieces[k].weight > 1) push = { in: t - shown, from, cell };
    }
    return { way, push };
  });
}

/** The shortest walk over the floor that is free right now: the steps to `to`, or null. */
export function walkTo(room, s, from, to) {
  const open = openDoors(room, s);
  const blocked = new Set();
  s.pieces.forEach((p, k) => room.pieces[k].off.forEach((o) => blocked.add(p + o)));
  const free = (c) => !room.wall[c] && !blocked.has(c) && (!room.doorAt.has(c) || open.has(c));
  const seen = new Map([[from, '']]);
  const todo = [from];
  while (todo.length) {
    const c = todo.shift();
    if (c === to) return seen.get(c);
    for (const a of 'URDL') {
      const n = c + DIRS[a][0] + DIRS[a][1] * room.w;
      if (seen.has(n) || !free(n)) continue;
      seen.set(n, seen.get(c) + a);
      todo.push(n);
    }
  }
  return null;
}
