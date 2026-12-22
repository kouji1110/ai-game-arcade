import type { Picks } from './issues';

/**
 * The big picture of each front page, 960×540, in greys and black. Only the right boot is yellow.
 * A right boot points to the right and a left boot to the left (on the water a left one turns yellow).
 */
const K = '#0f1014';
const D = '#3d4049';
const G = '#8b8e9a';
const M = '#b9bcc6';
const L = '#d9dbe2';
const W = '#ffffff';
const Y = '#ffe500';

const r = (x: number, y: number, w: number, h: number, fill: string, rx = 0) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${fill}"/>`;
const c = (x: number, y: number, rad: number, fill: string) => `<circle cx="${x}" cy="${y}" r="${rad}" fill="${fill}"/>`;
const p = (d: string, fill: string, stroke = 'none', sw = 0) => `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round"/>`;
const at = (x: number, y: number, s: number, body: string, flip = false, turn = 0) =>
  `<g transform="translate(${x} ${y}) scale(${flip ? -s : s} ${s}) rotate(${turn})">${body}</g>`;
const mix = (n: number) => {
  const x = Math.sin(n * 91.7 + 4.1) * 43758.5453;
  return x - Math.floor(x);
};
const many = (n: number, f: (i: number) => string) => Array.from({ length: n }, (_, i) => f(i)).join('');

/** Foot at 0,0; about 90 wide and 100 tall. */
const bootShape = 'M-34 -100h46v56q4 12 26 18 22 6 22 22v4h-94z';
const boot = (x: number, y: number, s: number, side: 'right' | 'left', fill = side === 'right' ? Y : G, turn = 0) =>
  at(x, y, s, p(bootShape, fill, K, 6) + p('M-34 -84h46', 'none', K, 5) + r(-37, -6, 100, 12, K, 4), side === 'left', turn);

const snow = (n: number, seed = 0) => many(n, (i) => c(mix(i + seed) * 960, mix(i + seed + 300) * 470, 2 + mix(i + 600) * 3.5, W));

interface Who { x: number; y: number; h: number; k: number; face?: 1 | -1; arm?: 'point' | 'up' | 'wide' }
/** Townspeople: no two built alike (k picks the build, the coat and the hat). Seen from the side or from behind. */
function who({ x, y, h, k, face = 1, arm }: Who): string {
  const w = 0.2 + mix(k) * 0.16;
  const coat = [K, D, G, M, D, K][k % 6];
  const long = 0.3 + mix(k + 9) * 0.22;
  const hat = k % 5;
  const s = h / 100;
  const half = w * 50;
  const hem = -12 - (0.52 - long) * 40;
  const legs = p(`M${-half * 0.5} ${hem}V-2h7M${half * 0.4} ${hem}V-2h7`, 'none', K, 6);
  const body = p(`M${-half * 0.6} -74Q0 -80 ${half * 0.6} -74L${half} ${hem}H${-half}Z`, coat);
  const neck = k % 3 === 0 ? r(-half * 0.6 - 1, -77, half * 1.2 + 2, 7, W, 3) + r(-half * 0.6 - 1, -75, 6, 20, W, 2) : '';
  const head = c(1, -87, 9.5, '#f0e4d8') + p('M-9 -87a10 10 0 0 1 18 -5l-9 1q-3 6 -5 8z', k % 4 === 1 ? M : K);
  const top = hat === 0 ? p('M-11 -91q1 -13 12 -13t11 13z', D) + c(1, -104, 3.5, W)
    : hat === 1 ? r(-14, -95, 30, 4, K, 2) + r(-8, -107, 18, 13, K, 3)
    : hat === 2 ? c(-9, -94, 5, K) : '';
  const bag = k % 7 === 3 ? r(half - 3, -44, 15, 19, L, 2) + p(`M${half - 1} -44q6 -9 11 0`, 'none', K, 2) : '';
  const limb = arm === 'point' ? p(`M${half * 0.3} -66L${half + 20} -60`, 'none', coat, 8) + c(half + 22, -60, 4, '#f0e4d8')
    : arm === 'up' ? p(`M${half * 0.4} -68L${half + 8} -100`, 'none', coat, 8) + c(half + 9, -103, 4, '#f0e4d8')
    : arm === 'wide' ? p('M-46 -66H46', 'none', coat, 9) + c(-49, -66, 4.5, '#f0e4d8') + c(49, -66, 4.5, '#f0e4d8') : '';
  return at(x, y, s, legs + body + neck + head + top + bag + limb, face < 0);
}

/** The bridge from the bank: the left half dark (緑), the right half light (青), seen flat. */
const bridge = (y: number) =>
  r(0, y, 480, 26, D) + r(480, y, 480, 26, M) + many(25, (i) => r(i * 40 + 6, y - 58, 7, 58, i < 12 ? D : M)) + r(0, y - 64, 480, 10, D) + r(480, y - 64, 480, 10, M) +
  r(110, y + 26, 30, 520, D) + r(820, y + 26, 30, 520, M) + r(462, y + 26, 18, 520, D) + r(480, y + 26, 18, 520, M);
const river = (y: number) => r(0, y, 960, 540 - y, G) + many(16, (i) => r(mix(i) * 900, y + 14 + mix(i + 50) * (520 - y), 40 + mix(i + 9) * 60, 4, M, 2));

const stand = (x: number, y: number) => r(x - 62, y - 70, 124, 14, K, 3) + p(`M${x - 44} ${y - 56}V${y}M${x + 44} ${y - 56}V${y}`, 'none', K, 10);
const glass = (x: number, y: number) => r(x - 74, y - 64, 148, 64, D, 4) + r(x - 74, y - 218, 148, 154, '#eef1f7') + p(`M${x - 74} ${y - 64}V${y - 218}H${x + 74}V${y - 64}`, 'none', K, 6) + p(`M${x - 50} ${y - 170}l28 -28M${x - 50} ${y - 140}l44 -44`, 'none', W, 5);
const hallRoom = () =>
  r(0, 0, 960, 540, L) + r(0, 430, 960, 110, M) +
  many(5, (i) => r(40 + i * 190, 60, 130, 170, W) + r(100 + i * 190, 60, 8, 170, M)) + r(0, 262, 960, 16, W);
const scarecrow = (x: number, y: number, h: number, k: number, o: { boot?: string; bare?: boolean } = {}) => {
  const hat = k % 3;
  const coat = [G, D, M, K, G][k % 5];
  return at(x, y, h / 200,
    p('M0 -8V-150', 'none', '#6d5f4b', 11) + p('M-66 -128H66', 'none', '#6d5f4b', 9) +
    p('M-62 -140H62l4 26H30V-46H-30v-68H-66Z', coat) + many(3, (i) => r(-22 + i * 17, -104, 5, 44, W)) +
    p('M-66 -138l-13 -9M-66 -126l-15 3M66 -138l13 -9M66 -126l15 3', 'none', '#a9977a', 5) +
    c(0, -166, 22, '#efe4cf') + p('M-9 -169h.1M9 -169h.1', 'none', K, 6) + p(k % 2 ? 'M-7 -157q7 6 14 0' : 'M-7 -156h14', 'none', K, 3) +
    (hat === 0 ? p('M-40 -178h80l-26 -10q-2 -22 -14 -22t-14 22z', '#a9977a') : hat === 1 ? r(-34, -184, 68, 7, K, 3) + r(-19, -208, 38, 26, K, 5) : p('M-26 -176q2 -30 26 -30t26 30z', D)) +
    (o.bare ? '' : boot(-2, 6, 0.5, 'right', o.boot ?? Y)),
  );
};
/** The real one stands like the others; only a white breath gives him away. */
const owner = (x: number, y: number, h: number, breath: boolean) => who({ x, y, h, k: 6, arm: 'wide' }) + (breath ? c(x + h * 0.17, y - h * 0.86, h * 0.035, W) + c(x + h * 0.24, y - h * 0.9, h * 0.05, W) : '');

const tortoise = (x: number, y: number, s: number, flip = false) =>
  at(x, y, s,
    p('M-52 -4v-20M34 -4v-20M-30 -2v-18M56 -2v-18', 'none', D, 17) + p('M74 -34q24 -10 30 -34 4 -22 24 -18 20 6 14 24 -8 26 -46 46z', G) + c(132, -72, 4, K) + p('M128 -58q9 2 13 -4', 'none', K, 3) +
    p('M-80 -20Q-84 -112 4 -114 88 -112 88 -20Z', D) + p('M-42 -98l24 30h44l26 -30M-18 -68l-20 46M26 -68l22 46M-38 -22M-78 -52l36 -2M86 -52l-34 -2', 'none', M, 5) + r(-86, -26, 180, 12, K, 6), flip);

const clock = (x: number, y: number, rad: number, h: number, m: number) => {
  const hand = (turn: number, len: number, w: number, colour = K) => p(`M${x} ${y}L${(x + Math.sin(turn * Math.PI * 2) * len).toFixed(1)} ${(y - Math.cos(turn * Math.PI * 2) * len).toFixed(1)}`, 'none', colour, w);
  return c(x, y, rad, K) + c(x, y, rad * 0.88, W) + many(12, (i) => { const a = (i / 12) * Math.PI * 2; return c(x + Math.sin(a) * rad * 0.74, y - Math.cos(a) * rad * 0.74, i % 3 ? rad * 0.025 : rad * 0.05, K); }) + hand((h + m / 60) / 12, rad * 0.44, rad * 0.09) + hand(m / 60, rad * 0.68, rad * 0.055) + c(x, y, rad * 0.07, K);
};

const night = (y: number) => r(0, 0, 960, y, '#23252e') + many(40, (i) => c(mix(i) * 960, mix(i + 77) * y * 0.7, 1.5 + mix(i + 5) * 2, W));
const print = (x: number, y: number, s: number, turn: number) => at(x, y, s, p('M-9 -26q10 -8 19 0 5 14 -1 26 2 14 -3 22 -8 6 -13 0 1 -14 -2 -24 -4 -12 0 -24z', G), false, turn);

const DRAW: readonly ((q: Picks) => string)[] = [
  // 1: found
  () => r(0, 0, 960, 540, L) + r(0, 0, 960, 250, '#e9ebf0') + p('M0 250Q160 170 330 235T700 220 960 246V330H0Z', M) + river(410) + bridge(384) +
    boot(480, 384, 1.75, 'right') + who({ x: 250, y: 384, h: 190, k: 1, arm: 'point' }) + many(5, (i) => who({ x: 690 + i * 54, y: 384, h: 150 + mix(i) * 44, k: i + 2, face: -1 })) + who({ x: 130, y: 384, h: 158, k: 8 }) + snow(26),
  // 2: too many people
  (q) => q[0] === 'a'
    ? hallRoom() + glass(300, 470) + boot(296, 402, 1.15, 'right') + many(9, (i) => who({ x: 420 + i * 62, y: 484 + (i % 2) * 14, h: 200 + mix(i + 3) * 60, k: i, face: -1 })) + who({ x: 130, y: 490, h: 236, k: 11, arm: 'up' })
    : r(0, 0, 960, 540, L) + p('M0 270Q240 180 480 250T960 240V360H0Z', M) + river(430) + bridge(404) + stand(480, 404) + boot(478, 334, 1.05, 'right') + many(6, (i) => who({ x: 36 + i * 62, y: 404, h: 160 + mix(i + 3) * 56, k: i })) + many(6, (i) => who({ x: 612 + i * 62, y: 404, h: 160 + mix(i + 13) * 56, k: i + 7, face: -1 })) + snow(30, 40),
  // 3: gone
  (q) => {
    const note = (x: number, y: number) => at(x, y, 1, r(-52, -34, 104, 66, W, 2) + p('M-36 -14h70M-36 2h54M-36 18h30', 'none', K, 5), false, -5);
    return q[0] === 'a'
      ? r(0, 0, 960, 540, '#2c2e38') + many(5, (i) => r(40 + i * 190, 60, 130, 170, '#474a57')) + r(0, 430, 960, 110, '#1d1f27') + p('M480 0L200 540H760Z', '#474a57') + glass(480, 480) + note(480, 380)
      : night(400) + river(430) + bridge(404) + p('M480 0L330 404H630Z', '#474a57') + stand(480, 404) + note(480, 306) + snow(50, 90);
  },
  // 4: nobody's boot, and the footprints
  (q) => {
    const from = q[0] === 'a' ? hallDoor() : r(380, 90, 200, 14, K, 3) + p('M410 104V176M550 104V176', 'none', K, 10);
    const trail = many(13, (i) => print(500 + Math.sin(i * 0.62) * (30 + i * 13), 196 + i * i * 2.05 + i * 3, 0.36 + i * 0.12, 180 - Math.cos(i * 0.62) * 24));
    const crowd = q[2] === 'a'
      ? many(4, (i) => who({ x: 80 + i * 84, y: 420 + (i % 2) * 50, h: 210 + mix(i) * 50, k: i + 3, arm: i % 2 ? 'point' : undefined })) + boot(720, 330, 0.7, 'left') + boot(840, 390, 0.8, 'left') + boot(780, 500, 0.95, 'left')
      : many(4, (i) => who({ x: 70 + i * 74, y: 350 + (i % 2) * 60, h: 190 + mix(i) * 50, k: i + 3 })) + many(3, (i) => who({ x: 760 + i * 80, y: 360 + (i % 2) * 60, h: 190 + mix(i + 7) * 50, k: i + 9, face: -1 }));
    return r(0, 0, 960, 540, '#eef0f4') + r(0, 0, 960, 150, M) + from + trail + crowd;
  },
  // 5: ten scarecrows (one breathes)
  (q) => r(0, 0, 960, 540, '#e9ebf0') + p('M0 210Q200 130 430 200T960 170V300H0Z', M) + r(0, 290, 960, 250, '#f7f8fa') + many(9, (i) => r(0, 330 + i * 26, 960, 3, L)) +
    many(10, (i) => (i === 6 ? owner(56 + i * 94, 424, 176, true) + boot(56 + i * 94 + 8, 430, 0.42, 'right') : scarecrow(56 + i * 94, 424 + (i % 2) * 12, 190 + mix(i) * 26, i))) +
    (q[3] === 'b' ? many(16, (i) => r(i * 62 + 8, 456, 12, 74, D, 2)) + r(0, 472, 620, 10, D) + r(0, 502, 620, 10, D) + p('M620 477q80 20 170 0t170 4', 'none', D, 3) : many(9, (i) => print(80 + i * 62, 516 - (i % 2) * 14, 0.5, 84))),
  // 6: number seven
  (q) => {
    const others = [0, 1, 2, 4, 5].map((i) => scarecrow(100 + i * 152, 440, 270, i + 1, q[4] === 'b' && i < 4 ? { bare: true } : {})).join('');
    const boots = q[4] === 'b' ? [0, 1, 2].map((i) => boot(100 + i * 152, 512, 0.62, 'right')).join('') + boot(620, 506, 0.72, 'right') : boot(568, 446, 0.62, 'right');
    const say = q[4] === 'a' ? p('M640 150l34 -26M652 176l46 -10M650 204l42 8', 'none', K, 9) : '';
    return r(0, 0, 960, 540, '#e9ebf0') + p('M0 230Q240 150 480 214T960 190V340H0Z', M) + r(0, 330, 960, 210, '#f7f8fa') + others + owner(560, 440, 290, true) + boots + say + (q[4] === 'a' ? who({ x: 860, y: 520, h: 300, k: 2, face: -1, arm: 'point' }) : who({ x: 900, y: 530, h: 250, k: 8, face: -1, arm: 'point' }));
  },
  // 7: given back, or bought
  (q) => q[5] === 'a'
    ? r(0, 0, 960, 540, '#e9ebf0') + p('M0 240Q240 160 480 224T960 200V360H0Z', M) + r(0, 340, 960, 200, '#f7f8fa') + scarecrow(480, 460, 380, 7) + who({ x: 250, y: 478, h: 270, k: 6, arm: 'point' }) + who({ x: 700, y: 478, h: 262, k: 11, face: -1, arm: 'up' }) + many(11, (i) => (Math.abs(i - 5) < 2 ? '' : who({ x: 20 + i * 94, y: 530, h: 170 + mix(i) * 40, k: i + 20, face: i < 5 ? 1 : -1 })))
    : r(0, 0, 960, 540, L) + r(0, 430, 960, 110, M) + r(60, 40, 840, 60, K, 4) + many(8, (i) => r(60 + i * 105, 100, 105, 36, i % 2 ? W : G)) + r(90, 170, 420, 14, D) + r(90, 290, 420, 14, D) + many(4, (i) => boot(150 + i * 104, 290, 0.8, 'left')) + r(130, 330, 340, 60, W, 6) + p('M160 352h280M160 370h170', 'none', K, 6) + who({ x: 640, y: 500, h: 300, k: 6 }) + boot(760, 500, 1.15, 'right') + boot(876, 500, 1.15, 'left'),
  // 8: lights on the water, or the race
  (q) => q[6] === 'a'
    ? night(290) + bridge(226) + r(0, 290, 960, 250, '#15161c') +
      many(12, (i) => { const x = 46 + i * 79; return c(x, 128, 34, '#4d5060') + boot(x + 6, 164, 0.5, 'left', W) + at(x + 6, 350, 1, `<g transform="scale(1 -1)">${boot(0, 0, 0.72, 'left', Y)}</g>`) + r(x - 44, 412 + (i % 3) * 9, 66, 3, '#15161c'); })
    : r(0, 0, 960, 540, L) + p('M0 270Q240 180 480 250T960 240V360H0Z', M) + river(440) + bridge(414) +
      many(4, (i) => { const x = 170 + i * 180; const y = 400 - (i % 2) * 42; return who({ x, y: y - 6, h: 220 + mix(i) * 30, k: i + 1, face: -1, arm: 'up' }) + boot(x + 4, y + 10, 0.62, 'left'); }) + tortoise(890, 414, 0.62, true) + boot(850, 414, 0.3, 'left'),
  // 9: midnight, twice
  (q) => night(430) + r(0, 430, 960, 110, D) + r(468, 330, 24, 130, K) + clock(480, 210, 158, q[7] === 'a' ? 12 : 11, q[7] === 'a' ? 0 : 57) +
    (q[7] === 'a' ? many(8, (i) => who({ x: (i < 4 ? 50 : 390) + i * 72, y: 500 + (i % 2) * 12, h: 190 + mix(i + 2) * 50, k: i + 1, face: i < 4 ? 1 : -1, arm: i % 3 === 0 ? 'up' : undefined })) : p('M640 500V250M700 500V250' + many(6, (i) => `M640 ${290 + i * 38}h60`), 'none', M, 9) + who({ x: 662, y: 372, h: 200, k: 1, face: -1, arm: 'up' }) + many(3, (i) => who({ x: 70 + i * 90, y: 506, h: 210 + mix(i) * 40, k: i + 5 }))) + snow(40, 400),
  // 10: New Year
  (q) => r(0, 0, 960, 540, L) + c(480, 400, 250, W) + many(18, (i) => { const a = Math.PI + (i / 17) * Math.PI; return p(`M${(480 + Math.cos(a) * 290).toFixed(0)} ${(400 + Math.sin(a) * 290).toFixed(0)}L${(480 + Math.cos(a) * 560).toFixed(0)} ${(400 + Math.sin(a) * 560).toFixed(0)}`, 'none', W, 20); }) + p('M0 400Q240 340 480 396T960 380V540H0Z', M) + r(0, 440, 960, 100, '#f7f8fa') +
    (q[8] === 'a' ? scarecrow(480, 504, 440, 7) : tortoise(440, 500, 2.6) + boot(446, 212, 0.9, 'right')) +
    many(6, (i) => boot((i < 3 ? 60 : 420) + i * 84, 512, 0.6, 'left', W)),
];

function hallDoor(): string {
  return r(250, 0, 460, 150, D) + r(420, 40, 120, 110, K) + r(478, 40, 4, 110, G) + many(2, (i) => r(290 + i * 310, 40, 70, 60, W)) + r(390, 150, 180, 14, G);
}

const ALT: readonly ((q: Picks) => string)[] = [
  () => '橋のまんなかに、黄色い右の長ぐつが1つ。まわりで人が見ている',
  (q) => (q[0] === 'a' ? '役場の玄関のガラスの箱に、右の長ぐつ。前に長い列' : '橋のまんなかの台に右の長ぐつ。両側から来た人が動けない'),
  (q) => `夜。空の${q[0] === 'a' ? 'ガラスの箱' : '台'}に、紙が1枚`,
  () => '雪の上に、右足だけの足あとが続いている',
  () => 'かかしが10人ならび、全員、黄色い右の長ぐつをはいている。7番だけ、息が白い',
  () => 'かかしの列の7番が、田んぼの東のご主人だった',
  (q) => (q[5] === 'a' ? '7番のかかしが、右の長ぐつをはいて立っている' : 'くつ屋の店の中。左の長ぐつがならぶ棚と、左右そろった1足'),
  (q) => (q[6] === 'a' ? '橋に光る左の長ぐつがならび、水には右の長ぐつがうつっている' : '橋の上を、左足だけで走る人たちと、カメ'),
  (q) => (q[7] === 'a' ? '駅の時計が0時をさし、人が手をあげている' : '駅の時計が11時57分をさし、係の人がはしごにのぼっている'),
  (q) => (q[8] === 'a' ? '初日の出と、7番のかかし' : '初日の出と、甲羅に右の長ぐつをのせたカメの部長'),
];

export const pictureAlt = (n: number, picks: Picks): string => ALT[n - 1](picks);
export function drawIssue(n: number, picks: Picks): string {
  return `<svg viewBox="0 0 960 540" role="img" aria-label="${pictureAlt(n, picks)}">${DRAW[n - 1](picks)}</svg>`;
}
