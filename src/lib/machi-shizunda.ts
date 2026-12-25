/**
 * 沈んだ商店街 on 町の地図, between くじらのおなか and 海の底: an arcade shopping street that went under the water. Its roof of glass and
 * iron is still whole and full of air, and most shutters are down. On a phone the street is cut in two like every wide picture.
 * No road, no bus and no snow. The chain of the ship's anchor goes on down behind it (wide map only).
 *
 * To move somebody in: take a place out of `FREE`, draw it after `at(...)` and add the place in machi.ts. Feet at y, inside x ± 90.
 * Upper floor y 196, at most 122 high; street y 456, at most 150 high.
 */
import type { Shape } from './machi-ground';
import { INK, at, circ, land, lights, line, path, put, rect, words } from './machi-pen';

type Empty = 'shashin' | 'taiyaki' | 'kao' | 'kutsu' | 'kasa' | 'mizu';
export const FREE: readonly (readonly [number, number, Empty])[] = [
];

const SEA = '#5b98b9';
const AIR = '#eee4cf';
const GLASS = '#c6e4ea';
const IRON = '#2f5f5b';
const PAVING = '#c9b99c';
const SHUTTER = '#cbc7ba';
const WOOD = '#8a5a3c';
const SKIN = '#f6cfa8';
const RED = '#d8322b';
const BOOT = '#ffd21e';
const CREAM = '#fffaf0';
/** The six columns of the street, and where one bay of the roof ends and the next begins. */
const COLS = [122, 362, 600, 842, 1082, 1320] as const;
const POSTS = [12, 242, 482, 722, 962, 1202, 1428] as const;

/** The water round it, as deep as round the whale (no wave at its top: it is all one sea). */
export function drowned(x0: number, x1: number, shape: Shape, top: number, th: number): string {
  const rays = Array.from({ length: Math.ceil((x1 - x0) / 520) }, (_, i) => {
    const x = x0 + 370 + i * 520;
    return path(`M${x} ${top}h30l-46 190h-52Z`, '#ffffff10');
  }).join('');
  let links = '';
  if (shape === 'wide') for (let y = 0; y < th; y += 22) links += `M965 ${top + y}a7 11 0 1 0 .1 0Z`;
  return rect(x0, top, x1 - x0, shape === 'wide' ? th : th * 2, SEA) + rays + (links && line(links, '#a8583a', 5));
}

const fish = (x: number, y: number, f: string, to = 1, s = 1) => `<g transform="translate(${x} ${y}) scale(${to * s} ${s})">${path('M-12 0q10-10 20 0q-10 10-20 0Z', f) + path('M-6 0l-10-7v14Z', f) + circ(4, -1.5, 1.7, INK)}</g>`;
const bubble = (x: number, y: number, r: number) => `<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="#d5eef6" stroke-width="2.5"/>`;
const weed = (x: number, y: number, h: number) => line(`M${x} ${y}q-12 ${-h / 3} 0 ${-h / 2}t0 ${-h / 2}`, '#3f7f62', 8) + line(`M${x + 12} ${y}q10 ${-h / 4} 0 ${-h / 3}t2 ${-h / 3}`, '#4f9270', 6);

/** A paper lantern: lit after dark. */
function lantern(x: number, y: number) {
  put(line(`M${x} ${y - 16}v8`, INK, 2.5) + rect(x - 9, y - 9, 18, 24, '#e8553d', 9) + line(`M${x - 8} ${y - 1}h16M${x - 8} ${y + 7}h16`, '#b83a28', 2) + rect(x - 5, y - 11, 10, 4, INK) + rect(x - 5, y + 13, 10, 4, INK));
  lights.push(circ(x, y + 3, 30, '#ffd45c3d') + rect(x - 9, y - 9, 18, 24, '#ffb547', 9) + line(`M${x - 8} ${y - 1}h16M${x - 8} ${y + 7}h16`, '#e07a2a', 2));
}

/** A shutter that is down, with its box and its handle. */
const shutter = (x: number, y: number, h: number, f = SHUTTER) =>
  rect(x - 92, y - h, 184, h, f) + rect(x - 96, y - h - 9, 192, 11, '#8b8a82', 3) + line(Array.from({ length: Math.floor((h - 8) / 12) }, (_, i) => `M${x - 92} ${y - h + 10 + i * 12}h184`).join(''), '#00000017', 3) + rect(x - 9, y - 9, 18, 4, '#6f6e68', 2);

function street() {
  // The air the roof holds in: one long hall, from the first post to the last.
  let roof = '';
  for (let i = 0; i < 6; i++) roof += `${i ? '' : 'M12 70'}Q${(POSTS[i]! + POSTS[i + 1]!) / 2} -16 ${POSTS[i + 1]} 70`;
  put(path(`${roof}V496H12Z`, AIR) + path(`${roof}Z`, GLASS));
  // Glass in iron frames.
  for (let i = 0; i < 6; i++) {
    const [a, b] = [POSTS[i]!, POSTS[i + 1]!];
    const m = (a + b) / 2;
    const w = b - a;
    put(line(`M${m} 28V70M${a + w * 0.25} 38L${a + w * 0.3} 70M${a + w * 0.75} 38L${a + w * 0.7} 70M${a + 34} 49H${b - 34}`, IRON, 3) + line(`M${a + w * 0.3} 40q20-10 40-11`, '#ffffff', 4));
  }
  put(line(roof, IRON, 9) + line('M12 70H1428', IRON, 6));
  put(POSTS.map((x) => rect(x - 6, 68, 12, 428, IRON, 3) + circ(x, 70, 9, IRON) + line(`M${x - 24} 71Q${x - 6} 76 ${x - 6} 98M${x + 24} 71Q${x + 6} 76 ${x + 6} 98`, IRON, 3.5)).join(''));
  // Shop fronts with their shutters down, on both floors.
  for (const x of COLS) put(shutter(x, 196, 100) + shutter(x, 456, 150, '#d5cdbb'));
  // Above the closed ones on the street, a signboard whose letters have come off.
  put(([[600, '#6b7f4e'], [1320, '#7a5a9a']] as const).map(([x, f]) => rect(x - 70, 316, 140, 22, f, 4) + line(`M${x - 46} 327h20M${x - 14} 327h28M${x + 26} 327h16`, '#ffffff99', 6)).join(''));
  // The floor upstairs, with flags for a sale that never ended.
  put(rect(12, 196, 1416, 16, '#8a7a66') + rect(12, 196, 1416, 5, '#b7a78e'));
  const flags = ['#d8322b', '#ffd21e', '#2f6fde', '#ffffff', '#3f8a4f'];
  put(line(`M12 214${'q40 16 80 0'.repeat(17)}q28 8 56 0`, '#6b5a4a', 1.5) + Array.from({ length: 70 }, (_, i) => {
    const x = 18 + i * 20;
    const t = ((x - 12) % 80) / 80;
    const y = 214 + 32 * t * (1 - t);
    return path(`M${x - 6} ${y}h12l-6 14Z`, flags[i % 5]!);
  }).join(''));
  // The street itself, the wall under it, and the sea floor.
  put(rect(12, 456, 1416, 40, PAVING) + line('M12 457H1428', '#a8977a', 4) + line(Array.from({ length: 31 }, (_, i) => `M${30 + i * 46} 462l-12 30`).join(''), '#b3a284', 2.5));
  put(rect(8, 496, 1424, 30, '#5d6b6f', 4) + line(Array.from({ length: 24 }, (_, i) => `M${40 + i * 60} 500v22`).join('') + 'M12 511H1428', '#4b595d', 2.5));
  // It has settled into the sand, post by post.
  put(POSTS.map((x) => `<ellipse cx="${x === 12 ? 30 : x === 1428 ? 1410 : x}" cy="530" rx="46" ry="9" fill="#c9b98a"/>`).join(''));
  put([[30, 532, 30], [260, 534, 24], [470, 532, 34], [724, 530, 30], [1190, 532, 26], [1416, 532, 36]].map(([x, y, h]) => weed(x!, y!, h!)).join(''));
}

/* ---------- empty, waiting for somebody ---------- */

const board = (x: number, y: number) => line(`M${x} ${y}v-20`, WOOD, 5) + rect(x - 23, y - 44, 46, 25, CREAM, 3) + words(x, y - 26, '空き', 16, INK);

const EMPTY: Record<Empty, (x: number, y: number) => void> = {
  /** A booth for passport photographs. Somebody has been waiting for his since the water came. */
  shashin(x, y) {
    put(rect(x - 76, y - 112, 96, 112, '#3d5a80', 6) + rect(x - 70, y - 106, 84, 20, CREAM, 3) + words(x - 28, y - 91, '証明写真', 15, INK));
    put(path(`M${x - 66} ${y - 80}h54v54q-9 7-18 0t-18 0-18 0Z`, RED) + line(`M${x - 48} ${y - 78}v48M${x - 30} ${y - 78}v52`, '#a8241f', 3) + line(`M${x - 49} ${y - 22}v16M${x - 33} ${y - 22}v16`, '#33415c', 7) + rect(x - 58, y - 8, 13, 8, INK, 3) + rect(x - 36, y - 8, 13, 8, INK, 3));
    put(rect(x - 4, y - 74, 18, 40, '#2b4263', 3) + rect(x, y - 68, 10, 13, '#fff1c0') + board(x + 54, y));
    lights.push(rect(x - 70, y - 106, 84, 20, '#ffe9a5aa', 3) + words(x - 28, y - 91, '証明写真', 15, INK));
  },
  /** The stand for taiyaki: the one fish in town that stays indoors. */
  taiyaki(x, y) {
    put(line(`M${x - 72} ${y - 40}v-48M${x + 24} ${y - 40}v-48`, WOOD, 5) + rect(x - 78, y - 42, 108, 42, '#b9824a', 4) + rect(x - 82, y - 48, 116, 9, '#8f5f30', 3));
    put(path(`M${x - 84} ${y - 88}l10-24h100l10 24Z`, RED) + path(`M${x - 84} ${y - 88}${'q9.6 12 19.2 0'.repeat(5)}l24 0q-12 12-24 0Z`, CREAM) + rect(x - 66, y - 109, 84, 18, CREAM, 3) + words(x - 24, y - 95, 'たいやき', 15, INK));
    for (const d of [-52, -14]) put(path(`M${x + d - 16} ${y - 58}q14-14 28 0l9-8v20l-9-5q-14 13-28-7Z`, '#e0a04a') + circ(x + d - 7, y - 60, 2, INK) + line(`M${x + d - 2} ${y - 63}q5 6 0 12`, '#b9752a', 2));
    put(words(x - 24, y - 14, '焼いてます', 13, CREAM) + board(x + 62, y));
    lights.push(rect(x - 66, y - 109, 84, 18, '#ffe9a5aa', 3) + words(x - 24, y - 95, 'たいやき', 15, INK) + circ(x - 24, y - 56, 30, '#ffb54755'));
  },
  /** A shutter somebody painted a face on. It watches the fish go by. */
  kao(x, y) {
    const low = y > 300;
    const h = low ? 118 : 94;
    put(shutter(x, y, h, low ? '#8fb7a8' : '#f2b84b'));
    const ey = y - h * 0.62;
    put([-34, 34].map((d) => circ(x + d, ey, 17, '#ffffff') + circ(x + d + (low ? -6 : 6), ey + 3, 8, INK) + circ(x + d + (low ? -3 : 9), ey, 2.5, '#ffffff')).join(''));
    put(low
      ? line(`M${x - 30} ${y - 34}q30 24 60 0`, INK, 6) + path(`M${x + 2} ${y - 24}q4 22 18 14 8-8 0-20Z`, '#e4616a')
      : `<ellipse cx="${x}" cy="${y - 27}" rx="12" ry="15" fill="${INK}"/>` + line(`M${x - 52} ${ey - 25}l34 6M${x + 52} ${ey - 25}l-34 6`, INK, 5));
    put(circ(x - 56, y - 38, 9, '#e4616a88') + circ(x + 56, y - 38, 9, '#e4616a88') + board(x + 70, y));
  },
  /** A shoe shop with a fine stock of boots, every one of them for the left foot. */
  kutsu(x, y) {
    put(rect(x - 84, y - 100, 122, 20, '#4a6b50', 3) + words(x - 23, y - 85, '左の長ぐつ', 15, CREAM));
    put(rect(x - 80, y - 80, 114, 80, '#7a5b41', 3) + rect(x - 76, y - 76, 106, 72, '#f6ecd6') + line(`M${x - 76} ${y - 40}h106M${x - 76} ${y - 5}h106`, '#7a5b41', 6));
    for (const [d, up] of [[-58, 43], [-24, 43], [10, 43], [-58, 8], [-24, 8], [10, 8]] as const)
      put(`<g transform="translate(${x + d} ${y - up}) scale(-1 1)">${path('M-8-26h13v15q12 0 15 7v4h-28Z', BOOT)}${line('M-8-26h13', '#c79a00', 3)}${line('M-7 0h26', '#7a5b00', 3)}</g>`);
    put(board(x + 62, y));
  },
  /** An umbrella shop. Sales are slow. */
  kasa(x, y) {
    put(rect(x - 78, y - 108, 104, 20, '#3d5a80', 3) + words(x - 26, y - 93, 'かさの店', 15, CREAM));
    put([[-64, RED], [-42, '#2f6fde'], [-20, '#3f8a4f'], [2, '#f08a2c']].map(([d, f]) => line(`M${x + (d as number)} ${y - 70}v54q0 9 8 6`, INK, 3) + path(`M${x + (d as number)} ${y - 74}l10 44q-10 7-20 0Z`, f as string)).join(''));
    put(rect(x - 76, y - 24, 100, 24, '#b9824a', 4) + words(x - 26, y - 7, '全部半額', 14, CREAM) + board(x + 56, y));
  },
  /** The roof leaks in one place only, and a bucket has been put there. */
  mizu(x, y) {
    put([[-30, 176], [-30, 130], [-30, 92]].map(([d, up]) => path(`M${x + d!} ${y - up! - 9}q7 10 0 13-7-3 0-13Z`, '#4f9fc6')).join(''));
    put(path(`M${x - 60} ${y - 52}h60l-8 52h-44Z`, '#8b94a0') + `<ellipse cx="${x - 30}" cy="${y - 52}" rx="30" ry="8" fill="#5b98b9"/>` + line(`M${x - 59} ${y - 52}q29-34 58 0`, '#5d6470', 3) + fish(x - 30, y - 53, '#f7a63c', 1, 0.8));
    put(rect(x + 8, y - 84, 72, 34, BOOT, 4) + line(`M${x + 44} ${y - 50}v50M${x + 28} ${y}h32`, INK, 4) + words(x + 44, y - 62, '雨もり', 16, INK));
    put(board(x + 72, y - 0));
  },
};

/* ---------- who lives here ---------- */

/** 巻きもの屋: 屋根の太巻きに顔があって、通る人を見ている */
function norimaki(x: number, y: number) {
  put(rect(x - 66, y - 56, 132, 56, '#f3e3c0', 3) + rect(x - 74, y - 62, 148, 10, '#2f4f46', 3));
  put(rect(x - 46, y - 52, 92, 24, '#23506e', 2) + line(`M${x - 23} ${y - 44}v16M${x} ${y - 44}v16M${x + 23} ${y - 44}v16`, AIR, 1.5) + words(x, y - 36, 'のりまき', 16, CREAM));
  put(rect(x - 54, y - 20, 108, 20, '#b9824a', 2) + [-36, -12, 12, 36].map((d) => circ(x + d, y - 22, 9, INK) + circ(x + d, y - 22, 6.5, CREAM) + circ(x + d, y - 22, 2.8, d % 24 ? '#e8553d' : '#6f9a5a')).join(''));
  // The roll on the roof, cut through, with its eyes on the street.
  const cy = y - 92;
  put(path(`M${x + 8} ${cy - 31}h26a14 31 0 0 1 0 62h-26Z`, '#1f2f27') + circ(x - 6, cy, 32, '#24382d') + circ(x - 6, cy, 26, CREAM));
  put(circ(x - 16, cy - 7, 7, INK) + circ(x + 6, cy - 7, 7, INK) + circ(x - 14, cy - 9, 2.5, '#ffffff') + circ(x + 8, cy - 9, 2.5, '#ffffff') + rect(x - 14, cy + 4, 18, 13, '#ffcf3a', 5) + line(`M${x - 11} ${cy + 9}q6 6 12 0`, INK, 2.5) + circ(x - 23, cy + 6, 4.5, '#f2929a') + circ(x + 13, cy + 6, 4.5, '#f2929a'));
  lights.push(rect(x - 46, y - 52, 92, 24, '#ffe9a577', 2) + words(x, y - 36, 'のりまき', 16, CREAM) + circ(x - 16, cy - 7, 4, '#fff3b0') + circ(x + 6, cy - 7, 4, '#fff3b0'));
}

/** 払い合いの喫茶店: レジの前の2人。どちらもお金を出して、相手の手を押し返している */
function harai(x: number, y: number) {
  put(rect(x - 86, y - 134, 172, 134, '#8a4f3d', 5) + rect(x - 78, y - 126, 156, 118, '#f8e7c4', 3));
  put(path(`M${x - 92} ${y - 134}h184v14${'q-11.5 14-23 0'.repeat(8)}Z`, '#2f6b52') + rect(x - 34, y - 158, 68, 26, CREAM, 4) + words(x, y - 139, '喫茶', 18, '#7a3b22'));
  // The till and a clock that is as fast as the station's.
  put(rect(x - 17, y - 36, 34, 36, '#7a5b41') + rect(x - 14, y - 54, 28, 18, '#5d6470', 3) + rect(x - 9, y - 63, 18, 9, '#cfe6f2', 2));
  put(circ(x, y - 96, 12, '#ffffff') + line(`M${x} ${y - 96}v-8M${x} ${y - 96}l7 3`, INK, 2));
  for (const [s, coat, hair] of [[-1, '#8a5a9a', '#c9ccd4'], [1, '#d9713f', '#e9e4da']] as const) {
    const X = x + s * 52;
    put(path(`M${X - 17} ${y - 8}q2-48 17-48t17 48Z`, coat) + circ(X, y - 64, 12, SKIN) + circ(X + s * 9, y - 76, 7, hair) + path(`M${X - 13} ${y - 64}q1-16 13-15t13 15q-13-9-26 0Z`, hair));
    put(line(`M${X - 6 * s - 2} ${y - 65}q2-3 5 0M${X - 6 * s + 7 * -s} ${y - 65}q2-3 5 0`, INK, 1.8) + circ(X - s * 7, y - 58, 2.5, '#7d1f2d'));
  }
  // One hand holds out the money, the other pushes the other's money away: two levels, crossed.
  const hand = (x1: number, y1: number, x2: number, y2: number, coat: string) => line(`M${x1} ${y1}L${x2} ${y2}`, coat, 7) + circ(x2, y2, 5.5, SKIN);
  put(hand(x - 44, y - 46, x - 10, y - 75, '#8a5a9a') + rect(x - 16, y - 88, 22, 12, '#b9dcb0', 1) + circ(x - 5, y - 82, 3, '#6f9a5a'));
  put(hand(x + 44, y - 46, x + 9, y - 72, '#d9713f') + line(`M${x + 8} ${y - 80}v14`, SKIN, 5));
  put(hand(x + 44, y - 36, x + 12, y - 27, '#d9713f') + circ(x + 9, y - 31, 7, '#f2c230') + words(x + 9, y - 27, '円', 9, INK));
  put(hand(x - 44, y - 36, x - 8, y - 29, '#8a5a9a') + line(`M${x - 6} ${y - 37}v15`, SKIN, 5));
  put(line(`M${x - 24} ${y - 98}l-7-9M${x - 34} ${y - 92}l-10-4M${x + 24} ${y - 98}l7-9M${x + 34} ${y - 92}l10-4`, RED, 3));
  lights.push(rect(x - 78, y - 126, 156, 118, '#ffd45c3d', 3) + circ(x, y - 96, 12, '#fff6d0') + line(`M${x} ${y - 96}v-8M${x} ${y - 96}l7 3`, INK, 2));
}

/** 決まらないじゃんけん広場: 10人の輪。何回やっても、あいこ */
function hiroba(x: number, y: number) {
  put(`<ellipse cx="${x}" cy="${y - 20}" rx="90" ry="28" fill="#e2a95e"/><ellipse cx="${x}" cy="${y - 20}" rx="68" ry="18" fill="none" stroke="${CREAM}" stroke-width="3"/>`);
  put(line(`M${x - 76} ${y - 44}v-92M${x + 76} ${y - 44}v-92`, WOOD, 5) + rect(x - 58, y - 140, 116, 28, CREAM, 4) + words(x, y - 119, 'あいこで', 19, RED) + line(`M${x - 76} ${y - 132}h18M${x + 58} ${y - 132}h18`, WOOD, 3));
  const coats = ['#d8322b', '#2f6fde', '#3f8a4f', '#f2c230', '#8a5a9a', '#f08a2c', '#4fb0a5', '#f2447c', '#5d6470', '#8fb04a'];
  const ring = Array.from({ length: 10 }, (_, i) => {
    const a = (i / 10) * Math.PI * 2 + Math.PI / 10;
    return { i, px: x + Math.round(Math.cos(a) * 74), py: y - 20 + Math.round(Math.sin(a) * 24) };
  }).sort((a, b) => a.py - b.py);
  for (const { i, px, py } of ring) {
    const [hx, hy] = [px + (x - px) * 0.3, py - 15 + (y - 20 - py) * 0.35];
    const body = path(`M${px - 9} ${py + 6}q0-24 9-24t9 24Z`, coats[i]!) + circ(px, py - 24, 8, SKIN) + path(`M${px - 8.5} ${py - 25}a8.5 8.5 0 0 1 17 0Z`, ['#2b2330', '#6b3f2a', '#8b8791'][i % 3]!) + circ(px - 3, py - 22, 1.3, INK) + circ(px + 3, py - 22, 1.3, INK);
    // Stone, paper or scissors.
    const sign = i % 3 === 0 ? circ(hx, hy, 5, SKIN)
      : i % 3 === 1 ? rect(hx - 5.5, hy - 7, 11, 13, SKIN, 3) + line(`M${hx - 2} ${hy - 7}v6M${hx + 2} ${hy - 7}v6`, '#d9a47c', 1)
      : circ(hx, hy, 3.8, SKIN) + line(`M${hx - 1} ${hy}l-5-9M${hx + 1} ${hy}l5-9`, SKIN, 3.6);
    put(body + line(`M${px} ${py - 9}L${hx} ${hy}`, coats[i]!, 5) + sign);
  }
  lights.push(rect(x - 58, y - 140, 116, 28, '#ffe9a5aa', 4) + words(x, y - 119, 'あいこで', 19, RED) + `<ellipse cx="${x}" cy="${y - 26}" rx="92" ry="34" fill="#ffd45c33"/>`);
}

/** 前髪の床屋: 屋根の上の大きな顔。前髪が短すぎて、おでこが看板になっている */
function tokoya(x: number, y: number) {
  put(rect(x - 80, y - 52, 160, 52, '#a9dccf', 3) + rect(x - 60, y - 40, 44, 40, '#e9f6f2') + line(`M${x - 38} ${y - 40}v40`, '#ffffff', 4));
  // The mirror inside with its red line, and the pole that turns.
  put(rect(x - 4, y - 42, 36, 26, CREAM, 3) + line(`M${x} ${y - 30}q8-3 14 0t14 0`, RED, 2.5) + rect(x + 52, y - 50, 14, 42, '#ffffff', 5) + line(`M${x + 53} ${y - 40}l12-7M${x + 53} ${y - 28}l12-7M${x + 53} ${y - 16}l12-7`, RED, 4) + line(`M${x + 53} ${y - 34}l12-7M${x + 53} ${y - 22}l12-7`, '#2f6fde', 3));
  // The face: hair at the very top, then a long way down to the eyes.
  put(path(`M${x - 50} ${y - 52}v-46q0-22 50-22t50 22v46Z`, INK) + path(`M${x - 40} ${y - 52}v-44q0-14 40-14t40 14v44Z`, SKIN));
  put(line([-34, -24, -13, -2, 9, 20, 31].map((d, i) => `M${x + d} ${y - 114}v${[13, 9, 15, 8, 11, 7, 12][i]}`).join(''), INK, 9));
  put(words(x, y - 82, '前髪', 16, RED) + [-17, 17].map((d) => circ(x + d, y - 65, 8, '#ffffff') + circ(x + d + 2, y - 69, 4, INK)).join(''));
  lights.push(rect(x - 60, y - 40, 44, 40, '#ffd45c66') + rect(x - 4, y - 42, 36, 26, '#fff1c0aa', 3) + rect(x + 52, y - 50, 14, 42, '#ffe9a566', 5));
}

/** 世界の時計屋: どの時計もちがう時刻。1つだけ、もう年が明けている */
function tokeiya(x: number, y: number) {
  put(rect(x - 84, y - 98, 168, 98, '#24405f', 4) + rect(x - 76, y - 74, 152, 68, '#efe0bd', 3) + rect(x - 60, y - 118, 120, 26, CREAM, 4) + words(x, y - 99, '世界の時計', 17, '#24405f'));
  const clock = (cx: number, cy: number, r: number, h: string, f = '#ffffff') => circ(cx, cy, r + 3, INK) + circ(cx, cy, r, f) + line(h, INK, 2.5);
  put(clock(x - 52, y - 50, 14, `M${x - 52} ${y - 50}v-10M${x - 52} ${y - 50}l7 4`) + clock(x + 52, y - 50, 14, `M${x + 52} ${y - 50}v-10M${x + 52} ${y - 50}l-8 1`) + clock(x - 52, y - 20, 11, `M${x - 52} ${y - 20}v-8M${x - 52} ${y - 20}l2 6`) + clock(x + 52, y - 20, 11, `M${x + 52} ${y - 20}v-8M${x + 52} ${y - 20}l-2-5`, BOOT));
  // The largest one is the earth itself, on two feet, with bells.
  put(line(`M${x - 16} ${y - 14}l-7 13M${x + 16} ${y - 14}l7 13`, INK, 5) + circ(x - 17, y - 66, 9, RED) + circ(x + 17, y - 66, 9, RED) + circ(x, y - 37, 28, CREAM) + circ(x, y - 37, 23, '#3b8f8a') + path(`M${x - 18} ${y - 44}q8-14 20-12l4 8-8 6 2 9-9 3-7-5Z`, '#e8dcb4') + path(`M${x + 6} ${y - 26}l9-6 5 5-6 9-8 0Z`, '#e8dcb4') + line(`M${x} ${y - 37}v-17M${x} ${y - 37}v-11`, INK, 4));
  lights.push(rect(x - 76, y - 74, 152, 68, '#ffd45c44', 3) + rect(x - 60, y - 118, 120, 26, '#ffe9a5aa', 4) + words(x, y - 99, '世界の時計', 17, '#24405f') + circ(x + 52, y - 20, 11, '#ffe14a'));
}

/** みかんの山: 箱がとどきすぎた家。受話器は、まだ置かれていない */
function mikanYama(x: number, y: number) {
  const box = (bx: number, by: number) => rect(bx - 20, by - 22, 40, 22, '#d9a35c', 2) + rect(bx - 20, by - 14, 40, 6, '#c4863e') + circ(bx, by - 11, 7, '#f08a24') + rect(bx - 1.5, by - 20, 3, 4, '#3f8a4f');
  put([0, 1, 2, 3, 4].flatMap((r) => Array.from({ length: 4 - Math.floor(r * 0.8) }, (_, i, a = 4 - Math.floor(r * 0.8)) => box(x + (i - (a - 1) / 2) * 43, y - r * 23))).join(''));
  put(circ(x - 62, y - 100, 6, '#f08a24') + circ(x + 74, y - 34, 6, '#f08a24') + path(`M${x - 22} ${y - 122}q0-13 12-13h20q12 0 12 13l-10 3-3-6h-18l-3 6Z`, INK) + line(`M${x + 20} ${y - 120}q26 4 14 16t10 18 8 20`, INK, 3));
  lights.push([0, 2].flatMap((r) => [-1, 1].map((d) => circ(x + d * 21, y - r * 23 - 11, 7, '#ffc06a'))).join(''));
}

/** すぐ戻る店: 店の人はいない。カメが台の上を、黄色い座ぶとんに向かって歩いている */
function sugumodoru(x: number, y: number) {
  put(rect(x - 80, y - 116, 160, 116, '#8fbcd6', 4) + rect(x - 70, y - 82, 140, 46, '#33415c', 2) + rect(x - 66, y - 108, 132, 22, CREAM, 3) + words(x, y - 91, 'すぐ戻ります', 16, INK));
  put(rect(x - 86, y - 38, 172, 10, WOOD, 3) + rect(x - 78, y - 28, 156, 28, '#b9824a', 2) + path(`M${x + 34} ${y - 38}q-4-9 4-9h26q8 0 4 9Z`, BOOT));
  put(path(`M${x - 48} ${y - 38}q0-25 24-25t24 25Z`, '#6b4a2e') + path(`M${x - 34} ${y - 42}l4-13h12l4 13Z`, '#b8813f') + path(`M${x - 2} ${y - 42}q8-2 8-10 0-9 10-8 10 2 7 10-4 8-20 11Z`, '#a9b665') + circ(x + 16, y - 55, 1.8, INK) + rect(x - 42, y - 40, 9, 5, '#a9b665', 2) + rect(x - 15, y - 40, 9, 5, '#a9b665', 2));
  lights.push(rect(x - 70, y - 82, 140, 46, '#ffd45c55', 2) + rect(x - 66, y - 108, 132, 22, '#ffe9a5aa', 3) + words(x, y - 91, 'すぐ戻ります', 16, INK));
}

/** やまびこ電話局: 屋根が大きな受話器。両はしの雪の上に、さけぶ子と耳をすます人 */
function denwakyoku(x: number, y: number) {
  put(rect(x - 74, y - 58, 148, 58, '#ffb08a', 3) + rect(x - 60, y - 44, 38, 44, '#a5472c') + circ(x - 30, y - 22, 2.5, CREAM));
  put([-6, 22, 50].map((d) => rect(x + d, y - 42, 20, 22, '#fff1d6', 2)).join(''));
  put(path(`M${x - 88} ${y - 52}q-4-34 20-40 14-3 18 12 50-22 100 0 4-15 18-12 24 6 20 40Z`, '#1d2233') + path(`M${x - 82} ${y - 80}q5-10 14-12 14-3 18 12l-10 6-8-8-8 8Z`, '#ffffff') + path(`M${x + 82} ${y - 80}q-5-10-14-12-14-3-18 12l10 6 8-8 8 8Z`, '#ffffff'));
  put(words(x, y - 62, '電話', 17, CREAM));
  put(path(`M${x - 72} ${y - 91}l3-13h8l3 13Z`, RED) + circ(x - 65, y - 109, 6, SKIN) + path(`M${x + 58} ${y - 91}l3-13h8l3 13Z`, '#6d4bb0') + circ(x + 65, y - 109, 6, SKIN));
  put([[-38, -103, 'ち'], [-13, -111, 'も'], [13, -111, 'あ'], [38, -103, 'る']].map(([dx, dy, t]) => circ(x + (dx as number), y + (dy as number), 10, CREAM) + words(x + (dx as number), y + (dy as number) + 5, t as string, 13, INK)).join(''));
  lights.push([-6, 22, 50].map((d) => rect(x + d, y - 42, 20, 22, '#ffd45c', 2)).join('') + [[-38, -103], [-13, -111], [13, -111], [38, -103]].map(([dx, dy]) => circ(x + dx!, y + dy!, 10, '#ffe9a588')).join(''));
}

/** ばねのビル: 階と階のあいだに、ばね。エレベーターは六階と七階のあいだ */
function banebiru(x: number, y: number) {
  const coil = (cy: number) => line(`M${x - 44} ${cy}l12-9 12 9 12-9 12 9 12-9 12 9 12-9 12 9`, '#7d8fa0', 5);
  put(rect(x - 62, y - 34, 124, 34, '#9fb6f2', 3) + coil(y - 36) + rect(x - 62, y - 80, 124, 34, '#9fb6f2', 3) + coil(y - 82) + rect(x - 62, y - 120, 124, 28, '#9fb6f2', 3));
  put([-52, -30].flatMap((d) => [rect(x + d, y - 28, 14, 16, CREAM, 2), rect(x + d, y - 74, 14, 16, CREAM, 2), rect(x + d, y - 115, 14, 14, CREAM, 2)]).join('') + rect(x + 34, y - 28, 16, 28, '#17324d', 2));
  put(rect(x - 6, y - 116, 32, 112, '#17324d', 2) + rect(x - 3, y - 98, 26, 38, '#e5533d', 2) + circ(x + 4, y - 80, 5, SKIN) + path(`M${x - 1} ${y - 61}v-10q0-4 5-4t5 4v10Z`, INK) + circ(x + 16, y - 80, 5, SKIN) + path(`M${x + 11} ${y - 61}v-10q0-4 5-4t5 4v10Z`, '#0f5a50'));
  put(words(x + 43, y - 101, '七', 14, '#17324d') + words(x + 43, y - 57, '六', 14, '#17324d'));
  lights.push([-52, -30].flatMap((d) => [rect(x + d, y - 28, 14, 16, '#ffd45c', 2), rect(x + d, y - 115, 14, 14, '#ffd45c', 2)]).join('') + rect(x - 3, y - 98, 26, 38, '#ffe9a566', 2));
}

/** ねこの家: 丸くなって寝ているねこが、建物。背中に、家が3つ */
function nekoNoIe(x: number, y: number) {
  const FUR = '#e2924a', STRIPE = '#b55c22';
  put(`<ellipse cx="${x}" cy="${y - 7}" rx="86" ry="11" fill="#a83a48"/>` + path(`M${x - 76} ${y - 8}C${x - 80} ${y - 112} ${x + 80} ${y - 112} ${x + 76} ${y - 8}Z`, FUR));
  put(line(`M${x - 34} ${y - 74}q32-14 72 2M${x + 34} ${y - 52}q20 6 30 24M${x + 26} ${y - 34}q16 6 22 18`, STRIPE, 7));
  for (const [d, h, w, wall, roof] of [[-32, 82, 26, CREAM, RED], [4, 87, 30, '#dfe7e4', '#33608f'], [42, 76, 24, CREAM, '#4d6a5c']] as const) {
    put(rect(x + d - w / 2, y - h - 20, w, 22, wall) + path(`M${x + d - w / 2 - 4} ${y - h - 19}h${w + 8}l-7-13h${6 - w}Z`, roof) + rect(x + d - 5, y - h - 14, 10, 9, '#7f98a3'));
    lights.push(rect(x + d - 5, y - h - 14, 10, 9, '#ffd45c'));
  }
  put(path(`M${x - 74} ${y - 54}l4-28 20 17h14l20-17 4 28Z`, FUR) + `<ellipse cx="${x - 43}" cy="${y - 40}" rx="35" ry="27" fill="${FUR}"/><ellipse cx="${x - 43}" cy="${y - 29}" rx="17" ry="12" fill="#fae2bc"/>`);
  put(line(`M${x - 65} ${y - 42}q7 7 14 0M${x - 35} ${y - 42}q7 7 14 0M${x - 50} ${y - 27}q4 4 7 0 3 4 7 0`, INK, 2.6) + circ(x - 43, y - 33, 3, '#d9807a') + line(`M${x - 48} ${y - 63}v10M${x - 38} ${y - 63}v10`, STRIPE, 4));
  put(line(`M${x + 74} ${y - 20}q14 16-22 14h-52`, STRIPE, 13));
}

/** うたがう家: 屋根はおだんごの髪、窓はほそい目。目の中に、かくしたカードがうつっている */
function utagai(x: number, y: number) {
  put(circ(x - 58, y - 96, 20, '#4a2a2f') + circ(x + 58, y - 96, 20, '#4a2a2f') + rect(x - 72, y - 78, 144, 78, '#ffcfa3', 4));
  put(path(`M${x - 80} ${y - 68}q0-48 80-48t80 48q-28-14-80-14t-80 14Z`, '#4a2a2f'));
  for (const k of [-1, 1]) {
    const cx = x + k * 36;
    put(path(`M${cx - 25} ${y - 58}h50q-2 24-25 24t-25-24Z`, '#ffffff') + rect(cx - 9, y - 58, 20, 22, INK) + rect(cx - 4, y - 57, 11, 16, CREAM, 2) + words(cx + 1.5, y - 45, '8', 11, INK) + line(`M${cx - 28} ${y - 58}h56`, INK, 5));
    lights.push(rect(cx - 4, y - 57, 11, 16, '#ffd45c', 2));
  }
  put(rect(x - 14, y - 28, 28, 28, '#12807a', 3) + circ(x + 8, y - 13, 2.2, CREAM));
}

/** しおりの屋根の家: ひらいて伏せた黄色い本が屋根。リュックの子が着いたところ */
function shioriNoIe(x: number, y: number) {
  put(rect(x - 58, y - 78, 116, 78, '#efe2c4') + path(`M${x} ${y - 128}l84 56-8 12-76-50-76 50-8-12Z`, CREAM) + path(`M${x - 5} ${y - 138}h10l86 58-7 11-84-56-84 56-7-11Z`, '#f1cf52'));
  put(line(`M${x} ${y - 122}l78 52M${x} ${y - 122}l-78 52`, '#b9ac8c', 2) + path(`M${x + 6} ${y - 116}h10v34l-5-6-5 6Z`, RED));
  put(rect(x - 14, y - 46, 28, 46, '#2a2a66', 2) + rect(x - 48, y - 58, 26, 24, '#7f98a3', 2) + rect(x + 24, y - 58, 26, 24, '#7f98a3', 2));
  lights.push(rect(x - 48, y - 58, 26, 24, '#ffd45c', 2) + rect(x + 24, y - 58, 26, 24, '#ffd45c', 2));
  put(line(`M${x - 72} ${y - 8}v7M${x - 64} ${y - 8}v7`, INK, 5) + rect(x - 80, y - 33, 24, 26, '#33608f', 8) + circ(x - 68, y - 42, 9, INK) + path(`M${x - 78} ${y - 43}a10 10 0 0 1 20 0Z`, RED) + circ(x - 68, y - 55, 3, CREAM) + rect(x - 76, y - 32, 16, 19, '#ffd21e', 4));
}

export function drawShizunda() {
  land(drowned(-720, 2160, 'wide', 0, 560));
  street();
  for (const [x, y, what] of FREE) EMPTY[what](x, y);
  const homes: readonly (readonly [string, number, number, (x: number, y: number) => void])[] = [
    ['game:norimaki', 362, 196, norimaki], ['page:lab/janken/', 362, 456, hiroba], ['story:koko-wa-watashi', 842, 456, harai],
    ['game:ato-go-miri', 1082, 196, tokoya], ['page:tools/shinnen/', 1320, 196, tokeiya],
    ['game:yamabiko-denwa', 600, 196, denwakyoku], ['story:nanakai-de', 842, 196, banebiru], ['game:wazato-maketa', 122, 196, utagai], ['art:neko-no-ue', 1082, 456, nekoNoIe], ['story:jaane-kara-saki', 600, 456, mikanYama], ['page:tools/riseki/', 122, 456, sugumodoru], ['page:tools/jikka-shiori/', 1320, 456, shioriNoIe],
  ];
  for (const [ref, x, y, draw] of homes) {
    at(ref);
    draw(x, y);
  }
  at();
  // Lanterns on the posts, a sign that is very sure of itself, and the station's clock: three minutes fast.
  // None on the middle post: a phone cuts the street there.
  for (const x of [242, 962, 1202]) for (const y of [112, 250]) lantern(x, y);
  lantern(482, 250);
  put(line('M482 70v24', INK, 3) + circ(482, 114, 22, INK) + circ(482, 114, 18, '#ffffff') + line('M482 114v-14M482 114l9 5', INK, 2.8) + circ(482, 114, 2.5, RED));
  lights.push(circ(482, 114, 18, '#fff6d0') + line('M482 114v-14M482 114l9 5', INK, 2.8));
  put(line('M560 31v17M640 31v17', IRON, 3) + rect(522, 48, 156, 26, CREAM, 5) + words(600, 67, '雨でもぬれません', 16, IRON));
  // Outside, somebody looks in.
  put(fish(182, 30, '#f7a63c') + fish(214, 16, '#f7a63c', 1, 0.7) + fish(446, 26, '#d8ecf4', -1) + fish(1188, 24, '#ffd21e', -1) + fish(1216, 36, '#ffd21e', -1, 0.7) + fish(352, 538, '#d8ecf4') + fish(384, 544, '#d8ecf4', 1, 0.7));
  put([[470, 12, 5], [484, 28, 3], [952, 22, 4], [1436, 130, 4], [1432, 110, 6], [6, 300, 4], [4, 282, 3]].map(([x, y, r]) => bubble(x!, y!, r!)).join(''));
}
