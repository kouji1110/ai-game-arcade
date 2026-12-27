/** Build time only: every building of 町の地図 on one sheet, and what the page needs to know about it. */
import { DISTRICTS, PLACES, TILE, placeId, type PlaceRef } from './machi';
import { housesOf } from './machi-art';
import { origins, streamLine } from './machi-ground';
import { HIGH } from './bus/street';
import { CELL, cellAt, type Side } from './kanransha';

export interface House {
  refs: PlaceRef[];
  /** From the middle of the map. */
  x: number;
  /** The way from the wheel. */
  d: number;
  side: Side;
  /** Drawn so many times larger than it is on the sheet: the hill of the bell and the platform are wider than a cell. */
  k: number;
}
/* 海の底 is left out too: nothing under the water, or on the other side of the earth, can be seen from the wheel. */
const WIDE: Readonly<Record<string, number>> = { 'page:kane/': 1.65, 'story:sanpun-dake-rainen': 1.35 };
const AT = origins('wide').at;
/** The wheel stands in the upper row of its district; what is beside it there is not in the window. */
const HERE = AT.yuen[1] + 300;

interface Cut extends House { base: string; lights: string }
const cuts: Cut[] = DISTRICTS.filter((d) => d.id !== 'yuen' && d.id !== 'ryuhyo' && d.id !== 'fune' && d.id !== 'kujira' && d.id !== 'shizunda' && d.id !== 'kaitei' && d.id !== 'chika' && d.id !== 'shiwa' && d.id !== 'mae' && d.id !== 'fukaeki' && d.id !== 'yu' && d.id !== 'manaka' && d.id !== 'uragawa').flatMap((district) => {
  const [ox, oy] = AT[district.id];
  const art = housesOf(district.id);
  const done = new Set<string>();
  return district.places.flatMap((at): Cut[] => {
    // One house may hold two works (the bath).
    const [key, one] = [...art].find(([k]) => k.split(' ').includes(at.ref)) ?? [];
    if (!key || !one || done.has(key)) return [];
    done.add(key);
    const refs = key.split(' ');
    const both = PLACES.filter((p) => refs.includes(p.ref));
    const x = both.reduce((n, p) => n + p.x, 0) / both.length;
    const y = at.y;
    const k = WIDE[at.ref] ?? 1;
    const up = Math.min(CELL.foot * k, HIGH[at.ref] ?? CELL.foot * k);
    const id = placeId(at.ref);
    const clip = `<clipPath id="k-${id}"><rect x="${x - (CELL.w / 2 - 2) * k}" y="${y - up + 2}" width="${(CELL.w - 4) * k}" height="${up + CELL.h - CELL.foot - 4}"/></clipPath>`;
    const put = (s: string, i: number) => `<g transform="translate(${cellAt(i).x + CELL.w / 2 - x / k} ${cellAt(i).y + CELL.foot - y / k}) scale(${1 / k})">${clip}<g clip-path="url(#k-${id})">${s}</g></g>`;
    const far = oy + y;
    return [{ refs, x: ox + x - TILE.w, d: Math.abs(HERE - far), side: far < HERE ? 'town' : 'sea', k, base: put(one.base, 0), lights: put(one.lights, 0) }];
  });
});
const moved = (s: string, i: number) => `<g transform="translate(${cellAt(i).x} ${cellAt(i).y})">${s}</g>`;
const sheet = (pick: 'base' | 'lights') => {
  const [w, h] = [CELL.cols * CELL.w, Math.ceil(cuts.length / CELL.cols) * CELL.h];
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" font-family="sans-serif">${cuts.map((c, i) => moved(c[pick], i)).join('')}</svg>`;
};
export const baseSheet = () => sheet('base');
export const lightSheet = () => sheet('lights');

/** In the order of the sheet. */
export const HOUSES: readonly House[] = cuts.map(({ refs, x, d, side, k }) => ({ refs, x, d, side, k }));

/** The land as lines on the map: [from the middle, way from the wheel]. */
export const LAND = {
  stream: streamLine('wide').map(([x, y]) => [Math.round(x - TILE.w), Math.round(HERE - y)] as const).filter(([, d]) => d > 0),
  roads: [...new Set(Object.values(AT).map(([, y]) => y))].map((y) => HERE - y - 270).filter((d) => d > 40),
  bay: ([[0, 20], [0, 214], [-116, 268], [-140, 352], [-124, 410], [-154, 550], [0, 572], [0, 630], [-300, 622], [-430, 560], [-402, 470], [-290, 392], [-268, 210], [-200, 110]] as const)
    .map(([x, y]) => [x + TILE.w, HERE - AT.kawa[1] - y] as const),
  tail: HERE - AT.yokocho[1] - 40,
};
