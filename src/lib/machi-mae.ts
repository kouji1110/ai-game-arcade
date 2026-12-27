/**
 * 前の町, between 折れまがった地層 and 地球のまん中 on 町の地図: the town that stood here before this one, being dug out. Each place
 * is a trench cut in steps, with strings and numbered pegs over it, and in it an old, fired-clay version of something the town
 * still has. The hole that somebody dug passes through. No road, no bus, no snow; the diggers' lamps burn day and night.
 * `FREE` holds trenches waiting for a tenant: take one out, draw the house after `at(...)` (feet at y, inside x ± 86, at most
 * 100 high), add the place in machi.ts (y 196 or 456).
 */
import type { Shape } from './machi-ground';
import { GLOW, INK, at, circ, land, line, lights, path, put, rect, words } from './machi-pen';
import { boot } from './machi-shiwa';

type Empty = 'post' | 'kame' | 'jihanki' | 'shingou' | 'oudan' | 'kuruma';
export const FREE: readonly (readonly [number, number, Empty])[] = [
];
const SPOTS = [122, 362, 600, 842, 1082, 1320].flatMap((x) => [[x, 196], [x, 456]] as const);

const SOIL = '#8a5c3d';
const BEDS = ['#9d6c47', '#7b5038', '#a9794f', '#86573b'] as const;
const LIP = '#d6a86f';
const CLAY = '#e8975a';
const DARK = '#c4703f';
const HOLLOW = '#3a2019';
const WHITE = '#fffaf0';
const SKIN = ['#f0c8a0', '#a8704c'] as const;
const HOLE = 242;

/** The dug earth, `top` being where the district begins. On a phone the right half lies under the left one. */
export function dig(shape: Shape, w: number, top: number, th: number): string {
  const halves = shape === 'wide' ? [0] : [0, th];
  const end = th * halves.length;
  const [a, b] = [-80, w + 80];
  const out = [rect(a, top - 4, b - a, end + 8, SOIL)];
  // A terrace edge: flat, a step down, flat, a step up.
  const stair = (y: number, deep: number) => `M-120 ${y}${`h150v${deep}h180v${-deep}h150`.repeat(Math.ceil((b + 120) / 480))}`;
  for (const half of halves) {
    const t = top + half;
    for (const [i, [y, h, deep]] of ([[2, 62, 8], [214, 40, 14], [300, 190, 0], [478, 34, 12]] as const).entries()) {
      out.push(path(`${stair(t + y, deep)}v${h}H-120Z`, BEDS[i]!), line(stair(t + y, deep), LIP, 4));
    }
    // Small finds still in the earth: shards and pebbles.
    for (const [x, y, r] of [[52, 268, 20], [318, 246, -34], [486, 520, 12], [668, 262, 50], [790, 524, -18], [1012, 250, 28], [1150, 518, 66], [1378, 274, -46]] as const)
      if (x < b) out.push(`<g transform="translate(${x} ${t + y}) rotate(${r})">${path('M-13-5L4-10 13 4-6 9Z', CLAY) + line('M-7-1l13-3', DARK, 2)}</g>`, circ(x + 34, t + y + 8, 4, LIP));
  }
  // The floor of the district is the ceiling of 地球のまん中, in the same dark.
  out.push(path(`${stair(top + end - 12, 8)}V${top + end + 6}H-120Z`, '#533f42'));
  // The hole, on its way from the folded beds to the core.
  const [t0, t1] = [top - 6, top + end + 8];
  out.push(rect(HOLE - 26, t0, 52, t1 - t0, '#2a2c36') + line(`M${HOLE - 26} ${t0}V${t1}M${HOLE + 26} ${t0}V${t1}`, '#d9a05a', 4));
  out.push(line(`M${HOLE - 11} ${t0}V${t1}M${HOLE + 9} ${t0}V${t1}`, '#b98a55', 3.5) + line(Array.from({ length: Math.floor((t1 - t0 - 20) / 20) }, (_, i) => `M${HOLE - 11} ${t0 + 18 + i * 20}h20`).join(''), '#b98a55', 3));
  for (const [dy, turn] of [[150, -30], [410, 62], ...(shape === 'tall' ? [[730, -8], [960, 140]] : [])] as const) out.push(boot(HOLE, top + dy, turn));
  return out.join('');
}

/** A trench cut in steps, its floor at y; `no` is what the peg says. */
function trench(x: number, y: number, no: number) {
  const cut = (g: number) => `M${x - 86 - g} ${y + 5 + g}V${y - 40}h-4V${y - 80}h-4V${y - 122 - g}H${x + 94 + g}V${y - 80}h-4V${y - 40}h-4V${y + 5 + g}Z`;
  put(path(cut(5), LIP) + path(cut(0), '#56382c') + rect(x - 86, y - 34, 172, 34, '#4a2f26') + rect(x - 86, y - 3, 172, 8, '#b98656'));
  // The strings the diggers measure by.
  put(line(`M${x - 32} ${y - 122}V${y - 3}M${x + 32} ${y - 122}V${y - 3}M${x - 92} ${y - 62}H${x + 92}`, '#fffaf033', 1.5) + line(`M${x - 102} ${y - 128}H${x + 102}`, WHITE, 2));
  for (const s of [-1, 1]) put(rect(x + s * 100 - 3, y - 132, 6, 20, '#e0c08a', 2));
  put(rect(x - 100, y - 144, 20, 15, WHITE, 3) + words(x - 90, y - 132.5, String(no), 11, INK));
  put(line(`M${x} ${y - 128}v12`, INK, 2) + circ(x, y - 112, 4.5, '#fff3c4'));
  lights.push(path(cut(0), '#ffcf7a2b') + circ(x, y - 112, 15, '#ffe9a544') + circ(x, y - 112, 5, '#fff3c4'));
}
const board = (x: number, y: number) => put(line(`M${x} ${y}v-18`, '#e0c08a', 5) + rect(x - 21, y - 40, 42, 23, WHITE, 3) + words(x, y - 23.5, '空き', 15, INK));
/** The two round holes and the round mouth of everything fired here. */
const face = (x: number, y: number, s = 1) => circ(x - 6 * s, y, 3 * s, HOLLOW) + circ(x + 6 * s, y, 3 * s, HOLLOW) + circ(x, y + 9 * s, 2.6 * s, HOLLOW);
/** Somebody made of clay, standing. */
const doll = (x: number, y: number, arms: string) => path(`M${x - 12} ${y}L${x - 9} ${y - 34}q9-6 18 0L${x + 12} ${y}Z`, CLAY) + rect(x - 11, y - 14, 22, 4, DARK) + line(arms, CLAY, 6) + rect(x - 11, y - 58, 22, 24, CLAY, 10) + rect(x - 13, y - 60, 26, 6, DARK, 3) + face(x, y - 46, 0.8);

const EMPTY: Record<Empty, (x: number, y: number) => void> = {
  /** A post box of clay; the letter is a tile and does not quite go in. */
  post(x, y) {
    put(rect(x - 34, y - 8, 52, 9, DARK, 3) + rect(x - 30, y - 74, 44, 68, CLAY, 14) + path(`M${x - 38} ${y - 70}q30-42 60 0Z`, DARK) + circ(x - 8, y - 93, 5, CLAY) + rect(x - 24, y - 58, 32, 9, HOLLOW, 4));
    put(`<g transform="rotate(-14 ${x} ${y - 62})">${rect(x - 18, y - 70, 20, 15, '#f4c491', 2) + line(`M${x - 14} ${y - 66}h12M${x - 14} ${y - 61}h8`, DARK, 2)}</g>`);
    put(rect(x - 24, y - 38, 32, 4, DARK) + face(x - 8, y - 26, 0.7));
    board(x + 56, y);
  },
  /** 部長 was here before as well, in the same tie. */
  kame(x, y) {
    for (const dx of [-42, -18, 10]) put(rect(x + dx, y - 14, 14, 15, DARK, 4));
    put(path(`M${x - 56} ${y - 12}q0-54 44-54t44 54Z`, CLAY) + line(`M${x - 32} ${y - 56}l8 20h24l8-20M${x - 24} ${y - 36}l-20 20M${x} ${y - 36}l18 20M${x - 24} ${y - 36}l12 22 12-22`, DARK, 3) + rect(x - 60, y - 17, 96, 8, DARK, 4));
    put(path(`M${x + 26} ${y - 14}q-2-40 20-40t18 26q-4 14-20 14Z`, CLAY) + circ(x + 42, y - 39, 3.4, HOLLOW) + circ(x + 55, y - 39, 3.4, HOLLOW) + line(`M${x + 43} ${y - 28}h12`, HOLLOW, 3));
    put(path(`M${x + 40} ${y - 16}h9l-1 5 4 11-7 6-7-6 4-11Z`, '#2456b8'));
    board(x + 72, y - 2);
  },
  /** It sells one kind of stone, and has one left. */
  jihanki(x, y) {
    put(rect(x - 44, y - 92, 66, 93, CLAY, 9) + rect(x - 36, y - 84, 50, 42, HOLLOW, 4) + rect(x - 36, y - 52, 50, 4, '#f4c491'));
    put(path(`M${x - 22} ${y - 52}q-5-18 10-20 17-2 17 11 0 9-9 9Z`, '#b9bcc4') + circ(x - 12, y - 64, 3, '#e4e6ea'));
    put(rect(x - 22, y - 42, 22, 13, WHITE, 2) + words(x - 11, y - 32, '1石', 10, INK) + rect(x + 6, y - 40, 4, 12, HOLLOW, 2) + circ(x - 31, y - 34, 4.5, '#d8472e') + rect(x - 30, y - 20, 38, 12, HOLLOW, 4));
    lights.push(rect(x - 36, y - 84, 50, 32, '#ffe9a577', 4));
    board(x + 56, y);
  },
  /** A traffic light with three eyes; the middle one is awake. */
  shingou(x, y) {
    put(rect(x - 26, y - 62, 14, 63, CLAY, 5) + rect(x - 34, y - 8, 30, 9, DARK, 3));
    put(rect(x - 58, y - 96, 80, 36, CLAY, 17) + rect(x - 52, y - 101, 68, 8, DARK, 4));
    for (const [dx, f] of [[-40, HOLLOW], [-18, '#ffd21e'], [4, HOLLOW]] as const) put(circ(x + dx, y - 78, 9.5, DARK) + circ(x + dx, y - 78, 7, f));
    put(doll(x + 32, y, `M${x + 24} ${y - 28}l-6 12M${x + 40} ${y - 28}l6 12`));
    lights.push(circ(x - 18, y - 78, 7, GLOW) + circ(x - 18, y - 78, 15, '#ffd45c44'));
    board(x + 68, y);
  },
  /** A crossing laid in small stones, and one person using it with a hand up. */
  oudan(x, y) {
    put(path(`M${x - 84} ${y + 1}l16-36h112l16 36Z`, '#6d6a70'));
    for (let row = 0; row < 4; row++)
      for (let i = 0; i < 5; i++) {
        const [x0, yy, k] = [x - 76 + i * 28 + row * 1.6 - i * row * 1.1, y - 7 - row * 8.4, 1 - row * 0.05];
        put(rect(x0 + 3, yy, 7 * k, 7, WHITE, 1) + rect(x0 + 11, yy, 7 * k, 7, '#e9e0cc', 1));
      }
    put(`<g transform="translate(0 -12)">${doll(x - 20, y, `M${x - 28} ${y - 28}l-5 12M${x - 12} ${y - 30}l13-31`)}</g>`);
    board(x + 64, y);
  },
  /** Two wheels of stone. */
  kuruma(x, y) {
    put(line(`M${x - 46} ${y - 24}l20-30h38l16 30M${x - 26} ${y - 54}l18 32 20-32M${x - 26} ${y - 54}v-10M${x + 12} ${y - 54}l-4-18h14`, CLAY, 8));
    for (const dx of [-46, 28]) put(circ(x + dx, y - 23, 24, '#9a9ca6') + circ(x + dx, y - 23, 17, '#b9bcc4') + circ(x + dx, y - 23, 6, HOLLOW));
    put(rect(x - 40, y - 72, 26, 9, DARK, 4) + circ(x + 24, y - 72, 5, DARK));
    board(x + 68, y);
  },
};

/* ---------- who lives here ---------- */

/** One tile standing on end, seen from behind: green, with the ivory along its top. */
const back = (x: number, y: number) => rect(x, y - 27, 19, 27, '#f7efd8', 4) + rect(x, y - 21, 19, 21, '#1f8a62', 3) + rect(x + 3, y - 18, 4, 15, '#3fa87e', 2);
/** One tile shown from the front. */
const tile = (x: number, y: number, mark: string) => rect(x, y - 25, 19, 25, '#1f8a62', 4) + rect(x, y - 25, 19, 21, WHITE, 3) + mark;
/** 俺ならこうする 麻雀プロ編: 牌を立てて建てた家。窓のテレビを、どてらの人が外から指さしている */
function mahjong(x: number, y: number) {
  for (const row of [0, 27]) for (let i = 0; i < 6; i++) put(back(x - 80 + i * 20, y - row));
  const pips = (px: number, py: number, f: string) => circ(px + 6, py - 20, 2.8, f) + circ(px + 13, py - 15, 2.8, f) + circ(px + 6, py - 10, 2.8, f);
  for (const [i, dx] of [-70, -50, -30, -10, 10].entries()) put(tile(x + dx, y - 55, pips(x + dx, y - 55, ['#2456b8', '#1f8a62', '#d8472e'][i % 3]!)));
  for (const dx of [-50, -10]) put(tile(x + dx, y - 80, line(`M${x + dx + 6} ${y - 100}v11M${x + dx + 13} ${y - 100}v11`, '#1f8a62', 2.6)));
  put(rect(x - 30, y - 106, 19, 26, '#1f8a62', 4) + rect(x - 30, y - 106, 19, 22, WHITE, 3) + words(x - 20.5, y - 89, '中', 14, '#c22d1c'));
  // The television, with the table of somebody else's game in it.
  put(line(`M${x - 42} ${y - 49}l-7-10M${x - 34} ${y - 49}l7-10`, INK, 2) + rect(x - 66, y - 49, 56, 41, '#3a2a24', 6) + rect(x - 62, y - 45, 42, 33, '#2f9a70', 4) + circ(x - 15, y - 37, 2.5, LIP) + circ(x - 15, y - 29, 2.5, LIP));
  put(rect(x - 50, y - 37, 18, 17, '#17634a') + [[-54, -35], [-54, -28], [-30, -35], [-30, -28]].map(([dx, dy]) => rect(x + dx!, y + dy!, 3.5, 6, WHITE, 1)).join('') + [0, 1, 2, 3].map((i) => rect(x - 50 + i * 5, y - 44, 3.5, 5, WHITE, 1) + rect(x - 50 + i * 5, y - 18, 3.5, 5, WHITE, 1)).join(''));
  lights.push(rect(x - 62, y - 45, 42, 33, '#bff0ffaa', 4));
  // Somebody in a padded jacket, who would have done it otherwise.
  put(line(`M${x + 54} ${y}v-13M${x + 66} ${y}v-13`, '#1b2547', 8) + path(`M${x + 40} ${y - 11}q-2-37 20-38t22 38Z`, '#b5341f'));
  put(line(`M${x + 50} ${y - 44}l-4 33M${x + 62} ${y - 47}v36M${x + 74} ${y - 42}l3 30M${x + 43} ${y - 26}q18 4 37 0`, '#e6a12e', 2) + line(`M${x + 52} ${y - 48}l8 18 8-18`, '#1b2547', 6));
  put(line(`M${x + 47} ${y - 38}L${x + 22} ${y - 42}`, '#b5341f', 10) + line(`M${x + 20} ${y - 42}l-11 1`, SKIN[0], 6) + circ(x + 61, y - 61, 12, SKIN[0]) + path(`M${x + 49} ${y - 62}a12 12 0 0 1 24 0q-12-7-24 0Z`, INK) + circ(x + 54, y - 59, 1.8, INK) + circ(x + 55, y - 53, 2.8, '#7a1420'));
}
/** 木戸さんの席: 断面になった小さな式場。丸いテーブルと名札。戸の外に、椅子が1脚 */
function kido(x: number, y: number) {
  const chair = (cx: number, s: number, f: string) => line(`M${cx - 7} ${y}v-18M${cx + 7} ${y}v-18M${cx + s * 7} ${y - 18}v-22`, f, 3.5) + rect(cx - 10, y - 21, 20, 5, f, 2);
  put(path(`M${x - 88} ${y - 74}L${x - 28} ${y - 100}L${x + 46} ${y - 74}Z`, '#5f7f86') + rect(x - 80, y - 76, 118, 77, '#f6e3c6') + rect(x - 84, y - 78, 126, 7, '#3f5a62', 2) + rect(x - 80, y - 7, 118, 8, '#a9744a'));
  put(line(`M${x - 24} ${y - 71}v8`, INK, 1.8) + path(`M${x - 36} ${y - 58}q12-12 24 0Z`, '#ffd45c') + [-32, -24, -16].map((dx) => circ(x + dx, y - 55, 2.2, '#fffdf6')).join(''));
  put(chair(x - 66, -1, '#8a5a3c') + chair(x + 18, 1, '#8a5a3c'));
  put(path(`M${x - 56} ${y - 31}h64l7 27q-9 5-13 0-7 5-13 0-7 5-13 0-7 5-13 0-6 5-13 0-3 3-12 0Z`, '#ffffff') + line(`M${x - 40} ${y - 24}l-4 18M${x - 8} ${y - 24}l4 18M${x - 24} ${y - 24}v18`, '#dcd8cc', 2) + rect(x - 57, y - 33, 66, 5, '#ffffff', 2.5));
  for (const dx of [-50, -37, -8, 4]) put(path(`M${x + dx - 5} ${y - 33}l5-9 5 9Z`, '#ffffff') + line(`M${x + dx - 2} ${y - 36}h4`, INK, 1.6));
  put(rect(x - 27, y - 43, 9, 10, '#2f7d83', 2) + circ(x - 27, y - 46, 4, '#e0557a') + circ(x - 19, y - 47, 4, '#fffdf6') + circ(x - 23, y - 51, 4, '#e0557a'));
  put(rect(x + 34, y - 54, 8, 55, '#7a4a2c') + circ(x + 36, y - 27, 2, '#ffd21e'));
  put(chair(x + 66, 1, '#f2e2c4'));
  lights.push(rect(x - 80, y - 71, 114, 64, '#ffcf7a3d') + path(`M${x - 36} ${y - 58}q12-12 24 0Z`, GLOW));
}

/** セヴィムの71年: 坂に止めて時計を掛け、時計屋の二つめの部屋になった黄色いバス。窓から人さし指。車輪に違反の紙 */
function sevim(x: number, y: number) {
  put(path(`M${x - 84} ${y - 12}v-52q0-10 10-10h112q8 0 12 8l16 32q4 4 4 10v12Z`, '#f0b323') + rect(x - 84, y - 30, 154, 5, '#fbf1d9') + rect(x - 84, y - 16, 154, 6, '#b97d12'));
  put([-76, -44, -12].map((dx) => rect(x + dx, y - 66, 28, 30, '#bfd3cf', 3)).join('') + path(`M${x + 22} ${y - 66}h17l14 30h-31Z`, '#bfd3cf'));
  put(path(`M${x - 72} ${y - 56}l10-8 10 8Z`, '#54392c') + rect(x - 70, y - 57, 16, 20, '#54392c', 2) + circ(x - 62, y - 50, 6, '#fffaf0') + line(`M${x - 62} ${y - 50}v-4M${x - 62} ${y - 50}l3 2M${x - 62} ${y - 43}l2 5`, INK, 1.5));
  put(path(`M${x + 24} ${y - 36}q0-10 8-10t9 10Z`, '#c9452f') + circ(x + 32, y - 51, 6.5, SKIN[0]) + path(`M${x + 25} ${y - 51}a7 7 0 0 1 14 0q-6-5-14 0Z`, '#d6cfc6') + line(`M${x + 39} ${y - 41}l11-12`, '#c9452f', 4) + line(`M${x + 50} ${y - 53}l4-9`, SKIN[0], 3));
  for (const dx of [-54, 38]) put(circ(x + dx, y - 11, 12, INK) + circ(x + dx, y - 11, 5, '#cfc8ba'));
  put([0, 1, 2, 3].map((i) => rect(x - 32 + i * 13, y - 30 + (i % 2) * 3, 9, 13, '#fffaf0', 1) + rect(x - 30 + i * 13, y - 27 + (i % 2) * 3, 5, 2, '#d8472e')).join(''));
  put(rect(x - 30, y - 90, 48, 13, '#54392c', 3) + words(x - 6, y - 80, '時計屋', 11, '#fffaf0') + rect(x - 24, y - 78, 3, 6, '#54392c') + rect(x + 9, y - 78, 3, 6, '#54392c'));
  lights.push([-76, -44, -12].map((dx) => rect(x + dx, y - 66, 28, 30, '#ffcf7a66', 3)).join('') + path(`M${x + 22} ${y - 66}h17l14 30h-31Z`, '#ffcf7a66'));
}

/** ワギーフの79年: 夜の野外の映画館。幕には塀と、下から出た足が二本。本人は幕の横から顔を出している。前にいすが三つ */
function wagih(x: number, y: number) {
  put(rect(x - 74, y - 96, 6, 96, '#54392c') + rect(x + 40, y - 96, 6, 96, '#54392c') + rect(x - 80, y - 98, 132, 74, '#33262a', 3) + rect(x - 74, y - 92, 120, 62, '#e9e0cc'));
  put([0, 1, 2, 3].map((r) => [0, 1, 2, 3].map((i) => rect(x - 22 + i * 17 - (r % 2) * 6, y - 80 + r * 9, 15, 7, r % 2 ? '#a89f8f' : '#b9b09f')).join('')).join('') + rect(x - 74, y - 40, 120, 10, '#8f897e'));
  put(rect(x + 14, y - 52, 9, 15, INK, 4) + rect(x + 28, y - 52, 9, 15, INK, 4) + circ(x - 52, y - 72, 7, '#6b6468') + path(`M${x - 62} ${y - 40}v-14q10-12 20 0v14Z`, '#4c464c'));
  put(path(`M${x + 52} ${y}v-44q8-12 20 0v44Z`, '#1d86a8') + circ(x + 60, y - 58, 9, SKIN[0]) + path(`M${x + 51} ${y - 60}q9-16 18 0Z`, INK) + line(`M${x + 55} ${y - 54}h7`, INK, 2.5) + line(`M${x + 54} ${y - 40}l-12-14`, '#1d86a8', 5));
  for (const dx of [-58, -30, -2]) put(rect(x + dx, y - 14, 18, 4, '#7a4e33') + rect(x + dx + 1, y - 10, 3, 10, '#7a4e33') + rect(x + dx + 14, y - 10, 3, 10, '#7a4e33') + rect(x + dx, y - 26, 3, 14, '#7a4e33'));
  lights.push(rect(x - 74, y - 92, 120, 62, '#ffcf7a55'));
}

/** 現場の森さん、とんで！: 中継車と、深い穴。穴からマイクの手だけ出ている */
function genba(x: number, y: number) {
  put(rect(x - 78, y - 58, 92, 46, WHITE, 6) + rect(x - 78, y - 36, 92, 8, '#e0352b') + rect(x - 70, y - 53, 22, 13, INK) + circ(x - 58, y - 9, 9, INK) + circ(x - 8, y - 9, 9, INK));
  put(line(`M${x - 18} ${y - 58}v-14`, INK, 4) + path(`M${x - 36} ${y - 86}q18 26 36 4Z`, INK) + line(`M${x - 18} ${y - 80}l10-14`, INK, 2.4));
  put(rect(x + 26, y - 5, 46, 5, '#0d0b16') + rect(x + 21, y - 7, 6, 9, WHITE) + rect(x + 71, y - 7, 6, 9, WHITE));
  put(rect(x + 42, y - 26, 12, 24, '#e0352b') + rect(x + 41, y - 38, 14, 14, '#f0b98f', 4) + rect(x + 45, y - 54, 6, 18, INK) + circ(x + 48, y - 58, 9, '#f7c52d'));
  lights.push(rect(x - 70, y - 53, 22, 13, '#ffd76a'));
}

/** スーパーにスナイパー: 平たい屋根のスーパー。屋上の人の長いストローが、店先のスイカにとどいている */
function sniper(x: number, y: number) {
  put(rect(x - 74, y - 64, 148, 64, '#1d8c8a') + rect(x - 82, y - 70, 164, 9, '#fcf3df') + rect(x - 26, y - 59, 50, 15, '#f2b233') + path(`M${x - 18} ${y - 51}q10-9 22 0l7-5v10l-7-5q-12 9-22 0Z`, '#fcf3df'));
  for (let i = 0; i < 8; i++) put(path(`M${x - 76 + i * 19} ${y - 42}h19l-2 11q-7.5 6-15 0Z`, i % 2 ? '#fcf3df' : '#e8452f'));
  put(rect(x - 64, y - 26, 44, 26, '#ffdf9a') + line(`M${x - 42} ${y - 30}v9`, INK, 1.5) + circ(x - 42, y - 16, 5, INK) + line(`M${x - 54} ${y - 20}l12 4 12-4M${x - 54} ${y - 9}l12-6 12 6`, INK, 2) + rect(x - 8, y - 26, 24, 26, '#bfe3da'));
  put(rect(x + 30, y - 12, 40, 12, '#a5603a') + circ(x + 50, y - 18, 12, '#5fa556') + line(`M${x + 44} ${y - 27}q-4 9 0 18M${x + 52} ${y - 29}q4 11 0 22`, INK, 2.5));
  put(line(`M${x - 22} ${y - 78}L${x + 48} ${y - 20}`, WHITE, 5) + `<path d="M${x - 22} ${y - 78}L${x + 48} ${y - 20}" stroke="#e8452f" stroke-width="5" stroke-dasharray="5 5" fill="none"/>`);
  put(path(`M${x - 68} ${y - 70}q4-12 24-11l18 1 4 10Z`, INK) + circ(x - 28, y - 82, 8, '#f5a99d') + path(`M${x - 37} ${y - 83}q2-11 12-9 7 2 7 7Z`, '#e8452f'));
  lights.push(rect(x - 64, y - 26, 44, 26, '#ffcf7a88'));
}

/** さわらないでください: 朱色の小さな美術館。屋根に禁止の看板、窓に青い顔の絵とねこ。壁は黒い手形だらけ */
function sawaranaide(x: number, y: number) {
  const hand = (cx: number, cy: number) => circ(cx, cy, 4.5, INK) + line([-5, -2, 1.5, 5].map((d) => `M${cx + d * 0.7} ${cy - 3}l${d * 0.5} -7`).join('') + `M${cx + 3} ${cy}l6-3`, INK, 2.4);
  put(rect(x - 76, y - 62, 152, 62, '#c9432e') + rect(x - 82, y - 68, 164, 8, INK) + rect(x - 76, y - 6, 152, 6, '#33190f'));
  put(rect(x - 21, y - 100, 42, 34, WHITE, 1) + `<circle cx="${x}" cy="${y - 83}" r="11" fill="none" stroke="#d5281b" stroke-width="4.5"/>` + line(`M${x - 7} ${y - 90}l14 14`, '#d5281b', 4.5));
  put(rect(x - 66, y - 52, 34, 40, '#c99227') + rect(x - 61, y - 47, 24, 30, '#dfe6dc') + path(`M${x - 60} ${y - 17}q11-15 22 0Z`, '#3f6fae') + circ(x - 49, y - 33, 7.5, '#9fc0dc') + path(`M${x - 57} ${y - 35}q8-13 16 0-8-4-16 0Z`, '#3f6fae') + line(`M${x - 53} ${y - 33}h3M${x - 47} ${y - 33}h3`, '#17324f', 1.8));
  put(rect(x - 13, y - 44, 26, 44, '#33190f') + circ(x + 8, y - 21, 2, '#f2b52c'));
  put(rect(x + 26, y - 52, 40, 40, '#fbf0dc') + rect(x + 38, y - 24, 16, 12, '#4b2a20') + path(`M${x + 38} ${y - 24}q-1-14 2-16l1-6 4 3h2l4-3 1 6q3 2 2 16Z`, INK) + circ(x + 43.5, y - 36, 1.7, '#f2d24b') + circ(x + 48.5, y - 36, 1.7, '#f2d24b'));
  put(hand(x - 23, y - 26) + hand(x + 19, y - 50) + hand(x + 70, y - 30) + hand(x - 70, y - 8));
  lights.push(rect(x + 26, y - 52, 40, 40, '#ffcf7a55'));
}

/** エドナの88年: うしろを向いて着いた家。表の戸は岩のほうにある。二階の窓に祖母。煙突から煙。戸と岩の間にバター */
function edna(x: number, y: number) {
  put(path(`M${x + 34} ${y}l4-62 10-18 30-8 8 88Z`, '#5b5670') + line(`M${x + 50} ${y - 60}l18-10M${x + 46} ${y - 34}l26-14M${x + 52} ${y - 12}l22-10`, '#a49fbd', 3));
  put(line(`M${x - 14} ${y - 84}q-9-6 0-11t2-9`, WHITE, 5) + rect(x - 20, y - 86, 12, 22, INK) + path(`M${x - 78} ${y - 48}L${x - 58} ${y - 74}H${x + 4}L${x + 24} ${y - 48}Z`, '#7d76c9') + line(`M${x - 72} ${y - 57}h90M${x - 66} ${y - 66}h78`, INK, 1.6));
  put(rect(x - 72, y - 48, 90, 48, '#22232e') + line([-40, -31, -22, -13].map((d) => `M${x - 72} ${y + d}h90`).join(''), '#c9c4d2', 1.4));
  put(rect(x - 40, y - 72, 26, 24, WHITE, 1) + path(`M${x - 36} ${y - 48}q1-11 9-11t9 11Z`, INK) + circ(x - 27, y - 62, 5, INK));
  put(rect(x - 66, y - 38, 20, 18, WHITE, 1) + rect(x - 63, y - 35, 14, 12, '#7d76c9') + rect(x - 40, y - 38, 20, 18, WHITE, 1) + rect(x - 37, y - 35, 14, 12, '#7d76c9') + rect(x - 12, y - 36, 18, 36, WHITE, 1) + rect(x - 9, y - 33, 12, 33, '#4b4780'));
  put(rect(x + 20, y - 34, 5, 34, WHITE) + rect(x + 26, y - 7, 9, 6, '#ffd21e', 1) + rect(x - 18, y - 5, 30, 5, '#c9c4d2'));
  lights.push(rect(x - 63, y - 35, 14, 12, GLOW) + rect(x - 37, y - 35, 14, 12, GLOW) + rect(x - 40, y - 72, 26, 24, '#ffcf7a66'));
}

/** The people digging, between the two rows. */
function diggers() {
  const digger = (x: number, y: number, coat: string, skin: string, s = 1) => `<g transform="translate(${x} ${y}) scale(${s} 1)">${line('M-8 0h-10M-6-2l6-12 8 12', '#3a4152', 7) + path('M-10-13l4-22q10-6 18 0l4 14Z', coat) + circ(8, -42, 9, skin) + path('M-4-45q12-20 24 0Z', '#ffd21e') + rect(-6, -46, 28, 4, '#e0a800', 2) + line('M8-28l20 14', coat, 5.5) + line('M28-14l8 6', '#e0c08a', 4) + line('M36-10l5 9M36-10l1 10M36-10l9 7', WHITE, 2)}</g>`;
  const bucket = (x: number, y: number, f: string) => line(`M${x - 11} ${y - 22}q11-14 22 0`, '#cfd3da', 2.5) + path(`M${x - 13} ${y - 22}h26l-4 22h-18Z`, f) + rect(x - 14, y - 24, 28, 5, '#cfd3da', 2);
  const brush = (x: number, y: number) => rect(x, y - 7, 24, 7, '#e0c08a', 3) + line(Array.from({ length: 5 }, (_, i) => `M${x + 26 + i * 3} ${y - 7}v7`).join(''), WHITE, 1.8);
  const Y = 300;
  put(digger(392, Y, '#2f7d83', SKIN[0]) + path(`M430 ${Y}q4-18 20-18t18 18Z`, CLAY) + circ(445, Y - 8, 2.6, HOLLOW) + circ(456, Y - 8, 2.6, HOLLOW) + bucket(326, Y, '#2456b8') + brush(486, Y));
  put(digger(1178, Y, '#d8472e', SKIN[1], -1) + path(`M1108 ${Y}l8-20h20l8 20Z`, CLAY) + rect(1114, Y - 24, 24, 6, DARK, 2) + bucket(1222, Y, '#d8472e') + bucket(1250, Y, '#2456b8'));
  // A sieve on its legs, a barrow of earth, and a striped pole to show how deep.
  put(line(`M94 ${Y}l12-38M134 ${Y}l-12-38`, '#e0c08a', 4) + rect(82, Y - 46, 62, 9, '#c9935a', 3) + circ(100, Y - 48, 4, CLAY) + circ(126, Y - 49, 3, LIP));
  put(path(`M838 ${Y - 30}q22-22 46 0Z`, '#6b4530') + path(`M832 ${Y - 30}h58l-12 20h-34Z`, '#5f9f8a') + circ(848, Y - 7, 8, INK) + line(`M878 ${Y - 14}l22-12M872 ${Y - 10}l6 10`, '#cfd3da', 4));
  put(Array.from({ length: 6 }, (_, i) => rect(640, Y - 13 - i * 13, 7, 13, i % 2 ? '#d8472e' : WHITE)).join('') + brush(668, Y));
}

/** この床はすべることにします: 看板のほうが店より大きいデパート。前で、会社員がすべっている */
function suberu(x: number, y: number) {
  put(rect(x - 78, y - 76, 84, 76, WHITE, 3) + rect(x - 78, y - 76, 84, 13, '#2458e6') + rect(x - 44, y - 26, 18, 26, '#0a8a4a'));
  for (const [wx, wy] of [[-70, -56], [-48, -56], [-26, -56], [-70, -34], [-20, -34]] as const) {
    put(rect(x + wx, y + wy, 14, 13, '#b9c8ee'));
    lights.push(rect(x + wx, y + wy, 14, 13, '#ffd76a'));
  }
  put(path(`M${x + 12} ${y - 96}h38l9 96h-9l-2-9h-34l-2 9h-9Z`, '#ffd21f') + words(x + 31, y - 68, 'す', 22, INK) + words(x + 31, y - 44, 'べ', 22, INK) + words(x + 31, y - 20, 'る', 22, INK));
  put(line(`M${x + 58} ${y - 2}h30`, '#8fe3f7', 5) + line(`M${x + 66} ${y - 12}l8 6 12-12`, INK, 5) + line(`M${x + 66} ${y - 14}l-3-14`, '#2d4fd0', 9) + circ(x + 62, y - 38, 6, SKIN[0]));
}

/** まくら投げは、見られている: 夜の旅館。障子の穴ごとに目があり、軒先に大きなこけしが1つ */
function makura(x: number, y: number) {
  put(rect(x - 78, y - 66, 104, 66, '#6b4130') + path(`M${x - 88} ${y - 64}l14-20h76l14 20Z`, '#2a3f52') + rect(x - 60, y - 96, 68, 14, '#6b4130') + path(`M${x - 70} ${y - 94}l12-14h64l12 14Z`, '#2a3f52'));
  for (const [i, dx] of [-70, -37, -4].entries()) put(rect(x + dx, y - 54, 26, 42, WHITE) + line(`M${x + dx + 13} ${y - 54}v42M${x + dx} ${y - 26}h26`, '#6b4130', 1.6) + circ(x + dx + (i === 1 ? 7 : 18), y - 40, 5.4, INK) + circ(x + dx + (i === 1 ? 7 : 18), y - 40, 3.6, WHITE) + circ(x + dx + (i === 1 ? 8 : 19), y - 40, 1.7, INK));
  put(path(`M${x + 42} ${y - 44}q2 24-5 44h36q-7-20-5-44Z`, '#c9302c') + rect(x + 40, y - 28, 30, 6, '#f1d9ac') + circ(x + 55, y - 58, 19, '#f1d9ac') + path(`M${x + 37} ${y - 63}q18-26 36 0q-18-12-36 0Z`, INK));
  put(circ(x + 48, y - 56, 2.2, INK) + circ(x + 62, y - 56, 2.2, INK) + line(`M${x + 52} ${y - 47}h6`, '#c9302c', 2.4) + `<g transform="translate(${x + 40} ${y - 80}) rotate(-22)">${rect(-15, -8, 30, 16, WHITE, 5) + line('M-7-8v16M7-8v16', '#2f6fb0', 2)}</g>`);
  lights.push(rect(x - 70, y - 54, 26, 42, '#ffcf7a55') + rect(x - 4, y - 54, 26, 42, '#ffcf7a55'));
}

/** 合わせ鏡の床屋: ドアの中に、同じ店がだんだん小さく続いている。赤・白・青の看板 */
function tokoya(x: number, y: number) {
  const door = (k: number) => rect(x - 26 - 42 * k * 0.62, y - 8 - 58 * k, 84 * k * 0.62, 58 * k, k > 0.9 ? '#f6e3c6' : k > 0.5 ? '#bcd9d3' : k > 0.3 ? '#8fbfae' : '#4f8a7c', 1);
  put(path(`M${x - 84} ${y - 72}l10-20h116l10 20Z`, '#c8452f') + rect(x - 78, y - 74, 124, 74, '#e9f0e2') + rect(x - 78, y - 8, 124, 8, '#7a5230') + words(x - 14, y - 77, 'とこや', 13, WHITE));
  put(rect(x - 56, y - 69, 60, 65, '#7a5230', 2) + door(1) + door(0.7) + door(0.47) + door(0.3) + door(0.17));
  put(circ(x - 12, y - 25, 7, SKIN[0]) + path(`M${x - 20} ${y - 26}q8-15 16 0Z`, INK) + path(`M${x - 24} ${y - 4}q2-17 12-17t12 17Z`, WHITE));
  put(rect(x + 14, y - 62, 24, 30, '#9fd3e8') + rect(x + 14, y - 48, 24, 3, '#7a5230'));
  put(rect(x + 54, y - 78, 20, 6, INK, 2) + rect(x + 56, y - 72, 16, 54, WHITE) + [0, 1, 2].map((i) => path(`M${x + 56} ${y - 58 + i * 18}l16-10v7l-16 10Z`, '#d8472e') + path(`M${x + 56} ${y - 50 + i * 16}l16-10v5l-16 10Z`, '#2456b8')).join('') + rect(x + 54, y - 18, 20, 6, INK, 2) + rect(x + 61, y - 12, 6, 12, INK));
  lights.push(rect(x + 14, y - 62, 24, 30, '#ffcf7a88') + door(0.17).replace('#4f8a7c', GLOW));
}

/** 正月に1手だけ: 将棋の駒の形の家が2軒、盤の上で向かいあう。片方の窓に、ほうきを持った母 */
function itte(x: number, y: number) {
  put(path(`M${x - 86} ${y - 18}l14-10h144l14 10Z`, '#e2ae5c') + rect(x - 86, y - 18, 172, 10, '#b27d34') + rect(x - 74, y - 8, 12, 8, '#8a5a2a') + rect(x + 62, y - 8, 12, 8, '#8a5a2a') + line(`M${x - 44} ${y - 18}l6-10M${x - 14} ${y - 18}l3-10M${x + 14} ${y - 18}l-3-10M${x + 44} ${y - 18}l-6-10`, '#6b4524', 1.6));
  const koma = (cx: number, s: number, f: string) => path(`M${cx - 26 * s} ${y - 22}l${5 * s}-${50 * s} ${21 * s}-${14 * s} ${21 * s} ${14 * s} ${5 * s} ${50 * s}Z`, f);
  put(koma(x - 42, 1.1, '#c99a52') + koma(x - 45, 1.1, '#fff0cd') + words(x - 45, y - 62, '王', 19, INK) + rect(x - 56, y - 44, 22, 22, '#6b3513', 1));
  put(koma(x + 44, 0.92, '#c99a52') + koma(x + 41, 0.92, '#fff0cd') + words(x + 41, y - 54, '歩', 16, INK) + rect(x + 28, y - 46, 26, 16, '#9fd3e8', 1));
  put(circ(x + 41, y - 38, 5, SKIN[0]) + path(`M${x + 35} ${y - 39}q6-10 12 0Z`, '#54392c') + line(`M${x + 6} ${y - 24}l8-28`, '#a8763f', 3) + path(`M${x} ${y - 20}l4-12 8 3-1 9Z`, '#d8a94a'));
  lights.push(rect(x - 56, y - 44, 22, 22, '#ffcf7a99') + rect(x + 28, y - 46, 26, 16, '#ffcf7a77'));
}

export function drawMae() {
  land(`<g transform="translate(-720)">${dig('wide', 720, 0, 560)}</g><g transform="translate(1440)">${dig('wide', 720, 0, 560)}</g>${dig('wide', 1440, 0, 560)}`);
  at();
  for (const [i, [x, y]] of SPOTS.entries()) trench(x, y, i + 1);
  for (const [ref, x, y, draw] of [['game:ore-nara-mahjong', 362, 196, mahjong], ['story:kido-san-no-seki', 1082, 196, kido], ['page:lives/sevim-arslan/movie/', 600, 196, sevim], ['page:lives/wagih-nassar/movie/', 842, 196, wagih], ['page:lives/edna-piercey/movie/', 122, 196, edna], ['game:sawaranaide', 1320, 196, sawaranaide], ['game:genba-no-mori', 1320, 456, genba], ['game:super-sniper', 1082, 456, sniper], ['game:suberu-koto-ni', 842, 456, suberu], ['game:makura-nage', 600, 456, makura], ['art:awase-kagami', 122, 456, tokoya], ['story:shogatsu-ni-itte', 362, 456, itte]] as const) {
    at(ref);
    draw(x, y);
  }
  at();
  for (const [x, y, what] of FREE) EMPTY[what](x, y);
  diggers();
}
