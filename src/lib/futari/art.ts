import { dot, group, head, holding, line, path, pointing, rect, rnd, ship, text, times, waves, writing, W, H, type Ink } from './kit';
import { hohabaArt, nekutaiArt, tsukiArt } from './art-far';
import { dentakuArt, kitekiArt, umiArt } from './art-more';
import { hikariArt, tetsuArt } from './art-rooms';
import { toudaiArt } from './art-sea';

/** The pictures, by moment, first the left person's eyes and then the right one's. */
const bg = (c: Ink) => rect(0, 0, W, H, c);
const mid = 'text-anchor="middle"';

/* 1946: a knitted hat with a name sewn inside. */
const ribs = (y: number) => times(17, (i) => line(`M${-160 + i * 20} ${y}q4 20 0 44`, 'y2', 5));
const hatSewing = () => {
  const hat = path('M-190 92Q-206 -140 0 -150Q206 -140 190 92Q0 132 -190 92Z', 'y') + path('M-164 74Q-168 -96 0 -104Q168 -96 164 74Q0 104 -164 74Z', 'y2') + times(6, (i) => line(`M${-132 + i * 10} ${50 - i * 29}Q0 ${84 - i * 32} ${132 - i * 10} ${50 - i * 29}`, 'y', 5, 'opacity=".7"')) + group(ribs(64), 0, 0);
  return (
    bg('a3') +
    rect(0, 0, W, 170, 'a1') +
    times(3, (i) => path(`M${120 + i * 230} 170V70Q${175 + i * 230} -10 ${230 + i * 230} 70V170Z`, 'a3') + line(`M${175 + i * 230} 28V170M${120 + i * 230} 100h110`, 'a1', 6)) +
    rect(0, 170, W, 26, 'a2') +
    // The box of clothes for the ship.
    path('M536 236L800 214V470L560 480Z', 'a2') + path('M536 236L560 196L800 180V214Z', 'a1') + path('M560 196Q620 130 700 168T800 150V214L560 230Z', 'a4') + path('M600 190Q650 152 760 186L752 212L600 222Z', 'w') + text('EUROPA', 602, 372, 38, 'a0', 'transform="rotate(-4 602 372)"') +
    path('M40 260q70 -44 150 -8l8 52q-80 -34 -158 10Z', 'a4') + line('M50 276q66 -30 136 -4', 'a2', 4) +
    group(hat + rect(-86, -34, 172, 62, 'w', 4) + text('LUCÍA', 0, 12, 48, 'a0', mid) + line('M-80 -28h30M-40 -28h30M0 -28h22', 'a0', 4), 372, 344, -5, 1.12) +
    line('M404 304Q470 246 512 330', 'a0', 3) +
    writing({ x: 474, y: 414, turn: 12, scale: 1.05, skin: 's1', sleeve: 'a1', cuff: 'w' }, 'a0', true) +
    holding({ x: 168, y: 470, turn: 40, scale: 1.05, flip: -1, skin: 's1', sleeve: 'a1', cuff: 'w' }).under +
    holding({ x: 168, y: 470, turn: 40, scale: 1.05, flip: -1, skin: 's1', sleeve: 'a1', cuff: 'w' }).over
  );
};
const hatWorn = () =>
  bg('a4') +
  // A cold room seen from very low down.
  path('M0 0H800V210L560 250H190L0 330Z', 'a3') + rect(560, 40, 190, 220, 'a1', 4) + rect(574, 54, 162, 192, 'a4') + line('M655 54V246M574 150H736', 'a1', 8) + times(26, (i) => dot(580 + rnd(i) * 150, 60 + rnd(i + 50) * 180, 4 + rnd(i + 9) * 3, 'w')) +
  line('M0 250L170 200M40 0V120', 'a2', 6) +
  head({ x: 356, y: 352, s: 1.75, skin: 's1', hair: 'a1', style: 'scarf', look: [0.1, 0.9], mouth: 'smile', nose: 'long', coat: 'a2', brow: 0.4 }) +
  // Her two hands bring the hat down over the viewer's eyes: the brim is the top of the world.
  holding({ x: 96, y: 236, turn: 128, scale: 1.25, skin: 's1', sleeve: 'a2', cuff: 'a1' }).under +
  holding({ x: 704, y: 236, turn: -128, scale: 1.25, flip: -1, skin: 's1', sleeve: 'a2', cuff: 'a1' }).under +
  path('M0 0H800V150Q400 262 0 150Z', 'y') +
  times(33, (i) => line(`M${i * 25 + 2} ${118 + Math.sin((i / 32) * Math.PI) * 50}v${34}`, 'y2', 7)) +
  path('M0 0H800V104Q400 212 0 104Z', 'y2') + times(4, (i) => line(`M0 ${14 + i * 24}Q400 ${118 + i * 26} 800 ${14 + i * 24}`, 'y', 5, 'opacity=".75"')) +
  group(rect(-104, -36, 208, 72, 'w', 4) + text('LUCÍA', 0, 19, 58, 'a0', mid) + line('M-96 -30h34M-50 -30h34M-4 -30h34M42 -30h34', 'a1', 4), 400, 92, 180);

/* 1967: a picture postcard of a shipyard in the snow. */
const cardWrite = () =>
  bg('a3') +
  rect(0, 0, W, 300, 'a4') + path('M0 214H800V300H0Z', 'a2') + ship(560, 226, 1.25, 'a1', 'w', 'freighter') + line('M96 214V40H280M96 70L186 40M250 40V120', 'a1', 12) + rect(236, 120, 30, 20, 'a1') +
  times(40, (i) => dot(rnd(i) * 800, rnd(i + 70) * 270, 4 + rnd(i + 3) * 3, 'w')) +
  path('M0 292H800V600H0Z', 'a1') + rect(0, 288, W, 14, 'a0') +
  group(
    rect(-262, -150, 524, 316, 'y', 8) + line('M0 -118V130', 'a0', 3) +
      text('ここはいま雪です。', -238, -66, 22, 'a0') + text('海も白くて、', -238, -22, 22, 'a0') + text('船が黒く見えます。', -238, 22, 22, 'a0') + text('ハンナ', -120, 92, 25, 'a0') +
      line('M24 -10H236M24 40H236M24 90H236', 'y2', 4) + text('SAINT-LOUIS', 26, -20, 29, 'a0') + text('près de la', 26, 30, 27, 'a0') + text('poste', 26, 80, 27, 'a0') +
      rect(176, -132, 66, 78, 'w', 2) + rect(184, -124, 50, 62, 'a2') + ship(209, -80, 0.13, 'a0', 'w', 'freighter'),
    350, 402, -3,
  ) +
  writing({ x: 552, y: 572, turn: -2, scale: 0.98, skin: 's1', sleeve: 'a2', cuff: 'w' }, 'a0');
const snowCard = rect(-128, -88, 256, 176, 'y', 4) + rect(-112, -72, 224, 144, 'a4') + path('M-112 26H112V72H-112Z', 'w') + line('M-84 26V-46H-14M-84 -28L-50 -46M-26 -46V-14', 'a1', 7) + ship(42, 32, 0.46, 'a1', 'a3', 'freighter') + times(18, (i) => dot(-108 + rnd(i) * 216, -68 + rnd(i + 31) * 110, 3.4, 'w'));
const cardWall = () =>
  bg('a3') +
  // The far wall, lit from the yard; the viewer is five and stands close under it.
  path('M0 0H800V430L0 470Z', 'a4') + path('M0 470L800 430V600H0Z', 'a2') + times(5, (i) => line(`M${-40 + i * 210} 600L${90 + i * 160} ${466 - i * 8}`, 'a1', 4, 'opacity=".5"')) +
  path('M640 40H800V442L640 448Z', 'a1') + path('M656 56H800V438L656 442Z', 'a3') + dot(746, 128, 42, 'w') + line('M656 330Q720 310 800 326', 'a2', 6) + line('M690 442V250M690 290q-50 -46 -70 -8M690 268q46 -54 78 -20M690 254q-10 -64 -52 -58M690 254q24 -54 60 -44', 'a1', 9) +
  // Father's back and the arm that pins the card.
  path('M20 600Q10 330 130 306L262 306Q352 330 344 600Z', 'a1') + line('M182 316V600', 'a0', 4, 'opacity=".5"') +
  path('M276 322Q396 300 434 208L478 228Q452 366 328 414Z', 'a1') + line('M446 214L470 160', 's3', 40) + dot(474, 150, 27, 's3', 25) +
  head({ x: 196, y: 224, s: 0.98, skin: 's3', hair: 'a0', style: 'short', look: [1, -0.6], mouth: 'smile', nose: 'round', stubble: true, turn: 8 }) +
  path('M108 140Q196 78 292 140L300 162Q196 128 100 162Z', 'a1') + rect(150, 116, 92, 12, 'a3', 5) +
  group(snowCard, 536, 196, 4, 1.08) + dot(530, 108, 9, 'a0') + line('M474 142L520 112', 's3', 20) +
  // The viewer's own hand reaches up, too short.
  pointing({ x: 588, y: 560, turn: -10, scale: 0.8, skin: 's3', sleeve: 'a1', cuff: 'a4' });

/* 1970: writing paper, and a child asleep. */
const paperShop = () =>
  bg('a4') +
  times(3, (r) => rect(0, 40 + r * 118, W, 12, 'a1') + times(19, (i) => { const h = 50 + rnd(i + r * 30) * 44; return rect(i * 43 + 2, 40 + r * 118 - h, 34, h, (['a2', 'a3', 'w', 'a1'] as Ink[])[Math.floor(rnd(i * 3 + r) * 4)], 2); })) +
  // The child asleep against her mother's shoulder, tied with a wide band.
  path('M306 600Q286 380 400 350L526 350Q640 380 640 600Z', 'a1') +
  head({ x: 612, y: 330, s: 0.8, skin: 's1', hair: 'a0', style: 'bob', eyes: 'shut', mouth: 'small', child: 1, turn: 24, look: [-0.6, 0.6] }) + path('M560 416Q690 396 706 520L690 600H560Z', 'a3') + times(5, (i) => dot(600 + (i % 3) * 38, 450 + Math.floor(i / 3) * 52, 8, 'w')) +
  head({ x: 446, y: 214, s: 1.18, skin: 's1', hair: 'a0', style: 'bun', look: [-0.3, 0.5], eyes: 'smile', mouth: 'smile', nose: 'round', coat: 'w', collar: 'a3', turn: -3 }) +
  path('M348 386L560 600H508L322 420Z', 'a2') + path('M560 386L380 600H432L590 420Z', 'a2') +
  rect(0, 486, W, 114, 'a2') + rect(0, 478, W, 16, 'a1') +
  group(path('M-120 -80H120L150 80H-150Z', 'y') + line('M-104 -40H104M-112 -12H112M-120 16H120M-128 44H128', 'y2', 4) + text('便箋', 0, -52, 20, 'a0', mid), 262, 520, -4) +
  group(dot(0, 0, 20, 'a3') + text('10', 0, 7, 19, 'a0', mid), 446, 536) + group(dot(0, 0, 20, 'a3') + text('10', 0, 7, 19, 'a0', mid), 490, 552) +
  pointing({ x: 112, y: 588, turn: 38, scale: 0.86, skin: 's1', sleeve: 'a0', cuff: 'w' });
const asleep = () =>
  bg('a0') +
  // Inside closed eyes: warm dark, her mother's back, and voices that come through it.
  times(7, (i) => dot(400, 660, 620 - i * 78, i % 2 ? 'a0' : 'a1', 560 - i * 70, `opacity="${0.16 + i * 0.05}"`)) +
  line('M0 262Q210 420 392 300', 'a3', 9) + line('M408 300Q590 420 800 262', 'a3', 9) +
  times(9, (i) => { const k = i / 8; const x = 24 + k * 350; const y = 270 + Math.sin(k * Math.PI) * 78 + k * 22; return line(`M${x} ${y}l${(k - 0.5) * 40} 44`, 'a3', 7) + line(`M${W - x} ${y}l${(0.5 - k) * 40} 44`, 'a3', 7); }) +
  // A slip of yellow: the paper under the shop's lamp, through the lids.
  path('M286 306Q350 306 394 292Q350 330 270 332Z', 'y', 'opacity=".9"') +
  text('びんせん、ください', 70, 150, 42, 'a4', 'transform="rotate(-4 70 150)"') + text('はい、二十円', 470, 200, 36, 'a3', 'transform="rotate(5 470 200)"') + text('まあ、島から', 96, 224, 25, 'a2', 'transform="rotate(-2 96 224)"') +
  times(3, (i) => line(`M${300 + i * 74} 500q22 -30 44 0t44 0`, 'a2', 7, `opacity="${0.8 - i * 0.2}"`)) + text('とん　とん', 328, 566, 30, 'a2');

/* 1975: one call, two switchboards, twelve rings. */
const clock = (x: number, y: number, r: number) => dot(x, y, r, 'a0') + dot(x, y, r - 9, 'w') + times(12, (i) => dot(x + Math.sin((i * Math.PI) / 6) * (r - 20), y - Math.cos((i * Math.PI) / 6) * (r - 20), 3, 'a0')) + line(`M${x} ${y}L${x + Math.sin(1.13) * r * 0.45} ${y - Math.cos(1.13) * r * 0.45}`, 'a0', 7) + line(`M${x} ${y}L${x + Math.sin(1.047) * r * 0.7} ${y - Math.cos(1.047) * r * 0.7}`, 'a0', 4);
const boardOsaka = () =>
  bg('a0') +
  rect(90, 130, 620, 330, 'a1', 10) + times(5, (r) => times(14, (c) => dot(130 + c * 42, 172 + r * 58, 12, 'a0') + dot(130 + c * 42, 172 + r * 58 - 23, 5, rnd(r * 14 + c) > 0.93 ? 'a4' : 'a2'))) +
  dot(466, 265, 34, 'y', 34, 'opacity=".25"') + dot(466, 265, 8, 'y') +
  rect(0, 0, W, 104, 'a0') + clock(400, 62, 52) + text('大阪　夜中', 120, 74, 34, 'a3') + text('9階', 616, 74, 34, 'a3') +
  rect(60, 452, 680, 148, 'a2') + rect(60, 446, 680, 14, 'a3') + times(8, (i) => rect(110 + i * 76, 480, 14, 40, 'a0', 6) + dot(117 + i * 76, 476, 11, 'a4')) +
  group(rect(-86, -56, 172, 112, 'w', 4) + text('903', -66, -10, 34, 'a0') + text('ブエノスアイレス', -70, 26, 17, 'a0'), 668, 520, 6) +
  line('M466 288C470 400 380 380 330 470S120 520 0 420', 'y', 13) + rect(458, 268, 17, 46, 'y', 5) +
  pointing({ x: 392, y: 442, turn: 24, scale: 0.98, skin: 's1', sleeve: 'a3', cuff: 'w' });
const boardBaires = () =>
  bg('a4') +
  rect(0, 0, 210, 300, 'w') + line('M105 0V300M0 150H210', 'a3', 9) + dot(60, 74, 34, 'a3') + rect(208, 0, 16, 306, 'a2') +
  rect(250, 130, 480, 320, 'a2', 10) + times(4, (r) => times(10, (c) => dot(290 + c * 45, 182 + r * 66, 14, 'a1') + dot(290 + c * 45, 182 + r * 66, 7, 'a0'))) +
  clock(490, 64, 52) + text('BUENOS AIRES', 562, 60, 25, 'a1') + text('昼', 562, 94, 27, 'a1') +
  // The fan that lifts the corners of the slips.
  group(line('M0 0V120', 'a1', 14) + rect(-52, 112, 104, 18, 'a1', 8) + dot(0, 0, 66, 'a3') + times(3, (i) => group(path('M0 0Q36 -52 6 -58Q-34 -44 0 0Z', 'a1'), 0, 0, i * 120 + 20)) + times(4, (i) => `<circle r="${22 + i * 14}" style="fill:none;stroke:var(--a1);stroke-width:3"/>`), 116, 318) +
  rect(0, 446, W, 154, 'a3') + rect(0, 440, W, 14, 'a1') +
  group(path('M-110 -56H96L110 -30L104 60H-110Z', 'w') + path('M96 -56L110 -30L80 -34Z', 'a3') + text('OSAKA', -92, -10, 34, 'a0') + text('12', -92, 38, 38, 'a0'), 640, 526, -5) +
  line('M425 256C430 380 520 400 560 470S720 420 800 420', 'y', 13) + rect(417, 238, 17, 46, 'y', 5) +
  // One finger, tapping on the table like the other operator far away.
  pointing({ x: 324, y: 590, turn: 10, scale: 0.98, skin: 's1', sleeve: 'a1', cuff: 'w', flip: -1 }) + line('M278 440l-16 -16M300 430l-4 -22M258 456l-22 -6', 'a0', 5);

/* 1987: a voice on the short wave. */
const voice = (y: number, from: number, to: number, w = 9) => {
  let d = `M${from} ${y}`;
  for (let x = from; x <= to; x += 8) d += `L${x} ${Math.round(y + Math.sin(x / 11) * 34 * Math.sin(((x - from) / (to - from)) * Math.PI) * (0.5 + 0.5 * Math.sin(x / 47)))}`;
  return line(d, 'y', w);
};
const radioHanna = () =>
  bg('a0') +
  rect(80, 30, 640, 260, 'a1', 6) + times(4, (b) => rect(100 + b * 158, 84 + (b % 2) * 32, 134, 206, 'a0') + times(24, (i) => rect(110 + b * 158 + (i % 4) * 31, 100 + (b % 2) * 32 + Math.floor(i / 4) * 30, 19, 17, rnd(i + b * 24) > 0.72 ? 'a3' : 'a1', 1))) + rect(392, 30, 16, 260, 'a2') + rect(60, 286, 680, 20, 'a2') +
  rect(0, 440, W, 160, 'a1') +
  group(
    rect(-270, -128, 540, 256, 'a2', 22) + rect(-250, -108, 500, 216, 'a3', 14) + rect(-226, -84, 210, 168, 'a1', 10) + times(10, (i) => line(`M-212 ${-68 + i * 15}H-30`, 'a2', 5)) +
      rect(6, -84, 224, 92, 'w', 8) + times(5, (i) => text(String([31, 41, 49, 60, 75][i]), 24 + i * 42, -50, 17, 'a0')) + times(21, (i) => line(`M${18 + i * 10} -36v${i % 5 ? 10 : 18}`, 'a0', 2.4)) + line('M132 -78V2', 'a0', 5) + dot(52, 56, 28, 'a1') + line('M52 56L66 38', 'a4', 5) + dot(186, 56, 28, 'a1') + line('M186 56L172 38', 'a4', 5),
    390, 420,
  ) +
  line('M620 296L742 60', 'a3', 7) + dot(742, 60, 8, 'a3') + voice(418, 150, 372, 8) +
  group(rect(-34, 40, 68, 460, 's1', 30) + path('M-50 128Q0 112 50 128L74 640L-74 640Z', 'a4') + path('M-40 60Q-52 6 -36 -26L34 -26Q50 10 38 66Z', 's1') + line('M-20 -20L-14 -74M6 -24L10 -80M28 -18L32 -66', 'a2', 28) + line('M-20 -20L-14 -74M6 -24L10 -80M28 -18L32 -66', 's1', 23) + line('M-34 20Q-54 -8 -44 -40', 's1', 24), 604, 552, -10, 0.94);
const radioAminata = () =>
  bg('a1') +
  rect(60, 40, 680, 250, 'a0', 8) + rect(76, 56, 648, 218, 'a2') +
  // The engineer behind the glass counts her in.
  head({ x: 560, y: 158, s: 0.62, skin: 's3', hair: 'a0', style: 'curly', look: [-0.5, 0.2], mouth: 'grin', nose: 'round', coat: 'a4', collar: 'w', stubble: true }) + rect(76, 236, 648, 38, 'a1') + times(9, (i) => dot(112 + i * 38, 254, 9, i % 3 ? 'a3' : 'a4')) + line('M100 90L180 60M120 120L240 64', 'a4', 5, 'opacity=".4"') +
  rect(0, 430, W, 170, 'a0') + rect(0, 422, W, 14, 'a2') +
  // The microphone, close to the mouth: the largest thing in the world.
  line('M400 600V420', 'a3', 18) + rect(322, 150, 156, 262, 'a3', 74) + rect(338, 166, 124, 140, 'a0', 58) + times(6, (i) => line(`M346 ${190 + i * 20}H454`, 'a2', 5)) + times(5, (i) => line(`M${360 + i * 20} 176V296`, 'a2', 3)) + rect(322, 312, 156, 24, 'a4') + rect(364, 352, 72, 30, 'w', 4) + text('DAKAR', 400, 374, 19, 'a0', mid) +
  voice(236, 0, 800, 11) +
  group(rect(-110, -76, 220, 160, 'w', 3) + times(5, (i) => line(`M-90 ${-48 + i * 25}H${[88, 70, 92, 60, 20][i]}`, 'a2', 4)), 208, 500, -9) + group(rect(-110, -76, 220, 160, 'a4', 3) + times(5, (i) => line(`M-90 ${-48 + i * 25}H${[70, 92, 80, 88, 40][i]}`, 'a1', 4)), 596, 506, 8) +
  holding({ x: 108, y: 566, turn: 32, scale: 0.92, flip: -1, skin: 's3', sleeve: 'a2', cuff: 'a4' }).over + group(path('M-44 120L-34 20Q0 -8 34 20L44 120Z', 's3') + path('M-60 110H60L80 400H-80Z', 'a2') + rect(-62, 108, 124, 22, 'a4', 8), 96, 552, 32, 0.92) +
  group(path('M-44 120L-34 20Q0 -8 34 20L44 120Z', 's3') + path('M-60 110H60L80 400H-80Z', 'a2') + rect(-62, 108, 124, 22, 'a4', 8), 700, 552, -32, 0.92) + holding({ x: 690, y: 566, turn: -32, scale: 0.92, skin: 's3', sleeve: 'a2', cuff: 'a4' }).over;

/* 1987: steel plates cross the world. */
const plate = (x: number, y: number, s = 1, turn = 0) => group(path('M-150 -10L130 -30L170 4L-116 26Z', 'y') + path('M-116 26L170 4V16L-116 40Z', 'y2') + path('M-150 -10L-116 26V40L-150 4Z', 'y2'), x, y, turn, s);
const portBaires = () =>
  bg('a4') + dot(640, 110, 52, 'w') + path('M0 330H800V420H0Z', 'a2') + waves(330, 'a3', 5, 2) +
  // The bow stands over the quay.
  path('M0 90L380 128Q420 260 300 420H0Z', 'a1') + path('M0 90L380 128L374 160L0 128Z', 'w') + times(4, (i) => dot(60 + i * 70, 200 + i * 5, 15, 'a3') + dot(60 + i * 70, 200 + i * 5, 9, 'a0')) + line('M40 252q18 -22 32 0t30 -4M128 256h40m-20 -22v46m-20 -22l-6 28M206 238v40m-16 -28h34m-30 30h28', 'w', 8) + line('M330 196q18 20 0 46M330 242q-10 14 10 18', 'a3', 9) +
  line('M800 20L470 60M800 60L470 60M720 30V64M640 40V62M560 50V62', 'a1', 9) + line('M500 60V206', 'a0', 5) + line('M500 206L396 262M500 206L606 246', 'a0', 4) + plate(506, 262, 0.92, 2) +
  path('M0 414H800V600H0Z', 'a3') + line('M0 414H800', 'a1', 8) + plate(600, 432, 0.7) + plate(604, 414, 0.7) +
  times(6, (i) => line(`M${-60 + i * 180} 600L${120 + i * 120} 420`, 'a2', 3)) +
  // Daniel, grown up, points: from the other side of the earth.
  path('M560 600Q556 470 660 450H730Q810 470 800 600Z', 'a1') + line('M610 494L502 420', 'a1', 46) + line('M500 418L462 392', 's1', 28) + line('M464 394L438 374', 's1', 13) +
  head({ x: 692, y: 402, s: 0.72, skin: 's1', hair: 'a0', style: 'short', look: [-0.9, -0.5], mouth: 'open', nose: 'long', stubble: true }) +
  group(rect(-34, 50, 66, 300, 's1', 30) + path('M-56 120H56L80 400H-80Z', 'a0') + rect(-70, -20, 150, 104, 'a1', 14) + line('M-46 -18Q0 -84 52 -18', 'a1', 10) + line('M-30 8h64M-30 34h64', 's1', 21), 200, 548, 0, 0.95);
const portTobata = () =>
  bg('a3') + times(4, (i) => group(rect(0, -210, 26, 210, 'a1') + times(2, (k) => dot(24 + k * 40 + i * 6, -226 - k * 26, 34 + k * 12, 'a4', 24 + k * 8)), 60 + i * 74, 306)) + rect(0, 250, 420, 60, 'a1') + path('M0 306H800V440H0Z', 'a2') + waves(306, 'a4', 9, 3) +
  // The stern is leaving, deep in the water with plates.
  group(path('M-250 -90L230 -90Q262 -40 240 26H-214Z', 'a0') + path('M-250 -90L230 -90L234 -74L-246 -74Z', 'w') + rect(108, -206, 104, 118, 'w', 4) + rect(120, -192, 80, 18, 'a1') + rect(134, -248, 44, 44, 'a1') + times(3, (i) => plate(-90, -100 - i * 15, 0.86)) + line('M-216 -90V-200M-40 -128V-210M-216 -196L-130 -130M-40 -206L-120 -130', 'a1', 7), 500, 320, 0, 0.98) +
  path('M0 430H800V600H0Z', 'a4') + line('M0 430H800', 'a1', 9) + times(5, (i) => rect(40 + i * 190, 424, 46, 26, 'a1', 6)) +
  // The angler who knows where it goes.
  path('M52 600Q50 466 158 448H224Q312 462 308 600Z', 'a1') + head({ x: 190, y: 396, s: 0.74, skin: 's1', hair: 'a2', style: 'white', look: [0.9, -0.2], mouth: 'grin', nose: 'round', lines: true }) + path('M118 340Q190 280 262 338L300 356Q190 326 114 356Z', 'a0') + line('M286 520L560 190Q600 170 620 206', 'a0', 6) + line('M620 206V420', 'a1', 2) +
  group(rect(-150, -86, 300, 190, 'w', 6) + line('M0 -86V104', 'a3', 5) + path('M-124 -50q30 -20 48 6t-8 40t-34 -8ZM40 -46q30 -14 44 14t-4 56t-28 20t-12 -50Z', 'a2') + dot(-94, -26, 9, 'y') + dot(66, 38, 9, 'y') + line('M-94 -26Q-10 -96 66 38', 'a0', 3, 'stroke-dasharray="8 9"'), 566, 540, 5) +
  holding({ x: 416, y: 590, turn: 24, scale: 0.8, flip: -1, skin: 's1', sleeve: 'a2', cuff: 'w' }).over + holding({ x: 716, y: 592, turn: -20, scale: 0.8, skin: 's1', sleeve: 'a2', cuff: 'w' }).over;

/* 2006: a boy draws a dredger. */
const sketch = (s = 1) => group(rect(-150, -104, 300, 208, 'y', 6) + line('M-150 -92h300', 'y2', 8) + line('M-118 40H112L92 70H-96ZM-88 40V0H-34V40M8 40L56 -56L92 38M56 -56L118 -12L134 44M-74 0V-26H-60V0', 'a0', 6) + line('M-128 78q14 -8 28 0t28 0t28 0t28 0t28 0t28 0', 'a0', 4), 0, 0, 0, s);
const sketchMinjun = () =>
  bg('a4') + path('M0 214H800V600H0Z', 'a2') + waves(222, 'a3', 3, 4) + ship(560, 236, 1.2, 'a0', 'w') +
  line('M36 236Q60 90 20 0M40 130q60 -60 110 -30M34 120q-40 -50 -80 -30M36 118q30 -80 90 -90', 'a1', 13) +
  path('M0 470Q240 402 420 436T800 440V600H0Z', 'a1') +
  // The boy looks up from the page.
  path('M196 600Q180 470 300 448H396Q506 470 500 600Z', 'w') + line('M300 460L320 600M394 460L380 600', 'a3', 5) +
  head({ x: 346, y: 368, s: 0.98, skin: 's3', hair: 'a0', style: 'short', look: [0.2, -0.9], mouth: 'small', child: 0.55, turn: -4 }) +
  group(sketch(0.92), 352, 540, -4) + line('M180 520Q190 580 236 574', 's3', 30) + line('M494 510Q520 560 474 582', 's3', 30) + line('M474 582L446 520', 'a0', 7) +
  // The viewer's thumb.
  group(rect(-34, 40, 68, 460, 's1', 30) + path('M-52 128Q0 112 52 128L74 640L-74 640Z', 'a3') + rect(-54, 122, 108, 24, 'w', 8) + path('M-46 74Q-56 0 -34 -22H36Q54 10 44 74Z', 's1') + line('M-36 0Q-40 -60 -30 -100', 'a2', 34) + line('M-36 0Q-40 -60 -30 -100', 's1', 28) + line('M-8 -14H34M-10 14H38M-10 42H36', 'a2', 5), 664, 500, -8, 0.95);
const sketchRavi = () =>
  bg('a4') + path('M0 150H800V600H0Z', 'a2') + waves(156, 'a3', 8, 3) + ship(168, 160, 1.02, 'a0', 'w') +
  path('M0 330Q300 296 800 330V600H0Z', 'a1') +
  // A stranger in a helmet has bent down over the page.
  head({ x: 512, y: 196, s: 1.36, skin: 's1', hair: 'a0', style: 'helmet', cap: 'w', look: [-0.6, 0.9], eyes: 'smile', mouth: 'grin', nose: 'small', coat: 'a3', collar: 'w', turn: -9 }) +
  path('M60 600Q90 420 330 420H480Q720 430 740 600Z', 'a0') + line('M400 430V600', 'a1', 6) +
  group(sketch(1.22), 384, 474, -3) +
  holding({ x: 176, y: 560, turn: 30, scale: 0.92, flip: -1, skin: 's3', sleeve: 'w', cuff: 'a3' }).over +
  writing({ x: 560, y: 566, turn: -16, scale: 0.92, skin: 's3', sleeve: 'w', cuff: 'a3' }, 'a4');

/* 2009: how much is the fish? */
const fish = (x: number, y: number, s: number, turn = 0) => group(path('M-130 0Q-60 -58 40 -42Q96 -30 124 0Q96 30 40 42Q-60 58 -130 0Z', 'y') + path('M-112 0L-176 -44Q-160 0 -176 44Z', 'y') + path('M-30 -46Q10 -82 50 -42ZM-20 46Q10 70 34 42Z', 'y2') + dot(88, -8, 9, 'w') + dot(90, -8, 5, 'a0') + line('M62 -30Q48 0 62 30', 'y2', 6) + times(6, (i) => line(`M${-70 + (i % 3) * 38} ${-14 + Math.floor(i / 3) * 26}q10 8 0 16`, 'y2', 4)), x, y, turn, s);
const scale = (x: number, y: number, s: number) => group(path('M-46 0L-66 120H66L46 0Z', 'a1') + dot(0, 62, 40, 'w') + times(9, (i) => { const a = -2.2 + i * 0.55; return line(`M${Math.sin(a) * 30} ${62 - Math.cos(a) * 30}L${Math.sin(a) * 36} ${62 - Math.cos(a) * 36}`, 'a0', 3); }) + line('M0 62L18 38', 'a0', 5) + path('M-150 -30H150L120 0H-120Z', 'a2') + rect(-156, -38, 312, 12, 'a0', 6), x, y, 0, s);
const fishMinjun = () =>
  bg('a3') + times(5, (i) => path(`M${i * 170 - 20} 0H${i * 170 + 140}L${i * 170 + 120} 74H${i * 170}Z`, i % 2 ? 'w' : 'a2')) + rect(0, 74, W, 10, 'a1') +
  path('M560 600Q540 330 640 290H730Q810 300 800 600Z', 'a1') + head({ x: 668, y: 196, s: 0.98, skin: 's2', hair: 'a0', style: 'bun', look: [-0.6, 0.4], mouth: 'smile', nose: 'small', coat: 'a1', collar: 'a4' }) +
  // Only her eyes and hair come over the scale.
  head({ x: 262, y: 322, s: 1.02, skin: 's2', hair: 'a0', style: 'bob', look: [0.3, -0.9], mouth: 'open', child: 1, coat: 'w', turn: 4 }) +
  path('M0 470H800V600H0Z', 'a1') + rect(0, 460, W, 16, 'a0') + times(8, (i) => group(path('M-60 0Q-20 -26 30 0Q-20 26 -60 0ZM-54 0L-84 -20V20Z', i % 2 ? 'a3' : 'a2') + dot(14, -3, 4, 'a0'), 80 + (i % 4) * 88, 516 + Math.floor(i / 4) * 48, -4)) +
  scale(548, 420, 0.98) + fish(552, 360, 0.86, -2) +
  group(rect(-34, 40, 68, 460, 's1', 30) + path('M-52 128Q0 112 52 128L74 640L-74 640Z', 'a4') + path('M-44 74Q-54 0 -36 -26H36Q52 6 42 74Z', 's1') + times(3, (i) => line(`M${-26 + i * 26} -20L${-34 + i * 32} -104`, 'a2', 28) + line(`M${-26 + i * 26} -20L${-34 + i * 32} -104`, 's1', 23)) + line('M-40 36Q-14 0 20 14', 'a2', 28) + line('M-40 36Q-14 0 20 14', 's1', 23), 716, 540, -14, 0.96);
const fishThu = () =>
  bg('a4') + path('M0 0H800L700 110H100Z', 'a2') + times(6, (i) => path(`M${i * 150 - 40} 0H${i * 150 + 34}L${140 + i * 100} 110H${100 + i * 100}Z`, 'w')) + dot(690, 190, 46, 'w') +
  // Seen from three years old: a man who goes up and up.
  path('M196 470Q150 210 330 180H520Q690 220 640 470Z', 'a2') + path('M372 178L424 330L478 178Z', 'w') + line('M424 330V470', 'a1', 5) + rect(500, 260, 74, 64, 'a1', 6) + line('M514 250V286M530 246V284', 'a4', 7) +
  head({ x: 424, y: 118, s: 0.86, skin: 's1', hair: 'a0', style: 'short', look: [-0.2, 0.9], eyes: 'smile', mouth: 'open', nose: 'small' }) +
  line('M230 300Q120 330 150 200', 'a2', 70) + line('M150 214L146 168', 's1', 46) + times(3, (i) => line(`M${126 + i * 22} 158L${104 + i * 40} 84`, 'a2', 27) + line(`M${126 + i * 22} 158L${104 + i * 40} 84`, 's1', 22)) + line('M120 186Q146 160 172 178', 's1', 24) +
  text('하나', 218, 70, 34, 'a0') + text('둘', 238, 116, 34, 'a0') + text('셋', 226, 162, 34, 'a0') +
  path('M0 426H800V600H0Z', 'a1') + rect(0, 416, W, 26, 'a0') + scale(420, 416, 1.2) + fish(420, 346, 1.18, 2) +
  path('M0 512H800V600H0Z', 'a0') + times(9, (i) => line(`M${40 + i * 90} 456V600`, 'a0', 4)) +
  times(2, (k) => group(path('M-46 60Q-54 0 -34 -12H34Q54 0 46 60Z', 's2') + times(4, (i) => line(`M${-30 + i * 20} -4V26`, 'a1', 4)), 120 + k * 560, 452, 0, 0.94));

/* 2016: a road drawn with a finger. */
const bridge = (x: number, y: number, s: number, c: Ink) => group(line('M-150 0V-190M-96 0V-190M96 0V-190M150 0V-190M-190 -176H190M-190 -146H190', c, 12) + line('M-150 -40L-96 -90M-150 -90L-96 -40M-150 -90L-96 -140M96 -40L150 -90M96 -90L150 -40M96 -140L150 -90M-190 -176L-150 -146L-110 -176L-70 -146L-30 -176L10 -146L50 -176L90 -146L130 -176L170 -146', c, 5) + line('M0 -146V-36', c, 4) + rect(-38, -40, 76, 26, c), x, y, 0, s);
const pocketbook = (road = true) => rect(-196, -122, 392, 244, 'y', 8) + line('M0 -122V122', 'y2', 8) + line('M-150 12V-76M-126 12V-76M-60 12V-76M-36 12V-76M-168 -68H-18M-168 -54H-18', 'a0', 5) + line('M-176 26H-10M-176 44H-10', 'a0', 4) + (road ? line('M-104 34H-168V94H72V-10H124V-88', 'a2', 15, 'opacity=".72"') + dot(72, 92, 5, 'a0') + dot(84, 100, 4, 'a0') : '');
const roadRavi = () =>
  bg('a4') + dot(130, 120, 58, 'w') + path('M0 296H800V420H0Z', 'a2') + waves(300, 'a3', 2, 3) + bridge(166, 300, 1.05, 'a1') + times(4, (i) => line(`M${40 + i * 64} 300V${120 + (i % 2) * 20}`, 'a3', 4)) +
  path('M0 392Q400 366 800 392V600H0Z', 'a1') +
  head({ x: 548, y: 196, s: 1.28, skin: 's1', hair: 'w', style: 'white', look: [-0.5, 0.9], mouth: 'small', nose: 'long', lines: true, coat: 'a2', collar: 'a4', turn: 5, brow: -0.6 }) + dot(462, 250, 7, 'a0') + dot(642, 240, 7, 'a0') +
  group(pocketbook(), 330, 462, -4, 1.12) +
  // Her finger comes in from the other side.
  pointing({ x: 556, y: 368, turn: -118, scale: 0.86, skin: 's1', sleeve: 'a2', cuff: 'w' }) +
  holding({ x: 118, y: 586, turn: 24, scale: 0.94, flip: -1, skin: 's3', sleeve: 'a0', cuff: 'a3' }).over + holding({ x: 556, y: 594, turn: -22, scale: 0.94, skin: 's3', sleeve: 'a0', cuff: 'a3' }).over;
const roadLucia = () =>
  bg('a4') + path('M0 250H800V400H0Z', 'a2') + waves(256, 'a3', 6, 4) + bridge(620, 262, 1.12, 'a1') + rect(0, 170, 330, 84, 'a3') + times(7, (i) => rect(6 + i * 46, 180 - (i % 3) * 22, 40, 80 + (i % 3) * 22, i % 2 ? 'a1' : 'a2')) +
  path('M0 380H800V600H0Z', 'a3') + line('M0 380H800', 'a1', 7) +
  head({ x: 286, y: 220, s: 1.2, skin: 's3', hair: 'a0', style: 'short', look: [0.4, 0.4], mouth: 'smile', nose: 'round', stubble: true, coat: 'a1', collar: 'a4', turn: -16, brow: 0.8 }) +
  group(pocketbook(), 424, 476, 176, 1.1) +
  holding({ x: 246, y: 404, turn: 150, scale: 0.86, skin: 's3', sleeve: 'a1', cuff: 'a4' }).over +
  pointing({ x: 474, y: 610, turn: -22, scale: 0.9, skin: 's1', sleeve: 'a2', cuff: 'w' }) + line('M452 612q22 -9 44 0M456 628q20 -8 40 0', 'a2', 3) +
  group(rect(-80, -30, 160, 150, 'a1', 18) + line('M-46 -28Q0 -96 46 -28', 'a1', 11), 700, 560);

/* 2017: how high did the water come? */
const post = (x: number, w: number, top = 0) => rect(x, top, w, 640, 'a2') + line(`M${x + w * 0.3} ${top}V600M${x + w * 0.66} ${top}V600`, 'a1', 4, 'opacity=".6"');
const tideMinjun = () =>
  bg('a4') + path('M0 236H800V400H0Z', 'a3') + waves(240, 'w', 4, 5) + line('M690 260Q716 90 680 -10M686 110q50 -60 110 -40M684 104q-50 -60 -110 -30', 'a1', 14) + path('M0 392H800V600H0Z', 'a4') + line('M0 392Q300 376 800 396', 'a2', 6) +
  post(462, 74) + line('M462 300H536', 'a0', 9) + line('M462 262H536M462 342H536', 'a1', 5) +
  // The boy behind his father's leg.
  head({ x: 214, y: 400, s: 0.66, skin: 's3', hair: 'a0', style: 'curly', look: [0.8, 0.3], mouth: 'small', child: 1, coat: 'w' }) +
  path('M246 600Q236 330 300 292H398Q458 320 452 600Z', 'a1') + line('M268 330L262 470', 'a1', 40) + line('M262 470L280 560', 's3', 30) + line('M424 336L446 330', 'a1', 46) + line('M452 326L492 306', 's3', 28) + line('M492 306L526 300', 's3', 13) +
  head({ x: 346, y: 192, s: 0.98, skin: 's3', hair: 'a0', style: 'curly', look: [0.8, 0.5], mouth: 'open', nose: 'round', stubble: true, wide: 1.08 }) +
  group(rect(-120, -84, 240, 176, 'y', 6) + line('M-120 -70H120', 'y2', 7) + text('2.14 m', -96, -20, 38, 'a0') + text('2.31 m', -96, 24, 38, 'a0') + text('2.4', -96, 68, 38, 'a0') + line('M70 -18l12 12l22 -26M70 26l12 12l22 -26', 'a0', 5), 620, 496, 4) +
  holding({ x: 500, y: 588, turn: 26, scale: 0.84, flip: -1, skin: 's1', sleeve: 'a3', cuff: 'w' }).over + writing({ x: 748, y: 610, turn: -8, scale: 0.84, skin: 's1', sleeve: 'a3', cuff: 'w' }, 'a0');
const tideToma = () =>
  bg('a4') + path('M0 200H800V330H0Z', 'a3') + waves(204, 'w', 7, 4) + ship(196, 212, 1.12, 'a1', 'w') + path('M0 326H800V600H0Z', 'a4') + line('M0 326H800', 'a2', 6) +
  // Father's leg fills one side; the stranger squats down with his book.
  path('M0 0H176Q210 260 166 600H0Z', 'a1') + line('M120 0Q150 280 116 600', 'a0', 5, 'opacity=".5"') +
  path('M330 600Q330 420 432 384H604Q716 420 720 600Z', 'a2') + path('M476 384L520 470L564 384Z', 'w') + line('M340 600Q380 500 470 520M712 600Q680 500 590 520', 'a1', 58) +
  head({ x: 520, y: 264, s: 1.16, skin: 's1', hair: 'a0', style: 'helmet', cap: 'w', look: [-0.2, 0.8], mouth: 'flat', nose: 'small' }) +
  // The numbers are only marks.
  group(rect(-128, -92, 256, 184, 'y', 6) + line('M-128 -78H128', 'y2', 8) + line('M-96 -34q20 -22 26 2t-26 26h32M-50 -6v2M-32 -34v28h26M-14 -40v48', 'a0', 6) + line('M10 -36q30 -4 14 18q26 6 -10 24M52 -34v40M70 -26q14 -10 22 0t0 34', 'a0', 6) + line('M-96 26q24 -16 20 8t-20 24h34M-44 52v2M-26 26h24l-18 34M20 30q22 -10 22 10t-22 16M62 26v36', 'a0', 6), 506, 496, -5) +
  writing({ x: 648, y: 566, turn: -20, scale: 0.8, skin: 's1', sleeve: 'a2', cuff: 'w' }, 'a0') + line('M388 546Q360 520 372 486', 's1', 26) +
  group(path('M-46 60Q-54 0 -34 -12H34Q54 0 46 60Z', 's3') + rect(-34, 40, 68, 200, 's3', 20) + times(4, (i) => line(`M${-30 + i * 20} -6V24`, 'a0', 4)), 176, 380, 78, 0.8);

export const ART: Record<string, readonly [() => string, () => string]> = {
  boushi: [hatSewing, hatWorn],
  ehagaki: [cardWrite, cardWall],
  tsuki: tsukiArt,
  binsen: [paperShop, asleep],
  juunikai: [boardOsaka, boardBaires],
  tanpa: [radioHanna, radioAminata],
  teppan: [portTobata, portBaires],
  dentaku: dentakuArt,
  umi: umiArt,
  shunsetsusen: [sketchMinjun, sketchRavi],
  ikura: [fishMinjun, fishThu],
  michi: [roadRavi, roadLucia],
  ooshio: [tideMinjun, tideToma],
  kiteki: kitekiArt,
  nekutai: nekutaiArt,
  tetsu: tetsuArt,
  hohaba: hohabaArt,
  toudai: toudaiArt,
  hikari: hikariArt,
};
