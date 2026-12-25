/**
 * 地面の下, between 海の底 and 地球のうらがわ on 町の地図: the earth cut open, with rooms dug into it and lamps that burn day and
 * night. The hole that somebody dug right through the earth passes here on its way to the other side (`earth`, called from
 * machi-ground.ts). No road, no bus and no snow. Twelve places, all taken since 2026-12-25. `FREE` holds rooms still waiting for a tenant: to move
 * somebody in, take the entry out of `FREE`, draw the house after `at(...)` (feet at y, inside x ± 88, at most 112 high: the
 * room is already dug) and add the place in machi.ts.
 */
import type { Shape } from './machi-ground';
import { INK, at, circ, land, lights, line, off, pane, path, put, rect, words } from './machi-pen';

type Empty = 'tane';
export const FREE: readonly (readonly [number, number, Empty])[] = [
];
const ROOMS = [122, 362, 600, 842, 1082, 1320].flatMap((x) => [[x, 196], [x, 456]] as const);

const AIR = '#f3dcae';
const AIR_LOW = '#e4c48c';
const CLAY = '#553a34';
const BONE = '#f4ead6';
const SKIN = ['#f0c8a0', '#a8704c', '#e4b48c'] as const;
/** The hole somebody dug, as wide as where it comes out (machi-uragawa.ts). */
const HOLE = 242;

const oval = (x: number, y: number, rx: number, ry: number, f: string) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${f}"/>`;
const wavy = (x0: number, x1: number, y: number, step: number, up: number) => `M${x0} ${y}q${step / 2} ${-up} ${step} 0${`t${step} 0`.repeat(Math.ceil((x1 - x0) / step) - 1)}`;
/** Left boots, like every one that turns up in this town. */
const boot = (x: number, y: number, turn: number, s = 1) => `<g transform="translate(${x} ${y}) rotate(${turn}) scale(${s})">${path('M-7-14H6V2Q6 10-2 10H-15Q-17 3-7 1Z', '#ffd21e') + rect(-8, -15, 15, 5, '#e0a800', 2) + rect(-15, 8, 20, 4, '#b98500', 2)}</g>`;
/** A coiled shell in the stone. */
const ammonite = (x: number, y: number, r: number, f = '#c9b08c', dark = '#8d7258') =>
  circ(x, y, r, f) + line(`M${x + r * 0.92} ${y}A${r * 0.8} ${r * 0.8} 0 1 1 ${x - r * 0.62} ${y}A${r * 0.52} ${r * 0.52} 0 1 1 ${x + r * 0.32} ${y}A${r * 0.24} ${r * 0.24} 0 1 1 ${x - r * 0.1} ${y}`, dark, r * 0.13) +
  line(Array.from({ length: 11 }, (_, i) => { const a = (i / 11) * Math.PI * 2; return `M${(x + Math.cos(a) * r * 0.78).toFixed(1)} ${(y + Math.sin(a) * r * 0.78).toFixed(1)}L${(x + Math.cos(a + 0.12) * r * 0.95).toFixed(1)} ${(y + Math.sin(a + 0.12) * r * 0.95).toFixed(1)}`; }).join(''), dark, r * 0.07);

/** The earth, `top` being where the district begins: older the deeper it lies. On a phone the right half lies under the left one. */
export function earth(shape: Shape, w: number, top: number, th: number): string {
  const [a, b] = [-80, w + 80];
  const end = shape === 'wide' ? th : th * 2;
  const out: string[] = [];
  const beds: [number, string, number, number][] = [[-27, '#8f6b4c', 160, 5], [0.17, '#7d5a43', 240, 12], [0.44, '#6d4d3f', 300, 14], [0.6, '#5f4541', 220, 10], [0.84, '#533f42', 280, 12]];
  for (const [from, f, step, up] of beds) out.push(path(`${wavy(a, b, top + (from < 0 ? from : from * end), step, up)}V${top + end + 8}H${a}Z`, f));
  // A thin pale line where an old flood left its sand, and one of ash.
  out.push(line(wavy(a, b, top + end * 0.17 + 9, 240, 12), '#c9a877', 5) + line(wavy(a, b, top + end * 0.6 + 8, 220, 10), '#2f2529', 5));
  // Stones, always the same ones.
  for (let i = 0; i < (shape === 'wide' ? 74 : 74); i++) {
    const [x, y] = [a + ((i * 397) % (b - a)), top + 14 + ((i * 211) % (end - 40))];
    out.push(oval(x, y, 4 + (i % 4) * 2.4, 3 + (i % 3) * 1.8, ['#a98a6a', '#4a3636', '#8e7665'][i % 3]!));
  }
  // The hole goes through, and what falls into it from the sea is on its way.
  out.push(path(`M${HOLE - 38} ${top - 20}q12 18 13 40V${top + end + 4}h52V${top + 20}q0-22 14-40Z`, '#2a2c36') + line(`M${HOLE - 38} ${top - 18}q12 18 13 40V${top + end - 10}M${HOLE + 41} ${top - 18}q-14 18-14 40V${top + end - 10}`, '#d9a05a', 3));
  out.push(line(`M${HOLE - 11} ${top + 8}V${top + end}M${HOLE + 9} ${top + 8}V${top + end}`, '#b98a55', 3.5) + line(Array.from({ length: Math.floor((end - 24) / 20) }, (_, i) => `M${HOLE - 11} ${top + 20 + i * 20}h20`).join(''), '#b98a55', 3));
  for (const [y, turn] of [[62, -30], [286, 100], [388, 20], [518, 200], ...(shape === 'tall' ? [[640, 60], [842, -70], [1010, 150]] : [])] as const) out.push(boot(HOLE + (turn % 40 ? 3 : -4), top + y, turn, 0.9) + line(`M${HOLE - 6} ${top + y - 22}v-13M${HOLE + 8} ${top + y - 25}v-9`, '#ffffff66', 2.5));
  return out.join('');
}

/** A room, its floor at y, with a crawlway to its neighbours. */
function room(x: number, y: number) {
  const hollow = (g: number) => `M${x - 92 - g} ${y + 5 + g}Q${x - 104 - g} ${y - 66} ${x - 64 - g} ${y - 108 - g * 0.6}Q${x - 26} ${y - 138 - g} ${x + 26} ${y - 130 - g}Q${x + 82 + g} ${y - 114 - g} ${x + 94 + g} ${y - 58}Q${x + 101 + g} ${y - 20} ${x + 91 + g} ${y + 5 + g}Z`;
  put(path(hollow(6), CLAY) + path(hollow(0), AIR) + path(`M${x - 97} ${y - 20}Q${x} ${y - 6} ${x + 97} ${y - 22}L${x + 91} ${y + 5}H${x - 92}Z`, AIR_LOW));
  // Its lamp hangs from the ceiling and never goes out.
  put(line(`M${x - 58} ${y - 114}v17`, INK, 2) + path(`M${x - 69} ${y - 90}q2-10 11-10t11 10Z`, INK) + circ(x - 58, y - 89, 5, '#fff3c4'));
  lights.push(path(hollow(0), '#ffcf7a30') + circ(x - 58, y - 88, 17, '#ffe9a53d') + circ(x - 58, y - 89, 6, '#fff3c4'));
}
const crawl = (x0: number, x1: number, y: number) => path(`M${x0} ${y + 5}v-34q${(x1 - x0) / 2}-13 ${x1 - x0} 0v34Z`, CLAY) + path(`M${x0} ${y + 3}v-29q${(x1 - x0) / 2}-11 ${x1 - x0} 0v29Z`, '#d9b98a');

function person(x: number, y: number, shirt: string, skin: string, hair = INK, arm = '') {
  put(line(`M${x - 4} ${y}v-14M${x + 4} ${y}v-14`, '#3a4152', 5.5) + rect(x - 9, y - 36, 18, 25, shirt, 6));
  put(line(arm || `M${x - 8} ${y - 31}l-5 13M${x + 8} ${y - 31}l5 13`, shirt, 5) + circ(x, y - 44, 8.5, skin) + path(`M${x - 9} ${y - 44}a9 9 0 0 1 18 0q-9-6-18 0Z`, hair));
}

/* ---------- empty, waiting for somebody ---------- */

const board = (x: number, y: number) => put(line(`M${x} ${y}v-18`, '#7a5b41', 5) + rect(x - 23, y - 42, 46, 25, '#fffaf0', 3) + words(x, y - 24, '空き', 16, INK));
const EMPTY: Record<Empty, (x: number, y: number) => void> = {
  /** A seed on its way up. */
  tane(x, y) {
    put(line(`M${x - 6} ${y - 48}Q${x - 30} ${y - 78} ${x - 4} ${y - 92}T${x + 8} ${y - 130}`, '#86b04f', 8) + path(`M${x - 6} ${y - 93}q-42-7-46 21 34 6 46-21ZM${x} ${y - 98}q36-16 46 10-28 14-46-10Z`, '#9cc764'));
    put(path(`M${x - 48} ${y - 8}Q${x - 56} ${y - 58} ${x - 4} ${y - 58}T${x + 40} ${y - 6}Q${x - 4} ${y + 8} ${x - 48} ${y - 8}Z`, '#c98a4a') + line(`M${x - 34} ${y - 22}q2-22 22-26`, '#e9b777', 5));
    put(line(`M${x - 30} ${y - 1}q-12 5-26 3M${x + 6} ${y}q8 5 20 3`, '#f1e3c0', 4) + rect(x - 14, y - 30, 20, 31, '#7a4a2a', 9));
    board(x + 64, y);
  },
};

/* ---------- who lives here ---------- */

/** 売れ残りで、福袋: 前からここを掘っていたもぐらの店。棚と、笑っている袋が2つ */
function fukubukuro(x: number, y: number) {
  put(rect(x - 82, y - 78, 62, 5, '#8a5a34', 2) + rect(x - 82, y - 46, 62, 5, '#8a5a34', 2) + circ(x - 70, y - 85, 7, '#f7962e') + rect(x - 55, y - 94, 13, 16, '#2f7d83', 2) + oval(x - 31, y - 83, 9, 5, '#8c3f8f') + oval(x - 68, y - 52, 11, 6, '#97999c') + boot(x - 34, y - 57, 0, 0.8));
  put(path(`M${x - 30} ${y + 2}q-5-50 23-52t25 52Z`, '#4c4650') + oval(x - 6, y - 27, 10, 6, '#f0b7a4') + circ(x - 6, y - 30, 4, '#d9786a') + line(`M${x - 15} ${y - 38}l5 1M${x + 3} ${y - 38}l-5 1`, INK, 2.5) + path(`M${x - 26} ${y - 42}q2-17 20-17t20 17Z`, '#ffd21e') + rect(x - 30, y - 44, 48, 5, '#e0a800', 2.5) + rect(x - 18, y - 17, 25, 19, '#fffaf0', 3));
  const bag = (bx: number, s: number) => path(`M${bx - 19 * s} ${y - 48 * s}h${38 * s}l${5 * s} ${50 * s}h${-48 * s}Z`, '#e0312b') + path(`M${bx - 19 * s} ${y - 48 * s}l${6 * s} ${-6 * s} ${7 * s} ${5 * s} ${6 * s} ${-6 * s} ${7 * s} ${5 * s} ${6 * s} ${-5 * s} ${6 * s} ${7 * s}Z`, '#ffffff') + circ(bx - 10 * s, y - 32 * s, 3, '#7a100d') + circ(bx + 10 * s, y - 32 * s, 3, '#7a100d') + line(`M${bx - 10 * s} ${y - 32 * s}q${10 * s} ${20 * s} ${20 * s} 0`, '#ffffff', 3.2);
  put(boot(x + 44, y - 68, 14, 1) + bag(x + 42, 1.2) + bag(x + 74, 0.62));
  lights.push(circ(x - 6, y - 52, 5, '#fff3c4'));
}
/** 貝がらの日記: アンモナイトの家。口がそのまま戸口で、線は1年に1本 */
function kaigara(x: number, y: number) {
  // Whorl after whorl, each one smaller: ribs are the seams between them.
  const [cx, cy] = [x + 12, y - 52];
  const whorls = Array.from({ length: 46 }, (_, i) => {
    const a = Math.PI * 0.86 - i * 0.33;
    const far = 44 * Math.exp(-i * 0.052);
    return [cx + Math.cos(a) * far, cy + Math.sin(a) * far * 0.96, far * 0.46, i] as const;
  });
  const n1 = (v: number) => v.toFixed(1);
  put(path(`M${x - 78} ${y + 2}q-6-42 30-46h34v46Z`, '#d98e6a'));
  for (const [wx, wy, r, i] of whorls) put(`<circle cx="${n1(wx)}" cy="${n1(wy)}" r="${n1(r)}" fill="${i % 2 ? '#e9a883' : '#d98e6a'}" stroke="#a85f45" stroke-width="${n1(Math.max(0.8, r * 0.09))}"/>`);
  put(path(`M${x - 72} ${y + 2}q-3-29 17-29t18 29Z`, '#5a2f33') + line(`M${x - 74} ${y + 2}q-4-32 19-32t21 32`, '#fbe3d0', 5));
  // 門の前の、毎年の札
  put(rect(x - 86, y - 45, 13, 10, '#fffaf0', 2) + line(`M${x - 80} ${y}v-36`, '#7a5b41', 3.5));
}
/** 公開したまちがい: 天井までの棚に、箱。1つだけ、ふたがあいている */
function machigai(x: number, y: number) {
  put(rect(x - 80, y - 98, 128, 100, '#8a5a3c', 3));
  const tones = ['#d9b98a', '#c9a06c', '#e6cda0'];
  for (let r = 0; r < 3; r++) for (let c = 0; c < 5; c++) {
    const [bx, by] = [x - 75 + c * 24, y - 93 + r * 32];
    put(rect(bx, by, 22, 27, '#5b3a2a') + rect(bx + 1, by + 6 + ((r + c) % 3) * 2, 20, 21 - ((r + c) % 3) * 2, tones[(r * 2 + c) % 3]!, 1.5) + line(`M${bx + 7} ${by + 15}l8 7m0-7l-8 7`, '#c8402f', 2.6));
  }
  put(line(`M${x + 33} ${y + 1}L${x + 50} ${y - 100}M${x + 47} ${y + 1}L${x + 62} ${y - 100}M${x + 36} ${y - 18}h13M${x + 39} ${y - 38}h13M${x + 43} ${y - 58}h12M${x + 46} ${y - 78}h12`, '#e8c37a', 4));
  person(x + 74, y + 1, '#ffd21e', SKIN[0], '#3a2f2a', `M${x + 66} ${y - 30}l-13 8M${x + 82} ${y - 30}l-10 13`);
  put(rect(x + 47, y - 27, 24, 17, '#e6cda0', 2) + path(`M${x + 47} ${y - 27}l-7-9h15l3 9Z`, '#c9a06c'));
}
/** 宇宙の図鑑: 落ちてきた星と、落ちてきた穴から空をのぞく望遠鏡 */
function inseki(x: number, y: number) {
  put(path(`M${x - 30} ${y - 128}l22-8 24 78-34 8Z`, '#2a2c36') + circ(x - 8, y - 112, 2, '#ffffff') + circ(x + 3, y - 94, 1.6, '#ffffff') + circ(x - 4, y - 78, 2.2, '#ffd45c'));
  put(path(`M${x - 58} ${y + 2}l-8-26 14-28 32-13 30 9 13 26-9 32Z`, '#6b5f66') + path(`M${x - 52} ${y - 50}l32-13 30 9-22 15-28 4Z`, '#8d8088') + circ(x - 34, y - 22, 7, '#4a4048') + circ(x - 10, y - 14, 5, '#4a4048') + circ(x + 2, y - 33, 4, '#4a4048'));
  put(line(`M${x - 20} ${y - 2}l9-18-5-13`, '#ffb13c', 4));
  lights.push(line(`M${x - 20} ${y - 2}l9-18-5-13`, '#ffd45c', 5) + circ(x - 4, y - 78, 3, '#fff3c4'));
  put(line(`M${x + 46} ${y - 36}l-13 38M${x + 46} ${y - 36}l13 38M${x + 46} ${y - 36}v36`, '#7a5b41', 4) + `<g transform="rotate(-54 ${x + 46} ${y - 40})">${rect(x + 12, y - 48, 62, 15, '#ffffff', 3) + rect(x + 66, y - 51, 13, 21, '#22365a', 3) + rect(x + 4, y - 45, 10, 9, INK, 2)}</g>`);
  person(x + 78, y + 1, '#4a7fb5', SKIN[1], INK, `M${x + 70} ${y - 30}l-14 5M${x + 86} ${y - 30}l3 13`);
}
/** プレゼント交換: まるくなって、となりへ。1人だけ、自分のを持っている */
function koukan(x: number, y: number) {
  put(oval(x, y - 6, 84, 13, '#c8402f') + oval(x, y - 7, 70, 9, '#e6705c'));
  const gift = (gx: number, gy: number, f: string, r: string) => put(rect(gx - 9, gy - 14, 18, 15, f, 2) + rect(gx - 2, gy - 14, 4, 15, r) + line(`M${gx} ${gy - 14}q-9-9-8 0M${gx} ${gy - 14}q9-9 8 0`, r, 2.6));
  person(x - 26, y - 13, '#7a9e5f', SKIN[1]);
  person(x + 26, y - 13, '#f2c14e', SKIN[2], '#6b4a2f');
  gift(x - 26, y - 31, '#ffffff', '#d8452e');
  gift(x + 26, y - 31, '#22365a', '#ffd21e');
  person(x - 60, y, '#4a7fb5', SKIN[2]);
  person(x + 60, y, '#8a5aa0', SKIN[0], '#b9b4ac');
  gift(x - 60, y - 17, '#f2c14e', '#d8452e');
  gift(x + 60, y - 17, '#7a9e5f', '#ffffff');
  person(x, y + 3, '#d8452e', SKIN[0]);
  // 自分の服と同じ色の箱
  gift(x, y - 13, '#d8452e', '#ffffff');
  put(line(`M${x - 66} ${y - 78}q16-26 48-30M${x + 24} ${y - 108}q30 6 42 28`, '#b26f52', 4) + path(`M${x - 14} ${y - 109}l-11-7 1 14ZM${x + 69} ${y - 75}l-1-14-11 7Z`, '#b26f52'));
}
/** 友だちの友だち: 糸電話が、部屋の外の人まで続いている */
function ito(x: number, y: number) {
  const cup = (cx: number, cy: number, turn: number) => `<g transform="rotate(${turn} ${cx} ${cy})">${path(`M${cx - 6} ${cy - 7}h13l-2 14h-9Z`, '#ffffff') + rect(cx - 6, cy - 3, 12, 4, '#d8452e')}</g>`;
  put(rect(x - 72, y - 34, 34, 36, '#7d5a43', 3) + rect(x - 76, y - 38, 42, 7, '#5b3a2a', 2));
  person(x - 55, y - 37, '#d8452e', SKIN[2], '#6b4a2f', `M${x - 47} ${y - 68}l12-10M${x - 63} ${y - 68}l-5 13`);
  person(x, y + 1, '#4a7fb5', SKIN[0], INK, `M${x - 8} ${y - 30}l-11-10M${x + 8} ${y - 30}l12-9`);
  person(x + 60, y + 1, '#7a9e5f', SKIN[1], INK, `M${x + 52} ${y - 30}l-11-9M${x + 68} ${y - 30}l11-9`);
  put(line(`M${x - 33} ${y - 82}Q${x - 28} ${y - 60} ${x - 21} ${y - 44}M${x + 22} ${y - 42}q9 5 17 0M${x + 82} ${y - 42}q8 2 20 1`, '#ffffff', 2.4) + cup(x - 34, y - 82, -50) + cup(x - 20, y - 43, 20) + cup(x + 21, y - 42, 80) + cup(x + 40, y - 42, -80) + cup(x + 80, y - 42, 80));
}

/** もちを返す係: うすと、ふりあげたきね。もちは、天井にくっついたまま、のびている */
function mochi(x: number, y: number) {
  put(path(`M${x + 14} ${y - 116}q14 6 28 0l-5 46q10 20-9 23-19-3-9-23Z`, '#fffaf0'));
  put(path(`M${x - 32} ${y - 30}h60l-7 32h-46Z`, '#b97a3a') + oval(x - 2, y - 30, 31, 9, '#f0c17f') + oval(x - 2, y - 31, 24, 6.5, '#fffaf0') + line(`M${x - 18} ${y - 18}l2 19M${x - 2} ${y - 17}v19M${x + 14} ${y - 18}l-2 19`, '#8b5526', 2));
  person(x - 58, y + 1, '#4b6a57', SKIN[1], '#d9dadb', `M${x - 66} ${y - 30}l3-20M${x - 50} ${y - 30}l-7-22`);
  put(line(`M${x - 62} ${y - 52}L${x - 28} ${y - 84}`, '#8b5526', 4) + `<g transform="rotate(44 ${x - 24} ${y - 86})">${rect(x - 34, y - 104, 20, 36, '#d9a05b', 4) + rect(x - 34, y - 74, 20, 7, '#f0c17f', 3)}</g>`);
  person(x + 60, y + 1, '#8a5a86', SKIN[0], '#e9e6e0', `M${x + 52} ${y - 30}l-24-4M${x + 68} ${y - 30}l3 13`);
  put(rect(x + 53, y - 26, 14, 16, '#fffaf0', 3));
}
/** この行列、あと何分？: 小さなほこらへ、部屋の外から列がつづく */
function retsu(x: number, y: number) {
  put(line(`M${x + 34} ${y + 2}v-62M${x + 78} ${y + 2}v-62`, '#d8452e', 6) + line(`M${x + 24} ${y - 64}h64`, '#d8452e', 8) + line(`M${x + 32} ${y - 48}h48`, '#d8452e', 4) + line(`M${x + 22} ${y - 69}h68`, INK, 3));
  put(rect(x + 43, y - 32, 26, 34, '#7a5b41', 2) + path(`M${x + 34} ${y - 30}l22-15 22 15Z`, '#3a4152') + rect(x + 49, y - 24, 14, 20, '#ffd45c', 1));
  lights.push(rect(x + 49, y - 24, 14, 20, '#ffe9a5', 1));
  const coat = ['#ffd21e', '#4a7fb5', '#7a9e5f', '#d8452e', '#8a5aa0'];
  [12, -14, -40, -64, -86].forEach((d, i) => person(x + d, y + 1, i ? coat[i]! : '#c56a86', SKIN[i % 3]!, i % 2 ? INK : '#6b4a2f'));
  put(rect(x - 74, y - 37, 18, 6, '#ffd21e', 3) + rect(x - 60, y - 34, 5, 15, '#ffd21e', 2));
}
/** 検査の実験: みんなが手をあげている。だれも、熱はなさそう */
function kensa(x: number, y: number) {
  put(rect(x - 84, y - 92, 58, 46, '#ffffff', 3) + rect(x - 84, y - 92, 58, 46, '#ffffff', 3) + line(`M${x - 76} ${y - 80}h30M${x - 76} ${y - 70}h40M${x - 76} ${y - 60}h22`, '#9aa3ad', 3) + rect(x - 40, y - 84, 8, 8, '#ffd21e', 1));
  const up = (px: number, py: number, f: string, k: number) => person(px, py, f, SKIN[k]!, k ? INK : '#6b4a2f', `M${px - 8} ${py - 31}l-4 13M${px + 8} ${py - 31}l6-22`);
  up(x - 22, y - 7, '#7a9e5f', 1);
  up(x + 22, y - 7, '#8a5aa0', 0);
  up(x + 64, y - 7, '#d8452e', 2);
  up(x, y + 2, '#f2c14e', 2);
  up(x + 43, y + 2, '#4a7fb5', 1);
  person(x - 60, y + 2, '#ffffff', SKIN[0], '#3a2f2a', `M${x - 68} ${y - 30}l-3 13M${x - 52} ${y - 30}l13 3`);
  put(rect(x - 44, y - 33, 12, 16, '#e6cda0', 1.5));
}

/** マイク、入ってます: 机の二人と、赤いランプ。スピーカーは、部屋の天井を突きぬけている */
function housou(x: number, y: number) {
  put(line(`M${x + 46} ${y + 2}v-112`, '#7a5b41', 6) + path(`M${x + 42} ${y - 94}l-30-15v38l30-9ZM${x + 50} ${y - 94}l30-15v38l-30-9Z`, '#ffffff') + oval(x + 12, y - 90, 5, 19, '#c9ccd6') + oval(x + 80, y - 90, 5, 19, '#c9ccd6'));
  person(x - 58, y + 1, '#ffd21e', SKIN[0], '#3a2f2a', `M${x - 50} ${y - 30}l14 8M${x - 66} ${y - 30}l-3 13`);
  person(x + 22, y + 1, '#4a5a78', SKIN[2], '#8d8f96', `M${x + 14} ${y - 30}l-12 6M${x + 30} ${y - 30}l3 13`);
  put(rect(x - 44, y - 19, 56, 6, '#8a5a3c', 2) + line(`M${x - 38} ${y - 14}v16M${x + 6} ${y - 14}v16`, '#8a5a3c', 4) + rect(x - 26, y - 24, 20, 6, INK, 2) + line(`M${x - 16} ${y - 24}v-10`, INK, 3) + oval(x - 16, y - 40, 7, 9, '#e39a35') + circ(x - 2, y - 24, 4, '#ff3b30'));
  lights.push(circ(x - 2, y - 24, 4, '#ff5a4a') + circ(x - 2, y - 24, 9, '#ff3b3044'));
}

/** わたしが何て答えたか、当てて: ちゃぶ台をはさんで2人、ふせたおわんが2つ、まんなかに最後のからあげ */
function owan(x: number, y: number) {
  person(x - 62, y + 1, '#cf3a2a', SKIN[0], '#3a2a24', `M${x - 70} ${y - 31}l-4 14M${x - 54} ${y - 31}l18 5`);
  person(x + 64, y + 1, '#2f5f9e', SKIN[2], INK, `M${x + 72} ${y - 31}l4 14M${x + 56} ${y - 31}l-18 5`);
  put(line(`M${x - 32} ${y + 1}v-18M${x + 34} ${y + 1}v-18`, '#7a4a2a', 6) + rect(x - 46, y - 24, 94, 8, '#a8693c', 4));
  const cup = (cx: number, f: string) => path(`M${cx - 16} ${y - 24}q2-18 16-18t16 18Z`, f) + rect(cx - 6, y - 46, 12, 5, f, 1.5) + line(`M${cx - 13} ${y - 28}h26`, '#ffd45c', 2);
  put(cup(x - 27, '#cf3a2a') + cup(x + 29, INK) + oval(x + 1, y - 26, 11, 3, '#fffaf0') + path(`M${x - 6} ${y - 27}q-1-9 7-9t7 9Z`, '#c4702a'));
  put(line(`M${x + 1} ${y - 62}q-7-14 3-17t4 13v5M${x + 3} ${y - 53}v1`, INK, 3.5));
}
/** 満員の押し入れ: 閉まりきらないふすまから、目だけがならんで見える。左のすみに、布団 */
function oshiire(x: number, y: number) {
  put(rect(x - 74, y - 100, 148, 100, '#7a4a2a', 2) + rect(x - 66, y - 92, 132, 88, INK) + path(`M${x - 64} ${y - 4}q-3-40 14-44t17 44Z`, '#e58a9a') + line(`M${x - 64} ${y - 18}q15 5 30 0`, '#fff1e4', 5));
  const pair = (cx: number, cy: number, r: number) => circ(cx - r - 1, cy, r, '#ffffff') + circ(cx + r + 1, cy, r, '#ffffff') + circ(cx - r - 1, cy, r * 0.45, INK) + circ(cx + r + 1, cy, r * 0.45, INK);
  put(pair(x - 40, y - 72, 5) + pair(x - 20, y - 60, 4.5) + pair(x - 2, y - 74, 5) + pair(x + 6, y - 40, 4) + pair(x + 20, y - 66, 5.5) + pair(x - 16, y - 28, 4.5));
  put(`<g transform="rotate(5 ${x + 60} ${y})">${rect(x + 32, y - 95, 48, 93, '#fbf6ea', 1) + line(`M${x + 32} ${y - 95}h48v93h-48Z`, INK, 4) + circ(x + 39, y - 46, 4, '#c9a24a') + line(`M${x + 44} ${y - 30}q12-10 30 0M${x + 44} ${y - 22}q12-8 30 0`, '#7fa08a', 3)}</g>`);
}
export function drawChika() {
  land(rect(-720, 0, 2880, 560, '#6d4d3f'));
  const buried: string[] = [];
  // In the stone between the rooms: older things the deeper one looks.
  buried.push(ammonite(478, 300, 17) + ammonite(1206, 40, 13, '#d8c3a0', '#9a7f60') + ammonite(44, 292, 12) + ammonite(1400, 304, 15));
  buried.push(off('tall', line('M806 306q60-20 132 0t120-8', BONE, 8) + line([838, 862, 886, 910, 934, 958, 982].map((x, i) => `M${x} ${298 + (i % 2)}q-5 15 ${3 - i} ${24 - Math.abs(i - 3) * 3}`).join(''), BONE, 5) + path('M1056 286q22-9 40 4l12 14q-10 9-26 6l-24-1q-12-10-2-23Z', BONE) + circ(1078, 296, 4, '#5f4541') + line('M1084 309l3-5 4 5 4-5 4 4', '#5f4541', 2.5)));
  buried.push(rect(560, 284, 44, 30, '#8a5a3c', 3) + path('M556 286q26-22 52 0Z', '#a8744a') + rect(576, 290, 12, 11, '#ffd21e', 2) + circ(614, 316, 4, '#ffd21e') + circ(626, 312, 4, '#ffd21e'));
  buried.push(boot(150, 306, 70, 0.9) + boot(700, 40, -100, 0.8) + boot(1262, 312, 24, 0.9));
  buried.push(line('M654 520q12-13 24 0t24 0 24 0', '#e79a8c', 7) + line('M306 522q10 11 20 0t20 0', '#e79a8c', 6) + line('M1172 518q12-12 24 0t24 0', '#e79a8c', 7));
  put(buried.join(''));
  for (const y of [196, 456]) for (const [a, b] of [[-80, 40], [205, 282], [444, 520], [682, 762], [924, 1002], [1164, 1240], [1402, 1520]] as const) put(crawl(a, b, y));
  for (const [x, y] of ROOMS) room(x, y);
  // A plank over the hole, on either floor.
  put(rect(212, 199, 60, 6, '#e3cfa8', 2) + rect(212, 459, 60, 6, '#e3cfa8', 2));
  for (const [x, y, what] of FREE) EMPTY[what](x, y);
  const homes: [string, number, number, (x: number, y: number) => void][] = [
    ['art:kaigara-no-nikki', 122, 196, kaigara], ['page:log/mistakes/', 362, 196, machigai], ['page:zukan/uchuu/', 600, 196, inseki],
    ['page:lab/koukan/', 842, 196, koukan], ['page:lab/tomodachi/', 1082, 196, ito],
    ['game:mochi-wo-kaesu', 1320, 196, mochi], ['page:tools/gyouretsu/', 122, 456, retsu], ['page:lab/kensa/', 362, 456, kensa], ['game:uri-nokori', 842, 456, fukubukuro], ['page:tools/atete/', 600, 456, owan],
    ['story:maiku-haittemasu', 1082, 456, housou], ['story:oshiire-manin', 1320, 456, oshiire],
  ];
  for (const [ref, x, y, draw] of homes) {
    at(ref);
    draw(x, y);
  }
  at();
  // Ants carry a mikan home through the crawlway.
  const ant = (x: number, y: number) => circ(x, y, 3.4, INK) + circ(x + 6, y - 1, 2.6, INK) + circ(x - 6, y, 4, INK) + line(`M${x - 2} ${y + 2}l-3 5M${x + 2} ${y + 2}l3 5`, INK, 1.6);
  put(circ(724, 184, 10, '#f7962e') + path('M724 174l5-5 2 5Z', '#4f8a3f') + ant(716, 198) + ant(734, 198) + ant(752, 197) + ant(492, 457) + ant(474, 458));

}
