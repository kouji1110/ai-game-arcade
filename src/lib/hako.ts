/** あと何cm切れば、安く送れる？ (/tools/hako/): a box cut lower so that it falls into the next smaller class of parcel. */

/** Parcels are priced by length + width + height; the classes most carriers in Japan share, in cm. */
export const CLASSES = [60, 80, 100, 120, 140, 160, 180, 200] as const;
/** Kept free on purpose: tape, bulging sides and a tape measure held at an angle. */
export const SPARE = 1;
/** Bottom and lid of the box itself, between what is in it and its height outside. */
export const WALLS = 1;

export interface Box { l: number; w: number; h: number; /** How high the things in it stand. */ inside: number }
export interface Cut { size: number; /** How much comes off, and what height is left. */ off: number; left: number }
export interface Answer {
  sum: number;
  size: number | undefined;
  /** Every smaller class that can be reached, the nearest first. */
  cuts: Cut[];
  /** Why none can be: the box is as low as what is in it, or its floor alone is too large. */
  stuck?: 'full' | 'floor' | 'smallest';
  /** How much higher it could be at the same price. */
  room: number;
}

const half = (n: number) => Math.floor(n * 2 + 1e-6) / 2;
export const LIMITS = { l: [10, 90], w: [10, 70], h: [5, 90], inside: [1, 90] } as const satisfies Record<keyof Box, readonly [number, number]>;

/** Whatever was typed, as a box that can exist: half centimetres, and nothing standing out at the top. */
export function tidy(box: Box): Box {
  const fit = (k: keyof Box) => Math.min(LIMITS[k][1], Math.max(LIMITS[k][0], half(Number.isFinite(box[k]) ? box[k] : LIMITS[k][0])));
  const h = fit('h');
  return { l: fit('l'), w: fit('w'), h, inside: Math.min(fit('inside'), h - WALLS) };
}
export function answer({ l, w, h, inside }: Box): Answer {
  const sum = l + w + h;
  const size = CLASSES.find((c) => sum <= c);
  const least = inside + WALLS;
  const lower = CLASSES.filter((c) => c < (size ?? Infinity)).toReversed();
  const cuts = lower.map((c) => ({ size: c, left: half(c - SPARE - l - w) })).filter((c) => c.left >= least).map((c) => ({ ...c, off: h - c.left }));
  const room = size ? Math.max(0, half(size - SPARE - sum)) : 0;
  if (cuts.length) return { sum, size, cuts, room };
  const next = lower[0];
  return { sum, size, cuts, room, stuck: next === undefined ? 'smallest' : next - SPARE - l - w < 5 ? 'floor' : 'full' };
}
/** For a box that is full: how much lower its things would have to lie. */
export function tooHigh(box: Box): number {
  const { size } = answer(box);
  const next = CLASSES.filter((c) => c < (size ?? Infinity)).at(-1);
  return next === undefined ? 0 : box.inside + WALLS - half(next - SPARE - box.l - box.w);
}
/** The flaps grow by what the walls lose; longer than the whole opening they have to be cut off. */
export const trim = (box: Box, cut: Cut): number => Math.max(0, half(Math.min(box.l, box.w) / 2 + cut.off - Math.min(box.l, box.w)));

export const BOXES: readonly (Box & { name: string })[] = [
  { name: '通販の箱', l: 35, w: 25, h: 28, inside: 18 },
  { name: 'みかん箱', l: 38, w: 30, h: 30, inside: 10 },
  { name: '水2L×6本の箱', l: 32, w: 19, h: 31, inside: 12 },
];
export const cm = (n: number): string => String(Math.round(n * 2) / 2);
