/**
 * The whole way on one map of the world, bent so that the way is straight: the roll lies along it, cut in twelve.
 * An oblique cylindrical map (degrees along the way, degrees to the side). Pure: numbers and SVG text only.
 */
import { BITES, along, type Point, type Stop } from './ehou';

type V = [number, number, number];
type Shape = readonly [color: string, path: string];
const RAD = Math.PI / 180;
const ball = (p: Point): V => [Math.cos(p.lat * RAD) * Math.cos(p.lon * RAD), Math.cos(p.lat * RAD) * Math.sin(p.lon * RAD), Math.sin(p.lat * RAD)];
const dot = (a: V, b: V) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

export interface Place {
  /** Degrees gone along the way, 0 to 360. */
  on: number;
  /** Degrees to the right of it, -90 to 90. */
  by: number;
}

/** From a place on the earth to the map whose middle line is the way that leaves `home` at `deg`. */
export function straighten(home: Point, deg: number): (p: Point) => Place {
  const h = ball(home);
  // A quarter of the way round is at a right angle to home.
  const d = ball(along(home, deg, (Math.PI / 2) * 6371));
  const right: V = [d[1] * h[2] - d[2] * h[1], d[2] * h[0] - d[0] * h[2], d[0] * h[1] - d[1] * h[0]];
  return (p) => {
    const v = ball(p);
    return { on: (Math.atan2(dot(v, d), dot(v, h)) / RAD + 360) % 360, by: Math.asin(Math.max(-1, Math.min(1, dot(v, right)))) / RAD };
  };
}

/** A ring of the earth as a line that never jumps from 360 back to 0. One that goes round the pole of the map is closed along the map's edge. */
export function unroll(ring: readonly Place[]): Place[] {
  const out: Place[] = [];
  let at = ring[0]!.on;
  for (const p of ring) {
    at += ((((p.on - at) % 360) + 540) % 360) - 180;
    out.push({ on: at, by: p.by });
  }
  const back = at + ((((ring[0]!.on - at) % 360) + 540) % 360) - 180;
  if (Math.abs(back - ring[0]!.on) > 180) {
    const edge = ring.reduce((n, p) => n + p.by, 0) > 0 ? 90 : -90;
    out.push({ on: back, by: ring[0]!.by }, { on: back, by: edge }, { on: ring[0]!.on, by: edge });
  }
  return out;
}

export interface MapSize {
  width: number;
  height: number;
  /** Along the width (a computer) instead of down the height (a phone: one begins at home and reads on). */
  lying: boolean;
}
export const UPRIGHT: MapSize = { width: 780, height: 1900, lying: false };
export const LYING: MapSize = { width: 1440, height: 640, lying: true };

/** How many degrees of the way the map shows before home and after coming back. */
const MARGIN = 13;
const perDeg = (s: MapSize) => (s.lying ? s.width : s.height - HEAD) / (360 + 2 * MARGIN);
/** The band over an upright map that holds its name. */
const HEAD = 130;

/** Where a place of the map stands in the picture. */
export function spotOn(s: MapSize, { on, by }: Place): [x: number, y: number] {
  const k = perDeg(s);
  return s.lying ? [(on + MARGIN) * k, s.height / 2 + by * k] : [s.width / 2 - by * k, HEAD + (on + MARGIN) * k];
}

/** The bent coasts were hard to know again without a name. Only lands far enough from the way that no place's name lies over them. */
const LANDS: readonly (Point & { name: string })[] = [
  { name: 'インド', lat: 21, lon: 78 }, { name: 'アフリカ', lat: -9, lon: 23 }, { name: 'アメリカ', lat: 39, lon: -98 },
];

const esc = (t: string) => t.replace(/[&<>]/g, (c) => `&#${c.charCodeAt(0)};`);

export interface MapParts {
  home: Point & { name: string };
  deg: number;
  year: number;
  way: string;
  course: readonly Stop[];
  /** The coastlines: tenths of a degree, lon and lat in turn. */
  land: readonly number[][];
  fillings: Readonly<Record<string, readonly Shape[]>>;
}

export function ehouMap({ home, deg, year, way, course, land, fillings }: MapParts, s: MapSize): string {
  const flat = straighten(home, deg);
  const line = (ring: readonly Point[]): string => {
    const open = unroll(ring.map(flat));
    return [-360, 0, 360].map((turn) => {
      const pts = open.map((p) => spotOn(s, { on: p.on + turn, by: p.by }));
      if (pts.every(([x, y]) => x < 0 || x > s.width || y < 0 || y > s.height)) return '';
      return `M${pts.map(([x, y]) => `${Math.round(x)} ${Math.round(y)}`).join('L')}Z`;
    }).join('');
  };
  const coast = land.map((r) => line(Array.from({ length: r.length / 2 }, (_, i) => ({ lon: r[i * 2]! / 10, lat: r[i * 2 + 1]! / 10 })))).join('');
  const cap = (lat: number, rough: number) => line(Array.from({ length: 120 }, (_, i) => ({ lat: lat + rough * Math.sin(i * 1.26), lon: i * 3 })));

  const size = s.lying ? 40 : 54;
  const rows = Array.from({ length: BITES + 1 }, (_, i) => {
    const stop = course[i - 1];
    const spot = stop?.spot;
    const [x, y] = spotOn(s, { on: (360 * i) / BITES, by: 0 });
    const inside = spot ? fillings[spot.name] : undefined;
    const roll = `<g transform="translate(${Math.round(x)} ${Math.round(y)}) scale(${size / 100})"><circle r="100" fill="#14181a"/><circle r="90" fill="#fbf8ee"/>${
      inside ? inside.map(([color, path]) => `<path d="${path}" fill="${color}"/>`).join('') : '<path d="M-60 8L0 -50 60 8H42V52H-42V8Z" fill="#c8452f"/>'
    }</g>`;
    const name = esc(spot?.name ?? home.name);
    const under = esc(spot?.land ?? (i ? '4万km' : '出発'));
    let words: string;
    if (s.lying) {
      // Names stand over and under the roll in turn, or the long ones would touch.
      const top = i % 2 ? y - size - 40 : y + size + 32;
      const end = i === 0 ? 'start' : i === BITES ? 'end' : 'middle';
      const tx = Math.round(i === 0 ? 12 : i === BITES ? s.width - 12 : x);
      words = `<text x="${tx}" y="${top}" text-anchor="${end}" font-size="21">${name}</text><text x="${tx}" y="${top + 24}" text-anchor="${end}" font-size="17">${under}</text>`;
    } else {
      const left = stop?.side === '右'; // its name stands on the side where the place is; one goes down the map, so right is left
      const tx = Math.round(x + (left ? -1 : 1) * (size + 18));
      words = `<text x="${tx}" y="${Math.round(y)}" text-anchor="${left ? 'end' : 'start'}" font-size="${Math.min(34, Math.floor(300 / name.length))}">${name}</text><text x="${tx}" y="${Math.round(y) + 34}" text-anchor="${left ? 'end' : 'start'}" font-size="26">${under}</text>`;
    }
    return { roll, words };
  });
  const [ax, ay] = spotOn(s, { on: -MARGIN, by: 0 });
  const [bx, by] = spotOn(s, { on: 360 + MARGIN, by: 0 });
  const title = `${esc(home.name)}から${way}へまっすぐ`;
  const head = s.lying
    ? `<text x="24" y="48" font-size="30">${title}</text><text x="${s.width - 24}" y="${s.height - 20}" text-anchor="end" font-size="17">${year}年の恵方　ai.degucha.com/tools/ehou/</text>`
    : `<rect width="${s.width}" height="${HEAD}" fill="#14181a"/><text x="32" y="62" font-size="44">${title}</text><text x="32" y="106" font-size="26">${year}年の恵方　ai.degucha.com/tools/ehou/</text>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${s.width} ${s.height}" width="${s.width}" height="${s.height}" font-family="'Hiragino Sans','Yu Gothic','Noto Sans JP','Noto Sans CJK JP',sans-serif" font-weight="700">` +
    `<defs><clipPath id="l"><path d="${coast}"/></clipPath></defs><rect width="100%" height="100%" fill="#1d5f8a"/>` +
    `<g clip-path="url(#l)"><rect width="100%" height="100%" fill="#6f9a52"/><path d="${cap(51, 2)}${cap(-61, 0)}" fill="#f1f4f2"/></g>` +
    `<path d="M${ax} ${ay}L${bx} ${by}" stroke="#14181a" stroke-width="${size * 0.9}"/>` +
    `<g fill="#fff" fill-opacity=".72" text-anchor="middle" font-size="${s.lying ? 17 : 24}">${LANDS.map(({ name, ...p }) => {
      const [x, y] = spotOn(s, flat(p));
      return `<text x="${Math.round(x)}" y="${Math.round(y)}">${name}</text>`;
    }).join('')}</g>` +
    rows.map((r) => r.roll).join('') +
    `<g fill="#fff" stroke="#0b1030" stroke-width="6" stroke-linejoin="round" paint-order="stroke">${rows.map((r) => r.words).join('')}${head}</g></svg>`;
}
