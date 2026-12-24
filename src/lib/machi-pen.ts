/**
 * The tools 町の地図 is drawn with (machi-art.ts and machi-saka.ts): the shapes, the trees and houses
 * that come back everywhere, and the sheet a district is being drawn on.
 */
import { wet, type Shape } from './machi-ground';

export interface Art {
  base: string;
  lights: string;
}

export const INK = '#2a2c36';
export const SNOW = '#ffffff';
export const GRASS = '#cfe0b4';
export const PAVE = '#dcd6c6';
export const ROAD = '#f7f3ea';
export const GLOW = '#ffd45c';

export let base: string[] = [];
export let lights: string[] = [];

/** The district being drawn without its land, or ''. */
export let bare = '';

export const put = (s: string) => void base.push(s);
/** Land: only for a picture that stands alone. */
export const land = (s: string) => void (bare || base.push(s));
/** Shown on one shape of the map only: `off('tall', …)` stays away from phones. */
export const off = (shape: Shape, s: string) => `<g class="off-${shape}">${s}</g>`;
/** Classes that take a tree or a lamp out of the water, on either shape of the map. */
export function dry(x: number, y: number, draw: () => void) {
  const off = bare ? (['wide', 'tall'] as Shape[]).filter((s) => wet(s, bare, x, y)).map((s) => `off-${s}`) : [];
  if (off.length === 2) return;
  const [from, glow] = [base.length, lights.length];
  draw();
  if (!off.length) return;
  for (const [list, i] of [[base, from], [lights, glow]] as const)
    if (list.length > i) list.splice(i, list.length, `<g class="${off[0]}">${list.slice(i).join('')}</g>`);
}
/** Draws a whole building some way to the side of where it was first put. */
export function moved(dx: number, draw: () => void) {
  const [from, glow] = [base.length, lights.length];
  draw();
  for (const [list, i] of [[base, from], [lights, glow]] as const)
    if (list.length > i) list.splice(i, list.length, `<g transform="translate(${dx})">${list.slice(i).join('')}</g>`);
}
/** On 地球のうらがわ a house hangs from the ground by its foot, so far above the place it belongs to. */
export const LIFT = 108;
/** Houses for other pages (shadows, streets) stand up wherever they come from. */
let upright = false;
export const standUp = (on: boolean) => void (upright = on);
/** Draws something standing at (x, y) and hangs it upside down over that place; there is no snow on that side. */
export function hung(x: number, y: number, draw: () => void) {
  const [from, glow] = [base.length, lights.length];
  draw();
  for (const [list, i] of [[base, from], [lights, glow]] as const) {
    if (list.length === i) continue;
    const s = list.slice(i).join('').replace(/<(?:path|rect) class="yuki"[^>]*\/>/g, '');
    list.splice(i, list.length, upright ? s : `<g transform="rotate(180 ${x} ${y - LIFT / 2})">${s}</g>`);
  }
}
/**
 * What is drawn next belongs to these places (the refs of machi.ts), until the next call. The
 * pages that show the town being built (/machi/dekiru-made/) hide and raise these groups.
 * Trees, lamps, roads and the ground belong to nobody.
 */
export function at(...refs: string[]) {
  const mark = `</g><g${refs.length ? ` data-b="${refs.join(' ')}"` : ''}>`;
  base.push(mark);
  lights.push(mark);
}
/** One picture from the pieces, without the groups nothing was drawn in. */
export const joined = (pieces: readonly string[]) => `<g>${pieces.join('')}</g>`.replace(/<g(?: data-b="[^"]*")?><\/g>/g, '');
export const rect = (x: number, y: number, w: number, h: number, f: string, r = 0) => `<rect x="${x}" y="${y}" width="${w}" height="${h}"${r ? ` rx="${r}"` : ''} fill="${f}"/>`;
export const circ = (x: number, y: number, r: number, f: string) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}"/>`;
export const path = (d: string, f: string) => `<path d="${d}" fill="${f}"/>`;
export const line = (d: string, s: string, w: number, extra = '') => `<path d="${d}" fill="none" stroke="${s}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${extra}/>`;
export const words = (x: number, y: number, t: string, size: number, f: string) => `<text x="${x}" y="${y}" font-size="${size}" fill="${f}" text-anchor="middle" font-weight="800">${t}</text>`;
export const light = (x: number, y: number, w: number, h: number, r = 2) => void lights.push(rect(x, y, w, h, GLOW, r));

export function pane(x: number, y: number, w: number, h: number, lit = true) {
  put(rect(x, y, w, h, '#7f9db0', 2));
  put(rect(x, y, w, h * 0.45, '#a9c4d2', 2));
  if (lit) light(x, y, w, h);
}
/** Roof ridge along the front, with a cap of snow in winter. */
export function gable(x: number, y: number, w: number, rise: number, f: string, over = 10) {
  put(path(`M${x - w / 2 - over} ${y}L${x - w / 2 + rise * 0.7} ${y - rise}H${x + w / 2 - rise * 0.7}L${x + w / 2 + over} ${y}Z`, f));
  const top = [x - w / 2 + rise * 0.7, x + w / 2 - rise * 0.7];
  const low = [x - w / 2 + rise * 0.24, x + w / 2 - rise * 0.24];
  const n = Math.max(3, Math.round((low[1] - low[0]) / 24));
  const step = (low[0] - low[1]) / n;
  const drips = Array.from({ length: n }, (_, i) => `q${step / 2} ${i % 2 ? 7 : 15} ${step} 0`).join('');
  put(`<path class="yuki" d="M${low[0]} ${y - rise * 0.62}L${top[0]} ${y - rise}H${top[1]}L${low[1]} ${y - rise * 0.62}${drips}Z" fill="${SNOW}"/>`);
}
export function flatRoof(x: number, y: number, w: number, f: string) {
  put(rect(x - w / 2 - 4, y - 8, w + 8, 10, f, 2));
  put(`<rect class="yuki" x="${x - w / 2 - 2}" y="${y - 13}" width="${w + 4}" height="7" rx="3.5" fill="${SNOW}"/>`);
}
export function shade(x: number, y: number, w: number) {
  put(`<ellipse cx="${x + 6}" cy="${y}" rx="${w / 2 + 10}" ry="9" fill="#1c2430" opacity=".13"/>`);
}
export function tree(x: number, y: number, s = 1, f = '#6f9a5a') {
  dry(x, y, () => {
    put(rect(x - 3 * s, y - 18 * s, 6 * s, 18 * s, '#7a5b41'));
    put(circ(x, y - 34 * s, 20 * s, f) + circ(x - 8 * s, y - 40 * s, 8 * s, '#ffffff22'));
    put(`<path class="yuki" d="M${x - 17 * s} ${y - 43 * s}a20 20 0 0 1 ${34 * s} 0q-${9 * s} ${7 * s}-${17 * s} 1t-${17 * s}-1Z" fill="${SNOW}"/>`);
  });
}
export function pine(x: number, y: number, s = 1, f = '#4f7a5d') {
  dry(x, y, () => {
    put(rect(x - 3 * s, y - 10 * s, 6 * s, 10 * s, '#6b4f3a'));
    put(path(`M${x - 22 * s} ${y - 8 * s}L${x} ${y - 46 * s}L${x + 22 * s} ${y - 8 * s}Z`, f) + path(`M${x - 16 * s} ${y - 32 * s}L${x} ${y - 66 * s}L${x + 16 * s} ${y - 32 * s}Z`, f));
    put(`<path class="yuki" d="M${x - 10 * s} ${y - 46 * s}L${x} ${y - 66 * s}L${x + 10 * s} ${y - 46 * s}q-5 5-10 0t-10 0Z" fill="${SNOW}"/>`);
  });
}
/** An ordinary house: wall, roof, a door and a window. Returns nothing: it is drawn. */
export function house(x: number, y: number, w: number, h: number, wall: string, roof: string, open: 'door' | 'none' = 'door') {
  shade(x, y, w);
  put(rect(x - w / 2, y - h, w, h, wall));
  gable(x, y - h, w, 34, roof);
  if (open === 'door') {
    put(rect(x - w / 2 + 14, y - 44, 26, 44, '#8a5a3c', 2) + circ(x - w / 2 + 34, y - 22, 2, '#f1d9a0'));
    pane(x + 4, y - h + 18, w / 2 - 20, 30);
  }
}
export function shop(x: number, y: number, w: number, h: number, wall: string, stripe: string, sign: string) {
  shade(x, y, w);
  put(rect(x - w / 2, y - h, w, h, wall));
  flatRoof(x, y - h, w, INK);
  put(rect(x - w / 2 + 8, y - h + 8, w - 16, 26, stripe, 3) + words(x, y - h + 27, sign, 17, '#ffffff'));
  pane(x - w / 2 + 10, y - 58, w * 0.52, 44, false);
  lights.push(`<rect x="${x - w / 2 + 10}" y="${y - 58}" width="${w * 0.52}" height="44" rx="2" fill="${GLOW}" opacity=".72"/>`);
  put(rect(x + w / 2 - 42, y - 58, 30, 58, '#9db7c4', 2));
  light(x + w / 2 - 42, y - 58, 30, 58);
}
export function car(x: number, y: number, f: string, sign: string) {
  shade(x, y, 124);
  put(rect(x - 62, y - 66, 82, 56, f, 5) + path(`M${x + 20} ${y - 48}h22q6 0 9 7l9 17v14H${x + 20}Z`, f));
  put(path(`M${x + 27} ${y - 42}h13q4 0 6 5l5 12H${x + 27}Z`, '#b9d3de') + words(x - 21, y - 31, sign, 19, '#ffffff'));
  for (const w of [x - 38, x + 36]) put(circ(w, y - 9, 11, INK) + circ(w, y - 9, 4.5, '#cfd3da'));
  lights.push(path(`M${x + 60} ${y - 22}l58-16v40Z`, '#ffe9a566') + circ(x + 58, y - 20, 4, GLOW));
}
export function block(x: number, y: number, w: number, floors: number, cols: number, wall: string, no: string, wash = false) {
  const h = floors * 27 + 14;
  shade(x, y, w);
  put(rect(x - w / 2, y - h, w, h, wall));
  flatRoof(x, y - h, w, '#8b94a0');
  const cw = (w - 34) / cols;
  for (let f = 0; f < floors; f++)
    for (let c = 0; c < cols; c++) {
      const px = x - w / 2 + 8 + c * cw;
      const py = y - h + 11 + f * 27;
      pane(px, py, cw - 6, 13, (f * 3 + c * 5) % 4 !== 0);
      put(rect(px - 1, py + 13, cw - 4, 7, '#ffffffaa'));
      if (wash) for (let i = 0; i < 3; i++) put(rect(px + 2 + i * 8, py + 6, 6, 10, ['#e76f51', '#ffffff', '#4a7fb5', '#f2c14e', '#7a9e5f'][(f + c * 2 + i) % 5], 1));
    }
  put(rect(x + w / 2 - 22, y - h + 8, 15, h - 8, '#00000012') + words(x + w / 2 - 14, y - h + 30, no, 17, INK));
}

/** Ground and roads, the same at every edge. */
export function ground(f: string, down: string = ROAD) {
  if (bare) return;
  put(rect(0, 0, 720, 560, f));
  put(`<rect class="yuki" width="720" height="560" fill="#ffffff" opacity=".45"/>`);
  put(rect(226, 0, 32, 560, down) + rect(0, 252, 720, 36, ROAD));
  put(line('M12 270H708', '#d9d1bf', 2, ' stroke-dasharray="14 16"'));
}
export function lamp(x: number, y: number) {
  dry(x, y, () => {
    put(line(`M${x} ${y}V${y - 58}h14`, '#5d6470', 4) + rect(x + 8, y - 60, 14, 6, '#5d6470', 3));
    lights.push(path(`M${x + 9} ${y - 54}h12l16 56H${x - 8}Z`, '#ffe08a3d') + rect(x + 8, y - 56, 14, 5, GLOW, 2));
  });
}

/** A clean sheet for a district; `without` = its id when it is drawn without its land. */
export function clean(without: string) {
  base = [];
  lights = [];
  bare = without;
}
