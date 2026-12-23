/**
 * What is seen across the road from the bus: at each stop the buildings of that district, cut out
 * of 町の地図 one by one, so that a new building on the map also stands here. The bus goes to the
 * left, as buses here have their doors on that side, so the street is laid out from right to left.
 */
import { placeId, type Tortoise } from '../machi';
import { housesOf } from '../machi-art';
import { STOPS, placesAt } from './route';

/** Height of the picture, and where things stand in it. */
export const VIEW = { h: 420, foot: 258, road: 272, kerb: 398 } as const;
/** Buildings are drawn larger here than on the map. */
const BIG = 1.3;
const GAP = 284;
const MIN = 1040;
/** On the map some pictures reach over the road or up the hill; here each keeps to its own plot. */
export const HIGH: Readonly<Record<string, number>> = { 'game:daiya': 104, 'game:jutai-wo-kesu': 108 };
const SMALL: Readonly<Record<string, number>> = { 'page:kane/': 1.02 };
/** Places that lie in water, or are the bridge itself: drawn as the river at 川と橋. */
const WATER = new Set(['uso:bucho', 'art:mumeito-sokuryozu']);
const RIVER = 560;

export interface Block {
  w: number;
  /** Where the bus stands, from the block's right end. */
  pole: number;
  base: string;
  lights: string;
  /** Drawn in front of the bus. */
  near: string;
  /** Middle of the foot of each building, from the block's left end. */
  spots: Record<string, number>;
}
const rect = (x: number, y: number, w: number, h: number, f: string, r = 0) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}"/>`;
const circ = (x: number, y: number, r: number, f: string) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}"/>`;
const tree = (x: number, s: number) =>
  `<g transform="translate(${x} ${VIEW.foot - 8}) scale(${s})">${rect(-3, -20, 6, 22, '#7a5b41')}${circ(0, -38, 21, '#6f9a5a')}${circ(-14, -28, 13, '#7ba866')}<path class="yuki" d="M-19 -46a21 21 0 0 1 38 0q-9 6-19 1t-19-1Z" fill="#fff"/></g>`;

export function blockAt(stop: number): Block {
  const s = STOPS[stop];
  const art = housesOf(s.district);
  const river = s.district === 'kawa';
  const places = placesAt(stop).filter((p) => art.has(p.ref) && !(river && WATER.has(p.ref)));
  const w = Math.max(MIN, places.length * GAP + 60) + (river ? RIVER : 0);
  const spots: Record<string, number> = {};
  let base = '';
  let lights = '';
  const dry = w - (river ? RIVER : 0);
  // The river is what the bus comes to after the stop: at the left end.
  const left = river ? RIVER : 0;
  const step = dry / places.length;
  places.forEach((p, i) => {
    const x = left + step * (i + 0.5);
    spots[p.ref] = x;
    const big = SMALL[p.ref] ?? BIG;
    const [half, up] = [178 / big, HIGH[p.ref] ?? VIEW.foot / big];
    const clip = `<clipPath id="bc-${placeId(p.ref)}"><rect x="${(p.x - half).toFixed(1)}" y="${(p.y - up).toFixed(1)}" width="${(half * 2).toFixed(1)}" height="${(up + 11).toFixed(1)}"/></clipPath>`;
    const move = `translate(${(x - p.x * big).toFixed(1)} ${(VIEW.foot - p.y * big).toFixed(1)}) scale(${big})`;
    const one = art.get(p.ref)!;
    if (i) base += tree(x - step / 2, 0.9 + ((i * 37 + stop * 13) % 5) / 12);
    base += `<g id="bh-${placeId(p.ref)}">${clip}<g transform="${move}"><g clip-path="url(#bc-${placeId(p.ref)})">${one.base}</g></g></g>`;
    lights += `<g transform="${move}">${one.lights}</g>`;
  });
  let near = '';
  if (river) {
    base = rect(0, 196, RIVER - 30, VIEW.h - 196, '#8fc0d8') + `<path d="M30 214h70M190 232h90M360 212h60M90 250h50M300 252h80" stroke="#b9dcea" stroke-width="4" stroke-linecap="round"/>` +
      `<g transform="translate(250 246)"><path d="M-44 -14H44L32 6H-32Z" fill="#8a5a3c"/><path d="M-6 -14v-40h4v40M2 -52l26 32H2Z" fill="#f4f1e6"/></g>` + base;
    // Seen from the bus the bridge is half green, half blue.
    const rail = (y: number, h: number) => {
      const half = (RIVER - 30) / 2;
      return [['#3f9a6d', 0], ['#3f7fb5', half]].map(([f, x]) => rect(x as number, y, half, 6, f as string) + Array.from({ length: 9 }, (_, i) => rect((x as number) + 6 + i * (half / 9), y, 5, h, f as string)).join('')).join('');
    };
    base += rail(VIEW.road - 26, 30);
    near = rect(0, VIEW.kerb, RIVER - 30, VIEW.h - VIEW.kerb, '#8fc0d8') + rail(VIEW.kerb - 18, 26);
  }
  // The pole stands on the near side, by the door in the middle of the bus.
  const pole = Math.round(dry / 2);
  const x = w - pole + 24;
  near += rect(x - 2, VIEW.kerb - 84, 5, 92, '#6b7080') + circ(x, VIEW.kerb - 92, 17, '#ffffff') + circ(x, VIEW.kerb - 92, 13, '#3f7fb5') +
    `<text x="${x}" y="${VIEW.kerb - 86}" font-size="17" font-weight="800" fill="#fff" text-anchor="middle">3</text>` + rect(x - 14, VIEW.kerb + 6, 30, 7, '#8a8f9a', 3);
  return { w, pole, base, lights, near, spots };
}

/** Where along the lap each stop is, and how long the lap is, in the picture's units. */
export function measure(blocks: readonly Pick<Block, 'w' | 'pole'>[]): { stops: number[]; starts: number[]; length: number } {
  const starts: number[] = [];
  let at = 0;
  for (const b of blocks) {
    starts.push(at);
    at += b.w;
  }
  return { stops: blocks.map((b, i) => starts[i] + b.pole), starts, length: at };
}
/** Whether the tortoise is beside a building of this stop, and what the driver says about him. */
export const seesTortoise = (t: Tortoise, stop: number): boolean => placesAt(stop).some((p) => p.ref === t.ref);
