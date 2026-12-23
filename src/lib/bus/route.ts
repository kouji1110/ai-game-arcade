/**
 * 3番バス: one bus that goes round the town of 町の地図 by the clock, so everyone sees it in the
 * same place. It stands at a stop, then runs to the next one; sixteen stops make a lap. The map
 * (/machi/) shows it from above, /machi/bus/ from beside it, with the people who ride.
 */
import { DISTRICTS, TILE, type Place } from '../machi';
import { origins, roadX, type Shape } from '../machi-ground';

export interface Stop {
  /** As the driver says it. */
  name: string;
  district: string;
  /** Which half of a wide district. */
  half?: 0 | 1;
}
/** In the order of the lap: down the left side of the wide map and up the right side. */
export const STOPS: readonly Stop[] = [
  { name: '羊の牧場', district: 'touge', half: 1 },
  { name: '峠の茶屋', district: 'touge', half: 0 },
  { name: '山のふもと', district: 'yama' },
  { name: '学校前', district: 'gakkou' },
  { name: '団地', district: 'danchi' },
  { name: '商店街', district: 'shotengai' },
  { name: '駅前', district: 'eki' },
  { name: '除夜の鐘', district: 'yokocho', half: 0 },
  { name: '船着き場', district: 'umi', half: 0 },
  { name: '灯台', district: 'umi', half: 1 },
  { name: '新聞社前', district: 'yokocho', half: 1 },
  { name: '川と橋', district: 'kawa' },
  { name: '銭湯前', district: 'sento' },
  { name: '空き地', district: 'akichi' },
  { name: '家のならび', district: 'ie' },
  { name: '神社と田んぼ', district: 'jinja' },
];

/** Seconds at a stop, and on the way to the next. */
export const STAND = 10;
export const RUN = 18;
export const LEG = STAND + RUN;
export const LAP = LEG * STOPS.length;

export interface BusAt {
  /** Number of the lap, counted from 1970. */
  lap: number;
  /** The stop it stands at or has just left. */
  stop: number;
  /** Seconds since it came to that stop, 0–LEG. */
  t: number;
  /** How far it is to the next stop, 0–1, with a soft start and end. */
  way: number;
}
export function busAt(ms: number): BusAt {
  const sec = ms / 1000;
  const lap = Math.floor(sec / LAP);
  const into = sec - lap * LAP;
  const stop = Math.min(STOPS.length - 1, Math.floor(into / LEG));
  const t = into - stop * LEG;
  const p = Math.max(0, (t - STAND) / RUN);
  return { lap, stop, t, way: soft(p) };
}
/** Speeds up over the first fifth, slows down over the last. */
function soft(p: number): number {
  const a = 0.2;
  const top = 1 / (1 - a);
  if (p < a) return (top * p * p) / (2 * a);
  if (p > 1 - a) return 1 - (top * (1 - p) * (1 - p)) / (2 * a);
  return top * (p - a / 2);
}
export const nextStop = (stop: number) => (stop + 1) % STOPS.length;

/** The places one can go to from a stop. */
export function placesAt(stop: number): readonly Place[] {
  const { district, half } = STOPS[stop];
  const all = DISTRICTS.find((d) => d.id === district)!.places;
  return half === undefined ? all : all.filter((p) => Math.floor(p.x / TILE.w) === half);
}
export const stopOf = (ref: string): number => STOPS.findIndex((_, i) => placesAt(i).some((p) => p.ref === ref));

/** Where a stop is on the whole map. */
function onMap(shape: Shape, stop: number): readonly [number, number] {
  const { district, half = 0 } = STOPS[stop];
  const [x, y] = origins(shape).at[district];
  return shape === 'wide' ? [x + half * TILE.w + 242, y + 270] : [242, y + half * TILE.h + 270];
}
export type Heading = 'up' | 'down' | 'left' | 'right';
/** Its place on the map, and which way it faces. */
export function mapAt(shape: Shape, { stop, way }: Pick<BusAt, 'stop' | 'way'>): { x: number; y: number; to: Heading } {
  const [a, b] = [onMap(shape, stop), onMap(shape, nextStop(stop))];
  const y = a[1] + (b[1] - a[1]) * way;
  if (a[1] === b[1]) return { x: a[0] + (b[0] - a[0]) * way, y, to: b[0] < a[0] ? 'left' : 'right' };
  return { x: roadX(shape, a[0], y), y, to: b[1] < a[1] ? 'up' : 'down' };
}
