/**
 * 「糸の先にあるのは、どっちの凧？」: a kite string that goes behind a sign and comes out again (the Poggendorff illusion). Sheet of
 * 1000 × 750; see draw.ts. The boy's string is one straight line from his hand to the red kite. The blue one runs beside it, a little
 * lower, and looks like the one that goes on; it belongs to somebody on a ladder behind the sign. The knob lets the sign down.
 */
type C = CanvasRenderingContext2D;
type P = readonly [number, number];
const SLOPE = -0.8;
/** The sign that hides the middle, from its left edge to its right one. */
export const SIGN = { left: 372, right: 604 };
const HAND: P = [170, 624];
const on = (x: number, down = 0): P => [x, HAND[1] + (x - HAND[0]) * SLOPE + down];
/** How far below the real one the other string comes out. */
export const OFF = 42;
export const STRINGS = {
  red: [HAND, on(842)] as const,
  blue: [on(478, OFF), on(724, OFF)] as const,
};
/** How far the sign has gone down. */
export const signAt = (k: number) => 800 * k * k * (3 - 2 * k);

const INK = '#22282e';
const poly = (c: C, color: string, pts: readonly P[]) => {
  c.fillStyle = color;
  c.beginPath();
  pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.closePath();
  c.fill();
};
const ball = (c: C, color: string, x: number, y: number, r: number) => {
  c.fillStyle = color;
  c.beginPath();
  c.arc(x, y, r, 0, 7);
  c.fill();
};
const line = (c: C, color: string, width: number, pts: readonly P[]) => {
  c.strokeStyle = color;
  c.lineWidth = width;
  c.beginPath();
  pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.stroke();
};

/** Somebody seen from behind, looking up at a kite: the hand that holds the string is at (0, 0). */
function flier(c: C, [x, y]: P, coat: string, hat: string) {
  c.save();
  c.translate(x, y);
  line(c, coat, 17, [[-34, 6], [-3, 3]]);
  poly(c, coat, [[-58, -8], [-32, -8], [-24, 50], [-68, 50]]);
  line(c, INK, 13, [[-56, 50], [-56, 74]]);
  line(c, INK, 13, [[-36, 50], [-36, 74]]);
  ball(c, '#f0c9a4', -45, -30, 21);
  c.fillStyle = hat;
  c.beginPath();
  c.arc(-46, -34, 23, Math.PI * 0.94, Math.PI * 1.98);
  c.fill();
  ball(c, '#fff', -50, -58, 7);
  ball(c, '#f0c9a4', 0, 0, 8);
  c.restore();
}
function kite(c: C, [x, y]: P, r: number, color: string) {
  c.save();
  c.translate(x, y);
  for (const s of [-0.6, 0.6]) {
    c.strokeStyle = color;
    c.lineWidth = 6;
    c.beginPath();
    c.moveTo(s * r, r);
    c.bezierCurveTo(s * r + 12, r + 18, s * r - 10, r + 28, s * r + 8, r + 46);
    c.stroke();
  }
  poly(c, color, [[-r, -r * 1.12], [r, -r * 1.12], [r, r * 1.12], [-r, r * 1.12]]);
  ball(c, '#fff', 0, 0, r * 0.62);
  ball(c, color, 0, 0, r * 0.3);
  c.restore();
}

/** `real`: the boy's string is the lower one, and it does go on to the blue kite. */
export function tako(c: C, k: number, font: string, real = false) {
  const down = real ? OFF : 0;
  const mine = [on(HAND[0], down), STRINGS[real ? 'blue' : 'red'][1]] as const;
  const other = [on(478, OFF - down), STRINGS[real ? 'red' : 'blue'][1]] as const;
  c.lineCap = 'round';
  c.lineJoin = 'round';
  c.fillStyle = '#bcdcec';
  c.fillRect(0, 0, 1000, 750);
  // Far hills and the snow of the riverside
  poly(c, '#9cc4d8', [[0, 590], [150, 520], [300, 575], [520, 500], [700, 570], [860, 515], [1000, 560], [1000, 750], [0, 750]]);
  poly(c, '#fff', [[0, 700], [260, 672], [560, 690], [1000, 660], [1000, 750], [0, 750]]);
  // Behind the sign: somebody on a ladder, with a kite of their own
  const [lx, ly] = other[0];
  for (const [a, b] of [[-72, -92], [-22, -2]] as const) line(c, '#a06a34', 9, [[lx + a, ly + 74], [lx + b, 712]]);
  for (let i = 0; i < 6; i++) {
    const t = i / 6;
    line(c, '#a06a34', 8, [[lx - 72 - 20 * t, ly + 78 + (634 - ly) * t], [lx - 22 + 20 * t, ly + 78 + (634 - ly) * t]]);
  }
  // The strings: one colour and one width, so that nothing but the eye joins them
  line(c, INK, 5, mine);
  flier(c, other[0], '#3f7d58', '#2c5b9a');
  line(c, INK, 5, other);
  flier(c, mine[0], '#e8862c', '#8c3b2e');
  kite(c, STRINGS.red[1], 48, '#d63a2c');
  // Tied at its corner, so that the red string runs free above it
  const [bx, by] = STRINGS.blue[1];
  kite(c, [bx + 40, by + 45], 42, '#2459a8');
  // The sign, from edge to edge of the picture
  c.save();
  c.translate(0, signAt(k));
  c.fillStyle = '#fff3d6';
  c.fillRect(SIGN.left, -10, SIGN.right - SIGN.left, 780);
  c.fillStyle = '#1f3b36';
  c.fillRect(SIGN.left, -10, 9, 780);
  c.fillRect(SIGN.right - 9, -10, 9, 780);
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.font = `900 176px ${font}`;
  ['凧', 'あ', 'げ'].forEach((ch, i) => c.fillText(ch, (SIGN.left + SIGN.right) / 2, 150 + i * 226));
  c.restore();
}
