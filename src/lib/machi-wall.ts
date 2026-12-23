/** The foot of the hill above 坂の下: a stone wall, and the steep pieces of the roads that come down through it. Part of the land. */

/** Height of the wall's top in the district's own picture. */
export const WALL = 34;

const stroke = (d: string, s: string, w: number, dash = '') => `<path d="${d}" fill="none" stroke="${s}" stroke-width="${w}"${dash && ` stroke-dasharray="${dash}"`}/>`;

/** From one x to another, open where the roads (their middles) come through. */
export function stoneWall(from: number, till: number, y: number, roads: readonly number[]): string {
  let out = '';
  let x = from;
  for (const end of [...roads.map((r) => r - 22), till]) {
    if (end > x) {
      const w = end - x;
      // The joints between the stones are two dashed lines, as high as a stone.
      out += `<rect x="${x}" y="${y}" width="${w}" height="17" rx="3" fill="#bdb6a6"/>` + stroke(`M${x} ${y + 8.5}h${w}`, '#a29a89', 1.6) +
        stroke(`M${x + 14} ${y + 4.5}h${w - 20}M${x + 35} ${y + 12.5}h${w - 40}`, '#a29a89', 8, '1.6 40.4') +
        `<rect class="yuki" x="${x - 2}" y="${y - 5}" width="${w + 4}" height="8" rx="4" fill="#fff"/>`;
    }
    x = end + 44;
  }
  return out;
}
/** Rings pressed into the concrete, as on every steep road in this country. */
export function steep(x: number, y: number, rows: number): string {
  const long = (rows - 1) * 10;
  const d = `M${(x - 9).toFixed(1)} ${y}v${long}m9 ${5 - long}v${long}m9 ${-5 - long}v${long}`;
  return `<g stroke-linecap="round">${stroke(d, '#d3cab7', 7.6, '0 10')}${stroke(d, '#f7f3ea', 4.6, '0 10')}</g>`;
}
