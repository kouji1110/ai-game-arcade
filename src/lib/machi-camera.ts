/**
 * The camera of 町ができるまで (/machi/dekiru-made/): which part of the town is in view, in the units of the wide map,
 * and how it moves from one building to the next. No screen in here: the page hands in the size of its window.
 */
export interface Box { x: number; y: number; w: number; h: number }
export interface Size { w: number; h: number }
/** Room taken at the edges of the window (the title, a card), in CSS pixels. */
export interface Inset { l: number; t: number; r: number; b: number }
export type Pt = readonly [number, number];

/** A building stands on its foot: this much of the map belongs to it. */
export const houseBox = ([x, y]: Pt): Box => ({ x: x - 110, y: y - 170, w: 220, h: 210 });

export function union(boxes: readonly Box[]): Box {
  const x = Math.min(...boxes.map((b) => b.x));
  const y = Math.min(...boxes.map((b) => b.y));
  return { x, y, w: Math.max(...boxes.map((b) => b.x + b.w)) - x, h: Math.max(...boxes.map((b) => b.y + b.h)) - y };
}

/** Buildings that can be seen at once share a shot; the others are visited one after another, from the top. */
export function shotsOf(points: readonly Pt[], most: Size = { w: 620, h: 500 }): number[][] {
  const shots: { at: number[]; box: Box }[] = [];
  const order = points.map((_, i) => i).toSorted((a, b) => points[a]![1] - points[b]![1] || points[a]![0] - points[b]![0]);
  for (const i of order) {
    const house = houseBox(points[i]!);
    const fits = shots.find((s) => {
      const u = union([s.box, house]);
      return u.w <= most.w && u.h <= most.h;
    });
    if (fits) {
      fits.at.push(i);
      fits.box = union([fits.box, house]);
    } else shots.push({ at: [i], box: house });
  }
  return shots.map((s) => s.at);
}

/** At the closest, this much of the map is in the free part of the window: the streets round a house show where it is. */
export const CLOSE: Size = { w: 300, h: 300 };

/** `+ 0` so that the edge of the map is 0 and never -0. */
const within = (value: number, low: number, high: number) => (low > high ? (low + high) / 2 : Math.min(high, Math.max(low, value))) + 0;

/**
 * The view that shows `box` in the middle of what `inset` leaves free. It has the shape of the window, and does not
 * leave the map except to clear what lies over the window.
 */
export function viewFor(box: Box, screen: Size, world: Size, inset: Inset = { l: 0, t: 0, r: 0, b: 0 }, close: Size = CLOSE): Box {
  const free = { w: Math.max(40, screen.w - inset.l - inset.r), h: Math.max(40, screen.h - inset.t - inset.b) };
  const scale = Math.min(free.w / Math.max(box.w, close.w), free.h / Math.max(box.h, close.h));
  const w = screen.w / scale;
  const h = screen.h / scale;
  const x = box.x + box.w / 2 - (inset.l + free.w / 2) / scale;
  const y = box.y + box.h / 2 - (inset.t + free.h / 2) / scale;
  return { x: within(x, -inset.l / scale, world.w + inset.r / scale - w), y: within(y, -inset.t / scale, world.h + inset.b / scale - h), w, h };
}

/** The whole town in the free part of the window. */
export const wholeView = (screen: Size, world: Size, inset?: Inset): Box => viewFor({ x: 0, y: 0, ...world }, screen, world, inset);

/**
 * The whole town cut into slices that stand side by side, each going on where the one before stops at the bottom:
 * in a wide window the tall town is then much larger. Cuts fall only between rows of districts.
 */
export function slicesOf(free: Size, world: Size, row: number, gap = 60): { count: number; w: number; h: number; gap: number } {
  const rows = Math.round(world.h / row);
  let best = { count: 1, w: world.w, h: world.h, gap };
  let scale = Math.min(free.w / world.w, free.h / world.h);
  for (let count = 2; count <= 4 && count <= rows; count++) {
    const w = count * world.w + (count - 1) * gap;
    // Every slice but the last holds the same number of rows.
    const h = Math.ceil(rows / count) * row;
    const s = Math.min(free.w / w, free.h / h);
    // Not worth breaking the town apart for a little.
    if (s > scale * 1.15) [best, scale] = [{ count, w, h, gap }, s];
  }
  return best;
}

/** Is `box` already well in view, at about the size `wanted` would show it? Then the camera stays where it is. */
export function framed(view: Box, wanted: Box, box: Box, screen: Size, inset: Inset = { l: 0, t: 0, r: 0, b: 0 }): boolean {
  if (view.w > wanted.w * 1.25 || view.w < wanted.w * 0.8) return false;
  const px = view.w / screen.w;
  return box.x >= view.x + inset.l * px && box.x + box.w <= view.x + view.w - inset.r * px
    && box.y >= view.y + inset.t * px && box.y + box.h <= view.y + view.h - inset.b * px;
}

const middle = (v: Box): Pt => [v.x + v.w / 2, v.y + v.h / 2];
export const apart = (a: Box, b: Box): number => Math.hypot(middle(b)[0] - middle(a)[0], middle(b)[1] - middle(a)[1]);

/** Farther than this a glide would rush past too much town: the camera dips out and comes up at the new place. */
export const FAR = 1800;
export const glideMs = (from: Box, to: Box): number => Math.round(Math.min(420, 220 + apart(from, to) * 0.15));

/** The view a part `t` (0 to 1) of the way. A long way is seen from a little higher in the middle of it. */
export function between(from: Box, to: Box, t: number): Box {
  if (t >= 1) return to;
  const e = t < 0.5 ? 4 * t * t * t : 1 - (2 - 2 * t) ** 3 / 2;
  const lift = 1 + Math.min(0.5, apart(from, to) / 2400) * Math.sin(Math.PI * e);
  const w = (from.w + (to.w - from.w) * e) * lift;
  const h = (from.h + (to.h - from.h) * e) * lift;
  const [ax, ay] = middle(from);
  const [bx, by] = middle(to);
  return { x: ax + (bx - ax) * e - w / 2, y: ay + (by - ay) * e - h / 2, w, h };
}
