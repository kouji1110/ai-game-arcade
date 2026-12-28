/**
 * 「町のどこが変わっている？」: change blindness, shown by the flicker method (Rensink, O'Regan & Clark 1997). Two pictures of a winter
 * town take turns with a grey blink between them; in the second the whole mountain behind stands `DROP` lower. Nothing else differs.
 * Sheet of 1000 × 750; see draw.ts.
 */
type C = CanvasRenderingContext2D;
type P = readonly [number, number];

/** A picture and its blink last `HALF` seconds, whatever the knob says: only the blink gets shorter, so dragging it can never strobe. */
export const HALF = 0.67;
export const BLINK = 0.12;
export const blinkAt = (k: number) => BLINK * Math.max(0, 1 - k / 0.9);
/** What is on the sheet: the first picture, the second, or the grey between them. */
export function phaseAt(k: number, t: number): 'a' | 'b' | 'blank' {
  const n = Math.floor(t / HALF);
  return t - n * HALF >= HALF - blinkAt(k) ? 'blank' : n % 2 ? 'b' : 'a';
}
/** As light as the picture is on the whole, so that the blink is no flash. */
export const GREY = '#9da9b3';
export const DROP = 64;
/** The mountain's ridge in the first picture, from edge to edge. */
export const RIDGE: readonly P[] = [[-10, 262], [70, 214], [128, 226], [304, 74], [352, 106], [392, 96], [520, 214], [590, 196], [716, 104], [772, 150], [806, 140], [920, 232], [1010, 208]];

const INK = '#26323d';
const SNOW = '#f7f9fa';
const SHADE = '#d3e0ea';

const poly = (c: C, color: string, pts: readonly P[]) => {
  c.fillStyle = color;
  c.beginPath();
  pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.closePath();
  c.fill();
};
const box = (c: C, color: string, x: number, y: number, w: number, h: number) => {
  c.fillStyle = color;
  c.fillRect(x, y, w, h);
};
const round = (c: C, color: string, x: number, y: number, w: number, h: number, r: number) => {
  c.fillStyle = color;
  c.beginPath();
  c.roundRect(x, y, w, h, r);
  c.fill();
};
const disc = (c: C, color: string, x: number, y: number, rx: number, ry = rx, from = 0, to = 7) => {
  c.fillStyle = color;
  c.beginPath();
  c.ellipse(x, y, rx, ry, 0, from, to);
  c.fill();
};
const line = (c: C, color: string, width: number, pts: readonly P[]) => {
  c.strokeStyle = color;
  c.lineWidth = width;
  c.beginPath();
  pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.stroke();
};

/** The one thing that differs: drawn from the ridge down to well behind the town, so that `drop` moves all of it at once. */
function mountain(c: C, drop: number) {
  c.save();
  c.translate(0, drop);
  poly(c, '#7594b4', [...RIDGE, [1010, 560], [-10, 560]]);
  // Snow on the three heads, its blue side turned from the light
  poly(c, SNOW, [[216, 150], [304, 74], [352, 106], [392, 96], [468, 166], [436, 160], [412, 190], [376, 156], [340, 196], [304, 160], [268, 186], [252, 150]]);
  poly(c, SHADE, [[352, 106], [392, 96], [468, 166], [436, 160], [412, 190], [384, 140]]);
  poly(c, SNOW, [[646, 156], [716, 104], [772, 150], [806, 140], [866, 186], [830, 184], [808, 208], [778, 174], [744, 200], [716, 164], [680, 188]]);
  poly(c, SHADE, [[772, 150], [806, 140], [866, 186], [830, 184], [808, 208], [790, 170]]);
  poly(c, SNOW, [[31, 237], [70, 214], [128, 226], [164, 195], [172, 232], [138, 248], [108, 236], [82, 256], [60, 236]]);
  c.restore();
}

/** A house on the far bank, standing on y = 452: its snow roof, the shaded right side, lit or dark windows. */
function house(c: C, x: number, w: number, h: number, wall: string, side: string, kind: 'gable' | 'flat', panes: number) {
  const top = 452 - h;
  box(c, wall, x, top, w, h);
  box(c, side, x + w - 16, top, 16, h);
  if (kind === 'gable') {
    poly(c, wall, [[x, top + 1], [x + w / 2, top - 34], [x + w, top + 1]]);
    line(c, INK, 9, [[x - 9, top + 6], [x + w / 2, top - 37], [x + w + 9, top + 6]]);
    line(c, SNOW, 11, [[x - 10, top - 1], [x + w / 2, top - 45], [x + w + 10, top - 1]]);
  } else {
    box(c, INK, x - 5, top - 6, w + 10, 10);
    round(c, SNOW, x - 6, top - 20, w + 12, 16, 8);
  }
  const rows = h > 96 ? 2 : 1;
  for (let r = 0; r < rows; r++) {
    for (let i = 0; i < panes; i++) {
      const gap = (w - 16 - panes * 20) / (panes + 1);
      const px = x + gap + i * (20 + gap);
      const py = top + 18 + r * 38;
      box(c, '#3f5266', px, py, 20, 24);
      box(c, wall, px + 9, py, 2, 24);
      box(c, SNOW, px - 2, py + 23, 24, 4);
    }
  }
}
/** A cedar with snow on each of its three skirts; its foot at (x, y). */
function cedar(c: C, x: number, y: number, s: number) {
  box(c, '#5a4436', x - 4 * s, y - 14 * s, 8 * s, 14 * s);
  for (let i = 0; i < 3; i++) {
    const base = y - (10 + i * 24) * s;
    const half = (32 - i * 7) * s;
    const tip = base - 40 * s;
    poly(c, '#2f5a4e', [[x - half, base], [x, tip], [x + half, base]]);
    poly(c, SNOW, [[x, tip], [x + half * 0.55, tip + 18 * s], [x + half * 0.2, tip + 15 * s], [x, tip + 21 * s], [x - half * 0.3, tip + 14 * s], [x - half * 0.55, tip + 18 * s]]);
  }
}

function farBank(c: C) {
  // The bath-house chimney, behind the houses
  poly(c, '#c9574a', [[588, 452], [594, 262], [614, 262], [620, 452]]);
  box(c, SNOW, 592, 254, 24, 9);
  box(c, '#f3e7d2', 592, 286, 25, 14);
  house(c, 18, 92, 78, '#e6d3b1', '#c9b48f', 'gable', 2);
  cedar(c, 133, 452, 1);
  house(c, 162, 118, 112, '#b9604d', '#98493b', 'flat', 3);
  house(c, 288, 84, 66, '#e9e1d0', '#cbbfa8', 'gable', 2);
  cedar(c, 396, 452, 0.78);
  house(c, 420, 106, 80, '#55787a', '#40595e', 'gable', 2);
  house(c, 534, 118, 62, '#d9a550', '#b7853a', 'flat', 3);
  cedar(c, 668, 452, 0.9);
  house(c, 692, 92, 108, '#ece5d5', '#cbc0aa', 'flat', 2);
  house(c, 794, 100, 72, '#8a6e8f', '#6e5674', 'gable', 2);
  cedar(c, 918, 452, 1.08);
  house(c, 944, 80, 92, '#dcb99a', '#bb977a', 'gable', 1);
  // The snowy edge and the stone wall under it
  round(c, SNOW, -10, 444, 1020, 20, 9);
  box(c, '#7d8a93', 0, 462, 1000, 28);
  for (let i = 0; i < 18; i++) box(c, '#68757f', 14 + i * 58, 462, 4, 28);
}

function river(c: C) {
  box(c, '#4f7f9e', 0, 490, 1000, 260);
  // The houses lie in the water as short broken bars of their own colours
  const shine: [number, number, string][] = [[34, 64, '#a9ab9d'], [184, 76, '#86707a'], [304, 56, '#a3b6be'], [438, 72, '#4f8290'], [548, 84, '#98946f'], [704, 66, '#a8bcc4'], [806, 74, '#6c779b'], [950, 50, '#97a0a0']];
  for (const [x, w, color] of shine) for (let i = 0; i < 3; i++) box(c, color, x + i * 7, 498 + i * 11, w - i * 16, 5);
  for (let i = 0; i < 26; i++) box(c, '#8fb4c9', (i * 233) % 960 + 6, 624 + (i % 5) * 15, 34 - (i % 3) * 8, 3);
}

/** The deck lies at y = 586: what walks on it stands there. */
function bridge(c: C) {
  for (const x of [150, 500, 850]) {
    box(c, '#59666f', x - 24, 612, 48, 70);
    box(c, '#47535c', x + 6, 612, 18, 70);
    box(c, '#3b6580', x - 30, 680, 60, 6);
  }
  // The far railing, behind those who walk
  for (let x = 22; x < 1000; x += 68) {
    box(c, '#a9402f', x, 536, 10, 50);
    disc(c, SNOW, x + 5, 533, 9, 6);
  }
  box(c, '#c5533d', 0, 540, 1000, 9);
  box(c, '#a9402f', 0, 564, 1000, 5);
  box(c, SNOW, 0, 582, 1000, 8);
  box(c, '#c5533d', 0, 590, 1000, 18);
  box(c, '#8c3326', 0, 608, 1000, 9);
}

const leg = (c: C, x: number, y: number, dx: number) => {
  line(c, INK, 11, [[x, y - 34], [x + dx, y - 5]]);
  line(c, INK, 10, [[x + dx, y - 4], [x + dx - 7, y - 4]]);
};
/** Somebody walking to the left, their feet at (x, 586). */
function walker(c: C, x: number, coat: string, hat: string, s: number) {
  c.save();
  c.translate(x, 586);
  c.scale(s, s);
  leg(c, -5, 0, -10);
  leg(c, 6, 0, 9);
  poly(c, coat, [[-13, -84], [13, -84], [22, -28], [-22, -28]]);
  disc(c, '#efc7a2', 0, -100, 17);
  disc(c, hat, 1, -104, 19, 18, Math.PI * 0.93, Math.PI * 2.05);
  line(c, coat, 10, [[2, -72], [-16, -48]]);
  c.restore();
}

/** 部長: a tortoise in a long coat, walking to the left with his case. */
function chief(c: C, x: number) {
  c.save();
  c.translate(x, 586);
  // Short green legs in black shoes
  for (const [lx, dx] of [[-10, -9], [18, 8]] as const) {
    line(c, '#6f9459', 17, [[lx, -34], [lx + dx * 0.6, -14]]);
    line(c, INK, 13, [[lx + dx * 0.8 + 2, -6], [lx + dx - 10, -5]]);
  }
  // The dome of his shell on his back, too large to be buttoned in: a flat belly side and a high back
  const dome = (color: string, grow: number) => {
    c.fillStyle = color;
    c.beginPath();
    c.moveTo(-2 + grow, -126 + grow);
    c.bezierCurveTo(46 - grow, -138 + grow, 82 - grow, -100, 76 - grow, -66);
    c.bezierCurveTo(72 - grow, -38 - grow, 46, -22 - grow, 8 + grow, -24 - grow);
    c.closePath();
    c.fill();
  };
  dome('#6e4f2b', 0);
  dome('#9a7840', 9);
  line(c, '#6e4f2b', 4, [[30, -116], [46, -92], [40, -62], [20, -50]]);
  line(c, '#6e4f2b', 4, [[46, -92], [68, -92]]);
  line(c, '#6e4f2b', 4, [[40, -62], [68, -52]]);
  // Coat, collar, tie
  poly(c, '#35456b', [[-24, -110], [10, -112], [24, -28], [-36, -28]]);
  poly(c, '#f4f4f0', [[-24, -110], [0, -110], [-16, -84]]);
  poly(c, '#e8b92e', [[-17, -108], [-10, -108], [-11, -84], [-16, -78], [-20, -86]]);
  disc(c, INK, -6, -66, 3.5);
  disc(c, INK, -5, -50, 3.5);
  // Neck, head with a beak, and a hat
  line(c, '#86ad6c', 26, [[-12, -110], [-28, -130]]);
  disc(c, '#86ad6c', -32, -140, 28, 22);
  poly(c, '#86ad6c', [[-52, -154], [-68, -134], [-44, -122]]);
  disc(c, INK, -45, -144, 3.8);
  line(c, INK, 2.5, [[-63, -132], [-48, -130]]);
  box(c, INK, -52, -165, 52, 7);
  round(c, INK, -42, -188, 32, 27, 7);
  box(c, '#c5533d', -42, -171, 32, 6);
  // His arm and the case
  line(c, '#2a3756', 15, [[0, -90], [-26, -58]]);
  round(c, '#6b3f27', -50, -46, 42, 31, 5);
  line(c, '#6b3f27', 5, [[-39, -46], [-35, -54], [-25, -54], [-21, -46]]);
  disc(c, '#86ad6c', -30, -55, 8);
  c.restore();
}

/** A small delivery van on the deck, going left. */
function van(c: C, x: number) {
  c.save();
  c.translate(x, 586);
  round(c, '#e8b23a', 0, -82, 138, 66, 12);
  poly(c, '#e8b23a', [[-30, -18], [-28, -44], [-10, -70], [10, -72], [10, -18]]);
  poly(c, '#3f5266', [[-19, -46], [-6, -64], [18, -64], [18, -46]]);
  box(c, '#f4ead0', 40, -66, 82, 24);
  round(c, SNOW, 2, -91, 134, 13, 6);
  box(c, INK, -32, -22, 172, 8);
  for (const wx of [0, 108]) {
    disc(c, INK, wx, -14, 17);
    disc(c, '#aab6bf', wx, -14, 7);
  }
  c.restore();
}

function cyclist(c: C, x: number) {
  c.save();
  c.translate(x, 586);
  c.strokeStyle = INK;
  c.lineWidth = 6;
  for (const wx of [-34, 34]) {
    c.beginPath();
    c.arc(wx, -23, 20, 0, 7);
    c.stroke();
  }
  line(c, '#2f6d8c', 6, [[-34, -23], [-12, -52], [18, -52], [2, -24], [-12, -52]]);
  line(c, '#2f6d8c', 6, [[2, -24], [34, -23], [18, -52], [17, -60]]);
  line(c, '#2f6d8c', 6, [[-34, -23], [-20, -68], [-28, -68]]);
  line(c, INK, 10, [[16, -62], [-4, -48], [2, -24]]);
  line(c, '#3f7d58', 24, [[14, -68], [0, -96]]);
  line(c, '#3f7d58', 9, [[0, -90], [-22, -69]]);
  disc(c, '#efc7a2', -6, -118, 15);
  disc(c, '#c5533d', -5, -122, 17, 16, Math.PI * 0.95, Math.PI * 2.05);
  line(c, '#c5533d', 9, [[-2, -101], [30, -104]]);
  c.restore();
}

function nearBank(c: C) {
  poly(c, SNOW, [[0, 668], [70, 656], [170, 668], [268, 700], [420, 718], [640, 712], [760, 690], [880, 672], [1000, 662], [1000, 750], [0, 750]]);
  poly(c, SHADE, [[0, 722], [160, 710], [330, 738], [560, 730], [800, 726], [1000, 704], [1000, 750], [0, 750]]);
  cedar(c, 66, 716, 1.55);
  // A snowman with a bucket
  disc(c, SHADE, 236, 718, 46, 9);
  disc(c, SNOW, 232, 690, 32);
  disc(c, SNOW, 232, 647, 23);
  poly(c, '#2f6d8c', [[214, 630], [218, 600], [246, 600], [250, 630]]);
  for (const x of [222, 240]) disc(c, INK, x, 645, 3.5);
  poly(c, '#e07b2f', [[230, 651], [210, 657], [231, 659]]);
  // A board with a poster of a kite
  for (const x of [712, 798]) box(c, '#5a4436', x, 690, 10, 40);
  box(c, '#7a5a42', 698, 620, 124, 88);
  box(c, '#f3e7d2', 708, 630, 104, 68);
  poly(c, '#c5533d', [[760, 636], [784, 658], [760, 684], [736, 658]]);
  line(c, '#f3e7d2', 3, [[760, 636], [760, 684]]);
  line(c, '#f3e7d2', 3, [[736, 658], [784, 658]]);
  line(c, INK, 2.5, [[760, 684], [766, 691], [780, 690], [790, 694]]);
  for (const [x, y] of [[767, 691], [781, 690]] as const) poly(c, '#2f6d8c', [[x - 6, y - 5], [x + 6, y + 5], [x + 6, y - 5], [x - 6, y + 5]]);
  round(c, SNOW, 694, 608, 132, 16, 8);
  // A red post box, and a dog that waits by it
  box(c, '#8c3326', 894, 704, 16, 20);
  round(c, '#c5533d', 876, 636, 52, 74, 9);
  box(c, INK, 886, 654, 32, 7);
  box(c, '#f3e7d2', 892, 672, 20, 16);
  round(c, SNOW, 872, 624, 60, 18, 9);
  disc(c, '#b7814a', 966, 706, 17, 22);
  disc(c, '#b7814a', 956, 674, 16);
  poly(c, '#8a5a32', [[962, 658], [978, 668], [968, 684]]);
  disc(c, '#b7814a', 943, 680, 10, 8);
  disc(c, INK, 936, 678, 4);
  disc(c, INK, 955, 669, 2.8);
  box(c, '#c5533d', 946, 689, 24, 6);
  box(c, '#b7814a', 951, 712, 8, 16);
  line(c, '#b7814a', 7, [[979, 716], [994, 700]]);
}

/** One of the two pictures. */
export function town(c: C, second: boolean) {
  c.lineCap = 'round';
  c.lineJoin = 'round';
  box(c, '#bedbea', 0, 0, 1000, 750);
  for (const [x, y, s] of [[112, 68, 1], [556, 52, 0.8], [926, 84, 0.9]] as const) {
    round(c, SNOW, x - 52 * s, y, 116 * s, 24 * s, 12 * s);
    disc(c, SNOW, x - 6 * s, y + 4 * s, 26 * s, 22 * s);
    disc(c, SNOW, x + 24 * s, y + 7 * s, 18 * s, 15 * s);
  }
  mountain(c, second ? DROP : 0);
  farBank(c);
  river(c);
  bridge(c);
  van(c, 74);
  walker(c, 300, '#c5533d', '#2f6d8c', 1);
  walker(c, 348, '#3f7d58', '#e8b23a', 0.72);
  chief(c, 505);
  walker(c, 664, '#6a5f86', '#26323d', 1.06);
  cyclist(c, 838);
  nearBank(c);
}

export function kawaru(c: C, k: number, t: number) {
  const now = phaseAt(k, t);
  if (now === 'blank') box(c, GREY, 0, 0, 1000, 750);
  else town(c, now === 'b');
}
