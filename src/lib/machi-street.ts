/**
 * The street under 町ができるまで: every building in the order it went up, the newest first, down to the empty lot.
 * Build time only. The houses of one day are one picture (src/pages/machi/ie-[day].svg.ts), each in a cell of its own;
 * the page shows one cell of it for each house, so that a day is one request and the page stays light.
 */
import { DISTRICTS, type PlaceRef } from './machi';
import { housesOf } from './machi-art';
import type { HistoryRun } from './machi-history';

/** One cell, in the units of the map: a house stands on its lower edge, in the middle. */
export const CELL = { w: 208, h: 200, foot: 186 } as const;

export interface StreetDay {
  /** YYYY-MM-DD */
  date: string;
  /** In the order they went up that day, the latest first. */
  refs: PlaceRef[];
}
/** The days on which something went up, the latest first. */
export function streetOf(runs: readonly Pick<HistoryRun, 'date' | 'built'>[]): StreetDay[] {
  const days = new Map<string, PlaceRef[]>();
  for (const r of runs) if (r.built.length) days.set(r.date, [...r.built.toReversed(), ...(days.get(r.date) ?? [])]);
  return [...days].map(([date, refs]) => ({ date, refs })).toSorted((a, b) => b.date.localeCompare(a.date));
}

/** The sky over cell `i` of `n` (0 the newest): from today's daylight back into the night before the first house. */
export function skyOf(i: number, n: number): { sky: string; dark: boolean } {
  const t = n > 1 ? i / (n - 1) : 0;
  const stops = [[0.86, 0.045, 225], [0.8, 0.07, 235], [0.62, 0.09, 262], [0.42, 0.09, 275], [0.25, 0.05, 272]] as const;
  const at = t * (stops.length - 1);
  const k = Math.min(stops.length - 2, Math.floor(at));
  const mix = (j: 0 | 1 | 2) => stops[k]![j] + (stops[k + 1]![j] - stops[k]![j]) * (at - k);
  const l = mix(0);
  return { sky: `oklch(${l.toFixed(3)} ${mix(1).toFixed(3)} ${mix(2).toFixed(1)})`, dark: l < 0.66 };
}

/** The houses of one day side by side. */
export function dayPicture(refs: readonly PlaceRef[]): string {
  const art = new Map<string, ReturnType<typeof housesOf>>();
  const cells = refs.map((ref, i) => {
    const district = DISTRICTS.find((d) => d.places.some((p) => p.ref === ref))!;
    if (!art.has(district.id)) art.set(district.id, housesOf(district.id));
    const { x, y } = district.places.find((p) => p.ref === ref)!;
    const house = [...art.get(district.id)!].find(([key]) => key.split(' ').includes(ref))?.[1].base ?? '';
    return `<svg x="${i * CELL.w}" width="${CELL.w}" height="${CELL.h}" viewBox="${x - CELL.w / 2} ${y - CELL.foot} ${CELL.w} ${CELL.h}">${house}</svg>`;
  });
  const w = refs.length * CELL.w;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${CELL.h}" viewBox="0 0 ${w} ${CELL.h}" font-family="sans-serif">${cells.join('')}</svg>`;
}
