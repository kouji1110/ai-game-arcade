/**
 * 深すぎる駅, between 前の町 and 地球のまん中 on 町の地図 (id `fukaeki`: `eki` is 駅前): a tiled station cut open, two platforms
 * with a track in front of each, an escalator that goes on and on, and a small train that waits between them. The hole that
 * somebody dug passes through. No road, no bus, no snow; its lamps burn day and night. The moving train is HTML over the map
 * (index.astro, `EKI_STYLE`); where the district is cut in halves (phones) a standing one is part of the picture.
 * `FREE` holds places waiting for a tenant: take one out (its station thing goes with it), draw the house after `at(...)`
 * (feet at y, inside x ± 84, at most 100 high), add the place in machi.ts (y 196 or 456).
 */
import type { Shape } from './machi-ground';
import { GLOW, INK, at, circ, land, line, lights, off, path, put, rect, words } from './machi-pen';
import { boot } from './machi-shiwa';

type Empty = 'kiosk' | 'bench' | 'shashin' | 'kaisatsu' | 'kippu' | 'kasa' | 'stamp';
export const FREE: readonly (readonly [number, number, Empty])[] = [];

const ROCK = '#533f42';
const WALL = '#7f9c93';
const GROUT = '#97b1a8';
const CREAM = '#efe7d0';
const DEEP = '#2f4341';
const RAIL = '#b9c6c4';
const RED = '#c9523f';
const TEAL = '#2f6f6a';
const SKIN = ['#f0c8a0', '#a8704c'] as const;
const HOLE = 242;
/** The escalator stands at the right of each half, this far in. */
const ESC = 656;
/** The rails the small train runs on. */
const RUN = 332;

/** A straight run of tiles from (a, y) to (b, y + h). */
function tiles(a: number, b: number, y: number, h: number) {
  const rows = Array.from({ length: Math.floor(h / 22) }, (_, i) => `M${a} ${y + 22 * (i + 1)}H${b}`).join('');
  const posts = Array.from({ length: Math.ceil((b - a) / 44) }, (_, i) => `M${a + i * 44} ${y}v${h}`).join('');
  return rect(a, y, b - a, h, WALL) + line(rows + posts, GROUT, 2);
}
const rails = (a: number, b: number, y: number) =>
  line(Array.from({ length: Math.ceil((b - a) / 30) }, (_, i) => `M${a + i * 30} ${y + 7}h14`).join(''), '#6b5a4a', 6) + line(`M${a} ${y}H${b}`, RAIL, 4);
/** The edge of a platform: what people wait on. */
const platform = (a: number, b: number, y: number) => rect(a, y, b - a, 16, '#d9d3c0') + rect(a, y + 16, b - a, 5, '#8a867a') + line(`M${a} ${y + 5}H${b}`, '#e9c64a', 4, ' stroke-dasharray="10 8"');

/** Somebody riding the escalator, very small. */
const rider = (x: number, y: number, coat: string, skin: string) => path(`M${x - 9} ${y}l3-22q6-5 12 0l3 22Z`, coat) + circ(x, y - 27, 7, skin) + path(`M${x - 7} ${y - 28}a7 7 0 0 1 14 0q-7-5-14 0Z`, INK);

/** The escalator from the ceiling to the floor of a half, `t` its top. It goes on past both. */
function escalator(t: number) {
  const x = ESC;
  const steps = Array.from({ length: 40 }, (_, i) => `M${x + 9} ${t + 14 + i * 14}h40`).join('');
  return rect(x - 2, t, 62, 560, '#3d4a4c') + rect(x + 8, t, 42, 560, '#8f9b9d') + line(steps, '#5d696b', 3) + line(`M${x + 5} ${t}v560M${x + 53} ${t}v560`, '#1f2426', 6)
    // A man who has had time to grow a beard, one who has lain down, and one with a tent.
    // The yellow edge of every step.
    + line(Array.from({ length: 40 }, (_, i) => `M${x + 9} ${t + 14 + i * 14}h8M${x + 41} ${t + 14 + i * 14}h8`).join(''), '#e9c64a', 3)
    + rider(x + 22, t + 90, '#4a7fb5', SKIN[0]) + path(`M${x + 16} ${t + 66}q6 26 12 0q-6 6-12 0Z`, '#f4f1e6')
    + rect(x + 13, t + 262, 34, 11, '#c9523f', 5) + circ(x + 14, t + 266, 7, SKIN[1]) + words(x + 38, t + 254, 'z', 15, '#ffffff') + words(x + 48, t + 244, 'z', 11, '#ffffff')
    + path(`M${x + 3} ${t + 436}q27-72 54 0Z`, '#d9a441') + path(`M${x + 20} ${t + 436}l10-25 10 25Z`, DEEP) + line(`M${x + 3} ${t + 437}h54`, INK, 3)
    + rect(x + 4, t + 222, 50, 20, '#fffaf0', 3) + words(x + 29, t + 236.5, 'あと39分', 11.5, INK);
}

/** The station, `top` being where the district begins. On a phone the right half lies under the left one. */
export function station(shape: Shape, w: number, top: number, th: number): string {
  const halves = shape === 'wide' ? [0] : [0, th];
  const end = th * halves.length;
  const [a, b] = [-80, w + 80];
  const out = [rect(a, top - 4, b - a, end + 8, ROCK)];
  for (const half of halves) {
    const t = top + half;
    // The upper platform, and its trackway.
    out.push(tiles(a, b, t + 26, 170), rect(a, t + 148, b - a, 48, CREAM), line(`M${a} ${t + 148}H${b}`, TEAL, 7));
    out.push(rect(a, t + 212, b - a, 128, DEEP), platform(a, b, t + 196));
    // A cable along the tunnel wall, and its little lamps.
    out.push(line(`M${a} ${t + 250}q60 16 120 0${'t120 0'.repeat(Math.ceil((b - a) / 120) - 1)}`, '#1f2e2d', 3));
    for (let x = 40; x < b; x += 240) out.push(circ(x, t + 254, 7, '#8a867a') + circ(x, t + 254, 4, '#ffd45c'));
    out.push(rails(a, b, t + RUN), rect(a, t + 340, b - a, 14, '#8a867a'));
    // The lower one.
    out.push(tiles(a, b, t + 354, 102), rect(a, t + 424, b - a, 32, CREAM), line(`M${a} ${t + 424}H${b}`, TEAL, 6));
    out.push(rect(a, t + 472, b - a, 64, DEEP), platform(a, b, t + 456), rails(a, b, t + 522));
    out.push(rect(a, t + 536, b - a, 6, '#8a867a'));
    for (let x = 0; x < w; x += 720) out.push(`<g transform="translate(${x})">${escalator(t - 2)}</g>`);
    out.push(rect(a, t - 4, b - a, 14, ROCK));
  }
  // The hole, on its way from the town that was before to the core.
  const [t0, t1] = [top - 6, top + end + 8];
  out.push(rect(HOLE - 26, t0, 52, t1 - t0, '#2a2c36') + line(`M${HOLE - 26} ${t0}V${t1}M${HOLE + 26} ${t0}V${t1}`, '#d9a05a', 4));
  out.push(line(`M${HOLE - 11} ${t0}V${t1}M${HOLE + 9} ${t0}V${t1}`, '#b98a55', 3.5) + line(Array.from({ length: Math.floor((t1 - t0 - 20) / 20) }, (_, i) => `M${HOLE - 11} ${t0 + 18 + i * 20}h20`).join(''), '#b98a55', 3));
  for (const [dy, turn] of [[112, 40], [392, -18], ...(shape === 'tall' ? [[640, 150], [908, -64]] : [])] as const) out.push(boot(HOLE, top + dy, turn));
  return out.join('');
}

/**
 * The train's own rules, written into the page like those of 町の正月: the map's sheet is full. It comes by itself every
 * minute and a half, waits and leaves; it stands still for whoever wants nothing to move, and is not there on phones.
 */
export const EKI_STYLE = `.eki-train{position:absolute;z-index:1;top:51.46%;right:0;left:0;overflow:hidden;pointer-events:none}
.eki-train svg{display:block;width:23.6%;transform:translateX(124%)}
@media (prefers-reduced-motion:no-preference){.eki-train svg{animation:eki-train 90s infinite}}
@keyframes eki-train{0%{transform:translateX(-101%);animation-timing-function:ease-out}10%{transform:translateX(124%)}32%{transform:translateX(124%);animation-timing-function:ease-in}42%,100%{transform:translateX(425%)}}
@media (max-width:720px){.eki-train{display:none}[data-district='fukaeki'] h2{top:16px}}`;

/** The small train, 340 × 50, its wheels on y = 50. */
export function train(): string {
  const car = (x: number) => {
    let s = rect(x, 2, 162, 40, CREAM, 10) + rect(x, 28, 162, 9, TEAL) + rect(x + 8, 40, 146, 5, '#3a4152');
    for (const i of [0, 1, 2, 3]) s += rect(x + 12 + i * 37, 8, 27, 17, '#ffe39a', 4);
    for (const i of [0, 1, 3]) s += circ(x + 25 + i * 37 + (i % 2) * 2, 19 + (i % 2) * 2, 5, SKIN[i % 2]!) + path(`M${x + 17 + i * 37} 25q8-9 17 0Z`, i ? RED : '#4a7fb5');
    for (const wx of [24, 48, 112, 136]) s += circ(x + wx, 45, 5, INK);
    return s;
  };
  return car(2) + rect(164, 26, 12, 6, '#3a4152') + car(176) + rect(334, 30, 5, 7, '#fff3b0', 2);
}

const board = (x: number, y: number) => put(line(`M${x} ${y}v-18`, '#3a4152', 5) + rect(x - 21, y - 40, 42, 23, '#fffaf0', 3) + words(x, y - 23.5, '空き', 15, INK));
const lamp = (x: number, y: number) => {
  put(line(`M${x} ${y}v12`, INK, 2) + path(`M${x - 11} ${y + 20}q11-16 22 0Z`, TEAL));
  lights.push(path(`M${x - 9} ${y + 20}h18l30 56h-78Z`, '#ffe08a24') + circ(x, y + 22, 5, '#fff3c4'));
};

const EMPTY: Record<Empty, (x: number, y: number) => void> = {
  /** The kiosk, shut. */
  kiosk(x, y) {
    put(rect(x - 70, y - 78, 100, 79, '#5d7f8c', 4) + rect(x - 76, y - 88, 112, 14, RED, 3) + rect(x - 62, y - 68, 84, 52, '#c3cbcd') + line([-56, -46, -36, -26].map((d) => `M${x - 62} ${y + d}h84`).join(''), '#8b969b', 2));
    put(rect(x - 40, y - 46, 40, 22, '#fffaf0', 2) + words(x - 20, y - 30, '本日分', 11, INK));
    board(x + 56, y);
  },
  /** Somebody has been waiting on this bench for a long while, and sleeps. */
  bench(x, y) {
    put(line(`M${x - 66} ${y}v-20M${x + 30} ${y}v-20M${x - 70} ${y - 22}h106M${x - 66} ${y - 22}v-30h96v30`, '#8a5a3c', 7));
    put(line(`M${x - 4} ${y - 2}v-20h-20`, '#3a4152', 9) + path(`M${x - 40} ${y - 20}q-2-34 18-36t16 36Z`, '#4a7fb5') + circ(x - 25, y - 62, 11, SKIN[0]) + path(`M${x - 36} ${y - 60}q4 34 13 28t10-28q-12 12-23 0Z`, '#d6cfc6') + line(`M${x - 31} ${y - 64}h5M${x - 21} ${y - 63}h5`, INK, 2));
    put(words(x + 4, y - 66, 'z', 17, '#ffffff') + words(x + 17, y - 78, 'z', 13, '#ffffff'));
    board(x + 62, y);
  },
  /** A photo booth; only legs are to be seen. */
  shashin(x, y) {
    put(rect(x - 66, y - 92, 86, 93, TEAL, 6) + rect(x - 58, y - 86, 70, 16, '#fffaf0', 3) + words(x - 23, y - 73.5, '写真', 13, INK) + rect(x - 58, y - 64, 70, 48, RED) + line([-44, -30, -16, -2].map((d) => `M${x + d} ${y - 64}v48`).join(''), '#a63d2d', 3));
    put(line(`M${x - 34} ${y - 14}v12M${x - 14} ${y - 14}v12`, '#3a4152', 8) + rect(x - 42, y - 5, 14, 6, INK, 3) + rect(x - 18, y - 5, 14, 6, INK, 3));
    lights.push(rect(x - 58, y - 86, 70, 16, '#fff3c455', 3));
    board(x + 52, y);
  },
  /** Ticket gates with their flaps shut. */
  kaisatsu(x, y) {
    for (const dx of [-82, -36, 10]) put(rect(x + dx, y - 42, 22, 43, '#cfd8d8', 6) + rect(x + dx + 3, y - 38, 16, 10, INK, 2) + circ(x + dx + 11, y - 17, 4, TEAL));
    put(path(`M${x - 60} ${y - 34}h13l-4 14h-9ZM${x - 14} ${y - 34}h13l-4 14h-9Z`, RED));
    board(x + 66, y);
  },
  /** A fare map much larger than the machine under it. */
  kippu(x, y) {
    put(rect(x - 72, y - 96, 106, 50, '#fffaf0', 3) + line(`M${x - 62} ${y - 72}h86M${x - 40} ${y - 72}v-14h40M${x - 14} ${y - 72}v14h30`, TEAL, 4) + [-62, -40, -14, 24].map((d) => circ(x + d, y - 72, 4, RED)).join(''));
    put(rect(x - 50, y - 42, 62, 43, '#8b98a0', 4) + rect(x - 42, y - 36, 30, 16, '#bfe0ee', 2) + rect(x - 6, y - 36, 10, 4, INK) + rect(x - 34, y - 12, 34, 6, INK, 2));
    lights.push(rect(x - 42, y - 36, 30, 16, '#bfe0ee88', 2));
    board(x + 56, y);
  },
  /** An umbrella stand, under forty minutes of earth. */
  kasa(x, y) {
    put(line(`M${x - 24} ${y - 28}L${x - 6} ${y - 82}q8-12 16-2`, INK, 4) + path(`M${x - 14} ${y - 70}l-26 40h22Z`, '#3f6fa3'));
    put(rect(x - 52, y - 32, 60, 33, '#8a5a3c', 4) + line(`M${x - 40} ${y - 32}v33M${x - 22} ${y - 32}v33M${x - 6} ${y - 32}v33`, '#6b4130', 3));
    board(x + 42, y);
  },
  /** The desk with the station stamp, far too big for it. */
  stamp(x, y) {
    put(rect(x - 62, y - 36, 80, 8, '#8a5a3c', 3) + line(`M${x - 52} ${y - 28}v28M${x + 8} ${y - 28}v28`, '#8a5a3c', 7) + rect(x - 54, y - 42, 32, 7, '#fffaf0'));
    put(circ(x - 3, y - 92, 14, '#c9935a') + rect(x - 10, y - 80, 14, 22, '#c9935a') + rect(x - 19, y - 60, 32, 24, RED, 5));
    board(x + 52, y);
  },
};

/* ---------- who lives here ---------- */

/** 見本のえびに、歯の跡: 駅のそば屋。窓の見本の、大きなえびに小さいへこみが4つ */
function ebi(x: number, y: number) {
  put(rect(x - 82, y - 92, 164, 93, '#8a5a3c', 4) + rect(x - 86, y - 98, 172, 14, INK, 3) + rect(x - 76, y - 82, 36, 19, CREAM, 3) + words(x - 58, y - 68, 'そば', 13, INK));
  put(rect(x - 34, y - 80, 108, 66, '#fff3d8', 3) + rect(x - 34, y - 14, 108, 6, '#d9d3c0'));
  put(path(`M${x - 22} ${y - 44}h84q-4 28-42 28t-42-28Z`, TEAL) + `<ellipse cx="${x + 20}" cy="${y - 44}" rx="42" ry="8" fill="#a8713a"/>` + line(`M${x - 8} ${y - 45}q14-7 28 0t28 0`, '#c9bda6', 4));
  // The prawn, with four small dents in its middle.
  put(line(`M${x - 14} ${y - 45}Q${x + 6} ${y - 72} ${x + 44} ${y - 58}`, '#e6a84a', 17) + path(`M${x + 44} ${y - 66}l20-8-6 11 10 6-18 4Z`, '#d8472e'));
  put([0, 1, 2, 3].map((i) => circ(x + 5 + i * 6.5, y - 70 + i * 1.2 + (i === 0 || i === 3 ? 1.5 : 0), 2.6, '#6b3513')).join(''));
  put(rect(x - 74, y - 56, 30, 56, '#5b3a2a', 2) + rect(x - 74, y - 56, 30, 18, '#2f4f7a') + line(`M${x - 59} ${y - 52}v14`, '#ffffff', 2));
  lights.push(rect(x - 34, y - 80, 108, 30, '#fff3c455', 3) + rect(x - 74, y - 38, 30, 38, '#ffcf7a55'));
}

/** トゥーの屋台 (the film's place): a stall with an old needle scale hanging from its roof, and a welder's mask on the counter. */
function hakari(x: number, y: number) {
  put(line(`M${x - 68} ${y}v-90M${x + 68} ${y}v-90`, '#7a5b41', 6) + path(`M${x - 82} ${y - 86}l12-14H${x + 70}l12 14Z`, '#3f6fa3') + path(`M${x - 82} ${y - 86}h164q-10 12-20 0-10 12-21 0-10 12-20 0-10 12-21 0-10 12-20 0-10 12-21 0-10 12-20 0-10 12-21 0Z`, CREAM));
  put(line(`M${x} ${y - 84}v8`, INK, 3) + circ(x, y - 58, 20, '#8b94a0') + circ(x, y - 58, 16, '#fffaf0') + line([0, 1, 2, 3, 4, 5, 6, 7].map((i) => `M${x + Math.sin(i * 0.785) * 12} ${y - 58 - Math.cos(i * 0.785) * 12}L${x + Math.sin(i * 0.785) * 15} ${y - 58 - Math.cos(i * 0.785) * 15}`).join(''), INK, 1.6) + line(`M${x} ${y - 58}l10-6`, '#d8472e', 3) + circ(x, y - 58, 2.5, INK));
  put(line(`M${x} ${y - 38}v5M${x - 18} ${y - 27}L${x} ${y - 34}l18 7`, INK, 1.8) + path(`M${x - 22} ${y - 27}h44q-6 9-22 9t-22-9Z`, '#c9935a'));
  put(rect(x - 66, y - 20, 132, 8, '#a87a3e', 2) + rect(x - 60, y - 12, 120, 13, '#8a5a3c'));
  put(path(`M${x + 28} ${y - 20}v-22q18-12 36 0v22l-8 0Z`, '#3a4152') + rect(x + 34, y - 37, 24, 9, '#8fd8c8', 2));
  lights.push(circ(x, y - 58, 16, '#fff3c444') + rect(x + 34, y - 37, 24, 9, GLOW, 2));
}

/** トリビオの待合室 (the film's place): 「待って」 and a bench; on it a blue bundle, under it shoes that have been polished for years, and a thread that goes out of the picture. */
function matsu(x: number, y: number) {
  put(rect(x - 78, y - 98, 152, 99, '#c9b98f', 4) + rect(x - 84, y - 100, 164, 9, INK, 3) + rect(x - 34, y - 84, 64, 24, '#fffaf0', 3) + words(x - 2, y - 67, '待って', 16, INK));
  put(rect(x - 62, y - 32, 118, 8, '#7a4b33', 2) + line(`M${x - 52} ${y - 24}v24M${x + 46} ${y - 24}v24`, '#7a4b33', 6));
  put(path(`M${x - 50} ${y - 32}q-4-22 16-24l-10-12 14 6 12-6-6 12q20 4 16 24Z`, '#2f62a6') + line(`M${x - 40} ${y - 46}q14 8 26 0`, '#ffffff', 2.5));
  put([10, 32].map((d) => path(`M${x + d} ${y}v-12h7q3 7 12 7v5Z`, INK) + line(`M${x + d + 10} ${y - 5}l5 2`, '#ffffff', 2)).join('') + line(`M${x - 8} ${y - 44}q40 14 90-14`, '#ffffff', 2));
  lights.push(rect(x - 78, y - 90, 152, 58, '#fff3c433', 3));
}

/** やかんから、やかんまで: the station master's little room. One white line comes in at the wall, is the cat, is the kettle, and leaves as steam. */
function yakan(x: number, y: number) {
  put(rect(x - 80, y - 88, 160, 89, '#d9813a', 4) + path(`M${x - 86} ${y - 84}L${x} ${y - 100}l86 16v-10L${x} ${y - 100}l-86 6Z`, '#5b2a2a'));
  put(path(`M${x - 54} ${y - 2}q-14-28 18-32 14 0 20 6l2-14 9 6h7l9-6 2 16q2 20-14 21Z`, '#7a4a2a') + path(`M${x + 24} ${y - 16}q-10-20 6-34h26q6 4 8 10l12-10 6 6-16 28Z`, '#4f6a78') + rect(x + 22, y - 10, 44, 10, '#d43a22'));
  put(line(`M${x - 84} ${y - 70}h12v36M${x - 78} ${y - 34}h12v12h-12ZM${x - 72} ${y - 22}q2 20 14 20h4q-14-28 18-32 14 0 20 6l2-14 9 6h7l9-6 2 16q2 20-14 21h30v-9h44v9h-44M${x + 26} ${y - 14}q-12-20 4-36 0-18 13-18t13 18h-26M${x + 56} ${y - 50}q6 4 8 10l12-10 6 6-16 28h-40M${x + 80} ${y - 46}q8-14-4-22t4-18`, '#fff7e6', 3));
  lights.push(rect(x - 80, y - 84, 160, 84, '#ffcf7a33', 3));
}

/** 1440分の町: a narrow house that is nothing but windows; one of them is lit, with the shadow of a cat. */
function mado(x: number, y: number) {
  put(rect(x - 58, y - 92, 116, 93, '#a8543c', 3) + rect(x - 64, y - 98, 128, 9, INK, 3));
  let dark = '';
  for (let r = 0; r < 6; r++) for (let c = 0; c < 8; c++) if (r !== 2 || c !== 5) dark += rect(x - 53 + c * 13.6, y - 85 + r * 14, 10, 9, '#4a3a55');
  put(dark + rect(x + 13, y - 59, 14, 12, '#fff3c4', 1) + path(`M${x + 17} ${y - 47}q-1-6 2-7l-1-3 3 1 3-1-1 3q3 2 2 7Z`, INK));
  lights.push(rect(x + 11, y - 61, 18, 16, GLOW, 2) + path(`M${x + 17} ${y - 47}q-1-6 2-7l-1-3 3 1 3-1-1 3q3 2 2 7Z`, INK));
}

/** いま押したらブレーカーは落ちる？: the one house with its lights out. Eyes at the windows look at a finger on the kettle; the breaker outside hangs down. */
function kurai(x: number, y: number) {
  put(path(`M${x - 74} ${y - 72}L${x - 4} ${y - 100}l70 28Z`, RED) + rect(x - 66, y - 72, 124, 73, '#3b3440'));
  put(rect(x - 56, y - 62, 48, 26, '#12151d', 2) + rect(x + 2, y - 62, 48, 26, '#12151d', 2) + rect(x - 56, y - 30, 72, 24, '#12151d', 2));
  put([[-44, -50], [-29, -50], [15, -48], [31, -48], [-46, -19], [-33, -19]].map(([dx, dy]) => circ(x + dx!, y + dy!, 6, '#ffffff') + circ(x + dx! + 2, y + dy! + 2, 2.6, INK)).join(''));
  put(path(`M${x - 12} ${y - 7}l2-14h14l2 14Z`, RED) + rect(x + 24, y - 32, 26, 33, '#7a5b41', 2));
  put(rect(x + 62, y - 52, 20, 34, '#fffaf0', 3) + rect(x + 68, y - 47, 8, 24, INK, 2) + rect(x + 66, y - 32, 12, 9, '#ffd21f', 2));
}

/** 大富豪のルール、どれでいく？: a house of four playing cards; the door is a spade, the window a lit diamond. */
function toranpu(x: number, y: number) {
  put(rect(x - 50, y - 58, 48, 58, '#fffaf0', 4) + rect(x + 2, y - 58, 48, 58, '#fffaf0', 4));
  for (const side of [-1, 1]) put(`<g transform="translate(${x} ${y - 98}) rotate(${side * 35})">${rect(side < 0 ? -74 : 0, 0, 74, 38, '#fffaf0', 4)}${rect(side < 0 ? -70 : 4, 4, 66, 30, '#20325c', 2)}</g>`);
  put(path(`M${x - 26} ${y - 46}q18 15 18 27 0 8-8 8-4 0-6-3l3 14h-14l3-14q-2 3-6 3-8 0-8-8 0-12 18-27Z`, INK) + path(`M${x + 26} ${y - 50}l16 21-16 21-16-21Z`, '#d8472e'));
  lights.push(path(`M${x + 26} ${y - 50}l16 21-16 21-16-21Z`, GLOW));
}

/** 親指で犯人が見えない: a book standing open as a house, and the thumb that holds it shut over one line. */
/** 地球をひと回りするひも: a globe for a house in its cord, the end of it hanging down with a metre to spare. How far it will lift is not told here */
function himo(x: number, y: number) {
  put(line(`M${x - 34} ${y}l10-16M${x + 34} ${y}l-10-16`, '#3a4152', 6) + rect(x - 44, y - 4, 88, 5, '#3a4152', 2));
  put(circ(x, y - 47, 33, '#8fd0e0') + path(`M${x - 25} ${y - 62}q10-14 20-8t-3 13-4 13-9 4-10-12ZM${x + 3} ${y - 43}q8-6 15 0t1 15-10 8-5-11ZM${x + 8} ${y - 74}q10 1 14 9t-7 4-7-13Z`, '#4f8a3a'));
  put(circ(x, y - 47, 35, 'none').replace('/>', ` stroke="${INK}" stroke-width="6"/>`) + circ(x, y - 47, 35, 'none').replace('/>', ' stroke="#ffd21e" stroke-width="3"/>'));
  put(line(`M${x + 24} ${y - 74}q22-10 26 10t-2 40`, INK, 6) + line(`M${x + 24} ${y - 74}q22-10 26 10t-2 40`, '#ffd21e', 3) + rect(x + 34, y - 24, 34, 18, '#fffaf0', 3) + words(x + 51, y - 10.5, '+1m', 13, INK));
  put(rect(x - 8, y - 32, 15, 18, '#7a4a2a', 2));
  lights.push(rect(x - 6, y - 30, 11, 8, GLOW, 1));
}
function oyayubi(x: number, y: number) {
  put(rect(x - 66, y - 92, 132, 92, '#1d1a20', 3) + rect(x - 60, y - 87, 58, 81, '#f5ead0') + rect(x + 2, y - 87, 58, 81, '#f5ead0'));
  put(line([-50, -38, -26, -14, 50, 38].map((d) => `M${x + d} ${y - 78}v62`).join('') + `M${x + 26} ${y - 78}v18M${x + 14} ${y - 78}v18`, '#6d6458', 4));
  put(path(`M${x + 4} ${y + 1}v-38q0-15 15-15t15 15v38Z`, '#7fb0c8') + line(`M${x + 4} ${y}v-37q0-15 15-15t15 15v37`, '#1d1a20', 3) + rect(x + 11, y - 47, 16, 15, '#fffaf0', 6));
  lights.push(rect(x - 60, y - 87, 58, 81, GLOW));
}

/** テレビを切ると、休む人たち: a television as a house, switched off; the newsreader's striped legs stick out of the screen. */
function terebi(x: number, y: number) {
  put(line(`M${x - 8} ${y - 78}l-18-20M${x - 2} ${y - 78}l20-17`, '#cdb5a0', 3) + rect(x - 68, y - 80, 136, 76, '#f4dcae', 14) + rect(x - 50, y - 6, 12, 7, '#b98f55') + rect(x + 38, y - 6, 12, 7, '#b98f55'));
  put(rect(x - 58, y - 72, 84, 60, '#171020', 11) + rect(x + 36, y - 46, 22, 16, '#d8432b', 5) + line(`M${x + 36} ${y - 22}h22M${x + 36} ${y - 16}h22`, '#cda566', 2.5));
  put(line(`M${x - 30} ${y - 26}H${x + 38}l3 5M${x - 30} ${y - 18}H${x + 34}`, '#f2a7a0', 7) + line(`M${x - 16} ${y - 29}v14M${x - 2} ${y - 29}v14M${x + 12} ${y - 29}v14`, '#fff', 2.4) + rect(x - 50, y - 32, 24, 18, '#34507c', 6));
  lights.push(circ(x + 47, y - 58, 4.5, '#ff6a4d') + rect(x - 58, y - 72, 84, 60, '#ffd25722', 11));
}

/** 0時ちょうどに、サビ: a house under a record that is its clock, both hands at twelve; the music comes out of the roof. */
function sabi(x: number, y: number) {
  put(rect(x - 50, y - 40, 100, 41, '#fffaf0', 3) + rect(x - 12, y - 26, 24, 27, INK, 2) + rect(x - 40, y - 26, 18, 14, '#d8472e', 2) + rect(x + 22, y - 26, 18, 14, '#d8472e', 2));
  put(path(`M${x - 6} ${y - 80}l-5-18h22l-5 18ZM${x - 22} ${y - 78}l-20-16 14-4 16 15ZM${x + 22} ${y - 78}l20-16-14-4-16 15Z`, '#d8472e'));
  put(circ(x, y - 56, 29, INK) + circ(x, y - 56, 11, '#ffe100') + line(`M${x} ${y - 56}v-23`, '#fffaf0', 4) + circ(x, y - 56, 3, INK));
  lights.push(rect(x - 40, y - 26, 18, 14, GLOW, 2) + rect(x + 22, y - 26, 18, 14, GLOW, 2));
}

/** もうない店を、右: a blank wall with a hole in the shape of the shop that stood there; behind it, it is evening. */
function nukeana(x: number, y: number) {
  const shop = `M${x - 40} ${y}v-46h-14l19-24h6v-20h12v20h38l19 24h-14v46Z`;
  put(rect(x - 76, y - 98, 152, 99, '#aebabc', 2) + line(`M${x - 76} ${y - 74}h152M${x - 76} ${y - 49}h152M${x - 76} ${y - 24}h152M${x - 60} ${y - 98}v24M${x + 52} ${y - 98}v24M${x + 62} ${y - 49}v25`, '#96a4a7', 2));
  put(path(shop, '#c96b63') + rect(x - 24, y - 34, 34, 34, GLOW) + rect(x - 24, y - 34, 34, 12, RED));
  put(path(`M${x + 24} ${y + 1}l4-22h10l4 22Z`, '#c93a26') + circ(x + 33, y - 27, 7, INK));
  lights.push(path(shop, '#ffb45c66') + rect(x - 24, y - 22, 34, 22, GLOW));
}

export function drawFukaeki() {
  land(`<g transform="translate(-720)">${station('wide', 720, 0, 560)}</g><g transform="translate(1440)">${station('wide', 720, 0, 560)}</g>${station('wide', 1440, 0, 560)}`);
  at();
  // Signs and a clock hang over the upper platform, between the houses.
  const hang = (x: number, w: number) => line(`M${x - w / 2 + 12} 10v22M${x + w / 2 - 12} 10v22`, '#3a4152', 3);
  put(hang(464, 124) + rect(402, 30, 124, 32, '#fffaf0', 5) + rect(402, 55, 124, 7, TEAL) + words(464, 50, 'いちばん深い駅', 15, INK));
  // (Not at x 962: cut in halves, that is where the hole is.)
  put(line('M1060 10v22', '#3a4152', 4) + circ(1060, 54, 25, '#3a4152') + circ(1060, 54, 20, '#fffaf0') + line('M1060 54v-13M1060 54l9 5', INK, 3.5));
  put(hang(1192, 132) + rect(1126, 28, 132, 42, '#fffaf0', 5) + words(1192, 46, '深すぎる駅', 14, INK) + rect(1126, 51, 132, 4, TEAL) + words(1156, 66, '前の町', 11, INK) + words(1226, 66, 'まん中', 11, INK));
  for (const x of [186, 570, 868, 1340]) lamp(x, 12);
  for (const x of [186, 476, 900, 1192]) lamp(x, 354);
  // Where the train does not move (the map cut in halves) it stands in the second half, clear of the names.
  put(off('wide', `<g transform="translate(1006 ${RUN - 50})">${train()}</g>`));
  for (const [ref, x, y, draw] of [['uso:ebi', 360, 196, ebi], ['art:yakan-kara', 568, 196, yakan], ['art:machi-1440', 1080, 196, mado], ['page:lives/nguyen-thi-thu/movie/', 1080, 456, hakari], ['page:tools/breaker/', 568, 456, kurai], ['page:tools/daifugo/', 1288, 456, toranpu], ['page:tools/reiji/', 1288, 196, sabi], ['page:lives/toribio-condori/movie/', 842, 456, matsu]] as const) {
    at(ref);
    draw(x, y);
  }
  at();
  at('page:lab/himo/');
  himo(116, 196);
  at('game:mou-nai-mise');
  nukeana(116, 456);
  at('game:terebi');
  terebi(836, 196);
  at('game:oyayubi');
  oyayubi(360, 456);
  at();
  for (const [x, y, what] of FREE) EMPTY[what](x, y);
}
