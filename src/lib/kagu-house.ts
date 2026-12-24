/**
 * The house of /tools/kagu/: the three places of `kagu.ts` (each worked out in a frame of its own) put together into one
 * floor plan, and the way of the piece through all of them. All lengths in cm; nothing here touches the screen.
 */
import { WALL, corners, travel, type Motion, type Pose, type Route, type StepId, type StepResult } from './kagu';

export type Rect = [x0: number, y0: number, x1: number, y1: number];
export type RoomKind = 'hall' | 'goal' | 'tatami' | 'wood' | 'bath' | 'kitchen' | 'tile';
export interface Room {
  kind: RoomKind;
  at: Rect;
}
/** Where a step's own frame lies in the house; `turned` = a quarter turn to the left (its +x goes up the plan). */
export interface Place {
  x: number;
  y: number;
  turned: boolean;
}
export interface House {
  rooms: Room[];
  places: Partial<Record<StepId, Place>>;
  /** The openings: carved out of the wall like a floor. */
  gaps: { id: StepId; at: Rect }[];
  /** Where each number of the form is measured, from wall to wall. */
  spans: { id: StepId; field: string; from: [number, number]; to: [number, number] }[];
  /** The front of the house: below it is outside. null = the way begins indoors. */
  front: number | null;
  /** The second corridor gets narrower on the way to the room. */
  narrows: boolean;
  /** What has to be seen. */
  box: Rect;
}

export const toHouse = (p: Place, x: number, y: number): [number, number] => (p.turned ? [p.x + y, p.y - x] : [p.x + x, p.y + y]);
export function poseInHouse(p: Place, [x, y, deg]: Pose): Pose {
  const [u, v] = toHouse(p, x, y);
  return [u, v, p.turned ? deg - 90 : deg];
}
const rectInHouse = (p: Place, [x0, y0, x1, y1]: Rect): Rect => {
  const [a, b] = toHouse(p, x0, y0);
  const [c, d] = toHouse(p, x1, y1);
  return [Math.min(a, c), Math.min(b, d), Math.max(a, c), Math.max(b, d)];
};

/** The room every frame of a motion needs, in its own frame. */
function reach(step: StepResult, motion: Motion): Rect {
  const all = motion.frames.flatMap((f) => corners(f, step.hold.long, step.hold.short));
  return [Math.min(...all.map((p) => p[0])), Math.min(...all.map((p) => p[1])), Math.max(...all.map((p) => p[0])), Math.max(...all.map((p) => p[1]))];
}

const KINDS: RoomKind[] = ['tatami', 'kitchen', 'wood', 'bath', 'tatami', 'wood'];
/** The rest of the house: rooms nobody carries anything through, laid from the corner nearest to the way. */
function fill([x0, y0, x1, y1]: Rect, fromRight: boolean, fromBottom: boolean, seed: number): Room[] {
  const out: Room[] = [];
  const cut = (a: number, b: number, size: number, back: boolean): [number, number][] => {
    const n = Math.max(1, Math.round((b - a) / size));
    const list: [number, number][] = [];
    for (let i = 0; i < n; i++) {
      const w = i === n - 1 ? Infinity : size;
      const lo = back ? Math.max(a, b - i * size - w) : a + i * size;
      const hi = back ? b - i * size : Math.min(b, a + i * size + w);
      list.push([lo + (back && i < n - 1 ? WALL : 0), hi - (!back && i < n - 1 ? WALL : 0)]);
    }
    return list;
  };
  if (x1 - x0 < 60 || y1 - y0 < 60) return out;
  cut(x0, x1, 282, fromRight).forEach(([a, b], i) =>
    cut(y0, y1, 282, fromBottom).forEach(([c, d], j) => out.push({ kind: KINDS[(seed + i * 2 + j * 3) % KINDS.length]!, at: [a, c, b, d] })),
  );
  return out;
}

const FAR = 1500;

export function house(route: Route, steps: readonly StepResult[], motions: readonly Motion[]): House {
  const at = (id: StepId) => {
    const i = steps.findIndex((s) => s.id === id);
    return i < 0 ? undefined : { step: steps[i]!, motion: motions[i]!, reach: reach(steps[i]!, motions[i]!) };
  };
  const door = at('door');
  const corner = at('corner');
  const room = at('room');
  const places: House['places'] = {};
  const rooms: Room[] = [];
  const gaps: House['gaps'] = [];
  const spans: House['spans'] = [];
  /** How far behind the door the piece stops. */
  const inside = door ? WALL + door.step.hold.long + 30 : 0;
  const { width: dw } = route.door;
  let front: number | null = null;
  let box: Rect;
  const outside = door ? Math.max(150, door.reach[3] + 24) : 0;

  if (corner) {
    const { before: a, after: b } = route.corner;
    places.corner = { x: 0, y: 0, turned: false };
    // Up the first corridor: long enough to come through the door and stand straight before the turn.
    const len = Math.max(b + 190, corner.motion.frames[0]![1] - corner.step.hold.long / 2 + (door ? inside - WALL : corner.step.hold.long));
    rooms.push({ kind: 'hall', at: [0, 0, a, len] });
    if (door) {
      places.door = { x: a / 2, y: len + WALL, turned: false };
      gaps.push({ id: 'door', at: [(a - dw) / 2, len, (a + dw) / 2, len + WALL] });
      front = len + WALL;
    }
    const last = Math.max(corner.reach[2], a + 150);
    let end = last + 30;
    let depth = b;
    let goal: Rect | null = null;
    let top = -102;
    if (room) {
      const c = route.room.corridor;
      // Where the corridor changes its width, the piece has to stand on one side of the step or the other.
      const x = Math.max(b === c ? last - corner.step.hold.long / 2 - room.motion.frames[0]![0] : last + 10 - room.reach[0], a + route.room.width / 2 + 70);
      places.room = { x, y: 0, turned: false };
      gaps.push({ id: 'room', at: [x - route.room.width / 2, -WALL, x + route.room.width / 2, 0] });
      end = Math.max(x + 130, x + route.room.width / 2 + 46, x + room.reach[2] + 8);
      const change = b === c ? a + 40 : last + 5;
      rooms.push({ kind: 'hall', at: [a - 1, 0, Math.min(change, end), b] }, { kind: 'hall', at: [Math.min(change, end) - 1, 0, end, c] });
      depth = Math.max(b, c);
      goal = [Math.min(x - 130, x + room.reach[0] * 0.4), -WALL - Math.max(230, -room.reach[1] + 14), Math.max(x + 130, end), -WALL];
      rooms.push({ kind: 'goal', at: goal });
    } else {
      rooms.push({ kind: 'hall', at: [a - 1, 0, end, b] }, { kind: 'goal', at: [end - 1, Math.min(-90, b / 2 - 150), end + 170, Math.max(b + 90, b / 2 + 150)] });
      top = Math.min(-90, b / 2 - 150) - WALL;
      end += 170;
      depth = Math.max(b + 90, b / 2 + 150);
    }
    box = [Math.min(-14, door ? a / 2 + door.reach[0] - 10 : 0), goal ? goal[1] - 8 : top - 8, Math.max(end, goal ? goal[2] : 0) + 14, len + (front === null ? 0 : WALL + outside)];
    rooms.push(
      ...fill([-FAR, -FAR, -WALL, len], true, true, 1),
      ...fill([0, -FAR, (goal ? goal[0] : end) - WALL, room ? -WALL : top], true, true, 3),
      ...fill([a + WALL, depth + WALL, FAR, len], false, false, 0),
      ...fill([Math.max(end, goal ? goal[2] : 0) + WALL, -FAR, FAR, depth], false, true, 2),
    );
    if (goal) rooms.push(...fill([goal[0], -FAR, goal[2], goal[1] - WALL], false, true, 4));
  } else if (room) {
    // No corner: straight up one corridor, the door of the room on the left.
    const c = route.room.corridor;
    const y = -Math.max(0, inside - WALL + -room.motion.frames[0]![0] - (room.step.hold.long / 2) * (door ? 1 : 0));
    places.room = { x: 0, y, turned: true };
    const [r0, r1, r2] = room.reach;
    const top = y - Math.max(route.room.width / 2 + 40, r2 + 8);
    const start = door ? 0 : y - r0 + 10;
    rooms.push({ kind: 'hall', at: [0, top, c, start] });
    gaps.push({ id: 'room', at: rectInHouse(places.room, [-route.room.width / 2, -WALL, route.room.width / 2, 0]) });
    const goal: Rect = [-WALL - Math.max(210, -r1 + 10), y - 150, -WALL, y + 130];
    rooms.push({ kind: 'goal', at: goal });
    if (door) {
      places.door = { x: c / 2, y: WALL, turned: false };
      gaps.push({ id: 'door', at: [(c - dw) / 2, 0, (c + dw) / 2, WALL] });
      front = WALL;
    }
    box = [Math.min(goal[0] - 14, c / 2 + (door?.reach[0] ?? 0) - 10), Math.min(top, goal[1]) - 8, Math.max(c + 100, c / 2 + (door?.reach[2] ?? 0) + 10), door ? WALL + outside : start];
    rooms.push(...fill([c + WALL, -FAR, FAR, start], false, true, 0), ...fill([goal[0], goal[3] + WALL, -WALL, start], true, false, 3),
      ...fill([-FAR, -FAR, goal[0] - WALL, start], true, true, 1), ...fill([goal[0], -FAR, c, Math.min(top, goal[1]) - WALL], true, true, 4));
  } else {
    // Only the front door: it opens into one large room.
    const deep = Math.max(260, inside + 40);
    places.door = { x: 0, y: WALL, turned: false };
    gaps.push({ id: 'door', at: [-dw / 2, 0, dw / 2, WALL] });
    front = WALL;
    const half = Math.max(190, dw / 2 + 40, door ? door.reach[2] + 10 : 0);
    rooms.push({ kind: 'goal', at: [-half, -deep, half, 0] }, ...fill([half + WALL, -FAR, FAR, 0], false, true, 0), ...fill([-FAR, -FAR, -half - WALL, 0], true, true, 1), ...fill([-half, -FAR, half, -deep - WALL], false, true, 3));
    box = [-half - 14, -deep - 14, half + 14, WALL + outside];
  }
    const across = (id: 'door' | 'room', w: number) => spans.push({ id, field: `${id}.width`, from: toHouse(places[id]!, -w / 2, -WALL / 2), to: toHouse(places[id]!, w / 2, -WALL / 2) });
  if (door) across('door', dw);
  if (room) across('room', route.room.width);
  if (corner) {
    const { before: a, after: b } = route.corner;
    const y = b + (rooms[0]!.at[3] - b) * 0.62;
    const same = !room || b === route.room.corridor;
    const x = same ? rooms.filter((r) => r.kind === 'hall').at(-1)!.at[2] - 16 : a + 26;
    spans.push({ id: 'corner', field: 'corner.before', from: [0, y], to: [a, y] }, { id: 'corner', field: 'corner.after', from: [x, 0], to: [x, b] });
    if (!same) spans.push({ id: 'room', field: 'room.corridor', from: [rooms.filter((r) => r.kind === 'hall').at(-1)!.at[2] - 16, 0], to: [rooms.filter((r) => r.kind === 'hall').at(-1)!.at[2] - 16, route.room.corridor] });
  } else if (room) {
    const y = rooms[0]!.at[1] + 16;
    spans.push({ id: 'room', field: 'room.corridor', from: [0, y], to: [route.room.corridor, y] });
  }
  return { rooms, places, gaps, spans, front, box, narrows: route.corner.after > route.room.corridor };
}

/** One leg of the way: a step, its frames in the house, and the cm travelled up to each. */
export interface Leg {
  step: StepResult;
  frames: Pose[];
  run: number[];
  marks: [number, number][];
}

/** The whole way as one road. Each leg begins where the last one ended, and the piece never spins to begin it. */
export function legs(h: House, steps: readonly StepResult[], motions: readonly Motion[]): Leg[] {
  const done: Leg[] = [];
  steps.forEach((step, i) => {
    const place = h.places[step.id]!;
    let frames = motions[i]!.frames.map((f) => poseInHouse(place, f));
    const last = done.at(-1);
    if (last && last.step.verdict !== 'no') {
      const was = last.frames.at(-1)!;
      // A rectangle turned by half a circle is the same rectangle: take the turn nearest to how it was held.
      const half = Math.round((was[2] - frames[0]![2]) / 180) * 180;
      frames = frames.map(([x, y, d]) => [x, y, d + half] as Pose);
      const to = frames[0]!;
      const link: Pose[] = [];
      // From a corridor of one width into one of another: to the middle first, or along first, never across the step.
      if (step.id === 'room' && !place.turned && Math.abs(to[1] - was[1]) > 1) link.push(h.narrows ? [was[0], to[1], to[2]] : [to[0], was[1], was[2]]);
      // Held another way from here on: carry it there as it was, and turn it over where the next leg begins.
      if (last.step.hold.orient !== step.hold.orient) {
        last.frames.push(...link, to);
        last.run = lengths(last.frames, last.step.hold.long);
      } else frames.unshift(was, ...link);
    }
    done.push({ step, frames, run: lengths(frames, step.hold.long), marks: motions[i]!.marks.map(([x, y]) => toHouse(place, x, y)) });
  });
  return done;
}

function lengths(frames: readonly Pose[], long: number): number[] {
  const run = [0];
  for (let n = 1; n < frames.length; n++) run.push(run[n - 1]! + travel(frames[n - 1]!, frames[n]!, long));
  return run;
}

export function poseAt(leg: Leg, dist: number): Pose {
  const { frames: f, run } = leg;
  let i = 1;
  while (i < f.length - 1 && run[i]! < dist) i++;
  const a = f[i - 1]!;
  const b = f[i] ?? a;
  const span = (run[i] ?? 0) - run[i - 1]!;
  const u = span > 0 ? Math.min(1, Math.max(0, (dist - run[i - 1]!) / span)) : 1;
  return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u];
}
