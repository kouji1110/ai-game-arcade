/** The two pictures of 「初日の出を2回見る」: what the eye sees, and the same moment from the side. */
import { CROWD, DIP, LIE, STAND, TOWER, WATCH, inLight, lightAt, lightOf, seesAt, topOf, type CrowdId, type Run } from '../lib/hinode';

const SKY = ['#23315c', '#46508a', '#8f6f93', '#d58d7b', '#f3b46d'];
const DAWN = ['#4f86c6', '#86addb', '#f0c9a0', '#f8c77c', '#ffe08a'];
const mix = (a: string, b: string, k: number): string => {
  const n = (s: string, i: number) => parseInt(s.slice(1 + i * 2, 3 + i * 2), 16);
  return `rgb(${[0, 1, 2].map((i) => Math.round(n(a, i) + (n(b, i) - n(a, i)) * k)).join(' ')})`;
};
const clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));

/** A canvas as large as its box; gives the pen in CSS pixels. */
export function penOf(canvas: HTMLCanvasElement): { g: CanvasRenderingContext2D; w: number; h: number } | undefined {
  const g = canvas.getContext('2d');
  const { clientWidth: w, clientHeight: h } = canvas;
  if (!g || !w || !h) return undefined;
  const k = Math.min(3, window.devicePixelRatio || 1);
  if (canvas.width !== Math.round(w * k) || canvas.height !== Math.round(h * k)) {
    canvas.width = Math.round(w * k);
    canvas.height = Math.round(h * k);
  }
  g.setTransform(k, 0, 0, k, 0, 0);
  g.lineCap = 'round';
  g.lineJoin = 'round';
  return { g, w, h };
}

/** Degrees of the sun's edge above the horizon as this eye has it. */
const shown = (run: Run): number => run.rate * run.t - DIP * (Math.sqrt(topOf(run)) - Math.sqrt(run.eye));

/** How the beach lies in the picture: what stands there is put in by its distance and height, as a lens would. */
interface Look { w: number; h: number; hy: number; f: number; eye: number; cx: number }
const spot = (l: Look, x: number, z: number): { x: number; foot: number; s: number } => {
  const s = l.f / z;
  return { x: l.cx + x * s, foot: l.hy + l.eye * s, s };
};
type Tint = (color: string) => string;
type Pen = CanvasRenderingContext2D;

/* Everybody is drawn from behind, in metres, feet at 0 and up negative. `glad`: has seen it; `back`: looks round at us. */
interface Mood { glad: boolean; back: boolean; time: number }
const slab = (g: Pen, c: string, x: number, y: number, w: number, h: number, r: number) => {
  g.fillStyle = c;
  g.beginPath();
  g.roundRect(x, y, w, h, r);
  g.fill();
};
const dot = (g: Pen, c: string, x: number, y: number, r: number, ry = r) => {
  g.fillStyle = c;
  g.beginPath();
  g.ellipse(x, y, r, ry, 0, 0, 7);
  g.fill();
};
const limb = (g: Pen, c: string, width: number, ...pts: number[]) => {
  g.strokeStyle = c;
  g.lineWidth = width;
  g.beginPath();
  g.moveTo(pts[0]!, pts[1]!);
  for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i]!, pts[i + 1]!);
  g.stroke();
};
/** A head in a woolly hat at `y`, from behind or looking round. */
function head(g: Pen, t: Tint, y: number, r: number, hat: string, hair: string, m: Mood): void {
  dot(g, t('#e9b88f'), 0, y, r);
  if (!m.back) {
    g.fillStyle = t(hair);
    g.beginPath();
    g.arc(0, y, r * 1.02, 0.12, Math.PI - 0.12);
    g.fill();
  } else {
    for (const s of [-1, 1]) dot(g, t('#1a1712'), s * r * 0.36, y + r * 0.16, r * 0.1);
    for (const s of [-1, 1]) dot(g, t('#dd8f72'), s * r * 0.62, y + r * 0.42, r * 0.15, r * 0.1);
    g.strokeStyle = t('#7a3b2a');
    g.lineWidth = r * 0.1;
    g.beginPath();
    g.arc(0, y + r * 0.32, r * 0.26, 0.3, Math.PI - 0.3);
    g.stroke();
  }
  g.fillStyle = t(hat);
  g.beginPath();
  g.arc(0, y, r * 1.1, Math.PI, 0);
  g.fill();
  slab(g, t(hat), -r * 1.18, y - r * 0.16, r * 2.36, r * 0.34, r * 0.17);
  dot(g, t(hat), 0, y - r * 1.2, r * 0.3);
}
/** A quilted coat from `top` to `bottom`. */
function coat(g: Pen, t: Tint, color: string, seam: string, half: number, top: number, bottom: number): void {
  slab(g, t(color), -half, top, half * 2, bottom - top, half * 0.55);
  g.strokeStyle = t(seam);
  g.lineWidth = 0.012;
  for (let y = top + 0.13; y < bottom - 0.05; y += 0.12) {
    g.beginPath();
    g.moveTo(-half + 0.02, y);
    g.quadraticCurveTo(0, y + 0.03, half - 0.02, y);
    g.stroke();
  }
}
const sway = (m: Mood, k: number) => (m.glad ? Math.abs(Math.sin(m.time * 5 + k)) * 0.05 : 0);

const PEOPLE: Record<CrowdId, { x: number; /** On a wide window: clear of the words at the left and the small picture at the right. */ wide: number; z: number; top: number; say: string; draw: (g: Pen, t: Tint, m: Mood) => void }> = {
  chichi: {
    x: -1.95, wide: 0.78, z: 5.2, top: 1.75, say: 'おお',
    draw(g, t, m) {
      for (const s of [-1, 1]) {
        slab(g, t('#2b2a33'), s * 0.11 - 0.09, -0.12, 0.18, 0.12, 0.05);
        slab(g, t('#3d4a66'), s * 0.11 - 0.085, -0.86, 0.17, 0.78, 0.05);
      }
      coat(g, t, '#2f7d6d', '#23604f', 0.27, -1.46, -0.72);
      head(g, t, -1.6, 0.125, '#e8e1cf', '#2a211c', { ...m, back: false });
      // Arms up, holding the child's legs.
      for (const s of [-1, 1]) limb(g, t('#2a7061'), 0.11, s * 0.24, -1.36, s * 0.33, -1.16, s * 0.16, -1.42);
    },
  },
  kata: {
    x: -1.95, wide: 0.78, z: 5.19, top: 2.36, say: '出た！',
    draw(g, t, m) {
      slab(g, t('#45405f'), -0.17, -1.62, 0.34, 0.16, 0.08);
      coat(g, t, '#e2573f', '#b83d29', 0.17, -1.98, -1.53);
      const up = m.glad ? 1 : 0;
      for (const s of [-1, 1]) limb(g, t('#cf4a34'), 0.075, s * 0.15, -1.9, s * (0.2 + up * 0.08), -1.78 - up * 0.2, s * (0.1 + up * 0.17), -1.66 - up * (0.56 + sway(m, s)));
      head(g, t, -2.1, 0.11, '#f6c945', '#3a2a1c', m);
    },
  },
  imo: {
    x: -1.02, wide: 1.4, z: 4.7, top: 1.12, say: '出た！',
    draw(g, t, m) {
      const j = sway(m, 1) * 1.6;
      g.translate(0, -j);
      for (const s of [-1, 1]) {
        slab(g, t('#c9455c'), s * 0.075 - 0.06, -0.14, 0.12, 0.14, 0.04);
        slab(g, t('#5b5f86'), s * 0.075 - 0.05, -0.42, 0.1, 0.32, 0.03);
      }
      g.fillStyle = t('#f0a5b4');
      g.beginPath();
      g.moveTo(-0.12, -0.8);
      g.lineTo(0.12, -0.8);
      g.lineTo(0.22, -0.34);
      g.quadraticCurveTo(0, -0.28, -0.22, -0.34);
      g.fill();
      for (const s of [-1, 1]) limb(g, t('#e58d9f'), 0.07, s * 0.12, -0.74, s * (0.2 + (m.glad ? 0.04 : 0)), m.glad ? -0.9 : -0.6, s * 0.2, m.glad ? -1.08 : -0.46);
      for (const s of [-1, 1]) dot(g, t('#2c2019'), s * 0.135, -0.86, 0.045, 0.075);
      head(g, t, -0.93, 0.115, '#ffffff', '#2c2019', m);
    },
  },
  baa: {
    x: 1.38, wide: -1.02, z: 5, top: 1.3, say: 'まあ',
    draw(g, t, m) {
      limb(g, t('#8a8f99'), 0.03, -0.25, 0, 0.2, -0.5);
      limb(g, t('#8a8f99'), 0.03, 0.25, 0, -0.2, -0.5);
      coat(g, t, '#7d5a94', '#64457a', 0.25, -1.02, -0.42);
      // A shawl, and the cloth back of the folding chair.
      g.fillStyle = t('#e9dcc3');
      g.beginPath();
      g.moveTo(-0.2, -1.0);
      g.quadraticCurveTo(0, -1.08, 0.2, -1.0);
      g.lineTo(0.27, -0.76);
      g.lineTo(0, -0.62);
      g.lineTo(-0.27, -0.76);
      g.fill();
      slab(g, t('#2f5fa3'), -0.28, -0.68, 0.56, 0.24, 0.03);
      for (const s of [-1, 1]) limb(g, t('#8a8f99'), 0.03, s * 0.28, -0.74, s * 0.28, -0.36);
      dot(g, t('#e9b88f'), 0, -1.14, 0.115);
      dot(g, t('#d9d9de'), 0, -1.17, 0.13, 0.12);
      if (m.back) {
        dot(g, t('#e9b88f'), 0, -1.12, 0.1);
        for (const s of [-1, 1]) limb(g, t('#1a1712'), 0.014, s * 0.055, -1.12, s * 0.025, -1.12);
        g.strokeStyle = t('#7a3b2a');
        g.lineWidth = 0.013;
        g.beginPath();
        g.arc(0, -1.1, 0.035, 0.3, Math.PI - 0.3);
        g.stroke();
      } else dot(g, t('#c6c7cf'), 0, -1.24, 0.06);
    },
  },
  inu: {
    x: 2.12, wide: -1.95, z: 4.7, top: 0.6, say: 'ワン',
    draw(g, t, m) {
      dot(g, t('#c9843f'), 0, -0.17, 0.155, 0.18);
      dot(g, t('#c9843f'), 0, -0.33, 0.11, 0.13);
      for (const s of [-1, 1]) dot(g, t('#b87434'), s * 0.12, -0.04, 0.06, 0.045);
      g.save();
      if (m.glad) g.rotate(Math.sin(m.time * 14) * 0.12);
      g.strokeStyle = t('#f3e3c8');
      g.lineWidth = 0.06;
      g.beginPath();
      g.arc(0.03, -0.24, 0.05, 2.6, 7.6);
      g.stroke();
      g.restore();
      dot(g, t('#d18d47'), 0, -0.46, 0.1, 0.09);
      g.fillStyle = t('#b87434');
      for (const s of [-1, 1]) {
        g.beginPath();
        g.moveTo(s * 0.02, -0.52);
        g.lineTo(s * 0.085, -0.63);
        g.lineTo(s * 0.1, -0.47);
        g.fill();
      }
      slab(g, t('#c8332c'), -0.09, -0.385, 0.18, 0.035, 0.015);
    },
  },
  kame: {
    x: 0.5, wide: -0.4, z: 5.7, top: 0.24, say: '…',
    draw(g, t) {
      // He does not turn, and he does not hurry.
      for (const s of [-1, 1]) dot(g, t('#7f9a55'), s * 0.13, -0.02, 0.045, 0.03);
      limb(g, t('#7f9a55'), 0.025, 0, -0.02, 0.015, 0.02);
      dot(g, t('#8fab62'), 0.0, -0.2, 0.04, 0.045);
      g.fillStyle = t('#6d5233');
      g.beginPath();
      g.moveTo(-0.17, -0.03);
      g.bezierCurveTo(-0.17, -0.25, 0.17, -0.25, 0.17, -0.03);
      g.fill();
      g.strokeStyle = t('#4b3822');
      g.lineWidth = 0.011;
      g.beginPath();
      g.moveTo(-0.07, -0.18);
      g.lineTo(-0.045, -0.05);
      g.moveTo(0.07, -0.18);
      g.lineTo(0.045, -0.05);
      g.moveTo(-0.15, -0.1);
      g.lineTo(0.15, -0.1);
      g.stroke();
      slab(g, t('#5c4429'), -0.18, -0.05, 0.36, 0.035, 0.015);
    },
  },
};
/** Farther along the water: strangers who came for the same thing. x, height, coat. */
const STRANGERS: readonly [number, number, string][] = [[-4.7, 1.66, '#8d3b46'], [-4.15, 1.58, '#c9a24a'], [-3.3, 1.72, '#38537f'], [3.2, 1.6, '#4b7a55'], [3.65, 1.05, '#d97b3d'], [4.1, 1.7, '#57516e'], [5.2, 1.64, '#9c5a3c']];
/** Long thin clouds: middle, height above the horizon (0–1 of the sky), half length, thickness. */
const CLOUDS: readonly [number, number, number, number][] = [[0.2, 0.2, 0.3, 5], [0.72, 0.13, 0.24, 4], [0.9, 0.33, 0.3, 8], [0.42, 0.42, 0.22, 6], [0.08, 0.5, 0.2, 9], [0.62, 0.07, 0.36, 3]];
const NIGHT = '#141b3f';
const scatter = (i: number): number => {
  const v = Math.sin(i * 12.9898) * 43758.5453;
  return v - Math.floor(v);
};

/** The small picture in the upper right corner: what is said on the beach keeps clear of it. */
interface Corner { left: number; foot: number }
/** `pad`: what the buttons cover at the foot of the picture. */
export function drawEye(canvas: HTMLCanvasElement, run: Run, time: number, pad = 0, corner: Corner = { left: Infinity, foot: 0 }): void {
  const pen = penOf(canvas);
  if (!pen) return;
  const { g, w, h } = pen;
  const beach = run.scene === 'beach';
  const low = beach ? clamp((run.stand - run.eye) / (run.stand - LIE)) : 0;
  // How far the horizon lies down the picture goes by the height of the eye itself: a tall one needs more sand below it.
  const dip = (STAND - run.eye) / (STAND - LIE);
  const tall = h - pad;
  const hy = tall * (beach ? 0.53 + dip * (dip < 0 ? 0.32 : w > 860 ? 0.15 : 0.19) : 0.62);
  // 0.4 degrees across the picture: the sun is wider than the window.
  const px = Math.max(w, h * 1.1) / 0.4;
  const up = shown(run);
  const light = clamp(up / 0.02) * 0.62 + clamp((run.t + 5) / 12) * 0.3;
  const sky = g.createLinearGradient(0, 0, 0, hy);
  for (const [i, at] of [0, 0.42, 0.68, 0.87, 1].entries()) sky.addColorStop(at, mix(SKY[i]!, DAWN[i]!, light));
  g.fillStyle = sky;
  g.fillRect(0, 0, w, hy + 1);
  // The last stars.
  g.fillStyle = `rgb(255 255 255 / ${0.75 * clamp(1 - light * 1.7)})`;
  for (let i = 0; i < 34; i++) g.fillRect((i * 379.7) % w, ((i * 83.3) % 100) / 100 * hy * 0.55, 1.2 + (i % 3) * 0.5, 1.2 + (i % 3) * 0.5);
  const sx = w * 0.5;
  let half = 0;
  const r = 0.2666 * px;
  const rise = up * px;
  if (up > 0) {
    half = Math.sqrt(Math.max(0, r * r - Math.max(0, r - rise) ** 2));
    const glow = g.createRadialGradient(sx, hy, 0, sx, hy, Math.max(w * 0.7, half * 1.5));
    const k = clamp(up / 0.006);
    glow.addColorStop(0, `rgb(255 236 150 / ${0.95 * k})`);
    glow.addColorStop(0.35, `rgb(255 206 120 / ${0.5 * k})`);
    glow.addColorStop(1, 'rgb(255 190 110 / 0)');
    g.fillStyle = glow;
    g.fillRect(0, 0, w, hy);
  }
  for (const [cx, y, len, thick] of CLOUDS) {
    const cy = hy * (1 - y);
    const k = Math.max(w, 700) / 1440;
    g.fillStyle = mix('#3a3f6d', '#e79a7c', clamp(light * 1.3) * (1 - y * 0.9));
    g.beginPath();
    g.ellipse(cx * w, cy, len * w * 0.5, thick * (0.7 + k * 0.6), 0, 0, 7);
    g.ellipse((cx + len * 0.22) * w, cy + thick * 1.5, len * w * 0.3, thick * 0.55, 0, 0, 7);
    g.fill();
  }
  if (up > 0) {
    g.save();
    g.beginPath();
    g.rect(0, 0, w, hy);
    g.clip();
    for (const [grow, color] of [[9, '#fff3a0'], [0, '#ffe500']] as const) dot(g, color, sx, hy + r - rise, r + grow);
    g.restore();
  }

  // Nobody grows into the words above when we lie down (the child on the shoulders reaches 2.36 m).
  // The sea, in strokes that widen towards us; the path of the sun lies on it.
  const look: Look = { w, h, hy, f: 5 * Math.min(tall * 0.285, w * 0.34, w > 860 ? 999 : (tall * 0.72 - 168) / 2.36), eye: run.eye, cx: sx };
  const shore = beach ? hy + (run.eye * look.f) / 9.5 : h;
  const deep = shore - hy;
  const sea = g.createLinearGradient(0, hy, 0, shore);
  sea.addColorStop(0, mix('#26365f', '#7f9db0', light));
  sea.addColorStop(1, mix('#101a3a', '#2b6289', light));
  g.fillStyle = sea;
  g.fillRect(0, hy, w, h - hy);
  const wave = mix('#2c3d6d', '#8fbccd', light);
  const rows = Math.round(clamp(deep / 5, 8, 60));
  for (let i = 0; i < rows * 3; i++) {
    const f = ((i * 37) % (rows * 3)) / (rows * 3);
    const y = hy + 2 + deep * f * f;
    const len = 12 + 90 * f;
    const x = scatter(i) * (w + 160) - 80 + Math.sin(time * 0.5 + i) * 9 * (0.3 + f);
    g.fillStyle = wave;
    g.fillRect(x, y, len, 1 + 2.4 * f);
  }
  if (half > 0) {
    g.fillStyle = '#ffe873';
    for (let i = 0; i < rows; i++) {
      const f = (i + 0.5) / rows;
      const y = hy + deep * f * f;
      const wide = half * (0.92 - f * 0.34) * (0.72 + 0.28 * Math.sin(i * 2.3 + time * 1.7));
      const off = Math.sin(i * 1.9 + time * 1.1) * half * 0.07;
      g.fillRect(sx - wide + off, y, wide * 2, 1.2 + 2.6 * f);
    }
  }
  // A fishing boat, for scale.
  const bx = w * (w < 700 ? 0.9 : 0.78);
  const by = hy + 1 + Math.sin(time * 0.9) * 0.8;
  g.fillStyle = mix('#0c1530', '#26324d', light);
  g.beginPath();
  g.moveTo(bx - 17, by - 6);
  g.lineTo(bx + 19, by - 8);
  g.lineTo(bx + 13, by);
  g.lineTo(bx - 13, by);
  g.fill();
  g.fillRect(bx - 6, by - 14, 10, 8);
  g.fillRect(bx + 8, by - 20, 1.6, 13);
  if (beach) drawBeach(g, look, tall, run, time, low, shore, light, corner);
  else drawLift(g, w, h, hy, run, light);
}

function drawBeach(g: Pen, l: Look, tall: number, run: Run, time: number, low: number, shore: number, light: number, corner: Corner): void {
  const { w, h } = l;
  // How high above the sand the sunlight goes by just now: over everybody's head, then down through them.
  const beam = lightAt(run.rate, run.stand, run.t);
  const sunny = clamp(1 - beam / 0.06);
  const sand = mix('#262a4e', '#a98d78', light * 0.8);
  // Wet sand and the edge of the last wave.
  const wash = Math.sin(time * 0.7) * 0.5 + 0.5;
  const scale = l.f / 9.5;
  g.fillStyle = mix('#1b2145', '#7d7178', light);
  g.beginPath();
  g.moveTo(0, h);
  g.lineTo(0, shore - 2);
  g.lineTo(w, shore - 2);
  g.lineTo(w, h);
  g.fill();
  const depth = l.eye * scale * 0.16;
  for (const [k, c] of [[0.3 + wash * 0.5, mix('#8fa0c4', '#fff6e4', light)], [0.3 + wash * 0.5 - 0.14, mix('#1d2a55', '#5f8fa8', light)]] as const) {
    g.fillStyle = c;
    g.beginPath();
    g.moveTo(0, shore - 3);
    g.lineTo(0, shore + depth * k * 2);
    for (let x = 0; x <= w + 8; x += 8) g.lineTo(x, shore + depth * k * (2 + Math.sin(x / 90 + 1) * 0.7 + Math.sin(x / 37) * 0.25));
    g.lineTo(w, shore - 3);
    g.fill();
  }
  g.fillStyle = sunny > 0 ? mix('#87756e', '#e3bd8a', sunny) : sand;
  g.beginPath();
  g.moveTo(0, h);
  for (let x = 0; x <= w + 8; x += 8) g.lineTo(x, shore + l.eye * scale * (0.42 + Math.sin(x / 120) * 0.05));
  g.lineTo(w, h);
  g.fill();
  // Shells and footprints lie where they lie: from down here they are large.
  g.fillStyle = mix('#1c2044', '#8d6f58', clamp(light * 0.7 + sunny * 0.3));
  for (let i = 0; i < 46; i++) {
    const at = spot(l, (((i * 61.7) % 100) / 100 - 0.5) * 9, 2.1 + ((i * 37.3) % 100) / 100 * 5);
    if (at.foot < h) dot(g, g.fillStyle as string, at.x, at.foot, 0.035 * at.s, Math.max(0.6, 0.035 * at.s * clamp(l.eye / 2.4, 0.12, 1)));
  }

  const lit: Tint = (c) => mix(c, '#ffd27a', 0.1);
  const dim: Tint = (c) => mix(c, NIGHT, 0.7 - light * 0.28);
  /** Paints once in the dusk and once in the light, which reaches only down to the beam. */
  const twice = (at: { x: number; foot: number; s: number }, paint: (t: Tint) => void) => {
    const line = at.foot - beam * at.s;
    for (const t of [dim, lit]) {
      g.save();
      if (t === lit) {
        g.beginPath();
        g.rect(0, -9999, w, line + 9999);
        g.clip();
      }
      g.translate(at.x, at.foot);
      g.scale(at.s, at.s);
      paint(t);
      g.restore();
    }
  };
  // On a narrow window they stand closer together.
  const near = l.f / 5;
  const kx = Math.min(1, (w / 2 / near - 0.42) / 2.1);
  for (const [i, [x, size, color]] of STRANGERS.entries()) {
    const at = spot(l, x * Math.max(kx, 0.62), 8.2);
    twice(at, (t) => {
      slab(g, t('#2d2f3d'), -0.13, -size * 0.5, 0.26, size * 0.5, 0.05);
      slab(g, t(color), -0.21, -size * 0.86, 0.42, size * 0.5, 0.12);
      dot(g, t('#3a2c25'), 0, -size * 0.93, 0.1);
      if (i % 2) slab(g, t(color), -0.12, -size * 0.93 - 0.12, 0.24, 0.13, 0.06);
      if (run.t > seesAt(run.rate, size - 0.1, run.stand) && i % 3 === 0) limb(g, t(color), 0.08, 0.16, -size * 0.78, 0.36, -size * 1.05);
    });
  }
  const saw = CROWD.map((c) => ({ ...c, ...PEOPLE[c.id], at: seesAt(run.rate, c.eye, run.stand) }));
  const placed = saw.map((c) => ({ ...c, on: spot(l, w > 860 ? c.wide : c.x * kx, c.z) }));
  for (const c of placed.toSorted((a, b) => b.z - a.z)) {
    const since = run.t - c.at;
    twice(c.on, (t) => c.draw(g, t, { glad: since > 0 && since < 3.2, back: low > 0.7 && since > 1.2 && c.id !== 'chichi', time }));
  }
  // What they say when it reaches them; after that, how many seconds before or after us.
  const taken: { x: number; y: number; half: number }[] = [];
  for (const c of placed) {
    const since = run.t - c.at;
    if (since < 0) continue;
    const shout = since < 1.5;
    if (!shout && c.id === 'chichi') continue;
    const text = shout ? c.say : Math.abs(c.at) < 0.05 ? 'あなたと同時' : c.at < 0 ? `あなたより${(-c.at).toFixed(1)}秒早い` : `${c.at.toFixed(1)}秒あと`;
    g.font = `800 ${shout ? 17 : 13}px system-ui, sans-serif`;
    g.textBaseline = 'middle';
    g.textAlign = 'center';
    const half = g.measureText(text).width / 2 + 9;
    const side = c.id === 'chichi' ? 0.42 * c.on.s + half : c.id === 'kata' && !shout ? 0.24 * c.on.s + half : 0;
    let x = clamp(c.on.x + side, half + 4, w - half - 4);
    let y = Math.max(14, c.on.foot - c.top * c.on.s - (c.id === 'chichi' ? 0 : c.id === 'kata' && !shout ? -0.26 * c.on.s : 20));
    if (x + half > corner.left && y - 14 < corner.foot) {
      if (w > 860) x = corner.left - half - 6;
      else y = corner.foot + 18;
    }
    // On a small window two of them would lie on each other.
    for (const o of taken) if (Math.abs(o.x - x) < o.half + half && Math.abs(o.y - y) < 29) y = o.y + 29;
    taken.push({ x, y, half });
    g.fillStyle = shout ? '#ffffff' : '#0f1014';
    g.beginPath();
    g.roundRect(x - half, y - 14, half * 2, 28, 14);
    if (shout && !side) {
      g.moveTo(x - 6, y + 12);
      g.lineTo(x, y + 21);
      g.lineTo(x + 6, y + 12);
    }
    g.fill();
    g.fillStyle = shout ? '#0f1014' : '#ffe500';
    g.fillText(text, x, y + 0.5);
  }
  g.textAlign = 'left';
  if (low > 0.5) {
    // Own gloves on the sand.
    const s = Math.min(1.5, w / 700 + 0.55);
    for (const k of [-1, 1]) {
      g.save();
      g.translate(l.cx + k * 92 * s, tall + 60 - (low - 0.5) * 2 * 104);
      g.rotate(-k * 0.3);
      g.scale(s, s);
      const red = mix('#c23b32', NIGHT, 0.55 * (1 - sunny) * (1 - light * 0.4));
      slab(g, mix('#2f4f86', NIGHT, 0.55 * (1 - sunny)), -30, 26, 60, 190, 24);
      slab(g, '#e9e4d6', -30, 14, 60, 22, 9);
      dot(g, red, 0, -8, 32, 34);
      dot(g, red, -k * 34, 2, 13, 20);
      g.restore();
    }
    // Testers took them for somebody else's.
    if (run.count < 2) {
      g.font = '800 13px system-ui, sans-serif';
      g.textBaseline = 'middle';
      g.textAlign = 'center';
      slab(g, '#0f1014', l.cx - 44, tall - 40, 88, 26, 13);
      g.fillStyle = '#ffffff';
      g.fillText('あなたの手', l.cx, tall - 26.5);
      g.textAlign = 'left';
    }
  }
}

/** Out of the lift of the tower: the frame of its window, and the beams of the tower that go by outside. */
function drawLift(g: Pen, w: number, h: number, hy: number, run: Run, light: number): void {
  const iron = mix('#5c1f2a', '#c23b32', clamp(0.25 + light));
  const every = 6;
  const s = h / 9;
  for (let i = Math.floor((run.eye - 9) / every); i <= Math.ceil((run.eye + 9) / every); i++) {
    const y = hy + (run.eye - i * every) * s;
    g.fillStyle = iron;
    g.fillRect(0, y - 9, w, 18);
    g.strokeStyle = iron;
    g.lineWidth = 9;
    for (const [a, b] of [[0, 0.24], [1, 0.76]] as const) {
      g.beginPath();
      g.moveTo(w * a, y);
      g.lineTo(w * b, y + every * s);
      g.stroke();
    }
  }
  g.fillStyle = '#0f1014';
  for (const f of [0, 1]) g.fillRect(f ? w - 14 : 0, 0, 14, h);
}

function person(g: CanvasRenderingContext2D, x: number, ground: number, metre: number, eye: number, stand: number): { x: number; y: number } {
  const k = clamp((stand - eye) / (stand - LIE));
  const m = (metre * stand) / STAND;
  g.save();
  g.translate(x, ground - 0.1 * m * k);
  g.rotate((-Math.PI / 2) * k * 0.985);
  const part = (color: string, x0: number, y0: number, w: number, h: number, r: number) => {
    g.fillStyle = color;
    g.beginPath();
    g.roundRect(x0 * m, -y0 * m, w * m, h * m, r * m);
    g.fill();
  };
  part('#0f1014', -0.15, 0.1, 0.3, 0.1, 0.04);
  part('#2c3f66', -0.1, 0.8, 0.2, 0.74, 0.06);
  part('#c23b32', -0.18, 1.36, 0.36, 0.66, 0.13);
  part('#e8e9ee', -0.13, 1.42, 0.26, 0.12, 0.06);
  g.fillStyle = '#eebf98';
  g.beginPath();
  g.arc(0, -1.52 * m, 0.13 * m, 0, 7);
  g.fill();
  // Woolly hat; the face looks out to sea.
  g.save();
  g.translate(0, -1.55 * m);
  g.rotate((Math.PI / 2) * k * 0.8);
  g.fillStyle = '#ffe500';
  g.beginPath();
  g.arc(0.01 * m, -0.01 * m, 0.145 * m, Math.PI, 0);
  g.fill();
  g.beginPath();
  g.arc(0.03 * m, -0.18 * m, 0.05 * m, 0, 7);
  g.fill();
  g.fillStyle = '#0f1014';
  g.beginPath();
  g.arc(-0.07 * m, 0.045 * m, 0.02 * m, 0, 7);
  g.fill();
  g.restore();
  // Arms: down at the sides, or out in front as elbows on the sand.
  g.strokeStyle = '#a32f28';
  g.lineWidth = 0.1 * m;
  g.beginPath();
  g.moveTo(0.02 * m, -1.24 * m);
  g.lineTo((0.02 - 0.2 * k) * m, (-0.95 - 0.2 * k) * m);
  g.lineTo((-0.02 - 0.12 * k) * m, (-0.72 - 0.75 * k) * m);
  g.stroke();
  g.restore();
  return { x: x - (1.5 * k + 0.09) * m, y: ground - eye * metre };
}

/** From the side: the sunlight comes in level over the sea and its lower edge sinks towards the ground. */
export function drawSide(canvas: HTMLCanvasElement, run: Run, time: number): void {
  const pen = penOf(canvas);
  if (!pen) return;
  const { g, w, h } = pen;
  const beach = run.scene === 'beach';
  const ground = h - 34;
  const m = (ground - 14) / (beach ? Math.max(1.95, run.stand + 0.45) : TOWER + 14);
  const small = w < 200;
  const x = beach ? (small ? w - 30 : Math.min(w * 0.74, w - 60)) : w * 0.7;
  g.fillStyle = '#bcd9ee';
  g.fillRect(0, 0, w, h);
  const shore = beach ? x - 1.95 * m : w * 0.34;
  g.fillStyle = '#4e8fb8';
  g.fillRect(0, ground + 6, shore + 30, h);
  g.fillStyle = beach ? '#e6c48f' : '#9fb08d';
  g.beginPath();
  g.moveTo(shore, h);
  g.quadraticCurveTo(shore + 12, ground, shore + 44, ground);
  g.lineTo(w, ground);
  g.lineTo(w, h);
  g.fill();
  let eye: { x: number; y: number };
  if (beach) {
    eye = person(g, x, ground, m, run.eye, run.stand);
  } else {
    const top = ground - TOWER * m;
    for (const [bx, bw, bh] of [[0.42, 26, 9], [0.52, 20, 16], [0.84, 30, 24], [0.94, 26, 13]] as const) {
      g.fillStyle = '#8fa0b5';
      g.fillRect(w * bx, ground - bh * m, bw, bh * m);
    }
    g.strokeStyle = '#c23b32';
    g.lineWidth = 3;
    g.beginPath();
    for (const s of [-1, 1]) {
      g.moveTo(x + s * 30, ground);
      g.lineTo(x + s * 15, top - 4);
    }
    for (let i = 0; i < 8; i++) {
      const [y0, y1] = [ground - ((ground - top) * i) / 8, ground - ((ground - top) * (i + 1)) / 8];
      const [w0, w1] = [30 - (15 * i) / 8, 30 - (15 * (i + 1)) / 8];
      const s = i % 2 ? 1 : -1;
      g.moveTo(x - s * w0, y0);
      g.lineTo(x + s * w1, y1);
    }
    g.stroke();
    g.fillStyle = '#c23b32';
    g.fillRect(x - 24, top - 12, 48, 9);
    g.fillRect(x - 1.5, top - 26, 3, 16);
    const y = ground - run.eye * m;
    g.fillStyle = '#0f1014';
    g.fillRect(x - 13, y - 9, 26, 19);
    g.fillStyle = inLight(run) ? '#ffe500' : '#6b7ba5';
    g.fillRect(x - 10, y - 6, 20, 13);
    g.fillStyle = '#0f1014';
    g.beginPath();
    g.arc(x - 3, y, 3, 0, 7);
    g.fill();
    g.fillRect(x - 6, y + 2, 6, 5);
    eye = { x: x - 13, y };
  }
  // Below this line it is still night.
  const line = run.t < 0 ? -9 : ground - lightOf(run) * m;
  g.fillStyle = 'rgb(13 20 48 / 0.7)';
  g.fillRect(0, Math.max(0, line), w, h);
  if (line >= 0) {
    g.strokeStyle = '#ffe500';
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(0, line);
    g.lineTo(w, line);
    g.stroke();
    g.fillStyle = '#ffe500';
    for (let i = 0; i < 3; i++) {
      const ax = ((time * 60 + (i * w) / 3) % (w + 20)) - 10;
      g.beginPath();
      g.moveTo(ax + 9, line);
      g.lineTo(ax - 3, line - 6);
      g.lineTo(ax - 3, line + 6);
      g.fill();
    }
  }
  // The line of sight.
  g.strokeStyle = inLight(run) ? '#0f1014' : '#ffffff';
  g.lineWidth = 1.5;
  g.setLineDash([2, 6]);
  g.beginPath();
  g.moveTo(eye.x - 4, eye.y);
  g.lineTo(6, eye.y);
  g.stroke();
  g.setLineDash([]);
  const label = (text: string, lx: number, ly: number, back: string, front: string) => {
    g.font = '700 13px system-ui, sans-serif';
    g.textBaseline = 'middle';
    const tw = g.measureText(text).width;
    g.fillStyle = back;
    g.beginPath();
    g.roundRect(lx, ly - 12, tw + 16, 24, 12);
    g.fill();
    g.fillStyle = front;
    g.fillText(text, lx + 8, ly + 0.5);
  };
  const eyeText = `${small ? '目' : '目の高さ'} ${beach ? `${Math.round(run.eye * 100)}cm` : `${run.eye.toFixed(0)}m`}`;
  // Two labels that never sit on each other: the light's above its line, the eye's below its own.
  const ey = clamp(eye.y + 18, 16, h - 14);
  if (line >= 0) {
    // Clear of the face of somebody lying down.
    let ly = clamp(line - (beach && run.eye < 0.7 ? 62 : 20), 14, h - 40);
    if (Math.abs(ly - ey) < 28) ly = ey > 60 ? ey - 28 : ey + 28;
    label(small ? '光' : '日の光はここまで', 10, ly, '#ffe500', '#0f1014');
  }
  label(eyeText, 10, ey, '#0f1014', '#ffffff');
  if (inLight(run) && run.count < run.seen.length && !beach) {
    // How long this sunrise has been watched.
    g.strokeStyle = '#0f1014';
    g.lineWidth = 5;
    g.beginPath();
    g.arc(x + 32, eye.y, 10, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * clamp(run.lit / WATCH));
    g.stroke();
  }
}
