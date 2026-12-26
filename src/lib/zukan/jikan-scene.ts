/** The garden of 図鑑「時間」 as numbers: what every level looks like `t` seconds after the visitor came to it. Drawn by scripts/zukan/jikan-draw.ts. */
import { LEVELS } from './jikan';

export type Rgb = readonly [number, number, number];
export interface Look {
  /** Camera: how near, and at what (garden units, 65 to a metre; x 0 is the middle, y 150 the foot of the house). */
  zoom: number; fx: number; fy: number; focus: number;
  /** On a phone: how far the picture has moved over to the veranda. */
  side: number;
  top: Rgb; low: Rgb; ground: Rgb; leaf: Rgb;
  /** 1 day, 0 night. */
  light: number; lamp: number;
  sunX: number; sunY: number; sun: number; sunSize: number;
  /** The sun of many days run together to a band, and how high it stands. */
  band: number; bandY: number;
  moon: number; stars: number;
  leaves: number; fruit: number; snow: number; tree: number;
  house: number; people: number; cat: number; catX: number;
  mount: number; snowline: number; sea: number; dry: number; drift: number;
  bamboo: number; cedars: number;
}
export const UNIT = 65;
const PI2 = Math.PI * 2;
const clamp = (v: number) => Math.min(1, Math.max(0, v));
export const ease = (v: number) => { const k = clamp(v); return k * k * (3 - 2 * k); };
const mixN = (a: number, b: number, k: number) => a + (b - a) * k;
export const mixRgb = (a: Rgb, b: Rgb, k: number): Rgb => [mixN(a[0], b[0], k), mixN(a[1], b[1], k), mixN(a[2], b[2], k)];

const NIGHT: [Rgb, Rgb] = [[10, 18, 46], [32, 48, 88]];
const DAWN: [Rgb, Rgb] = [[84, 108, 158], [246, 184, 142]];
const NOON: [Rgb, Rgb] = [[92, 168, 196], [222, 236, 216]];
const DUSK: [Rgb, Rgb] = [[78, 74, 132], [242, 146, 84]];

/** The sky by the clock. */
export function skyAt(hour: number): Pick<Look, 'top' | 'low' | 'light' | 'lamp' | 'sunX' | 'sunY' | 'sun' | 'stars'> {
  const h = ((hour % 24) + 24) % 24;
  const keys: readonly [number, [Rgb, Rgb], number][] = [[0, NIGHT, 0], [4.8, NIGHT, 0], [6.3, DAWN, 0.62], [8.5, NOON, 1], [15, NOON, 1], [17.6, DUSK, 0.66], [19.2, NIGHT, 0], [24, NIGHT, 0]];
  const n = keys.findIndex(([at]) => at > h);
  const [a, b] = [keys[n - 1]!, keys[n]!];
  const k = ease((h - a[0]) / (b[0] - a[0]));
  const arc = (h - 5.6) / 12.4;
  const light = mixN(a[2], b[2], k);
  return {
    top: mixRgb(a[1][0], b[1][0], k), low: mixRgb(a[1][1], b[1][1], k), light, lamp: ease((0.75 - light) * 2.4),
    sunX: mixN(-460, 420, arc), sunY: 60 - Math.sin(clamp(arc) * Math.PI) * 400, sun: arc > -0.03 && arc < 1.03 ? 1 : 0, stars: ease(1 - light * 2.2),
  };
}

const GREEN: Rgb = [104, 134, 66];
const BASE: Look = {
  zoom: 1, fx: 0, fy: 0, focus: 0, side: 0, ...skyAt(10), ground: [150, 160, 92], leaf: [190, 92, 40], sunSize: 1, band: 0, bandY: -260, moon: 0,
  leaves: 0.55, fruit: 1, snow: 0, tree: 1, house: 1, people: 1, cat: 1, catX: 158, mount: 1, snowline: 0.3, sea: 0, dry: 0, drift: 0, bamboo: 0, cedars: 0,
};

/** Spring, summer, autumn, winter: `year` 0 is the first of April. */
export function seasonAt(year: number): Pick<Look, 'leaf' | 'leaves' | 'fruit' | 'snow' | 'ground' | 'bandY' | 'snowline'> {
  const y = ((year % 1) + 1) % 1;
  const bump = (at: number, wide: number) => { const d = Math.min(Math.abs(y - at), 1 - Math.abs(y - at)); return ease(1 - d / wide); };
  const autumn = ease((y - 0.45) / 0.14);
  const winter = bump(0.82, 0.13);
  return {
    leaf: mixRgb(mixRgb([176, 200, 92], [70, 118, 58], ease((y - 0.05) / 0.16)), [206, 88, 34], autumn),
    leaves: ease(y / 0.08) * (1 - ease((y - 0.6) / 0.11)), fruit: ease((y - 0.44) / 0.08) * (1 - ease((y - 0.7) / 0.07)),
    snow: winter, ground: mixRgb(mixRgb([146, 176, 84], [92, 140, 66], bump(0.3, 0.22)), [178, 156, 92], bump(0.72, 0.24)),
    bandY: -260 - 130 * Math.cos((y - 0.23) * PI2), snowline: 0.3 + 0.5 * winter,
  };
}

/** The cat goes to one of these places on the veranda, whichever has the sun. */
export const catAt = (hour: number): number => {
  const spots = [150, 215, 300, 385];
  const h = clamp((hour - 6) / 11) * 3.99;
  const n = Math.floor(h);
  return mixN(spots[n]!, spots[Math.min(3, n + 1)]!, ease((h - n - 0.86) / 0.14));
};

export const LIFE = 8.2;
export const APART = 2.8;
/** The people on the veranda at ten years a second: a child is born every 28 years, so three generations sit there. */
export function sitting(t: number): { n: number; age: number }[] {
  const from = t + 5.6;
  const newest = Math.floor(from / APART);
  return [newest - 2, newest - 1, newest].map((n) => ({ n, age: (from - n * APART) * 10 })).filter((p) => p.n >= 0 && p.age < LIFE * 10);
}

const average: Partial<Look> = { top: [112, 160, 184], low: [232, 222, 186], light: 0.9, lamp: 0, sun: 0, band: 1, stars: 0 };
/** Rises over `up` seconds, stands for `stay` and sinks back over 1.6. */
const swell = (t: number, up: number, stay: number) => { const k = t % (up + stay + 1.6); return k < up ? k / up : k < up + stay ? 1 : 1 - ease((k - up - stay) / 1.6); };

/** A hundred years a second: how much of the house stands (1 whole, 0 gone) and how far the wood has come. After twelve hundred years somebody clears it and builds again. */
export const WOOD = 13;
export function woodAt(t: number): { p: number; round: number; stands: number; wood: number } {
  const p = t % WOOD;
  const cleared = ease((p - 11.7) / 0.5);
  return { p, round: Math.floor(t / WOOD), stands: Math.max(1 - ease((p - 0.45) / 0.75), ease((p - 12.1) / 0.6)), wood: ease((p - 0.35) / 1.6) * (1 - cleared) };
}

export function lookAt(i: number, t: number): Look {
  switch (LEVELS[i]!.id) {
    case 'hikari': return { ...BASE, ...skyAt(1), lamp: 0 };
    case 'inazuma': return { ...BASE, ...skyAt(22), lamp: 0.5, stars: 0, zoom: 1, top: [16, 20, 44], low: [58, 62, 96] };
    case 'oto': return { ...BASE, ...skyAt(9.4), zoom: 1.75, fx: 48, fy: 150, focus: 1 };
    case 'shizuku': return { ...BASE, ...skyAt(9.4), zoom: 4.3, fx: -62, fy: 205, focus: 1 };
    case 'kaki': return { ...BASE, ...skyAt(9.6), zoom: 1.9, fx: -205, fy: 78, focus: 1 };
    case 'ima': return { ...BASE, ...skyAt(9.8) };
    case 'katatsumuri': return { ...BASE, ...skyAt(9.8 + t / 60), zoom: 2.7, fx: -95, fy: 262, focus: 1 };
    case 'hinata': {
      const hour = 7.5 + t;
      const h = hour % 24;
      return { ...BASE, ...skyAt(hour), side: 1, catX: catAt(h), people: h > 7 && h < 18 && Math.sin(h * 2.3) > -0.3 ? 1 : 0 };
    }
    case 'takenoko': {
      const s = 0.5 + 0.5 * Math.cos(t * PI2);
      return { ...BASE, ...average, top: mixRgb([92, 124, 168], [104, 162, 192], s), low: mixRgb([206, 172, 158], [232, 224, 190], s), light: 0.76 + 0.14 * s, band: 0.7, ...{ leaf: GREEN, leaves: 0.8, fruit: 0, ground: [128, 156, 78] as Rgb }, people: 0.35, cat: 0.5, bamboo: swell(t, 9, 1.5) * 9 * 1.21 };
    }
    case 'kisetsu': return { ...BASE, ...average, ...seasonAt(t / 12), moon: 1, people: 0.3, cat: 0.5 };
    case 'isshou': return { ...BASE, ...average, leaf: [128, 130, 56], leaves: 0.85, fruit: 0.3, ground: [150, 156, 88], side: 1, tree: 0.8 + 0.35 * clamp(t / 24), people: 0, cat: 0.7 };
    case 'mori': {
      const { stands, wood } = woodAt(t);
      return { ...BASE, ...average, leaf: [128, 130, 56], leaves: 0.85, fruit: 0, ground: mixRgb([150, 160, 92], [84, 108, 62], wood), light: 0.9 - 0.1 * wood, side: 0.35, tree: 1.05 * (1 - ease(wood * 1.4)), house: 0.02 + 0.98 * ease(stands * 4), people: 0, cat: 0 };
    }
    case 'hokkyokusei': return { ...BASE, ...average, top: [22, 34, 74], low: [104, 112, 140], light: 0.42, band: 0.12, stars: 1, house: 0, people: 0, cat: 0, tree: 0, leaves: 0, fruit: 0, ground: [86, 118, 70], cedars: 1 };
    case 'yama': {
      const up = swell(t, 10, 4);
      return { ...BASE, ...average, house: 0, people: 0, cat: 0, tree: 0, leaves: 0, fruit: 0, ground: [128, 128, 84], mount: 0.06 + 2.1 * up, sea: ease(1 - up * 2.2), snowline: 0.34 + 0.26 * Math.cos(t * PI2) };
    }
    default: {
      const gone = swell(t, 11, 7);
      const hot = ease(gone);
      return {
        ...BASE, ...average, house: 0, people: 0, cat: 0, tree: 0, leaves: 0, fruit: 0, sun: 1, sunX: 90, sunY: -330, sunSize: 1.5 + 0.35 * gone, band: 0,
        top: mixRgb([96, 160, 190], [206, 132, 82], hot), low: mixRgb([214, 230, 214], [252, 214, 150], hot), light: 1,
        ground: mixRgb([140, 130, 88], [178, 92, 54], hot), mount: 0.75 + 0.45 * Math.sin(t * 1.1), sea: 0.74 * (1 - gone ** 2), snowline: 0.42 * (1 - hot), dry: ease((gone - 0.75) * 4), drift: t * 46,
      };
    }
  }
}

export function mixLook(a: Look, b: Look, k: number): Look {
  if (k <= 0) return a;
  if (k >= 1) return b;
  const out: Record<string, unknown> = {};
  for (const key of Object.keys(a) as (keyof Look)[]) {
    const [x, y] = [a[key], b[key]];
    out[key] = typeof x === 'number' ? mixN(x, y as number, k) : mixRgb(x, y as Rgb, k);
  }
  // Nobody flies past the camera: a level without a place of its own keeps the place of the other.
  if (!a.focus) { out.fx = b.fx; out.fy = b.fy; } else if (!b.focus) { out.fx = a.fx; out.fy = a.fy; }
  return out as unknown as Look;
}
