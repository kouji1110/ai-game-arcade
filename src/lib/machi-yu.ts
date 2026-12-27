/**
 * 熱すぎる温泉, between 深すぎる駅 and 地球のまん中 on 町の地図: a hot spring so near the core that nobody can get in. Three times
 * a day it is 42℃ for ten minutes (yu-hours.ts; `data-yu="ok"` on the map, set by town.ts), and then everybody is in the water
 * at once, except the octopus, who liked it as it was. Two rows of six places, each on the stones beside a pool. The hole that
 * somebody dug passes through. No road, no bus, no snow; its lamps burn day and night.
 * `FREE` holds places waiting for a tenant: take one out (its bathroom thing goes with it), draw the house after `at(...)`
 * (feet at y, inside x ± 84, at most 100 high), add the place in machi.ts (y 196 or 456).
 */
import type { Shape } from './machi-ground';
import { GLOW, INK, at, circ, land, light, lights, line, path, put, rect, words } from './machi-pen';
import { boot } from './machi-shiwa';
import { YU_TIMES } from './yu-hours';

type Empty = 'ahiru' | 'gyunyu' | 'taijuu';
export const FREE: readonly (readonly [number, number, Empty])[] = [];

const ROCK = '#533f42';
const WALL = '#9c5661';
const WALL_LIT = '#b56d70';
const BAMBOO = '#c2a45c';
const STONE = ['#8b8790', '#726d79', '#a09ba2'] as const;
const WATER = '#79c4c3';
const HOT = '#e9835a';
const CREAM = '#fffaf0';
const RED = '#c93f2f';
const WOOD = '#c9935a';
const DARK = '#8a5a3c';
const SKIN = ['#f0c8a0', '#a8704c', '#e4b48c'] as const;
const HOLE = 242;

const oval = (x: number, y: number, rx: number, ry: number, f: string) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${f}"/>`;
/** Shown while it is too hot, or during the ten minutes (YU_STYLE). */
const hot = (s: string) => `<g class="yu-no">${s}</g>`;
const ok = (s: string) => `<g class="yu-ok" display="none">${s}</g>`;

/** A row of stones along a pool. */
function stones(a: number, b: number, y: number, size: number) {
  let s = '';
  for (let x = a, i = 0; x < b; i++) {
    const w = size + ((i * 7) % 5) * 5;
    s += oval(x + w / 2, y + ((i * 3) % 3), w / 2 + 3, size * 0.34, STONE[(i * 5) % 3]!);
    x += w;
  }
  return s;
}
/** Bamboo, tied twice. */
function fence(a: number, b: number, y: number, h: number) {
  let s = rect(a, y - h, b - a, h, '#7b5a34');
  for (let x = a; x < b; x += 15) s += rect(x, y - h - ((x * 3) % 7 + 7) % 7, 12, h + 6, BAMBOO, 3);
  return s + line(`M${a} ${y - h + 9}H${b}`, '#5b4024', 3);
}
const steam = (x: number, y: number, k = 1) => line(`M${x} ${y}q${-10 * k}-13 0-26t0-26`, '#ffffff', 6 * k, ' opacity=".6"');
const bubbles = (a: number, b: number, y: number, deep: number) =>
  Array.from({ length: Math.floor((b - a) / 74) }, (_, i) => circ(a + 30 + i * 74 + ((i * 31) % 40), y + ((i * 47) % deep), 4 + ((i * 5) % 4) * 2, '#ffffff99')).join('');

/** Somebody who has come to bathe and sits on the stones in a bath robe, seen from behind, one foot drawn up. */
const waiting = (x: number, y: number, robe: string, skin: string, hair: string) =>
  path(`M${x - 23} ${y}q-3-38 11-46h24q14 8 11 46Z`, robe) + rect(x - 20, y - 20, 40, 8, INK) + circ(x, y - 58, 14, skin) + path(`M${x - 15} ${y - 54}q-2-20 15-20t15 20q-15 9-30 0Z`, hair) + rect(x - 11, y - 79, 22, 8, CREAM, 3);
/** The same one in the water to the neck, eyes shut, the towel on the head. */
const bathing = (x: number, y: number, skin: string, hair: string) =>
  circ(x, y - 12, 15, skin) + path(`M${x - 15} ${y - 13}a15 15 0 0 1 30 0q-15-9-30 0Z`, hair) + rect(x - 12, y - 33, 24, 9, CREAM, 3)
  + line(`M${x - 9} ${y - 10}q3 4 6 0M${x + 3} ${y - 10}q3 4 6 0M${x - 3} ${y - 4}q3 3 6 0`, INK, 2) + line(`M${x - 25} ${y + 2}q12 6 25 0t25 0`, '#ffffff', 3);

const TAKO = '#e2553b';
/** The octopus is the only one who is comfortable. */
const tako = (x: number, y: number) =>
  path(`M${x - 27} ${y}q-8-62 27-62t27 62Z`, TAKO) + circ(x - 9, y - 26, 6, CREAM) + circ(x + 9, y - 26, 6, CREAM) + line(`M${x - 13} ${y - 26}h8M${x + 5} ${y - 26}h8`, INK, 3) + circ(x, y - 12, 5, '#8f2a1b')
  + path(`M${x - 26} ${y - 48}q26-14 52 0l-4-9q-22-10-44 0Z`, CREAM) + line(`M${x - 40} ${y + 2}q14 7 28 0t28 0 24 0`, '#ffffff', 3);
/** In 42℃ it sits outside, blue, with a blanket. */
const cold = (x: number, y: number) =>
  path(`M${x - 27} ${y}q-8-62 27-62t27 62Z`, '#7f8fc0') + circ(x - 9, y - 38, 6, CREAM) + circ(x + 9, y - 38, 6, CREAM) + circ(x - 9, y - 37, 2.6, INK) + circ(x + 9, y - 37, 2.6, INK)
  + path(`M${x - 34} ${y + 2}q-2-28 14-30h40q16 2 14 30Z`, '#e8c34a') + line(`M${x - 22} ${y - 26}l6 26M${x + 22} ${y - 26}l-6 26`, '#b98f1f', 3) + line(`M${x - 44} ${y - 50}l-7 5 7 5-7 5M${x + 44} ${y - 50}l7 5-7 5 7 5`, CREAM, 3);

/** Who waits at the pool above: x, robe, skin, hair. (A function: machi-pen.ts and machi-ground.ts import each other, so INK is not there yet.) */
const guests = () => [
  [66, '#4a7fb5', 0, '#3a2f2a'], [150, '#fffaf0', 2, '#d9d3c8'], [330, '#d9812f', 1, INK], [408, '#4a7fb5', 0, '#8a5a3c'], [640, '#5f8f6a', 2, INK],
  [790, '#fffaf0', 0, INK], [874, '#4a7fb5', 1, '#d9d3c8'], [1050, '#5f8f6a', 2, '#3a2f2a'], [1180, '#d9812f', 0, INK], [1262, '#fffaf0', 1, INK], [1372, '#4a7fb5', 2, '#8a5a3c'],
] as const;

/** The hot spring, `top` being where the district begins. On a phone the right half lies under the left one. */
export function spring(shape: Shape, w: number, top: number, th: number): string {
  const halves = shape === 'wide' ? [0] : [0, th];
  const end = th * halves.length;
  const [a, b] = [-80, w + 80];
  const out = [rect(a, top - 4, b - a, end + 8, ROCK)];
  for (const [n, half] of halves.entries()) {
    const t = top + half;
    // The cave, with stones hanging from its roof.
    out.push(rect(a, t + 14, b - a, 330, WALL));
    for (let x = a, i = 0; x < b; x += 118, i++) out.push(oval(x + 40, t + 104 + ((i * 29) % 34), 74, 40, WALL_LIT));
    for (let x = a + 20, i = 0; x < b; x += 66, i++) out.push(path(`M${x} ${t + 12}h34l-11 ${16 + ((i * 13) % 22)}q-6 9-10 0Z`, ROCK));
    out.push(fence(a, b, t + 198, 46), rect(a, t + 194, b - a, 24, STONE[1]), stones(a, b, t + 203, 40));
    // The pool everybody has come for.
    out.push(rect(a, t + 214, b - a, 128, WATER), hot(rect(a, t + 214, b - a, 128, HOT) + rect(a, t + 214, b - a, 8, '#f6b184') + bubbles(a, b, t + 250, 70)), ok(rect(a, t + 214, b - a, 8, '#b7e3df')));
    // The one below: hotter still.
    out.push(rect(a, t + 346, b - a, 112, '#7d414d'), fence(a, b, t + 458, 40), rect(a, t + 454, b - a, 20, STONE[1]), stones(a, b, t + 461, 36));
    out.push(rect(a, t + 470, b - a, 78, WATER), hot(rect(a, t + 470, b - a, 78, '#d9553a') + rect(a, t + 470, b - a, 7, '#f29468') + bubbles(a, b, t + 504, 26)), ok(rect(a, t + 470, b - a, 7, '#b7e3df')));
    for (const [i, [gx, robe, skin, hair]] of guests().entries()) {
      const x = shape === 'wide' ? gx : gx - n * 720;
      if (x < 0 || x > w) continue;
      out.push(hot(waiting(x, t + 340, robe, SKIN[skin]!, hair)), ok(bathing(x + ((i * 17) % 21) - 10, t + 296 + ((i * 11) % 24), SKIN[skin]!, hair)));
    }
    out.push(rect(a, t + 338, b - a, 12, STONE[1]), stones(a, b, t + 341, 44));
    if (n === 0) out.push(hot(tako(520, t + 298)), ok(cold(520, t + 338)));
    for (let x = 24; x < b; x += 246) if (Math.abs(x - HOLE) > 50) out.push(hot(steam(x, t + 244) + steam(x + 70, t + 300, 0.8)));
    out.push(rect(a, t - 4, b - a, 18, ROCK), rect(a, t + 544, b - a, 8, ROCK));
  }
  // The hole, on its way from the station to the core.
  const [t0, t1] = [top - 6, top + end + 8];
  out.push(rect(HOLE - 26, t0, 52, t1 - t0, '#2a2c36') + line(`M${HOLE - 26} ${t0}V${t1}M${HOLE + 26} ${t0}V${t1}`, '#d9a05a', 4));
  out.push(line(`M${HOLE - 11} ${t0}V${t1}M${HOLE + 9} ${t0}V${t1}`, '#b98a55', 3.5) + line(Array.from({ length: Math.floor((t1 - t0 - 20) / 20) }, (_, i) => `M${HOLE - 11} ${t0 + 18 + i * 20}h20`).join(''), '#b98a55', 3));
  for (const [dy, turn] of [[96, -30], [420, 24], ...(shape === 'tall' ? [[668, 110], [940, -50]] : [])] as const) out.push(boot(HOLE, top + dy, turn));
  return out.join('');
}

/** Written into the page like EKI_STYLE: the sheet of the map is full. */
export const YU_STYLE = `[data-yu=ok] .yu-no{display:none}[data-yu=ok] .yu-ok{display:inline}@media (max-width:720px){[data-district='yu'] h2{top:16px}}`;

/* ---------- empty, waiting for somebody ---------- */

const board = (x: number, y: number) => put(line(`M${x} ${y}v-18`, '#5b3a2a', 5) + rect(x - 21, y - 40, 42, 23, CREAM, 3) + words(x, y - 23.5, '空き', 15, INK));
/** A wooden tub, water to the brim. */
const tub = (x: number, y: number, w: number, h: number) =>
  path(`M${x - w / 2} ${y - h}h${w}l-6 ${h}h${12 - w}Z`, WOOD) + line(Array.from({ length: 4 }, (_, i) => `M${x - w / 2 + (w / 5) * (i + 1)} ${y - h + 6}v${h - 8}`).join(''), '#a97440', 2) + rect(x - w / 2 + 2, y - h * 0.62, w - 4, 6, '#d9b14a') + oval(x, y - h, w / 2, 7, WATER);
const EMPTY: Record<Empty, (x: number, y: number) => void> = {
  gyunyu(x, y) {
    put(rect(x - 60, y - 92, 76, 92, '#e4e9ea', 5) + rect(x - 53, y - 72, 62, 64, '#5d8fa3', 3) + words(x - 22, y - 77, '牛乳', 14, INK));
    for (let i = 0; i < 6; i++) { const [bx, by] = [x - 43 + (i % 3) * 21, y - 44 + Math.floor(i / 3) * 31]; put(path(`M${bx - 6} ${by}v-13l3-6v-4h6v4l3 6v13Z`, i === 4 ? '#c9935a' : CREAM) + rect(bx - 4, by - 26, 8, 4, i % 2 ? RED : '#4a7fb5')); }
    lights.push(rect(x - 53, y - 72, 62, 64, '#dff6ff44', 3));
    board(x + 52, y);
  },
  ahiru(x, y) {
    put(path(`M${x - 58} ${y - 32}q-4-22 10-22 8 8 22 6-10-32 12-32 20 2 14 24 14 6 12 24Z`, '#ffd21e') + circ(x - 10, y - 66, 3.5, INK) + path(`M${x + 4} ${y - 68}l16 4-15 7Z`, '#e8762c'));
    put(tub(x - 20, y, 96, 32));
    board(x + 58, y);
  },
  /** The scales nobody wants to stand on. */
  taijuu(x, y) {
    put(rect(x - 48, y - 12, 64, 13, '#8b94a0', 3) + rect(x - 22, y - 62, 12, 52, '#8b94a0') + circ(x - 16, y - 74, 23, '#5d6470') + circ(x - 16, y - 74, 18, CREAM) + line(`M${x - 16} ${y - 74}l10-8`, RED, 3.5) + words(x - 16, y - 60, 'kg', 10, INK));
    board(x + 50, y);
  },
};

/* ---------- who lives here ---------- */

/** 福袋: a red bag for a house, its mouth open, and a left glove waves out of the top. */
function fuku(x: number, y: number) {
  put(line(`M${x - 22} ${y - 66}q0-26 22-26t22 26`, '#8f2a1b', 5) + path(`M${x + 6} ${y - 64}v-20q-8-4-7-9 5-3 8 3v-8q4-4 6 0 3-4 6 0 4-3 6 1v33Z`, '#ffd21e'));
  put(path(`M${x - 52} ${y - 68}H${x + 52}L${x + 60} ${y}H${x - 60}Z`, '#cf3f2b') + path(`M${x - 52} ${y - 68}h16l-6 68h-18ZM${x + 52} ${y - 68}h-16l6 68h18Z`, '#97291a'));
  put(circ(x - 18, y - 48, 8, CREAM) + circ(x + 18, y - 48, 8, CREAM) + circ(x - 16, y - 47, 4, INK) + circ(x + 20, y - 47, 4, INK) + path(`M${x - 24} ${y}v-14q0-18 24-18t24 18v14Z`, INK));
  lights.push(path(`M${x - 18} ${y}v-13q0-13 18-13t18 13v13Z`, GLOW));
}
/** ふりがなは、ぼくがつけました: a school, and what somebody has written over the word on its board. */
function gakkou(x: number, y: number) {
  put(rect(x - 70, y - 56, 140, 57, '#b9d532') + rect(x - 76, y - 62, 152, 9, INK, 2));
  for (const d of [-60, -36, 20, 44]) { put(rect(x + d, y - 34, 17, 17, '#4a5a6a', 1)); light(x + d, y - 34, 17, 17); }
  put(rect(x - 12, y - 32, 24, 33, DARK, 2) + rect(x - 34, y - 98, 68, 44, CREAM, 3) + words(x, y - 60, '学校', 27, INK) + words(x, y - 85, 'うち', 13, '#1746c9'));
  light(x - 9, y - 28, 18, 28);
}
/** 予告状を作る: walls of newspaper out of which letters have been cut; the lamp shines through the holes. */
function shinbunshi(x: number, y: number) {
  put(path(`M${x - 76} ${y - 72}L${x} ${y - 100}l76 28Z`, '#20325c') + rect(x - 66, y - 72, 132, 72, '#e9e4d6'));
  put(rect(x - 60, y - 66, 56, 9, INK) + line([-50, -42, -34, -26, -18, -10].map((d) => `M${x - 58} ${y + d}h50`).join('') + [-62, -54, -14, -6].map((d) => `M${x + 6} ${y + d}h52`).join(''), '#a5a196', 2.6));
  const holes = [[12, -46, 18, 20], [36, -44, 19, 22], [-48, -36, 17, 19]] as const;
  for (const [dx, dy, w, h] of holes) { put(rect(x + dx, y + dy, w, h, INK, 1)); lights.push(rect(x + dx, y + dy, w, h, GLOW, 1)); }
  put(rect(x - 20, y - 28, 22, 28, DARK, 2) + `<g fill="none" stroke="${RED}" stroke-width="4"><circle cx="${x + 58}" cy="${y - 8}" r="6"/><circle cx="${x + 73}" cy="${y - 8}" r="6"/></g>` + line(`M${x + 61} ${y - 14}l12-24M${x + 70} ${y - 14}l-12-24`, '#8b94a0', 4));
}
/** 目だめし: an optician's chart as large as the house. One of the rings has ears. */
function shiryoku(x: number, y: number) {
  put(rect(x - 54, y - 96, 108, 97, '#3a6ea5', 5) + rect(x - 46, y - 88, 92, 62, CREAM, 3));
  const ring = (cx: number, cy: number, r: number, turn: number) => `<path d="M${cx + r * 0.75} ${cy - r * 0.66}A${r} ${r} 0 1 0 ${cx + r * 0.75} ${cy + r * 0.66}" transform="rotate(${turn} ${cx} ${cy})" fill="none" stroke="${INK}" stroke-width="${r * 0.42}"/>`;
  put(ring(x - 22, y - 68, 13, 0) + ring(x + 20, y - 68, 13, 180) + ring(x - 28, y - 39, 8, 90) + ring(x, y - 39, 8, 270) + ring(x + 28, y - 39, 8, 0) + path(`M${x - 7} ${y - 43}l0-10 6 5ZM${x + 7} ${y - 43}l0-10-6 5Z`, INK));
  put(rect(x - 12, y - 22, 24, 23, INK, 2) + line(`M${x + 68} ${y}v-40`, '#8b94a0', 5) + oval(x + 68, y - 50, 11, 14, INK));
  light(x - 9, y - 19, 18, 19);
  lights.push(rect(x - 46, y - 88, 92, 62, '#fff3c433', 3));
}
/** あみだくじ: five doors, and the lines from the roof that lead to them. */
function amida(x: number, y: number) {
  put(rect(x - 74, y - 92, 148, 93, '#2f7a6a', 3) + rect(x - 80, y - 98, 160, 10, INK, 3));
  const xs = [-56, -28, 0, 28, 56];
  put(line(xs.map((d) => `M${x + d} ${y - 86}v52`).join('') + `M${x - 56} ${y - 74}h28M${x} ${y - 78}h28M${x - 28} ${y - 62}h28M${x + 28} ${y - 64}h28M${x - 56} ${y - 48}h28M${x} ${y - 46}h28`, CREAM, 4));
  // The way from the second one on the left.
  put(line(`M${x - 28} ${y - 86}v12h-28v26h28v14`, '#ffd21e', 4));
  for (const d of xs) { put(rect(x + d - 10, y - 30, 20, 31, d === -28 ? '#ffd21e' : DARK, 2)); if (d === -28) light(x + d - 10, y - 30, 20, 30); }
}
/** 年賀状を1回だけ出し忘れると？: two houses that face each other, and one postbox with nothing in it. */
function mukai(x: number, y: number) {
  for (const [s, wall, roof] of [[-1, '#f0d9a8', '#4a7fb5'], [1, '#d6e0c4', '#b5523a']] as const) {
    const cx = x + s * 54;
    put(rect(cx - 25, y - 54, 50, 55, wall) + path(`M${cx - 33} ${y - 52}l33-32 33 32Z`, roof) + rect(cx - s * 14 - 7, y - 28, 14, 29, DARK, 2) + rect(cx + s * 10 - 8, y - 42, 16, 15, '#4a5a6a', 2));
    light(cx + s * 10 - 8, y - 42, 16, 15);
  }
  put(line(`M${x} ${y}v-20`, '#5d6470', 7) + rect(x - 14, y - 52, 28, 34, RED, 5) + rect(x - 9, y - 43, 18, 5, INK) + rect(x - 8, y - 33, 16, 9, CREAM, 1));
}
/** ちがうカードから歩きはじめた2人: a stair of cards, a tortoise at one end and somebody at the other, on their way to the same one. */
function aruki(x: number, y: number) {
  for (const [i, s] of ['5', '3', 'A', '4', '2'].entries()) {
    const [cx, h] = [x - 64 + i * 32, 34 + (2 - Math.abs(i - 2)) * 17];
    put(rect(cx - 15, y - h, 30, h + 1, i === 2 ? '#ffd21e' : CREAM, 4) + words(cx, y - h + 23, s, 20, i % 2 ? RED : INK));
  }
  put(path(`M${x - 78} ${y - 38}q2-18 15-18t15 18Z`, '#5f8f4f') + circ(x - 46, y - 43, 5.5, '#93a463') + line(`M${x - 72} ${y - 36}v2M${x - 54} ${y - 36}v2`, '#93a463', 5));
  put(line(`M${x + 60} ${y - 35}v-10M${x + 67} ${y - 35}v-10`, INK, 5) + rect(x + 54, y - 64, 19, 22, '#4a7fb5', 6) + circ(x + 63, y - 72, 9, SKIN[0]) + path(`M${x + 54} ${y - 72}a9 9 0 0 1 18 0Z`, INK));
  light(x - 9, y - 20, 18, 21);
}
/** まっすぐな針金と、曲げた針金: a birdcage of a house bent out of one long wire; the straight one leans on it. */
function harigane(x: number, y: number) {
  put(rect(x - 52, y - 58, 90, 58, '#26474a') + path(`M${x - 58} ${y - 56}L${x - 7} ${y - 92}l52 36Z`, '#26474a'));
  put(line(`M${x - 52} ${y}v-56l45-34 45 34v56h-28v-32h-20v32h-24v-20h14v-20h-16v20M${x + 38} ${y - 56}q-20 10-45 0t-45 0M${x - 7} ${y - 90}q-14-10 0-10t0 10`, '#f0c98a', 4.5) + line(`M${x + 50} ${y}l24-92`, '#f0c98a', 4.5));
  lights.push(rect(x - 42, y - 38, 13, 16, GLOW, 1) + rect(x + -8, y - 30, 16, 30, GLOW, 1));
}

/** 石けんは止まれない: a cake of soap to live in. It has come a long way and goes on wearing down; its number is nearly washed off. */
function sekken(x: number, y: number) {
  put(line(`M${x - 84} ${y - 6}h34M${x - 80} ${y - 20}h22M${x - 84} ${y - 34}h26`, '#ffffff', 5));
  put(`<g transform="rotate(-4 ${x} ${y})">` + rect(x - 52, y - 78, 124, 78, '#d3b57e', 34) + rect(x - 52, y - 82, 124, 74, CREAM, 32) + `<rect x="${x - 43}" y="${y - 73}" width="106" height="54" rx="22" fill="none" stroke="#e6d0a6" stroke-width="4"/>` + words(x + 34, y - 38, '3', 26, '#d9bd88') + '</g>');
  put(path(`M${x - 24} ${y}v-28q0-14 14-14t14 14v28Z`, INK) + circ(x + 70, y - 88, 9, '#fff') + circ(x + 82, y - 74, 5, '#fff') + circ(x + 58, y - 96, 5, '#fff'));
  light(x - 20, y - 28, 20, 28);
}

/** 打ちどころが悪い: a house pasted over with notices; the red comma came down through its roof. */
function harigami(x: number, y: number) {
  put(rect(x - 56, y - 60, 112, 60, '#c7a6c9') + path(`M${x - 66} ${y - 58}L${x} ${y - 92}l66 34Z`, INK));
  for (const [dx, dy, w, h, turn] of [[-46, -52, 30, 24, -5], [-10, -54, 26, 20, 4], [22, -50, 28, 26, -3], [22, -20, 26, 16, 5]] as const)
    put(`<g transform="rotate(${turn} ${x + dx} ${y + dy})">` + rect(x + dx, y + dy, w, h, CREAM, 1) + line(`M${x + dx + 5} ${y + dy + 7}h${w - 10}M${x + dx + 5} ${y + dy + 13}h${w - 15}`, INK, 2.4) + '</g>');
  put(path(`M${x + 6} ${y - 100}q34 6 44 30q6 20-8 22q-15 0-22-22q-6-18-14-30Z`, RED));
  put(rect(x - 40, y - 24, 20, 24, INK));
  light(x - 38, y - 22, 16, 22);
}

/** 10秒だけ、だまってて: a finger for a chimney and a mouth for a door, 「10」. */
function damatte(x: number, y: number) {
  put(rect(x - 58, y - 72, 116, 72, '#f4b73c', 10) + path(`M${x - 40} ${y}v-86q0-14 14-14t14 14v86Z`, CREAM) + line(`M${x - 40} ${y}v-86q0-14 14-14t14 14v86M${x - 36} ${y - 44}q10 5 20 0`, INK, 3.4) + path(`M${x - 33} ${y - 76}v-9q0-8 7-8t7 8v9q-7 4-14 0Z`, RED));
  put(path(`M${x + 24} ${y - 62}q-8-8-20 0q-12 12-8 32q4 26 28 28q24-2 28-28q4-20-8-32q-12-8-20 0Z`, RED));
  put(path(`M${x + 24} ${y}q-14-2-14-26t14-24t14 24t-14 26Z`, INK));
  light(x + 17, y - 38, 14, 24);
}

/** 3分が、はかれない: an hourglass to live in, the sand still coming down past the window. */
function sunadokei(x: number, y: number) {
  put(path(`M${x - 38} ${y - 10}q-4-30 32-38q-36-8-32-38h76q4 30-32 38q36 8 32 38Z`, CREAM) + path(`M${x - 33} ${y - 72}h66q-4 18-31 23h-4q-27-5-31-23Z`, '#ff9d45') + path(`M${x - 38} ${y - 10}q2-14 38-24q36 10 38 24Z`, '#ff9d45') + rect(x - 1.5, y - 50, 3, 20, '#ff9d45'));
  put(rect(x - 48, y - 94, 96, 10, '#6b3d26', 2) + rect(x - 48, y - 10, 96, 10, '#6b3d26', 2) + rect(x - 46, y - 86, 5, 78, '#6b3d26') + rect(x + 41, y - 86, 5, 78, '#6b3d26'));
  light(x - 9, y - 26, 18, 16);
}

export function drawYu() {
  land(`<g transform="translate(-720)">${spring('wide', 720, 0, 560)}</g><g transform="translate(1440)">${spring('wide', 720, 0, 560)}</g>${spring('wide', 1440, 0, 560)}`);
  at();
  // How hot it is, and when it will not be.
  const sign = (x: number, w: number, s: string) => put(line(`M${x - w / 2 + 16} 10v20M${x + w / 2 - 16} 10v20`, '#5b4024', 4) + rect(x - w / 2, 26, w, 56, '#5b4024', 6) + rect(x - w / 2 + 5, 31, w - 10, 46, CREAM, 3) + s);
  sign(482, 226, hot(words(438, 62, 'ただいま', 20, INK) + words(533, 66, '96℃', 34, RED)) + ok(words(438, 62, 'いまだけ', 20, INK) + words(533, 66, '42℃', 34, '#1f7f86')));
  sign(1202, 330, words(1202, 49, '入れるのは10分ずつ', 16, INK) + words(1202, 72, YU_TIMES.map(([h, m]) => `${h}:${m}`).join('　'), 23, RED));
  for (const x of [186, 716, 962]) for (const y of [14, 350]) {
    put(line(`M${x} ${y}v12`, INK, 2) + path(`M${x - 13} ${y + 26}v-8q0-8 13-8t13 8v8Z`, RED));
    lights.push(circ(x, y + 24, 22, '#ffd98a55') + rect(x - 9, y + 16, 18, 10, '#ffe9ae', 4));
  }
  for (const [ref, x, y, draw] of [
    ['page:tools/fukubukuro/', 122, 196, fuku], ['story:furigana-wa-boku', 362, 196, gakkou], ['page:damashie/medameshi/', 600, 196, shiryoku], ['page:tools/yokokujou/', 842, 196, shinbunshi], ['page:lab/amidakuji/', 1320, 196, amida],
    ['page:lab/nengajo/', 122, 456, mukai], ['page:lab/kazoe-aruki/', 362, 456, aruki], ['page:lab/harigane/', 842, 456, harigane], ['game:tomarenai', 600, 456, sekken], ['game:uchidokoro', 1082, 196, harigami], ['game:juubyou-damatte', 1082, 456, damatte], ['game:sanpun-hakarenai', 1320, 456, sunadokei],
  ] as const) {
    at(ref);
    draw(x, y);
  }
  at();
  for (const [x, y, what] of FREE) EMPTY[what](x, y);
}
