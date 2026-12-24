/**
 * 地球のうらがわ, the last district of 町の地図: under the bottom of the sea there is rock, fire, rock again, and then the
 * town on the other side, upside down. It is day there while it is night here, and summer while it is winter
 * (`data-ura` and machi-ura.css). The land is `underside`, called from machi-ground.ts.
 *
 * A house is drawn standing up, like any other, inside `hung(x, y, draw)` with its foot at (x, y); on the map it hangs from the
 * ground by its foot, `LIFT` above the place, so its name stands under the roof. So nothing may be taller than about 100.
 * To move somebody in: take a spot out of `FREE`, draw the house after `at(...)`, add the place in machi.ts.
 */
import type { Shape } from './machi-ground';
import { GLOW, INK, at, circ, hung, light, lights, line, off, pane, path, put, rect, words } from './machi-pen';

type Empty = 'hammock' | 'tent' | 'parasol';
export const FREE: readonly (readonly [number, number, Empty])[] = [
];

const GRASS = '#a8d07c';
const FIELD = '#93c169';
const FAR = '#8bbf97';
const SKY = '#b3e0f0';
const HIGH_SKY = '#8fcdea';
const SOIL = '#8a6146';
const ROCK = '#4d5a66';
const PATH = '#f3e8cc';
const SKIN = ['#e4b48c', '#a8704c', '#f0c8a0'] as const;

/** Where the two rows of houses have their ground, in the district's picture. */
const FLOOR = 124;
const CREST = 348;
/** The hole somebody dug right through. */
const HOLE = 242;

const oval = (x: number, y: number, rx: number, ry: number, f: string) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${f}"/>`;
/** An edge that goes up and down a little, from left to right. */
const wavy = (x0: number, x1: number, y: number, step: number, up: number) => `M${x0} ${y}q${step / 2} ${-up} ${step} 0${`t${step} 0`.repeat(Math.ceil((x1 - x0) / step) - 1)}`;

/** The land and the sky, `top` being where the district begins. On a phone the right half hangs under the left one, from a hill farther off. */
export function underside(shape: Shape, w: number, top: number, th: number): string {
  const [a, b] = [-80, w + 80];
  const to = (y: number) => `V${top + y}H${a}Z`;
  const layer = (from: number, end: number, f: string, step = 160, up = 8) => path(wavy(a, b, top + from, step, up) + to(end), f);
  const end = shape === 'wide' ? th : th * 2;
  const last = shape === 'wide' ? 0 : th;
  const out: string[] = [rect(a, top, b - a, end, HIGH_SKY)];
  // From the far side of the sky to the near side of the ground: each lies over the one before.
  const down = (y: number, f: string, step: number, up: number) => path(`${wavy(a, b, top + y, step, up)}V${top}H${a}Z`, f);
  out.push(down(last + 470, SKY, 360, 14));
  if (shape === 'tall') out.push(down(last + CREST, FAR, 240, 9), rect(a, top + last + FLOOR - 14, b - a, 14, PATH));
  const crest = (y: number, f: string) => {
    for (let x = a + 30; x < b; x += 120) out.push(line(`M${x} ${top + y - 150}q34 60 10 128`, f, 5));
  };
  if (shape === 'tall') crest(last + CREST, '#7bb089');
  out.push(down(CREST, GRASS, 240, 9));
  crest(CREST, FIELD);
  // The ground under their feet, and all that is over it: soil, rock, fire, the middle, fire, rock and the floor of the sea.
  out.push(down(FLOOR + 1, PATH, 240, 0), rect(a, top + 104, b - a, 7, '#7fae55'));
  out.push(layer(-14, 106, ROCK, 120, 9), layer(18, 106, '#6b4a42', 200, 8), layer(34, 106, '#c2532e', 170, 7), layer(43, 106, '#f08a2c', 150, 6), layer(51, 106, '#ffd21e', 190, 4), layer(61, 106, '#f08a2c', 170, 6), layer(70, 106, '#c2532e', 200, 7), layer(80, 106, '#6b4a42', 150, 6), layer(92, 106, SOIL, 130, 4));
  // The hole, dug from the bottom of the sea. What falls in from either side stays in the middle.
  out.push(path(`M${HOLE - 25} ${top - 16}q-7 40 1 68t-3 74h54q-6-36 0-72t-1-70Z`, '#2a2c36') + line(`M${HOLE - 25} ${top - 14}q-7 40 1 68t-3 72M${HOLE + 26} ${top - 14}q-6 32 1 68t0 72`, '#d9a05a', 3));
  const boot = (x: number, y: number, turn: number) => `<g transform="translate(${x} ${top + y}) rotate(${turn})">${path('M-7-14H6V2Q6 10-2 10H-15Q-17 3-7 1Z', '#ffd21e') + rect(-8, -15, 15, 5, '#e0a800', 2) + rect(-15, 8, 20, 4, '#b98500', 2)}</g>`;
  out.push(boot(HOLE - 6, 40, -28) + boot(HOLE + 11, 58, 140) + boot(HOLE - 8, 74, 60));
  // Sun and clouds, down there.
  const cloud = (x: number, y: number, s: number) => path(`M${x - 40 * s} ${y}q-14 0-14 ${12 * s}t14 ${12 * s}h${76 * s}q16 0 16 ${-13 * s}t${-20 * s} ${-12 * s}q${-6 * s} ${-14 * s} ${-26 * s} ${-13 * s}t${-24 * s} ${12 * s}q${-8 * s} ${-5 * s} ${-22 * s} ${2 * s}Z`, '#ffffff');
  const sky = shape === 'wide' ? 720 : 0;
  out.push(`<g data-ura-sun="">${circ(sky + 480, top + last + 508, 38, '#ffe88a') + circ(sky + 480, top + last + 508, 25, '#ffc21a')}</g>`);
  out.push(cloud(sky + 250, top + last + 505, 1) + cloud(sky + 660, top + last + 520, 0.8));
  if (shape === 'wide') out.push(cloud(236, top + 512, 0.9) + cloud(690, top + 500, 1.1));
  return out.join('');
}

/* ---------- what stands there, each drawn the right way up ---------- */

function ki(x: number, y: number, s: number, f = '#5f9f4f') {
  put(rect(x - 3 * s, y - 20 * s, 6 * s, 20 * s, '#7a5b41') + circ(x, y - 38 * s, 21 * s, f) + circ(x - 9 * s, y - 45 * s, 8 * s, '#ffffff2e'));
}
function palm(x: number, y: number, h: number) {
  put(line(`M${x} ${y}q${h * 0.16} ${-h * 0.5} ${h * 0.04} ${-h}`, '#94694a', 7));
  const [px, py] = [x + h * 0.04, y - h];
  for (const [dx, dy] of [[-34, 10], [-26, -12], [2, -20], [28, -10], [34, 12]] as const) put(path(`M${px} ${py}q${dx * 0.5} ${dy - 14} ${dx} ${dy + 8}q${-dx * 0.4} ${-9} ${-dx} ${-dy - 8}Z`, '#3f8f57'));
  put(circ(px - 4, py + 5, 4.5, '#7a4a2a') + circ(px + 5, py + 6, 4.5, '#7a4a2a'));
}
/** Somebody in summer clothes; `arm`: waving. */
function person(x: number, y: number, shirt: string, skin: string, hat = '', arm = false) {
  put(line(`M${x - 4} ${y}v-13M${x + 4} ${y}v-13`, skin, 5) + rect(x - 8, y - 19, 16, 9, '#3f5f7a', 2) + rect(x - 9, y - 37, 18, 20, shirt, 5));
  put(line(arm ? `M${x + 8} ${y - 33}l11-13M${x - 8} ${y - 33}l-5 13` : `M${x + 8} ${y - 33}l5 13M${x - 8} ${y - 33}l-5 13`, skin, 4.5) + circ(x, y - 45, 8, skin) + path(`M${x - 8} ${y - 46}a8 8 0 0 1 16 0q-8-5-16 0Z`, INK));
  if (hat) put(oval(x, y - 50, 14, 3.5, hat) + path(`M${x - 8} ${y - 50}q0-9 8-9t8 9Z`, hat));
}
const free = (x: number, y: number) => put(line(`M${x} ${y}v-20`, '#7a5b41', 5) + rect(x - 23, y - 44, 46, 25, '#fffaf0', 3) + words(x, y - 26, '空き', 16, INK));

const EMPTY: Record<Empty, (x: number, y: number) => void> = {
  hammock(x, y) {
    palm(x - 58, y, 82);
    palm(x + 56, y, 74);
    put(path(`M${x - 50} ${y - 48}Q${x} ${y - 6} ${x + 54} ${y - 46}Q${x} ${y - 24} ${x - 50} ${y - 48}Z`, '#e8553d') + line(`M${x - 36} ${y - 38}Q${x} ${y - 14} ${x + 40} ${y - 36}`, '#ffe9a5', 3));
    free(x + 4, y - 38);
  },
  tent(x, y) {
    put(path(`M${x - 70} ${y}L${x - 8} ${y - 82}L${x + 66} ${y}Z`, '#f2a23c') + path(`M${x - 70} ${y}L${x - 8} ${y - 82}L${x + 4} ${y}Z`, '#ffc765') + path(`M${x - 40} ${y}L${x - 10} ${y - 62}L${x - 6} ${y}Z`, '#5a3a2a') + line(`M${x - 8} ${y - 82}l-3-9M${x - 70} ${y}l-14 1M${x + 66} ${y}l14 1`, '#7a5b41', 4));
    free(x + 50, y);
  },
  parasol(x, y) {
    put(line(`M${x - 18} ${y}L${x - 8} ${y - 84}`, '#8a6a4a', 5) + path(`M${x - 72} ${y - 58}Q${x - 56} ${y - 100} ${x - 6} ${y - 96}T${x + 52} ${y - 46}Z`, '#ffffff'));
    put(path(`M${x - 48} ${y - 55}Q${x - 36} ${y - 92} ${x - 6} ${y - 96}Q${x - 14} ${y - 76} ${x - 22} ${y - 53}ZM${x + 4} ${y - 50}Q${x + 6} ${y - 82} ${x - 6} ${y - 96}Q${x + 26} ${y - 92} ${x + 30} ${y - 48}Z`, '#2f8fb8'));
    put(path(`M${x - 62} ${y - 6}l34-7 38 3 10 8q-40 5-82 0Z`, '#ffd21e') + line(`M${x - 54} ${y - 5}l58-1`, '#e8553d', 3));
    free(x + 50, y);
  },
};

/** 近道のトンネル: 町から町へ。標識は、わき道のほうが太い */
function michi(x: number, y: number) {
  put(path(`M${x - 84} ${y}Q${x - 80} ${y - 84} ${x - 4} ${y - 88}Q${x + 70} ${y - 84} ${x + 78} ${y}Z`, '#a08a78') + path(`M${x - 46} ${y}v-24q0-38 40-38t40 38v24Z`, '#2a2c36') + line(`M${x - 49} ${y}v-24q0-41 43-41t43 41v24`, '#d8cdbf', 7));
  put(line(`M${x - 6} ${y - 3}v-10M${x - 6} ${y - 22}v-9M${x - 6} ${y - 39}v-7`, '#ffffff', 4));
  lights.push(circ(x - 32, y - 52, 5, GLOW) + circ(x + 20, y - 52, 5, GLOW) + path(`M${x - 40} ${y}v-22q2-30 34-32t34 32v22Z`, '#ffd45c77'));
  put(line(`M${x + 62} ${y}v-50`, '#5d6470', 5) + rect(x + 34, y - 92, 58, 42, '#1f7a5a', 4) + line(`M${x + 50} ${y - 56}v-28`, '#ffffff', 4) + line(`M${x + 50} ${y - 62}q24-2 25-13v-7`, '#ffffff', 8) + path(`M${x + 66} ${y - 78}h18l-9-11Z`, '#ffffff'));
}
/** 売り上げの看板の店: 矢印は下がっている。町から見ると、上がっている */
function make(x: number, y: number) {
  put(rect(x - 54, y - 48, 108, 48, '#f6dcc0') + rect(x - 62, y - 100, 124, 54, '#ffffff', 4) + rect(x - 57, y - 95, 114, 44, '#22365a', 2));
  put(line(`M${x - 46} ${y - 88}l22 9 14-5 20 14 12-3 16 11`, '#ff6a4d', 6) + path(`M${x + 47} ${y - 53}l-15-1 9-13Z`, '#ff6a4d'));
  lights.push(line(`M${x - 46} ${y - 88}l22 9 14-5 20 14 12-3 16 11`, '#ff8a6d', 6) + rect(x - 57, y - 95, 114, 4, '#ffd45ccc'));
  for (let i = 0; i < 6; i++) put(rect(x - 60 + i * 20, y - 47, 20, 12, i % 2 ? '#ffffff' : '#d8452e'));
  put(rect(x + 14, y - 32, 26, 32, '#8a5a3c', 2));
  pane(x - 44, y - 30, 44, 20);
}
/** エレベーターの塔: 黄色い箱が行ったり来たり。上の階に、待っている人 */
function erebeta(x: number, y: number) {
  put(rect(x - 46, y - 92, 92, 92, '#ece6da') + rect(x - 50, y - 96, 100, 7, '#8a4a3a', 3) + rect(x - 14, y - 100, 28, 6, '#8a4a3a') + rect(x - 16, y - 89, 32, 89, '#2a2c36'));
  for (const d of [23, 46, 69]) put(rect(x - 46, y - d, 30, 3, '#b9ae9c') + rect(x + 16, y - d, 30, 3, '#b9ae9c'));
  put(line(`M${x} ${y - 89}v40`, '#c3c6d0', 2) + rect(x - 13, y - 49, 26, 25, '#ffd21e', 4) + line(`M${x} ${y - 45}v19`, INK, 2));
  lights.push(rect(x - 13, y - 49, 26, 25, '#ffe08a', 4));
  for (const d of [89, 66, 43]) pane(x - 39, y - d + 3, 17, 13);
  pane(x + 22, y - 40, 17, 13);
  put(rect(x - 40, y - 20, 17, 20, '#8a5a3c', 2));
  person(x + 33, y - 46, '#d8452e', SKIN[2]);
}
/** まん中だけの電車: 正面の顔と、窓に立っている人 */
function densha(x: number, y: number) {
  put(line(`M${x - 74} ${y - 3}h148`, '#6b6f78', 5) + line(`M${x - 60} ${y - 6}v6M${x - 30} ${y - 6}v6M${x} ${y - 6}v6M${x + 30} ${y - 6}v6M${x + 60} ${y - 6}v6`, '#7a5b41', 5));
  put(rect(x - 48, y - 92, 96, 84, '#c8402f', 13) + rect(x - 48, y - 38, 96, 9, '#f7f4ea') + rect(x - 26, y - 98, 52, 9, '#8d2c22', 3) + rect(x - 40, y - 14, 80, 8, '#3a3c47', 3));
  pane(x - 41, y - 80, 25, 34);
  pane(x + 16, y - 80, 25, 34);
  put(rect(x - 12, y - 84, 24, 72, '#a83425', 3));
  pane(x - 8, y - 78, 16, 28);
  put(circ(x - 32, y - 23, 6, '#fff3c4') + circ(x + 32, y - 23, 6, '#fff3c4'));
  // つり革と、にぎっている手
  put(line(`M${x - 29} ${y - 80}v9`, '#3a3c47', 2.4) + `<circle cx="${x - 29}" cy="${y - 67}" r="4" fill="none" stroke="#ffd21e" stroke-width="2.6"/>` + circ(x - 29, y - 62, 3, SKIN[0]) + line(`M${x - 29} ${y - 60}q-4 6-3 14`, '#2b2a33', 5));
  lights.push(circ(x - 32, y - 23, 6, '#fff3c4') + circ(x + 32, y - 23, 6, '#fff3c4'));
  put(line(`M${x + 66} ${y}v-58`, '#7a5b41', 4) + rect(x + 52, y - 66, 28, 28, '#ffffff', 14) + rect(x + 57, y - 61, 18, 18, '#ffd21e', 9));
}
/** 冷蔵庫の郵便局: 夏なので、返事は冷やしておく */
function tsumetaku(x: number, y: number) {
  put(rect(x - 42, y - 100, 84, 97, '#dfeef2', 9) + rect(x - 34, y - 4, 14, 5, INK) + rect(x + 20, y - 4, 14, 5, INK) + line(`M${x - 42} ${y - 64}h84`, '#9fb9c4', 4) + rect(x - 33, y - 90, 6, 18, '#7f97a3', 3) + rect(x - 33, y - 56, 6, 24, '#7f97a3', 3));
  put(rect(x - 12, y - 90, 40, 18, '#d8452e', 3) + rect(x - 6, y - 84, 28, 5, '#5a1c14', 2));
  put(rect(x - 8, y - 52, 34, 24, '#ffffff', 2) + line(`M${x - 7} ${y - 51}l16 13 16-13`, '#9fb9c4', 3) + line(`M${x + 9} ${y - 25}v18M${x + 1} ${y - 20}l16 9M${x + 17} ${y - 20}l-16 9`, '#4a9fc9', 3.5));
  light(x - 6, y - 84, 28, 5);
  lights.push(rect(x - 42, y - 66, 84, 4, '#e8fbff'));
  person(x + 68, y, '#ffffff', SKIN[1], '#e0b45c');
}
/** ろうそくの集会所: ケーキの形。同じ帽子の2人が、入口で顔を見あわせている */
function tanjobi(x: number, y: number) {
  put(rect(x - 62, y - 46, 124, 46, '#f3b9b0', 5) + path(`M${x - 64} ${y - 48}h128v14q-10 12-21 0-11 14-22 0-10 10-21 0-11 14-22 0-10 10-21 0-10 12-21 0Z`, '#ffffff') + rect(x - 40, y - 72, 80, 26, '#f7dfa8', 4) + path(`M${x - 42} ${y - 74}h84v9q-10 10-21 0-10 10-21 0-11 10-21 0-10 10-21 0Z`, '#ffffff'));
  for (const d of [-22, 22]) {
    put(rect(x + d - 4, y - 91, 8, 18, d < 0 ? '#2f8fb8' : '#e8553d', 2) + path(`M${x + d} ${y - 105}q8 9 0 15-8-6 0-15Z`, '#f2a23c'));
    lights.push(path(`M${x + d} ${y - 105}q8 9 0 15-8-6 0-15Z`, '#ffe08a') + circ(x + d, y - 97, 13, '#ffd45c55'));
  }
  put(rect(x - 14, y - 32, 28, 32, '#8a4a3a', 3));
  light(x - 10, y - 28, 20, 14);
  for (const d of [-34, 34]) { person(x + d, y, '#ffd21e', SKIN[2]); put(path(`M${x + d - 7} ${y - 51}l7-16 7 16Z`, '#1f7a5a')); }
}
/** キリ番の塔: 数字の車が、あと1つでそろう */
function kiriban(x: number, y: number) {
  put(rect(x - 34, y - 72, 68, 72, '#e9e2d0') + path(`M${x - 42} ${y - 70}L${x} ${y - 102}L${x + 42} ${y - 70}Z`, '#6b3f8a') + rect(x - 60, y - 62, 120, 34, INK, 5));
  [...'9999'].forEach((c, i) => put(rect(x - 54 + i * 27.5, y - 57, 25, 24, '#fffaf0', 2) + words(x - 41.5 + i * 27.5, y - 38, c, 20, i === 3 ? '#d8452e' : INK)));
  lights.push(rect(x - 60, y - 62, 120, 4, GLOW, 2));
  put(rect(x - 11, y - 24, 22, 24, '#8a5a3c', 2));
  light(x - 7, y - 20, 14, 10);
}
/** うらがわのバス停: 長く待って、来るときは3台いっしょ */
function bus(x: number, y: number) {
  const one = (dx: number, f: string) => rect(x + dx, y - 42, 58, 35, f, 6) + rect(x + dx + 6, y - 36, 30, 13, '#cdeaf4', 2) + rect(x + dx + 40, y - 36, 12, 13, '#cdeaf4', 2) + circ(x + dx + 13, y - 7, 7, INK) + circ(x + dx + 45, y - 7, 7, INK);
  put(one(30, '#d8452e') + one(-2, '#ff8f3d') + one(-34, '#ffd21e'));
  lights.push(rect(x - 28, y - 36, 30, 13, GLOW, 2) + rect(x + 6, y - 36, 12, 13, GLOW, 2) + circ(x - 34, y - 14, 4, '#fff3b0'));
  put(line(`M${x - 58} ${y}v-72`, '#5d6470', 5) + circ(x - 58, y - 82, 17, '#2f6fd8') + circ(x - 58, y - 82, 12, '#ffffff') + words(x - 58, y - 77, 'BUS', 11, INK) + rect(x - 73, y - 60, 30, 26, '#ffffff', 2) + line(`M${x - 68} ${y - 54}h20M${x - 68} ${y - 48}h20M${x - 68} ${y - 42}h12`, '#9aa0ab', 2));
  person(x - 82, y, '#2f8f86', SKIN[0], '#e0b45c');
}

/** 平屋: 西がわは、あとから足した部屋。裏の戸の外に、あかりが1つ */
function hiraya(x: number, y: number) {
  put(rect(x - 30, y - 42, 96, 42, '#f4ead2') + path(`M${x - 40} ${y - 40}L${x - 20} ${y - 72}h76L${x + 76} ${y - 40}Z`, '#17594f') + line(`M${x - 26} ${y - 62}h88M${x - 33} ${y - 51}h102`, '#0f463e', 2.5));
  put(rect(x - 78, y - 36, 48, 36, '#e3a73b') + path(`M${x - 86} ${y - 34}l8-17h48v17Z`, '#8a4a2a'));
  put(rect(x - 10, y - 32, 34, 18, '#7a5b41', 2) + rect(x + 40, y - 30, 17, 30, '#8a5a3c', 2) + rect(x - 70, y - 29, 14, 29, '#6b4326', 2));
  light(x - 7, y - 29, 28, 12);
  put(rect(x - 52, y - 40, 4, 8, INK));
  lights.push(circ(x - 50, y - 29, 5, '#ffe08a') + circ(x - 50, y - 29, 15, '#ffd45c44'));
}

/** カメの背中の町: 甲羅の上に、わらの家、瓦の家、ビル */
function kame(x: number, y: number) {
  put(rect(x - 52, y - 16, 20, 16, '#d5b06a', 5) + rect(x + 26, y - 16, 20, 16, '#d5b06a', 5) + path(`M${x + 48} ${y - 14}q20-2 16-24q2-14 16-13q14 1 12 14q-2 9-14 8q-2 20-24 22Z`, '#d5b06a') + circ(x + 82, y - 41, 2.4, INK));
  put(path(`M${x - 66} ${y - 12}C${x - 60} ${y - 62} ${x + 50} ${y - 62} ${x + 56} ${y - 12}Z`, '#2f6b4a') + line(`M${x - 28} ${y - 46}l-10 34M${x + 18} ${y - 46}l10 34M${x - 5} ${y - 49}v37`, '#e3b24a', 2.5) + rect(x - 70, y - 16, 130, 9, '#e3b24a', 4));
  put(path(`M${x - 48} ${y - 38}l13-26 13 24Z`, '#c79b52') + rect(x - 18, y - 64, 26, 16, '#fff7e4') + path(`M${x - 23} ${y - 62}l7-13h24l6 13Z`, '#27589b') + rect(x + 16, y - 94, 22, 50, '#fff7e4', 1));
  light(x - 11, y - 59, 11, 9);
  for (const d of [88, 76, 64]) lights.push(rect(x + 20, y - d, 5, 7, GLOW) + rect(x + 29, y - d, 5, 7, GLOW));
  put([88, 76, 64].map((d) => rect(x + 20, y - d, 5, 7, '#6f97a8') + rect(x + 29, y - d, 5, 7, '#6f97a8')).join(''));
}
/** 喫茶店: 屋根の上のカップに、赤えんぴつが1本。窓ぎわに、ならんだいす */
function kissa(x: number, y: number) {
  put(rect(x - 62, y - 50, 116, 50, '#8fa3a0') + rect(x - 68, y - 56, 128, 9, '#4a3a31', 3) + path(`M${x - 58} ${y - 44}h72v9h-72Z`, '#c4271f') + rect(x + 26, y - 36, 20, 36, '#4a3a31', 2));
  put(rect(x - 6, y - 97, 6, 26, '#c4271f') + path(`M${x - 24} ${y - 80}h40q0 24-14 24h-12q-14 0-14-24Z`, '#fbf8f0') + line(`M${x + 16} ${y - 76}q13 0 7 10-4 5-11 3`, '#fbf8f0', 4));
  light(x - 54, y - 32, 64, 18);
  put(rect(x - 44, y - 14, 5, 14, INK) + rect(x - 51, y - 16, 19, 4, INK) + rect(x - 14, y - 14, 5, 14, INK) + rect(x - 21, y - 16, 19, 4, INK));
}

/** 2階だての家と電話ボックス: 電線が、8の字にたるんでいる */
function denwa(x: number, y: number) {
  put(rect(x - 74, y - 64, 72, 64, '#fbeeda') + path(`M${x - 84} ${y - 62}L${x - 38} ${y - 96}L${x + 8} ${y - 62}Z`, '#3a2350') + rect(x - 28, y - 26, 17, 26, '#8a5a3c', 2) + line(`M${x - 74} ${y - 33}h72`, '#d9c39f', 3));
  light(x - 64, y - 56, 18, 15);
  put(rect(x - 32, y - 56, 18, 15, '#9fb7c4', 2) + rect(x - 64, y - 26, 22, 16, '#9fb7c4', 2));
  put(rect(x + 38, y - 76, 40, 76, '#ff7a4d', 5) + rect(x + 44, y - 62, 28, 48, '#cdeaf4', 2) + rect(x + 52, y - 48, 12, 17, '#3a2350', 3) + words(x + 58, y - 65, '電話', 10, '#ffffff'));
  lights.push(rect(x + 44, y - 62, 28, 48, `${GLOW}88`, 2));
  put(line(`M${x - 2} ${y - 58}C${x + 24} ${y - 34} ${x + 36} ${y - 84} ${x + 20} ${y - 86}S${x + 14} ${y - 34} ${x + 38} ${y - 58}`, INK, 2.5));
}

function ushi(x: number, y: number) {
  put(rect(x - 24, y - 36, 48, 23, '#ffffff', 9) + path(`M${x - 14} ${y - 36}q12-2 16 6t-8 9-12-4ZM${x + 10} ${y - 36}q14 0 13 11t-10 3Z`, INK) + line(`M${x - 17} ${y}v-15M${x - 8} ${y}v-14M${x + 9} ${y}v-14M${x + 18} ${y}v-15`, '#f0ece2', 5));
  put(line(`M${x + 24} ${y - 32}q8 6 4 18`, '#ffffff', 3) + `<g transform="rotate(-28 ${x - 28} ${y - 22})">${rect(x - 41, y - 32, 20, 15, '#ffffff', 5) + rect(x - 44, y - 25, 9, 10, '#f0a99a', 4) + circ(x - 31, y - 27, 1.8, INK) + path(`M${x - 24} ${y - 32}l7-6 1 8Z`, INK)}</g>`);
}

export function drawUragawa() {
  // Between the houses. Trees first: houses stand before them.
  for (const [x, y, s] of [[30, 232, 0.9], [698, 232, 0.9], [1206, 232, 0.9], [1420, 232, 0.8], [26, 456, 0.8], [706, 456, 0.85], [742, 456, 0.75], [1416, 456, 0.9]] as const) hung(x, y, () => ki(x, y, s));
  for (const [x, y, what] of FREE) hung(x, y, () => EMPTY[what](x, y));
  const homes: [string, number, number, (x: number, y: number) => void][] = [
    ['page:lab/michi/', 122, 232, michi], ['page:lab/make-make/', 362, 232, make], ['page:tools/tsumetaku-mienai/', 842, 232, tsumetaku], ['page:lab/erebeta/', 600, 232, erebeta],
    ['page:lab/tanjobi/', 1320, 232, tanjobi], ['page:tools/kiriban/', 600, 456, kiriban], ['page:lab/bus/', 1082, 456, bus], ['game:oriru-eki', 842, 456, densha],
    ['story:rokujou-wo-hanbun', 362, 456, hiraya], ['uso:hachiji', 1082, 232, denwa],
    ['game:ippo-juunen', 122, 456, kame], ['story:chouji-no-naoshi', 1320, 456, kissa],
  ];
  for (const [ref, x, y, draw] of homes) {
    at(ref);
    hung(x, y, () => draw(x, y));
  }
  at();
  // Somebody looks into the hole; the sign says which way となり町 is: straight down.
  hung(284, 232, () => person(284, 232, '#e8553d', SKIN[0], '', true));
  hung(470, 232, () => put(line('M470 232v-46', '#7a5b41', 5) + rect(435, 160, 70, 27, '#fffaf0', 3) + words(470, 179, '↓となり町', 13, INK)));
  hung(242, 456, () => ushi(242, 456));
  hung(474, 456, () => person(474, 456, '#ffffff', SKIN[1], '#e8553d', true));
  hung(962, 232, () => ushi(962, 232));
  hung(1210, 456, () => person(1210, 456, '#6b3f8a', SKIN[1], '#e0b45c', true));
  // A kite flies towards their sky.
  put(line('M456 394q-26 36-10 58t-4 40', '#ffffff', 2) + path('M442 488l17 17-13 25-19-22Z', '#e8553d') + path('M442 488l4 42-19-22Z', '#ffd21e') + line('M446 530q8 5 2 11', '#e8553d', 3));
  // Their stars, with the cross of the south, and the moon lying on its other side.
  const star = (x: number, y: number, r: number) => path(`M${x} ${y - r}L${x + r * 0.28} ${y - r * 0.28}L${x + r} ${y}L${x + r * 0.28} ${y + r * 0.28}L${x} ${y + r}L${x - r * 0.28} ${y + r * 0.28}L${x - r} ${y}L${x - r * 0.28} ${y - r * 0.28}Z`, '#ffffff');
  lights.push([[966, 498, 7], [990, 530, 9], [948, 518, 6], [1006, 506, 7], [1262, 500, 4], [1376, 524, 5], [806, 520, 4], [1130, 526, 4]].map(([x, y, r]) => star(x!, y!, r!)).join('') +
    off('tall', [[60, 510, 5], [170, 532, 4], [300, 502, 4], [420, 528, 6], [560, 516, 4], [660, 534, 5]].map(([x, y, r]) => star(x!, y!, r!)).join('')) +
    path('M1184 494a24 24 0 1 0 34 32 28 28 0 0 1-34-32Z', '#fff3c4'));
}
