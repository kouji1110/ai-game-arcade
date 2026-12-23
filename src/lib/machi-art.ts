/**
 * The drawing of 町の地図: flat pictures of 720×560 that join at their edges. A road leaves
 * every picture left and right at y 270, and up and down at x 242, so the grid can be two
 * columns on a wide screen and one on a phone. The pass (touge) is one picture of 1440, two
 * such halves side by side. `lights` is drawn on top after dark.
 * The map itself asks for the buildings only (`bare`): there the land is one picture for the
 * whole town (machi-ground.ts), and trees that would stand in its stream are marked.
 */
import { wet, type Shape } from './machi-ground';

export interface Art {
  base: string;
  lights: string;
}

const INK = '#2a2c36';
const SNOW = '#ffffff';
const GRASS = '#cfe0b4';
const PAVE = '#dcd6c6';
const ROAD = '#f7f3ea';
const GLOW = '#ffd45c';

let base: string[] = [];
let lights: string[] = [];

/** The district being drawn without its land, or ''. */
let bare = '';

const put = (s: string) => void base.push(s);
/** Land: only for a picture that stands alone. */
const land = (s: string) => void (bare || base.push(s));
/** Classes that take a tree or a lamp out of the water, on either shape of the map. */
function dry(x: number, y: number, draw: () => void) {
  const off = bare ? (['wide', 'tall'] as Shape[]).filter((s) => wet(s, bare, x, y)).map((s) => `off-${s}`) : [];
  if (off.length === 2) return;
  const [from, glow] = [base.length, lights.length];
  draw();
  if (!off.length) return;
  for (const [list, i] of [[base, from], [lights, glow]] as const)
    if (list.length > i) list.splice(i, list.length, `<g class="${off[0]}">${list.slice(i).join('')}</g>`);
}
/** Draws a whole building some way to the side of where it was first put. */
function moved(dx: number, draw: () => void) {
  const [from, glow] = [base.length, lights.length];
  draw();
  for (const [list, i] of [[base, from], [lights, glow]] as const)
    if (list.length > i) list.splice(i, list.length, `<g transform="translate(${dx})">${list.slice(i).join('')}</g>`);
}
/**
 * What is drawn next belongs to these places (the refs of machi.ts), until the next call. The
 * pages that show the town being built (/machi/dekiru-made/) hide and raise these groups.
 * Trees, lamps, roads and the ground belong to nobody.
 */
function at(...refs: string[]) {
  const mark = `</g><g${refs.length ? ` data-b="${refs.join(' ')}"` : ''}>`;
  base.push(mark);
  lights.push(mark);
}
/** One picture from the pieces, without the groups nothing was drawn in. */
const joined = (pieces: readonly string[]) => `<g>${pieces.join('')}</g>`.replace(/<g(?: data-b="[^"]*")?><\/g>/g, '');
const rect = (x: number, y: number, w: number, h: number, f: string, r = 0) => `<rect x="${x}" y="${y}" width="${w}" height="${h}"${r ? ` rx="${r}"` : ''} fill="${f}"/>`;
const circ = (x: number, y: number, r: number, f: string) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}"/>`;
const path = (d: string, f: string) => `<path d="${d}" fill="${f}"/>`;
const line = (d: string, s: string, w: number, extra = '') => `<path d="${d}" fill="none" stroke="${s}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${extra}/>`;
const words = (x: number, y: number, t: string, size: number, f: string) => `<text x="${x}" y="${y}" font-size="${size}" fill="${f}" text-anchor="middle" font-weight="800">${t}</text>`;
const light = (x: number, y: number, w: number, h: number, r = 2) => void lights.push(rect(x, y, w, h, GLOW, r));

function pane(x: number, y: number, w: number, h: number, lit = true) {
  put(rect(x, y, w, h, '#7f9db0', 2));
  put(rect(x, y, w, h * 0.45, '#a9c4d2', 2));
  if (lit) light(x, y, w, h);
}
/** Roof ridge along the front, with a cap of snow in winter. */
function gable(x: number, y: number, w: number, rise: number, f: string, over = 10) {
  put(path(`M${x - w / 2 - over} ${y}L${x - w / 2 + rise * 0.7} ${y - rise}H${x + w / 2 - rise * 0.7}L${x + w / 2 + over} ${y}Z`, f));
  const top = [x - w / 2 + rise * 0.7, x + w / 2 - rise * 0.7];
  const low = [x - w / 2 + rise * 0.24, x + w / 2 - rise * 0.24];
  const n = Math.max(3, Math.round((low[1] - low[0]) / 24));
  const step = (low[0] - low[1]) / n;
  const drips = Array.from({ length: n }, (_, i) => `q${step / 2} ${i % 2 ? 7 : 15} ${step} 0`).join('');
  put(`<path class="yuki" d="M${low[0]} ${y - rise * 0.62}L${top[0]} ${y - rise}H${top[1]}L${low[1]} ${y - rise * 0.62}${drips}Z" fill="${SNOW}"/>`);
}
function flatRoof(x: number, y: number, w: number, f: string) {
  put(rect(x - w / 2 - 4, y - 8, w + 8, 10, f, 2));
  put(`<rect class="yuki" x="${x - w / 2 - 2}" y="${y - 13}" width="${w + 4}" height="7" rx="3.5" fill="${SNOW}"/>`);
}
function shade(x: number, y: number, w: number) {
  put(`<ellipse cx="${x + 6}" cy="${y}" rx="${w / 2 + 10}" ry="9" fill="#1c2430" opacity=".13"/>`);
}
function tree(x: number, y: number, s = 1, f = '#6f9a5a') {
  dry(x, y, () => {
    put(rect(x - 3 * s, y - 18 * s, 6 * s, 18 * s, '#7a5b41'));
    put(circ(x, y - 34 * s, 20 * s, f) + circ(x - 8 * s, y - 40 * s, 8 * s, '#ffffff22'));
    put(`<path class="yuki" d="M${x - 17 * s} ${y - 43 * s}a20 20 0 0 1 ${34 * s} 0q-${9 * s} ${7 * s}-${17 * s} 1t-${17 * s}-1Z" fill="${SNOW}"/>`);
  });
}
function pine(x: number, y: number, s = 1, f = '#4f7a5d') {
  dry(x, y, () => {
    put(rect(x - 3 * s, y - 10 * s, 6 * s, 10 * s, '#6b4f3a'));
    put(path(`M${x - 22 * s} ${y - 8 * s}L${x} ${y - 46 * s}L${x + 22 * s} ${y - 8 * s}Z`, f) + path(`M${x - 16 * s} ${y - 32 * s}L${x} ${y - 66 * s}L${x + 16 * s} ${y - 32 * s}Z`, f));
    put(`<path class="yuki" d="M${x - 10 * s} ${y - 46 * s}L${x} ${y - 66 * s}L${x + 10 * s} ${y - 46 * s}q-5 5-10 0t-10 0Z" fill="${SNOW}"/>`);
  });
}
/** An ordinary house: wall, roof, a door and a window. Returns nothing: it is drawn. */
function house(x: number, y: number, w: number, h: number, wall: string, roof: string, open: 'door' | 'none' = 'door') {
  shade(x, y, w);
  put(rect(x - w / 2, y - h, w, h, wall));
  gable(x, y - h, w, 34, roof);
  if (open === 'door') {
    put(rect(x - w / 2 + 14, y - 44, 26, 44, '#8a5a3c', 2) + circ(x - w / 2 + 34, y - 22, 2, '#f1d9a0'));
    pane(x + 4, y - h + 18, w / 2 - 20, 30);
  }
}
function shop(x: number, y: number, w: number, h: number, wall: string, stripe: string, sign: string) {
  shade(x, y, w);
  put(rect(x - w / 2, y - h, w, h, wall));
  flatRoof(x, y - h, w, INK);
  put(rect(x - w / 2 + 8, y - h + 8, w - 16, 26, stripe, 3) + words(x, y - h + 27, sign, 17, '#ffffff'));
  pane(x - w / 2 + 10, y - 58, w * 0.52, 44, false);
  lights.push(`<rect x="${x - w / 2 + 10}" y="${y - 58}" width="${w * 0.52}" height="44" rx="2" fill="${GLOW}" opacity=".72"/>`);
  put(rect(x + w / 2 - 42, y - 58, 30, 58, '#9db7c4', 2));
  light(x + w / 2 - 42, y - 58, 30, 58);
}
function car(x: number, y: number, f: string, sign: string) {
  shade(x, y, 124);
  put(rect(x - 62, y - 66, 82, 56, f, 5) + path(`M${x + 20} ${y - 48}h22q6 0 9 7l9 17v14H${x + 20}Z`, f));
  put(path(`M${x + 27} ${y - 42}h13q4 0 6 5l5 12H${x + 27}Z`, '#b9d3de') + words(x - 21, y - 31, sign, 19, '#ffffff'));
  for (const w of [x - 38, x + 36]) put(circ(w, y - 9, 11, INK) + circ(w, y - 9, 4.5, '#cfd3da'));
  lights.push(path(`M${x + 60} ${y - 22}l58-16v40Z`, '#ffe9a566') + circ(x + 58, y - 20, 4, GLOW));
}
function block(x: number, y: number, w: number, floors: number, cols: number, wall: string, no: string, wash = false) {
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
function ground(f: string, down: string = ROAD) {
  if (bare) return;
  put(rect(0, 0, 720, 560, f));
  put(`<rect class="yuki" width="720" height="560" fill="#ffffff" opacity=".45"/>`);
  put(rect(226, 0, 32, 560, down) + rect(0, 252, 720, 36, ROAD));
  put(line('M12 270H708', '#d9d1bf', 2, ' stroke-dasharray="14 16"'));
}
function lamp(x: number, y: number) {
  dry(x, y, () => {
    put(line(`M${x} ${y}V${y - 58}h14`, '#5d6470', 4) + rect(x + 8, y - 60, 14, 6, '#5d6470', 3));
    lights.push(path(`M${x + 9} ${y - 54}h12l16 56H${x - 8}Z`, '#ffe08a3d') + rect(x + 8, y - 56, 14, 5, GLOW, 2));
  });
}

/** A small car in the queue, facing left, with its brake lights on. */
function queued(x: number, y: number, f: string) {
  put(rect(x, y - 15, 31, 11, f, 4) + path(`M${x + 8} ${y - 14}l5-8h11l4 8Z`, f) + path(`M${x + 12} ${y - 15}l3-5h7l2 5Z`, '#b9d3de'));
  put(circ(x + 7, y - 3, 4, INK) + circ(x + 24, y - 3, 4, INK) + rect(x + 28, y - 13, 5, 7, '#e5352b', 1.5) + circ(x + 31, y - 10, 7, '#e5352b33'));
  lights.push(circ(x + 31, y - 10, 7, '#ff3b2f55') + rect(x + 28, y - 13, 4, 6, '#ff5a45', 1.5));
}
function sheep(x: number, y: number, s = 1) {
  put(line(`M${x - 9 * s} ${y + 8 * s}v${9 * s}M${x + 9 * s} ${y + 8 * s}v${9 * s}`, INK, 4 * s));
  for (const [dx, dy, r] of [[-11, 1, 10], [0, -5, 12], [11, 1, 10], [0, 4, 11]] as const) put(circ(x + dx * s, y + dy * s, r * s, '#fffdf6'));
  put(`<ellipse cx="${x - 20 * s}" cy="${y - 2 * s}" rx="${7 * s}" ry="${8 * s}" fill="#4a3f3a"/>` + circ(x - 17 * s, y - 10 * s, 4.5 * s, '#fffdf6') + circ(x - 22 * s, y - 3 * s, 1.4 * s, '#fff'));
}

const DRAW: Record<string, () => void> = {
  touge() {
    ground('#b7d09f');
    land(rect(720, 0, 720, 560, '#b7d09f') + `<rect class="yuki" x="720" width="720" height="560" fill="#ffffff" opacity=".45"/>`);
    land(rect(720, 252, 720, 36, ROAD) + line('M720 270H1428', '#d9d1bf', 2, ' stroke-dasharray="14 16"'));
    // 遠い山なみ（スマホの地図では、右半分は下につづくので、山を消す）
    put('<g class="yamanami">');
    put(path('M0 0H1440V70L1360 34 1270 92 1170 40 1066 86 900 18 790 78 660 30 560 88 440 36 330 96 190 28 96 84 0 44Z', '#8fae8d'));
    put(path('M0 0H1440V30L1360 8 1270 52 1170 12 1066 46 900 0 790 40 660 6 560 50 440 10 330 52 190 2 96 44 0 14Z', '#769877'));
    for (const [x, y] of [[190, 28], [900, 18], [1360, 34]] as const) put(`<path class="yuki" d="M${x - 34} ${y + 20}L${x} ${y}L${x + 34} ${y + 18}q-12 6-20-2t-20 2-18-2Z" fill="${SNOW}"/>`);
    put('</g>');
    // 峠をこえる道（縦の道は、山のむこうへ）
    put(rect(226, 0, 32, bare ? 130 : 560, ROAD) + rect(946, 0, 32, bare ? 130 : 560, ROAD));
    // つづら折り
    put(line('M242 232H80C40 232 40 190 80 190H164C204 190 204 146 164 146H96C62 146 62 112 96 112H150', ROAD, 17));
    for (const [x, y, s] of [[36, 134, 0.8], [30, 240, 0.9], [288, 118, 0.8], [554, 106, 0.7], [672, 128, 0.85], [706, 118, 0.75], [684, 204, 0.6]] as const) pine(x, y, s);
    // 松林の軽トラ: 荷台に、シダをしいたかご。松茸はどこにも生えていない
    at('story:matsutake-no-basho');
    for (const [x, y, s] of [[86, 172, 1], [206, 168, 1.15], [148, 158, 0.8]] as const) put(line(`M${x} ${y}q${5 * s} ${-26 * s} ${-2 * s} ${-52 * s}`, '#a5583a', 7 * s) + [[-16, -46, 24], [14, -54, 22], [-2, -68, 20]].map(([a, b, r]) => `<ellipse cx="${x + a * s}" cy="${y + b * s}" rx="${r * s}" ry="${10 * s}" fill="#3f6b4c"/>`).join('') + `<ellipse class="yuki" cx="${x - 2 * s}" cy="${y - 74 * s}" rx="${17 * s}" ry="${5 * s}" fill="${SNOW}"/>`);
    shade(122, 196, 116);
    put(path('M66 188V150Q66 146 71 146H96Q101 146 102 150V188Z', '#ffffff') + path('M71 151H88V167H69Z', '#7f9db0') + rect(100, 168, 78, 20, '#f1f0ea', 2) + line('M104 168v-6M126 168v-6M150 168v-6M174 168v-6M102 162h74', '#c9c5b8', 3) + rect(64, 180, 6, 5, '#ffd45c', 1) + rect(174, 174, 5, 8, '#d9483b', 1));
    put(path('M118 168l5-17h28l5 17Z', '#b98a4e') + line('M121 158h32M119 163h36', '#8a6236', 2) + path('M121 152q-6-9-13-8 5 8 14 10ZM137 151q0-13 7-17 3 9-2 17ZM151 152q6-10 14-9-4 9-13 11Z', '#5f8a45'));
    put([84, 154].map((x) => circ(x, 189, 9, INK) + circ(x, 189, 4, '#aeb4bd')).join('')); lights.push(rect(64, 180, 6, 5, '#ffe9a5', 1) + path('M64 182L22 170V198Z', '#ffe9a544') + path('M71 151H88V167H69Z', '#ffd45caa'));
    // 峠の茶屋
    at('game:jutai-wo-kesu');
    shade(392, 196, 170);
    put(rect(322, 128, 116, 68, '#efe3cf'));
    gable(380, 130, 116, 44, '#6b4f3a', 16);
    put(rect(344, 92, 72, 24, '#fff8e6', 3) + words(380, 110, '茶屋', 18, INK));
    put(rect(334, 142, 54, 54, '#5b4030', 2)); light(334, 142, 54, 54);
    for (let i = 0; i < 3; i++) put(rect(334 + i * 18.5, 140, 17, 23, '#2f4d6e', 1));
    pane(398, 146, 30, 28);
    put(line('M304 196V104', '#7b8390', 4) + rect(280, 104, 23, 66, '#c8352a', 2) + words(291.5, 126, 'だ', 15, '#fff') + words(291.5, 144, 'ん', 15, '#fff') + words(291.5, 162, 'ご', 15, '#fff'));
    put(line('M478 196V118', '#6b4f3a', 4) + path('M430 136Q478 92 526 136Z', '#d9483b') + line('M478 107 456 136M478 107 500 136', '#f3b0a6', 2));
    put(rect(446, 170, 82, 11, '#c8352a', 3) + line('M454 181v15M520 181v15', '#6b4f3a', 5));
    put(line('M488 167h28', '#a87a3e', 2) + circ(493, 165, 5, '#f3bfa8') + circ(502, 165, 5, '#fff') + circ(511, 165, 5, '#9dbb6a') + rect(459, 159, 11, 11, '#4f7a5d', 2));
    lights.push(circ(291.5, 98, 8, '#ffb347'));
    put(circ(291.5, 98, 8, '#e8743c'));
    // 峠のケーキ屋: 屋根の上に、1切れ欠けた大きなケーキ
    at('game:kitta-hito');
    shade(600, 196, 128);
    put(rect(546, 134, 108, 62, '#f6d9dc') + rect(546, 134, 108, 7, '#c9546a'));
    put('<path d="M560 98v22a40 14 0 0 0 80 0V98Z" fill="#f2c46d"/><path d="M560 106q40 27 80 0v5q-40 27-80 0Z" fill="#e8384f"/>');
    put(`<ellipse cx="600" cy="98" rx="40" ry="14" fill="${SNOW}"/>` + path('M600 98 626 109 604 112.5Z', '#e3b45f') + path('M604 112.5V132L626 128V109L600 98Z', '#d9a24c'));
    for (const [x, y] of [[578, 94], [596, 88], [618, 91], [582, 104]] as const) put(circ(x, y, 4.4, '#e8384f'));
    put(path('M540 141h120l8 17H532Z', SNOW) + path('M556 141h16l1 17h-19ZM588 141h16v17h-17ZM620 141h16l5 17h-19Z', '#c9546a'));
    put(rect(556, 164, 46, 26, '#7a4a3a', 3)); light(556, 164, 46, 26, 3);
    put(rect(562, 178, 14, 9, SNOW, 2) + rect(562, 181, 14, 2, '#e8384f') + rect(582, 178, 14, 9, '#5a3220', 2) + circ(569, 175, 3, '#e8384f') + circ(589, 175, 3, '#e8384f'));
    put(rect(614, 162, 28, 34, '#8a4a3a', 2)); light(618, 166, 20, 26);
    at();
    // 渋滞
    const paint = ['#4a7fb5', '#ffffff', '#f2c14e', '#e76f51', '#5f7f5c', '#c7d6ee'];
    [268, 303, 338, 372, 407, 443, 481, 522, 566, 616, 672].forEach((x, i) => queued(x, 286, i === 5 ? '#ffe500' : paint[i % paint.length]));
    // 切り株の山
    at('art:kirikabu');
    put(path('M322 482Q378 420 420 418H576Q626 424 678 482Z', '#8fae78') + `<path class="yuki" d="M356 455Q386 420 420 418H576Q614 422 646 455q-24 8-40-2t-44 4-46-4-46 6-44-4-30 0Z" fill="${SNOW}"/>`);
    put(path('M420 372V430Q414 450 396 462Q430 458 444 448Q458 466 476 452Q496 470 520 452Q540 464 552 448Q570 460 600 462Q576 446 574 428V372Z', '#6b4a34'));
    put(line('M440 394v40M462 404v34M498 406v38M532 400v36M556 392v36', '#543826', 4));
    put(`<ellipse cx="497" cy="372" rx="77" ry="32" fill="#6b4a34"/><ellipse cx="497" cy="371" rx="70" ry="27" fill="#e8c48d"/>`);
    for (const [rx, ry] of [[56, 21], [42, 15.5], [28, 10], [14, 5]] as const) put(`<ellipse cx="${497 - (56 - rx) * 0.12}" cy="371" rx="${rx}" ry="${ry}" fill="none" stroke="#b07c46" stroke-width="2.5"/>`);
    put(line('M497 371l56 14', '#8a5a3c', 2.5));
    put(`<path class="yuki" d="M434 359Q462 342 500 343T566 360q-14 3-24-3t-26 1-28-4-28 5-26 0Z" fill="${SNOW}"/>`);
    put(line('M544 366 576 322', '#a87a3e', 6) + path('M533 356l18-6 8 17q-16 8-26-11Z', '#8b94a0'));
    lights.push(`<ellipse cx="497" cy="371" rx="68" ry="26" fill="#ffd45c2e"/>`);
    at();
    for (const [x, y, s] of [[34, 388, 1], [78, 368, 0.85], [132, 396, 1.1], [190, 376, 0.8], [54, 470, 0.9], [110, 508, 1.1], [184, 462, 1], [292, 372, 0.9], [318, 420, 0.7], [352, 362, 0.75], [634, 384, 1], [684, 410, 0.85], [660, 532, 0.9], [296, 524, 0.8], [200, 532, 0.7], [30, 540, 0.8]] as const) pine(x, y, s);
    // 羊の牧場
    at('page:tools/nenga/');
    put(`<rect x="756" y="108" width="178" height="100" rx="16" fill="#cfe3ac"/><rect class="yuki" x="756" y="108" width="178" height="100" rx="16" fill="#fff" opacity=".35"/>`);
    put(rect(766, 92, 62, 46, '#efe3cf')); gable(797, 92, 62, 24, '#a4553c', 7);
    put(rect(786, 108, 22, 30, '#6b3a2a', 2)); light(786, 108, 22, 30);
    for (const [x, y] of [[882, 148], [830, 186], [902, 192]] as const) put(`<ellipse cx="${x}" cy="${y}" rx="24" ry="6" fill="#1c2430" opacity=".18"/>`);
    lights.push(`<ellipse cx="850" cy="158" rx="86" ry="46" fill="#ffe9a53d"/>`);
    sheep(882, 130, 0.95); sheep(830, 166, 1.1); sheep(902, 174, 0.9);
    put(line('M756 190H934M756 202H934', '#a87a3e', 4));
    for (let x = 758; x <= 934; x += 22) put(line(`M${x} 180v28`, '#8a5a3c', 5));
    // けもの道: 木のあいだの細い道を、たぬきが「た」をかかえて通る
    at('game:tanuki-ga-tooru');
    put('<g transform="translate(-74 0)">');
    shade(190, 462, 120);
    put(path('M112 462q28-14 40-40t44-34l14 4q-22 18-26 40t26 30Z', '#d8c08c'));
    put(line('M146 462v-46', '#7a5b41', 5) + rect(124, 402, 46, 24, '#fffdf6', 4) + words(147, 419, 'わ　し', 12, INK));
    put(path('M206 452q16 2 17-14-1-9-9-9-8 8-12 16Z', '#6b4a33') + `<ellipse cx="192" cy="443" rx="17" ry="18" fill="#8a6244"/>` + path('M176 410l2-12 9 7ZM208 410l-2-12-9 7Z', '#5b3e2b') + `<ellipse cx="192" cy="416" rx="18" ry="14" fill="#8a6244"/><ellipse cx="184" cy="416" rx="7" ry="5" fill="#3b2a22"/><ellipse cx="200" cy="416" rx="7" ry="5" fill="#3b2a22"/>` + circ(185, 416, 2, '#fff') + circ(199, 416, 2, '#fff') + circ(192, 421, 2.4, INK));
    put(rect(182, 432, 21, 21, '#ffe500', 4) + words(192.5, 448, 'た', 15, INK));
    put('</g>');
    lights.push(circ(111, 416, 2.6, '#fff3a8') + circ(125, 416, 2.6, '#fff3a8'));
    at();
    // 六地蔵: 五百円玉を前に、相談している。いちばん右だけ、そっぽを向く
    at('story:negiri-jizo');
    shade(1380, 462, 104);
    put(rect(1332, 452, 100, 10, '#9aa0a8', 2));
    for (let i = 0; i < 6; i++) {
      const x = 1341 + i * 16.4;
      const look = i === 5 ? 2.5 : (2.5 - i) * 0.7;
      put(rect(x - 7, 424, 14, 28, '#b9bec6', 6) + circ(x, 418, 8.2, '#c6cbd2') + path(`M${x - 8} 426q8 5 16 0l1 11q-9 6-18 0Z`, i === 5 ? '#e39a92' : '#d9483b') + circ(x - 2.4 + look, 418, 1.2, INK) + circ(x + 2.4 + look, 418, 1.2, INK));
    }
    put(line('M1327 462v-58M1435 462v-58', '#6b4f3a', 5) + path('M1318 406 1381 382 1444 406Z', '#5b4a3a') + `<path class="yuki" d="M1324 402 1381 380 1438 402q-14 5-28 0t-30 1-32-1-42 0Z" fill="${SNOW}"/>`);
    put(circ(1382, 457, 5, '#ffe500') + circ(1382, 457, 2.4, '#c9a400'));
    lights.push(circ(1382, 457, 5, '#ffe98a'));
    at();
    // 引き戸の家
    at('story:jimaku-wa-jidou');
    shade(1170, 462, 200);
    put(rect(1082, 376, 176, 86, '#e6d3b0') + rect(1082, 376, 176, 9, '#7a5b41') + line('M1085 376v86M1255 376v86', '#7a5b41', 6));
    gable(1170, 378, 176, 46, '#4f5866', 22);
    put(rect(1126, 396, 88, 66, '#6b4a34', 2));
    for (const x of [1131, 1167]) { put(rect(x, 401, 34, 57, '#fbf3dc') + line(`M${x + 11} 401v57M${x + 23} 401v57M${x} 420h34M${x} 439h34`, '#8a5a3c', 2)); lights.push(rect(x, 401, 34, 57, '#ffd45caa') + line(`M${x + 11} 401v57M${x + 23} 401v57M${x} 420h34M${x} 439h34`, '#8a5a3c', 2)); }
    pane(1094, 404, 24, 32); pane(1224, 404, 24, 32);
    // しめ飾り
    put('<g class="yuki">' + line('M1140 390q30 14 60 0', '#d6b25e', 7) + path('M1152 397l8 1-5 8 7 1-8 12 1-10-6-1ZM1182 398l8-1-3 9 7 0-9 12 2-10-6 0Z', '#ffffff') + circ(1171, 399, 8, '#f08a2c') + path('M1171 392q6-9 12-5-4 7-12 5Z', '#4f7a5d') + '</g>');
    // 門松（12〜2月だけ）
    for (const x of [1108, 1234]) put('<g class="yuki">' + path(`M${x - 9} 444v-30l7-7v37ZM${x - 2} 444v-42l7-7v49ZM${x + 5} 444v-24l7-7v31Z`, '#6f9a4a') + path(`M${x - 16} 436l8-18 4 16ZM${x + 18} 436l-7-20-4 18Z`, '#3f6b4c') + rect(x - 12, 440, 27, 22, '#c9a86a', 3) + line(`M${x - 12} 448h27M${x - 12} 455h27`, '#8a6a3a', 2) + '</g>');
    // ビデオカメラと三脚
    put(line('M1314 418l-20 46M1314 418l20 46M1314 418v48', INK, 4) + rect(1296, 394, 40, 25, '#3b3f4c', 5) + rect(1282, 398, 16, 17, INK, 3) + circ(1282, 406.5, 6, '#8fc4dd') + rect(1308, 387, 18, 8, INK, 2) + circ(1327, 401, 3.5, '#ff4a3d'));
    lights.push(circ(1327, 401, 4.5, '#ff5a45'));
    at();
    for (const [x, y, s] of [[1008, 122, 0.9], [1046, 140, 1.1], [1090, 116, 0.75], [1300, 126, 0.85], [1344, 148, 1.1], [1392, 122, 0.9], [1420, 200, 0.8], [756, 372, 0.8], [800, 396, 1.05], [860, 370, 0.75], [906, 404, 0.9], [1006, 370, 0.85], [1400, 380, 1], [1300, 520, 0.9], [770, 520, 0.9], [900, 532, 0.7], [1020, 530, 0.8]] as const) pine(x, y, s);
    // 雪だるまと柿の木
    put('<g class="yuki" transform="translate(196 0)">' + circ(848, 444, 18, '#fff') + circ(848, 418, 12, '#fff') + circ(844, 416, 1.8, INK) + circ(852, 416, 1.8, INK) + path('M848 420l11 2-11 3Z', '#ee7a2f') + rect(836, 401, 24, 8, '#d9483b', 2) + line('M836 428q12 6 24 0', '#d9483b', 5) + '</g>');
    for (const [x, y, s] of [[762, 462, 0.8], [916, 470, 0.95], [800, 492, 0.65]] as const) pine(x, y, s);
    put(`<ellipse cx="1180" cy="168" rx="72" ry="30" fill="#a9c594"/>`);
    tree(1180, 200, 1.2, '#8a9a52');
    for (const [x, y] of [[1166, 156], [1192, 148], [1196, 172], [1174, 176], [1184, 160]] as const) put(circ(x, y, 4.5, '#ee7a2f'));
    // 山寺の鐘つき堂: 鐘を1回つくと、みかんを1つ
    at('story:mikan-ga-hitotsu');
    shade(850, 462, 124);
    put(path('M786 462l10-22h108l10 22Z', '#b9b5ab') + path('M796 440h108l3 7H793Z', '#d3cfc4'));
    for (const x of [804, 890]) put(rect(x, 372, 8, 68, '#7a4a34'));
    put(rect(800, 384, 100, 7, '#8f5a40') + line('M850 391v8', INK, 4));
    put(path('M832 430q3-6 3-18 0-15 15-15t15 15q0 12 3 18Z', '#5d7a6b') + line('M834 420h32M835 409h30', '#3f5a4d', 2) + circ(850, 424, 3.5, '#8fb09c'));
    put(line('M868 391v28M886 391v28', '#c9b68f', 1.5) + rect(864, 416, 40, 8, '#a87a3e', 3));
    gable(850, 374, 96, 38, '#4f5866', 24);
    put(rect(906, 444, 28, 18, '#c79a5b', 2) + circ(912, 443, 5, '#f08a2c') + circ(921, 441, 5, '#f08a2c') + circ(929, 443, 5, '#f08a2c'));
    put(line('M786 462v-34', '#7a5b41', 3) + rect(779, 412, 14, 20, '#fff3cf', 5));
    lights.push(rect(779, 412, 14, 20, GLOW, 5) + path('M812 392h76v48h-76Z', '#ffd45c33'));
    // 毛布の家: 1枚の毛布と、2人と、ねこ
    at('game:mofu-no-toriai');
    house(1340, 196, 128, 82, '#e9dcc8', '#8a4a5e', 'none');
    put(rect(1288, 124, 104, 62, '#6b4a34', 2) + rect(1292, 128, 96, 54, '#f3e6c8') + rect(1292, 168, 96, 14, '#b9c48a'));
    put(rect(1300, 134, 22, 12, '#fff', 5) + rect(1358, 134, 22, 12, '#fff', 5) + circ(1311, 142, 8, '#f0c8a0') + circ(1369, 142, 8, '#f0c8a0') + path('M1303 141a8 8 0 0 1 16 0ZM1361 141a8 8 0 0 1 16 0Z', INK));
    put(path('M1306 151q18-8 34 0t44-2l2 27q-22 6-40 1t-50 3Z', '#d9483b') + line('M1318 149l-3 29M1336 151l2 26M1356 151l4 26M1374 149l3 27', '#f3b0a6', 2.5));
    put(`<ellipse cx="1341" cy="152" rx="10" ry="6" fill="${INK}"/>` + circ(1332, 148, 5, INK) + path('M1328 145l1-6 4 3ZM1333 142l4-3 0 6Z', INK));
    lights.push(rect(1292, 128, 96, 54, '#ffd45c4d'));
    // 峠の旅館: 2階建て。5名様の札と、うらから出たしっぽ
    at('game:yoyaku-gomei');
    shade(1070, 196, 160);
    put(path('M1140 192q20 0 20-20 0-16-13-18-12 6-11 20Z', '#8d6039') + path('M1160 168q0-13-13-14-9 4-10 11 6 1 10-3 5 6 13 6Z', '#3b2a24'));
    put(rect(1012, 98, 116, 50, '#6b3f34') + rect(1002, 146, 136, 50, '#7a4a3a'));
    gable(1070, 100, 116, 34, '#4a2b3a', 16);
    put(rect(994, 141, 152, 9, '#4a2b3a', 2) + `<rect class="yuki" x="994" y="136" width="152" height="7" rx="3.5" fill="${SNOW}"/>`);
    for (let i = 0; i < 4; i++) pane(1020 + i * 27, 108, 19, 22);
    pane(1010, 158, 24, 22); pane(1106, 158, 24, 22);
    put(rect(1048, 160, 44, 36, '#ffe9a8', 2) + rect(1044, 156, 52, 13, '#33508f', 2) + words(1070, 167, 'ゆ', 11, '#fff')); light(1048, 169, 44, 27);
    put(rect(1034, 172, 14, 24, '#fff8e4', 1) + words(1041, 182, '5', 10, '#c93a26') + words(1041, 193, '名', 8, INK));
    at();
    lamp(208, 250); lamp(656, 250); lamp(1010, 250); lamp(1330, 250);
  },
  yama() {
    ground('#c3d9ab');
    land(path('M0 0H720V96Q660 40 590 74T450 40 330 78 214 34 96 72 0 40Z', '#93b38a'));
    land(path('M0 0H720V52Q640 6 560 34T400 8 250 36 90 10 0 26Z', '#7d9f7c'));
    // 峠へのぼる道
    land(rect(226, 0, 32, 120, ROAD));
    for (const [x, y, s] of [[30, 118, 0.9], [214, 96, 0.8], [464, 104, 0.9], [500, 122, 0.7], [700, 110, 0.9], [36, 396, 0.9], [290, 350, 0.9], [662, 356, 1.1], [322, 372, 0.7], [690, 528, 0.9], [300, 528, 0.8]] as const) pine(x, y, s);
    // 観測小屋
    at('game:kousui-kakuritsu');
    shade(122, 182, 110);
    put(rect(78, 112, 88, 70, '#f3ede0') + rect(110, 142, 24, 40, '#a4553c', 2));
    pane(140, 128, 18, 18);
    gable(122, 112, 88, 30, '#a4553c');
    put(line('M150 88V40', '#5d6470', 4) + line('M136 46h28', '#5d6470', 3) + circ(136, 46, 6, '#d9483b') + circ(164, 46, 6, '#d9483b') + path('M150 40l26-9v18Z', '#f2c14e'));
    // 放送局
    at('page:radio/');
    shop(350, 196, 112, 98, '#e9ecef', '#2f4d6e', 'ラジオ');
    put(line('M420 196 436 34 452 196M426 140h20M423 168h26M430 104h12', '#d9483b', 5));
    put(line('M450 34q14 -12 0 -26M422 34q-14 -12 0 -26', '#5d6470', 3));
    lights.push(circ(436, 32, 6, '#ff6a50'));
    // 洋館
    at('page:mysteries/');
    shade(600, 196, 140);
    put(rect(536, 110, 128, 86, '#7c6a78') + rect(584, 80, 32, 116, '#8d7a89') + path('M576 82 600 34 624 82Z', '#3c3444') + rect(588, 156, 24, 40, '#3c3444', 12));
    gable(556, 110, 40, 30, '#3c3444', 6);
    gable(644, 110, 40, 30, '#3c3444', 6);
    for (const x of [546, 566, 626, 646]) pane(x, 126, 12, 24, x !== 566);
    pane(593, 98, 14, 20);
    // バス停
    at('art:shiranai-teiryujo');
    put(rect(84, 398, 76, 5, '#8a5a3c') + rect(90, 403, 5, 14, INK) + rect(150, 403, 5, 14, INK) + rect(60, 352, 108, 8, '#4a7fb5', 3) + line('M66 360v98M162 360v98', '#7b8390', 4) + rect(84, 424, 62, 7, '#8a5a3c', 2) + line('M92 431v27M138 431v27', '#6b4f3a', 4));
    put(line('M190 460V384', '#7b8390', 4) + circ(190, 376, 17, '#d9483b') + circ(190, 376, 11, '#ffffff') + rect(178, 398, 24, 30, '#ffffff', 2) + line('M182 406h16M182 413h16M182 420h10', '#9aa0ab', 2));
    // 展望台
    at('art:furitsumoru');
    put(path('M330 482Q410 392 480 392T640 482Z', '#a9c594') + `<path class="yuki" d="M380 438Q430 392 480 392T586 438q-30 10-56-2t-54 4-50-4-46 2Z" fill="#fff"/>`);
    put(rect(436, 356, 88, 8, '#8a5a3c', 2) + line('M446 364v36M514 364v36M446 356v-20h68v20M468 336v20M492 336v20', '#8a5a3c', 4) + line('M480 336v-14', INK, 4) + line('M466 326l34-12', INK, 8));
    at();
    lamp(556, 432);
  },
  jinja() {
    ground('#cbdcae');
    land(path('M0 0V96Q120 88 210 0Z', '#93b38a') + path('M0 0V52Q70 44 116 0Z', '#7d9f7c'));
    // 夜店
    at('game:poi-ichimai');
    shade(122, 196, 120);
    put(rect(66, 146, 112, 50, '#d9483b') + rect(62, 108, 120, 8, '#8a5a3c') + line('M70 112v84M174 112v84', '#8a5a3c', 5));
    for (let i = 0; i < 8; i++) put(path(`M${58 + i * 16} 84h16v26q-8 9-16 0Z`, i % 2 ? '#ffffff' : '#d9483b'));
    put(rect(76, 150, 92, 14, '#8fc4dd', 3) + path('M96 157q7-5 13 0-6 5-13 0l-5-4v8Z', '#f07030') + path('M134 157q7-5 13 0-6 5-13 0l-5-4v8Z', '#f07030') + words(122, 187, '金魚', 18, '#fff'));
    for (const x of [74, 98, 122, 146, 170]) { put(circ(x, 126, 7, '#e8743c')); lights.push(circ(x, 126, 8, '#ffb347')); }
    // 鳥居とお寺
    at('art:suna-no-niwa');
    put(line('M196 236v-62M288 236v-62', '#c8452f', 9) + line('M186 176h112', '#c8452f', 10) + line('M196 196h92', '#c8452f', 6));
    put(rect(300, 118, 124, 78, '#f0eadc', 4) + rect(306, 124, 112, 66, '#faf7ee', 3));
    for (let i = 0; i < 6; i++) put(line(`M310 ${132 + i * 10}h104`, '#dcd5c2', 2));
    for (const [x, y, r] of [[336, 152, 9], [350, 158, 6], [390, 172, 8]] as const) put(`<circle cx="${x}" cy="${y}" r="${r + 7}" fill="#faf7ee" stroke="#dcd5c2" stroke-width="2"/>` + circ(x, y, r, '#8b8f94'));
    put(rect(322, 82, 80, 36, '#f3ede0')); gable(362, 86, 88, 34, '#4f5866', 16);
    pane(350, 94, 24, 24);
    at();
    pine(446, 122, 0.8); pine(290, 118, 0.7); tree(488, 208, 0.9);
    // 詰所
    at('game:yomawari');
    house(600, 196, 104, 64, '#efe3cf', '#4f5866');
    put(line('M664 196V72', '#7b8390', 5) + rect(652, 58, 26, 7, '#7b8390') + path('M656 66h18l3 20h-24Z', '#c9a13b'));
    put(circ(560, 150, 10, '#d9483b')); lights.push(circ(560, 150, 11, '#ff8a5c'));
    // 田んぼと凧
    at('game:takoage');
    for (const [x, y, w] of [[16, 326, 92], [116, 326, 98], [16, 392, 92], [116, 392, 98]] as const) {
      put(rect(x, y, w, 58, '#c9b87f', 4));
      for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) put(line(`M${x + 14 + i * 21} ${y + 16 + j * 16}v-7`, '#9a8650', 3));
    }
    put(line('M160 424Q190 372 176 330', INK, 1.5) + path('M156 296h40v38h-40Z', '#ffffff') + rect(156, 296, 40, 10, '#d9483b') + rect(156, 324, 40, 10, '#4a7fb5') + circ(176, 315, 5, '#d9483b') + line('M166 334q-6 14 2 26M186 334q8 12 0 26', '#d9483b', 3));
    put(circ(160, 418, 7, '#f0c8a0') + rect(152, 425, 16, 24, '#2f6f8f', 5));
    // かかし
    put(line('M62 452v-62M38 408h48', '#8a5a3c', 5) + circ(62, 386, 10, '#f6e7c8') + path('M44 382h36l-18-18Z', '#d0a24c'));
    // 道路工事
    at('art:jimen-no-danmen');
    moved(-102, () => {
      put(path('M392 372h176v40l-14 50H408l-16-50Z', '#7d5a3e') + rect(392, 372, 176, 14, '#5e6470') + rect(392, 386, 176, 10, '#b59a72') + path('M398 418h164l-6 18H404Z', '#a37a52'));
      put(circ(436, 408, 7, '#e9e4d8') + path('M500 424h26l-4 14h-18Z', '#c97b4a') + line('M462 444h40', '#e9e4d8', 5));
      for (const x of [372, 588]) put(path(`M${x - 14} 398h28l-9-40h-10Z`, '#ee7a2f') + rect(x - 10, 376, 20, 8, '#fff'));
      put(rect(410, 330, 140, 18, '#f2c14e', 3) + line('M420 348v24M540 348v24', '#5d6470', 4));
      for (let i = 0; i < 6; i++) put(path(`M${416 + i * 23} 348l10-18h10l-10 18Z`, INK));
      lights.push(circ(372, 352, 6, '#ff6a50') + circ(588, 352, 6, '#ff6a50'));
    });
    // 井戸端: 立ち話の2人。左の人の「1こ」が、右の人の口からは「8こ」になって出てくる
    at('game:sonna-koto');
    shade(592, 462, 118);
    put(rect(566, 372, 6, 62, '#7a5b41') + rect(614, 372, 6, 62, '#7a5b41') + line('M593 384v22', '#4a4f5c', 2) + path('M584 406h18l-3 16h-12Z', '#a87a3e') + rect(583, 405, 20, 4, '#7a5b41', 2));
    gable(593, 374, 66, 24, '#4f5866', 8);
    put(rect(560, 430, 66, 32, '#a9aeb6', 5) + rect(556, 424, 74, 9, '#c6cbd2', 4) + line('M561 446H625M582 434v11M604 434v11M571 447v14M593 447v14M615 447v14', '#868c96', 2));
    put(circ(538, 418, 8.5, '#f0c8a0') + path('M529 416a9 9 0 0 1 18-2q-9-3-18 2Z', '#fffdf4') + path('M528 462v-26q10-12 20 0v26Z', '#2c3f9e') + circ(546, 420, 1.6, '#6b1620'));
    put(circ(648, 418, 8.5, '#d88a58') + rect(639, 409, 18, 5, '#ffffff', 2) + path('M638 462v-26q10-12 20 0v26Z', '#1597c4') + path('M640 418l6 1-3 5Z', '#6b1620'));
    put(rect(510, 380, 34, 20, '#ffffff', 9) + path('M530 398l8 0 2 9Z', '#ffffff') + words(527, 394.500, '1こ', 12, INK));
    put(rect(632, 356, 62, 38, '#ffe500', 16) + path('M644 391l14 0-10 14Z', '#ffe500') + words(663, 383, '8こ', 24, INK));
    lights.push(rect(632, 356, 62, 38, '#ffe5008c', 16));
    at();
    tree(700, 440, 0.9); tree(640, 528, 0.8); tree(500, 336, 0.75);
  },
  gakkou() {
    ground('#cfe0b4');
    at('game:sekigae');
    shade(118, 196, 200);
    put(rect(20, 84, 196, 112, '#f1ead8') + rect(94, 58, 48, 138, '#e6dcc4'));
    flatRoof(118, 58, 48, '#6b7f8c');
    put(circ(118, 82, 15, '#ffffff') + line('M118 82v-9M118 82h7', INK, 3));
    for (let f = 0; f < 3; f++) for (const x of [28, 58, 152, 182]) pane(x, 94 + f * 33, 25, 20, f === 1 && x === 152);
    put(rect(104, 158, 28, 38, '#7a5b41', 2));
    // 校庭
    at('game:kotei-yukigassen');
    put(rect(270, 70, 256, 132, '#ddcfae', 10) + `<rect class="yuki" x="270" y="70" width="256" height="132" rx="10" fill="#fff" opacity=".85"/>`);
    put(`<ellipse cx="398" cy="136" rx="106" ry="50" fill="none" stroke="#ffffff" stroke-width="4"/>`);
    for (const [x, y, f] of [[328, 130, '#ffffff'], [346, 164, '#ffffff'], [456, 122, '#d9483b'], [470, 158, '#d9483b']] as const) put(rect(x - 8, y - 2, 16, 24, '#3f6fa3', 5) + circ(x, y - 9, 9, '#f0c8a0') + rect(x - 9, y - 14, 18, 5, f));
    put(circ(388, 116, 5, '#fff') + circ(410, 138, 5, '#fff') + rect(370, 168, 34, 16, '#f7fafc', 6) + line('M388 116q-14-6-26 0', '#b8c7d4', 2));
    put(line('M282 82V44M510 82V44', '#7b8390', 4) + line('M282 50H510M282 62H510', '#7b8390', 1.5));
    // 児童館
    at('page:kodomo/');
    shade(612, 196, 124);
    put(rect(556, 122, 112, 74, '#f7d9a8') + rect(598, 154, 28, 42, '#4a7fb5', 14));
    gable(612, 122, 112, 36, '#e76f51');
    put(circ(576, 150, 13, '#8fc4dd') + circ(648, 150, 13, '#8fc4dd')); lights.push(circ(576, 150, 13, GLOW) + circ(648, 150, 13, GLOW));
    put(circ(552, 196, 10, '#d9483b') + rect(676, 176, 20, 20, '#7a9e5f', 2) + rect(680, 158, 16, 18, '#f2c14e', 2));
    // 図書館
    at('game:mannaka-no-ji');
    shade(118, 462, 176);
    put(rect(34, 374, 168, 88, '#c98a6a') + path('M24 376 118 324 212 376Z', '#8f4f3a') + words(118, 366, '図書館', 17, '#fff'));
    put(`<path class="yuki" d="M66 353 118 324 170 353q-14 6-26-1t-26 1-26-1-26 1Z" fill="#fff"/>`);
    for (const x of [46, 78, 142, 172]) { put(rect(x - 3, 384, 5, 78, '#f3ede0')); }
    pane(54, 392, 20, 40); pane(148, 392, 20, 40);
    put(rect(100, 408, 36, 54, '#6b3a2a', 2));
    // 公園
    at('game:kidoku-tsukezu');
    put(`<ellipse cx="500" cy="428" rx="186" ry="84" fill="#b5d197"/>` + rect(440, 424, 120, 9, '#a87a3e', 3) + rect(440, 406, 120, 8, '#a87a3e', 3) + line('M452 433v24M548 433v24', '#6b4f3a', 5));
    for (const [x, f, g] of [[468, '#e76f51', INK], [500, '#4a7fb5', '#6b4a24'], [532, '#f2c14e', INK]] as const) put(rect(x - 10, 398, 20, 28, f, 6) + circ(x, 388, 10, '#f0c8a0') + path(`M${x - 11} 388a11 11 0 0 1 22 0Z`, g) + rect(x - 4, 408, 8, 12, '#1f2530', 1));
    for (const x of [468, 500, 532]) lights.push(rect(x - 4, 408, 8, 12, '#bfe6ff', 1));
    // 彫刻の小屋: one block of wood, a cat and a fish on the paper windows
    at('game:mae-neko-yoko-sakana');
    shade(319, 462, 124);
    put(rect(259, 380, 120, 82, '#8a6248'));
    gable(319, 380, 120, 32, '#4f5866');
    for (const [x, d] of [[268, 'M5 6v22h22V6l-7 7h-8Z'], [336, 'M4 10v14l6-4q12 10 19-3-7-13-19-3Z']] as const) {
      const w = rect(x, 392, 34, 34, '#fbeccb', 2) + `<path transform="translate(${x} 393)" d="${d}" fill="${INK}"/>`;
      put(w); lights.push(w);
    }
    put(rect(305, 398, 28, 64, '#5b4030', 2) + rect(272, 442, 18, 20, '#d69c58') + rect(272, 442, 18, 7, '#f0c886') + rect(348, 448, 14, 14, '#d69c58') + rect(348, 448, 14, 5, '#f0c886'));
    at('game:kidoku-tsukezu');
    put(path('M600 456 640 384h14v72Z', '#e8743c') + line('M654 384v72', '#5d6470', 4));
    at();
    lamp(424, 460); tree(690, 400, 1.1); tree(28, 356, 0.8);
  },
  ie() {
    ground('#d5e2bd');
    // 縁側
    at('game:engawa-ohajiki');
    shade(122, 196, 170);
    put(rect(42, 116, 160, 80, '#f1e6d2')); gable(122, 116, 160, 44, '#4f5866');
    for (const x of [52, 88, 124, 160]) { put(rect(x, 126, 33, 52, '#fbf7ec') + line(`M${x + 16} 126v52M${x} 152h33`, '#c9b68f', 2)); if (x !== 160) light(x, 126, 33, 52); }
    put(rect(38, 178, 168, 9, '#b98a55', 2) + circ(70, 175, 4, '#4a7fb5') + circ(84, 176, 4, '#d9483b') + circ(98, 175, 4, '#5f9f6b'));
    // 大そうじの家
    at('game:hitori-osouji');
    house(362, 196, 122, 82, '#f4efe6', '#3f5f7a');
    put(line('M432 194 414 140', '#a87a3e', 4) + path('M426 178h16l5 20h-22Z', '#e0c36a') + rect(286, 150, 9, 44, '#a87a3e') + rect(274, 158, 34, 26, '#f7f7f2', 2));
    // 押し入れの家
    at('game:oshiire');
    house(600, 196, 128, 90, '#e7d3bd', '#6b4b5e', 'none');
    put(rect(548, 118, 104, 66, '#6b4a34', 2) + rect(548, 148, 104, 5, '#b98a55'));
    put(rect(554, 132, 30, 16, '#4a7fb5', 3) + rect(586, 124, 24, 24, '#e76f51', 2) + rect(614, 134, 32, 14, '#f2c14e', 3) + rect(554, 160, 22, 24, '#7a9e5f', 2) + rect(580, 168, 38, 16, '#f7f7f2', 3) + rect(622, 156, 24, 28, '#c79a5b', 2));
    lights.push(rect(548, 118, 104, 66, '#ffd45c55', 2));
    // 掲示板
    at('game:kairanban');
    put(line('M66 462v-86M178 462v-86', '#7a5b41', 7) + rect(56, 352, 132, 78, '#7a5b41', 3) + rect(63, 359, 118, 64, '#8db596', 2));
    put(rect(70, 366, 30, 40, '#fff', 1) + rect(106, 364, 34, 26, '#fff', 1) + rect(146, 368, 28, 36, '#fff8b8', 1) + line('M75 374h20M75 381h20M75 388h12M111 372h24M111 379h16', '#9aa0ab', 2) + words(160, 392, 'カメ', 11, INK) + rect(108, 396, 30, 22, '#f2c14e', 1));
    gable(122, 352, 132, 16, '#4f5866', 8);
    // 五番の家
    at('story:goban-wo-tobashite');
    house(362, 462, 116, 78, '#dfe3e6', '#8a4a3a');
    put(rect(424, 420, 20, 14, '#d9483b', 2) + line('M434 434v28', '#7a5b41', 4) + rect(374, 442, 22, 18, '#fff', 2) + words(385, 456, '5', 14, INK));
    // 雪の庭
    at('game:yuki-no-ashiato');
    put(rect(508, 340, 188, 122, '#f4f8fb', 12) + line('M508 352h188', '#a87a3e', 4));
    for (let i = 0; i < 12; i++) put(line(`M${514 + i * 16} 340v22`, '#a87a3e', 4));
    for (let i = 0; i < 9; i++) put(`<ellipse cx="${530 + i * 18}" cy="${398 + (i % 2) * 12}" rx="4" ry="7" fill="#b9c9d6" transform="rotate(70 ${530 + i * 18} ${398 + (i % 2) * 12})"/>`);
    put(line('M548 448Q600 400 672 380', '#cbd8e2', 5));
    put(circ(664, 432, 17, '#fff') + circ(664, 408, 12, '#fff') + circ(660, 406, 1.8, INK) + circ(668, 406, 1.8, INK) + path('M664 410l11 2-11 3Z', '#ee7a2f') + rect(653, 392, 22, 7, '#d9483b', 2));
    at();
    tree(470, 206, 0.9); tree(22, 420, 0.9); lamp(206, 460); lamp(478, 460);
  },
  danchi() {
    ground(PAVE);
    land(rect(0, 56, 226, 152, '#cfe0b4') + rect(258, 56, 462, 152, '#cfe0b4'));
    at('game:oyasumi-danchi');
    block(122, 196, 156, 5, 3, '#e8e2d2', '1');
    at('art:danchi-monohoshi');
    block(362, 196, 156, 5, 4, '#dfe6e8', '3', true);
    // アパート
    at('story:tonari-no-wifi');
    shade(600, 196, 150);
    put(rect(526, 100, 148, 96, '#e6d2b3')); gable(600, 100, 148, 28, '#5b5f6b');
    for (const y of [110, 156]) for (const x of [536, 582, 628]) { put(rect(x, y, 16, 36, '#7d8f6b', 1)); pane(x + 18, y + 4, 17, 18, !(y === 110 && x === 582)); }
    put(rect(526, 146, 148, 5, '#8b94a0') + line('M676 196 700 148', '#8b94a0', 6));
    for (const [x, y] of [[560, 66], [606, 60], [652, 66]] as const) put(line(`M${x - 10} ${y}q10 -10 20 0M${x - 5} ${y + 7}q5 -5 10 0`, '#4a7fb5', 3.5) + circ(x, y + 13, 2.6, '#4a7fb5'));
    // 宅配
    at('story:fuzaihyou-no-ura');
    car(122, 462, '#3f6fa3', '荷物');
    put(rect(64, 380, 28, 22, '#c79a5b', 2) + line('M78 380v22', '#e9d3a8', 4));
    // くもった窓
    at('art:kumori-garasu');
    house(362, 462, 124, 92, '#cfd8d2', '#3f4a63', 'none');
    put(rect(318, 382, 88, 62, '#7a5b41', 3) + rect(324, 388, 76, 50, '#c4d3da') + line('M336 420q8-22 20-8t20-10', '#7f9db0', 5) + circ(384, 418, 6, '#7f9db0'));
    lights.push(rect(324, 388, 76, 50, '#f4cf82') + line('M336 420q8-22 20-8t20-10', '#fff2c4', 5));
    // ひとり暮らしの家
    at('story:yoku-aru-goshitsumon');
    house(600, 462, 116, 74, '#f1e6d2', '#6b4b5e');
    put(circ(664, 408, 17, '#fff') + path('M650 418l-10 12 18-6Z', '#fff') + words(664, 414, '？', 18, INK));
    at();
    tree(470, 208, 0.9, '#7fa565'); tree(700, 420, 0.8); tree(28, 372, 0.8); tree(470, 372, 0.9); lamp(214, 460); lamp(494, 460);
  },
  akichi() {
    ground('#d5e2bd');
    // 空き地とねこ
    at('game:hinata-neko');
    put(rect(26, 82, 190, 114, '#dcc99a', 12));
    for (const [x, y, w, h, f] of [[36, 92, 78, 46, '#f7d48a'], [118, 92, 88, 60, '#c9e2b8'], [36, 142, 78, 46, '#f3bfa8'], [118, 156, 88, 32, '#c7d6ee']] as const) put(rect(x, y, w, h, f, 8));
    for (const [x, y, f] of [[74, 118, INK], [166, 126, '#e8923c'], [72, 170, '#ffffff']] as const) put(`<ellipse cx="${x}" cy="${y}" rx="17" ry="10" fill="${f}"/>` + circ(x - 14, y - 6, 8, f) + path(`M${x - 21} ${y - 9}l2-9 6 5ZM${x - 13} ${y - 13}l6-5 1 9Z`, f) + line(`M${x + 15} ${y}q10-2 5-12`, f, 4));
    put(rect(150, 164, 46, 18, '#aeb4bb', 9) + rect(160, 150, 40, 16, '#c3c8ce', 8));
    // 取り壊す家
    at('story:kaitai-mae-no-chouritsu');
    house(362, 196, 118, 78, '#d9cfc0', '#77706a', 'none');
    put(rect(326, 136, 72, 60, '#4b443e', 2) + rect(336, 156, 52, 32, INK, 2) + rect(334, 172, 56, 7, '#fff') + line('M341 172v5M349 172v5M357 172v5M365 172v5M373 172v5M381 172v5', INK, 2));
    put(line('M296 196v-58M428 196v-58', '#8b94a0', 5) + line('M296 146H326M398 146H428', '#f2c14e', 7, ' stroke-dasharray="8 8"'));
    lights.push(rect(326, 136, 72, 60, '#ffd45c44', 2));
    at('story:keshita-kadouka');
    car(600, 196, '#5f7f5c', '鍵');
    // 郵便局
    at('game:tateyomi');
    shop(110, 462, 136, 92, '#f6efe4', '#c8352a', '郵便局');
    put(rect(188, 418, 24, 30, '#d9372c', 4) + rect(193, 426, 14, 4, INK) + rect(196, 448, 8, 14, '#a82a20'));
    // 日かげの角
    at('art:toji-no-kage');
    put(path('M300 462V360h70v102Z', '#dcd3c4') + path('M370 462V336h60v126Z', '#c8b9a6') + path('M300 462h130l58-34h-58Z', '#1c243033') + `<path class="yuki" d="M372 462h58l44-26h-44Z" fill="#fff"/>`);
    flatRoof(335, 360, 70, '#6b7f8c'); flatRoof(400, 336, 60, '#8a4a3a');
    for (const y of [376, 414]) { pane(312, y, 18, 20); pane(340, y, 18, 20, y === 414); pane(390, y - 16, 20, 22, y === 376); }
    put(circ(470, 356, 16, '#f2b632') + line('M470 330v-8M470 382v8M444 356h-8M496 356h8', '#f2b632', 4));
    // 道具屋
    at('page:tools/');
    shop(600, 462, 136, 96, '#efdcbf', '#6b4a34', '道具屋');
    put(line('M676 460 690 404', '#a87a3e', 5) + rect(682, 392, 20, 16, '#8b94a0', 3) + circ(524, 446, 14, '#8b94a0') + circ(524, 446, 7, '#d5e2bd') + line('M520 400v28', '#e8743c', 6));
    at();
    tree(470, 210, 0.9); tree(28, 356, 0.8); lamp(500, 462);
  },
  shotengai() {
    ground(PAVE);
    for (let i = 0; i < 15; i++) put(rect(i * 48, 252, 24, 36, '#efe5d2'));
    at('game:jidou-door');
    shop(122, 196, 156, 92, '#f7f7f4', '#2f8f6b', 'コンビニ');
    put(rect(64, 104, 116, 5, '#e8743c'));
    at('game:otsuri');
    shop(362, 196, 140, 96, '#f6e3c5', '#c9793a', 'パン');
    put(line('M432 118h18v12', '#6b4f3a', 4) + path('M442 130h16l4 16h-24Z', '#c9a13b') + `<ellipse cx="322" cy="162" rx="12" ry="7" fill="#c98a4a"/><ellipse cx="346" cy="162" rx="10" ry="7" fill="#dba765"/><ellipse cx="334" cy="176" rx="14" ry="6" fill="#b87436"/>`);
    // 仕出し屋
    at('game:jubako-zume');
    shop(600, 196, 140, 96, '#efe3cf', '#8f2f2a', '仕出し');
    put(rect(544, 152, 44, 12, '#2a1d1a', 2) + rect(544, 166, 44, 12, '#a8342c', 2) + rect(550, 146, 32, 6, '#c9a13b', 2));
    // 携帯ショップ
    at('game:kaiyaku');
    shop(122, 462, 150, 100, '#ffffff', '#d23b78', '０円！');
    put(rect(196, 392, 9, 66, '#7b8390') + rect(186, 374, 28, 62, '#ffdf3a', 2) + words(200, 398, '特', 17, '#d23b78') + words(200, 422, '価', 17, '#d23b78'));
    // コインランドリー
    at('story:nijuuyojikan-eigyou');
    shop(362, 462, 150, 98, '#dcebf0', '#3a7ca5', '洗濯・24h');
    for (const x of [310, 336]) put(circ(x, 426, 11, '#ffffff') + circ(x, 426, 7, '#5f8aa3'));
    // 中古の店
    at('game:yosoku-henkan');
    shop(600, 462, 144, 96, '#e2d6c0', '#5a5f9c', '中古');
    put(rect(542, 412, 16, 28, INK, 3) + rect(545, 416, 10, 18, '#8fc4dd') + rect(566, 418, 26, 20, '#6b4a34', 2) + circ(579, 428, 6, '#c9a13b'));
    at();
    for (const x of [30, 206, 278, 458, 510, 694]) lamp(x, 250);
    at('game:jubako-zume');
    for (let i = 0; i < 12; i++) put(path(`M${10 + i * 62} 300h34l-17 17Z`, ['#d9483b', '#f2c14e', '#4a7fb5', '#5f9f6b'][i % 4]));
    put(line('M0 300H720', '#8b94a0', 2));
  },
  sento() {
    ground('#dfdccd');
    // 銭湯
    at('game:gesokuban', 'game:sekken-suberi');
    put(rect(438, 20, 26, 176, '#c9c3b6') + rect(434, 14, 34, 9, '#8b94a0', 2) + words(451, 82, 'ゆ', 20, INK) + `<g class="kemuri">${circ(456, 0, 13, '#ffffffcc')}${circ(474, -14, 17, '#ffffff99')}</g>`);
    shade(238, 196, 400);
    put(rect(42, 104, 400, 92, '#f1e6d2') + rect(42, 170, 400, 26, '#8f9da6'));
    put(rect(226, 104, 32, 92, '#e2d4bb'));
    gable(122, 104, 164, 46, '#4f5866', 14);
    gable(350, 104, 184, 34, '#4f5866', 6);
    put(rect(82, 124, 80, 72, '#5b4030', 2)); light(82, 124, 80, 72);
    for (const [x, t, f] of [[84, '男', '#2f5f9c'], [124, '女', '#b5384a']] as const) { const s = rect(x, 120, 36, 36, f, 2) + words(x + 18, 146, t, 20, '#fff'); put(s); lights.push(s); }
    for (const [x, f] of [[60, '#d9483b'], [70, INK], [172, '#4a7fb5'], [184, '#7a9e5f']] as const) put(rect(x - 4, 189, 8, 6, f, 2));
    for (const x of [276, 330, 384]) pane(x, 116, 42, 26);
    put(circ(300, 184, 9, '#f2c14e') + rect(352, 178, 22, 12, '#fff', 5) + circ(392, 180, 5, '#ffffffcc') + circ(402, 186, 4, '#ffffffcc') + circ(384, 188, 3, '#ffffffcc'));
    // 流しそうめん
    at('game:nagashi-somen');
    put(line('M530 122 684 176', '#7fa84f', 15) + line('M530 118 684 172', '#c5dfa0', 6) + line('M548 128v68M612 150v46M676 176v20', '#6b8a3f', 6));
    put(line('M556 128q20 2 34 12M610 146q18 2 30 12', '#fff', 3) + rect(676, 178, 26, 18, '#4a7fb5', 5) + circ(520, 112, 9, '#8fc4dd'));
    // 写真館
    at('page:lives/');
    shop(122, 462, 146, 104, '#efe6e8', '#6b4b5e', '写真館');
    for (const [x, f] of [[60, '#f3bfa8'], [88, '#c7d6ee'], [116, '#c9e2b8']] as const) put(rect(x - 1, 408, 20, 28, '#fff', 1) + rect(x + 2, 411, 14, 18, f) + circ(x + 9, 419, 4, INK) + path(`M${x + 3} 429a6 6 0 0 1 12 0Z`, INK));
    // 映画館
    at('page:lives/hayaokuri/');
    shade(362, 462, 160);
    put(rect(284, 366, 156, 96, '#33364a') + rect(296, 338, 132, 34, '#c8352a', 4) + words(362, 361, '早送り', 20, '#fff'));
    for (let i = 0; i < 12; i++) { put(circ(290 + i * 13, 380, 4, '#f6e7c8')); lights.push(circ(290 + i * 13, 380, 4.5, GLOW)); }
    put(rect(296, 394, 38, 46, '#f7d48a', 2) + rect(390, 394, 38, 46, '#8fc4dd', 2) + rect(344, 398, 36, 64, '#5b4030', 2) + circ(315, 414, 8, INK) + path('M398 432q10-26 22 0Z', '#3f6fa3')); light(344, 398, 36, 64);
    // 公衆電話
    at('game:nagadenwa');
    shade(600, 462, 66);
    put(rect(566, 350, 68, 112, '#c4dfe6', 4) + rect(562, 342, 76, 14, '#4f8f6b', 3) + line('M566 356v104M634 356v104M600 356v24', '#7b8390', 4) + rect(584, 382, 32, 38, '#4f9f5f', 4) + rect(588, 386, 10, 24, '#1f3d28', 3) + circ(606, 402, 7, '#dfe6e8') + line('M593 410q-4 22 14 18', INK, 2));
    lights.push(rect(568, 358, 64, 102, '#ffe9a577', 2));
    at();
    tree(694, 412, 0.9, '#7fa565'); tree(518, 420, 0.9); tree(26, 372, 0.8); lamp(478, 462);
  },
  eki() {
    ground(PAVE);
    // 線路は、ここで終わり
    at('story:shuuten-no-wasuremono-01');
    put(rect(0, 40, 250, 34, '#b9b2a4') + line('M0 48H236M0 66H236', '#7b8390', 4));
    for (let i = 0; i < 12; i++) put(rect(6 + i * 20, 42, 6, 30, '#8a6f55'));
    put(rect(236, 38, 12, 38, '#d9483b', 3) + rect(84, 18, 146, 44, '#f3b23c', 8) + rect(84, 44, 146, 8, '#fff') + circ(110, 64, 7, INK) + circ(206, 64, 7, INK));
    for (let i = 0; i < 4; i++) pane(96 + i * 32, 26, 24, 14);
    at('game:daiya');
    shade(122, 196, 180);
    put(rect(34, 112, 176, 84, '#f1e6d2')); gable(122, 112, 176, 32, '#8a4a3a');
    put(rect(74, 116, 96, 22, '#fff', 3) + words(122, 133, '柚ノ木', 17, INK) + rect(92, 146, 60, 50, '#5b4030', 2)); light(92, 146, 60, 50);
    pane(46, 146, 32, 28); pane(166, 146, 32, 28);
    // 忘れもの取扱所
    at('story:shuuten-no-wasuremono-01');
    shop(362, 196, 136, 98, '#dfe3e6', '#3f5f7a', '忘れもの');
    put(line('M306 178v-18q0-6 6-6t6 6', INK, 4) + rect(330, 164, 14, 16, '#d9483b', 4) + rect(341, 168, 6, 9, '#d9483b', 3));
    // 時計
    at('art:ekimae-machiawase');
    put(`<ellipse cx="600" cy="172" rx="96" ry="34" fill="#dcd5c4"/>` + rect(593, 82, 14, 92, '#5d6470', 3) + circ(600, 66, 30, INK) + circ(600, 66, 24, '#ffffff') + line('M600 66V50M600 66l11 6', INK, 4));
    lights.push(circ(600, 66, 24, '#fff3c4') + line('M600 66V50M600 66l11 6', INK, 4));
    for (const [x, f, d] of [[546, '#e76f51', -1], [654, '#3f6fa3', 1]] as const) put(path(`M${x} 184q${20 * d} -4 ${36 * d} 12l${-10 * d} 6Z`, '#1c243044') + rect(x - 8, 158, 16, 28, f, 5) + circ(x, 150, 8.5, '#f0c8a0'));
    // 屋台
    at('game:yofuke-oden');
    shade(122, 462, 140);
    put(rect(62, 412, 116, 42, '#a87a3e', 3) + line('M68 412v-50M172 412v-50', '#7a5b41', 5) + path('M46 364 60 338H184L198 364Z', '#4f5866') + circ(84, 456, 10, INK) + circ(160, 456, 10, INK));
    put(rect(66, 366, 108, 24, '#b5384a') + words(120, 385, 'おでん', 18, '#fff') + `<g class="kemuri">${circ(116, 402, 6, '#ffffffcc')}${circ(126, 396, 7, '#ffffff88')}</g>`);
    put(`<ellipse cx="196" cy="400" rx="11" ry="15" fill="#e8743c"/>`); lights.push(`<ellipse cx="196" cy="400" rx="12" ry="16" fill="#ffb347"/>` + rect(68, 390, 104, 22, '#ffd45c88'));
    // 2階の事務所
    at('story:kawari-ni-ayamarimasu-01');
    shade(362, 462, 110);
    put(rect(310, 344, 104, 118, '#d9c7b4') + rect(322, 412, 80, 50, '#6d7682', 2)); flatRoof(362, 344, 104, '#6b4b5e');
    for (let i = 0; i < 5; i++) put(line(`M322 ${420 + i * 9}h80`, '#7f8995', 2));
    pane(324, 360, 76, 34); put(words(362, 384, '代理', 20, INK)); lights.push(words(362, 384, '代理', 20, INK));
    // 宴会場
    at('story:kanpai-no-mae-ni-sanpun');
    shop(600, 462, 150, 104, '#e9dcc8', '#2f4d4a', '宴会場');
    put(path('M546 410h14l-2 14h-10Z', '#f2c14e') + path('M566 410h14l-2 14h-10Z', '#f2c14e') + rect(545, 406, 16, 5, '#fff', 2) + rect(565, 406, 16, 5, '#fff', 2));
    at();
    tree(476, 210, 0.9, '#7fa565'); tree(696, 208, 0.8, '#7fa565'); tree(28, 380, 0.7); lamp(476, 462); lamp(214, 462);
  },
  kawa() {
    ground('#cbdcae');
    // 川: 右から来て、下へ
    land(path('M720 20V214Q628 214 604 268 580 352 596 410 604 480 560 560H290Q318 470 372 432 430 392 440 316 452 210 520 110 584 30 720 20Z', '#8fc0d8'));
    land(line('M690 70Q600 84 560 158M700 150Q640 154 598 212M486 300q-8 62-46 104M540 330q-2 70 6 110M356 500q22-28 48-40M500 540q22-30 24-60', '#b9dcea', 4));
    // 橋: 青と緑
    at('uso:bucho');
    put(rect(424, 246, 196, 48, '#cfd3da') + line('M424 270h196', '#ffffff', 3, ' stroke-dasharray="12 12"'));
    put(line('M424 250Q474 170 522 170M440 250v-22M462 250v-44M484 250v-62M506 250v-76M424 250h98', '#2f62c4', 7) + line('M522 170Q570 170 620 250M538 250v-76M560 250v-64M582 250v-46M604 250v-22M522 250h98', '#3d9a5b', 7));
    put(line('M424 294h98', '#2f62c4', 8) + line('M522 294h98', '#3d9a5b', 8));
    // むこう岸の、古い会社
    put(rect(636, 318, 66, 108, '#b4a79a') + rect(660, 386, 20, 40, '#5e554d')); flatRoof(669, 318, 66, '#77706a');
    for (const y of [332, 358]) for (const x of [644, 666, 686]) put(rect(x, y, 12, 16, '#8d9aa3', 1));
    // 運営の小屋
    at('page:log/');
    shade(122, 196, 152);
    put(rect(46, 110, 152, 86, '#24262f', 4)); flatRoof(122, 110, 152, '#5b5e6a');
    for (let r = 0; r < 3; r++) { put(rect(58, 122 + r * 22, 74, 16, '#3b3e4b', 2)); for (let i = 0; i < 5; i++) { put(circ(66 + i * 11, 130 + r * 22, 2.6, (r + i) % 3 ? '#7ee0a0' : '#ffe500')); lights.push(circ(66 + i * 11, 130 + r * 22, 3, (r + i) % 3 ? '#7ee0a0' : '#ffe500')); } }
    put(rect(146, 138, 36, 58, '#ffe500', 2) + words(164, 172, 'AI', 19, INK)); lights.push(rect(146, 138, 36, 58, '#ffe500', 2) + words(164, 172, 'AI', 19, INK));
    at('game:hikitsugi-memo');
    shade(362, 190, 120);
    put(rect(302, 110, 120, 80, '#e8e9ee', 3)); flatRoof(362, 110, 120, '#5b5e6a');
    pane(314, 122, 44, 34); put(rect(372, 142, 28, 48, '#5b5e6a', 2) + rect(318, 126, 14, 14, '#fff8b8') + rect(336, 130, 14, 14, '#ffd0d0') + rect(324, 142, 14, 12, '#d6f0d6'));
    put(rect(198, 150, 104, 12, '#5b5e6a'));
    // 画面のついた部屋
    at('game:tojinaide');
    house(122, 462, 128, 92, '#3f4a63', '#2a2f40', 'none');
    put(rect(82, 384, 82, 56, INK, 4) + rect(88, 390, 70, 42, '#dfe9f5', 2) + line('M98 402h40M98 411h28M98 420h34', '#7f8da0', 3) + circ(150, 394, 2.6, '#d9483b') + rect(112, 440, 22, 8, INK));
    lights.push(rect(88, 390, 70, 42, '#eef6ff', 2) + line('M98 402h40M98 411h28M98 420h34', '#7f8da0', 3));
    // 町民プール: 冬も水をはったまま。フナが1匹
    at('uso:funa');
    shade(338, 392, 150);
    put(rect(268, 308, 60, 34, '#f3ede0') + rect(276, 318, 13, 24, '#8a5a3c', 2));
    flatRoof(298, 308, 60, '#4f5866');
    pane(298, 316, 22, 14);
    put(line('M334 334v-16M354 334v-16M374 334v-16M394 334v-16M412 334v-16M332 321H412', '#8b94a0', 2.5));
    put(rect(262, 332, 154, 60, '#eee9dc', 9) + rect(272, 340, 134, 44, '#4d8fb0', 5) + rect(272, 340, 134, 8, '#3f7894', 4));
    put(line('M284 362h110M284 374h110', '#6aa6c2', 2));
    put(`<g class="funa"><ellipse cx="306" cy="368" rx="9" ry="4.5" fill="#1f3f55"/><path d="M298 368l-8-5v10Z" fill="#1f3f55"/></g>`);
    put(`<path class="yuki" d="M268 334h142q-10 7-22 2t-24 1-26-1-24 1-24-2-22-1Z" fill="${SNOW}"/>`);
    put(line('M392 340v14M402 340v14M392 346h10', '#dfe3e6', 2.5));
    // つり人
    put(rect(348, 320, 15, 20, '#e76f51', 5) + circ(355.5, 312, 7.5, '#f0c8a0') + path('M347 311a8.5 8.5 0 0 1 17 0Z', '#f2c14e'));
    put(line('M361 328L386 318', '#6b4f3a', 2.5) + line('M386 318v38', '#f7f3ea', 1) + circ(386, 357, 3, '#d9483b'));
    // 測量の船
    at('art:mumeito-sokuryozu');
    put(path('M388 446h108l-16 30H404Z', '#d9483b') + rect(412, 424, 48, 22, '#fff', 3) + line('M470 446v-62', '#7a5b41', 4) + path('M470 386l28 9-28 10Z', '#f2c14e') + line('M380 480q12-8 24 0t24 0 24 0 24 0 24 0', '#e6f3f8', 4));
    pane(418, 429, 14, 11); pane(438, 429, 14, 11);
    put(line('M398 440l-22 20', '#7b8390', 3) + circ(376, 462, 4, '#5d6470'));
    at();
    tree(28, 380, 0.9); tree(214, 372, 0.8); tree(30, 326, 0.7); tree(700, 506, 1); tree(652, 526, 0.8); lamp(208, 250); lamp(640, 250);
  },
  yokocho() {
    ground('#c8d9ab');
    land(rect(720, 0, 720, 560, '#c8d9ab') + `<rect class="yuki" x="720" width="720" height="560" fill="#ffffff" opacity=".45"/>`);
    land(rect(720, 252, 720, 36, ROAD) + rect(946, 0, 32, 560, ROAD) + line('M720 270H1428', '#d9d1bf', 2, ' stroke-dasharray="14 16"'));
    // 上の「川と橋」から来た川は、右へ抜ける
    land('<g class="yoko-kawa">' + path('M1010 0H1280Q1310 26 1440 24V82Q1260 92 1140 74 1030 56 1010 0Z', '#8fc0d8') + line('M1080 30q60 30 140 28M1300 56h90', '#b9dcea', 4) + '</g>');
    // 「町ができるまで」は4列で並べるので、左右に半分ずつ景色をのばす（地図では見えない）
    for (const x of bare ? [] : [-720, 1440]) {
      put(rect(x, 0, 720, 560, '#c8d9ab') + `<rect class="yuki" x="${x}" width="720" height="560" fill="#ffffff" opacity=".45"/>`);
      put(rect(x + 226, 0, 32, 560, ROAD) + rect(x, 252, 720, 36, ROAD) + line(`M${x + 12} 270h696`, '#d9d1bf', 2, ' stroke-dasharray="14 16"'));
    }
    land(path('M1730 0H2000Q2020 60 2160 80V180Q1960 170 1860 130 1750 90 1730 0Z', '#8fc0d8'));
    for (const [x, y] of [[-660, 190], [-600, 420], [-540, 180], [-380, 400], [-200, 210], [-120, 440], [-60, 190], [1500, 420], [1580, 210], [1800, 390], [1900, 220], [2040, 440], [2100, 230]] as const) pine(x, y);
    for (let x = -714; x < 2160; x += 24) if ((x < 0 || x > 1440) && !(x > -506 && x < -456) && !(x > 1654 && x < 1704)) put(rect(x, 498, 8, 26, '#7a5b41'));
    // 線路と踏切
    put(rect(-720, 500, 2880, 22, '#b9b5ab'));
    for (let x = 6; x < 1440; x += 24) if (!(x > 212 && x < 262) && !(x > 932 && x < 982)) put(rect(x, 498, 8, 26, '#7a5b41'));
    put(line('M-720 505H2160M-720 517H2160', '#5d6470', 3));
    // 鐘の丘: この町でいちばん高いところ
    at('page:kane/');
    put(path('M268 252Q330 236 370 168 396 112 436 108H596Q640 112 662 168 690 234 716 252Z', '#769877'));
    put(`<path class="yuki" d="M384 140Q404 108 436 108H596Q628 111 648 140q-22 10-40-1t-46 4-50-4-48 6-44-3-36-2Z" fill="${SNOW}"/>`);
    put(path('M462 108H518L546 252H434Z', '#d3cfc4'));
    for (let i = 1; i < 10; i++) put(line(`M${462 - i * 2.8} ${108 + i * 14.4}H${518 + i * 2.8}`, '#a9a498', 3));
    put(rect(428, 96, 176, 16, '#b9b5ab', 3));
    for (const x of [442, 580]) put(rect(x, 46, 12, 52, '#7a4a34'));
    put(rect(436, 52, 162, 9, '#8f5a40') + line('M516 60v8', INK, 6));
    put(path('M489 96q6-6 6-18 0-15 21-15t21 15q0 12 6 18Z', '#3f5a4d') + line('M495 82h42M493 90h46', '#8fb09c', 2.5) + circ(516, 88, 4, '#d9b45c'));
    put(line('M556 60v18M576 60v18', '#c9b68f', 2) + rect(538, 74, 48, 11, '#a87a3e', 4));
    put(path('M398 52Q440 46 458 12H574Q592 46 634 52L622 60H410Z', '#3d4352') + rect(452, 6, 128, 10, '#2a2f40', 3));
    put(`<path class="yuki" d="M448 30L458 12H574L584 30q-14 8-24-1t-28 3-30-3-28 4-26-3Z" fill="${SNOW}"/>`);
    lights.push(path('M454 61h124v35H454Z', '#ffd45c55'));
    for (const x of [420, 612]) { put(line(`M${x} 96V66`, '#6b4f3a', 3) + rect(x - 8, 62, 16, 22, '#e8743c', 7)); lights.push(rect(x - 8, 62, 16, 22, '#ffb347', 7)); }
    // ちょうちんを持って、順番を待つ人
    const coats = ['#e76f51', '#3f6fa3', '#f2c14e', '#8a4a5e', '#24262f', '#ffffff'];
    [[282, 272], [308, 274], [334, 272], [360, 275], [386, 272], [412, 270], [438, 262], [462, 241], [488, 226], [506, 204], [478, 188], [492, 164], [504, 140], [482, 124]].forEach(([x, y], i) => {
      put(rect(x - 7, y - 17, 14, 19, coats[i % coats.length], 5) + circ(x, y - 23, 6.5, '#f0c8a0') + line(`M${x + 6} ${y - 12}l7 3`, INK, 2) + circ(x + 14, y - 5, 4.5, '#f08a2c'));
      lights.push(circ(x + 14, y - 5, 10, '#ffb34755') + circ(x + 14, y - 5, 4.5, GLOW));
    });
    // 落書きのへい: 1ぴきは、もう歩きだしている
    at('game:rakugaki-aruku');
    shade(648, 466, 118);
    // Drawn a little smaller, about its left foot: the wall and the one that has got out must both end before the edge of the tile.
    const small = (art: string) => `<g transform="translate(592 462) scale(.74) translate(-600 -462)">${art}</g>`;
    put(small([
      rect(600, 392, 130, 70, '#e7ddd0', 2) + rect(596, 386, 138, 9, '#b9aa98', 2) + `<path class="yuki" d="M596 387h138q-16 7-34 2t-36 1-34-1-34-2Z" fill="${SNOW}"/>`,
      `<ellipse cx="626" cy="420" rx="13" ry="9" fill="#f2b705" stroke="${INK}" stroke-width="2.5"/>` + line('M618 428l-4 16M632 428l5 16', INK, 3),
      line('M654 406h22M666 400l-1 14-9 24M665 414l12 24', INK, 3.5),
      `<ellipse cx="703" cy="424" rx="15" ry="12" fill="none" stroke="#c8bcab" stroke-width="2.5" stroke-dasharray="4 4"/>` + line('M696 435l-3 14M710 435l4 14', '#c8bcab', 2.5, ' stroke-dasharray="4 4"'),
      line('M746 448l-9 9 3 9M760 448l9 8-2 10', '#e5482f', 4) + `<ellipse cx="753" cy="437" rx="17" ry="13" fill="#e5482f" stroke="${INK}" stroke-width="3"/>` + circ(755, 434, 4.2, '#fff') + circ(763, 434, 4.2, '#fff') + circ(756.5, 434.5, 2, INK) + circ(764.5, 434.5, 2, INK),
    ].join('')));
    lights.push(small(circ(755, 434, 4.2, '#fff') + circ(763, 434, 4.2, '#fff') + circ(756.5, 434.5, 2, INK) + circ(764.5, 434.5, 2, INK)));
    at();
    // 3分早いホーム
    at('story:sanpun-dake-rainen');
    shade(450, 466, 270);
    put(rect(316, 446, 270, 20, '#d3cfc4', 3) + rect(316, 460, 270, 6, '#8b94a0') + line('M322 450h258', '#f2c14e', 4));
    put(line('M340 446v-84M466 446v-84', '#5d6470', 6) + path('M318 366l10-18h152l10 18Z', '#3f5f7a') + `<path class="yuki" d="M327 350h153l3 6q-14 8-28 0t-30 1-32-1-30 2-38-3Z" fill="${SNOW}"/>`);
    put(rect(370, 370, 66, 20, '#ffffff', 3) + words(403, 385, 'えき', 14, INK));
    // 大時計: 零時三分
    put(rect(539, 362, 10, 86, '#5d6470') + circ(544, 338, 40, INK) + circ(544, 338, 33, '#ffffff') + line('M544 338v-18M544 338l8-26', INK, 4.5) + circ(544, 338, 3.5, '#d9483b'));
    lights.push(circ(544, 338, 33, '#fff3c4') + line('M544 338v-18M544 338l8-26', INK, 4.5));
    // 公衆電話と、ならぶ人
    put(rect(346, 412, 26, 34, '#4f8a5f', 4) + rect(351, 418, 16, 10, '#cfe6d5', 2) + line('M350 434q9 6 18 0', INK, 3));
    for (const [x, f, h] of [[388, '#8a4a5e', 30], [410, '#e9dcc8', 34], [432, '#3f6fa3', 22]] as const) put(rect(x - 8, 446 - h, 16, h, f, 6) + circ(x, 440 - h, 7.5, '#f0c8a0'));
    // 鏡もち
    put(rect(478, 432, 36, 14, '#c79a5b', 2) + `<ellipse cx="496" cy="426" rx="20" ry="9" fill="#ffffff"/><ellipse cx="496" cy="415" rx="14" ry="8" fill="#fffdf6"/>` + circ(496, 403, 6.5, '#f08a2c') + path('M496 397q7-7 11-2-4 6-11 2Z', '#4f7a5d'));
    light(316, 462, 270, 3);
    // 新聞社: 2階建て。曲がった看板を直している
    at('page:shinbun/');
    moved(-62, () => {
      shade(1200, 228, 184);
      put(rect(1112, 122, 176, 106, '#c9735a') + rect(1106, 116, 188, 10, '#6b3a2a', 2) + rect(1112, 170, 176, 6, '#efe3cf'));
      for (const x of [1124, 1164, 1204, 1244]) pane(x, 136, 30, 24);
      put(rect(1122, 182, 108, 40, '#fbf3dc', 3)); lights.push(rect(1122, 182, 108, 40, '#ffd45caa', 3));
      const press = rect(1130, 208, 92, 12, '#3b3f4c', 2) + circ(1148, 199, 11, '#5d6470') + circ(1173, 199, 11, '#5d6470') + circ(1148, 199, 3, '#cfd3da') + circ(1173, 199, 3, '#cfd3da') + path('M1186 196l32-8v8l-32 10Z', '#8b94a0') + rect(1192, 186, 24, 4, '#ffffff');
      put(press); lights.push(press);
      put(rect(1242, 182, 30, 46, '#5b4030', 2)); light(1248, 188, 18, 14);
      put(`<g transform="rotate(-9 1190 100)">${rect(1134, 86, 112, 30, '#fff8e6', 4)}${words(1190, 108, '日報', 20, INK)}</g>`);
      put(line('M1268 228L1246 112M1290 228L1268 112M1265 210h22M1260 186h22M1256 162h22M1251 138h22', '#a87a3e', 4));
      put(rect(1250, 122, 16, 24, '#3f6fa3', 5) + circ(1258, 114, 8, '#f0c8a0') + path('M1249 112a9 9 0 0 1 18 0Z', '#f2c14e') + line('M1254 128l-14-20', '#3f6fa3', 6));
      // 新聞の束と自転車
      for (let i = 0; i < 4; i++) put(rect(1066 + (i % 2) * 3, 220 - i * 7, 36, 6, '#ffffff', 1));
      put(line('M1084 199v30', '#d9483b', 3));
      put(`<circle cx="1306" cy="216" r="13" fill="none" stroke="${INK}" stroke-width="4"/><circle cx="1350" cy="216" r="13" fill="none" stroke="${INK}" stroke-width="4"/>` + line('M1306 216l13-20h22l9 20M1319 196l10 20 12-20M1341 196l-3-10h9M1314 192h11', '#d9483b', 3.5));
    });
    // 12階建て: 階段は、外から見える。明かりは、12階のはしの窓だけ
    at('story:juunikai-kara');
    shade(1354, 214, 92);
    put(rect(1316, 42, 76, 172, '#cdd2cf') + rect(1311, 36, 86, 8, '#8f9893', 2) + rect(1340, 22, 26, 15, '#a9b1ad', 2) + rect(1316, 42, 24, 172, '#a9b1ad'));
    for (let i = 0; i < 12; i++) {
      const y = 47 + i * 13.6;
      put(line(i % 2 ? `M1319 ${y + 12}L1337 ${y - 1.6}` : `M1337 ${y + 12}L1319 ${y - 1.6}`, '#f4f1e6', 2.6) + rect(1340, y + 10, 52, 2, '#a9b1ad'));
      for (const x of [1345, 1361]) pane(x, y, 11, 8, (i * 5 + x) % 7 === 0);
      if (i) pane(1377, y, 11, 8, false);
    }
    put(rect(1377, 47, 11, 8, '#ffe500', 1)); lights.push(rect(1377, 47, 11, 8, '#ffe98a', 1) + circ(1382, 51, 20, '#ffd45c44'));
    put(rect(1349, 194, 20, 20, '#5d6470', 1) + rect(1354, 199, 10, 8, '#ffffff') + line('M1356 203h6', '#d9483b', 2));
    // 一字屋: 屋根の上に、大きな木の文字
    at('game:ichijiya');
    shade(1150, 462, 176);
    put(rect(1070, 390, 160, 72, '#d9c3a0') + path('M1054 392l22-30h148l22 30Z', '#4f4a48') + `<path class="yuki" d="M1070 370l6-8h148l8 12q-14 7-28-1t-32 3-34-3-34 3-34-4Z" fill="${SNOW}"/>`);
    put(rect(1118, 298, 68, 68, '#8a5a3c', 9) + rect(1116, 294, 68, 66, '#e8c48d', 9) + words(1150, 346, 'こ', 50, '#4a3020'));
    put(rect(1078, 398, 108, 60, '#5b4030', 3)); lights.push(rect(1078, 398, 108, 60, '#ffd45c77', 3));
    put(line('M1080 428h104M1080 455h104', '#c79a5b', 4));
    // ねこ、たこ、やかん、かさ、さかな
    put(circ(1095, 418, 8, '#ffffff') + path('M1088 414l1-9 7 5ZM1096 410l7-5 0 9Z', '#ffffff'));
    put(circ(1127, 415, 9, '#e5604a') + line('M1120 420q-4 7-8 5M1125 422v5M1131 422q2 6 4 4M1134 419q4 6 8 4', '#e5604a', 3) + circ(1124, 414, 1.6, INK) + circ(1131, 414, 1.6, INK));
    put(path('M1152 426v-8q10-12 22 0v8Z', '#f2c14e') + line('M1155 413q8-12 16 0M1174 421l8-7', '#f2c14e', 3));
    put(path('M1088 444a14 12 0 0 1 28 0Z', '#4a7fb5') + line('M1102 444v8q0 4-5 3', '#cfd3da', 2.5));
    put(`<ellipse cx="1150" cy="444" rx="14" ry="7" fill="#9fd0e0"/>` + path('M1162 444l11-7v14Z', '#9fd0e0') + circ(1142, 442, 1.8, INK));
    put(rect(1192, 404, 28, 58, '#3f4a63', 2)); light(1196, 410, 20, 18);
    for (let i = 0; i < 4; i++) put(rect(1076 + i * 28, 390, 26, 14, '#2f4d6e', 2));
    at();
    // 横丁のちょうちん
    put(line('M990 330q40 18 90 2M1244 334q60 24 120 0', INK, 2));
    for (const [x, y] of [[1012, 338], [1048, 339], [1272, 345], [1304, 347], [1336, 342]] as const) { put(rect(x - 6, y, 12, 16, '#d9483b', 5)); lights.push(rect(x - 6, y, 12, 16, '#ff8a4a', 5)); }
    // 明かりのついた家: 新しくて、大きくて、だれもいない
    at('story:douzo-goyukkuri');
    shade(130, 204, 150);
    put(rect(60, 134, 92, 70, '#f4f1ea') + rect(152, 104, 50, 100, '#3f4654') + rect(54, 124, 104, 12, '#2f3440', 2) + rect(147, 94, 60, 12, '#2f3440', 2));
    put(`<rect class="yuki" x="56" y="118" width="98" height="8" rx="4" fill="${SNOW}"/><rect class="yuki" x="149" y="88" width="56" height="8" rx="4" fill="${SNOW}"/>`);
    pane(70, 146, 50, 40); pane(164, 118, 26, 26);
    put(rect(128, 158, 20, 46, '#a87a3e', 2) + rect(158, 172, 30, 10, '#ffffff', 2) + rect(126, 150, 24, 5, '#2f3440', 1));
    put(line('M44 208v-58M218 208v-58', '#8b94a0', 3) + path('M46 150h18v44H46ZM220 150h18v44h-18Z', '#e4573d') + line('M55 156v30M229 156v30', '#ffffff', 3));
    lights.push(circ(140, 154, 9, '#ffd45c66'));
    // 柿の木の家: 前にならんだ家族と、三脚。まんなかが1人ぶんあいている
    at('game:ganjitsu-ichimai');
    shade(854, 204, 130);
    put(rect(796, 132, 116, 68, '#e9ddc6') + rect(796, 172, 116, 28, '#8d6a4e')); gable(854, 132, 116, 32, '#4c5560');
    put(rect(838, 148, 32, 52, '#7e97a0', 2) + line('M854 148v52', '#5d4433', 3)); light(838, 148, 32, 52); pane(804, 146, 24, 20); pane(880, 146, 24, 20);
    [[806, '#6b4a3a', 24], [824, '#33476b', 26], [878, '#a5695c', 24], [896, '#3a3b42', 25]].forEach(([x, f, h]) => put(rect(+x - 8, 212 - +h, 16, +h, String(f), 5) + circ(+x, 206 - +h, 7.5, '#f0c8a0')));
    put(rect(814, 200, 13, 18, '#d8574f', 5) + circ(820, 195, 6.5, '#f6d0b4') + path('M866 218v-12q8-8 16 0v12Z', '#c98a4b') + circ(874, 202, 6, '#c98a4b'));
    put(line('M852 238l-7-16M852 238l7-16M852 220v18', INK, 2.5) + rect(844, 212, 16, 10, INK, 2));
    put(line('M928 204V140M928 170l-12-14M928 156l13-14M928 148l-9-12', '#6d5242', 4) + circ(916, 160, 4, '#e0782f') + circ(941, 146, 4, '#e0782f') + circ(919, 140, 4, '#e0782f'));
    // 毛糸屋: 屋根の上に、大きな毛糸玉と編み棒
    at('art:hodoite-amu');
    shade(1352, 462, 120);
    put(rect(1296, 392, 112, 70, '#e8ddd0')); flatRoof(1352, 392, 112, '#7a4038');
    put(line('M1318 330l64 46M1386 326l-62 52', '#c79a5b', 5) + circ(1318, 330, 5, '#a87a3e') + circ(1386, 326, 5, '#a87a3e') + circ(1352, 358, 27, '#c9584a'));
    put(line('M1330 346q22-18 44-2M1327 358q24-18 50 0M1332 372q20-16 42-2M1346 333q-14 24 0 50M1360 333q14 24 0 50', '#a83f36', 3) + line('M1378 366q18 6 16 26t6 34', '#c9584a', 3.5));
    put(rect(1304, 406, 62, 40, '#5b4030', 3)); lights.push(rect(1304, 406, 62, 40, '#ffd45c88', 3));
    for (const [x, y, f] of [[1316, 436, '#d9a441'], [1333, 436, '#4f7a5d'], [1350, 436, '#5b7d9c'], [1325, 422, '#efe8dc'], [1342, 422, '#c9584a']] as const) put(circ(x, y, 8, f) + line(`M${x - 5} ${y - 2}q5-5 10 0M${x - 5} ${y + 3}q5-5 10 0`, '#00000033', 1.5));
    put(rect(1374, 414, 26, 48, '#4f7a5d', 2)); light(1379, 420, 16, 16);
    for (let i = 0; i < 4; i++) put(rect(1296 + i * 28, 394, 28, 10, i % 2 ? '#efe8dc' : '#c9584a'));
    // こたつの見える家: 障子があいていて、赤いこたつに頭が3つ。1人だけ、外で灯油をくんでいる
    at('game:kotatsu-kara');
    shade(870, 462, 150);
    put(rect(800, 392, 140, 70, '#e6d5b4')); gable(870, 392, 140, 36, '#6b4a3a');
    put(`<rect class="yuki" x="812" y="378" width="116" height="7" rx="4" fill="${SNOW}"/>`);
    put(rect(816, 404, 86, 46, '#5b4030', 3)); lights.push(rect(816, 404, 86, 46, '#ffd45c55', 3));
    put(circ(834, 422, 8, '#23202a') + circ(859, 420, 8, '#f0c8a0') + circ(884, 422, 8, '#2c2230') + rect(820, 428, 78, 20, '#b23a48', 7) + rect(838, 425, 42, 7, '#a86d3d', 3) + circ(856, 422, 3.5, '#f08a1c') + circ(863, 422, 3.5, '#f08a1c'));
    put(rect(908, 416, 22, 46, '#8d6a4e', 2)); light(913, 422, 12, 14);
    put(rect(954, 440, 16, 22, '#3f8f5c', 5) + circ(962, 433, 7.5, '#f3cda4') + path('M954 431q8-13 16 0Z', '#4a3024') + rect(974, 446, 15, 17, '#c23a2e', 2));
    // 簡易裁判所: 民家を直した小さな裁判所。障子に、かさをさした影
    at('game:muzai-no-houga');
    shade(130, 462, 150);
    put(rect(60, 384, 140, 78, '#efe4cc') + rect(60, 450, 140, 12, '#8d8a80')); gable(130, 384, 140, 36, '#525c1e');
    put(circ(130, 366, 11, '#ffffff') + line('M125 371l9-9', INK, 3) + rect(130, 356, 10, 7, INK, 2));
    put(rect(70, 398, 62, 48, '#6e4c30', 2) + rect(73, 401, 56, 42, '#ffeec2')); lights.push(rect(73, 401, 56, 42, '#ffd45c', 1));
    const guest = path('M84 418q4-13 18-13t18 13Z', '#3a2c36') + line('M102 418v12M102 428l-9 4M99 436v7M103 434l7 3', '#3a2c36', 3) + circ(97, 422, 4.5, '#3a2c36') + rect(96, 426, 7, 11, '#3a2c36', 2) + line('M101 401v42M73 422h56', '#6e4c30', 1.5);
    put(guest); lights.push(guest);
    put(rect(146, 412, 30, 50, '#7a4a2c', 2) + line('M161 412v50', '#5a3520', 2) + rect(182, 404, 13, 44, '#ffffff', 1) + line('M188.5 409v34', INK, 3)); light(149, 418, 24, 14);
    at();
    for (const [x, y, s] of [[16, 196, 0.7], [296, 200, 0.7], [690, 214, 0.9], [760, 400, 0.9], [1400, 210, 0.9], [1034, 190, 0.8]] as const) pine(x, y, s);
    lamp(208, 250); lamp(668, 250); lamp(906, 250); lamp(1020, 462); lamp(1380, 250);
  },
  umi() {
    // Land and sea of its own, for a picture that stands alone (and half a picture more on each side).
    land(rect(-720, 0, 2880, 560, '#cbdcae') + path('M-720 350Q-300 322 60 350T760 336 1460 350 2160 330V560H-720Z', '#ecdcb2') + `<rect class="yuki" x="-720" width="2880" height="560" fill="#ffffff" opacity=".45"/>`);
    land(path('M-720 430Q-300 408 60 434T760 412 1460 434 2160 416V560H-720Z', '#6fa9c6') + line('M-720 430Q-300 408 60 434T760 412 1460 434 2160 416', '#ffffff', 5));
    land(rect(-720, 252, 2880, 36, ROAD) + [-494, 226, 946, 1666].map((x) => rect(x, 0, 32, 270, ROAD)).join('') + line('M-708 270H2150', '#d9d1bf', 2, ' stroke-dasharray="14 16"'));
    if (!bare) for (const [x, y] of [[-640, 200], [-560, 180], [-400, 210], [-250, 190], [-90, 214], [1500, 200], [1600, 186], [1760, 214], [1900, 190], [2080, 206]] as const) pine(x, y);
    // 丘の実験室: 三角のフラスコの看板。中で、点がいっせいに動いている
    at('page:lab/');
    shade(118, 196, 150);
    put(rect(44, 122, 148, 74, '#e9edf2') + rect(44, 176, 148, 20, '#c3cad4')); flatRoof(118, 122, 148, '#3f4654');
    put(rect(54, 136, 86, 42, '#1d2430', 3)); lights.push(rect(54, 136, 86, 42, '#ffe50033', 3));
    const dots = Array.from({ length: 32 }, (_, i) => circ(61 + (i % 8) * 10.4, 143 + Math.floor(i / 8) * 9.4, 3, (i * 7) % 3 ? '#ffe500' : '#7d8590')).join('');
    put(dots); lights.push(dots);
    put(rect(150, 142, 30, 54, '#2f4d6e', 2)); light(155, 148, 20, 18);
    put(path('M108 66h20v18l22 34H86l22-34Z', '#ffffff') + path('M100 98h36l13 20H87Z', '#ffe500') + rect(104, 60, 28, 8, '#3f4654', 3) + circ(112, 106, 3.5, '#ffffff') + circ(124, 111, 2.5, '#ffffff'));
    lights.push(path('M100 98h36l13 20H87Z', '#ffe500'));
    // かたむいた家: 家だけが、ななめ。中にいる人は、まっすぐ立っている
    at('page:damashie/');
    shade(362, 196, 140);
    put(`<g transform="rotate(-11 300 196)">${rect(300, 122, 128, 82, '#b98ab6')}${rect(300, 122, 64, 82, '#a878a6')}${path('M286 124L364 70 442 124Z', '#5a3f63')}</g>`);
    put(`<path class="yuki" d="M288 110L349 60 404 88q-20 8-32-4-14 14-30 6-18 18-54 20Z" fill="${SNOW}"/>`);
    put(`<g transform="rotate(-11 300 196)">${rect(376, 148, 34, 56, '#5a3f63', 2)}${rect(314, 142, 38, 34, '#7f9db0', 2)}</g>`);
    lights.push(`<g transform="rotate(-11 300 196)">${rect(314, 142, 38, 34, GLOW, 2)}</g>`);
    const upright = circ(331, 146, 6.5, '#23262f') + rect(324, 152, 14, 20, '#23262f', 4);
    put(upright); lights.push(upright);
    put(line('M428 194l18-31 18 31Z', '#c79a5b', 6) + line('M446 163l-9 15', '#8a5a3c', 6));
    // 海べの博物館: 丸い屋根に星、正面にチョウチンアンコウ
    at('page:zukan/');
    shade(600, 196, 170);
    put(rect(516, 118, 168, 78, '#e3dccb') + [530, 560, 632, 662].map((x) => rect(x, 128, 11, 60, '#ffffff', 2)).join('') + rect(510, 188, 180, 10, '#b9b1a0', 2) + rect(510, 112, 180, 9, '#8b8574', 2));
    put(path('M546 112a54 54 0 0 1 108 0Z', '#22304a') + path('M594 58h12v54h-12Z', '#101826') + line('M600 96L622 50', '#d9d3c4', 8) + [[562, 92], [574, 78], [630, 88], [640, 102]].map(([x, y]) => circ(x, y, 2, '#ffffff')).join(''));
    put(`<path class="yuki" d="M552 90a54 54 0 0 1 40-32v8q-22 6-32 26Z" fill="${SNOW}"/>`);
    lights.push(rect(594, 60, 12, 50, '#ffe08a88') + [[562, 92], [574, 78], [630, 88], [640, 102]].map(([x, y]) => circ(x, y, 2.4, '#fff6c4')).join(''));
    put(rect(580, 140, 40, 56, '#123047', 3) + `<ellipse cx="596" cy="170" rx="13" ry="10" fill="#3a2c26"/>` + path('M584 170l-8-7v14Z', '#3a2c26') + line('M601 161q6-10 10-3', '#3a2c26', 2) + circ(612, 159, 3, '#8ff0ff') + path('M604 170l6-3-3 8Z', '#ffffff'));
    lights.push(rect(580, 140, 40, 56, '#1d6a8a88', 3) + circ(612, 159, 8, '#8ff0ff88') + circ(612, 159, 3, '#dffcff'));
    // 海べの8階建て: まんなかのガラスの筒を、エレベーターが下りてくる
    at('story:teiin-9mei');
    shade(126, 408, 132);
    put(rect(70, 292, 112, 116, '#f2ece0') + rect(64, 286, 124, 8, '#1d4a43', 2) + rect(112, 274, 30, 14, '#1d4a43', 2) + rect(114, 292, 26, 116, '#1d4a43') + rect(118, 296, 18, 108, '#9fc3cf'));
    for (let i = 0; i < 8; i++) for (const x of [76, 95, 145, 164]) pane(x, 297 + i * 13.6, 13, 8, (i * 3 + x) % 4 !== 1);
    put(rect(118, 377, 18, 14, '#fff3cf') + line('M127 296V377', '#5f7f86', 1.5) + [122, 127, 132].map((x) => circ(x, 385, 2, INK)).join('')); lights.push(rect(118, 377, 18, 14, '#ffd45c') + [122, 127, 132].map((x) => circ(x, 385, 2, INK)).join(''));
    put(rect(112, 394, 30, 14, '#0e1d1b')); light(116, 396, 22, 12, 1);
    // 島へ渡る船: 桟橋と、らくがきの帆。沖に小さな島
    at('game:ichiman-nen');
    put(rect(330, 428, 74, 9, '#a87a3e', 1) + [338, 364, 392].map((x) => rect(x, 434, 6, 24, '#7a5b41')).join(''));
    put(path('M404 446H486L472 470H418Z', '#d9483b') + rect(404, 442, 82, 6, '#ffffff', 2) + line('M440 446V376', '#6b4f3a', 5) + path('M444 380Q482 398 484 436H444Z', '#fffaf0') + path('M436 390Q412 410 410 436H436Z', '#fffaf0'));
    put(circ(462, 410, 8, '#e5482f') + line('M458 417l-4 11M466 417l4 11', INK, 2.5) + circ(460, 408, 1.5, '#fff') + circ(465, 408, 1.5, '#fff'));
    put(`<ellipse cx="640" cy="462" rx="58" ry="9" fill="#dfeef4"/>` + path('M588 460Q604 430 626 436 640 404 660 430 684 436 692 460Z', '#7dbb57') + path('M640 412q6-8 14 6l-6 6Z', '#ffffff') + line('M612 448l-3 9M618 448l3 9', INK, 2) + circ(615, 443, 6, '#2f6fde'));
    lights.push(circ(440, 374, 4, GLOW) + circ(440, 374, 12, '#ffd45c55'));
    // 小さな島に、刈りこんだ木が1本。「木」のとなりで「人」が寝ている
    at('game:ki-no-tonari');
    put(`<ellipse cx="880" cy="472" rx="82" ry="10" fill="#dfeef4"/>` + path('M806 470Q822 446 846 448 880 438 916 448 942 448 954 470Z', '#7dbb57'));
    put(rect(886, 352, 15, 98, '#2f7f41', 4) + rect(848, 376, 90, 14, '#2f7f41', 5) + circ(936, 380, 11, '#2f7f41') + path('M888 388Q874 420 846 438L842 428Q864 412 874 388Z', '#2f7f41') + path('M898 388Q912 420 938 436L944 426Q922 410 912 388Z', '#2f7f41') + circ(940, 429, 9, '#2f7f41'));
    put([[892, 362], [896, 372], [860, 382], [876, 380], [918, 382], [936, 377], [868, 404], [856, 424], [918, 404], [932, 424], [892, 404], [896, 424], [891, 440]].map(([x, y]) => circ(x!, y!, 2.6, '#8fcf4f')).join(''));
    put(path('M836 398l10 3Q846 424 824 452L819 448Q836 424 836 398Z', INK) + path('M841 418Q846 440 862 448L856 453Q842 446 836 426Z', INK) + words(812, 396, 'ぐう', 15, INK));
    // 窓ぎわの喫茶店: 屋根の上に、大きなコップとレモン
    at('art:asa-no-mizu');
    shade(838, 196, 136);
    put(rect(772, 126, 132, 70, '#f6efe0')); flatRoof(838, 126, 132, '#4f7a5d');
    for (let i = 0; i < 6; i++) put(rect(772 + i * 22, 130, 22, 13, i % 2 ? '#ffffff' : '#4f7a5d'));
    put(rect(782, 150, 74, 36, '#7f9db0', 2) + rect(782, 150, 74, 16, '#a9c4d2', 2)); lights.push(rect(782, 150, 74, 36, '#ffd45ccc', 2));
    put(rect(866, 148, 28, 48, '#8a5a3c', 2)); light(871, 154, 18, 18);
    put(path('M812 68h44l-5 50h-34Z', '#ffffffcc') + path('M815 88h38l-3 30h-32Z', '#9fd0e0') + `<ellipse cx="834" cy="88" rx="19" ry="3.500" fill="#cfeaf2"/>` + circ(872, 104, 13, '#f2cf1d') + path('M884 100l7 3-6 6Z', '#f2cf1d'));
    put(rect(796, 176, 8, 10, '#ffffffcc', 1) + rect(824, 176, 8, 10, '#ffffffcc', 1));
    // 雨あがりの小路: 看板が2まいと、水たまり
    at('art:ameagari-nijuniji');
    shade(1082, 196, 160);
    put(rect(1006, 104, 60, 92, '#4a5162') + rect(1100, 90, 58, 106, '#3d4456')); flatRoof(1036, 104, 60, '#23262f'); flatRoof(1129, 90, 58, '#23262f');
    pane(1014, 152, 42, 36); pane(1108, 146, 42, 42); pane(1018, 116, 14, 16); pane(1132, 104, 14, 16);
    put(rect(1064, 100, 20, 62, '#ff9f3f', 2) + rect(1084, 112, 18, 50, '#3fc4b8', 2)); lights.push(rect(1064, 100, 20, 62, '#ffa94d', 2) + rect(1084, 112, 18, 50, '#54e0d2', 2));
    const signs = words(1074, 122, '質', 16, '#ffffff') + words(1093, 134, '薬', 14, '#ffffff') + rect(1070, 130, 8, 3, '#ffffff') + rect(1070, 138, 8, 3, '#ffffff');
    put(signs); lights.push(signs);
    put(`<ellipse cx="1082" cy="212" rx="50" ry="9" fill="#5b7d94"/>` + rect(1066, 206, 12, 10, '#ff9f3f99', 3) + rect(1086, 206, 10, 9, '#3fc4b899', 3)); lights.push(rect(1066, 206, 12, 10, '#ffa94dcc', 3) + rect(1086, 206, 10, 9, '#54e0d2cc', 3));
    // 鳥かごの岩: 棒が1本ない。インコは、もう外にいる
    at('story:yomu-tabi-ni-ichigyou');
    const kago = (svg: string) => `<g transform="translate(-41)">${svg}</g>`;
    put(kago(`<ellipse cx="1394" cy="466" rx="44" ry="8" fill="#dfeef4"/>` + path('M1352 464L1366 444 1424 442 1436 464Z', '#8d8a84') + path('M1366 444L1424 442 1418 450 1372 452Z', '#a9a59d')));
    put(kago(rect(1362, 438, 62, 8, '#6b3fb0', 3) + line('M1366 438V378M1378 438V362M1408 438V362M1420 438V378', '#6b3fb0', 4) + line('M1366 380C1366 344 1420 344 1420 380M1366 392H1420M1393 354V340', '#6b3fb0', 5) + circ(1393, 335, 6, '#6b3fb0') + circ(1393, 335, 2.5, '#dfeef4')));
    const inko = path('M1398 428C1386 424 1386 398 1398 394 1410 392 1414 402 1410 414 1408 424 1404 428 1398 428Z', '#6fbf3a') + path('M1392 424L1386 446 1394 446 1400 428Z', '#1c8f6a') + circ(1402, 398, 8, '#ffe14a') + path('M1409 396l7 3-7 5Z', '#ff8d6b') + circ(1404, 396, 1.8, INK);
    put(kago(`<g transform="translate(38 -54)">${inko}</g>` + line('M1420 378h24', '#6b3fb0', 4)));
    lights.push(kago(circ(1393, 418, 7, GLOW) + circ(1393, 418, 16, '#ffd45c55')));
    // みかんの売店: お金は缶へ。だれもいない
    at('art:kotatsu-no-mikan');
    shade(1320, 196, 124);
    put(rect(1264, 136, 6, 60, '#7a5b41') + rect(1370, 136, 6, 60, '#7a5b41') + path('M1250 140L1266 110H1374L1390 140Z', '#c9762f') + `<path class="yuki" d="M1260 122l6-12h108l6 12q-18 8-32 0-16 10-30 0-14 9-28 0-14 8-30 0Z" fill="${SNOW}"/>`);
    put(rect(1262, 166, 116, 30, '#d9b07a', 2) + [0, 1, 2, 3, 4, 5, 6].map((i) => circ(1276 + i * 15, 161, 8, '#f08a2c') + (i < 6 ? circ(1283.5 + i * 15, 149, 8, '#f59c42') : '') + (i > 0 && i < 6 ? circ(1276 + i * 15, 138, 7.5, '#f08a2c') : '')).join(''));
    put(rect(1276, 172, 58, 18, '#fffaf0', 2) + words(1305, 186, '100円', 13, INK) + rect(1346, 172, 18, 20, '#8b94a0', 3) + rect(1350, 175, 10, 3, INK, 1)); lights.push(rect(1262, 128, 116, 38, '#ffd45c55', 3));
    // 灯台: 岩の上。沖を、朝から見ている
    at('art:oki-no-asa');
    const toudai = (svg: string) => `<g transform="translate(-44)">${svg}</g>`;
    put(toudai(path('M1118 448Q1130 420 1160 424 1186 404 1216 420 1250 416 1262 446 1190 462 1118 448Z', '#8b8a86') + line('M1138 440q24-12 50-6t52-4', '#a9a8a2', 4)));
    put(toudai(path('M1172 428L1179 322H1201L1208 428Z', '#ffffff') + path('M1175.500 376h29l1.600 24h-32.200Z', '#d9483b') + path('M1178.200 336h23.600l1.200 18h-26Z', '#d9483b') + rect(1172, 314, 36, 9, '#3f4654', 2) + rect(1180, 292, 20, 22, '#bfe0ee', 2) + path('M1176 293q14-18 28 0Z', '#d9483b') + rect(1184, 408, 12, 20, '#5b4030', 4)));
    lights.push(toudai(path('M1190 303L1400 262V344Z', '#ffe9a540') + path('M1190 303L980 262V344Z', '#ffe9a526') + circ(1190, 303, 11, '#fff3c0')));
    at();
    // 波と、かもめ
    for (const [x, y] of [[560, 496], [790, 478], [930, 508], [1040, 470], [1330, 490], [1400, 520]] as const) put(line(`M${x} ${y}q9-8 18 0t18 0`, '#b9dcea', 3));
    for (const [x, y] of [[540, 366], [574, 380], [1010, 350], [1300, 362]] as const) put(line(`M${x - 9} ${y - 4}q5-5 9 2 4-7 9-2`, '#ffffff', 3.5));
    for (const [x, y, s] of [[208, 214, 0.7], [470, 220, 0.8], [706, 196, 0.9], [920, 200, 0.8], [1210, 210, 0.9], [1412, 210, 0.8]] as const) pine(x, y, s);
    lamp(286, 250); lamp(700, 250); lamp(1000, 250); lamp(1250, 250);
  },
};

/** How far a picture goes on past each side, for /machi/dekiru-made/ where it has a row to itself. */
export const BLEED: Readonly<Record<string, number>> = { yokocho: 720, umi: 720 };

export function drawDistrict(id: string, alone = true): Art {
  const draw = DRAW[id];
  if (!draw) throw new Error(`町の地図: 絵のない区画 ${id}`);
  base = [];
  lights = [];
  bare = alone ? '' : id;
  draw();
  bare = '';
  return { base: joined(base), lights: joined(lights) };
}

const MARK = /^<\/g><g(?: data-b="([^"]*)")?>$/;
/** The buildings of a district one by one, by their refs, still where they stand in its picture. For the bus. */
export function housesOf(id: string): Map<string, Art> {
  drawDistrict(id);
  const cut = (pieces: readonly string[]) => {
    const own = new Map<string, string>();
    let ref = '';
    for (const s of pieces) {
      const mark = MARK.exec(s);
      if (mark) ref = mark[1] ?? '';
      else if (ref) own.set(ref, (own.get(ref) ?? '') + s);
    }
    return own;
  };
  const glow = cut(lights);
  return new Map([...cut(base)].map(([ref, art]) => [ref, { base: art, lights: glow.get(ref) ?? '' }]));
}

const ON_WATER = new Set(['uso:bucho', 'art:mumeito-sokuryozu', 'game:ichiman-nen', 'game:ki-no-tonari', 'art:oki-no-asa', 'story:yomu-tabi-ni-ichigyou']);
/** Empty plots, one for each place on land: four stakes and a rope. For /machi/dekiru-made/. */
export const lotsOf = (places: readonly { ref: string; x: number; y: number }[]): string =>
  places
    .filter((p) => !ON_WATER.has(p.ref))
    .map(({ ref, x, y }) =>
      `<g data-lot="${ref}">` + path(`M${x - 54} ${y - 48}H${x + 54}L${x + 64} ${y - 4}H${x - 64}Z`, '#1c24300f') +
      line(`M${x - 54} ${y - 58}H${x + 54}L${x + 64} ${y - 16}H${x - 64}Z`, '#ffffff', 2.5) +
      line(`M${x - 54} ${y - 48}v-15M${x + 54} ${y - 48}v-15M${x - 64} ${y - 4}v-18M${x + 64} ${y - 4}v-18`, '#8a5a3c', 5) + '</g>')
    .join('');
