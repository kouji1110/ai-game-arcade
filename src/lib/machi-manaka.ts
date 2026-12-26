/**
 * 地球のまん中, between 地面の下 and 地球のうらがわ on 町の地図: a hollow in the earth with the hot core lying in it. Down is towards
 * the core for everybody, so the upper row stands on it and the lower row stands on its other side, head down (`hung`), as on
 * the far side of the earth. The hole that somebody dug passes through; whoever climbs down turns round in the middle and
 * climbs up, and the boots that fell in from both sides stay there. No road, no bus, no snow.
 * `FREE` holds spots waiting for a tenant: take one out, draw the house after `at(...)` (feet at y, inside x ± 88, at most 112
 * high above, 100 below), add the place in machi.ts (y 196 or 456).
 */
import type { Shape } from './machi-ground';
import { GLOW, INK, at, circ, hung, land, light, lights, line, pane, path, put, rect, words } from './machi-pen';

type Empty = 'neko' | 'tamago';
export const FREE: readonly (readonly [number, number, Empty])[] = [];

/** The two sides of the core: feet stand here. */
const TOP = 196;
const UNDER = 348;
const HOLE = 242;
const AIR = '#eda77a';
const AIR_HOT = '#f7c48b';
const EARTH = '#533f42';
const SKIN = ['#f0c8a0', '#a8704c', '#e4b48c'] as const;

const oval = (x: number, y: number, rx: number, ry: number, f: string) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${f}"/>`;
const wavy = (x0: number, x1: number, y: number, step: number, up: number) => `M${x0} ${y}q${step / 2} ${-up} ${step} 0${`t${step} 0`.repeat(Math.ceil((x1 - x0) / step) - 1)}`;
/** Left boots, like every one that turns up in this town. */
const boot = (x: number, y: number, turn: number, s = 1) => `<g transform="translate(${x} ${y}) rotate(${turn}) scale(${s})">${path('M-7-14H6V2Q6 10-2 10H-15Q-17 3-7 1Z', '#ffd21e') + rect(-8, -15, 15, 5, '#e0a800', 2) + rect(-15, 8, 20, 4, '#b98500', 2)}</g>`;

/** The hollow and the core in it, `top` being where the district begins. On a phone the core lies there twice, one half under the other. */
export function core(shape: Shape, w: number, top: number, th: number): string {
  const [a, b] = [-80, w + 80];
  const halves = shape === 'wide' ? [0] : [0, th];
  const end = th * halves.length;
  const out: string[] = [rect(a, top - 4, b - a, end + 8, EARTH)];
  for (const half of halves) {
    const y = top + half;
    // The air of the hollow, brighter the nearer it is to the core.
    const hollow = (g: number, f: string, step: number) => path(`${wavy(a, b, y + 26 + g, step, 13)}V${y + th - 26 - g}${`q${-step / 2} 13 ${-step} 0`}${`t${-step} 0`.repeat(Math.ceil((b - a) / step) - 1)}Z`, f);
    out.push(hollow(-11, '#7d4a3f', 180), hollow(0, '#d98a62', 180), hollow(26, AIR, 220), hollow(62, AIR_HOT, 260));
    // Stones hang from the ceiling and stand on the floor.
    for (let i = 0; i < Math.ceil((b - a) / 96); i++) {
      const x = a + 30 + i * 96 + ((i * 37) % 40);
      const long = 14 + ((i * 53) % 22);
      if (Math.abs(x - HOLE) < 60) continue;
      out.push(path(`M${x - 13} ${y + 14}h26l-9 ${long}q-3 9-7 0Z`, '#7d4a3f'), path(`M${x + 21} ${y + th - 14}h26l-11 ${-long}q-3-8-6 0Z`, '#7d4a3f'));
    }
    // The core: crust, embers, fire, and the white heart.
    const slab = (g: number, f: string, step: number, up: number) => path(`${wavy(a, b, y + TOP + g, step, up)}V${y + UNDER - g}${`q${-step / 2} ${up} ${-step} 0`}${`t${-step} 0`.repeat(Math.ceil((b - a) / step) - 1)}Z`, f);
    out.push(slab(0, '#5a3230', 240, 0), slab(9, '#96402c', 150, 5), slab(20, '#d8602c', 190, 7), slab(34, '#f59a2e', 170, 7), slab(50, '#ffc62e', 210, 6), slab(65, '#fff0a8', 160, 4));
    // Slow bubbles in it.
    for (const [x, dy, r] of [[60, 74, 9], [196, 50, 6], [320, 92, 7], [466, 66, 11], [560, 100, 6], [690, 58, 8], [772, 90, 9], [930, 62, 7], [1010, 96, 11], [1180, 56, 8], [1240, 88, 6], [1396, 72, 10]] as const)
      if (x < b) out.push(circ(x, y + TOP + dy, r, '#fff7cf') + circ(x, y + TOP + dy, r * 0.55, '#ffd84a'));
  }
  // The hole, from the rooms above to the other side of the earth.
  const [t0, t1] = [top - 6, top + end + 8];
  out.push(rect(HOLE - 26, t0, 52, t1 - t0, '#2a2c36') + line(`M${HOLE - 26} ${t0}V${t1}M${HOLE + 26} ${t0}V${t1}`, '#d9a05a', 4));
  const rungs = Math.floor((t1 - t0 - 20) / 20);
  out.push(line(`M${HOLE - 11} ${t0}V${t1}M${HOLE + 9} ${t0}V${t1}`, '#b98a55', 3.5) + line(Array.from({ length: rungs }, (_, i) => `M${HOLE - 11} ${t0 + 18 + i * 20}h20`).join(''), '#b98a55', 3));
  // Every boot that ever fell in, from both sides, has come to rest in the middle.
  const mid = top + (shape === 'wide' ? 272 : th);
  out.push(oval(HOLE, mid, 43, 50, '#d9a05a') + oval(HOLE, mid, 40, 47, '#2a2c36') + rect(HOLE - 24, mid - 52, 48, 104, '#2a2c36'));
  for (const [dx, dy, turn] of [[-16, -24, -8], [19, -12, 172], [-17, 16, 96], [16, 24, 24]] as const) out.push(boot(HOLE + dx, mid + dy, turn, 1.2));
  return out.join('');
}

function person(x: number, y: number, shirt: string, skin: string, hair = INK, arm = '') {
  put(line(`M${x - 4} ${y}v-14M${x + 4} ${y}v-14`, '#3a4152', 5.5) + rect(x - 9, y - 36, 18, 25, shirt, 6));
  put(line(arm || `M${x - 8} ${y - 31}l-5 13M${x + 8} ${y - 31}l5 13`, shirt, 5) + circ(x, y - 44, 8.5, skin) + path(`M${x - 9} ${y - 44}a9 9 0 0 1 18 0q-9-6-18 0Z`, hair));
}

/* ---------- empty, waiting for somebody ---------- */

const board = (x: number, y: number) => put(line(`M${x} ${y}v-18`, '#5b3a2a', 5) + rect(x - 23, y - 42, 46, 25, '#fffaf0', 3) + words(x, y - 24, '空き', 16, INK));
const steam = (x: number, y: number) => line(`M${x} ${y}q-7-8 0-16t0-14`, '#ffffff', 4);
const EMPTY: Record<Empty, (x: number, y: number) => void> = {
  /** A tub over the heat, ready at any hour. */
  yu(x, y) {
    put(rect(x - 62, y - 34, 92, 35, '#b98350', 5) + oval(x - 16, y - 34, 46, 9, '#8fc0d8') + line(`M${x - 62} ${y - 22}h92M${x - 62} ${y - 9}h92`, '#7a4a2a', 4) + steam(x - 34, y - 50) + steam(x - 8, y - 54) + circ(x + 8, y - 39, 7, '#ffd21e') + path(`M${x + 14} ${y - 40}l8-2-7 6Z`, '#f08a2c'));
    board(x + 60, y);
  },
  /** Every cat finds the warm place first. */
  neko(x, y) {
    for (const [dx, f, dark] of [[-54, '#2a2c36', '#ffffff'], [-8, '#f0a24a', '#b96a22'], [34, '#ffffff', '#c9a06c']] as const)
      put(oval(x + dx, y - 12, 23, 13, f) + circ(x + dx - 14, y - 19, 9, f) + path(`M${x + dx - 22} ${y - 24}l1-9 7 5ZM${x + dx - 12} ${y - 28}l7-6 1 9Z`, f) + line(`M${x + dx - 19} ${y - 18}h4M${x + dx - 12} ${y - 18}h4`, dark, 2) + line(`M${x + dx + 20} ${y - 8}q10-2 6-14`, f, 5));
    board(x + 72, y);
  },
  /** Eggs boil by themselves here. */
  tamago(x, y) {
    put(path(`M${x - 64} ${y + 1}V${y - 24}h88V${y + 1}Z`, '#5d6470') + line(`M${x - 72} ${y - 24}h104`, INK, 5));
    for (const [dx, r] of [[-50, -14], [-28, 10], [-6, -6], [14, 16]] as const) put(`<g transform="rotate(${r} ${x + dx} ${y - 34})">${oval(x + dx, y - 35, 10, 13, '#fffaf0')}</g>`);
    put(steam(x - 38, y - 58) + steam(x + 2, y - 56));
    board(x + 62, y);
  },
};

/* ---------- who lives here ---------- */

/** 干した大根は何kg？: 軒下に100kg。右へ行くほど、かわいて細い */
function daikon(x: number, y: number) {
  put(line(`M${x - 78} ${y}v-92M${x + 74} ${y}v-92`, '#7a4a2a', 7) + path(`M${x - 88} ${y - 90}L${x - 74} ${y - 110}H${x + 70}L${x + 86} ${y - 90}Z`, '#3a4152') + line(`M${x - 78} ${y - 78}h152`, '#c9a06c', 4));
  for (let i = 0; i < 6; i++) {
    const [dx, w, h] = [x - 60 + i * 24, 17 - i * 2.4, 50 - i * 3.4];
    put(line(`M${dx - 3} ${y - 72}l-6-8M${dx + 3} ${y - 72}l6-8M${dx} ${y - 72}v-9`, i < 3 ? '#5f9f4f' : '#a8a05a', 3.5));
    put(path(`M${dx - w / 2} ${y - 72}h${w}q${i > 3 ? 4 : 1} ${h * 0.6} ${-w / 2} ${h}q${-w / 2} ${-h * 0.4} ${-w / 2} ${-h}Z`, i < 3 ? '#ffffff' : ['#f6ecd0', '#ecd9ac', '#dcc083'][i - 3]!));
    if (i > 2) put(line(`M${dx - w / 3} ${y - 58}h${w * 0.6}M${dx - w / 4} ${y - 46}h${w * 0.5}`, '#c9a86a', 1.8));
  }
  put(rect(x + 40, y - 14, 30, 15, '#5d6470', 3) + rect(x + 34, y - 18, 42, 5, '#8b94a0', 2) + words(x + 55, y - 3, '?kg', 11, '#ffffff'));
  lights.push(circ(x - 78, y - 84, 6, GLOW));
}
/** その貼り紙、何m先から読める？: 店の戸より大きい貼り紙と、はなれて読む人 */
function harigami(x: number, y: number) {
  put(rect(x - 72, y - 88, 104, 89, '#2f7d83') + rect(x - 80, y - 98, 120, 12, INK, 3) + rect(x - 64, y - 80, 88, 74, '#fffaf0', 2));
  put(words(x - 20, y - 53, '休み', 32, INK) + line(`M${x - 50} ${y - 37}h60M${x - 46} ${y - 28}h52M${x - 42} ${y - 19}h44`, '#97999c', 3) + rect(x - 30, y - 84, 20, 7, '#e8553d99', 1));
  lights.push(rect(x - 64, y - 80, 88, 74, '#fff3c433', 2));
  person(x + 70, y, '#e8553d', SKIN[0], '#3a2f2a', `M${x + 62} ${y - 31}l-6-10M${x + 78} ${y - 31}l5 12`);
  put(line(`M${x + 40} ${y - 6}h16`, '#ffffff', 2.5, ' stroke-dasharray="4 5"'));
}
/** 合図のない拍手: 段の上の人が、みんな手を上げている */
function hakushu(x: number, y: number) {
  const shirts = ['#e8553d', '#4a7fb5', '#f2c14e', '#7a9e5f', '#8c3f8f', '#ffffff', '#2f7d83'];
  for (const [r, n] of [[2, 4], [1, 5], [0, 6]] as const) {
    const fy = y - r * 25;
    put(rect(x - 82 + r * 12, fy - 25, 164 - r * 24, 26, ['#8a4a3c', '#74403a', '#5f3536'][r]!, 2));
  }
  for (const [r, n] of [[3, 4], [2, 5], [1, 6]] as const)
    for (let i = 0; i < n; i++) {
      const [hx, hy] = [x + (i - (n - 1) / 2) * 26, y - r * 25];
      const f = shirts[(i * 3 + r) % 7]!;
      put(rect(hx - 7, hy - 14, 14, 15, f, 5) + circ(hx, hy - 20, 6.5, SKIN[(i + r) % 3]!) + path(`M${hx - 7} ${hy - 20}a7 7 0 0 1 14 0q-7-5-14 0Z`, i % 2 ? INK : '#6b4a2f') + line(`M${hx - 6} ${hy - 10}q-7-10 0-20M${hx + 6} ${hy - 10}q7-10 0-20`, f, 3.5) + circ(hx - 5, hy - 31, 3, SKIN[(i + r) % 3]!) + circ(hx + 5, hy - 31, 3, SKIN[(i + r) % 3]!));
    }
  lights.push(path(`M${x - 40} ${y - 112}h80l34 112H${x - 74}Z`, '#fff3c42e'));
}
/** 映画: 小さな映画館。看板のひさしと、客を1人待つカメ */
function eiga(x: number, y: number) {
  put(rect(x - 76, y - 84, 152, 85, '#8c2f3a') + path(`M${x - 46} ${y - 84}q46-42 92 0Z`, '#6d2430') + rect(x - 34, y - 106, 68, 24, INK, 3) + words(x, y - 88, '映画', 19, '#ffffff'));
  put(path(`M${x - 86} ${y - 62}h172l-10 17H${x - 76}Z`, '#fffaf0'));
  for (let i = 0; i < 9; i++) lights.push(circ(x - 72 + i * 18, y - 49, 3.4, GLOW));
  for (let i = 0; i < 9; i++) put(circ(x - 72 + i * 18, y - 49, 3.4, '#c9a34a'));
  put(rect(x - 20, y - 42, 40, 43, '#3a1c24', 2) + line(`M${x} ${y - 42}v42`, '#c9a34a', 2.5));
  lights.push(rect(x - 20, y - 42, 40, 42, '#ffcf7a66', 2));
  for (const [dx, f, g] of [[-62, '#22365a', '#ffd21e'], [34, '#2f7d83', '#f0c8a0']] as const) put(rect(x + dx, y - 40, 28, 34, '#fffaf0', 2) + rect(x + dx + 3, y - 37, 22, 28, f) + circ(x + dx + 14, y - 25, 7, g));
}
/** アルバム: カメラの形の写真館。レンズが窓 */
function album(x: number, y: number) {
  put(rect(x - 78, y - 76, 156, 77, '#3a4152', 10) + rect(x - 78, y - 48, 156, 30, '#22262f') + rect(x - 34, y - 96, 68, 24, '#3a4152', 6) + rect(x - 20, y - 91, 40, 13, '#fff3c4', 3) + rect(x - 68, y - 85, 24, 10, '#e8553d', 4));
  put(circ(x, y - 36, 33, '#c9ced6') + circ(x, y - 36, 26, '#14181f') + circ(x, y - 36, 17, '#3f6f96') + circ(x - 7, y - 43, 5, '#ffffff'));
  lights.push(rect(x - 20, y - 91, 40, 13, GLOW, 3) + circ(x, y - 36, 17, '#ffd45c55'));
  put(rect(x + 44, y - 30, 24, 31, '#8a5a3c', 2) + circ(x + 62, y - 14, 2, '#f1d9a0'));
  for (const [dx, r, f] of [[-64, -8, '#7fae55'], [-46, 9, '#f2c14e']] as const) put(`<g transform="rotate(${r} ${x + dx} ${y - 14})">${rect(x + dx - 9, y - 24, 18, 22, '#ffffff', 1) + rect(x + dx - 7, y - 22, 14, 13, f)}</g>`);
}
/** 直す前、直した後: 左の半分はまちがえたまま、右の半分は直してある1軒 */
function maeAto(x: number, y: number) {
  put(`<g transform="rotate(-9 ${x - 4} ${y})">${rect(x - 72, y - 66, 68, 67, '#d9a48a') + path(`M${x - 84} ${y - 64}L${x - 4} ${y - 104}v40Z`, '#8a4a3c') + rect(x - 60, y - 22, 26, 22, '#7f9db0', 2) + rect(x - 32, y - 60, 22, 34, '#5b3a2a', 2) + circ(x - 14, y - 42, 2, '#f1d9a0')}</g>`);
  put(rect(x + 2, y - 66, 68, 67, '#fff4e2') + path(`M${x + 2} ${y - 104}L${x + 82} ${y - 64}H${x + 2}Z`, '#e8553d') + rect(x + 40, y - 42, 22, 43, '#2f7d83', 2) + circ(x + 57, y - 20, 2, '#f1d9a0'));
  pane(x + 11, y - 52, 22, 20);
  put(line(`M${x - 1} ${y}v-112`, '#ffffff', 4, ' stroke-dasharray="8 7"'));
}
/** ラヴィの58年: 機関の家。3本の筒が、順に上がったり下がったりする */
function ravi(x: number, y: number) {
  put(rect(x - 74, y - 40, 116, 41, '#2f5f5b', 4) + rect(x - 82, y - 8, 132, 9, '#22403f', 3));
  for (const [i, h] of [22, 40, 30].entries()) put(rect(x - 64 + i * 36, y - 40 - h, 24, h + 2, '#c9ced6', 3) + rect(x - 68 + i * 36, y - 46 - h, 32, 9, '#e8553d', 3) + circ(x - 52 + i * 36, y - 24, 10, '#14181f') + line(`M${x - 52 + i * 36} ${y - 24}l${[7, -2, -6][i]} ${[-3, -8, 5][i]}`, '#ffd45c', 3));
  lights.push([0, 1, 2].map((i) => circ(x - 52 + i * 36, y - 24, 8, '#ffb13c88')).join(''));
  person(x + 68, y, '#4a7fb5', SKIN[1], '#ffffff', `M${x + 60} ${y - 31}l-9 4M${x + 76} ${y - 31}q10-4 2-13`);
}
/** ミンジュンの71年: 港のクレーンと、箱。箱の横に、数えた印 */
function minjun(x: number, y: number) {
  put(line(`M${x + 44} ${y}V${y - 92}M${x + 68} ${y}V${y - 92}M${x + 44} ${y - 20}l24-24-24-24 24-24`, '#e8553d', 4.5) + line(`M${x + 80} ${y - 92}H${x - 56}M${x - 34} ${y - 92}v20`, '#e8553d', 5) + rect(x + 46, y - 90, 22, 17, '#fffaf0', 2));
  for (const [dx, dy, f] of [[-78, 0, '#2f7d83'], [-26, 0, '#22365a'], [-60, 25, '#f2c14e']] as const) {
    put(rect(x + dx, y - dy - 25, 50, 25, f, 2) + line(`M${x + dx + 10} ${y - dy - 18}v11M${x + dx + 17} ${y - dy - 18}v11M${x + dx + 24} ${y - dy - 18}v11M${x + dx + 31} ${y - dy - 18}v11`, '#ffffff', 3) + (dx === -26 ? '' : line(`M${x + dx + 6} ${y - dy - 6}l30-13`, '#ffffff', 3)));
  }
  light(x + 49, y - 87, 16, 11);
}
/** いい送別会の作りかた: 駅前の店の支店。2階の窓に、花束と、ならんだ湯のみ */
function soubetsukai(x: number, y: number) {
  put(rect(x - 70, y - 86, 140, 87, '#7a4a2a') + path(`M${x - 84} ${y - 84}l12-14H${x + 72}l12 14Z`, '#3a4152') + rect(x - 78, y - 43, 156, 6, '#5b3a2a'));
  put(rect(x - 60, y - 78, 120, 32, '#ffe2a3', 2));
  lights.push(rect(x - 60, y - 78, 120, 32, '#ffd45c55', 2));
  for (const [dx, f, i] of [[-46, '#4a7fb5', 0], [-26, '#7a9e5f', 1], [26, '#8c3f8f', 2], [46, '#ffffff', 0]] as const) put(rect(x + dx - 7, y - 58, 14, 12, f, 4) + circ(x + dx, y - 64, 6, SKIN[i]) + path(`M${x + dx - 6.5} ${y - 64}a6.5 6.5 0 0 1 13 0q-6-4-13 0Z`, i ? INK : '#6b4a2f'));
  put(path(`M${x - 5} ${y - 46}l-6-16h22l-6 16Z`, '#ffffff') + circ(x - 7, y - 65, 6, '#e8553d') + circ(x + 7, y - 65, 6, '#f0a0b0') + circ(x, y - 69, 6, '#ffd21e'));
  put(rect(x - 34, y - 34, 68, 35, '#22365a') + line(`M${x - 11} ${y - 34}v24M${x + 12} ${y - 34}v24`, '#7a4a2a', 2.5) + words(x, y - 15, 'やぐら', 15, '#ffffff') + rect(x - 34, y - 9, 68, 10, '#ffe2a3'));
  for (const dx of [-54, 54]) put(oval(x + dx, y - 24, 9, 12, '#e8553d'));
  lights.push(oval(x - 54, y - 24, 9, 12, '#ff9a5c') + oval(x + 54, y - 24, 9, 12, '#ff9a5c'));
}

/** 図鑑「時間」: 1軒の家が、朝・夏の昼・雪の夜の3つに分かれていて、時計はどれもちがう時刻 */
function jikan(x: number, y: number) {
  const parts = [[-78, '#f2c7a0', '#d06a48', 0.5, -7], [-26, '#8fc7d6', '#3f4a57', -7, 3], [26, '#22305a', '#eef4f6', 6, 5]] as const;
  for (const [dx, wall, roof, hx, hy] of parts) {
    put(rect(x + dx, y - 62, 52, 63, wall) + path(`M${x + dx - (dx < -30 ? 8 : 0)} ${y - 60}L${x + dx + (dx < -30 ? 16 : 0)} ${y - 90}h${dx < -30 ? 36 : dx > 0 ? 36 : 52}L${x + dx + (dx > 0 ? 60 : 52)} ${y - 60}Z`, roof));
    put(circ(x + dx + 26, y - 40, 15, '#fffaf0') + line(`M${x + dx + 26} ${y - 40}l${hx} ${hy}M${x + dx + 26} ${y - 40}v-10`, INK, 3));
    lights.push(circ(x + dx + 26, y - 40, 15, '#ffe9a066'));
  }
  put(rect(x - 84, y - 8, 168, 9, '#8a5a3c', 2) + circ(x + 40, y - 78, 2, '#22305a'));
  put(oval(x - 52, y - 15, 11, 7, '#57525d') + circ(x - 61, y - 21, 6, '#57525d') + path(`M${x - 66} ${y - 24}v-7l5 4 5-4v7Z`, '#57525d'));
}

/** ジルソンの61年: 屋根が値段のように1段ずつ上がる競り場。段ごとにトラックが1台、いちばん上に木づち */
function gilson(x: number, y: number) {
  for (const [i, f] of ['#6d4a86', '#7c5696', '#8c63a8'].entries()) {
    const [dx, h] = [-78 + i * 52, 40 + i * 14];
    put(rect(x + dx, y - h, 52, h + 1, f) + rect(x + dx - 2, y - h - 5, 56, 6, '#ffc94d', 2));
    put(rect(x + dx + 6, y - h - 25, 27, 17, '#fffaf0', 2) + path(`M${x + dx + 33} ${y - h - 21}h7l5 7v6h-12Z`, '#e8553d') + circ(x + dx + 14, y - h - 8, 4, INK) + circ(x + dx + 37, y - h - 8, 4, INK));
  }
  put(rect(x - 14, y - 36, 28, 37, '#3a2436', 2)); pane(x - 66, y - 34, 22, 18); pane(x + 42, y - 52, 22, 22);
  put(`<g transform="rotate(-24 ${x + 52} ${y - 14})">${rect(x + 49, y - 22, 6, 26, '#d69a5c', 2) + rect(x + 38, y - 32, 28, 13, '#a9652f', 3)}</g>`);
  lights.push(rect(x - 14, y - 36, 28, 36, '#ffcf7a55', 2));
}

/** 川から帰ってきた自転車: 店の前が2つの大きな車輪。軒先に、かごのある自転車 */
function jitensha(x: number, y: number) {
  put(rect(x - 72, y - 74, 128, 75, '#cfe6d6') + path(`M${x - 84} ${y - 70}l14-24H${x + 54}l14 24Z`, '#17324d') + rect(x - 60, y - 90, 104, 18, '#fffaf0', 3) + words(x - 8, y - 76, '自転車', 14, '#17324d'));
  for (const dx of [-40, 26]) {
    put(circ(x + dx, y - 28, 27, '#17324d') + circ(x + dx, y - 28, 21, '#8fc7d6') + line(`M${x + dx - 21} ${y - 28}h42M${x + dx} ${y - 49}v42M${x + dx - 15} ${y - 43}l30 30M${x + dx + 15} ${y - 43}l-30 30`, '#ffffff', 2) + circ(x + dx, y - 28, 5, '#f0502a'));
    lights.push(circ(x + dx, y - 28, 21, '#ffd45c55'));
  }
  put(line(`M${x - 40} ${y - 28}l14-32H${x + 14}l12 32M${x + 14} ${y - 60}L${x - 8} ${y - 28}H${x - 40}M${x - 26} ${y - 60}l18 32M${x + 14} ${y - 60}l-3-9h9`, '#f0502a', 5));
  person(x + 76, y, '#22365a', SKIN[2], INK, `M${x + 68} ${y - 31}l-10 8M${x + 84} ${y - 31}l4 13`);
}

export function drawManaka() {
  land(rect(-720, 0, 2880, 560, EARTH));
  land(rect(-720, 40, 2880, 480, AIR_HOT) + rect(-720, TOP, 2880, UNDER - TOP, '#f59a2e'));
  for (const [x, y, what] of FREE) hung(x, y, () => EMPTY[what](x, y));
  const homes: [string, number, number, (x: number, y: number) => void][] = [
    ['page:lab/daikon/', 122, TOP, daikon], ['page:tools/harigami/', 362, TOP, harigami], ['page:lab/hakushu/', 600, TOP, hakushu],
    ['page:eiga/', 842, TOP, eiga], ['page:games/album/', 1082, TOP, album], ['page:log/mae-ato/', 1320, TOP, maeAto],
  ];
  for (const [ref, x, y, draw] of homes) {
    at(ref);
    draw(x, y);
  }
  for (const [ref, x, draw] of [['page:lives/ravi-menon/movie/', 122, ravi], ['page:lives/park-minjun/movie/', 362, minjun], ['story:ii-soubetsukai', 600, soubetsukai], ['page:zukan/jikan/', 842, jikan], ['page:lives/gilson-amaral/movie/', 1082, gilson], ['uso:jitensha', 1320, jitensha]] as const) {
    at(ref);
    hung(x, 456, () => draw(x, 456));
  }
  at();
  // One climbs down, the other, on the same ladder, already up. The sign says so.
  const climber = (x: number, y: number, shirt: string) => put(line(`M${x - 4} ${y}v-14M${x + 5} ${y - 5}v-12`, '#3a4152', 5.5) + rect(x - 9, y - 38, 18, 25, shirt, 6) + line(`M${x - 7} ${y - 33}l-3-16M${x + 7} ${y - 33}l2-10`, shirt, 5) + circ(x, y - 46, 8.5, INK));
  climber(241, 150, '#e8553d');
  hung(241, 510, () => climber(241, 510, '#4a7fb5'));
  // Somebody fries an egg on the ground.
  put(oval(946, 193, 14, 4, '#ffffff') + oval(944, 191, 5.5, 3.5, '#ffb52e') + line('M961 190l15-10', INK, 4));
  person(984, 196, '#ffffff', SKIN[2], '#6b4a2f', 'M976 165l-5 14M992 165l5 13');
  hung(716, 456, () => person(716, 456, '#f2c14e', SKIN[1]));
}
