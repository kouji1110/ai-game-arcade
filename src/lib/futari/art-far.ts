import { flat, sleeve } from './art-rooms';
import { dot, group, head, holding, line, path, pointing, rect, rnd, text, times, writing, W, H, type Arm, type Ink } from './kit';

/** Three far-apart days of 「ふたりの目で」: the moon in 1969, a canal in 2021, a sea of bedsheets in 2026. */
const bg = (c: Ink) => rect(0, 0, W, H, c);
const mid = 'text-anchor="middle"';

/* ---------- 1969: one half moon over two islands ---------- */
/** A waxing moon at its first quarter: the right half is lit. */
const halfMoon = (x: number, y: number, r: number) => path(`M${x} ${y - r}A${r} ${r} 0 0 1 ${x} ${y + r}Q${x - r * 0.12} ${y} ${x} ${y - r}Z`, 'y');

/** The barber's television: a black sky, and the ground of the moon. */
const tvMoon = () =>
  rect(-168, -130, 336, 254, 'a0', 34) + rect(-146, -110, 250, 204, 'a0', 40) +
  path('M-136 -100H94Q104 -100 104 -86V70Q104 84 90 84H-132Q-146 84 -146 68V-84Q-146 -100 -136 -100Z', 'a1') +
  path('M-146 26Q-60 -2 20 22T104 16V70Q104 84 90 84H-132Q-146 84 -146 68Z', 'y') + dot(-104, 52, 22, 'y2', 7) + dot(58, 64, 30, 'y2', 9) + dot(-20, 34, 12, 'y2', 4) +
  // The lander and one person stepping down from its ladder.
  line('M-118 40L-96 -6M-24 40L-46 -6', 'a4', 6) + path('M-104 -52H-40L-30 -6H-114Z', 'a3') + rect(-90, -76, 38, 24, 'a4', 4) + line('M-40 -40L-4 36M-24 -44L12 34M-32 -22L-14 -28M-22 -2L-4 -8M-13 16L5 10', 'a4', 4) +
  group(rect(-20, -20, 32, 40, 'w', 13) + dot(-2, -33, 17, 'w') + dot(3, -33, 10, 'a0', 9) + rect(-32, -18, 14, 30, 'a4', 5) + line('M-10 18L-18 40M4 18L12 36', 'w', 11), 34, 2, 10) +
  dot(136, -76, 14, 'a3') + dot(136, -34, 14, 'a3') + times(4, (i) => line(`M118 ${18 + i * 18}h36`, 'a2', 6)) + line('M-30 -132L-92 -196M10 -132L60 -190', 'a0', 6);

const moonEdna = () =>
  bg('a3') +
  rect(0, 392, W, 208, 'a2') + times(9, (i) => line(`M${i * 100} 392L${400 + (i - 4) * 170} 600`, 'a1', 3, 'opacity=".45"')) +
  // The evening outside: boats, and the same moon going down.
  rect(14, 52, 200, 262, 'w', 6) + rect(28, 66, 172, 234, 'a1') + halfMoon(150, 112, 26) + path('M28 250Q80 214 130 244T200 232V300H28Z', 'a0') + line('M114 66V300M28 180H200', 'w', 7) +
  rect(8, 312, 212, 14, 'a1', 4) +
  // The barber has stopped, the scissors still open.
  path('M560 392Q556 262 618 250H690Q752 262 748 392Z', 'w') + line('M654 270V392', 'a2', 4) +
  head({ x: 652, y: 180, s: 0.72, skin: 's1', hair: 'a0', style: 'short', look: [-1, -0.2], mouth: 'open', nose: 'long', turn: -8 }) +
  line('M580 278L548 214', 'w', 34) + line('M548 214L540 190', 's1', 22) + line('M540 188L512 148M540 188L540 138', 'a0', 6) + dot(536, 198, 9, 'none', 9, 'stroke="var(--a0)" stroke-width="4"') +
  // A shelf, and the set everybody has turned to.
  rect(214, 312, 310, 16, 'a0', 4) + line('M248 328L278 374M490 328L460 374', 'a0', 8) +
  group(tvMoon(), 368, 200, 0, 0.9) +
  // Somebody half shaved, under a white sheet.
  path('M36 600Q40 440 110 404L218 400Q300 440 320 600Z', 'w') + line('M110 450L96 600M214 448L236 600', 'a3', 4) +
  head({ x: 168, y: 370, s: 0.66, skin: 's1', hair: 'a1', style: 'short', look: [1, -1], mouth: 'small', turn: 6 }) + path('M122 388Q168 374 214 388Q212 426 168 434Q126 426 122 388Z', 'w') + dot(168, 398, 11, 'a1', 6) +
  // Nan turns round to ask, her thumb still at the screen.
  path('M530 600Q520 500 600 466L726 462Q800 500 810 600Z', 'a0') +
  head({ x: 640, y: 424, s: 1.0, skin: 's1', hair: 'w', style: 'bun', look: [-0.9, 0.2], mouth: 'open', nose: 'round', lines: true, glasses: true, brow: 0.8, turn: -5 }) +
  sleeve('M570 566L500 510L488 444', 'a0', 46) +
  pointing({ x: 462, y: 414, turn: -34, scale: 0.6, skin: 's1', sleeve: 'a0', bare: true }) +
  // The viewer's own hands in her lap.
  path('M150 600Q180 520 290 520L420 534L440 600Z', 'a1') +
  flat({ x: 236, y: 584, turn: 34, scale: 0.78, skin: 's1', sleeve: 'a2', cuff: 'w' }) +
  flat({ x: 396, y: 590, turn: -30, scale: 0.78, flip: -1, skin: 's1', sleeve: 'a2', cuff: 'w' });

const radio = () =>
  line('M76 -66L140 -170', 'a0', 5) + dot(141, -171, 7, 'a0') + line('M-70 -66Q-66 -100 0 -100T70 -66', 'a0', 11) +
  rect(-124, -70, 248, 150, 'a1', 16) + rect(-110, -56, 130, 122, 'a3', 10) + times(8, (i) => line(`M-100 ${-43 + i * 14}h110`, 'a0', 5)) +
  rect(34, -54, 76, 44, 'w', 6) + line('M42 -32h60M50 -44v10M66 -44v10M82 -44v10M98 -44v10', 'a0', 2.5) + line('M76 -50V-12', 'a2', 4) + dot(54, 34, 20, 'a0') + dot(94, 34, 14, 'a0') + line('M54 34V18M94 34l8 -8', 'a4', 4);

const moonTeruyo = () =>
  bg('a4') +
  // A summer afternoon: the sea, the lighthouse on the point, and the moon already up.
  halfMoon(330, 92, 52) +
  path('M0 238H800V360H0Z', 'a2') + times(12, (i) => line(`M${rnd(i) * 760} ${256 + rnd(i + 20) * 70}h${24 + rnd(i + 5) * 30}`, 'w', 4)) +
  path('M0 260Q60 180 130 186Q200 200 240 262Z', 'a1') + path('M90 186L98 92H126L134 188Z', 'w') + rect(92, 70, 40, 24, 'a0', 3) + path('M88 70L112 48L136 70Z', 'a0') + rect(94, 134, 36, 16, 'a1') +
  // The veranda.
  path('M0 344H800V600H0Z', 'a3') + times(6, (i) => line(`M0 ${362 + i * i * 7 + i * 12}H800`, 'a2', 4)) + rect(0, 336, W, 14, 'a1') +
  rect(18, 0, 34, 352, 'a1') + rect(0, 0, W, 26, 'a1') + line('M706 26V66', 'a0', 4) + path('M682 92Q682 64 706 64T730 92Z', 'w') + line('M706 92v18', 'a0', 3) + rect(696, 110, 20, 52, 'a3') +
  // Grandfather, one hand against the glare, looking up at it.
  path('M490 600Q480 414 556 380L690 376Q776 410 784 600Z', 'w') + path('M590 378L622 450L656 376Z', 'a3') + line('M560 436L540 600M706 430L734 600', 'a3', 5) +
  head({ x: 616, y: 280, s: 1.06, skin: 's2', hair: 'w', style: 'white', look: [-1, -1], mouth: 'open', nose: 'round', lines: true, stubble: true, turn: -9 }) +
  sleeve('M712 440L774 318L716 242', 'w', 52) +
  path('M724 222L676 208Q620 204 548 222Q536 232 550 240Q620 238 668 250L712 262Z', 's2', 'stroke="var(--a1)" stroke-width="4" stroke-linejoin="round"') + line('M556 228Q610 218 664 224M566 238Q616 232 660 238M662 252Q646 270 622 262', 'a1', 3.5) +
  // The radio that said so, and the viewer's own hand on its dial.
  group(radio(), 300, 430, -3) + times(3, (i) => line(`M${160 - i * 24} ${392 - i * 8}q-16 36 0 72`, 'a0', 5)) +
  pointing({ x: 436, y: 548, turn: -34, scale: 0.8, skin: 's1', sleeve: 'a1', cuff: 'w' }) +
  flat({ x: 128, y: 578, turn: 32, scale: 0.84, skin: 's1', sleeve: 'a1', cuff: 'w' });

/* ---------- 2021: a yellow tie, on the spot and on the screen ---------- */
/** A necktie knot with the blade under it. */
const tie = path('M-34 -30H34L20 20H-20Z', 'y') + path('M-18 24H18L46 210L0 250L-46 210Z', 'y') + line('M-20 21H20', 'y2', 6) + line('M-16 -26L-6 16M16 -26L6 16', 'y2', 3);
const palm = (x: number, y: number, s: number) =>
  group(line('M0 0Q12 -60 0 -124', 'a1', 12) + [-82, -48, -10, 28, 62, 96].map((turn) => group(path('M0 0Q34 -26 92 8Q40 0 0 10Z', 'a1'), 0, -124, turn > 40 ? turn - 60 : turn, turn % 2 ? 1 : 0.9)).join('') + [0, 1, 2].map((i) => group(path('M0 0Q-34 -26 -92 8Q-40 0 0 10Z', 'a1'), 0, -124, [-20, 14, 46][i]!)).join(''), x, y, 0, s);

const palmUp = (x: number, y: number, turn: number) =>
  group(times(4, (i) => line(`M${-15 + i * 10} -6L${-21 + i * 14} ${-40 + Math.abs(i - 1.5) * 6}`, 's2', 9)) + line('M14 8L32 -8', 's2', 10) + dot(0, 4, 21, 's2', 23), x, y, turn);

const canalWagih = () => {
  const left: Arm = { x: 316, y: 552, turn: 62, scale: 0.86, skin: 's2', sleeve: 'w', cuff: 'a4' };
  const right: Arm = { ...left, x: 490, turn: -62, flip: -1 };
  return (
    bg('a4') + dot(726, 62, 34, 'w') +
    path('M0 236Q180 208 360 236T800 228V600H0Z', 'a3') + palm(72, 250, 0.9) + palm(128, 244, 0.64) + palm(744, 250, 0.8) +
    // Their van, and somebody behind the camera waving him out of the way.
    rect(596, 190, 190, 100, 'w', 14) + rect(610, 204, 60, 40, 'a1', 6) + dot(636, 292, 22, 'a0') + dot(750, 292, 22, 'a0') + line('M730 190V150', 'a0', 6) + path('M694 126Q730 176 766 126Z', 'a1') +
    path('M108 420Q100 320 144 304H212Q252 320 246 420Z', 'a1') + sleeve('M128 332L76 278L92 206', 'a1', 30) + sleeve('M228 332L284 280L268 208', 'a1', 30) + palmUp(94, 200, -14) + palmUp(266, 202, 14) +
    head({ x: 178, y: 250, s: 0.6, skin: 's2', hair: 'a0', style: 'curly', look: [1, 0], mouth: 'open', brow: -1.4 }) +
    line('M70 160q-22 26 -8 52M292 162q22 26 8 52', 'a0', 5) +
    // The camera, looking straight at him.
    line('M556 372L500 600M556 372L622 600M556 372V600', 'a0', 11) +
    head({ x: 620, y: 222, s: 0.66, skin: 's2', hair: 'a0', style: 'short', look: [-0.6, 0], eyes: 'shut', mouth: 'flat', coat: 'a2', turn: 6 }) +
    rect(472, 236, 172, 132, 'a0', 18) + rect(492, 214, 96, 28, 'a1', 8) + dot(538, 304, 58, 'a1') + dot(538, 304, 46, 'a0') + dot(538, 304, 28, 'a2') + dot(522, 288, 9, 'w') + dot(622, 256, 9, 'w') +
    // The reporter's back: she is talking, and has not noticed.
    path('M204 600Q190 420 292 376L408 372Q506 414 500 600Z', 'a1') + line('M350 420V600', 'a0', 4, 'opacity=".4"') +
    rect(322, 318, 56, 70, 's1', 18) + path('M286 372L350 396L414 372L404 360H296Z', 'w') +
    dot(284, 270, 15, 's1', 22) + dot(416, 270, 15, 's1', 22) +
    path('M280 262Q272 160 350 156Q430 160 420 262Q430 352 392 340Q350 366 308 340Q270 352 280 262Z', 'a0') + line('M318 190Q300 250 312 322M356 178Q368 250 360 340', 'a2', 5, 'opacity=".7"') +
    sleeve('M474 436L512 496L440 448', 'a1', 38) + line('M440 448L424 426', 's1', 24) + line('M424 424L412 398', 'a0', 18) + dot(408, 386, 20, 'a0', 24) +
    // His own white suit, which is wide on him, and his hands at the knot.
    path('M0 600V548Q120 478 290 486L372 600ZM800 600V540Q690 480 522 486L440 600Z', 'w') + line('M290 490L368 600M522 490L444 600', 'a3', 6) +
    holding(left).under + holding(right).under +
    group(tie, 404, 522, 0, 1.15) +
    holding(left).over + holding(right).over
  );
};

/** The old man as the screen shows him, and as he goes into the sketchbook: shoulders 200 wide. */
const whiteSuit = () =>
  path('M-100 130Q-112 8 -40 -10H40Q112 8 100 130Z', 'w') + line('M-100 130Q-112 8 -40 -10M100 130Q112 8 40 -10', 'a0', 4) + path('M-26 -10L0 62L26 -10Z', 'a3') + line('M-30 -8L-8 82M30 -8L8 82', 'a2', 4);
const oldMan = () =>
  whiteSuit() + head({ x: 0, y: -70, s: 0.56, skin: 's2', hair: 'w', style: 'white', look: [0, 0], eyes: 'smile', mouth: 'smile', nose: 'long', lines: true }) +
  group(tie, 0, 14, 0, 0.42) +
  sleeve('M-92 40L-74 82L-30 34', 'w', 26) + sleeve('M92 40L74 82L30 34', 'w', 26) + line('M-30 34L-14 16M30 34L14 16', 's2', 19);

const clapper = (x: number, y: number, s: number, hair: Ink, coat: Ink) =>
  group(
    path('M-86 230Q-90 60 -30 44H30Q90 60 86 230Z', coat) + rect(-22, 4, 44, 52, 's1', 14) + dot(0, -30, 52, hair, 56) + dot(-52, -24, 10, 's1', 15) + dot(52, -24, 10, 's1', 15),
    x, y, 0, s,
  );
const clapHand = 'M-8 44Q-30 24 -24 -4L-14 -44Q-8 -54 -2 -44L2 -4Q4 -12 12 -12Q18 -6 10 10L6 44Z';
const clap = (x: number, y: number, turn: number, c: Ink) => {
  const hand = path(clapHand, 's1', 'stroke="var(--a0)" stroke-width="4" stroke-linejoin="round"') + line('M-13 -34L-9 -4', 'a0', 2.5);
  return group(sleeve('M-34 128L-16 52', c, 34) + sleeve('M46 126L18 52', c, 34) + group(hand, -12, 6, 8) + group(hand, 14, 6, -8, 1, -1) + line('M-46 -22l-18 -10M48 -24l18 -12M2 -52v-20', 'a0', 6), x, y, turn);
};

const canalRavi = () =>
  bg('a1') + times(9, (i) => line(`M${i * 100 + 30} 0V600`, 'a0', 3, 'opacity=".35"')) +
  // A porthole onto the other ships that are waiting.
  dot(72, 150, 56, 'a0') + dot(72, 150, 44, 'a3') + path('M28 160Q72 150 116 160Q112 196 72 194Q32 196 28 160Z', 'a2') + path('M46 160H98L90 172H54Z', 'a0') + rect(80, 144, 14, 16, 'a0') +
  // The set on the wall.
  rect(136, 24, 540, 356, 'a0', 20) + '<svg x="152" y="40" width="508" height="312" viewBox="152 40 508 312">' +
  rect(152, 40, 508, 312, 'a4') + path('M152 250H660V352H152Z', 'a3') +
  // The ship that does not move: longer than the screen.
  group(
    times(13, (i) => times(2 + ((i * 7) % 3), (j) => rect(-280 + i * 44, -34 - j * 28, 40, 25, (['a1', 'a2', 'w', 'a2'] as Ink[])[(i + j) % 4]!, 2))) +
      path('M-310 -8H306L280 62H-290Z', 'a0') + rect(230, -118, 46, 110, 'w', 4) + rect(236, -108, 34, 14, 'a1'),
    404, 172, 6,
  ) +
  group(oldMan(), 448, 250, 0, 1.06) +
  // The reporter goes on talking.
  path('M172 352Q166 270 220 260H268Q322 270 316 352Z', 'a1') + head({ x: 244, y: 208, s: 0.55, skin: 's1', hair: 'a0', style: 'bob', look: [0.1, 0], mouth: 'open' }) + line('M292 330L278 282', 'a1', 24) + line('M276 278L268 258', 'a0', 14) + dot(264, 248, 15, 'a0', 18) +
  '</svg>' + rect(214, 344, 190, 34, 'w', 6) + text('スエズ運河・中継', 309, 368, 21, 'a0', mid) +
  // Everybody in the mess gets up and claps.
  clapper(62, 376, 1, 'a0', 'a2') + clap(116, 300, -16, 'a2') + clapper(744, 338, 1.06, 'a0', 'a3') + clap(716, 252, 16, 'a3') + clap(626, 396, 6, 'a2') +
  // The table, and the page that was for ships.
  path('M0 436L800 424V600H0Z', 'a3') + path('M0 436L800 424V440L0 452Z', 'a0') +
  group(rect(-194, -92, 388, 214, 'a0', 8, 'opacity=".25"') + rect(-200, -100, 388, 214, 'w', 8) + line('M-6 -100V114', 'a2', 4) + line('M-184 -20l24 -10h84l18 10l-12 18h-98ZM-150 -30v-24h26v24', 'a2', 5) + times(5, (i) => line(`M-178 ${28 + i * 16}h${128 - rnd(i) * 40}`, 'a2', 4)) +
    group(line('M-52 58Q-60 4 -20 -4M52 58Q60 4 20 -4M-20 -4L0 26L20 -4M-46 46L-14 14M46 46L14 14', 'a0', 5) + dot(0, -42, 30, 'none', 34, 'stroke="var(--a0)" stroke-width="5"') + line('M-30 -50Q-10 -90 30 -52M-14 -44q5 -5 10 0M6 -44q5 -5 10 0M-9 -26q9 8 18 0', 'a0', 4) + group(tie, 0, 6, 0, 0.26), 94, 32), 366, 504, -4) +
  holding({ x: 134, y: 556, turn: 38, scale: 0.86, flip: -1, skin: 's3', sleeve: 'a0', cuff: 'w' }).over +
  writing({ x: 570, y: 586, turn: -20, scale: 0.92, skin: 's3', sleeve: 'a0', cuff: 'w' }, 'a1');

/* ---------- 2026: a sea measured in footsteps ---------- */
/** A bare footprint, toes up. */
const print = (x: number, y: number, s: number, c: Ink, turn = 0) =>
  group(path('M-12 -14Q-16 -34 4 -34Q20 -30 14 -8Q8 8 12 22Q12 36 -2 36Q-16 34 -14 18Q-10 2 -12 -14Z', c) + times(4, (i) => dot(-9 + i * 8, -44 + i * i * 1.4, 4.6 - i * 0.6, c)), x, y, turn, s);
/** A bare foot seen from above, coming towards the viewer. */
const toes = (x: number, y: number) =>
  group(path('M-13 -20Q0 -28 13 -20Q19 6 14 20Q0 30 -14 20Q-19 6 -13 -20Z', 's2', 'stroke="var(--a1)" stroke-width="3"') + times(5, (i) => dot(-12 + i * 6, 23 - Math.abs(i - 1.5) * 2, 4.4, 's2', 4.4, 'stroke="var(--a1)" stroke-width="2"')), x, y);
/** The answer that goes to Mexico. */
const answer = () =>
  rect(-118, -140, 236, 280, 'y', 6) + line('M-118 -46H118M-118 46H118', 'y2', 4) +
  text('たて　31歩', 0, -80, 36, 'a0', mid) + text('よこ　22歩', 0, 14, 36, 'a0', mid) +
  text('この足で', -92, 108, 27, 'a0') + print(62, 98, 0.86, 'a0', 8);
const kid = (x: number, y: number, s: number, hair: Ink, coat: Ink, style: 'short' | 'bob' | 'tail', look: readonly [number, number]) =>
  head({ x, y, s, skin: 's2', hair, style, look, child: 1, mouth: 'smile', coat });

const seaToribio = () =>
  bg('a3') +
  // The classroom wall, the blackboard, the old line where water once stood.
  rect(0, 0, W, 176, 'a4') + rect(236, 22, 300, 118, 'a0', 6) + text('1 + 1 = 2', 386, 92, 36, 'a4', mid) + rect(236, 140, 300, 10, 'a2') +
  rect(610, 24, 150, 130, 'w', 4) + rect(622, 36, 126, 106, 'a3') + path('M622 118L662 70L694 108L718 84L748 120V142H622Z', 'a1') + line('M685 36V142', 'w', 7) +
  line('M0 170H800', 'a1', 10) + times(9, (i) => line(`M${400 + (i - 4) * 90} 176L${400 + (i - 4) * 180} 600`, 'a2', 3)) +
  // The sea: two bedsheets, one seam down the middle, and the holes patched.
  path('M184 232L640 224L768 516L56 528Z', 'a0', 'opacity=".22" transform="translate(8 10)"') +
  path('M184 232L640 224L768 516L56 528Z', 'a2') +
  times(20, (i) => { const y = 252 + Math.floor(i / 4) * 56; const x = 190 + (i % 4) * 120 + rnd(i) * 40 - Math.floor(i / 4) * 16; return line(`M${x} ${y}q14 -10 28 0t28 0`, 'a4', 4); }) +
  line('M412 228L412 522', 'a4', 6) + line('M412 228L412 522', 'a0', 3, 'stroke-dasharray="3 15"') +
  group(rect(-42, -30, 84, 60, 'w') + times(5, (i) => dot(-26 + (i % 3) * 26, -12 + Math.floor(i / 3) * 24, 8, 'a1') + dot(-26 + (i % 3) * 26, -12 + Math.floor(i / 3) * 24, 3, 'a4')) + line('M-42 -30H42V30H-42Z', 'a0', 3, 'stroke-dasharray="6 6"'), 548, 388, 9) +
  // Two who are waiting their turn.
  kid(668, 232, 0.44, 'a0', 'a1', 'bob', [-1, 0.6]) + kid(742, 264, 0.44, 'a1', 'w', 'tail', [-1, 0.6]) +
  // The one who measures, coming down the seam heel against toe, arms out.
  group(
    line('M-30 34L-108 0M30 34L108 -10', 'a0', 27) + line('M-30 34L-72 16M30 34L74 8', 'w', 27) + line('M-72 16L-110 -1M74 8L110 -11', 's2', 18) +
      line('M-20 112L-10 168M20 112L4 204', 's2', 25) + toes(-10, 178) + toes(4, 218) +
      path('M-36 24Q0 10 36 24L46 122H-46Z', 'w') + path('M-46 102H46L48 122H-48Z', 'a1') +
      head({ x: 0, y: -30, s: 0.52, skin: 's2', hair: 'a0', style: 'short', look: [0, 1], child: 1, mouth: 'open' }),
    406, 240, 0, 1.04,
  ) +
  text('17、18…', 482, 222, 32, 'a0') +
  // His own hands: the numbers for the people who asked.
  holding({ x: 448, y: 590, turn: 52, scale: 0.78, flip: -1, skin: 's2', sleeve: 'a1', cuff: 'w' }).under +
  group(answer(), 574, 488, 4, 0.82) +
  holding({ x: 448, y: 590, turn: 52, scale: 0.78, flip: -1, skin: 's2', sleeve: 'a1', cuff: 'w' }).over +
  writing({ x: 744, y: 590, turn: -30, scale: 0.82, skin: 's2', sleeve: 'a1', cuff: 'w' }, 'a0');

const oldRadio = (x: number, y: number, w: number, c: Ink) =>
  rect(x, y, w, 72, c, 10) + rect(x + 10, y + 10, w * 0.52, 52, 'a0', 6) + times(4, (i) => line(`M${x + 16} ${y + 18 + i * 12}h${w * 0.52 - 12}`, c, 4)) + dot(x + w * 0.76, y + 26, 11, 'a3') + dot(x + w * 0.76, y + 52, 7, 'a0');
const seaMarisol = () =>
  bg('a0') +
  // Night: the radios her father has not finished.
  rect(0, 150, W, 12, 'a1') + oldRadio(30, 76, 130, 'a1') + oldRadio(176, 78, 100, 'a2') + oldRadio(640, 76, 140, 'a1') +
  rect(318, 24, 190, 114, 'a2', 6) + rect(328, 34, 170, 94, 'a1') + times(14, (i) => dot(336 + rnd(i) * 154, 42 + rnd(i + 8) * 78, 2 + rnd(i + 3) * 2, 'w')) + line('M413 34V128', 'a2', 6) +
  // The lamp.
  path('M668 186L780 560L330 560L610 212Z', 'a1', 'opacity=".7"') + line('M762 390V250L670 190', 'a3', 11) + path('M596 214Q600 160 650 160Q692 170 690 214Q640 196 596 214Z', 'a4') + dot(642, 208, 22, 'w', 9) +
  path('M0 310H800V600H0Z', 'a2') + rect(0, 304, W, 12, 'a3') +
  // The old chart: the coast of a country that had one.
  group(
    rect(-250, -130, 500, 300, 'w', 4) + rect(-234, -114, 468, 268, 'a4') +
      path('M234 -114H40Q70 -60 34 -24Q4 14 50 44Q86 74 58 112Q50 134 66 154H234Z', 'a3') + line('M40 -114Q70 -60 34 -24Q4 14 50 44Q86 74 58 112Q50 134 66 154', 'a0', 4) +
      times(3, (i) => line(`M${112 + i * 34} ${-70 + i * 56}l18 -28l18 28`, 'a1', 4)) +
      times(12, (i) => text(String(4 + ((i * 13) % 31)), -212 + (i % 4) * 58 + rnd(i) * 14, -74 + Math.floor(i / 4) * 40, 19, 'a1')) +
      line('M-168 74v60M-198 104h60M-184 90l32 28M-152 90l-32 28', 'a2', 3) + dot(-168, 104, 7, 'a0'),
    478, 440, 4,
  ) +
  // A ruler, and footsteps drawn to size in a row.
  group(rect(-150, -20, 300, 40, 'a3', 4) + times(29, (i) => line(`M${-140 + i * 10} -20v${i % 5 ? 10 : 18}`, 'a0', 3)), 500, 512, -9) +
  times(6, (i) => print(392 + i * 45, 476 - i * 9 + (i % 2) * 10, 0.42, 'a0', 82)) +
  // The letter that came: she holds it up to the lamp.
  holding({ x: 146, y: 562, turn: 28, scale: 0.92, flip: -1, skin: 's2', sleeve: 'a3', cuff: 'w' }).under +
  group(answer(), 232, 418, -5, 0.94) +
  holding({ x: 146, y: 562, turn: 28, scale: 0.92, flip: -1, skin: 's2', sleeve: 'a3', cuff: 'w' }).over +
  writing({ x: 650, y: 590, turn: -24, scale: 0.9, skin: 's2', sleeve: 'a3', cuff: 'w' }, 'a0');

export const tsukiArt = [moonEdna, moonTeruyo] as const;
export const nekutaiArt = [canalWagih, canalRavi] as const;
export const hohabaArt = [seaToribio, seaMarisol] as const;
