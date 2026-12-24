/**
 * 海の底, under 沖の小島 on 町の地図: the map goes on under the water (the bands of deeper sea are `deeps` in
 * machi-ground.ts). No road, no bus and no snow. Twelve places; `FREE` holds what stands empty, waiting for a tenant
 * (a shell, a たこつぼ, a diving bell, a boat): to build there, take the entry out of `FREE`, draw the house after
 * `at(...)` (feet at y, the sand is already there) and add the place in machi.ts.
 */
import { deeps } from './machi-ground';
import { GLOW, INK, at, circ, land, light, lights, line, path, put, rect, words } from './machi-pen';

type Empty = 'kai' | 'tsubo' | 'kane' | 'fune';
export const FREE: readonly (readonly [number, number, Empty])[] = [
];

const SAND = '#dcc995';
const SAND_DARK = '#c3ad78';
const ROCK = '#44667c';
const BUBBLE = '#d5eef6';
const SKIN = '#f0c8a0';

const n = (v: number) => Math.round(v * 10) / 10;
const oval = (x: number, y: number, rx: number, ry: number, f: string) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${f}"/>`;
const turned = (deg: number, x: number, y: number, s: string) => `<g transform="rotate(${deg} ${x} ${y})">${s}</g>`;

/** A shelf of rock with sand on it, for one house of the upper row. */
function ledge(x: number, y: number) {
  put(path(`M${x - 104} ${y - 2}l12 22 22 3 14 13 30-7 24 9 30-11 34 2 14-16 26-7 6-8Z`, ROCK));
  put(path(`M${x - 108} ${y - 1}q18-13 52-11t58-3 62 3 46 11q-12 9-40 8t-52 4-62-3-64-9Z`, SAND));
  put(line(`M${x - 62} ${y + 3}h14M${x + 34} ${y + 1}h20M${x - 8} ${y + 7}h10`, SAND_DARK, 3));
}
/** Ribbons of weed: the current goes to the right, so every one leans that way. */
function weed(x: number, y: number, h: number, f = '#4f9a6b') {
  const one = (dx: number, tall: number, c: string, w: number) =>
    line(`M${x + dx} ${y}c-8 ${n(-tall * 0.3)} 12 ${n(-tall * 0.42)} 8 ${n(-tall * 0.62)}s6 ${n(-tall * 0.24)} 20 ${n(-tall * 0.38)}`, c, w);
  put(one(-9, h * 0.66, '#7cb76a', 6) + one(0, h, f, 8) + one(10, h * 0.48, '#2f7a62', 5));
}
/** A fish swimming to the left, against the current. */
function fish(x: number, y: number, s: number, f: string) {
  return path(`M${x - 12 * s} ${y}q${n(10 * s)} ${n(-10 * s)} ${n(20 * s)} 0q${n(-10 * s)} ${n(10 * s)} ${n(-20 * s)} 0Z`, f) +
    path(`M${x + 6 * s} ${y}l${n(9 * s)} ${n(-7 * s)}v${n(14 * s)}Z`, f) + circ(n(x - 6 * s), n(y - 1.5 * s), n(1.7 * s), INK);
}
const school = (x: number, y: number, f: string, spots: readonly (readonly [number, number])[], s = 1) => put(spots.map(([dx, dy]) => fish(x + dx, y + dy, s, f)).join(''));
const bubbles = (spots: readonly (readonly [number, number, number])[]) =>
  put(spots.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="${BUBBLE}" stroke-width="2.5"/>`).join(''));

/* ---------- empty, waiting for somebody ---------- */

const board = (x: number, y: number) => line(`M${x} ${y}v-18`, '#7a5b41', 5) + rect(x - 23, y - 42, 46, 25, '#fffaf0', 3) + words(x, y - 24, '空き', 16, INK);

const EMPTY: Record<Empty, (x: number, y: number) => void> = {
  /** A spiral shell as big as a house. */
  kai(x, y) {
    put(path(`M${x - 62} ${y - 6}Q${x - 74} ${y - 62} ${x - 22} ${y - 80}Q${x + 14} ${y - 92} ${x + 36} ${y - 70}L${x + 80} ${y - 88}L${x + 58} ${y - 54}Q${x + 66} ${y - 8} ${x + 22} ${y - 2}Z`, '#f0bd97'));
    put(line(`M${x + 36} ${y - 70}Q${x - 4} ${y - 56} ${x - 6} ${y - 8}M${x + 50} ${y - 64}Q${x + 22} ${y - 52} ${x + 30} ${y - 12}M${x + 62} ${y - 74}l-6-7M${x + 70} ${y - 80}l-4-5`, '#cf8a6a', 4));
    put(path(`M${x - 56} ${y - 2}q-2-44 24-44t22 44Z`, '#7a3f45') + line(`M${x - 58} ${y - 2}q-4-50 26-50t24 50`, '#fbe3d0', 5));
    put(board(x + 58, y + 2));
  },
  /** A たこつぼ lying on its side. */
  tsubo(x, y) {
    put(turned(-12, x, y - 36, path(`M${x - 42} ${y - 62}Q${x - 14} ${y - 84} ${x + 30} ${y - 76}Q${x + 70} ${y - 64} ${x + 68} ${y - 34}Q${x + 64} ${y - 4} ${x + 26} ${y - 2}Q${x - 16} ${y + 2} ${x - 42} ${y - 14}Z`, '#bd6b45') +
      line(`M${x + 4} ${y - 77}q14 36 0 74M${x + 34} ${y - 74}q16 34 0 70`, '#9c5134', 4) +
      oval(x - 42, y - 38, 17, 33, '#d9885c') + oval(x - 41, y - 38, 11, 25, '#4a2620')));
    put(board(x + 54, y + 2));
  },
  /** A diving bell, its window dark. */
  kane(x, y) {
    put(line(`M${x - 34} ${y - 14}l-10 13M${x + 34} ${y - 14}l10 13`, '#6b5030', 8) + `<circle cx="${x}" cy="${y - 101}" r="9" fill="none" stroke="#8a6a38" stroke-width="5"/>`);
    put(path(`M${x - 44} ${y - 12}V${y - 54}Q${x - 44} ${y - 94} ${x} ${y - 94}T${x + 44} ${y - 54}V${y - 12}Z`, '#d99b3d') + rect(x - 50, y - 20, 100, 11, '#a8742c', 3) + line(`M${x - 33} ${y - 56}q2-24 22-29`, '#f3c56d', 5));
    put(circ(x, y - 50, 21, '#8a5f26') + circ(x, y - 50, 15, '#23384a') + line(`M${x - 8} ${y - 52}q2-7 9-8`, '#a9cfe0', 3) + [-32, 32].map((d) => circ(x + d, y - 29, 3, '#8a5f26')).join(''));
    put(board(x + 62, y + 2));
  },
  /** A rowing boat, keel up: one side is propped open for a door. */
  fune(x, y) {
    put(line(`M${x - 46} ${y - 2}v-30M${x + 40} ${y - 2}v-26`, '#7a5b41', 7) + path(`M${x - 40} ${y - 2}v-28h72v28Z`, '#2c3f4d'));
    put(turned(-6, x, y - 40, path(`M${x - 78} ${y - 28}Q${x - 66} ${y - 76} ${x} ${y - 78}Q${x + 54} ${y - 76} ${x + 76} ${y - 30}Z`, '#a86f45') +
      line(`M${x - 66} ${y - 46}Q${x} ${y - 62} ${x + 62} ${y - 47}M${x - 48} ${y - 64}Q${x} ${y - 74} ${x + 44} ${y - 65}`, '#7a4c30', 3) +
      rect(x - 80, y - 33, 158, 9, '#e8dcc0', 4) + line(`M${x - 40} ${y - 78}Q${x} ${y - 87} ${x + 36} ${y - 79}`, '#6b4028', 7)));
    put(board(x + 58, y + 2));
  },
};

/* ---------- who lives here ---------- */

/** 海草のそば屋: 屋根の丼から、長いそばが輪になって上がる。1本は、結んである */
function soba() {
  at('page:lab/soba/');
  const [x, y] = [362, 196];
  put(rect(x - 66, y - 72, 132, 72, '#ead8b3') + rect(x - 66, y - 12, 132, 12, '#a98660') + path(`M${x - 84} ${y - 68}l16-24h136l16 24Z`, '#2f5266') + line(`M${x - 50} ${y - 90}l-8 20M${x - 16} ${y - 90}l-3 20M${x + 18} ${y - 90}l3 20M${x + 52} ${y - 90}l8 20`, '#4a7388', 3));
  // そば: the loops come first, so that they come out of the bowl.
  const loop = (d: string, f: string) => line(d, f, 5.5);
  put(loop(`M${x - 22} ${y - 118}C${x - 66} ${y - 180} ${x - 12} ${y - 190} ${x - 14} ${y - 120}`, '#8cc152') +
    loop(`M${x - 6} ${y - 118}C${x - 20} ${y - 196} ${x + 40} ${y - 184} ${x + 8} ${y - 120}`, '#b4d65f') +
    loop(`M${x + 14} ${y - 120}C${x + 30} ${y - 172} ${x + 72} ${y - 162} ${x + 26} ${y - 118}`, '#8cc152') +
    loop(`M${x - 30} ${y - 118}c-26-18-34 8-44-6s8-22 10-6-12 18-14 34`, '#b4d65f'));
  put(line(`M${x + 72} ${y - 164}L${x + 18} ${y - 144}M${x + 74} ${y - 154}L${x + 20} ${y - 138}`, '#8a5a3c', 4));
  put(path(`M${x - 46} ${y - 122}h92q-6 34-46 34t-46-34Z`, '#c23a2e') + rect(x - 49, y - 126, 98, 8, '#8f2a22', 4) + rect(x - 18, y - 92, 36, 6, '#8f2a22', 2) + line(`M${x - 30} ${y - 106}q8 6 16 0t16 0 16 0 12 0`, '#fffaf0', 3));
  // のれん
  put(rect(x - 44, y - 60, 62, 60, '#5b4030'));
  lights.push(rect(x - 44, y - 60, 62, 60, '#ffd45c'));
  const noren = [0, 1, 2].map((i) => rect(x - 46 + i * 23, y - 62, 20, 32 - (i % 2) * 2, '#23307f', 2)).join('') + rect(x - 48, y - 64, 70, 5, '#8a5a3c', 2) + words(x - 36, y - 40, 'そ', 17, '#ffffff') + words(x + 10, y - 40, 'ば', 17, '#ffffff') +
    [-42, -36, -29, -19, -13, -6, 4, 11, 17].map((d, i) => line(`M${x + d} ${y - 32}q${i % 2 ? 5 : -4} 6 ${i % 2 ? 0 : 3} ${9 + (i % 3) * 3}`, '#5f9a4a', 2.5)).join('');
  put(noren);
  lights.push(noren);
  put(rect(x + 30, y - 58, 28, 26, '#7f9db0', 2) + line(`M${x + 44} ${y - 58}v26`, '#ead8b3', 3));
  light(x + 30, y - 58, 28, 26);
  // 客
  put(line(`M${x + 80} ${y - 4}v-16M${x + 72} ${y - 20}h18`, '#8a5a3c', 4) + oval(x + 82, y - 34, 17, 13, '#f2a23c') + path(`M${x + 95} ${y - 34}l14-11v22Z`, '#f2a23c') + circ(x + 74, y - 37, 2.4, INK) + line(`M${x + 67} ${y - 30}q-9-2-10-12`, '#b4d65f', 3.5));
}

/** かるたの家: 2枚のカードが、もたれ合って立っている。まん中は、すきま */
function karuta() {
  at('game:zenbu-ka');
  const [x, y] = [122, 462];
  const face = (cx: number, a: number, ground: string) => `<g transform="translate(${cx} ${y}) rotate(${a})">${rect(-31, -112, 62, 114, '#1c1a22', 7) + rect(-27, -108, 54, 106, ground, 4) + circ(0, -78, 19, '#fbf3e0') + line('M-12 -82C-5 -84 3 -86 5 -82C7 -76 3 -67 -1 -65M-3 -92C-4 -82 -7 -73 -11 -67M10 -87C13 -84 15 -80 15 -77', '#d63a26', 4)}</g>`;
  put(face(x - 58, 17, '#d63a26') + face(x + 58, -17, '#6fb3c4'));
  put(path(`M${x - 28} ${y + 2}L${x} ${y - 84}L${x + 28} ${y + 2}Z`, '#1c1a22'));
  lights.push(path(`M${x - 21} ${y + 1}L${x} ${y - 64}L${x + 21} ${y + 1}Z`, GLOW));
}

/** カニのカード屋: 切るのは、はさみのほうの「切る」がうまい */
function kani() {
  at('page:lab/kiru/');
  const [x, y] = [362, 462];
  const RED = '#d5482f';
  const card = (dx: number, a: number) => `<g transform="translate(${x + dx} ${y - 66}) rotate(${a})">${rect(-10, -34, 20, 32, '#ffffff', 3) + rect(-7, -31, 14, 26, '#23304a', 2)}</g>`;
  // Above the table a crab, its claws full of cards.
  put(line(`M${x - 38} ${y - 74}Q${x - 74} ${y - 82} ${x - 66} ${y - 112}M${x + 38} ${y - 74}Q${x + 74} ${y - 82} ${x + 66} ${y - 112}`, RED, 10));
  put(circ(x - 66, y - 118, 15, RED) + circ(x + 66, y - 118, 15, RED) + path(`M${x - 66} ${y - 120}l-9-18h18ZM${x + 66} ${y - 120}l-9-18h18Z`, '#f7e3b4'));
  put(`<ellipse cx="${x}" cy="${y - 78}" rx="46" ry="29" fill="${RED}"/>` + line(`M${x - 14} ${y - 100}v-14M${x + 14} ${y - 100}v-14`, RED, 5) + circ(x - 14, y - 117, 7, '#ffffff') + circ(x + 14, y - 117, 7, '#ffffff') + circ(x - 13, y - 116, 3.4, INK) + circ(x + 15, y - 116, 3.4, INK));
  put(card(-24, -24) + card(-8, -8) + card(8, 8) + card(24, 24));
  put(rect(x - 72, y - 56, 144, 12, '#8a5a3c', 3) + rect(x - 62, y - 44, 124, 46, '#1f6a5a'));
  put(rect(x - 34, y - 34, 68, 24, '#f7e3b4', 3) + line(`M${x - 20} ${y - 22}h40`, '#c63f2a', 5));
  light(x - 34, y - 34, 68, 24);
}

/** いかの書道教室: 先生は、墨には困らない。干した半紙は、どれも少しにじんでいる */
function ika() {
  at('page:tools/kakizome/');
  const [x, y] = [1320, 462];
  const sheet = (dx: number, dy: number, w: number, blot: string) => rect(x + dx, y + dy, w, w * 1.34, '#fbf9f2', 1) + blot;
  // A shed of red planks, open in front.
  put(path(`M${x - 88} ${y - 96}L${x - 74} ${y - 122}H${x + 40}L${x + 54} ${y - 96}Z`, '#23304a') + rect(x - 78, y - 96, 122, 96, '#c63f2a') + rect(x - 66, y - 70, 98, 70, '#f7e3b4'));
  light(x - 66, y - 70, 98, 70);
  // Two sheets drying in the light, both with a blot.
  put(line(`M${x - 66} ${y - 64}H${x + 32}`, '#8a5a3c', 3));
  put(sheet(-60, -63, 22, line(`M${x - 56} ${y - 54}h13M${x - 49} ${y - 59}v20`, INK, 4) + circ(x - 55, y - 54, 4, INK)) + sheet(-33, -63, 22, line(`M${x - 28} ${y - 56}l11 14M${x - 17} ${y - 56}l-11 14`, INK, 4) + circ(x - 17, y - 41, 5, INK)));
  // The teacher: a squid with a brush as long as itself, in front of a sheet on the ground.
  const S = '#f4c9c0';
  const leg = (d: string) => line(d, S, 6);
  put(leg(`M${x + 58} ${y - 40}q-8 20-16 36`) + leg(`M${x + 66} ${y - 38}q0 22-4 36`) + leg(`M${x + 76} ${y - 38}q4 20 12 34`) + leg(`M${x + 84} ${y - 42}q12 14 22 22`) + leg(`M${x + 56} ${y - 46}q-22 2-30-16`));
  put(path(`M${x + 70} ${y - 128}Q${x + 98} ${y - 92} ${x + 90} ${y - 44}Q${x + 70} ${y - 32} ${x + 50} ${y - 44}Q${x + 42} ${y - 92} ${x + 70} ${y - 128}Z`, S) + path(`M${x + 70} ${y - 132}L${x + 104} ${y - 98}Q${x + 70} ${y - 108} ${x + 36} ${y - 98}Z`, '#e89c92'));
  put(circ(x + 60, y - 58, 7, '#ffffff') + circ(x + 80, y - 58, 7, '#ffffff') + circ(x + 58, y - 56, 3.4, INK) + circ(x + 78, y - 56, 3.4, INK) + line(`M${x + 65} ${y - 45}h9`, '#8c4a4a', 3));
  put(line(`M${x + 30} ${y - 92}L${x + 20} ${y - 30}`, '#b98a55', 6) + path(`M${x + 14} ${y - 32}l12 2q0 14-10 24-6-12-2-26Z`, INK));
  put(path(`M${x - 40} ${y - 3}l64-1 12 14-86 1Z`, '#fbf9f2') + circ(x + 12, y + 3, 6, INK) + line(`M${x - 24} ${y + 4}h28`, INK, 6));
}

/** たこが留守番の家: 鍵穴の形のドア。8本の足が、窓や郵便受けから出ていて、1本が鍵を持っている */
function tako() {
  at('page:tools/kagi/');
  const [x, y] = [600, 462];
  const BODY = '#e8624e';
  const arm = (d: string) => line(d, BODY, 9);
  put(rect(x - 58, y - 92, 116, 92, '#f4e8cf') + rect(x - 58, y - 12, 116, 12, '#c9b48a') + path(`M${x - 74} ${y - 88}L${x} ${y - 152}L${x + 74} ${y - 88}Z`, '#6d4f8e') + rect(x + 28, y - 144, 18, 34, '#8a5a3c', 2) + rect(x + 25, y - 148, 24, 8, '#5d3a2a', 2));
  // 屋根裏の丸窓: たこの目
  put(circ(x, y - 108, 21, '#fffaf0') + circ(x, y - 108, 17, '#31455a') + path(`M${x - 17} ${y - 106}a17 17 0 0 1 34 0q-4 14-17 15t-17-15Z`, BODY) + circ(x - 6, y - 108, 4.5, '#ffffff') + circ(x + 7, y - 108, 4.5, '#ffffff') + circ(x - 5, y - 108, 2.2, INK) + circ(x + 8, y - 108, 2.2, INK));
  light(x - 12, y - 122, 24, 8, 4);
  // 窓
  for (const d of [-48, 24]) {
    put(rect(x + d, y - 66, 24, 28, '#31455a', 2));
    light(x + d, y - 66, 24, 28);
  }
  // 鍵穴の形のドア
  const hole = `M${x - 9} ${y - 36}a19 19 0 1 1 18 0L${x + 18} ${y}H${x - 18}Z`;
  put(line(hole, '#d9a938', 6) + path(hole, '#3a2630'));
  lights.push(path(hole, '#ffd45c99'));
  // 8本の足: 左の窓から2、右の窓から2、えんとつから1、郵便受けから1、ドアから2
  put(rect(x + 26, y - 30, 26, 9, '#8a5a3c', 2));
  put(arm(`M${x - 40} ${y - 54}c-24-4-30-30-46-28s-10 22 4 15`) + arm(`M${x - 40} ${y - 44}c-20 2-18 30-38 34s-20-18-7-20`) +
    arm(`M${x + 40} ${y - 56}c22-6 22-38 42-36s14 22 0 18`) + arm(`M${x + 40} ${y - 46}c18 0 24 18 38 16s10-18-1-14`) +
    arm(`M${x + 37} ${y - 148}c-4-20 24-16 24-32s-20-14-18-2`) + arm(`M${x + 40} ${y - 26}c16 4 20 18 38 16`) +
    arm(`M${x - 6} ${y - 14}c-6 14-22 4-32 12s-24 4-22-6`) + arm(`M${x + 6} ${y - 14}c4 10 14 14 22 10`));
  put([[-62, -78], [-78, -80], [-62, -18], [-77, -10], [64, -76], [80, -90], [58, -39], [72, -30], [48, -172], [-28, -5]].map(([a, b]) => circ(x + a!, y + b!, 2, '#ffd3c4')).join(''));
  // 鍵
  const key = `<circle cx="${x + 84}" cy="${y - 12}" r="7" fill="none" stroke="#f3c23c" stroke-width="5"/>` + line(`M${x + 92} ${y - 12}h18M${x + 103} ${y - 12}v8M${x + 110} ${y - 12}v6`, '#f3c23c', 5);
  put(key);
  lights.push(key);
}

/** ふたごの家: 左と右で色がちがう1軒。2本のえんとつから腕が出て、屋根の上で腕ずもう。左が太い */
function futago() {
  at('game:kinou-no-jibun');
  const [x, y] = [1320, 196];
  put(rect(x - 66, y - 74, 66, 74, '#2f8a90') + rect(x, y - 74, 66, 74, '#ff7a55') + rect(x - 66, y - 10, 132, 10, '#16262b') + path(`M${x - 78} ${y - 72}l18-26h60v26Z`, '#0b5d63') + path(`M${x + 78} ${y - 72}l-18-26h-60v26Z`, '#d8432a'));
  // えんとつと、しまの袖
  put(rect(x - 54, y - 112, 32, 24, '#16262b', 2) + rect(x + 32, y - 108, 18, 20, '#16262b', 2));
  put(line(`M${x - 38} ${y - 110}Q${x - 36} ${y - 142} ${x - 2} ${y - 152}`, '#fff4d6', 26) + line(`M${x + 41} ${y - 108}Q${x + 38} ${y - 136} ${x + 10} ${y - 150}`, '#fff4d6', 11));
  put(line(`M${x - 51} ${y - 122}l26 5M${x - 45} ${y - 137}l21 14M${x - 32} ${y - 150}l12 20M${x + 35} ${y - 118}l11-2M${x + 32} ${y - 130}l9-6`, '#16262b', 5));
  put(line(`M${x - 14} ${y - 150}L${x + 2} ${y - 154}`, '#ffb27d', 20) + circ(x + 6, y - 157, 14, '#ffb27d') + line(`M${x + 2} ${y - 163}h15M${x + 1} ${y - 156}h17M${x + 3} ${y - 149}h14`, '#8a4a2a', 2.5));
  // 窓が2つずつ、ドアは同じ形
  for (const d of [-56, 38]) {
    put(rect(x + d, y - 60, 18, 20, '#31455a', 2));
    light(x + d, y - 60, 18, 20);
  }
  put(rect(x - 30, y - 44, 22, 44, '#fff4d6', 3) + rect(x + 8, y - 44, 22, 44, '#fff4d6', 3) + words(x - 19, y - 24, '23', 14, '#0b5d63') + words(x + 19, y - 24, '24', 14, '#d8432a') + circ(x - 13, y - 14, 2, INK) + circ(x + 13, y - 14, 2, INK));
  put(line(`M${x} ${y - 98}V${y}`, '#16262b', 3));
}

/** しずんだ映画館: 砂に、かたむいて立つ。看板はまだつき、映写室の光の中を、魚が通る */
function eiga() {
  at('story:kikoeru-eiga');
  const [x, y] = [1072, 196];
  const lean = (s: string) => turned(-5, x, y, s);
  // 映写の光: うすい三角の中を、魚
  const beam = `M${x + 56} ${y - 64}L${x + 164} ${y - 110}V${y - 22}L${x + 56} ${y - 50}Z`;
  put(path(beam, '#fff6cf55'));
  lights.push(path(beam, '#fff0b066'));
  const inside = fish(x + 94, y - 62, 0.8, '#2f6f8f') + fish(x + 128, y - 78, 1, '#2f6f8f') + fish(x + 138, y - 48, 0.7, '#2f6f8f');
  put(inside);
  lights.push(inside);
  put(lean(rect(x - 62, y - 104, 124, 106, '#e9dcc2') + path(`M${x - 62} ${y - 102}v-14h22v-14h22v-12h36v12h22v14h22v14Z`, '#b9544f') + circ(x, y - 124, 9, '#fffaf0') + circ(x, y - 124, 3, '#b9544f') +
    [-52, 44].map((d) => rect(x + d, y - 66, 9, 66, '#c3ad8a')).join('') + rect(x - 22, y - 46, 21, 46, '#7a3f45', 2) + rect(x + 1, y - 46, 21, 46, '#7a3f45', 2) + circ(x - 6, y - 24, 2.4, '#f3c23c') + circ(x + 6, y - 24, 2.4, '#f3c23c') +
    rect(x - 42, y - 40, 15, 22, '#31455a', 2) + rect(x + 28, y - 40, 15, 22, '#c9584a', 1) + circ(x + 35.5, y - 31, 4, '#ffd9b8') + rect(x + 46, y - 68, 16, 22, '#31455a', 2)));
  const sign = rect(x - 70, y - 98, 140, 40, '#23307f', 6) + rect(x - 58, y - 92, 116, 28, '#fff1c4', 3) + words(x, y - 71, '上 映 中', 20, '#23307f') +
    [-62, -44, -26, -8, 10, 28, 46, 62].map((d) => circ(x + d, y - 95, 2.6, GLOW) + circ(x + d, y - 61, 2.6, GLOW)).join('');
  put(lean(sign));
  lights.push(lean(sign + rect(x - 22, y - 46, 44, 12, '#ffd45c99', 2) + rect(x + 46, y - 68, 16, 22, GLOW, 2)));
  // もぎりの人は、まだいる
  put(lean(circ(x - 34.500, y - 32, 5, SKIN) + path(`M${x - 40} ${y - 33}a5.500 5.500 0 0 1 11 0Z`, '#d8322b')));
  // かたむいたぶんの、砂
  put(path(`M${x - 80} ${y + 3}q22-20 50-6t46-1q30-6 56 7Z`, SAND));
}

/** ねこのおもりの家: 鉄のおもりが、砂にめりこんでいる。眠っているので、だれも出かけられない */
function omori() {
  at('game:hiza-neko');
  const [x, y] = [842, 196];
  const IRON = '#3a3744';
  put(line(`M${x - 24} ${y - 118}q-6-52 26-52t26 52`, '#26242e', 13));
  put(path(`M${x - 50} ${y - 96}L${x - 56} ${y - 142}L${x - 26} ${y - 120}H${x + 26}L${x + 56} ${y - 142}L${x + 50} ${y - 96}L${x + 68} ${y + 4}H${x - 68}Z`, IRON) + path(`M${x - 49} ${y - 128}l4 20 13-9ZM${x + 49} ${y - 128}l-4 20-13-9Z`, '#ff9a86') + line(`M${x - 47} ${y - 92}L${x - 60} ${y - 10}`, '#6a647c', 4));
  put(line(`M${x - 34} ${y - 90}q10 8 20 0M${x + 14} ${y - 90}q10 8 20 0`, '#fff4dc', 4) + path(`M${x - 5} ${y - 84}h10l-5 6Z`, '#ff9a86') + line(`M${x - 40} ${y - 80}l-22-3M${x - 40} ${y - 75}l-21 4M${x + 40} ${y - 80}l22-3M${x + 40} ${y - 75}l21 4`, '#fff4dc', 2));
  put(rect(x - 15, y - 48, 30, 50, '#8a5a3c', 3) + circ(x + 8, y - 22, 2.6, '#f3c23c'));
  const panes = [-44, 26].map((d) => rect(x + d, y - 46, 18, 20, '#31455a', 2)).join('');
  put(panes);
  lights.push([-44, 26].map((d) => rect(x + d, y - 46, 18, 20, GLOW, 2)).join('') + rect(x - 15, y - 48, 30, 10, '#ffd45c99', 2));
  put(path(`M${x - 88} ${y + 5}q18-18 44-8t40-1 44 0 48 9Z`, SAND));
}

/** カメの両替所: 甲羅のもようのコインが、まるごと看板。カウンターで、先にどうぞと言われる */
function ryogae() {
  at('page:lab/osaki/');
  const [x, y] = [122, 196];
  put(rect(x - 60, y - 66, 120, 66, '#d9e6df') + rect(x - 60, y - 14, 120, 14, '#6f8f86') + path(`M${x - 72} ${y - 62}l12-16h120l12 16Z`, '#2f6f5f'));
  const shell = circ(x, y - 108, 36, '#8a5f1c') + circ(x, y - 108, 32, '#f0c24b') + path(`M${x - 11} ${y - 126}h22l11 18-11 18h-22l-11-18Z`, '#d99b2c') + line(`M${x - 11} ${y - 126}h22l11 18-11 18h-22l-11-18ZM${x - 11} ${y - 126}l-9-11M${x + 11} ${y - 126}l9-11M${x + 22} ${y - 108}h9M${x + 11} ${y - 90}l9 11M${x - 11} ${y - 90}l-9 11M${x - 22} ${y - 108}h-9`, '#8a5f1c', 3);
  put(shell);
  lights.push(shell);
  put(rect(x - 46, y - 50, 62, 32, '#31455a', 3) + line(`M${x - 34} ${y - 50}v32M${x - 20} ${y - 50}v32M${x - 6} ${y - 50}v32`, '#a8b8b2', 2.5) + rect(x + 26, y - 50, 26, 50, '#8a5a3c', 3));
  light(x - 46, y - 50, 62, 32);
  // 窓口のコイン3枚: 表・裏・裏
  put([0, 1, 2].map((i) => circ(x - 36 + i * 21, y - 11, 8, '#8a5f1c') + circ(x - 36 + i * 21, y - 11, 6, i ? '#e8ecef' : '#f0c24b')).join(''));
}

/** 貝の本家: 大きい貝、中くらいの貝、小さい貝が、紅白のひもでつながっている */
function honke() {
  at('page:tools/shinseki/');
  const [x, y] = [826, 462];
  const clam = (cx: number, s: number, f: string, dark: string) =>
    path(`M${cx - 40 * s} ${y - 8 * s}Q${cx - 50 * s} ${y - 62 * s} ${cx} ${y - 74 * s}Q${cx + 50 * s} ${y - 62 * s} ${cx + 40 * s} ${y - 8 * s}Q${cx} ${y + 6 * s} ${cx - 40 * s} ${y - 8 * s}Z`, f) +
    line([-26, -13, 0, 13, 26].map((d) => `M${n(cx + d * 0.7 * s)} ${n(y - 10 * s)}L${n(cx + d * 1.15 * s)} ${n(y - (68 - Math.abs(d) * 0.55) * s)}`).join(''), dark, 3) +
    path(`M${n(cx - 13 * s)} ${y}v${n(-20 * s)}a${n(13 * s)} ${n(13 * s)} 0 0 1 ${n(26 * s)} 0v${n(20 * s)}Z`, '#4a2f3a');
  put(clam(x - 40, 1.35, '#f2b7a4', '#cf7f70') + clam(x + 42, 0.92, '#f6dcae', '#c99a58') + clam(x + 90, 0.46, '#cfe3e6', '#7fa7b2'));
  lights.push(path(`M${x - 56} ${y}v-26a16 16 0 0 1 32 0v26Z`, GLOW) + path(`M${x + 31} ${y}v-18a11 11 0 0 1 22 0v18Z`, GLOW) + path(`M${x + 86} ${y}v-9a6 6 0 0 1 12 0v9Z`, GLOW));
  put(line(`M${x - 40} ${y - 98}q40-26 82 31q26-14 50 28`, '#fffaf0', 7) + line(`M${x - 40} ${y - 98}q40-26 82 31q26-14 50 28`, '#d3302f', 3) + [[x - 40, y - 100], [x + 42, y - 68]].map(([a, b]) => line(`M${a} ${b}q-16-14-18 0t18 0q16-14 18 0t-18 0`, '#d3302f', 4)).join(''));
}

/* ---------- the floor, and what lies on it ---------- */

/** The bottom of a ferry, up where the light is: one only sees it from here. */
function ferry() {
  put(path('M420 0H566Q552 30 512 33H466Q436 27 420 0Z', '#2c4a66') + path('M430 13H558Q544 31 512 33H466Q444 29 430 13Z', '#b3493f') + path('M486 33h26l-6 9h-16Z', '#8f342d'));
  put(line('M546 24h17', '#8a929c', 4) + oval(566, 15, 4.500, 9, '#e0b34a') + oval(566, 34, 4.500, 9, '#e0b34a') + circ(566, 24.500, 4, '#a8802c'));
  bubbles([[582, 22, 4], [594, 31, 5.5], [609, 24, 3.5], [622, 36, 3]]);
}
function anchor() {
  const links = Array.from({ length: 24 }, (_, i) => {
    const [cx, cy] = [962 + n(17 * (i / 23) ** 2), i * 15.7];
    return i % 2 ? line(`M${cx} ${cy - 6}v12`, '#a5603a', 5) : `<ellipse cx="${cx}" cy="${cy}" rx="6.500" ry="10" fill="none" stroke="#a5603a" stroke-width="4"/>`;
  }).join('');
  put(links);
  put(turned(14, 962, 440, line('M962 380v102M940 400h44', '#8d4a2c', 9) + `<circle cx="962" cy="372" r="9" fill="none" stroke="#8d4a2c" stroke-width="6"/>` + line('M924 446q4 38 38 38t38-38', '#8d4a2c', 10) + path('M912 456l10-24 16 18ZM1012 456l-10-24-16 18Z', '#8d4a2c') + line('M958 400v64M940 468q8 9 18 11', '#c47b4e', 3)));
  put(path('M916 488q20-17 46-10t52 8Z', SAND));
}
function busStop() {
  put(turned(13, 478, 466, line('M478 470v-104', '#8b94a0', 6) + circ(478, 360, 21, '#2f6fde') + circ(478, 360, 15, '#fffaf0') + words(478, 366, 'バス', 14, INK) + rect(464, 390, 28, 40, '#fffaf0', 3) + line('M469 399h18M469 408h18M469 417h12', '#8b94a0', 3)));
  put(path('M448 474q14-14 34-9t34 9Z', SAND));
}
/** A left boot, half in the sand: they keep turning up. */
function boot() {
  put(turned(-14, 248, 462, path('M238 420h27v34q1 20-19 20h-24q-14 0-13-11 2-10 18-12 10-2 11-10Z', '#ffd21e') + rect(236, 418, 31, 9, '#e0a82e', 4) + oval(251.500, 421, 11, 2.500, '#8a6a1c')));
  put(path('M188 478q22-22 54-11t48 11Z', SAND) + line('M232 468h12M258 472h10', SAND_DARK, 3));
}
function lampPost() {
  const [x, y] = [1202, 466];
  put(line(`M${x} ${y}V${y - 92}`, '#2f3e4e', 7) + line(`M${x - 14} ${y}h28M${x - 9} ${y - 66}h18`, '#2f3e4e', 6) + path(`M${x - 17} ${y - 122}h34l-7 30h-20Z`, '#ffe9a0') + path(`M${x - 23} ${y - 121}l12-13h22l12 13Z`, '#2f3e4e') + line(`M${x} ${y - 134}v-6M${x} ${y - 120}v26`, '#2f3e4e', 3));
  put(`<circle cx="${x}" cy="${y - 108}" r="31" fill="#ffe9a0" opacity=".25"/>`);
  lights.push(`<circle cx="${x}" cy="${y - 108}" r="52" fill="#ffd45c33"/>` + circ(x, y - 108, 29, '#ffe08a66') + path(`M${x - 17} ${y - 122}h34l-7 30h-20Z`, '#fff3b8'));
}

/** 海底こたつ: こたつぶとんのすそから、靴下の足が何本も。1ぴきはたこなので、数が合わない */
function ashi() {
  at('game:kono-ashi');
  const [x, y] = [600, 196];
  const sock = (dx: number, a: number, f: string, cuff: string) => `<g transform="translate(${x + dx} ${y - 14}) rotate(${a})">${path('M-7-24V2Q-7 11 3 11H17Q24 11 24 4T16-3L7-5V-24Z', f) + rect(-9, -27, 18, 8, cuff, 2)}</g>`;
  put(sock(-66, 24, '#2f5fa8', '#f6e7cf') + sock(-40, 6, '#f0b429', '#7a3b12') + sock(-14, -4, '#c8323a', '#f6e7cf') + sock(16, 4, '#3f9a6b', '#f6e7cf') + sock(44, -12, '#ee8fa5', '#fff4ea'));
  put(path(`M${x - 62} ${y - 92}H${x + 62}Q${x + 80} ${y - 60} ${x + 98} ${y - 30}Q${x + 70} ${y - 20} ${x + 48} ${y - 30}T${x} ${y - 29}T${x - 48} ${y - 29}T${x - 98} ${y - 30}Q${x - 80} ${y - 60} ${x - 62} ${y - 92}Z`, '#c23b32'));
  put(line(`M${x - 84} ${y - 48}H${x + 84}`, '#f6e9d0', 5, ' stroke-dasharray="9 9"') + line(`M${x - 73} ${y - 66}H${x + 73}`, '#f0b429', 4));
  put(rect(x - 70, y - 104, 140, 13, '#8a5a3c', 5));
  put(circ(x - 12, y - 111, 8, '#f59a1b') + circ(x + 6, y - 111, 8, '#f59a1b') + circ(x - 3, y - 122, 8, '#f59a1b'));
  lights.push(path(`M${x - 92} ${y - 30}Q${x - 70} ${y - 22} ${x - 48} ${y - 30}T${x} ${y - 29}T${x + 48} ${y - 30}T${x + 92} ${y - 30}L${x + 84} ${y - 24}H${x - 84}Z`, GLOW));
}

/** 黒いマスの新聞社: 窓のならびが、クロスワード。明かりのつかない窓は、黒いマス */
function shinbunsha() {
  at('story:tate-wa-otto');
  const [x, y] = [1082, 462];
  put(rect(x - 62, y - 132, 124, 134, '#f1ead8', 3) + rect(x - 68, y - 140, 136, 11, '#4a4f5b', 3));
  const rows = ['.#...', '...#.', '#...#', '.#...'];
  rows.forEach((r, j) => [...r].forEach((c, i) => {
    const [wx, wy] = [x - 53 + i * 22, y - 122 + j * 22];
    put(rect(wx, wy, 18, 18, c === '#' ? '#14181a' : '#fffdf6', 1));
    if (c !== '#') lights.push(rect(wx, wy, 18, 18, GLOW, 1));
  }));
  put(rect(x - 15, y - 30, 30, 32, '#7a5b41', 2) + circ(x + 9, y - 13, 2.4, '#f1d9a0'));
  // 夫のえんぴつは立ち、妻のえんぴつは寝ている
  put(rect(x + 72, y - 62, 10, 52, '#e0a21a') + path(`M${x + 72} ${y - 62}l5-13 5 13Z`, '#f0c8a0') + rect(x + 72, y - 14, 10, 10, '#d5482f'));
  put(rect(x - 104, y - 10, 34, 10, '#3f9a6b') + path(`M${x - 104} ${y - 10}l-12 5 12 5Z`, '#f0c8a0') + rect(x - 74, y - 10, 9, 10, '#d5482f'));
}

export function drawKaitei() {
  land(rect(-720, 0, 2880, 560, '#6fa9c6') + deeps(-720, 2160, 'wide', 0));
  for (const x of [122, 362, 600, 842, 1082, 1320]) ledge(x, 196);
  // The floor of the lower row, in one piece from edge to edge.
  const wavy = (y: number, step: number, up: number) => `M-720 ${y}q${step / 2} ${-up} ${step} 0${`t${step} 0`.repeat(2880 / step - 1)}`;
  put(path(`${wavy(506, 160, 8)}V522${Array.from({ length: 24 }, (_, i) => `L${2160 - (i + 1) * 120} ${522 + [0, 9, -5, 6][i % 4]!}`).join('')}Z`, ROCK) + path(`${wavy(457, 240, 10)}V507H-720Z`, SAND));
  put(line([[30, 486], [176, 494], [318, 480], [420, 498], [548, 488], [700, 478], [784, 496], [1010, 490], [1140, 482], [1262, 496], [1396, 484]].map(([x, y]) => `M${x} ${y}h${12 + (x! % 3) * 5}`).join(''), SAND_DARK, 4));
  ferry();
  anchor();
  for (const [x, y, h] of [[20, 194, 116], [236, 192, 78], [478, 196, 62], [716, 196, 138], [962, 198, 54], [1420, 192, 104]] as const) weed(x, y, h);
  for (const [x, y, h] of [[26, 470, 96], [178, 466, 50], [716, 472, 128], [1198, 470, 46], [1420, 466, 108]] as const) weed(x, y, h);
  for (const [x, y, what] of FREE) EMPTY[what](x, y);
  soba();
  ashi();
  shinbunsha();
  karuta();
  kani();
  eiga();
  futago();
  tako();
  ika();
  omori();
  ryogae();
  honke();
  at();
  busStop();
  boot();
  lampPost();
  // Shells, stars and pebbles.
  const star = (x: number, y: number) => path(`M${x} ${y - 11}l3 8 9 0-7 6 3 9-8-5-8 5 3-9-7-6 9 0Z`, '#f08a4a');
  put(star(318, 494) + star(1244, 484) + star(712, 500) + [[140, 492], [544, 476], [894, 494], [1042, 500], [1380, 492]].map(([x, y]) => oval(x!, y!, 9, 5, '#f2e2d8') + line(`M${x! - 4} ${y! - 2}l2 5M${x! + 2} ${y! - 3}v6`, '#cf9f8f', 1.5)).join(''));
  school(160, 284, '#f7a63c', [[0, 0], [34, -14], [38, 14], [70, -2], [74, -26], [104, 16], [108, -12]]);
  school(832, 294, '#d8ecf4', [[0, 0], [28, -12], [32, 12], [58, 0], [86, -10]], 0.85);
  school(1226, 300, '#ffd21e', [[0, 0], [30, 13], [52, -8]], 0.9);
  bubbles([[194, 70, 5], [186, 48, 3.5], [202, 34, 7], [500, 300, 4], [512, 282, 6], [504, 260, 3], [760, 330, 3.5], [770, 310, 5.5], [1002, 250, 4], [1014, 228, 6], [1262, 76, 3.5], [1252, 54, 5], [1266, 30, 7], [52, 318, 4], [62, 300, 6], [1372, 316, 5], [1360, 292, 3.5]]);
}
