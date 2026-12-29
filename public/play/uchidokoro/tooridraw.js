/*
 * 通りの絵。横に長い1枚の町を、すなおさんが右へ歩く。貼り紙は POST おきに立ち、いちばん右が着く所。
 * 起きたことは、その貼り紙のそばに残る（PROPS）。歩く人のようすは walker(look)。
 */
import { G, K, P, R, T, Y, at, box, croc, dot, f, go, hen, l, man, moth, o, pine, say, squid, trout, word } from './draw.js';

export const POST = 330;
export const postX = (i) => 250 + i * POST;
export const HOME = -230; // 行って帰る通りの、家の所
const W = '#ffffff';
const GROUND = 206;

/* ---- 物 ---- */
const boot = (c = T) => f('M-12 -40H8V-14Q22 -14 24 0H-12Z', c, 3.5) + l('M-12 -32H8', 3);
const broomBoot = (c) => boot(c) + l('M-10 0l-7 9M-2 0l-3 10M6 0l1 10M14 0l5 9', 3.5, '#8a5a34');
const cloth = (wet) => f('M-14 0Q-18 26 -10 38Q0 32 12 38Q18 22 14 0Z', wet ? '#9db9bd' : W, 3) + l('M-6 8V26M5 8V24', 2.4) + (wet ? l('M-8 44v8M4 44v8', 4, '#4d86a8') : '');
const elephant = (wet) => l('M-52 -30V0M-26 -28V0M14 -28V0M38 -30V0', 21) + l('M-52 -30V-4M-26 -28V-4M14 -28V-4M38 -30V-4', 13, '#a9b2b5') + f('M-72 -54Q-74 -108 -14 -108Q44 -108 50 -66Q50 -22 -8 -22Q-70 -22 -72 -54Z', '#a9b2b5') + l('M-72 -66Q-86 -58 -82 -38', 5) + f('M26 -76Q24 -122 62 -120Q98 -118 96 -80Q94 -66 90 -56Q92 -30 110 -34L114 -22Q78 -10 74 -46Q46 -46 26 -76Z', '#a9b2b5') + f('M40 -110Q8 -118 6 -84Q8 -54 36 -58Q48 -80 40 -110Z', '#c6ccd0') + dot(72, -90, 3.6) + f('M76 -56Q86 -46 98 -50Q90 -58 86 -64Z', W, 3) + l('M30 -52Q44 -30 62 -46', 5, R) + o(47, -32, 11, 11, Y, 3) + (wet ? l('M-60 -14v10M-34 -10v10M4 -10v10M112 -16v12', 4, '#4d86a8') + l('M120 -40l12 -6M122 -30h13', 3.5, '#4d86a8') : '');
const doctor = () => `<g opacity="0.86">${man({ x: 0, y: 0, robe: W, hair: 'old', m: 'shut', feet: false, hands: [[-24, -36], [30, -52]], over: l('M-6 -72Q0 -46 18 -46T30 -54', 3.5, R) })}${f('M-24 -17Q-20 6 -10 -4Q0 8 8 -4Q18 8 25 -17Z', W)}</g>` + `<ellipse cx="3" cy="-132" rx="17" ry="5" fill="none" stroke="${Y}" stroke-width="4"/>`;
const bed = (inside = '') => l('M-66 -34V-70M66 -34V-52', 7) + `<g clip-path="url(#neru)">${inside}</g><clipPath id="neru"><rect x="-110" y="-160" width="230" height="126"/></clipPath>` + f('M-66 -46H66V-22H-66Z', '#a9774a') + f('M-22 -58Q20 -72 64 -50V-30H-30Q-34 -48 -22 -58Z', R) + l('M-6 -60L-4 -32M24 -62L26 -32M46 -56L48 -32', 3, P) + o(-46, -10, 13, 13, P) + o(46, -10, 13, 13, P) + dot(-46, -10, 3) + dot(46, -10, 3);
const pillow = f('M-64 -50Q-66 -66 -46 -66Q-24 -66 -24 -52Q-30 -44 -64 -46Z', W, 3);
const asleep = croc(false) + o(38, -50, 6, 6, G) + l('M33 -49H44', 3);
const coin = (x, y) => o(x, y, 9, 9, '#c9ccd0', 3) + word(x, y + 5, '百', 11);
const slice = f('M-14 -2Q-12 -24 0 -24Q12 -24 14 -2L5 -2V16H-5V-2Z', 'rgba(222,190,140,0.55)', 2.5);
const matsutake = (s = 1) => at(0, 0, s, f('M-7 0V-26H7V0Q0 4 -7 0Z', '#ead2a8', 3) + f('M-22 -24Q-18 -46 0 -46Q18 -46 22 -24Q0 -16 -22 -24Z', '#a9774a', 3) + l('M-10 -32L-4 -36M4 -38L10 -33', 2.6));
const bamboo = () => l('M0 0V-84', 11) + l('M0 -2V-82', 5, G) + l('M-5 -28H5M-5 -54H5', 3) + f('M2 -78Q24 -98 34 -88Q22 -78 2 -76ZM-2 -66Q-24 -84 -32 -72Q-20 -64 -2 -62Z', G, 3);
const pair = () => at(-12, 8, 0.52, pine()) + at(12, 8, 0.6, bamboo()) + f('M-24 4H24L18 22H-18Z', '#cf8a52', 3);
const cakeBox = (flat) => (flat ? f('M-26 14L-22 2L-6 6L10 0L27 6L25 18H-24Z', W, 3.5) + l('M-4 5L-2 18', 5, R) + dot(-28, 10, 4, '#f2c6c0') + dot(29, 14, 4, '#f2c6c0') : box(-23, -16, 46, 34, W, 2, 3.5) + l('M0 -16V18M-23 0H23', 5, R) + f('M0 -16Q-18 -32 -14 -16ZM0 -16Q18 -32 14 -16Z', R, 3));
const flower = (x, c) => at(x, GROUND, 1, l('M0 0V-24', 4, G) + [0, 1, 2, 3, 4].map((i) => o(9 * Math.sin(i * 1.257), -30 - 9 * Math.cos(i * 1.257), 6, 6, c, 2.5)).join('') + o(0, -30, 5, 5, Y, 2));
const pond = (x) => `<ellipse cx="${x}" cy="${GROUND + 8}" rx="84" ry="17" fill="#6fa7bb" stroke="${K}" stroke-width="4"/>` + l(`M${x - 40} ${GROUND + 6}q8 -6 16 0t16 0M${x + 14} ${GROUND + 12}q8 -6 16 0t16 0`, 3, W);
const flame = (x, y, s, d) => at(x, y, s, go('a-fire', f('M-22 0Q-34 -26 -14 -48Q-10 -34 -4 -36Q-8 -62 10 -74Q10 -54 20 -46Q26 -40 24 -26Q34 -34 30 -46Q46 -20 26 0Z', R, 3.5) + f('M-8 0Q-14 -16 2 -30Q4 -18 10 -16Q18 -8 12 0Z', Y, 2.5), d));
const tree = (x, h = 1) => at(x, GROUND, h, l('M0 0V-60', 12) + l('M0 -2V-60', 5, '#8a5a34') + f('M-34 -58Q-48 -88 -22 -98Q-14 -124 12 -114Q40 -112 36 -86Q46 -58 16 -56Q-8 -48 -34 -58Z', G));

/* 熊・玉・かご・凧・蛙 */
const FUR = '#8a5a34';
const bearHead = (mu) => o(-24, -122, 10, 10, FUR) + o(24, -122, 10, 10, FUR) + f('M-34 -98Q-34 -126 0 -126Q34 -126 34 -98Q34 -72 0 -72Q-34 -72 -34 -98Z', FUR) + dot(-13, -103, 3.4) + dot(15, -103, 3.4) + (mu ? f('M-20 -86Q-22 -98 1 -98Q24 -98 22 -86Q20 -74 1 -74Q-18 -74 -20 -86Z', W, 3) + o(1, -95, 6, 4, K, 0) + l('M-8 -84Q1 -88 10 -84', 3) : o(1, -87, 15, 12, '#cf9f6c', 3) + o(1, -95, 6, 4, K, 0) + f('M-8 -87Q1 -92 11 -87Q8 -76 1 -76Q-6 -76 -8 -87Z', R, 2.6) + f('M-5 -88L-3 -83L0 -88ZM4 -88L6 -83L9 -88Z', W, 0));
const bear = ({ mu = false, head = false, up = false } = {}) => {
  const arm = (d) => l(d, 22) + l(d, 15, FUR);
  return l('M-18 -8V-4M18 -8V-4', 26) + l('M-18 -8V-4M18 -8V-4', 19, FUR) + f('M-36 -34Q-38 -78 0 -80Q38 -78 36 -34Q34 -6 0 -6Q-34 -6 -36 -34Z', FUR) + f('M-18 -34Q-18 -60 0 -60Q18 -60 18 -34Q14 -16 0 -16Q-14 -16 -18 -34Z', '#cf9f6c', 3) + (head ? '' : up ? arm('M-30 -62L-50 -92M30 -62L50 -92') : arm('M-30 -62L-46 -40M30 -62L48 -44')) + bearHead(mu) + (head ? arm('M-30 -60Q-56 -84 -28 -112M30 -60Q56 -84 28 -112') : '');
};
const ball = (r = 30) => o(0, -r, r, r, R) + f(`M0 ${-2 * r}Q${-r * 0.75} ${-r} 0 0Q${r * 0.75} ${-r} 0 ${-2 * r}Z`, W, 3) + o(0, -r * 1.97, r * 0.26, r * 0.12, Y, 2.5);
const onBall = (body) => ball() + at(0, -57, 0.86, body);
const suitOf = (body) => l('M-9 -18V-4M9 -18V-4', 20) + l('M-9 -18V-4M9 -18V-4', 13, FUR) + body;
const frog = () => l('M-12 -8L-20 0H-8M12 -8L20 0H8', 6) + l('M-12 -8L-19 -1M12 -8L19 -1', 3, G) + f('M-19 -14Q-20 -34 0 -34Q20 -34 19 -14Q14 -3 0 -3Q-14 -3 -19 -14Z', G) + o(-9, -35, 7, 7, W, 3) + o(9, -35, 7, 7, W, 3) + dot(-7, -35, 3) + dot(11, -35, 3) + l('M-9 -19Q1 -13 11 -19', 3);
const kite = (c = R) => l('M0 30q-10 12 0 22t-2 22', 3) + f('M0 -34L26 0L0 34L-26 0Z', c) + f('M0 -34L26 0H-26Z', W, 3) + l('M0 -34V34M-26 0H26', 2.6) + dot(-7, -9, 3) + dot(7, -9, 3);
const octopus = () => f('M-20 -24Q-28 -60 0 -60Q28 -60 20 -24Q32 -14 26 0Q18 -8 13 -14Q11 0 4 0Q2 -8 0 -14Q-2 -8 -4 0Q-11 0 -13 -14Q-18 -8 -26 0Q-32 -14 -20 -24Z', R) + o(-8, -36, 5, 5, W, 2.5) + o(9, -36, 5, 5, W, 2.5) + dot(-8, -36, 2.4) + dot(9, -36, 2.4) + o(1, -25, 4, 4, P, 2.5);
const melon = () => o(0, -14, 24, 14, G) + l('M-18 -18Q0 -26 18 -18M-22 -12Q0 -8 22 -12', 2.6, P) + l('M23 -16l8 -6', 4);
const catchOf = (n) => at(-14, 4, 0.5, squid()) + at(14, 4, 0.55, octopus()) + (n > 2 ? at(-16, 26, 0.62, melon()) + at(14, 20, 0.36, trout()) : '');
/** 手に持つ買い物。2回買うと、2かさねになる */
const load = (n, twice) => l('M0 -14L-14 -32M0 -14L14 -32', 3) + at(0, 6, 1, catchOf(n)) + (twice ? at(6, n > 2 ? 44 : 34, 0.94, catchOf(n)) : '');
const chair = () => l('M-16 0V-28M16 0V-28', 6) + box(-20, -36, 40, 9, '#a9774a', 2, 3) + box(-20, -76, 9, 42, '#a9774a', 2, 3);
const LOG = (h) => l(`M44 -66L-180 ${h}`, 15) + l(`M44 -66L-180 ${h}`, 8, '#a9774a');
const granny = (o2 = {}) => man({ x: 0, y: 0, robe: '#8a7fa8', hair: 'granny', ...o2 });
/** 蛙と木をかついだところ。(0,0) は、すなおさんの足もと。蛙は、うしろの低い所 */
const palanquin = (look) => {
  const up = look.hold === 'kite' || look.hold === 'kite2';
  const h = up ? -66 : -30;
  const t = { mid: 0.52, low: 0.8 }[look.ride];
  const goods = { two: [2], two2: [2, 1], four: [4], four2: [4, 1] }[look.hold];
  const hung = goods ? at(-40, -36, 0.8, load(goods[0])) + (goods[1] ? at(-92, -26, 0.62, load(goods[0])) : '') : '';
  return (look.isu && !t ? at(-70, up ? -72 : -56, 0.6, chair()) : '') + (up ? l('M-164 -70L-176 -152', 3) + at(-178, -172, 0.86, kite()) + (look.hold === 'kite2' ? l('M-160 -70L-128 -160', 3) + at(-124, -182, 0.72, kite(T)) : '') : '') + at(-158, up ? -34 : 0, 0.9, frog()) + hung + LOG(h) + (t ? at(44 - 224 * t, -66 + (h + 66) * t + 6, 0.86, `<g transform="rotate(${up ? 0 : -9})">${look.isu ? at(0, -4, 0.6, chair()) : ''}${at(0, look.isu ? -24 : 0, 1, granny({ sit: true, m: look.ride === 'low' ? 'wow' : 'happy', hands: look.ride === 'low' ? [[-34, -84], [32, -84]] : [[-16, -26], [20, -26]] }))}</g>`) : '');
};

/* ---- 歩く人 ---- */
/** 窓からのぞくおばあちゃん。x は、家の窓の左はし */
const peek = (x) => `<svg x="${x}" y="126" width="40" height="34" viewBox="0 0 40 34">${at(20, 78, 0.6, granny({ m: 'wow' }))}</svg>`;
const MOCHI = f('M-26 0Q-28 -18 0 -20Q28 -18 26 0Q0 5 -26 0Z', W, 3) + f('M-17 -17Q-18 -31 0 -32Q18 -31 17 -17Q0 -13 -17 -17Z', W, 3) + o(0, -36, 7, 6, Y, 3);
const HOLD = {
  rag: (look) => at(30, -52, 0.95, cloth(look.wet)),
  yen: () => coin(32, -58) + coin(48, -66),
  sound: () => l('M30 -56q10 -6 6 -18M42 -50q16 -10 10 -30', 4, Y) + word(40, -90, '♪', 24, K),
  slice: () => at(34, -58, 1, slice),
  smell: () => f('M22 -56Q18 -34 36 -34Q54 -34 48 -56Q36 -50 22 -56Z', '#e9dcc0', 3) + l('M28 -64q-6 -8 0 -14t0 -14M42 -64q-6 -8 0 -14t0 -14', 3.5, '#a9774a'),
  pair: () => at(38, -54, 1, pair()),
  cake: () => at(38, -52, 1, cakeBox(false)),
  flat: () => at(38, -52, 1, cakeBox(true)),
  mochi: () => at(38, -36, 1, MOCHI),
  funa: () => at(40, -46, 0.3, trout('#a9b2b5')),
  kite: () => l('M28 -50L44 -112', 3) + at(48, -140, 0.72, kite()),
  kite2: () => l('M28 -50L44 -112M28 -50L74 -104', 3) + at(82, -128, 0.66, kite(T)) + at(46, -142, 0.72, kite()),
  two: () => at(36, -34, 0.9, load(2)),
  two2: () => at(36, -34, 0.9, load(2, 1)),
  four: () => at(36, -34, 0.9, load(4)),
  four2: () => at(36, -34, 0.9, load(4, 1)),
  ie: () => at(0, -128, 0.54, at(-70, -206, 1, house(0, false) + peek(84))),
};
const legs = (both) => {
  const one = (x, cls, feet = both) => {
    const foot = { boots: f(`M${x - 6} -20H${x + 5}V-8Q${x + 12} -8 ${x + 12} 0H${x - 6}Z`, T, 3), socks: f(`M${x - 6} -20H${x + 5}V-8Q${x + 12} -8 ${x + 12} 0H${x - 6}Z`, W, 3) + l(`M${x - 6} -14H${x + 5}`, 3.5, R), bare: l(`M${x} -20V-3`, 9) + l(`M${x} -20V-3`, 4, P) + f(`M${x - 4} -5Q${x + 10} -8 ${x + 11} 0H${x - 4}Z`, P, 2.6) }[feet];
    return `<g class="${cls}">${foot}</g>`;
  };
  return both === 'one' ? one(-9, 'leg-a', 'boots') + one(9, 'leg-b', 'bare') : one(-9, 'leg-a') + one(9, 'leg-b');
};
export function sunao(look, extra = {}) {
  const hold = look.by === 'kago' ? null : HOLD[look.hold];
  const m = extra.m ?? (look.sour ? 'none' : look.forget ? 'none' : look.run ? 'happy' : '');
  const over =
    (hold ? hold(look) : '') +
    (look.sour ? l('M-10 -94L-2 -90L-10 -87M14 -94L6 -90L14 -87', 3) + f('M-1 -82L5 -80L-1 -77L6 -76L0 -84Z', R, 2.4) : '') +
    (look.forget && !look.sour ? o(-6, -92, 4.4, 4.4, W, 2.6) + o(9, -92, 4.4, 4.4, W, 2.6) + l('M-1 -80H4', 2.6) : '') +
    (look.forget ? word(26, -122, '？', 26, K) : '') +
    (look.crown ? at(0, -116, 0.8, look.crown === 'mochi' ? MOCHI : at(0, -8, 0.42, trout('#a9b2b5'))) : '') +
    (look.ride === 'isu' ? at(0, -122, 0.56, chair() + at(3, -30, 0.86, granny({ sit: true, m: 'happy', hands: [[-16, -26], [20, -26]] }))) : '') +
    (look.moth ? at(2, -128, 0.72, moth()) : '') +
    (look.wet ? l('M-26 -100v10M30 -90v10M-32 -60v10M26 -22v10', 4, '#4d86a8') : '');
  const hands = extra.hands ?? (look.head ? [[-22, -108], [24, -108]] : look.hold === 'ie' || look.ride === 'isu' ? [[-26, -122], [28, -122]] : look.by === 'kago' ? [[-20, -40], [26, -62]] : hold ? [[-22, -36], [27, -48]] : look.run ? [[-34, -58], [34, -64]] : [[-24, -34], [24, -34]]);
  // 着ぐるみに木を付けると、鹿の角に見える
  const crown = look.tree && look.suit ? [-1, 1].map((d) => at(3 + d * 12, -118, 0.6, `<g transform="rotate(32)">${pine()}</g>`, d * 0.6)).join('') + l('M-22 -108Q2 -100 26 -108', 5, R) : look.tree ? at(3, -112, look.tree === 'kuma' ? 0.54 : 0.72, pine() + (look.tree === 'kuma' ? at(4, -40, 0.7, bear({ mu: look.mu })) : at(16, -112, 0.4, hen(Y)))) + l('M-17 -108Q2 -101 21 -106', 5, R) : '';
  if (look.suit) return man({ x: 0, y: 0, robe: FUR, hair: extra.bare ? 'naka' : 'kuma', m, hands, feet: false, plus: suitOf(''), over: `${o(0, -38, 12, 15, '#cf9f6c', 3)}${over}${crown}` });
  return man({ x: 0, y: 0, robe: Y, hair: 'naka', m, hands, feet: false, plus: legs(look.feet), over: over + crown });
}
/** すなおさんと、付いてくるもの。(0,0) が、すなおさんの足もと */
export function walker(look) {
  let out = '';
  if (look.eaten) return `<g class="bob">${at(-20, 0, 1.25, croc(false))}</g>` + go('a-pop', say(-24, -92, 'まっくら', -30, -52, 17), 0.5);
  if (look.croc) out += `<g class="bob late">${at(look.bed ? -176 : -122, 0, 1, croc(true))}</g>`;
  if (look.croc && look.moth) out += at(look.bed ? -120 : -70, -104, 0.8, moth());
  if (look.by?.startsWith('kuma')) {
    const b = bear({ mu: look.by.includes('Mu'), head: look.by.endsWith('Head'), up: look.by.endsWith('Tama') });
    out += `<g class="bob late">${at(-104, 0, 1, look.by.endsWith('Tama') ? onBall(b) : b)}</g>`;
  }
  if (look.by === 'kago') out += palanquin(look);
  if (look.ball) return `<g class="bob">${ball(34) + at(0, -65, 0.94, sunao(look, { m: 'wow', hands: [[-38, -80], [38, -80]] }))}</g>`;
  if (look.by === 'zou' || look.by === 'zouWet') out += `<g class="bob late">${at(-142, 0, 1, elephant(look.by === 'zouWet'))}</g>`;
  if (look.by === 'ghost') out += `<g class="bob late">${at(look.croc ? -210 : -72, -6, 1, doctor())}</g>`;
  if (look.by === 'crocBed') out += `<g class="bob late">${at(-116, 0, 1, bed(pillow + at(-4, -44, 0.62, asleep)) + word(-58, -88, 'ぐう', 22))}</g>`;
  if (look.bed) return out + `<g class="bob">${bed(pillow + at(-38, -38, 0.86, `<g transform="rotate(-14)">${man({ x: 0, y: 44, s: 0.9, robe: Y, hair: 'naka', m: 'shut', feet: false })}</g>`))}</g>`;
  return `${out}<g class="bob">${sunao({ ...look, moth: look.moth && !look.croc })}</g>`;
}

/* ---- 貼り紙のそばに残るもの。(x) は貼り紙の柱 ---- */
const scan = (x, inside) => box(x + 48, 104, 66, 102, '#8b8478', 5) + box(x + 58, 116, 46, 58, K, 3, 3) + l(`M${x + 72} 124q20 2 16 20q-4 18 -18 16q-8 -4 -2 -10q10 -2 4 -14`, 3, W)+ inside + man({ x: x + 146, robe: W, hair: 'old', flip: true, hands: [[-24, -34], [28, -62]] });
const PROPS = {
  sweep: (x) => go('a-side', at(x + 66, GROUND, 1, broomBoot(T)) + at(x + 104, GROUND, 1, broomBoot(T)), 0) + l(`M${x + 134} 200q8 -8 14 0M${x + 40} 198q6 -8 12 0`, 3),
  pond: (x) => pond(x + 100),
  koi: (x) => pond(x + 100) + [0, 1, 2].map((i) => go('a-hop', at(x + 92 + i * 46, GROUND - 6, 0.5, trout(i === 1 ? W : R)), i * 0.2)).join(''),
  pondHana: (x) => pond(x + 100) + [18, 38, 170, 188].map((d, i) => go('a-rise', flower(x + d, [R, W, T, R][i]), i * 0.12)).join(''),
  pondZou: (x) => pond(x + 100) + [18, 180].map((d, i) => flower(x + d, [R, W][i])).join('') + at(x + 104, GROUND, 0.9, elephant(false)) + go('a-pop', say(x + 180, 82, 'きれい', x + 176, 116, 17), 0.5),
  take: (x) => box(x + 46, 128, 110, 78, '#a9774a') + [74, 102, 130].map((d) => at(x + d, 128, 0.72, matsutake())).join('') + box(x + 62, 146, 78, 28, W, 2, 3) + word(x + 101, 166, '2000円', 18),
  chiku: (x) => box(x + 46, 142, 120, 64, '#a9774a') + at(x + 80, 142, 0.7, pine()) + at(x + 130, 142, 0.9, bamboo()) + box(x + 62, 156, 88, 28, W, 2, 3) + word(x + 106, 176, '2本200円', 17),
  garden: (x) => [30, 58, 86, 114].map((d, i) => flower(x + d, [R, W, Y, T][i])).join('') + at(x + 70, 120, 0.7, moth()),
  chase: (x) => go('a-flyaway', at(x + 214, 90, 0.9, moth()), 0) + go('a-hop', at(x + 124, GROUND - 14, 1, croc(true)), 0),
  shinsatsu: (x) => at(x + 104, GROUND, 1, croc(true)) + go('a-poke', at(x + 214, GROUND, 1, man({ x: 0, y: 0, flip: true, robe: W, hair: 'old', m: 'shut', feet: false, hands: [[-24, -36], [34, -54]], over: l('M34 -54L52 -62', 4) + `<ellipse cx="3" cy="-132" rx="17" ry="5" fill="none" stroke="${Y}" stroke-width="4"/>` })), 0),
  crocBoots: (x) => go('a-hop', at(x + 120, GROUND - 8, 1, croc(true)) + at(x + 98, GROUND + 2, 0.7, boot(T)) + at(x + 138, GROUND + 2, 0.7, boot(T)), 0),
  mochi: (x) => at(x + 70, GROUND, 1.1, MOCHI),
  mochiKuma: (x) => at(x + 60, GROUND, 1.1, MOCHI) + at(x + 136, GROUND, 1, bear()),
  tama: (x) => go('a-in-l', at(x + 120, GROUND, 1, ball(34)) + l(`M${x + 44} 176H${x + 70}M${x + 40} 194H${x + 66}`, 4), 0),
  ikaya: (x) => at(x + 84, 166, 0.86, squid()) + box(x + 46, 156, 82, 50, '#a9774a') + at(x + 142, 138, 0.62, kite(T)) + box(x + 58, 166, 58, 28, W, 2, 3) + word(x + 87, 187, '凧', 21),
  sakana: (x) => man({ x: x + 84, y: 196, robe: T, hair: 'towel', m: 'happy' }) + box(x + 42, 156, 106, 50, '#a9774a') + at(x + 62, 158, 0.5, squid()) + at(x + 94, 158, 0.5, octopus()) + at(x + 126, 158, 0.6, melon()) + at(x + 96, 182, 0.6, trout()),
  isuya: (x) => man({ x: x + 128, robe: G, hair: 'towel', m: 'happy' }) + at(x + 66, GROUND, 0.9, chair()) + at(x + 66, 174, 0.9, chair()),
  isuGran: (x) => man({ x: x + 134, robe: G, hair: 'towel', m: 'happy', hands: [[-30, -52], [26, -34]] }) + at(x + 72, GROUND, 0.9, chair() + at(3, -30, 0.95, granny({ sit: true, m: 'happy', hands: [[-16, -26], [26, -46]] }))),
  xray: (x) => scan(x, f(`M${x + 78} 146q10 -6 8 4q-4 8 -10 4Z`, G, 1.5)),
  xrayAme: (x) => scan(x, o(x + 78, 142, 5, 5, R, 1.5) + o(x + 84, 152, 5, 5, Y, 1.5)),
  xrayNashi: (x) => scan(x, ''),
  got: () => '',
  bench: (x) => go('a-pop', say(x + 86, 96, 'ぐしゃ', x + 34, 138, 19), 0.2),
  vinegar: (x) => box(x + 46, 160, 88, 46, '#a9774a') + [66, 90, 114].map((d) => f(`M${x + d - 8} 138H${x + d + 8}L${x + d + 6} 160H${x + d - 6}Z`, '#e8dca8', 3)).join('') + box(x + 146, 156, 30, 50, '#e8dca8', 6) + word(x + 161, 190, '酢', 22),
};

/* ---- 着く所。(0) は、すなおさんが止まる所。end で絵が変わる ---- */
const house = (x, open, name = '') => f(`M${x - 14} 104L${x + 70} 48L${x + 154} 104Z`, T) + box(x, 104, 140, 102, P) + (open ? box(x + 22, 128, 44, 78, '#6b4a2c') : box(x + 22, 128, 44, 78, '#a9774a') + dot(x + 58, 168, 3.4)) + box(x + 84, 126, 40, 34, '#ffe9a8') + l(`M${x + 104} 126V160M${x + 84} 143H${x + 124}`, 3) + (name ? word(x + 44, 120, name, 13) : '');
const FRIEND = (m, hands, x = 60, over = '') => man({ x, robe: R, hair: 'bun', m, flip: true, hands, over });
const bus = (x, inside = '') => f(`M${x - 84} 188V108Q${x - 84} 92 ${x - 68} 92H${x + 72}Q${x + 86} 92 ${x + 88} 110L${x + 94} 150V188Z`, R) + [0, 1, 2].map((i) => box(x - 72 + i * 46, 106, 38, 34, '#dbe9ea', 4, 3)).join('') + inside + box(x + 66, 106, 20, 78, '#dbe9ea', 3, 3) + l(`M${x - 84} 160H${x + 62}`, 4, P) + o(x - 48, 190, 17, 17, K, 0) + o(x + 44, 190, 17, 17, K, 0) + o(x - 48, 190, 7, 7, P, 0) + o(x + 44, 190, 7, 7, P, 0);
const stop = (x) => l(`M${x} 206V112`, 6) + o(x, 98, 20, 20, W) + word(x, 106, '停', 23);
const burning = (x, k = 1) => house(x, false) + (k ? [[10, 104, 0.9], [66, 66, 1], [122, 104, 0.9], [44, 206, 0.7], [104, 128, 0.7]].map(([dx, y, s], i) => flame(x + dx, y, s * k, i * 0.1)).join('') : l(`M${x + 40} 44q-12 -14 0 -26M${x + 84} 40q-12 -14 0 -26`, 5, '#8b8478'));
const owner = (x, m, hands = [[-24, -34], [26, -64]]) => man({ x, robe: '#8a7fa8', hair: 'towel', m, flip: true, hands });
const at0 = (look, x = 0, extra = '') => at(x, GROUND, 1, walker(look)) + extra;
const pool = (inside = '') => `<ellipse cx="150" cy="${GROUND + 6}" rx="96" ry="20" fill="#6fa7bb" stroke="${K}" stroke-width="4"/>` + inside + (inside ? f(`M54 ${GROUND + 6}H246Q240 ${GROUND + 26} 150 ${GROUND + 26}Q60 ${GROUND + 26} 54 ${GROUND + 6}Z`, '#6fa7bb', 0) + l(`M54 ${GROUND + 6}Q60 ${GROUND + 26} 150 ${GROUND + 26}Q240 ${GROUND + 26} 246 ${GROUND + 6}`, 4) : '') + l('M92 215q8 -6 16 0t16 0M170 219q8 -6 16 0t16 0', 3, W);

/* 行って帰る通りの、向こうの家。gone: おばあちゃんが出かけた、away: 家ごとない */
const FAR = (gone, away) => (away ? l('M96 206h18M130 206h14M176 206h24', 6, '#8a5a34') + word(150, 186, '？', 30) : house(110, gone) + (gone ? '' : at(80, GROUND, 1, granny({ flip: true, hands: [[-20, -30], [26, -40]], over: l('M26 -40V0', 5, FUR) }))));
const kin = (x, m, hands) => man({ x, robe: T, hair: 'bun', m, hands });
/* 芝居小屋。who: 舞台の上、fans: お客さんのうしろ頭 */
const stage = (who = '', fans = '') => box(84, 30, 226, 140, '#f3e2bd') + who + f('M84 30H120Q124 100 100 168H84ZM310 30H274Q270 100 294 168H310Z', R) + f('M78 22H316V44Q300 56 284 44Q268 56 252 44Q236 56 220 44Q204 56 188 44Q172 56 156 44Q140 56 124 44Q108 56 78 44Z', R) + box(76, 166, 242, 40, '#a9774a') + fans;
const fan = (x, kind) => {
  const y = 226;
  const extra = { joy: l(`M${x - 14} ${y - 4}L${x - 24} ${y - 34}M${x + 14} ${y - 4}L${x + 24} ${y - 34}`, 9) + l(`M${x - 14} ${y - 4}L${x - 24} ${y - 34}M${x + 14} ${y - 4}L${x + 24} ${y - 34}`, 4, P), cry: [[-26, -30], [28, -34], [-32, -12]].map(([dx, dy]) => f(`M${x + dx} ${y + dy - 9}q8 10 0 14q-8 -4 0 -14Z`, '#9fd0e6', 2.4)).join(''), huh: word(x + 26, y - 26, '？', 26, P) }[kind] ?? '';
  return extra + f(`M${x - 16} ${y - 38}Q${x + 20} ${y - 36} ${x + 18} ${y - 12}Q${x + 16} ${y + 4} ${x} ${y + 4}Q${x - 16} ${y + 3} ${x - 15} ${y - 14}Z`, K, 3) + f(`M${x - 24} 246Q${x - 20} ${y} ${x} ${y}Q${x + 20} ${y} ${x + 24} 246Z`, [T, R, G, Y][Math.round(x / 50) % 4]);
};
const fans = (kind) => [110, 164, 218, 272].map((x) => fan(x, kind)).join('');
const ask = (x, m = 'sad', hands) => man({ x, robe: G, hair: 'cap', m, flip: true, hands });

/** 着く所の、はじめの絵（end がまだのとき）と、終わりの絵。me: 歩く人も自分で描いたか */
const PLACE = {
  bus: {
    wait: () => stop(70) + bus(190),
    win: (k) => stop(70) + go('a-run', bus(190, `<clipPath id="mado"><rect x="120" y="108" width="34" height="30"/></clipPath><g clip-path="url(#mado)">${at(136, 192, 0.62, sunao({ ...k, run: false }, { m: 'happy' }))}</g>`), 0),
    nuge: (k) => stop(70) + go('a-run', bus(214, at(144, 138, 0.62, boot(T))), 0) + at0({ ...k, run: false, feet: 'one' }) + go('a-pop', say(-14, 44, 'わたしは？', 0, 82, 17), 0.5),
    suberu: (k) => box(-40, 84, 84, 36, P) + word(2, 108, 'となり町', 18) + l('M2 120V206', 6) + go('a-in-l', at(86, GROUND, 1, `<g transform="rotate(-14)">${sunao({ ...k, run: true }, { m: 'wow' })}</g>`), 0) + l('M-30 200H40M-10 190H34', 4) ,
    okure: (k) => stop(70) + at0(k) + l('M160 200H330M200 190H300', 3) + go('a-pop', f('M112 150q12 -14 22 0q14 -4 12 10q-18 8 -34 0Z', '#cfc8ba', 3), 0.3),
    wasure: (k) => stop(120) + tree(66) + at0(k, -14) + go('a-fall', f('M-30 78q8 -10 14 0q-7 7 -14 0ZM8 74q8 -10 14 0q-7 7 -14 0Z', G, 3), 0.3),
  },
  fire: {
    wait: () => burning(70) + owner(260, 'wow', [[-34, -92], [34, -92]]),
    win: (k) => burning(100, 0) + at0({ ...k }) + l('M-28 172Q30 60 128 84M-26 178Q40 84 140 108', 9, '#4d86a8') + l('M-28 172Q30 60 128 84', 3, W) + owner(272, 'happy', [[-34, -92], [34, -92]]),
    ookiku: (k) => burning(70, 1.7) + at0(k) + l('M-20 172H40M-18 160L36 150', 4) + owner(300, 'wow', [[-34, -92], [34, -92]]),
    jutto: (k) => burning(70) + `<g transform="translate(118 150)">${f('M-16 -20H16V20H-16Z', '#d9d5c8', 3)}</g>` + go('a-pop', say(120, 34, 'じゅっ', 122, 70, 19), 0.2) + at0(k, 16) + owner(264, ''),
    moeta: (k) => burning(70) + at0(k, 0) + flame(32, 170, 0.6, 0) + owner(264, 'sad'),
    daita: (k) => burning(70) + at(50, GROUND, 1, sunao({ ...k }, { m: 'shut', hands: [[30, -86], [44, -40]] })) + l('M70 100q-8 -12 0 -22M52 84q-8 -12 0 -22', 4, '#8b8478') + owner(264, 'wow'),
    fuu: (k) => burning(80) + at0(k) + l('M24 126H54M24 118L52 110M24 134L52 142', 3.5) + owner(270, 'happy', [[10, -62], [20, -62]]) + go('a-pop', say(248, 48, 'おめでとう', 268, 84, 17), 0.6),
    imo: (k) => burning(96) + at(58, GROUND, 1, l('M0 0L30 -34', 3) + f('M20 -28Q24 -48 44 -48Q52 -34 34 -26Z', '#a8527a', 3)) + at0(k) + owner(270, 'happy') + at(234, 138, 0.9, f('M-10 0Q-8 -18 12 -18Q20 -6 4 2Z', '#a8527a', 3)),
    toori: (k) => burning(-190) + at0(k, 40) + go('a-pop', say(76, 40, 'あたたかい', 54, 84, 17), 0.3),
  },
  home: {
    wait: () => house(80, false) + man({ x: 252, robe: R, hair: 'bun', flip: true }),
    win: () => house(150, true) + at(60, 206, 1.7, pine()) + at(118, 206, 1.1, bamboo()) + [18, 38, 84, 104].map((x, i) => go('a-rise', at(x, 210, 0.62, matsutake()), 0.3 + i * 0.15)).join('') + man({ x: -34, robe: Y, hair: 'old', m: 'happy', hands: [[-26, -40], [28, -70]], over: at(34, -72, 0.6, matsutake()) }) + man({ x: 262, robe: R, hair: 'old', m: 'happy', flip: true, hands: [[-20, -40], [24, -52]], over: f('M10 -56H42Q40 -36 26 -36Q12 -36 10 -56Z', W, 3) + f('M12 -56Q26 -72 40 -56Z', '#ead2a8', 3) }),
    usui: (k) => eat(k, at(150, 142, 1, f('M-26 0Q0 -26 26 0Z', W, 3) + at(0, -12, 0.8, slice))),
    nioi: (k) => eat(k, [118, 150, 182].map((x) => f(`M${x - 14} 142H${x + 14}Q${x + 12} 160 ${x} 160Q${x - 12} 160 ${x - 14} 142Z`, W, 3)).join('') + l('M150 130q-8 -10 0 -20t0 -20M130 128q-8 -10 0 -20M170 128q-8 -10 0 -20', 4, '#a9774a')),
    kado: (k) => house(80, true) + at(66, 170, 1.6, pair()) + at(232, 170, 1.6, pair()) + at0({ ...k, hold: '', inside: false }, 4) + man({ x: 290, robe: R, hair: 'bun', m: 'sad', flip: true }),
    denai: (k) => house(130, true) + f('M34 206Q70 180 106 206Z', '#8a5a34') + at0({ ...k, hold: '' }, 0) + go('a-pop', { slice: word(70, 170, '…', 30), smell: l('M58 176q-8 -10 0 -20t0 -20M82 176q-8 -10 0 -20t0 -20', 4, '#a9774a'), sound: word(70, 168, '♪', 34), yen: coin(70, 182) }[k.hold] ?? '', 0.4) + man({ x: 296, robe: R, hair: 'bun', m: '', flip: true }),
    uwaru: () => house(130, true) + man({ x: 62, y: 236, robe: Y, hair: 'naka', m: 'happy', feet: false, hands: [[-36, -88], [38, -92]] }) + f('M10 206Q62 168 114 206Q62 222 10 206Z', '#8a5a34') + go('a-rise', at(64, 98, 0.8, f('M0 0Q-20 -20 -24 -8Q-16 4 0 2ZM0 0Q20 -20 24 -8Q16 4 0 2Z', G, 3)), 0.5) + man({ x: 296, robe: R, hair: 'bun', m: 'wow', flip: true, hands: [[-24, -34], [34, -60]], over: f('M24 -64H44L40 -46H28Z', T, 3) + l('M30 -60L14 -66', 5) }),
    karate: (k) => house(90, true) + at0(k, 20) + man({ x: 262, robe: R, hair: 'bun', m: 'sad', flip: true }),
    futari: (k) => house(90, true) + at0(k, 0) + at(66, GROUND, 1, man({ x: 0, y: 0, robe: Y, hair: 'naka', feet: false, flip: true, plus: legs(k.feet) })) + man({ x: 270, robe: R, hair: 'bun', m: 'wow', flip: true, hands: [[-30, -84], [30, -84]] }),
    toori: (k) => house(-170, false) + man({ x: -6, robe: R, hair: 'bun', m: 'wow', hands: [[-24, -34], [36, -92]] }) + at0(k, 120),
  },
  pool: {
    wait: () => pool() + man({ x: 276, robe: G, hair: 'cap', flip: true, hands: [[-24, -34], [30, -66]] }),
    win: (k) => pool(at(150, 214, 0.95, bed(pillow + at(-4, -44, 0.62, asleep)) + word(-58, -88, 'ぐう', 22))) + at0({ ...k, by: '' }) + man({ x: 290, robe: G, hair: 'cap', m: 'happy', flip: true, hands: [[-34, -92], [34, -92]] }),
    isha: (k) => pool() + at0(k) + man({ x: 280, robe: G, hair: 'cap', flip: true }) + go('a-pop', box(60, 40, 130, 62, W, 3) + word(125, 66, '診察券', 21) + word(125, 91, 'ワニ さま', 18), 0.3),
    kutsu: (k) => pool() + at(20, 118, 0.34, `<g transform="scale(-1 1)">${croc(true)}${at(-30, 6, 0.8, boot(T))}${at(20, 6, 0.8, boot(T))}</g>`) + at0(k) + man({ x: 280, robe: G, hair: 'cap', m: 'sad', flip: true }),
    otta: (k) => pool() + at(150, 96, 0.4, croc(true)) + at(206, 66, 0.4, moth()) + at0(k) + man({ x: 280, robe: G, hair: 'cap', m: 'wow', flip: true, hands: [[-24, -34], [30, -92]] }),
    ie: () => pool(at(130, 212, 1.2, croc(false))) + go('a-pop', say(150, 92, 'ごちそうさま', 196, 134, 17), 0.4) + man({ x: 286, robe: G, hair: 'cap', m: 'sad', flip: true }) + at(10, GROUND, 1, boot(T)),
    koko: () => pool(at(130, 212, 1.2, croc(false))) + go('a-pop', say(100, 84, '着きましたか', 120, 140, 17), 0.4) + man({ x: 286, robe: G, hair: 'cap', m: 'wow', flip: true }),
    ga: (k) => pool() + at0(k) + man({ x: 280, robe: G, hair: 'cap', flip: true, hands: [[-24, -34], [40, -70]] }),
    neta: (k) => pool() + at0(k, -20) + man({ x: 280, robe: G, hair: 'cap', m: 'wow', flip: true }),
    karate: (k) => pool() + at0(k) + man({ x: 280, robe: G, hair: 'cap', flip: true, hands: [[-30, -84], [30, -84]] }),
  },
  uchi: {
    wait: () => house(110, false) + kin(76, ''),
    win: (k) => house(0, true) + kin(-34, 'happy', [[-34, -92], [34, -92]]) + `<g transform="translate(150 206) scale(-0.86 0.86)">${walker({ ...k, by: 'kago', ride: 'mid', hold: 'kite2' })}</g>`,
    suberu: (k) => house(0, true) + kin(-30, 'wow') + `<g transform="translate(180 206) scale(-0.9 0.9)">${walker({ ...k, by: 'kago', ride: '' })}</g>` + l('M250 60q18 -14 34 0M262 82q18 -14 34 0', 4) + go('a-flyaway', at(306, 96, 0.5, granny({ sit: true, m: 'wow', hands: [[-34, -84], [32, -84]] })), 0),
    kaesu: (k) => house(0, true) + kin(-30, 'sad', [[-30, -84], [30, -84]]) + `<g transform="translate(180 206) scale(-0.94 0.94)">${k.by === 'kago' ? walker({ ...k, ride: '', isu: false }) : sunao(k, { m: 'happy' })}</g>` + (k.by === 'kago' ? '' : go('a-pop', say(250, 48, '返しました', 200, 92, 18), 0.4)),
    oreta: (k) => house(0, true) + kin(-30, 'sad') + `<g transform="translate(182 206) scale(-1 1)">${sunao({ ...k, by: '', hold: '' }, { m: 'wow', hands: [[-20, -40], [26, -62]] })}${l('M44 -66L-50 -62', 15)}${l('M44 -66L-50 -62', 8, '#a9774a')}${f('M-50 -72L-64 -66L-54 -62L-66 -56L-50 -53Z', P, 3)}</g>` + at(296, GROUND, 0.7, granny({ sit: true, m: 'happy', flip: true }) + at(-62, 0, 1, frog()) + at(56, 0, 0.7, octopus())),
    tonda: (k) => house(110, true) + kin(70, 'wow', [[-34, -92], [34, -92]]) + go('a-hop', `<g transform="translate(200 78) scale(-0.62 0.62)">${sunao({ ...k, hold: 'kite2' }, { m: 'wow' })}</g>`, 0),
    wasure: (k) => house(0, true) + kin(-30, 'sad', [[-30, -84], [30, -84]]) + `<g transform="translate(196 206) scale(-1 1)">${sunao(k)}</g>` + go('a-pop', say(150, 40, 'ただいま', 184, 84, 18), 0.4),
    ie: (k) => house(16, false) + house(78, false) + peek(162) + `<g transform="translate(330 206) scale(-1 1)">${sunao({ ...k, hold: '' }, { m: 'happy' })}</g>` + go('a-pop', say(40, 30, 'あかない', 50, 150, 17), 0.4),
    hitori: (k) => house(0, true) + kin(-30, 'sad') + `<g transform="translate(196 206) scale(-1 1)">${sunao(k, { m: 'happy' })}</g>`,
  },
  stage: {
    wait: () => stage('', '') + ask(56),
    win: () => stage(go('a-sway', at(196, 170, 0.7, onBall(bear({ mu: true, up: true }))), 0), fans('joy')) + ask(48, 'happy', [[-34, -92], [34, -92]]),
    naita: () => stage(at(196, 168, 0.8, bear({ mu: true, head: true })), fans('cry')) + ask(48, 'sad', [[8, -88], [14, -86]]),
    nigeta: () => stage(at(210, 168, 0.8, bear({ up: true }))) + go('a-pop', say(136, 84, 'がおう', 180, 100, 19), 0.2) + [0, 1, 2].map((i) => l(`M${100 + i * 70} 222h22`, 4) + f(`M${132 + i * 70} 226q8 -12 22 -6l8 6Z`, [T, Y, W][i], 3)).join('') + ask(40, 'wow', [[-34, -92], [34, -92]]),
    noboru: (k) => stage(at(196, 168, 0.54, sunao({ ...k, by: '', tree: 'kuma', hold: '' }, { m: 'shut' })), fans('huh')) + ask(48, ''),
    atama: (k) => stage(at(170, 168, 0.94, sunao({ ...k, head: false, hold: '' }, { m: 'wow', bare: true, hands: [[-24, -34], [46, -60]] })) + at(238, 218, 0.72, bearHead()), fans('cry')) + ask(48, 'wow'),
    shika: (k) => stage(at(196, 168, 0.68, sunao({ ...k, hold: '' }, { m: '' })), fans('joy')) + ask(48, 'sad'),
    suberu: (k) => stage('', fans('huh')) + go('a-flyaway', at(40, 168, 0.72, walker({ ...k, ball: true })), 0) + l('M96 130H150M104 150H170', 4),
    ki: (k) => stage(at(196, 168, 0.58, sunao({ ...k, hold: '' }, { m: 'happy', hands: [[-40, -72], [40, -72]] })), fans('')) + ask(48, 'sad'),
    nashi: (k) => stage(at(210, 168, 0.86, sunao({ ...k, head: false }, { m: 'mad' })), fans('huh')) + go('a-pop', say(138, 84, '熊です', 190, 98, 19), 0.3) + ask(48, 'sad'),
  },
  friend: {
    wait: () => house(90, false),
    win: () => house(120, true) + table(70, 0) + at(8, GROUND, 1, sunao({ feet: 'boots' }, { m: 'happy', hands: [[-34, -92], [34, -92]] })) + go('a-hop', FRIEND('wow', [[-34, -92], [34, -92]], 134), 0),
    kuzure: () => house(120, true) + table(70, 1) + at(8, GROUND, 1, sunao({ feet: 'boots' })) + FRIEND('', [[-24, -34], [30, -60]], 134),
    itta: (k) => house(90, true) + at0({ ...k, sour: false, forget: false }, 0) + go('a-pop', say(60, 40, 'ないしょの！', 16, 84, 18), 0.2) + FRIEND('wow', [[-24, -34], [24, -78]], 134),
    suki: (k) => house(90, true) + at0(k, 0) + go('a-pop', say(26, 40, 'す……', 10, 82, 22), 0.2) + FRIEND('shut', [[8, -88], [14, -86]], 134) + go('a-pop', f('M176 74Q160 54 150 66Q142 80 176 100Q210 80 202 66Q192 54 176 74Z', R), 0.6),
    kaetta: () => table(80, 1) + at(16, GROUND, 1, sunao({ feet: 'boots' }, { m: 'wow', hands: [[-34, -92], [34, -92]] })) + box(150, 60, 70, 56, '#ffe9a8') + l('M185 60V116M150 88H220', 3),
    toori: (k) => house(-190, false) + house(110, true) + at0({ ...k, hold: '' }, 10) + man({ x: 104, robe: G, hair: 'old', m: 'happy', flip: true, hands: [[-24, -34], [30, -52]], over: at(34, -56, 0.9, cakeBox(k.hold === 'flat')) }),
  },
};
const table = (x, flat) => box(x - 40, 166, 80, 40, '#a9774a') + (flat ? f(`M${x - 28} 166Q${x - 30} 152 ${x - 10} 156Q${x + 6} 146 ${x + 28} 158L${x + 30} 166Z`, W) + dot(x - 12, 158, 5, R) + dot(x + 16, 162, 5, R) : box(x - 26, 138, 52, 28, W, 3) + [-16, 0, 16].map((d) => dot(x + d, 134, 5, R)).join('') + l(`M${x} 132V116`, 4, T) + go('a-fire', dot(x, 110, 4.5, Y), 0));
const eat = (k, dish) => box(-60, 40, 330, 166, '#f3e2bd', 2) + l('M-60 60H270', 4) + box(96, 160, 110, 46, '#a9774a') + dish + at(40, GROUND, 1, sunao({ ...k, hold: '' }, { m: 'happy' })) + man({ x: 238, robe: R, hair: 'bun', m: '', flip: true });

/* ---- 町ぜんぶ ---- */
const HOUSES = [[118, 74, 0], [86, 96, 1], [140, 62, 2], [98, 84, 1], [126, 70, 0], [84, 100, 2]];
function town(len) {
  let out = '';
  let x = -900;
  for (let i = 0; x < len + 900; i += 1) {
    const [w, h, roof] = HOUSES[(i * 5 + 3) % 6];
    const y = 196 - h;
    out += `<path d="${roof === 0 ? `M${x - 8} ${y}L${x + w / 2} ${y - 34}L${x + w + 8} ${y}V200H${x - 8}Z` : roof === 1 ? `M${x} ${y - 10}H${x + w}V200H${x}Z` : `M${x} ${y}Q${x + w / 2} ${y - 40} ${x + w} ${y}V200H${x}Z`}"/>`;
    x += w + 26;
  }
  return `<g fill="${K}" opacity="0.13">${out}</g>`;
}
const board = (i, kana, cut) => {
  const x = postX(i);
  const col = Math.ceil(kana.length / (kana.length > 10 ? 3 : kana.length > 5 ? 2 : 1)); // 1字だけ落ちないように
  const rows = []; // 点は、行のはじめに来ないように、前の行のうしろにぶらさげる
  [...kana].forEach((c, n) => (n % col ? (rows[rows.length - 1] += c) : rows.push(c), n + 1 === cut && (rows[rows.length - 1] += '、')));
  const w = col * 17 + 32;
  const h = rows.length * 21 + 12;
  return l(`M${x} 206V${100}`, 7) + box(x - w / 2, 108 - h / 2, w, h, P, 2, 3.5) + rows.map((r, n) => `<text x="${x - w / 2 + 8}" y="${108 - h / 2 + 21 + n * 21}" font-size="17" fill="${K}">${[...r].map((c) => (c === '、' ? `<tspan fill="${R}">、</tspan>` : c)).join('')}</text>`).join('');
};
/**
 * 通りの絵ぜんぶ。cuts: 点の場所、props: 貼り紙ごとに起きたこと、end: 終わりの名前。
 * 歩く人（#me）は、別に動かす。終わりの絵は、歩く人もいっしょに描く。
 */
export function street(s, { cuts = [], props = [], end = '', look = {} } = {}) {
  const n = s.signs.length;
  const goal = postX(n);
  const place = PLACE[s.place];
  const spot = (body) => `<g transform="translate(${goal} 0)">${body}</g>`;
  return (
    town(goal + 300) +
    l(`M-900 206H${goal + 1200}`, 5) +
    s.signs.map((g, i) => `<g data-post="${i}">${board(i, g.kana, cuts[i])}</g>`).join('') +
    s.signs.map((_, i) => { const p = props[2 * n - i] || props[i]; return p && PROPS[p] ? PROPS[p](postX(i)) : ''; }).join('') +
    (s.back ? spot(FAR(props.includes('got'), look.hold === 'ie')) + `<g transform="translate(${HOME} 0)">${end ? place[end](look) : place.wait()}</g>` : spot(end ? place[end](look) : place.wait()))
  );
}
export const PLACES = PLACE;
export const PROP_NAMES = Object.keys(PROPS);
