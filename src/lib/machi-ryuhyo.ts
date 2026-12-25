/**
 * 流氷の上 on 町の地図, between 沖の小島 and 動かない客船: pack ice, two rows of six floes, one house each. No road, no bus, and the
 * ferris wheel does not see it (`sea: true` in machi.ts). It is drawn on wide screens as one picture and cut in halves on phones,
 * so no floe crosses x 720.
 *
 * To move somebody in: take a floe out of `FREE`, draw the house after `at(...)` and add the place in machi.ts. The floe stays
 * (it is in `FLOES`, at the same x and y). Feet at y, inside x ± 90. Upper row y 196, at most 130 high; lower row y 456, at most
 * 150 high. The wind here blows to the right.
 */
import type { Shape } from './machi-ground';
import { GLOW, INK, SNOW, at, circ, gable, land, lights, line, path, put, rect, shade, words } from './machi-pen';

type Empty = 'kotatsu' | 'posto' | 'denwa' | 'azarashi' | 'monohoshi' | 'kamakura' | 'teiryu' | 'kaidan' | 'goal';
export const FREE: readonly (readonly [number, number, Empty])[] = [
];

const SEA = '#6fa9c6';
const PALE = '#7db8c1';
const DEEP = '#4a849c';
const UNDER = '#5a96ab';
const ICE = '#f5fafb';
const ICE_SHADE = '#dcecf2';
const SIDE = '#b4d8e6';
const SIDE_DARK = '#8fc0d5';
const WOOD = '#8a5a3c';
const RED = '#d8432f';
const BOOT = '#ffd21e';

/** The water of this district, a little paler and greener than the sea round it; wavy edges bring it back to the same. */
export function icewater(x0: number, x1: number, shape: Shape, top: number, th: number): string {
  const h = shape === 'wide' ? th : th * 2;
  const waves = Math.ceil((x1 - x0) / 80);
  const band = (a: number, b: number, f: string) => path(`M${x0} ${a}q40-13 80 0${'t80 0'.repeat(waves - 1)}V${b}q-40 13-80 0${'t-80 0'.repeat(waves - 1)}Z`, f);
  return band(top + 4, top + h - 12, '#76b1c4') + band(top + 30, top + h - 42, PALE);
}

/* ---------- ice ---------- */

type Pt = readonly [number, number];
/** A floe: its far edge from left to right, its near edge from right to left, round (0, 0). */
type Floe = readonly [far: readonly Pt[], near: readonly Pt[]];
const FLOES: readonly Floe[] = [
  [[[-110, -6], [-84, -32], [-22, -27], [10, -38], [78, -30], [110, -8]], [[92, 18], [40, 14], [22, 28], [-48, 24], [-92, 12]]],
  [[[-108, -18], [-58, -36], [34, -30], [56, -38], [96, -20]], [[111, 8], [62, 26], [-6, 18], [-30, 29], [-96, 16]]],
  [[[-104, 2], [-92, -26], [-40, -34], [-20, -24], [62, -36], [108, -14]], [[98, 14], [56, 27], [-70, 22]]],
  [[[-111, -10], [-70, -28], [-52, -40], [48, -34], [106, -22]], [[96, 2], [108, 16], [30, 28], [-40, 18], [-100, 20]]],
  [[[-102, -22], [-30, -30], [-8, -40], [66, -32], [110, -2]], [[74, 24], [4, 29], [-24, 18], [-84, 24], [-110, 4]]],
  [[[-108, -2], [-66, -36], [6, -28], [70, -38], [96, -28], [109, 4]], [[58, 20], [-14, 27], [-78, 14]]],
];
const pts = (list: readonly Pt[], x: number, y: number) => list.map(([a, b]) => `${x + a} ${y + b}`).join('L');

function floe(x: number, y: number, [far, near]: Floe, deep = 13) {
  const all = [...far, ...near];
  const front = [far.at(-1)!, ...near, far[0]!];
  put(path(`M${pts(all, x + 7, y + deep + 9)}Z`, UNDER));
  // The thickness under the near edge, and its corners.
  put(path(`M${pts(front, x, y)}L${pts(front.toReversed(), x, y + deep)}Z`, SIDE));
  put(path(`M${pts(all, x, y)}Z`, ICE));
  if (deep < 10) return;
  // Blue shadows where the top is not flat.
  put(line(near.filter((_, i) => i % 2 === 0).map(([a, b]) => `M${x + a} ${y + b + 2}l-3 ${deep - 3}`).join(''), SIDE_DARK, 3));
  const [a, b] = [near[0]!, near[1]!];
  put(path(`M${x + a[0]} ${y + a[1] - 2}L${x + b[0]} ${y + b[1] - 2}L${x + (a[0] + b[0]) / 2 + 12} ${y + Math.min(a[1], b[1]) - 14}Z`, ICE_SHADE));
  put(line(`M${x + far[1]![0] + 6} ${y + far[1]![1] + 7}l26 3 14-4`, ICE_SHADE, 4));
}
/** A small piece that floats between. */
function bit(x: number, y: number, w: number, lean = 0) {
  const h = w * 0.36;
  floe(x, y, [[[-w, 0], [-w * 0.45, -h + lean], [w * 0.4, -h * 0.8], [w, -lean]], [[w * 0.5, h * 0.8], [-w * 0.3, h]]], 7);
}

/* ---------- somebody has left something ---------- */

const board = (x: number, y: number) => line(`M${x} ${y}v-20`, WOOD, 5) + rect(x - 23, y - 44, 46, 25, '#fffaf0', 3) + words(x, y - 26, '空き', 16, INK) + `<path class="yuki" d="M${x - 23} ${y - 43}q2-7 9-6h30q7 0 7 6q-12 4-23 0t-23 0Z" fill="${SNOW}"/>`;
const snowOn = (d: string) => `<path class="yuki" d="${d}" fill="${SNOW}"/>`;
const EMPTY: Record<Empty, (x: number, y: number) => void> = {
  /** A telephone box. Nobody knows its number. */
  denwa(x, y) {
    put(rect(x - 54, y - 112, 58, 112, '#3f8a6f', 5) + rect(x - 48, y - 94, 46, 84, '#cfe6ee', 2) + line(`M${x - 25} ${y - 94}v84M${x - 48} ${y - 52}h46`, '#3f8a6f', 4) + rect(x - 58, y - 118, 66, 13, '#2f6b56', 5));
    put(rect(x - 41, y - 78, 15, 22, '#8fcf6a', 3) + line(`M${x - 40} ${y - 70}q-7 16 4 22`, INK, 2.500) + rect(x - 45, y - 108, 40, 10, '#ffffff', 2) + words(x - 25, y - 100, '電話', 9, INK) + snowOn(`M${x - 58} ${y - 116}q4-12 18-11h30q16 0 18 11q-16 6-33 0t-33 0Z`));
    put(board(x + 46, y));
    lights.push(rect(x - 48, y - 94, 46, 84, '#fff3b099', 2) + rect(x - 45, y - 108, 40, 10, GLOW, 2) + words(x - 25, y - 100, '電話', 9, INK) + line(`M${x - 25} ${y - 94}v84`, '#3f8a6f', 4));
  },
  /** A kotatsu by itself. The mikan have not been touched. */
  kotatsu(x, y) {
    put(path(`M${x - 62} ${y - 34}H${x + 14}L${x + 30} ${y}Q${x - 24} ${y + 9} ${x - 78} ${y}Z`, '#c4574a') + line(`M${x - 46} ${y - 30}l-9 31M${x - 24} ${y - 30}v34M${x - 2} ${y - 30}l9 31M${x - 68} ${y - 12}q44 8 88 0`, '#f2c9a0', 3));
    put(rect(x - 68, y - 44, 88, 11, '#a86f42', 3) + rect(x - 68, y - 35, 88, 4, '#7a4d2c') + circ(x - 40, y - 50, 8, '#f59a23') + circ(x - 25, y - 50, 8, '#f59a23') + circ(x - 33, y - 62, 8, '#f59a23') + line(`M${x - 33} ${y - 70}l3-4`, '#3f8a4f', 3) + rect(x - 4, y - 58, 13, 14, '#5d7fa8', 3));
    put(board(x + 56, y));
    lights.push(path(`M${x - 66} ${y - 6}Q${x - 24} ${y + 6} ${x + 22} ${y - 6}L${x + 28} ${y}Q${x - 24} ${y + 9} ${x - 76} ${y}Z`, '#ff9a5a99'));
  },
  /** One towel on the line, blown out flat. */
  monohoshi(x, y) {
    put(line(`M${x - 76} ${y}v-84M${x + 24} ${y}v-84M${x - 88} ${y}h24M${x + 12} ${y}h24`, '#8b94a0', 5) + line(`M${x - 76} ${y - 80}Q${x - 26} ${y - 66} ${x + 24} ${y - 80}`, INK, 2));
    put(path(`M${x - 52} ${y - 76}q18 5 34 3 20 6 36-6l8 24q-16 14-34 6-18 6-30 10Z`, '#f2a7b5') + line(`M${x - 41} ${y - 52}q20-6 30-4 18 8 38-8`, '#ffffff', 5) + rect(x - 50, y - 82, 7, 12, '#2f6fde', 2) + rect(x - 24, y - 80, 7, 12, '#2f6fde', 2));
    put(board(x + 58, y));
  },
  /** A post box. One can post from here; when it is collected, nobody knows. */
  posto(x, y) {
    put(rect(x - 27, y - 14, 14, 14, '#5d2a24') + rect(x - 48, y - 82, 56, 70, RED, 9) + path(`M${x - 54} ${y - 78}q0-22 34-22t34 22Z`, '#b9342a') + rect(x - 38, y - 66, 36, 8, INK, 3) + rect(x - 36, y - 46, 32, 24, '#fffaf0', 2) + words(x - 20, y - 29, '〒', 17, RED));
    put(snowOn(`M${x - 46} ${y - 91}q8-13 27-13t27 13q-14 6-27 0t-27 0Z`) + `<g transform="rotate(16 ${x + 24} ${y - 8})">${rect(x + 12, y - 16, 26, 17, '#ffffff', 2)}${line(`M${x + 12} ${y - 16}l13 9 13-9`, '#b9c0c9', 2)}</g>`);
    put(board(x + 56, y));
  },
  /** A snow hut with a light, and a pair of chopsticks' worth of nobody. */
  kamakura(x, y) {
    put(path(`M${x - 84} ${y}Q${x - 80} ${y - 100} ${x - 24} ${y - 102}T${x + 36} ${y}Z`, '#ffffff') + line(`M${x - 84} ${y}Q${x - 80} ${y - 100} ${x - 24} ${y - 102}T${x + 36} ${y}`, SIDE_DARK, 3.500) + line(`M${x - 72} ${y - 42}q14 6 26 2M${x - 58} ${y - 76}q18 8 34 2M${x + 2} ${y - 74}q10 8 20 8M${x + 12} ${y - 36}q9 4 18 2`, ICE_SHADE, 3.500));
    const door = `M${x - 46} ${y}v-34q0-25 24-25t24 25v34Z`;
    put(path(door, '#7a5446') + line(door, SIDE, 7) + rect(x - 34, y - 14, 24, 14, '#a86f42', 2) + circ(x - 22, y - 21, 6, '#c9d3dc') + line(`M${x - 22} ${y - 58}v10`, INK, 2) + circ(x - 22, y - 42, 6, '#fff1c0'));
    put(board(x + 60, y));
    lights.push(path(door, '#ffb84a99') + circ(x - 22, y - 42, 7, GLOW));
  },
  /** A seal asleep on a floor cushion, its head to the left. */
  azarashi(x, y) {
    put(path(`M${x - 80} ${y - 2}q-10-14 2-20 46-8 92 0 14 8 2 20-48 10-96 0Z`, '#8a56c2') + line(`M${x - 80} ${y - 3}l-7 5M${x + 16} ${y - 3}l7 5`, '#ffd21e', 4));
    put(path(`M${x - 74} ${y - 22}q-6-30 26-32 22 0 34 12 24 4 40 16l18-12q4 12-4 18 10 8 2 16l-16-9q-34 14-78 6-20-2-22-15Z`, '#9aa7b4') + path(`M${x - 62} ${y - 17}q34 10 70 0-30 16-70 0Z`, '#dbe3e8'));
    put(line(`M${x - 62} ${y - 38}q6 5 12 0M${x - 40} ${y - 37}q5 4 10 0`, INK, 2.600) + circ(x - 68, y - 29, 4, INK) + line(`M${x - 66} ${y - 23}l-16 3M${x - 66} ${y - 26}l-17-2M${x - 24} ${y - 15}q4 12 18 9`, '#6f7d8c', 2.200) + words(x - 52, y - 62, 'z', 15, '#ffffff') + words(x - 36, y - 76, 'z', 20, '#ffffff'));
    put(board(x + 60, y));
  },
  /** A stop for a bus that cannot come: a bench, a lamp still burning, a timetable with nothing on it. */
  teiryu(x, y) {
    put(line(`M${x - 74} ${y}v-106h16`, '#5d6470', 5) + rect(x - 66, y - 109, 18, 8, '#5d6470', 3));
    put(line(`M${x - 40} ${y}v-18M${x + 6} ${y}v-18M${x - 44} ${y - 20}v-24M${x + 10} ${y - 20}v-24`, WOOD, 5) + rect(x - 52, y - 24, 70, 8, '#3f8a6f', 3) + rect(x - 50, y - 44, 66, 9, '#3f8a6f', 3));
    put(line(`M${x + 38} ${y}v-72M${x + 28} ${y}h20`, '#5d6470', 5) + circ(x + 38, y - 90, 15, '#f08a2c') + circ(x + 38, y - 90, 10, '#fffaf0') + rect(x + 26, y - 72, 24, 34, '#fffaf0', 2) + line(`M${x + 26} ${y - 62}h24M${x + 38} ${y - 72}v34`, '#c3cad4', 1.500));
    put(board(x + 68, y));
    lights.push(path(`M${x - 64} ${y - 102}h14l26 100h-66Z`, '#ffe08a3d') + rect(x - 65, y - 103, 16, 6, GLOW, 2));
  },
  /** Four steps of an escalator, stopped. It goes up to the air. */
  kaidan(x, y) {
    const steps = `M${x - 70} ${y}v-16h24v-18h24v-18h24v-18h28V${y}Z`;
    put(path(steps, '#aab4c0') + line(`M${x - 70} ${y - 16}h22M${x - 46} ${y - 34}h22M${x - 22} ${y - 52}h22M${x + 2} ${y - 70}h26`, BOOT, 5) + line(`M${x - 62} ${y - 4}v-6M${x - 36} ${y - 4}v-20M${x - 10} ${y - 4}v-38M${x + 16} ${y - 4}v-54`, '#8b94a0', 3));
    put(line(`M${x - 78} ${y - 8}v-30h12L${x + 6} ${y - 98}h28`, INK, 9) + line(`M${x - 66} ${y - 38}v24M${x + 16} ${y - 96}v24`, '#5d6470', 4) + board(x + 62, y));
  },
  /** A goal with one ball in it: somebody scored, and went home. */
  goal(x, y) {
    let net = '';
    for (let i = 1; i < 7; i++) net += `M${x - 74 + i * 15} ${y - 66}l-6 62`;
    for (let i = 1; i < 4; i++) net += `M${x - 72} ${y - 66 + i * 17}h104`;
    put(line(net, '#8aa4b5', 1.600) + line(`M${x - 76} ${y}v-68H${x + 34}V${y}`, RED, 7) + line(`M${x - 76} ${y}v-68H${x + 34}V${y}`, '#ffffff', 7, ' stroke-dasharray="14 14" style="stroke-linecap:butt"'));
    put(circ(x - 44, y - 11, 11, '#ffffff') + `<circle cx="${x - 44}" cy="${y - 11}" r="11" fill="none" stroke="${INK}" stroke-width="2"/>` + path(`M${x - 44} ${y - 16}l5 4-2 6h-6l-2-6Z`, INK) + board(x + 60, y));
  },
};

/* ---------- who lives here ---------- */

/** 神さまは風しか吹かせられない: かたむいた社。紙も帽子も、右へ飛んでいく */
function yashiro(x: number, y: number) {
  const tilt = `<g transform="rotate(-6 ${x} ${y})">`;
  const door = rect(x - 10, y - 50, 30, 40, '#4a281c');
  put(tilt + rect(x - 42, y - 12, 94, 13, '#8b94a0', 2) + rect(x - 34, y - 64, 78, 53, '#c99a63') + line(`M${x - 25} ${y - 62}v49M${x + 35} ${y - 62}v49`, '#a87946', 4) + door +
    path(`M${x - 10} ${y - 50}l-11 5v39l11-4ZM${x + 20} ${y - 50}l11 5v39l-11-4Z`, '#a87946') +
    path(`M${x - 54} ${y - 58}Q${x - 24} ${y - 76} ${x - 14} ${y - 106}H${x + 24}Q${x + 34} ${y - 76} ${x + 64} ${y - 58}Z`, '#5d6b58') + rect(x - 20, y - 112, 50, 9, '#414c3e', 3) + line(`M${x - 18} ${y - 106}l-11-17M${x + 28} ${y - 106}l11-17`, WOOD, 5) +
    snowOn(`M${x - 46} ${y - 62}Q${x - 22} ${y - 78} ${x - 14} ${y - 103}H${x + 8}Q${x - 4} ${y - 76} ${x - 24} ${y - 65}t-22 3Z`) +
    // しめなわと、右へなびく紙
    line(`M${x - 30} ${y - 59}q35 14 70 0`, '#d9b56a', 7) + line(`M${x - 19} ${y - 56}l5-4M${x - 1} ${y - 52}l5-5M${x + 18} ${y - 53}l5-4`, '#a9833f', 2.500) +
    [[-18, -52], [3, -49], [24, -52]].map(([a, b]) => path(`M${x + a!} ${y + b!}h6l12 3-4 4 12 4-5 4 8 5-11-1 2-5-12-2 3-5-11-2Z`, '#ffffff')).join('') + '</g>');
  // とりいは手前に、小さく
  put(line(`M${x - 82} ${y + 14}l2-52M${x - 40} ${y + 14}l-2-52`, RED, 6) + line(`M${x - 91} ${y - 42}q30 7 60 0`, RED, 8) + line(`M${x - 83} ${y - 29}h44`, RED, 4.5));
  // 賽銭箱
  put(rect(x + 14, y - 8, 36, 22, '#a86f42', 3) + rect(x + 11, y - 13, 42, 7, '#7a4d2c', 2) + line([20, 27, 37, 44].map((d) => `M${x + d} ${y - 13}v7`).join(''), '#d9a86a', 2) + words(x + 32, y + 10, '賽銭', 11, '#fff6e2'));
  // 帽子は、もうあそこ
  put(`<g transform="rotate(24 ${x + 76} ${y - 98})">${path(`M${x + 60} ${y - 96}q0-19 16-19t16 19Z`, '#2f6fde')}${rect(x + 60, y - 101, 32, 6, BOOT)}${rect(x + 52, y - 97, 48, 6, '#2457b8', 3)}</g>`);
  put(line(`M${x + 38} ${y - 100}q8-3 14 1M${x + 58} ${y - 76}q16-4 30-2M${x + 66} ${y - 58}q14-5 24-3 9 0 7-8-6-4-9 2`, '#ffffff', 4));
  lights.push(`${tilt}${rect(x - 10, y - 50, 30, 40, '#ffd45cdd')}</g>`);
}

/** 数の1文字め: 番号のついた引き出しのたんす。「1」だけ紙でいっぱいで、しまらない */
function hikidashi(x: number, y: number) {
  put(rect(x - 48, y - 108, 96, 108, '#7a4d2c', 4) + rect(x - 54, y - 114, 108, 9, '#5f3a20', 3));
  put(`<path class="yuki" d="M${x - 54} ${y - 113}q4-10 16-8h76q14 0 16 8Z" fill="${SNOW}"/>`);
  for (let i = 0; i < 9; i++) {
    const [a, b] = [x - 43 + (i % 3) * 30, y - 101 + Math.floor(i / 3) * 34];
    if (i) put(rect(a, b, 26, 29, '#c98d4f', 2) + words(a + 13, b + 17, String(i + 1), 15, INK) + circ(a + 13, b + 23, 2.2, '#5f3a20'));
  }
  // The first one stands open, towards us and to the left.
  put(path(`M${x - 44} ${y - 101}h28l-6 40h-42Z`, '#5f3a20') + [[-58, -74, -18], [-46, -84, 6], [-34, -78, 20], [-50, -66, -4], [-32, -64, 12]].map(([a, b, r]) => `<g transform="translate(${x + a!} ${y + b!}) rotate(${r})">${rect(-9, -12, 18, 22, '#ffffff', 1)}${line('M-5-6h10M-5-1h10', '#9aa6b2', 1.800)}</g>`).join('') + rect(x - 66, y - 62, 44, 30, '#e0a862', 3) + words(x - 44, y - 42, '1', 22, INK) + circ(x - 44, y - 37, 2.600, '#5f3a20'));
  put(`<g transform="translate(${x + 62} ${y + 6}) rotate(14)">${rect(-9, -12, 18, 22, '#ffffff', 1)}${line('M-5-6h10M-5-1h10', '#9aa6b2', 1.800)}</g>`);
  lights.push(rect(x + 17, y - 101, 26, 29, '#ffd45c88', 2));
}

/** 町の音楽会の公民館: 右の壁があいていて、赤い幕が見える。屋根のチューバは左の長ぐつ */
function kouminkan(x: number, y: number) {
  const [brick, mortar, roof] = ['#a9603f', '#8a4a30', '#57504c'];
  // 壁の切れ目の中は舞台
  put(rect(x + 14, y - 82, 66, 82, '#3a2630') + rect(x + 14, y - 14, 70, 14, '#c99a63') + line(`M${x + 24} ${y - 13}l-3 12M${x + 46} ${y - 13}v12M${x + 66} ${y - 13}l3 12`, WOOD, 2));
  const curtain = `M${x + 14} ${y - 82}h66v66q-7 4-12 0-4-36-20-52-6 40-18 54-8-4-16 0Z`;
  put(path(curtain, RED) + line(`M${x + 21} ${y - 72}q4 28-2 52M${x + 31} ${y - 72}q1 24-6 44M${x + 68} ${y - 62}q5 20 4 44`, '#a92f22', 3.5));
  put(line(`M${x + 14} ${y - 76}q11 13 22 0t22 0 22 0`, BOOT, 3.5) + line(`M${x + 80} ${y - 82}V${y - 14}`, brick, 7));
  // 正面のれんがと戸
  put(rect(x - 80, y - 84, 96, 84, brick, 2) + line([14, 28, 42, 56, 70].map((d, i) => `M${x - 79} ${y - d}h94` + [0, 1, 2, 3].map((k) => `M${x - 68 + k * 24 + (i % 2) * 11} ${y - d}v14`).join('')).join(''), mortar, 1.4));
  put(rect(x - 41, y - 52, 36, 52, '#fff1d6', 3) + rect(x - 37, y - 48, 28, 48, '#5f3a20', 2) + line(`M${x - 23} ${y - 48}v48`, '#3f2614', 2) + circ(x - 27, y - 22, 2.4, BOOT) + circ(x - 19, y - 22, 2.4, BOOT) + rect(x - 48, y - 3, 50, 6, '#aab4c0', 2));
  put(rect(x - 70, y - 78, 74, 21, WOOD, 3) + rect(x - 67, y - 75, 68, 15, '#fff6e2', 2) + words(x - 33, y - 63.5, '公民館', 14, INK));
  // 呼びりんはトライアングル
  put(line(`M${x + 4} ${y - 49}h-9M${x + 2} ${y - 49}v7`, INK, 2) + line(`M${x - 1} ${y - 26}h10L${x + 2} ${y - 42} ${x - 5} ${y - 26}`, '#eef3f6', 3) + line(`M${x + 9} ${y - 36}l5-3M${x + 10} ${y - 29}h5`, BOOT, 2));
  // ポスター板
  put(line(`M${x - 72} ${y - 6}v8M${x - 52} ${y - 6}v8`, WOOD, 4) + rect(x - 77, y - 48, 31, 42, WOOD, 2) + rect(x - 74, y - 45, 25, 36, '#27305e', 1) + circ(x - 66, y - 22, 3.5, '#fffaf0') + circ(x - 56, y - 27, 3.5, '#fffaf0') + line(`M${x - 63} ${y - 22}v-16l10-5v16`, '#fffaf0', 2) + rect(x - 72, y - 17, 21, 5, BOOT));
  // 屋根と時計
  gable(x, y - 82, 160, 32, roof, 7);
  put(path(`M${x - 58} ${y - 84}L${x - 32} ${y - 122}L${x - 6} ${y - 84}Z`, brick) + line(`M${x - 62} ${y - 84}L${x - 32} ${y - 125}L${x - 2} ${y - 84}`, '#fff1d6', 5));
  put(circ(x - 32, y - 99, 13, '#fffaf0') + `<circle cx="${x - 32}" cy="${y - 99}" r="13" fill="none" stroke="${INK}" stroke-width="2.5"/>` + line(`M${x - 32} ${y - 108}v9l-6 4`, INK, 2.4));
  // 左の長ぐつのチューバ。管がぐるりと回って、口は靴の中
  put(line(`M${x + 44} ${y - 119}q-18-2-18 10t20 7q14-4 13-13`, '#c9932a', 5) + line(`M${x + 27} ${y - 112}l-12-7`, '#c9932a', 3.5) + circ(x + 14, y - 120, 3, '#c9932a'));
  put(path(`M${x + 66} ${y - 144}h-19v22q-17 1-20 11v7h39Z`, BOOT) + line(`M${x + 68} ${y - 144}h-23`, '#c79a00', 4.5) + line(`M${x + 65} ${y - 105}h-37`, '#7a5b00', 3));
  put(line(`M${x + 74} ${y - 140}l9-6M${x + 75} ${y - 130}h10`, '#ffffff', 3));
  // 開場を待つ、たった1人の行列
  put(line(`M${x + 40} ${y + 12}v-7M${x + 49} ${y + 12}v-7`, INK, 4) + path(`M${x + 34} ${y + 6}q1-26 11-26t11 26Z`, '#3a6ea8') + circ(x + 44, y - 25, 9, '#ecc4a0') + path(`M${x + 34} ${y - 27}q0-12 10-12t10 12Z`, '#2f7a5a') + circ(x + 44, y - 40, 3.5, '#fffaf0') + line(`M${x + 37} ${y - 17}h14l5 10`, BOOT, 5) + circ(x + 39, y - 25, 1.6, INK));
  lights.push(rect(x - 37, y - 48, 28, 48, '#ffd45c99', 2) + path(curtain, '#ffb84a55') + line(`M${x + 14} ${y - 76}q11 13 22 0t22 0 22 0`, GLOW, 3.5) + circ(x - 32, y - 99, 12, '#ffe9a5') + line(`M${x - 32} ${y - 108}v9l-6 4`, INK, 2.4) + path(`M${x - 41} ${y}h36l12 16h-60Z`, '#ffe08a3d'));
}

/* ---------- between ---------- */

/** A cub looking down into a hole, its back to the seal. */
function guma(x: number, y: number) {
  floe(x, y, [[[-74, -4], [-46, -24], [30, -20], [70, -8]], [[52, 16], [-10, 12], [-52, 20]]], 9);
  put(`<ellipse cx="${x + 38}" cy="${y + 1}" rx="20" ry="8" fill="${DEEP}"/>` + line(`M${x + 30} ${y}q8-4 16 0`, '#9fd0dc', 2));
  const fur = '#fffdf2';
  const body = `M${x - 46} ${y + 2}v-12q0-30 30-30 16 0 24 10 20-4 28 10l4 10q-2 8-14 6l-8-6-6 4v10H${x + 1}v-10q-12 4-22 0l-2 10h-12v-6l-5 4Z`;
  put(line(body, '#8fa9bb', 5) + path(body, fur) + circ(x + 10, y - 33, 5.500, fur) + line(`M${x + 6} ${y - 36}a5.500 5.500 0 0 1 9 1`, '#8fa9bb', 2.500) + circ(x + 24, y - 20, 2.400, INK) + circ(x + 35, y - 11, 3.800, INK));
}
/** A left boot by itself, its toe to the left, as yellow as the ones all over the town. */
function boot(x: number, y: number) {
  bit(x, y + 4, 34, 3);
  put(path(`M${x + 9} ${y - 30}h-15v17q-13 0-16 8v6h31Z`, BOOT) + line(`M${x + 9} ${y - 30}h-15`, '#c79a00', 3.500) + line(`M${x + 8} ${y + 1}h-29`, '#7a5b00', 3));
}
/** 小さな砕氷船: 氷を割りながら、左へ。 */
function fune(x: number, y: number) {
  put(line(`M${x + 58} ${y + 16}q14-7 28 0t26 0M${x + 56} ${y + 2}q14-6 26 0`, '#ffffff', 4));
  put(path(`M${x - 58} ${y - 16}L${x + 52} ${y - 8}L${x + 44} ${y + 18}H${x - 22}Z`, RED) + line(`M${x - 55} ${y - 14}L${x + 50} ${y - 7}`, '#ffffff', 4) + rect(x - 10, y - 38, 40, 28, '#fffaf0', 3) + rect(x + 16, y - 56, 12, 19, INK, 2) + rect(x + 16, y - 52, 12, 6, BOOT) + line(`M${x - 26} ${y - 14}v-38l14 8-14 4`, INK, 2.500));
  put([-4, 9].map((d) => rect(x + d, y - 31, 9, 10, '#7f9db0', 2)).join('') + circ(x + 22, y - 68, 7, '#ffffff') + circ(x + 33, y - 76, 9, '#ffffff'));
  put(path(`M${x - 66} ${y + 4}l20-8 8 16-18 6ZM${x - 82} ${y - 14}l15-3 3 12-12 2ZM${x - 46} ${y + 16}l14 0 6 10-20 2Z`, ICE));
  lights.push([-4, 9].map((d) => rect(x + d, y - 31, 9, 10, GLOW, 2)).join('') + circ(x - 52, y - 12, 4, '#ff5a4a'));
}

/** 廊下: 両はしにドアのある細長い建物。まん中で、2人がむかいあったまま動かない。 */
function rouka(x: number, y: number) {
  shade(x, y, 168);
  put(rect(x - 84, y - 70, 168, 70, '#f5f4ef') + path(`M${x - 92} ${y - 70}L${x - 82} ${y - 84}H${x + 82}L${x + 92} ${y - 70}Z`, '#0b4fae') + rect(x - 84, y - 8, 168, 8, '#cfdef2'));
  put([-72, 48].map((d) => rect(x + d, y - 50, 24, 50, '#b7cdec', 1) + circ(x + d + 19, y - 24, 1.8, '#0b4fae')).join(''));
  const one = (cx: number, lean: number, f: string) => `<g transform="translate(${cx} ${y}) rotate(${lean})">${circ(0, -45, 7, f)}${rect(-7, -36, 14, 21, f, 4)}${line('M-3.500 -14V-3M3.500 -14V-3', f, 5)}${line('M-10 -32v14M10 -32v14', f, 4)}</g>`;
  put(one(x - 13, 9, '#0b4fae') + one(x + 13, -9, '#e2233b'));
  put(rect(x - 17, y - 116, 34, 30, '#ffffff', 3) + rect(x - 2, y - 88, 4, 8, INK));
  put(circ(x - 7, y - 109, 3.400, '#0b4fae') + path(`M${x - 11} ${y - 104}h8l-2 14h-4Z`, '#0b4fae') + circ(x + 7, y - 109, 3.400, '#e2233b') + path(`M${x + 5} ${y - 104}h4l3 14h-10Z`, '#e2233b'));
  lights.push(rect(x - 44, y - 66, 88, 10, GLOW, 2));
}
/** 角の街灯: 電球がまんじゅう。下に折りたたみの机といす4つ、上に紙のたば。 */
function gaitou(x: number, y: number) {
  put(line(`M${x + 56} ${y}V${y - 118}q0-10-12-10H${x + 6}`, '#2f4058', 6) + rect(x + 47, y - 5, 18, 7, '#2f4058', 2));
  put(path(`M${x - 24} ${y - 104}q2-22 28-22t28 22Z`, '#2f4058') + path(`M${x - 14} ${y - 104}h36q0 20-18 20t-18-20Z`, '#fbeccb') + path(`M${x - 12} ${y - 95}q16 6 32 0-3 11-16 11t-16-11Z`, '#a85f2c'));
  put(line(`M${x - 50} ${y - 34}l14 32M${x + 26} ${y - 34}l-14 32`, '#7a7f8c', 4) + rect(x - 60, y - 38, 96, 7, WOOD, 2) + rect(x - 34, y - 58, 34, 20, '#ffffff', 1) + line(`M${x - 29} ${y - 52}h24M${x - 29} ${y - 46}h16`, '#d9261c', 2) + circ(x + 16, y - 43, 6, '#fbeccb'));
  put([-84, -28, 4].map((d) => line(`M${x + d} ${y - 18}h16M${x + d + 1} ${y - 18}v17M${x + d + 15} ${y - 18}v17`, '#5b6b80', 3.500)).join('') + line(`M${x - 84} ${y - 18}v-20`, '#5b6b80', 3.500));
  // 4つめのいすは、こわれている
  put(line(`M${x + 64} ${y - 6}l18 5M${x + 72} ${y - 5}l4-14`, '#5b6b80', 3.500));
  lights.push(path(`M${x - 12} ${y - 104}h32q0 20-16 20t-16-20Z`, GLOW) + path(`M${x - 14} ${y - 100}L${x - 60} ${y - 40}H${x + 36}L${x + 22} ${y - 100}Z`, 'rgba(255,212,92,.35)'));
}

/** となり町の看板: 看板屋。屋根に大きな「看板」、「板」だけ電球が切れている。はしごの上はだれもいない。 */
function kanbanya(x: number, y: number) {
  put(rect(x - 62, y - 66, 116, 66, '#e58f7b', 2) + rect(x - 68, y - 72, 128, 8, '#b9604f', 2));
  put(line(`M${x - 44} ${y - 72}v-12M${x + 34} ${y - 72}v-12`, '#5d6470', 5) + rect(x - 60, y - 126, 54, 46, '#ffd21e', 4) + rect(x - 2, y - 126, 54, 46, '#c9ced6', 4) + words(x - 33, y - 91, '看', 34, INK) + words(x + 25, y - 91, '板', 34, '#8b94a0'));
  put(rect(x - 52, y - 50, 40, 50, '#4a3a3e', 2) + rect(x - 48, y - 46, 32, 46, '#fff1c0', 1) + rect(x + 2, y - 48, 44, 30, '#ffffff', 2) + words(x + 24, y - 27, 'とり', 18, RED));
  // Letters waiting for a sign, leaning on the wall, and the ladder.
  put(`<g transform="rotate(-12 ${x + 14} ${y})">${words(x + 14, y + 6, 'ね', 24, '#2f6fde')}</g>` + `<g transform="rotate(14 ${x + 42} ${y})">${words(x + 40, y + 7, 'ん', 22, '#3f8a6f')}</g>`);
  put(line(`M${x + 62} ${y + 4}L${x + 74} ${y - 112}M${x + 80} ${y + 4}L${x + 90} ${y - 110}M${x + 64} ${y - 14}h17M${x + 66} ${y - 36}h17M${x + 69} ${y - 58}h16M${x + 71} ${y - 80}h16`, WOOD, 4));
  lights.push(rect(x - 60, y - 126, 54, 46, GLOW, 4) + words(x - 33, y - 91, '看', 34, INK) + rect(x - 48, y - 46, 32, 46, GLOW, 1));
}
/** 部長のスタンプ: 大きなゴム印。押したあとが1つ、氷の上に。持ち手がこうらから生えている。 */
function stamp(x: number, y: number) {
  put(path(`M${x - 74} ${y - 14}q2-62 60-62t60 62Z`, '#8a5a34') + path(`M${x - 32} ${y - 66}h36l11 18-29 15-29-15Z`, '#c98d4f') + rect(x - 82, y - 20, 136, 12, BOOT, 6) + rect(x - 60, y - 9, 22, 12, '#7f9a4a', 3) + rect(x + 14, y - 9, 22, 12, '#7f9a4a', 3));
  put(path(`M${x + 46} ${y - 20}q12-2 12-18 4-18 22-16 14 4 12 18-6 18-36 24Z`, '#a9b665') + circ(x + 78, y - 38, 2.8, INK));
  put(path(`M${x - 26} ${y - 74}q6-16-2-26-8-26 14-26t14 26q-8 10-2 26Z`, RED) + line(`M${x - 22} ${y - 112}q2-8 8-9`, '#ffb3a6', 3.5));
  put(`<g transform="translate(${x + 56} ${y + 12}) scale(.24)" fill="${RED}"><path d="M-74 0q2-62 60-62t60 62Z"/><path d="M50-6q12-2 12-18 4-18 22-16 14 4 12 18-6 18-36 24ZM-60 4h22v12h-22ZM14 4h22v12H14Z"/></g>`);
  lights.push(circ(x - 14, y - 104, 8, '#ffd45c88'));
}

/** ピントが合うと動く: 三脚に乗った大きなカメラ。レンズの中に月。フラッシュの上でとり1羽が、じっとしている。 */
function camera(x: number, y: number) {
  put(line(`M${x - 26} ${y - 46}L${x - 52} ${y}M${x + 26} ${y - 46}L${x + 52} ${y}M${x} ${y - 46}V${y + 4}`, '#4a3a3e', 7) + rect(x - 34, y - 52, 68, 9, '#4a3a3e', 3));
  put(rect(x - 70, y - 126, 140, 76, '#26282d', 9) + rect(x - 70, y - 126, 140, 17, '#c9ced6', 7) + rect(x - 28, y - 142, 56, 20, '#c9ced6', 5) + rect(x - 60, y - 134, 24, 10, RED, 3) + rect(x + 40, y - 120, 20, 7, BOOT, 2));
  put(circ(x, y - 82, 35, '#c9ced6') + circ(x, y - 82, 29, '#14161a') + circ(x, y - 82, 22, '#2b3f6b') + circ(x + 6, y - 87, 9, '#fff4d2') + line(`M${x - 14} ${y - 92}q4-8 12-9`, '#8fb1dd', 3));
  put(rect(x - 64, y - 98, 24, 8, '#ff5a2a', 2) + `<ellipse cx="${x + 2}" cy="${y - 149}" rx="11" ry="8" fill="#ffffff"/>` + circ(x + 11, y - 155, 5.500, '#ffffff') + path(`M${x + 16} ${y - 156}l7 2-7 2Z`, BOOT) + circ(x + 12, y - 156, 1.300, INK));
  lights.push(circ(x + 6, y - 87, 9, GLOW) + rect(x + 40, y - 120, 20, 7, GLOW, 2));
}
/** 手のひらに乗る写真の撮り方: 氷からのびた手に、小さな家が乗っている。 */
function tenohira(x: number, y: number) {
  put(path(`M${x - 24} ${y + 4}q-2-34-6-46h52q-6 14-4 46Z`, '#f2c14b') + path(`M${x - 22} ${y - 42}q-4-22-24-34q-12-10-2-15q12-3 30 6h34q20-9 31-6q10 5-2 15q-21 12-25 34Z`, '#f3bf98') + line(`M${x - 40} ${y - 88}q-14-6-20-1M${x + 40} ${y - 88}q15-8 21-3M${x + 32} ${y - 90}q14-12 21-9`, '#f3bf98', 9));
  put(rect(x - 24, y - 122, 48, 34, '#ffffff', 2));
  gable(x, y - 122, 62, 20, RED);
  put(rect(x - 7, y - 108, 14, 20, WOOD, 1) + rect(x - 20, y - 112, 9, 9, '#7f9db0', 1) + rect(x + 11, y - 112, 9, 9, '#7f9db0', 1));
  put(line(`M${x - 26} ${y - 44}h54`, '#d79a2c', 6));
  lights.push(rect(x - 20, y - 112, 9, 9, GLOW, 1) + rect(x + 11, y - 112, 9, 9, GLOW, 1));
}

/** 1杯めはうすい: 急須の形の家。口から、うすいお茶が湯のみへ。横手が、ひさし。 */
function kyusu(x: number, y: number) {
  put(line(`M${x - 66} ${y - 62}Q${x - 72} ${y - 44} ${x - 72} ${y - 26}`, '#dfe08a', 6) + path(`M${x - 86} ${y - 28}h28l-4 26q0 4-5 4h-10q-5 0-5-4Z`, '#ffffff') + path(`M${x - 84} ${y - 16}h24l-2 14q0 4-5 4h-10q-5 0-5-4Z`, '#dfe08a'));
  put(path(`M${x - 34} ${y - 66}Q${x - 58} ${y - 62} ${x - 72} ${y - 76}L${x - 70} ${y - 60}Q${x - 54} ${y - 34} ${x - 34} ${y - 34}Z`, '#c4502d') + rect(x + 46, y - 72, 42, 14, '#8f3418', 7));
  put(`<ellipse cx="${x + 8}" cy="${y - 48}" rx="54" ry="48" fill="#c4502d"/>` + path(`M${x + 8} ${y - 96}a54 48 0 0 1 0 96q36-44 0-96Z`, '#a53c1e') + `<ellipse cx="${x + 8}" cy="${y - 92}" rx="32" ry="8" fill="#8f3418"/>` + circ(x + 8, y - 104, 7, '#8f3418') + `<ellipse cx="${x + 6}" cy="${y - 97}" rx="22" ry="4" fill="${SNOW}"/>`);
  put(rect(x - 4, y - 40, 24, 40, '#5e2412', 12) + circ(x + 14, y - 20, 2, BOOT) + circ(x - 22, y - 54, 10, '#5e2412') + circ(x + 38, y - 54, 10, '#5e2412'));
  lights.push(circ(x - 22, y - 54, 8, GLOW) + circ(x + 38, y - 54, 8, GLOW));
}
/** 冷蔵庫の国境線: ドアのあいた冷蔵庫。まん中に黄色いテープ、左はきちんと、右はごちゃごちゃ。 */
function reizouko(x: number, y: number) {
  put(rect(x - 40, y - 128, 80, 128, '#dfe6ea', 6) + rect(x - 33, y - 121, 66, 112, '#ffffff', 3) + path(`M${x + 40} ${y - 126}l38 10v112l-38 6Z`, '#c3ced4') + line(`M${x + 48} ${y - 74}l24 4M${x + 48} ${y - 40}l24 2`, '#ffffff', 5));
  put(rect(x - 33, y - 86, 66, 3, '#9fb4bd') + rect(x - 33, y - 49, 66, 3, '#9fb4bd'));
  put([0, 1, 2].map((k) => rect(x - 28, y - 58 - k * 9, 22, 8, ['#2f56a6', '#6d8fcf', '#2f56a6'][k]!, 1)).join('') + rect(x - 28, y - 34, 10, 24, '#2f74c8', 1) + rect(x - 16, y - 34, 10, 24, '#2f74c8', 1) + rect(x - 28, y - 98, 22, 12, '#7fa6a0', 1));
  put(circ(x + 10, y - 91, 5, '#f08a1c') + circ(x + 20, y - 91, 5, '#f08a1c') + circ(x + 15, y - 100, 5, '#f08a1c') + rect(x + 8, y - 28, 8, 18, RED, 2) + rect(x + 18, y - 17, 14, 8, RED, 2) + rect(x + 8, y - 57, 20, 8, '#f2c230', 1));
  put(rect(x - 2, y - 121, 4, 112, BOOT) + rect(x - 40, y - 131, 80, 5, SNOW, 2));
  lights.push(rect(x - 33, y - 121, 66, 34, GLOW, 2));
}
/** 叱ると次はのびる？: 輪投げの台。1つだけ入って、あとは氷の上。先生の笛がかかっている。 */
function wanage(x: number, y: number) {
  put(path(`M${x - 58} ${y}l12-26h92l12 26Z`, WOOD) + path(`M${x - 46} ${y - 26}h92l4 8h-100Z`, '#a9764f'));
  for (const [a, h] of [[-32, 44], [0, 78], [32, 44]] as const) put(rect(x + a - 4, y - 26 - h, 8, h, a ? '#3b6ea8' : RED, 4));
  const ring = (a: number, b: number, c: string, rx = 17) => `<ellipse cx="${x + a}" cy="${y - b}" rx="${rx}" ry="${rx * 0.36}" fill="none" stroke="${c}" stroke-width="5"/>`;
  put(ring(32, 34, BOOT) + ring(-70, 5, BOOT, 15) + ring(68, 10, RED, 15) + ring(-20, 118, RED) + line(`M${x - 48} ${y - 108}q6-14 16-16M${x - 50} ${y - 118}q4-10 12-14`, '#ffffff', 3));
  put(rect(x + 52, y - 112, 5, 112, '#6b4a35') + rect(x + 34, y - 116, 42, 28, '#ffffff', 3) + words(x + 55, y - 97, '10本', 14, INK));
  lights.push(rect(x + 34, y - 116, 42, 28, GLOW, 3));
}

export function drawRyuhyo() {
  land(rect(-720, 0, 2880, 560, SEA) + icewater(-720, 2160, 'wide', 0, 548));
  // Dark water in the cracks: leads that open between the floes.
  put(path('M232 112L246 150 236 186 252 232 240 270 228 228 222 190 236 152ZM474 140L490 176 478 214 492 262 468 222 470 190 462 170ZM958 108L972 152 962 190 978 240 956 210 950 180 964 150ZM1196 130L1212 172 1200 208 1216 258 1192 220 1188 192 1198 168Z', DEEP));
  put(path('M226 384L250 420 238 452 254 500 242 532 232 496 224 456 236 424ZM470 396L486 438 476 470 494 520 466 476 464 446ZM712 130L696 170 708 200 690 250 712 216 718 180ZM950 392L972 430 958 462 976 514 950 476 944 444ZM1190 386L1212 424 1202 456 1214 506 1192 470 1184 438Z', DEEP));
  put(path('M24 286L96 276 150 290 232 280 300 296 214 290 150 302 94 288ZM600 300L668 284 700 292 718 280 690 304 662 298ZM730 372L800 360 852 374 930 362 884 380 848 386 796 370ZM1300 292L1352 280 1432 290 1360 292 1330 302Z', DEEP));
  put(line([[60, 330], [330, 300], [610, 362], [772, 300], [1030, 352], [1352, 340], [262, 90], [520, 72], [880, 88], [1240, 70], [330, 530], [1050, 524]].map(([x, y]) => `M${x} ${y}q9-8 18 0t18 0`).join(''), '#c5e4ea', 3));
  for (const [x, y, w, lean] of [[222, 66, 24, 3], [318, 52, 18, -2], [640, 76, 36, -4], [1010, 54, 22, 2], [1356, 80, 30, 4], [70, 356, 24, -3], [180, 312, 14, 2], [186, 372, 32, 4], [676, 346, 18, -2], [772, 330, 30, 3], [1046, 300, 20, 3], [1392, 372, 26, -3], [244, 318, 10, 1], [714, 392, 9, 0]] as const) bit(x, y, w, lean);
  guma(498, 330);
  boot(914, 326);
  fune(1220, 334);
  FLOES.forEach((f, i) => {
    floe(122 + [0, 240, 478, 720, 960, 1198][i]!, 196, f);
    floe(122 + [0, 240, 478, 720, 960, 1198][i]!, 456, FLOES[(i + 3) % 6]!);
  });
  for (const [x, y, what] of FREE) EMPTY[what](x, y);
  at('game:kami-no-kaze');
  yashiro(122, 196);
  at('page:lab/ichimoji/');
  hikidashi(362, 196);
  at('game:pinto-ga-au-to');
  camera(122, 456);
  at('page:tools/tenohira/');
  tenohira(362, 456);
  at('page:radio/ongakukai/');
  kouminkan(600, 456);
  at('game:ichihaime');
  kyusu(842, 456);
  at('story:reizouko-no-kokkyou');
  reizouko(1082, 456);
  at('page:lab/shikaru/');
  wanage(1320, 456);
  at('game:sumimasen');
  rouka(600, 196);
  at('story:zenkai-no-gijiroku');
  gaitou(842, 196);
  at('page:gallery/kanban/');
  kanbanya(1082, 196);
  at('page:tools/stamp/');
  stamp(1320, 196);
  at();
}
