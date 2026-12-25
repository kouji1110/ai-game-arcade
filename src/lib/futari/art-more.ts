import { dot, group, head, holding, line, path, place, pointing, rect, rnd, text, times, waves, writing, forearm, W, H, type Arm, type Ink } from './kit';

/** Three quarrels and bargains of 「ふたりの目で」: a coat in 1991, the sea in 2003, a steam whistle in 2018. */
const bg = (c: Ink) => rect(0, 0, W, H, c);
const mid = 'text-anchor="middle"';

/* ---------- 1991: one calculator for two ---------- */
const jacket = (x: number, y: number, s: number, c: Ink, seam: Ink) =>
  group(
    path('M-30 -8Q0 12 30 -8L78 14L104 168L66 176L56 78L58 210H-58L-56 78L-66 176L-104 168L-78 14Z', c) + line('M0 6V208M-30 -8L-14 40L0 16L14 40L30 -8M-44 118h26M18 118h26', seam, 4) + line('M0 -34Q14 -34 12 -22Q10 -14 0 -12', seam, 4),
    x, y, 0, s,
  );
const keys = (digits: string, left = false) =>
  rect(-112, -152, 224, 312, 'a0', 22, 'opacity=".25" transform="translate(8 12)"') +
  rect(-112, -152, 224, 312, 'y', 22) + rect(-90, -130, 180, 74, 'a4', 8) + text(digits, left ? -76 : 78, -74, 58, 'a0', left ? '' : 'text-anchor="end"') + times(16, (i) => rect(-90 + (i % 4) * 47, -36 + Math.floor(i / 4) * 46, 38, 34, i % 4 === 3 ? 'y2' : 'w', 8));
/** The four fingers of somebody across the table, laid over an edge from beyond. */
const over = (x: number, y: number, turn: number, s: number, skin: Arm['skin'], sleeve: Ink, flip: 1 | -1 = 1, bare = false) => {
  const a: Arm = { x, y, turn, scale: s, flip, skin, sleeve, cuff: 'w', bare };
  const h = holding(a);
  return h.under + h.over;
};
/** The other one's arms: from the shoulders, over the edge of the table, down to the machine. */
const reach = (coat: Ink, cuff: Ink, edge: Ink, side: 1 | -1) => {
  const arm = (d: string, wrist: string) => line(d, edge, 78) + line(d, coat, 72) + line(wrist, cuff, 64);
  return (
    arm(`M${400 - side * 168} 392L${400 - side * 214} 470L${400 - side * 184} 498`, `M${400 - side * 182} 500L${400 - side * 172} 505`) + over(400 - side * 128, 516, side * 78, 0.8, 's1', coat, side, true) +
    arm(`M${400 + side * 168} 372L${400 + side * 214} 424L${400 + side * 186} 436`, `M${400 + side * 184} 437L${400 + side * 172} 438`)
  );
};
const deskSevim = () =>
  bg('a3') + rect(0, 34, W, 12, 'a0') + times(8, (i) => jacket(40 + i * 104, 66, 1.02, (['a1', 'a0', 'a2', 'a1', 'a2', 'a0', 'a1', 'a2'] as Ink[])[i]!, i % 3 === 1 ? 'a2' : 'a0')) +
  // The big empty bag the buyers from the north bring.
  path('M590 320Q606 262 700 266Q800 270 800 320V470H590Z', 'a4') + times(6, (i) => line(`M${606 + i * 36} 284V460`, 'a2', 5)) + times(4, (i) => line(`M594 ${312 + i * 38}H800`, 'a2', 5)) + line('M640 272Q700 190 762 272', 'a1', 9) +
  head({ x: 384, y: 152, s: 1.18, skin: 's1', hair: 'a1', style: 'bob', look: [0.1, 1], mouth: 'flat', nose: 'long', coat: 'a4', collar: 'w', turn: -4, brow: 1.4, lines: true }) +
  path('M0 446L800 430V600H0Z', 'a1') + path('M0 446L800 430V444L0 460Z', 'a0') +
  // Her finger and mine on the same machine.
  group(keys('20', true), 402, 520, 4, 0.86) +
  reach('a4', 'w', 'a3', 1) + pointing({ x: 540, y: 440, turn: -98, scale: 0.78, skin: 's1', sleeve: 'a4', bare: true }) +
  over(258, 580, 34, 0.94, 's1', 'a0', -1) + pointing({ x: 548, y: 640, turn: -24, scale: 0.98, skin: 's1', sleeve: 'a0', cuff: 'a3' });
const deskHanna = () =>
  bg('a4') +
  // The street door, with the coaches of the north standing outside.
  rect(520, 20, 260, 320, 'a1', 4) + rect(536, 36, 228, 304, 'w') + rect(536, 170, 228, 120, 'a2', 12) + times(4, (i) => rect(550 + i * 54, 186, 44, 42, 'a4', 5)) + dot(590, 292, 20, 'a0') + dot(714, 292, 20, 'a0') + line('M650 36V340', 'a1', 8) +
  rect(0, 28, 500, 12, 'a0') + times(5, (i) => jacket(38 + i * 104, 60, 1.02, (['a2', 'a1', 'a3', 'a2', 'a1'] as Ink[])[i]!, 'a0')) +
  head({ x: 408, y: 150, s: 1.2, skin: 's1', hair: 'a0', style: 'tail', look: [-0.1, 1], mouth: 'open', nose: 'long', coat: 'a2', collar: 'a4', turn: 5, brow: 1.3 }) +
  path('M0 434L800 446V600H0Z', 'a2') + path('M0 434L800 446V460L0 448Z', 'a1') +
  // The coat itself: the left sleeve is two fingers longer.
  path('M580 476Q650 452 800 480V600H620Z', 'a0') + line('M640 500Q710 482 800 508M650 556Q720 540 800 554', 'a1', 5) +
  // Tea that nobody has had time to drink.
  group(dot(0, 60, 52, 'w', 17) + path('M-26 0Q-12 30 -28 56Q0 68 28 56Q12 30 26 0Z', 'a1') + dot(0, 0, 26, 'a3', 8), 112, 442) +
  group(keys('48'), 398, 520, -4, 0.86) +
  reach('a2', 'a4', 'a1', -1) + pointing({ x: 260, y: 440, turn: 98, scale: 0.78, skin: 's1', sleeve: 'a2', bare: true, flip: -1 }) +
  over(544, 590, -32, 0.94, 's1', 'a1') + pointing({ x: 250, y: 640, turn: 26, scale: 0.98, skin: 's1', sleeve: 'a1', cuff: 'w', flip: -1 });

/* ---------- 2003: the sea, one mouthful ---------- */
/** Somebody in the sea who bids: a head and one wet arm. */
const bidder = (x: number, y: number, s: number, up: boolean, hair: Ink) =>
  group((up ? line('M34 10L52 -74', 's2', 17) + dot(54, -84, 11, 's2') : '') + dot(0, 0, 25, 's2', 29) + path('M-27 -2Q-30 -36 0 -37Q30 -36 27 -2Q14 -18 -27 -2Z', hair) + dot(-9, 4, 2.6, 'a0') + dot(10, 4, 2.6, 'a0') + (up ? dot(1, 14, 6, 'a0') : line('M-6 14q7 6 14 0', 'a0', 3)) + path('M-50 30Q0 10 54 30V46H-50Z', 'w'), x, y, 0, s);
const receipt = rect(-128, -84, 256, 168, 'y', 6) + text('海　一口', -108, -30, 40, 'a0') + text('12レアル', -108, 14, 32, 'a0') + text('3月23日', -108, 56, 28, 'a0') + line('M34 52h72', 'y2', 5);
const seaGilson = () =>
  bg('a4') + dot(676, 74, 44, 'w') + path('M0 128H800V372H0Z', 'a2') + waves(130, 'a4', 12, 6) +
  bidder(92, 200, 0.92, true, 'a0') + bidder(196, 172, 0.72, false, 'a1') + bidder(286, 226, 0.96, false, 'a0') + bidder(560, 190, 0.8, true, 'a1') + bidder(664, 232, 1, true, 'a0') + bidder(742, 180, 0.7, false, 'a0') +
  path('M0 342Q120 316 250 344T520 338T800 350V600H0Z', 'w') + path('M0 358Q120 332 250 360T520 354T800 366V600H0Z', 'a3') +
  // The one who stays dry: buttoned to the top, his arm straight up with all his money.
  path('M330 600L340 420Q352 384 402 380H438Q488 384 500 420L512 600Z', 'w') + line('M420 392V600', 'a3', 4) + times(4, (i) => dot(420, 414 + i * 44, 4, 'a2')) +
  line('M484 412L508 250', 'a3', 47) + line('M484 412L508 250', 'w', 42) + line('M509 246L512 204', 's2', 25) + group(rect(-24, -40, 34, 58, 'a1', 3) + rect(-10, -44, 34, 58, 'a4', 3), 516, 176, 8) + dot(514, 190, 21, 's2', 19) + line('M500 186H530', 'a1', 3) +
  head({ x: 420, y: 306, s: 0.84, skin: 's2', hair: 'a0', style: 'short', look: [0, -0.7], mouth: 'flat', nose: 'round', turn: 2 }) + path('M362 402L394 374Q420 398 446 374L480 402L474 470H366Z', 'w') + line('M394 378L420 402L446 378M420 402V470', 'a2', 4) + times(2, (i) => dot(420, 414 + i * 36, 4, 'a1')) +
  // My own hands, up on the ice box, writing it down.
  group(receipt, 262, 512, -6) +
  over(96, 590, 36, 0.92, 's3', 'a1', -1) + writing({ x: 420, y: 590, turn: 14, scale: 0.94, skin: 's3', sleeve: 'a1', cuff: 'a4' }, 'a0');
const seaToribio = () =>
  bg('a3') + dot(410, 176, 172, 'a4') + dot(410, 176, 124, 'w') +
  path('M0 302H800V430H0Z', 'a2') + waves(302, 'a4', 20, 3) + bidder(60, 350, 0.6, true, 'a0') + bidder(150, 330, 0.5, false, 'a1') + bidder(228, 356, 0.6, true, 'a0') +
  path('M0 408Q200 380 420 404T800 392V600H0Z', 'w') + path('M0 424Q200 396 420 420T800 408V600H0Z', 'a4') +
  // The van nobody wanted: the lamp on its left is missing.
  group(path('M-130 0V-128Q-126 -176 -78 -178H78Q126 -176 130 -128V0Z', 'w') + path('M-108 -92V-134Q-104 -156 -78 -158H78Q104 -156 108 -134V-92Z', 'a1') + path('M-130 -76L0 -34L130 -76V-50L0 -4L-130 -50Z', 'a2') + dot(-88, -30, 19, 'a3') + dot(-88, -30, 12, 'w') + dot(88, -30, 19, 'a0') + rect(-136, -10, 272, 20, 'a2', 8) + rect(-110, 6, 38, 26, 'a0', 6) + rect(72, 6, 38, 26, 'a0', 6), 668, 420, 0, 0.9) +
  // He sells from the top of a box of ice.
  path('M286 436H534V600H286Z', 'a2') + rect(276, 424, 268, 28, 'a1', 8) + text('GELO', 410, 540, 58, 'w', mid) +
  path('M350 430L362 306H460L474 430H424L412 352L400 430Z', 'a0') +
  path('M340 316Q336 218 374 206H448Q486 218 482 316Z', 'a1') + times(5, (i) => dot(362 + (i % 3) * 48, 244 + Math.floor(i / 3) * 40, 8, 'a3')) +
  line('M362 226L248 150', 'a1', 44) + line('M246 148L182 104', 's3', 26) + times(4, (i) => line(`M180 102L${150 + i * 14} ${84 - i * 10}`, 's3', 9)) +
  line('M460 226L574 150', 'a1', 44) + line('M576 148L640 104', 's3', 26) + times(4, (i) => line(`M642 102L${672 - i * 14} ${84 - i * 10}`, 's3', 9)) +
  head({ x: 410, y: 134, s: 0.8, skin: 's3', hair: 'a0', style: 'curly', look: [-0.1, 0.8], mouth: 'open', nose: 'round', brow: 0.7 }) + path('M352 214L388 200L410 226L432 200L470 214L466 270H356Z', 'a1') + line('M388 202L410 228L432 202M410 228V312', 'a4', 5) +
  // My shoes, heels together, where no wave comes.
  group(times(2, (i) => group(path('M-26 44Q-32 -10 -18 -46Q0 -62 18 -46Q32 -10 26 44Q0 58 -26 44Z', 'a0') + path('M-15 40Q-18 14 0 12Q18 14 15 40Q0 50 -15 40Z', 'a3') + line('M-9 -38Q0 -46 8 -38', 'w', 5) + line('M-10 -8H10M-10 2H10', 'a2', 3), -32 + i * 64, 0)), 126, 520) +
  group(receipt, 596, 528, 5, 0.94) + over(744, 600, -32, 0.9, 's2', 'w');

/* ---------- 2018: three blasts of the whistle ---------- */
const minibus = (s: number, x: number, y: number) =>
  group(
    path('M-150 0V-96Q-146 -124 -116 -126H96Q132 -124 146 -84L156 -50V0Z', 'y') + path('M-134 -62V-104H-84V-62ZM-72 -62V-104H-22V-62ZM-10 -62V-104H40V-62ZM52 -62V-104H94Q112 -100 124 -62Z', 'a0') + times(3, (i) => dot(-108 + i * 62, -74, 13, 's1', 15) + path(`M${-122 + i * 62} -76Q${-108 + i * 62} -102 ${-94 + i * 62} -76Z`, i % 2 ? 'a2' : 'w')) +
      line('M-150 -42H154', 'y2', 7) + dot(-92, 2, 25, 'a0') + dot(-92, 2, 11, 'a3') + dot(96, 2, 25, 'a0') + dot(96, 2, 11, 'a3') + dot(150, -34, 8, 'w'),
    x, y, 0, s,
  );
/** A steep bank with wooden houses and one slim tower. */
const bank = (c1: Ink, c2: Ink) =>
  path('M0 150Q180 60 360 96T800 70V330H0Z', c1) + times(17, (i) => { const x = 10 + i * 48; const y = 142 + rnd(i + 3) * 70; return rect(x, y, 40, 70, i % 3 ? c2 : 'w') + path(`M${x - 5} ${y}L${x + 20} ${y - 22}L${x + 45} ${y}Z`, 'a1') + rect(x + 8, y + 14, 9, 14, 'a1') + rect(x + 23, y + 14, 9, 14, 'a1'); }) +
  dot(616, 126, 44, 'w', 40) + rect(568, 126, 96, 60, 'w') + line('M616 86V66', 'a1', 4) + rect(690, 18, 15, 170, 'w') + path('M686 20L697 -16L709 20Z', 'a1') + rect(684, 60, 27, 8, 'a2');
const whistleRavi = () =>
  bg('a4') + bank('a3', 'a4') +
  path('M0 316H800V600H0Z', 'a2') + rect(0, 296, W, 26, 'w') + line('M0 322H800', 'a1', 6) + waves(330, 'a3', 14, 4) +
  // On the shore: a yellow bus, and beside it one arm.
  minibus(0.78, 300, 294) +
  group(path('M-22 0L-17 -62Q0 -74 17 -62L22 0Z', 'a0') + line('M14 -56L46 -112', 'a0', 14) + line('M46 -112L52 -128', 's1', 11) + line('M52 -128L58 -156', 's1', 7) + dot(0, -84, 17, 's1', 19) + path('M-19 -84Q-20 -108 0 -108Q20 -108 19 -86Q0 -100 -19 -84Z', 'a0') + dot(4, -76, 5, 'a0') + line('M-14 -56Q-38 -36 -18 -22', 'a0', 12), 484, 300, 0, 0.98) +
  // The little boat that had to get out of the way.
  group(path('M-70 0H74L52 28H-50Z', 'w') + rect(-20, -30, 44, 30, 'a1', 3) + line('M-90 34q22 -10 44 0t44 0t44 0', 'w', 5), 640, 408, -5) +
  // The rail of the ship, and the notebook on it.
  rect(0, 470, W, 26, 'w', 4) + rect(0, 490, W, 8, 'a3') + times(5, (i) => rect(60 + i * 180, 470, 22, 140, 'w')) + rect(0, 556, W, 14, 'w') +
  group(rect(-156, -104, 312, 208, 'w', 6) + line('M0 -104V104', 'a3', 4) + path('M44 84L54 30Q68 18 82 30L92 84Z', 'a1') + dot(68, 8, 15, 'a4', 17) + path('M52 8Q52 -14 68 -14Q84 -14 84 6Q68 -4 52 8Z', 'a1') + line('M82 32L112 8', 'a1', 9) + line('M108 10L104 -78', 'a1', 38) + line('M108 10L104 -78', 'a4', 31) + line('M-130 -66H-34M-130 -40H-50M-130 -14H-28M-130 12H-70', 'a2', 5), 408, 506, -3) +
  over(228, 598, 28, 0.92, 's3', 'a1', -1) + writing({ x: 622, y: 604, turn: -4, scale: 0.92, skin: 's3', sleeve: 'a1', cuff: 'a4' }, 'a0');
const whistleSevim = () =>
  bg('a3') + path('M0 236Q120 206 300 226V330H0Z', 'a2') +
  path('M0 322H800V600H0Z', 'a2') +
  // It passes so near that it is a wall.
  path('M150 74L800 20V424H262Q176 280 150 74Z', 'a0') + path('M150 74L800 20V46L154 100Z', 'w') + path('M244 392H800V424H262Z', 'a1') + line('M150 74L800 20', 'w', 6) + times(12, (i) => line(`M${172 + i * 54} ${72 - i * 4.5}v-34`, 'w', 5)) + line('M168 40L800 -14', 'w', 5) +
  line('M262 196q2 40 40 40t40 -40M302 132v104M280 154h44M262 196l-10 16M262 196l14 12M342 196l10 16M342 196l-14 12', 'a3', 9) +
  // The one who looks: as small as that.
  group(path('M-20 30Q-18 -2 0 -2Q18 -2 20 30Z', 'w') + dot(0, -16, 13, 's3', 15) + path('M-14 -16Q-14 -36 0 -36Q14 -36 14 -18Q0 -26 -14 -16Z', 'a0') + rect(8, 6, 22, 15, 'a4', 2), 366, 34, 0, 1.1) +
  // Three blasts.
  text('ボーッ', 520, 128, 58, 'a4', 'transform="rotate(-4 520 128)"') + text('ボーッ', 530, 206, 70, 'a4', 'transform="rotate(-4 530 206)"') + text('ボーッ', 536, 300, 84, 'w', 'transform="rotate(-4 536 300)"') +
  path('M116 424Q200 396 330 420T800 410V470H60Z', 'w') + waves(424, 'a4', 31, 3) +
  path('M0 512Q300 494 800 508V600H0Z', 'a4') + rect(0, 506, W, 12, 'w') +
  // My bus, with everybody on it at the windows.
  path('M0 214H128Q168 222 184 292L204 366V524H0Z', 'y') + path('M0 244H116Q142 250 152 300L160 344H0Z', 'a0') + line('M0 384H204', 'y2', 12) + dot(44, 306, 27, 's1', 31) + path('M14 300Q14 262 44 262Q74 262 74 300Q44 280 14 300Z', 'w') + dot(112, 312, 23, 's1', 27) + path('M86 310Q88 276 112 276Q138 278 138 312Q112 292 86 310Z', 'a2') + dot(38, 308, 3, 'a0') + dot(56, 308, 3, 'a0') + dot(108, 314, 3, 'a0') + dot(124, 314, 3, 'a0') + dot(48, 322, 6, 'a0') + rect(174, 404, 24, 32, 'w', 6) + dot(98, 526, 50, 'a0') + dot(98, 526, 22, 'a3') +
  place({ x: 470, y: 452, turn: -4, scale: 1.3, skin: 's1', sleeve: 'a1', cuff: 'a3' }, forearm({ x: 0, y: 0, skin: 's1', sleeve: 'a1', cuff: 'a3' })) +
  pointing({ x: 470, y: 452, turn: -4, scale: 1.3, skin: 's1', sleeve: 'a1', cuff: 'a3' });

export const dentakuArt = [deskHanna, deskSevim] as const;
export const umiArt = [seaGilson, seaToribio] as const;
export const kitekiArt = [whistleRavi, whistleSevim] as const;
