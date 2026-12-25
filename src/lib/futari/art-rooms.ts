import { dot, forearm, group, head, holding, line, path, place, pointing, rect, rnd, text, times, writing, W, H, type Arm, type Ink } from './kit';

/** Two rooms for 「ふたりの目で」: the Japanese class of 2026 and the engine room of 2034. */
const bg = (c: Ink) => rect(0, 0, W, H, c);
const mid = 'text-anchor="middle"';
const EDGE = { s1: 'a2', s2: 'a1', s3: 'a0' } as const;
const finger = (d: string, w: number, skin: Arm['skin']) => line(d, EDGE[skin], w + 5) + line(d, skin, w);
/** The sleeve of somebody across from the viewer, from shoulder to wrist. */
export const sleeve = (d: string, c: Ink, w = 62) => line(d, 'a0', w + 5, 'opacity=".35"') + line(d, c, w);

/** The back of an open hand laid on something, a right hand: the thumb is on the left. */
export const flat = (a: Arm) =>
  place(
    a,
    forearm(a) +
      finger('M-30 44Q-60 18 -68 -16', 23, a.skin) +
      times(4, (i) => finger(`M${-27 + i * 19} -14L${[-37, -13, 12, 38][i]} ${[-78, -94, -86, -62][i]}`, 20, a.skin)) +
      path('M-38 66Q-46 10 -38 -20Q0 -34 40 -14Q48 20 38 66Z', a.skin) +
      times(4, (i) => line(`M${-31 + i * 19} ${[-14, -20, -18, -9][i]}q6 -5 12 0`, EDGE[a.skin], 3, 'opacity=".7"')) +
      times(4, (i) => line(`M${[-37, -13, 12, 38][i] - 3} ${[-78, -94, -86, -62][i] - 3}h6`, 'w', 6, 'opacity=".5"')),
  );

/** A fist with the thumb up; the curled fingers face left. */
const thumbUp = (a: Arm) =>
  place(
    a,
    forearm(a) +
      path('M-26 70Q-34 -30 0 -40Q46 -40 46 6Q46 44 34 74Z', a.skin) +
      finger('M20 -14Q-2 -44 -6 -104', 27, a.skin) +
      path('M-10 -30Q24 -44 40 -16L38 30L0 20Z', a.skin) +
      times(4, (i) => finger(`M12 ${-14 + i * 21}H${[-32, -36, -33, -26][i]}`, 19, a.skin)) +
      path('M8 -26Q44 -36 45 6Q46 44 34 70L6 66Z', a.skin) +
      line('M-9 -108Q-6 -114 -2 -108', 'w', 6, 'opacity=".5"'),
  );

/* 2026: 鉄, with its left half too big. */
const TETSU = 'M60 8L4 66M60 8Q86 44 120 60M32 74H92M16 106H106M61 74V174M32 122L44 150M94 120L80 150M6 182L118 170M152 52L134 86M143 78H192M130 114H204M168 38V112Q162 152 124 184M169 116Q182 152 208 180';
const notebook = () =>
  rect(-222, -140, 452, 296, 'a0', 10, 'opacity=".25"') +
  rect(-230, -148, 460, 296, 'y', 10) +
  line('M-214 -132H214V24H-214ZM-71 -132V24M71 -132V24M-214 38H214V100H-214ZM-128 38V100M-42 38V100M43 38V100M129 38V100', 'y2', 4) +
  line('M-143 -126V18M-208 -54H-77', 'y2', 2.5, 'stroke-dasharray="6 7"') +
  text('鉄', -143, -8, 124, 'a2', mid) +
  // Hers does not fit the box.
  group(line(TETSU, 'a0', 13), -66, -130, 0, 0.82) +
  times(4, (i) => group(line(TETSU, 'a1', 15), -202 + i * 86, 42 + rnd(i) * 3, -3 + i * 2, 0.29)) +
  text('グエン・ティ・トゥー', -208, 132, 23, 'a0');

/** The old blast furnace of 八幡, 260 high, its foot at (0,0). */
const furnace = (x: number, y: number, s: number, c: Ink, back: Ink) =>
  group(
    rect(66, -236, 24, 236, back) + rect(62, -242, 32, 10, back) + times(3, (i) => path(`M${-118 + i * 34} 0V-96Q${-103 + i * 34} -122 ${-88 + i * 34} -96V0Z`, back)) +
      path('M-34 0L-40 -58L-24 -132H24L40 -58L34 0Z', c) + rect(-16, -166, 32, 40, c) +
      line('M-50 0V-186M50 0V-186M-58 -186H58M-50 -140H50M-50 -92H50M-50 -46H50', c, 5) + line('M-50 -186L50 -140M50 -186L-50 -140M-50 -46L-34 -92', c, 3) +
      line('M0 -166V-222Q0 -240 -22 -232L-94 -112', c, 11) +
      rect(-38, -128, 76, 30, 'w', 3) + text('1901', 0, -105, 25, 'a0', mid),
    x, y, 0, s,
  );

const cup = (x: number, y: number) => group(dot(0, 48, 44, 'a1', 15) + path('M-36 0H36L28 48Q0 62 -28 48Z', 'w') + line('M-36 2L-28 48Q0 62 28 48L36 2', 'a2', 3) + dot(0, 0, 36, 'a3', 11) + dot(0, 1, 29, 'a1', 8), x, y);
const classThu = () =>
  bg('a4') +
  // Yoko's town through the window of the hall.
  rect(26, 26, 292, 296, 'a1', 6) + rect(40, 40, 264, 268, 'a3') + path('M40 268Q120 236 200 254T304 240V308H40Z', 'a2') + furnace(212, 300, 0.96, 'a1', 'a2') + dot(292, 60, 12, 'a4', 9) +
  line('M40 108Q92 100 128 62M84 92L96 126', 'a0', 6) + times(12, (i) => dot(46 + rnd(i) * 88, 62 + rnd(i + 40) * 66, 8, i % 3 ? 'w' : 'a4')) + line('M112 40V308', 'a1', 9) +
  rect(16, 318, 312, 14, 'a2', 5) +
  // The whiteboard: which one has the tail.
  rect(592, 38, 240, 196, 'a2', 8) + rect(604, 50, 240, 172, 'w', 4) + text('ぬ', 622, 160, 88, 'a0') + text('め', 720, 160, 88, 'a0') + `<circle cx="690" cy="149" r="23" style="fill:none;stroke:var(--a2);stroke-width:5"/>` + rect(640, 226, 74, 12, 'a1', 5) +
  // She leans over from the far side of the table.
  head({ x: 462, y: 152, s: 1.04, skin: 's1', hair: 'a0', style: 'tail', look: [-0.35, 1.2], mouth: 'smile', nose: 'small', lines: true, coat: 'a1', collar: 'w', turn: -6, brow: 0.5 }) +
  line('M410 60Q444 46 478 56M404 75Q430 60 458 62', 'a3', 5) +
  path('M0 404L800 384V600H0Z', 'a2') + path('M0 404L800 384V396L0 416Z', 'a1') +
  // The dictionary and the tea of the one beside.
  group(rect(-70, -38, 140, 76, 'a1', 6) + rect(-62, -32, 124, 60, 'w', 3) + rect(-70, -38, 128, 66, 'a0', 6) + text('辞書', -6, 8, 30, 'a4', mid), 96, 456, -12) +
  cup(716, 444) +
  group(notebook(), 384, 463, -3, 0.95) +
  sleeve('M668 366L574 284', 'a1') + line('M574 284L558 278', 'w', 62) +
  // Yoko's arm and finger come down to the big left half.
  pointing({ x: 474, y: 298, turn: -112, scale: 0.84, skin: 's1', sleeve: 'a1', bare: true }) +
  flat({ x: 128, y: 594, turn: 28, scale: 0.9, flip: -1, skin: 's2', sleeve: 'a0', cuff: 'a3' }) +
  writing({ x: 590, y: 606, turn: -12, scale: 0.98, skin: 's2', sleeve: 'a0', cuff: 'a3' }, 'a4');

/** A learner at a table further back, bent over the page. */
const learner = (x: number, y: number, s: number, hair: Ink, coat: Ink, skin: Arm['skin'], style: 'short' | 'bob' | 'curly') =>
  head({ x, y, s, skin, hair, style, look: [0.1, 1], eyes: 'smile', mouth: 'small', coat });
const classYoko = () =>
  bg('a4') +
  // Standing, she sees over everybody to the back of the room.
  path('M0 176H800V600H0Z', 'a3') + rect(0, 168, W, 12, 'a2') +
  rect(40, 22, 214, 112, 'a2', 5) + times(5, (i) => rect(54 + (i % 3) * 66, 34 + Math.floor(i / 3) * 50, 52, 40, i % 2 ? 'a4' : 'w', 2)) + line('M66 48h28M66 60h20M132 48h28M198 48h26M198 60h28M66 98h26M132 98h28', 'a1', 3.5) +
  rect(640, 18, 110, 156, 'a2', 4) + rect(654, 34, 82, 62, 'a4', 3) + dot(662, 118, 6, 'a0') +
  dot(566, 62, 34, 'a1') + dot(566, 62, 27, 'w') + line('M566 62V42M566 62L580 70', 'a0', 4) +
  learner(94, 168, 0.42, 'a0', 'a1', 's3', 'curly') + learner(208, 172, 0.42, 'a1', 'w', 's1', 'bob') + path('M20 214H290L316 246H-10Z', 'w') + rect(-10, 246, 326, 9, 'a2') + line('M28 255V330M284 255V330', 'a2', 7) + rect(66, 220, 54, 16, 'a3', 2) + rect(184, 220, 54, 16, 'a3', 2) +
  learner(712, 176, 0.5, 'a0', 'a2', 's2', 'short') + path('M600 230H800V266H578Z', 'w') + rect(578, 266, 230, 9, 'a2') + rect(676, 238, 62, 18, 'a3', 2) +
  // Thu, sitting, looks up at the voice.
  head({ x: 420, y: 150, s: 1, skin: 's2', hair: 'a0', style: 'tail', look: [0.05, -0.95], mouth: 'small', nose: 'small', child: 0.22, coat: 'a1', collar: 'a4', turn: 3, brow: 0.6 }) +
  path('M0 316H800V600H0Z', 'w') + rect(0, 308, W, 12, 'a2') +
  group(rect(-70, -38, 140, 76, 'a1', 6) + text('辞書', 0, 10, 30, 'a4', mid), 704, 388, 170) + cup(84, 372) +
  group(notebook(), 408, 452, 176, 0.88) +
  // Her hands on the far edge of the page, the pencil stopped.
  sleeve('M520 300L626 296', 'a1', 54) + sleeve('M320 300L212 296', 'a1', 54) + line('M628 296l6 4M210 296l-6 4', 'a4', 54) +
  flat({ x: 628, y: 362, turn: 194, scale: 0.72, flip: -1, skin: 's2', sleeve: 'a1', bare: true }) +
  writing({ x: 206, y: 362, turn: 166, scale: 0.74, skin: 's2', sleeve: 'a1', bare: true }, 'a0') +
  // Yoko's own finger, and the other hand flat on the table.
  pointing({ x: 346, y: 604, turn: 36, scale: 0.94, flip: -1, skin: 's1', sleeve: 'a0', cuff: 'w' }) +
  flat({ x: 690, y: 582, turn: -10, scale: 0.98, skin: 's1', sleeve: 'a0', cuff: 'w' });

/* 2034: the light nobody drew, and the island under it. */
const LIGHT = 'M-62 -92L44 -100L70 -26L-46 -14Z';
/** Pencil laid flat and rubbed: slanting strokes with ragged ends. */
const rubbed = (x0: number, x1: number, top: number, bottom: number, seed: number) =>
  times(Math.floor((x1 - x0) / 9), (i) => {
    const x = x0 + i * 9;
    const a = top + rnd(i + seed) * 9;
    const b = bottom - rnd(i + seed + 40) * 13;
    return path(`M${x + 10} ${a}L${x + 24} ${a - 7}L${x + 6} ${b + 7}L${x - 8} ${b}Z`, 'a0');
  });
const lightPaper = () =>
  path('M-158 -140L158 -140L160 138L120 134L96 140L60 133L24 141L-18 134L-60 141L-96 133L-130 139L-160 134Z', 'y') +
  // Everything but the light is rubbed dark, and the pipes a little less.
  rubbed(-134, 138, -124, 18, 3) + line('M-116 -110V6M-94 -110V6M92 -112V2', 'a1', 11) + line('M112 -112V2', 'a2', 7) + line('M-74 2H76', 'a1', 9) +
  path(LIGHT, 'y') +
  rubbed(-134, 138, 38, 126, 90) + line('M-108 60h34M-60 52h24M70 104h40M20 112h30M-10 48h22', 'a1', 4) +
  path('M-104 112Q-24 40 116 62Q-6 74 -104 112Z', 'y');

const pipe = (d: string, c: Ink, hi: Ink, w = 26) => line(d, 'a0', w + 8) + line(d, c, w) + line(d, hi, w / 6, 'opacity=".6" transform="translate(-4 -5)"');
const flange = (x: number, y: number, up = true) => (up ? rect(x - 24, y - 8, 48, 16, 'a0', 3) : rect(x - 8, y - 24, 16, 48, 'a0', 3));
const gauge = (x: number, y: number, r: number, a: number) => dot(x, y, r, 'a0') + dot(x, y, r - 6, 'w') + times(7, (i) => line(`M${x + Math.sin(-2 + i * 0.67) * (r - 14)} ${y - Math.cos(-2 + i * 0.67) * (r - 14)}L${x + Math.sin(-2 + i * 0.67) * (r - 10)} ${y - Math.cos(-2 + i * 0.67) * (r - 10)}`, 'a0', 3)) + line(`M${x} ${y}L${x + Math.sin(a) * (r - 14)} ${y - Math.cos(a) * (r - 14)}`, 'a0', 4);
/** The floor is an iron net; there is another floor under it. */
const grating = (y: number, c: Ink, under: Ink) =>
  path(`M0 ${y}H800V600H0Z`, under) + times(19, (i) => line(`M${400 + (i - 9) * 40} ${y}L${400 + (i - 9) * 128} 600`, c, 4)) + times(7, (i) => line(`M0 ${y + 6 + i * i * 5}H800`, c, 3 + i * 0.7)) + rect(0, y - 6, W, 12, c);

const engineToma = () =>
  bg('a1') +
  // The way they came down: iron stairs, and the generators that never stop.
  path('M0 0H800V60H0Z', 'a0') + times(16, (i) => line(`M${i * 54} 0L${i * 54 - 20} 60`, 'a1', 5)) +
  line('M566 400L800 110M640 400L800 196', 'a0', 12) + times(7, (i) => line(`M${588 + i * 34} ${386 - i * 42}h62`, 'a3', 9)) + line('M560 312L786 34M600 360V262M690 250V152', 'a3', 7) +
  rect(-20, 236, 268, 180, 'a2', 12) + rect(-20, 236, 268, 22, 'a3', 8) + times(3, (i) => rect(8 + i * 78, 178, 58, 66, 'a3', 8) + rect(18 + i * 78, 162, 38, 20, 'a0', 4) + dot(37 + i * 78, 330, 25, 'a0') + dot(37 + i * 78, 330, 17, 'a1')) + rect(0, 384, 236, 12, 'a0') +
  pipe('M-10 116H214Q250 116 250 152V420', 'a3', 'w') + flange(250, 250) + flange(110, 116, false) + rect(150, 103, 34, 26, 'a4') + line('M30 116h44m-14 -9l14 9l-14 9', 'a0', 5) +
  pipe('M330 -10V200', 'a2', 'a4', 20) + pipe('M362 -10V200', 'a2', 'a4', 20) + rect(319, 90, 22, 18, 'w') + rect(351, 90, 22, 18, 'a0') +
  gauge(296, 176, 32, 0.6) +
  grating(410, 'a0', 'a2') +
  // The chief engineer: not tall, white coming into his hair.
  head({ x: 456, y: 206, s: 1.12, skin: 's3', hair: 'a0', style: 'short', look: [-0.1, 0.15], eyes: 'open', mouth: 'smile', nose: 'round', lines: true, coat: 'a3', collar: 'w', stubble: true, turn: 3 }) +
  line('M382 158Q380 122 398 104M394 160Q394 136 408 120M536 162Q538 128 522 106M524 160Q524 138 512 122', 'w', 5) +
  line('M368 196Q358 62 460 66Q560 70 546 202', 'a4', 11) + rect(352, 186, 32, 64, 'a4', 14) + rect(534, 192, 32, 64, 'a4', 14) +
  line('M456 420V600', 'a1', 5) + rect(516, 436, 78, 74, 'a2', 5) + line('M530 418V452M546 414V452M562 418V452', 'a0', 7) + line('M578 432V452', 'w', 8) +
  // The torn page arrives, the wrong way up, still under his hand.
  sleeve('M352 400L326 300L300 288', 'a3', 60) + line('M299 287l-8 -4', 'w', 58) +
  holding({ x: 218, y: 340, turn: -127, scale: 0.86, skin: 's3', sleeve: 'a3', bare: true }).under +
  group(lightPaper(), 322, 462, 174, 1) +
  holding({ x: 218, y: 340, turn: -127, scale: 0.86, skin: 's3', sleeve: 'a3', bare: true }).over +
  holding({ x: 156, y: 590, turn: 34, scale: 1, flip: -1, skin: 's3', sleeve: 'a0', cuff: 'w' }).over +
  thumbUp({ x: 660, y: 512, turn: -8, scale: 1.12, skin: 's3', sleeve: 'a0', cuff: 'w' });

const engineRavi = () =>
  bg('a0') +
  // The light falls through the floor above: the four corners of the page.
  path('M112 0H292L356 300L60 300Z', 'a1', 'opacity=".55"') +
  group(path(LIGHT, 'w') + line('M-36 -94L-8 -18M-8 -96L22 -21M18 -98L48 -24M-57 -66L54 -75M-52 -40L62 -50', 'a3', 4), 206, 214, 0, 1.55) +
  pipe('M-10 26H820', 'a2', 'a4', 22) + pipe('M36 40V420', 'a2', 'a4') + pipe('M78 40V420', 'a1', 'a3', 20) + flange(36, 210) + rect(23, 120, 26, 30, 'w') + rect(68, 156, 20, 22, 'a3') + pipe('M336 40V420', 'a1', 'a3', 20) + flange(336, 116) +
  // The main engine, asleep, longer than a kitchen; the other two take its picture.
  path('M560 130H820V420H540Z', 'a2') + rect(546, 212, 274, 16, 'a3') + times(3, (i) => rect(578 + i * 82, 70, 56, 66, 'a3', 8) + rect(588 + i * 82, 54, 36, 20, 'a1', 4) + rect(574 + i * 82, 246, 60, 92, 'a1', 8) + dot(604 + i * 82, 292, 19, 'a0')) + line('M548 206V160H820M640 206V160M730 206V160', 'a4', 6) +
  grating(396, 'a1', 'a0') +
  head({ x: 742, y: 302, s: 0.46, skin: 's1', hair: 'a0', style: 'helmet', cap: 'w', look: [-0.6, -0.6], mouth: 'open', coat: 'a4' }) + path('M694 470H786L796 600H684Z', 'a2') + line('M740 500V600', 'a0', 5) + line('M690 398L672 316M790 398L700 322', 'a4', 22) + rect(646, 276, 62, 38, 'a0', 6) + rect(652, 281, 50, 28, 'a3', 3) +
  // Toma: no voice down here, so the thumb.
  head({ x: 446, y: 198, s: 1.14, skin: 's3', hair: 'a0', style: 'curly', look: [0, 0.2], mouth: 'smile', nose: 'round', coat: 'a2', collar: 'a4', turn: -3, brow: 0.5 }) +
  dot(355, 222, 7, 'w') + dot(535, 212, 7, 'w') +
  path('M286 420L330 392L352 600H270ZM604 420L562 390L548 600H626Z', 'a4') +
  thumbUp({ x: 196, y: 440, turn: -6, scale: 0.94, flip: -1, skin: 's3', sleeve: 'a2', cuff: 'a4' }) +
  holding({ x: 590, y: 376, turn: -62, scale: 0.8, skin: 's3', sleeve: 'a2', bare: true }).under +
  group(lightPaper(), 424, 454, -4, 1) +
  holding({ x: 590, y: 376, turn: -62, scale: 0.8, skin: 's3', sleeve: 'a2', bare: true }).over +
  // The viewer's own hand, giving it away.
  flat({ x: 632, y: 528, turn: -60, scale: 1.02, skin: 's3', sleeve: 'a3', cuff: 'w' });

export const tetsuArt = [classThu, classYoko] as const;
export const hikariArt = [engineToma, engineRavi] as const;
