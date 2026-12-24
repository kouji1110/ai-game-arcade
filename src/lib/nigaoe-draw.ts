/**
 * The shapes of 町の人がかいた、あなたの似顔絵, on a sheet of 900×1500 folded at FOLDS. They say only where a line runs and
 * what is filled; how it looks is the business of the tool (scripts/machi/nigaoe.ts). What crosses a fold must meet it
 * at the same places in every version: the head at 270 and 630, the neck at 390 and 510, the coat at 196 and 704.
 */
import type { Drawn } from './nigaoe';

export const SHEET = { w: 900, h: 1500 } as const;
export const FOLDS = [0, 300, 570, 830, 1230, 1500] as const;

export interface Stroke {
  d: string;
  /** Colour of the filling, of the line. A shape without a line has none. */
  f?: string;
  s?: string | null;
  /** How thick, 1 is usual. */
  w?: number;
}
const INK = '#23262f';
const SKIN = '#f3d2b3';
const o = (x: number, y: number, rx: number, ry = rx) => `M${x - rx} ${y}a${rx} ${ry} 0 1 0 ${rx * 2} 0a${rx} ${ry} 0 1 0 ${-rx * 2} 0Z`;
const both = (d: string, f?: string, s?: string | null, w?: number): Stroke => ({ d, ...(f && { f }), s: s === undefined ? INK : s, ...(w && { w }) });
const ln = (d: string, w = 1, s = INK): Stroke => ({ d, s, w });
const fill = (d: string, f: string): Stroke => ({ d, f, s: null });

const HAIR = '#4a3528';
const HEAD: Readonly<Record<string, readonly Stroke[]>> = {
  run: [
    both('M264 300L206 246L276 236L214 152L312 172L292 76L386 132L424 34L468 124L556 46L556 138L660 92L620 180L706 176L638 238L696 288L632 300C612 234 540 208 450 208C360 208 288 234 264 300Z', HAIR),
    ln('M330 250C340 236 356 228 372 222M420 214C436 210 452 210 468 212M530 222C548 228 562 238 572 250', 0.7),
    both('M764 132q-24 36 0 48q24-12 0-48Z', '#8fc4e6'), both('M808 206q-18 28 0 38q18-10 0-38Z', '#8fc4e6'),
  ],
  book: [
    both('M266 300C258 200 340 150 450 150C560 150 642 200 634 300C606 246 560 236 520 252C480 230 420 230 380 252C340 236 296 246 266 300Z', HAIR),
    both('M450 72L176 176L192 232L450 128L708 232L724 176Z', '#ffffff'), both('M450 46L156 158L176 178L450 74L724 178L744 158Z', '#c8463c'),
    ln('M240 170L430 98M246 192L436 118M470 98L660 170M464 118L654 192', 0.5),
  ],
  beret: [
    both('M268 300C262 252 270 214 300 196L346 204C318 230 300 258 296 300Z', HAIR), both('M632 300C638 252 630 214 600 196L554 204C582 230 600 258 604 300Z', HAIR),
    both('M226 206C176 104 330 48 476 56C650 62 726 146 672 212C560 168 340 164 226 206Z', '#3f5f9e'), ln('M478 56C474 40 482 28 498 20', 1.4), ln('M300 128C350 98 420 88 480 92', 0.7),
    ln('M280 222C380 186 520 186 624 224', 0.8),
  ],
  helmet: [
    both('M268 262L264 300L300 300L306 262Z', HAIR), both('M632 262L636 300L600 300L594 262Z', HAIR),
    both('M246 232C244 96 350 48 450 48C550 48 656 96 654 232Z', '#ffd21e'), both('M206 230L694 230L700 264L200 264Z', '#ffd21e'),
    ln('M408 56C402 110 400 170 402 228M492 56C498 110 500 170 498 228'), both('M432 150h14v-14h12v14h14v12h-14v14h-12v-14h-14Z', '#3f8f63', null),
  ],
  pile: [
    both('M212 272C320 304 580 304 688 272C650 238 600 228 568 226L332 226C300 228 250 238 212 272Z', '#e8c77a'),
    both('M340 226L326 128L574 128L560 226Z', '#2f3340'), both('M336 200L330 164L570 164L564 200Z', '#c8463c', null), ln('M286 128L614 128', 1.6),
    both('M372 126L352 82L450 100L548 82L528 126Z', '#ffffff'), ln('M450 100L450 126', 0.7),
    both('M392 82C388 40 470 26 512 48C532 60 528 76 512 84C474 74 430 74 392 82Z', '#3f5f9e'), ln('M462 34L468 18'),
  ],
  plain: [ln('M270 300C264 178 340 112 450 112C560 112 636 178 630 300'), ln('M450 112C442 76 462 56 484 58M428 114C410 86 416 64 432 52M476 116C492 92 514 88 526 98')],
};
/** Hair or bare skin: the face goes on under the fold either way. */
const face: Stroke = fill('M270 300L630 300C638 400 632 480 624 570L276 570C268 480 262 400 270 300Z', SKIN);
const sides = ln('M270 300C262 400 268 480 276 570M630 300C638 400 632 480 624 570');
const ears = (big: boolean): Stroke[] =>
  big
    ? [both('M270 372C180 300 96 356 122 446C140 520 216 540 274 490Z', SKIN), ln('M244 400C200 376 164 396 174 440C182 470 210 480 236 466', 0.7), both('M630 372C720 300 804 356 778 446C760 520 684 540 626 490Z', SKIN), ln('M656 400C700 376 736 396 726 440C718 470 690 480 664 466', 0.7)]
    : [both('M268 392C222 368 206 420 222 464C232 498 260 500 273 480Z', SKIN), both('M632 392C678 368 694 420 678 464C668 498 640 500 627 480Z', SKIN)];
const pair = (draw: (x: number, side: -1 | 1) => Stroke[]): Stroke[] => [...draw(362, -1), ...draw(538, 1)];
const house = (x: number, y: number, k: number): Stroke[] => [fill(`M${x - 22 * k} ${y}V${y - 22 * k}L${x} ${y - 42 * k}L${x + 22 * k} ${y - 22 * k}V${y}Z`, INK), fill(`M${x - 6 * k} ${y - 7 * k}h${12 * k}v${-13 * k}h${-12 * k}Z`, '#ffd21e')];
const EYES: Readonly<Record<string, readonly Stroke[]>> = {
  dot: pair((x) => [both(o(x, 446, 9), INK), ln(`M${x - 22} 398q22-12 44 0`, 0.8)]),
  round: pair((x) => [both(o(x, 440, 46), '#ffffff'), both(o(x + 20, 446, 17), INK), ln(`M${x - 40} 374q38-22 78 0`, 1.3)]),
  big: pair((x, s) => [both(o(x, 440, 66, 72), '#ffffff'), both(o(x, 448, 34, 40), INK), fill(o(x - 11, 430, 11), '#ffffff'), ln(`M${x + s * 50} 384l${s * 24}-20M${x + s * 62} 410l${s * 26}-10M${x + s * 28} 368l${s * 14}-26`)]),
  town: pair((x, s) => [both(o(x, 442, 74, 78), '#ffffff'), fill(o(x, 442, 56, 60), '#8fb4e0'), ...house(x - 22, 480, 0.9), ...house(x + 22, 476, 1.05), ln(`M${x - 50} 482q50 14 100 0`, 0.8), ln(o(x, 442, 56, 60), 0.9), ln(`M${x - 44} 346q${44 + s * 10}-24 88 0`, 1.3)]),
  sleepy: pair((x) => [both(`M${x - 56} 438L${x + 56} 438C${x + 50} 500 ${x - 50} 500 ${x - 56} 438Z`, '#ffffff'), both(`M${x - 22} 438L${x + 22} 438C${x + 20} 478 ${x - 20} 478 ${x - 22} 438Z`, INK), ln(`M${x - 62} 438L${x + 62} 438`, 1.6), ln(`M${x - 38} 512q38 22 76 0M${x - 26} 534q26 14 52 0`, 0.7)]),
  wink: [both(o(362, 440, 48), '#ffffff'), both(o(366, 446, 20), INK), ln('M322 374q38-22 78 0'), ln('M488 440q50 36 100 0', 1.6), ln('M502 462l-10 18M538 472v20M574 462l10 18', 0.7)],
};
const JAW = [fill('M276 570C284 690 340 762 392 778L390 830L510 830L508 778C560 762 616 690 624 570Z', SKIN), ln('M276 570C284 690 340 762 392 778L390 830M624 570C616 690 560 762 508 778L510 830')];
const NOSE = ln('M452 574C440 604 422 624 436 638C450 646 464 642 472 634');
const BLUSH = [fill(o(330, 664, 30, 20), '#f0a08e'), fill(o(570, 664, 30, 20), '#f0a08e')];
const MOUTH: Readonly<Record<string, readonly Stroke[]>> = {
  shut: [...JAW, NOSE, ln('M388 702L512 702', 1.4)],
  talk: [...JAW, NOSE, both('M382 684C420 668 480 668 518 684C512 750 388 750 382 684Z', '#b8362f'), fill('M412 722C432 706 468 706 488 722C470 738 430 738 412 722Z', '#f0a08e'), ln('M668 650L724 622M682 694L744 694M668 736L722 762', 1.2)],
  eat: [...JAW, both('M300 634C248 640 238 716 292 738C336 742 366 716 360 676', SKIN), both('M600 634C652 640 662 716 608 738C564 742 534 716 540 676', SKIN), NOSE, ...BLUSH, ln('M418 704q16-14 32 0t32 0', 1.3), fill(o(520, 742, 6), '#a8743c'), fill(o(394, 750, 5), '#a8743c'), fill(o(540, 766, 5), '#a8743c')],
  smile: [...JAW, NOSE, ...BLUSH, both('M366 676C392 752 508 752 534 676Z', '#ffffff'), ln('M356 668q8 14 18 12M544 668q-8 14-18 12', 0.8), ln('M450 678V732M410 678V720M490 678V720', 0.5)],
  think: [...JAW, NOSE, ln('M394 720C420 690 480 690 506 720', 1.4), ln('M424 748q26 10 52 0', 0.6), both('M700 600q-20 34 0 46q20-12 0-46Z', '#8fc4e6')],
};

/** The coat, and the six places on it where the pictures of the last works are sewn on. */
export const COAT = 'M390 836C350 862 250 868 214 930L196 1230L704 1230L686 930C650 868 550 862 510 836C490 872 410 872 390 836Z';
export const PATCHES: readonly (readonly [x: number, y: number, w: number, h: number, turn: number])[] = [
  [206, 872, 176, 176, -3], [366, 880, 178, 170, 2], [532, 872, 176, 178, -2], [196, 1044, 178, 190, 2], [364, 1046, 180, 190, -2], [534, 1046, 176, 190, 3],
];
const HAND = { x: 802, y: 1108 } as const;
const arms = [
  both('M214 930C160 980 134 1080 146 1180L204 1184C204 1110 212 1050 226 1000Z', '#6d7f8f'), both(o(174, 1204, 26, 24), SKIN),
  both('M686 930C712 1010 706 1090 688 1146C704 1218 764 1214 822 1150L776 1108C758 1136 746 1138 744 1116C752 1046 734 980 686 930Z', '#6d7f8f'),
];
const place = (x: number, y: number, list: readonly Stroke[]) => list.map((q) => ({ ...q, d: shift(q.d, x, y) }));
/** Only the commands used above: capitals are places, small letters are ways. */
export function shift(d: string, x: number, y: number): string {
  return d.replace(/([MLCQHV])([^A-Za-z]*)/g, (_, c: string, nums: string) => {
    const n = (nums.match(/-?\d*\.?\d+/g) ?? []).map(Number);
    return c + n.map((v, i) => Math.round((v + (c === 'H' ? x : c === 'V' ? y : i % 2 ? y : x)) * 10) / 10).join(' ');
  });
}
/** Held over the hand: about 150 wide, from -170 to 20, the hand at (0, 0). */
const THINGS: Readonly<Record<string, readonly Stroke[]>> = {
  mikan: [both(o(0, -56, 62, 52), '#f08a24'), both('M0 -106q22-26 46-14q-14 24-46 14Z', '#4f8f4a'), ln('M-26 -70l2 2M10 -84l2 2M22 -46l2 2M-8 -36l2 2', 1)],
  kasa: [ln('M0 20L0 -150', 1.6), both('M-94 -92C-84 -186 84 -186 94 -92C70 -110 48 -110 32 -92C14 -110 -14 -110 -32 -92C-48 -110 -70 -110 -94 -92Z', '#c8463c'), ln('M0 -164V-182')],
  tako: [both('M0 -188L70 -112L0 -26L-70 -112Z', '#ffffff'), fill('M0 -188L70 -112L0 -112Z', '#c8463c'), fill('M0 -112L0 -26L-70 -112Z', '#3f5f9e'), ln('M0 -26C24 -10 -20 4 0 20', 0.8), ln('M0 -188L0 -26M-70 -112L70 -112', 0.6)],
  neko: [both('M-56 0C-70 -70 -40 -96 0 -96C44 -96 68 -66 56 0Z', '#e59a4a'), both('M-50 -92L-48 -164L-16 -140L22 -140L50 -164L54 -92C44 -48 -40 -48 -50 -92Z', '#e59a4a'), ln('M-26 -102q8-8 16 0M12 -102q8-8 16 0M-6 -84l6 6l6-6'), ln('M-34 -84L-78 -92M-34 -76L-76 -70M36 -84L80 -92M36 -76L78 -70', 0.5), ln('M54 -16C100 -22 96 -72 78 -84', 2.4, '#e59a4a')],
  sekken: [both('M-66 -24C-74 -70 -50 -82 0 -82C52 -82 74 -70 66 -24C54 -8 -54 -8 -66 -24Z', '#f3b8c4'), ln('M-34 -48q34-18 68 0', 0.8), ln(o(-40, -118, 20), 0.7), ln(o(14, -140, 28), 0.7), ln(o(58, -106, 13), 0.7)],
  cake: [both('M-76 -14L-76 -66L64 -96L84 -58L84 -14Z', '#fff2d8'), both('M-76 -66C-30 -110 40 -120 64 -96L84 -58Z', '#ffffff'), fill('M-74 -46L82 -46L82 -32L-74 -32Z', '#e8747c'), both(o(-6, -114, 22, 20), '#d43a3a'), ln('M-90 -8L98 -8', 1.4)],
  fude: [ln('M8 20L-22 -120', 2.6, '#b98a4a'), both('M-38 -116L-10 -122C-6 -158 -22 -174 -38 -192C-46 -168 -48 -142 -38 -116Z', INK)],
  oden: [ln('M0 20L0 -178', 1.4, '#b98a4a'), both('M0 -190L44 -134L-44 -134Z', '#8b8f96'), both(o(0, -100, 38, 30), '#f3e2b8'), both('M-36 -62L36 -62L36 -14L-36 -14Z', '#b87a42')],
  poi: [ln('M0 22L0 -44', 2.6, '#e0708a'), both(o(0, -104, 62), '#ffffff'), ln('M-26 -128C0 -112 20 -112 34 -84M-36 -98C-14 -84 10 -78 26 -62', 0.6), both('M-22 -100C0 -124 26 -114 34 -100C24 -84 0 -80 -22 -100ZM-22 -100L-44 -116L-42 -84Z', '#e0532f')],
  yuki: [both(o(0, -56, 60, 56), '#ffffff'), ln('M-28 -44q14 14 34 10M16 -80l4 2M-14 -78l3 2', 0.7), ln('M-78 -120l4 4M70 -132l4 4M88 -60l4 4M-92 -58l4 4', 1.4)],
  card: [both('M-86 -40L-52 -164L18 -144L-16 -20Z', '#ffffff'), both('M-26 -164L48 -164L48 -34L-26 -34Z', '#ffffff'), both('M10 -152L80 -126L36 0L-34 -26Z', '#ffd21e'), ln('M28 -96L50 -88M22 -76L46 -68M10 -48L30 -40', 1.1)],
  phone: [both('M-42 -164L42 -164L42 0L-42 0Z', '#2f3340'), fill('M-32 -148L32 -148L32 -20L-32 -20Z', '#dbe9f5'), both('M-22 -132L18 -132L18 -106L-22 -106Z', '#ffffff', null), both('M-14 -92L24 -92L24 -66L-14 -66Z', '#8ed06a', null)],
  candle: [both('M-24 0L-24 -108C-10 -100 10 -114 24 -106L24 0Z', '#fff2d8'), ln('M0 -108V-124'), both('M0 -190C28 -156 24 -126 0 -122C-24 -126 -26 -152 0 -190Z', '#ffd21e'), ln('M24 -82q12 6 8 26', 0.8)],
  paper: [both('M-82 -14L-70 -148L78 -160L70 -26Z', '#ffffff'), ln('M-54 -126L58 -136', 2.4), ln('M-56 -100L-4 -104M-58 -82L-6 -86M-60 -64L-8 -68M-60 -46L6 -50', 0.6), both('M12 -108L56 -112L52 -62L8 -58Z', '#9aa0ab', null)],
  pencil: [both('M-16 20L-16 -138L16 -138L16 20Z', '#ffd21e'), both('M-16 -138L0 -184L16 -138Z', '#f3d2b3'), fill('M-6 -166L0 -184L6 -166Z', INK), ln('M-4 -138V20M6 -138V20', 0.5)],
  key: [both('M0 -188C-44 -188 -58 -150 -46 -122C-38 -106 -22 -98 -10 -96L-10 0L10 0L10 -96C22 -98 38 -106 46 -122C58 -150 44 -188 0 -188Z', '#d9b04a'), both(o(0, -146, 18), '#ffffff'), both('M10 -8L42 -8L42 -26L26 -26L26 -38L10 -38Z', '#d9b04a')],
  plate: [both(o(0, -84, 86), '#ffffff'), ln(o(0, -84, 56), 0.7, '#3f5f9e'), ln('M-52 -152L-14 -96L-44 -30M-14 -96L34 -76L62 -20M34 -76L60 -144', 1.1, '#d9a520')],
  crest: [both(o(0, -88, 82), '#2f3340'), ...[0, 1, 2, 3, 4, 5].map((i) => fill(o(Math.round(Math.cos((i * Math.PI) / 3) * 42), Math.round(-88 + Math.sin((i * Math.PI) / 3) * 42), 20), '#ffffff')), fill(o(0, -88, 14), '#ffffff')],
  geta: [both('M-78 -66L70 -92L78 -66L-70 -40Z', '#b98a4a'), both('M-46 -46L-42 -12L-24 -14L-28 -50ZM28 -60L32 -24L50 -28L46 -64Z', '#8a5a34'), ln('M-46 -74C-20 -100 10 -104 30 -84M-46 -74C-10 -82 10 -80 24 -72', 1.8, '#c8463c')],
  radio: [both('M-84 -14L-84 -110L84 -110L84 -14Z', '#c8463c'), both(o(-38, -62, 32), '#ffe9c8'), ln('M14 -88H66M14 -72H66', 0.8, '#ffffff'), both(o(54, -40, 11), '#ffffff'), ln('M60 -110L94 -184', 1.1)],
  pochi: [both('M-46 -150L46 -150L46 4L-46 4Z', '#ffffff'), both('M-46 -150L46 -150L30 -116L-30 -116Z', '#c8463c'), both(o(0, -58, 24), '#c8463c', null), ln('M-46 -20L46 -20', 0.6)],
};
export const HELD_THINGS = Object.keys(THINGS);

const LEGS = [both('M284 1230L300 1412L406 1412L440 1262L462 1262L494 1412L600 1412L616 1230Z', '#4a5a78')];
const SHOES = [both('M296 1408L296 1456L220 1456C220 1430 252 1420 296 1408Z', '#ffffff'), both('M296 1406L408 1406L408 1456L296 1456Z', '#c8463c'), both('M604 1408L604 1456L680 1456C680 1430 648 1420 604 1408Z', '#ffffff'), both('M492 1406L604 1406L604 1456L492 1456Z', '#c8463c')];
const FEET: Readonly<Record<string, readonly Stroke[]>> = {
  road: [...LEGS, ...SHOES, ln('M40 1462L860 1462', 1.4), ln('M60 1484h90M230 1484h90M400 1484h90M570 1484h90M740 1484h90', 1), ln('M160 1370H60M176 1410H96M150 1330H90', 0.8)],
  grass: [...LEGS, ...SHOES, ln('M40 1462L860 1462', 1), ln('M90 1462q-4-40-20-54M96 1462q0-46 10-62M104 1462q8-34 24-44M716 1462q-4-40-20-54M722 1462q0-46 10-62M730 1462q8-34 24-44M810 1462q-2-24-12-34M816 1462q4-26 16-34M352 1406q-4-28-14-36M358 1406q4-26 14-34M548 1406q4-26 14-34', 1, '#4f8f4a')],
  snow: [...LEGS, both('M30 1500L30 1430C110 1384 190 1396 250 1420C300 1380 390 1378 450 1412C520 1376 620 1382 660 1420C740 1392 830 1400 870 1440L870 1500Z', '#ffffff'), ln('M120 1330l3 3M190 1286l3 3M700 1310l3 3M790 1270l3 3M760 1364l3 3M96 1262l3 3', 1.6)],
  sea: [both('M284 1230L296 1340L420 1340L446 1262L456 1262L480 1340L604 1340L616 1230Z', '#4a5a78'), fill('M312 1340L320 1430L396 1430L404 1340ZM496 1340L504 1430L580 1430L588 1340Z', SKIN), ln('M312 1340L318 1420M404 1340L398 1420M496 1340L502 1420M588 1340L582 1420'), both('M30 1500L30 1420q52-34 104 0t104 0t104 0t104 0t104 0t104 0t104 0t112 0L870 1500Z', '#7fb6d6'), ln('M110 1468q30-16 60 0M400 1470q30-16 60 0M690 1466q30-16 60 0', 0.8, '#ffffff')],
  deep: [...LEGS, both('M296 1404L408 1404L380 1470L200 1480Z', '#2f8f86'), both('M492 1404L604 1404L700 1480L520 1470Z', '#2f8f86'), ln(o(120, 1290, 16), 0.8), ln(o(160, 1250, 10), 0.8), ln(o(770, 1320, 18), 0.8), ln(o(806, 1270, 10), 0.8), ln('M80 1496C60 1450 104 1420 84 1370M110 1496C96 1460 130 1440 116 1400M800 1496C780 1450 824 1420 804 1370', 1.4, '#4f8f4a')],
};

/** Everything one of them drew. The body comes in two halves, for the pictures lie between them. */
export function strokesOf({ part, shape, held, ears: big }: Pick<Drawn, 'part' | 'shape' | 'held' | 'ears'>): { under: readonly Stroke[]; over: readonly Stroke[] } {
  const none: readonly Stroke[] = [];
  if (part === 'head') return { under: none, over: [...(shape === 'plain' ? [] : [fill('M268 300C262 200 340 150 450 150C560 150 638 200 632 300Z', SKIN)]), ...HEAD[shape]!] };
  if (part === 'eyes') return { under: none, over: [...ears(!!big), face, sides, ...EYES[shape]!] };
  if (part === 'mouth') return { under: none, over: MOUTH[shape]! };
  if (part === 'feet') return { under: none, over: FEET[shape]! };
  return {
    under: [fill('M390 830L390 860L510 860L510 830Z', SKIN), fill(COAT, '#dfe3ea')],
    over: [
      ln(COAT, 1.2),
      ...(shape === 'blank' ? [ln('M380 880L372 1226M530 880L536 1226M206 1050L694 1050', 0.6)] : []),
      ...arms,
      ...(held ? place(HAND.x, HAND.y - 8, THINGS[held]!) : []),
      both(o(HAND.x, HAND.y + 8, 27, 24), SKIN),
    ],
  };
}
