/**
 * The town of lab/kensa.astro. It is a picture, so its own colours are the same in both themes: a white
 * sheet, grey people, yellow for a positive test, black for who is really ill.
 */
import { font, pen } from './kit';

const INK = '#0f1014';
const HI = '#ffe500';
const GREY = '#989ba7';
const SHEET = '#ffffff';
/** A person is this many times as tall as wide. */
const TALL = 1.35;

export type Kind = 'grey' | 'yellow' | 'ill';

export interface Spots {
  /** The width of one place. */
  s: number;
  x: (i: number) => number;
  y: (i: number) => number;
}
/**
 * `n` places in rows, as large as they can be in w × h, in the middle of it. The row that is not full is
 * the first, so that those who stand last fill whole rows at the foot.
 */
export function spots(n: number, w: number, h: number, most = 84, fromFoot = false): Spots {
  let [low, high] = [0.5, most];
  for (let k = 0; k < 24; k++) {
    const s = (low + high) / 2;
    if (Math.floor(w / s) * Math.floor(h / (s * TALL)) >= n) low = s;
    else high = s;
  }
  let s = low;
  let cols = Math.max(1, Math.min(n, Math.floor(w / s)));
  // Few enough to count: ten to a row, if that does not make them much smaller.
  const ten = Math.min(most, w / 10, h / (Math.ceil(n / 10) * TALL));
  if (n <= 400 && ten >= s * 0.85) [s, cols] = [ten, Math.min(n, 10)];
  const rows = Math.ceil(n / cols);
  const [ox, oy] = [(w - cols * s) / 2, (h - rows * s * TALL) / 2];
  const pad = fromFoot ? rows * cols - n : 0;
  return { s, x: (i) => ox + ((i + pad) % cols) * s, y: (i) => oy + Math.floor((i + pad) / cols) * s * TALL };
}

/** One person in a place `s` wide whose corner is (x, y). `up`: a hand raised. */
export function person(c: CanvasRenderingContext2D, x: number, y: number, s: number, kind: Kind, up: boolean) {
  const fill = kind === 'grey' ? GREY : kind === 'yellow' ? HI : INK;
  c.fillStyle = fill;
  if (s < 9) {
    // Too small for a face: a head and a body in two marks. Who was called stands out a little larger.
    const k = kind === 'grey' ? 1 : 1.4;
    const d = Math.max(1.6, s * 0.62 * k);
    const [cx, cy] = [x + s / 2, y + (s * TALL) / 2];
    if (kind === 'yellow') {
      c.fillStyle = INK;
      c.fillRect(cx - d / 2 - 0.8, cy - d * 0.7 - 0.8, d + 1.6, d * 1.4 + 1.6);
      c.fillStyle = fill;
    }
    c.fillRect(cx - d / 2, cy - d * 0.7, d, d * 1.4);
    return;
  }
  const edge = kind === 'yellow' ? Math.max(1, s * 0.055) : 0;
  c.strokeStyle = INK;
  c.lineCap = 'round';
  if (up) {
    const arm = () => {
      c.beginPath();
      c.moveTo(x + s * 0.63, y + s * 0.72);
      c.lineTo(x + s * 0.86, y + s * 0.2);
      c.stroke();
    };
    if (edge) {
      c.lineWidth = s * 0.14 + edge * 2;
      arm();
    }
    c.strokeStyle = fill;
    c.lineWidth = s * 0.14;
    arm();
    c.strokeStyle = INK;
  }
  const head = () => {
    c.beginPath();
    c.arc(x + s * 0.45, y + s * 0.32, s * 0.2, 0, Math.PI * 2);
  };
  const body = () => {
    c.beginPath();
    c.roundRect(x + s * 0.2, y + s * 0.57, s * 0.5, s * 0.68, [s * 0.22, s * 0.22, s * 0.07, s * 0.07]);
  };
  for (const shape of [head, body]) {
    shape();
    c.fill();
    if (edge) {
      c.lineWidth = edge;
      c.stroke();
    }
  }
}

/** Thousands stand on the sheet at once: each shape is drawn once and then stamped. */
const stamps = new Map<string, HTMLCanvasElement>();
function stamp(c: CanvasRenderingContext2D, f: Figure, r: number) {
  if (f.s < 9) return person(c, f.x, f.y, f.s, f.kind, f.up);
  const s = Math.ceil(f.s * 2) / 2;
  const key = `${f.kind} ${f.up} ${s} ${r}`;
  let img = stamps.get(key);
  if (!img) {
    if (stamps.size > 120) stamps.clear();
    img = document.createElement('canvas');
    img.width = Math.ceil((s + 4) * r);
    img.height = Math.ceil((s * TALL + 4) * r);
    const d = img.getContext('2d')!;
    d.scale(r, r);
    person(d, 2, 2, s, f.kind, f.up);
    stamps.set(key, img);
  }
  const k = f.s / s;
  c.drawImage(img, f.x - 2 * k, f.y - 2 * k, (img.width / r) * k, (img.height / r) * k);
}

export interface Figure {
  x: number;
  y: number;
  s: number;
  kind: Kind;
  up: boolean;
  /** 1 when missing. */
  alpha?: number;
}
/** The sheet, everybody on it, and the line of the tester going over it (`wave`, 0 to 1). */
export function drawTown(canvas: HTMLCanvasElement, figures: (w: number, h: number) => Iterable<Figure>, wave?: number) {
  const { c, w, h } = pen(canvas);
  if (!w) return;
  const r = c.getTransform().a;
  c.fillStyle = SHEET;
  c.fillRect(0, 0, w, h);
  const [pw, ph] = [w - 16, h - 16];
  c.save();
  c.translate(8, 8);
  // Those called go on top of the rest, and who is ill on top of those.
  const later: Figure[] = [];
  for (const f of figures(pw, ph)) {
    if (f.kind !== 'grey') later.push(f);
    else {
      c.globalAlpha = f.alpha ?? 1;
      if (c.globalAlpha > 0) stamp(c, f, r);
    }
  }
  for (const f of later.sort((a, b) => Number(a.kind === 'ill') - Number(b.kind === 'ill'))) {
    c.globalAlpha = f.alpha ?? 1;
    stamp(c, f, r);
  }
  c.restore();
  c.globalAlpha = 1;
  if (wave !== undefined) {
    const at = 8 + wave * pw;
    c.fillStyle = 'rgb(255 229 0 / 0.45)';
    c.fillRect(at - 26, 0, 26, h);
    c.fillStyle = INK;
    c.fillRect(at, 0, 3, h);
    const label = '検査';
    c.font = font(14);
    const half = c.measureText(label).width / 2 + 8;
    const mid = Math.max(half, Math.min(w - half, at));
    c.beginPath();
    c.roundRect(mid - half, 6, half * 2, 24, 12);
    c.fill();
    c.fillStyle = SHEET;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(label, mid, 19);
  }
}
