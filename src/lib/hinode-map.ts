/** The map of a morning on /tools/hatsuhinode/: dots for places, and the edge of the sunlight. */
import { morningLon } from './hinode';

const WEST = 121.6;
const EAST = 147.6;
const NORTH = 46.6;
const SOUTH = 23.3;
const K = 27;
const SQUEEZE = Math.cos((36 * Math.PI) / 180);
export const MAP = { w: Math.round((EAST - WEST) * SQUEEZE * K), h: Math.round((NORTH - SOUTH) * K) };
export const mapX = (lon: number): number => Math.round((lon - WEST) * SQUEEZE * K * 10) / 10;
export const mapY = (lat: number): number => Math.round((NORTH - lat) * K * 10) / 10;

/** Places written on the map: the word, and where it stands from its dot (left of it when negative). */
export const NAMED: Record<string, [string, number, number]> = {
  nemuro: ['根室', -1, -14], sapporo: ['札幌', -11, 5], sendai: ['仙台', 11, 5], choshi: ['犬吠埼', 11, 8], fuji: ['富士山', 2, 44],
  osaka: ['大阪', -2, 40], fukuoka: ['福岡', -2, -28], naha: ['那覇', 12, 6], yonaguni: ['与那国島', 0, -24], hahajima: ['母島', -11, 6], niigata: ['新潟', -24, -6],
};

/** Everything east of the edge of morning. */
export function morningPath(ms: number): string {
  const points: string[] = [];
  for (let lat = NORTH; lat >= SOUTH - 1; lat -= 1.5) points.push(`${Math.min(MAP.w + 40, mapX(morningLon(ms, lat)))} ${mapY(lat)}`);
  return `M${points.join('L')}L${MAP.w + 40} ${MAP.h + 20}L${MAP.w + 40} -20Z`;
}
