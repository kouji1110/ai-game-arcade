/** The two pictures of 「初日の出を、2回見る」: what the eye sees, and the same moment from the side. */
import { DIP, LIE, STAND, TOWER, WATCH, inLight, lightOf, topOf, type Run } from '../lib/hinode';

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
const shown = (run: Run): number => run.rate * run.t - DIP * (Math.sqrt(topOf(run.scene)) - Math.sqrt(run.eye));

export function drawEye(canvas: HTMLCanvasElement, run: Run, time: number): void {
  const pen = penOf(canvas);
  if (!pen) return;
  const { g, w, h } = pen;
  const beach = run.scene === 'beach';
  const low = beach ? clamp((STAND - run.eye) / (STAND - LIE)) : 0;
  const hy = h * (0.64 + low * 0.14);
  // 0.4 degrees across the picture: the sun is wider than the window.
  const px = Math.max(w, h * 1.1) / 0.4;
  const up = shown(run);
  const light = clamp(up / 0.02) * 0.75 + clamp((run.t + 5) / 12) * 0.15;
  const edges = [0, 0.34, 0.58, 0.78, 0.91];
  for (let i = 0; i < 5; i++) {
    g.fillStyle = mix(SKY[i]!, DAWN[i]!, light);
    g.fillRect(0, hy * edges[i]!, w, hy);
  }
  const sx = w * 0.5;
  let half = 0;
  if (up > 0) {
    const r = 0.2666 * px;
    const rise = up * px;
    half = Math.sqrt(Math.max(0, r * r - Math.max(0, r - rise) ** 2));
    g.save();
    g.beginPath();
    g.rect(0, 0, w, hy);
    g.clip();
    g.fillStyle = '#fff3a0';
    g.beginPath();
    g.arc(sx, hy + r - rise, r + 7, 0, 7);
    g.fill();
    g.fillStyle = '#ffe500';
    g.beginPath();
    g.arc(sx, hy + r - rise, r, 0, 7);
    g.fill();
    g.restore();
  }
  // Sea, in bands that widen towards the viewer.
  g.fillStyle = mix('#152245', '#2f6a94', light);
  g.fillRect(0, hy, w, h - hy);
  const deep = h - hy;
  const wave = mix('#22335f', '#5b97b8', light);
  for (let i = 0; i < 46; i++) {
    const f = ((i * 37) % 46) / 46;
    const y = hy + 4 + deep * f * f;
    const len = 10 + 74 * f * (1 + low * 0.7);
    const x = ((i * 197.3 + Math.sin(time * 0.5 + i) * 9 * (0.3 + f)) % (w + 120)) - 60;
    const inSun = half > 0 && Math.abs(x + len / 2 - sx) < half * (1.05 + f * 0.25);
    g.fillStyle = inSun ? '#ffe500' : wave;
    g.fillRect(x, y, len, 1.5 + 3.4 * f * (1 + low * 0.8));
  }
  // A fishing boat, for scale.
  const bx = w * 0.84;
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
  if (beach) {
    // The sand comes up close when lying down.
    const top = h * (0.97 - low * 0.09);
    g.fillStyle = mix('#3a3550', '#cfa878', light);
    g.beginPath();
    g.moveTo(0, h);
    g.lineTo(0, top + 8);
    g.quadraticCurveTo(w * 0.3, top - 6, w * 0.6, top + 4);
    g.quadraticCurveTo(w * 0.85, top + 10, w, top);
    g.lineTo(w, h);
    g.fill();
    if (low > 0.5) {
      // Own gloves on the sand.
      g.fillStyle = '#c23b32';
      for (const s of [-1, 1]) {
        g.beginPath();
        g.ellipse(sx + s * w * 0.13, h + 6, 34, 26 * low, s * 0.3, 0, 7);
        g.fill();
      }
    }
  } else {
    // The deck's window frame.
    g.fillStyle = '#0f1014';
    for (const f of [0.02, 0.98]) g.fillRect(w * f - 3, 0, 6, h);
    g.fillRect(0, h - 10, w, 10);
  }
}

function person(g: CanvasRenderingContext2D, x: number, ground: number, m: number, eye: number): { x: number; y: number } {
  const k = clamp((STAND - eye) / (STAND - LIE));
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
  return { x: x - (1.5 * k + 0.09) * m, y: ground - eye * m };
}

/** From the side: the sunlight comes in level over the sea and its lower edge sinks towards the ground. */
export function drawSide(canvas: HTMLCanvasElement, run: Run, time: number): void {
  const pen = penOf(canvas);
  if (!pen) return;
  const { g, w, h } = pen;
  const beach = run.scene === 'beach';
  const ground = h - 34;
  const m = (ground - 14) / (beach ? 1.95 : TOWER + 14);
  const x = beach ? Math.min(w * 0.74, w - 60) : w * 0.7;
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
    eye = person(g, x, ground, m, run.eye);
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
  const eyeText = beach ? `目の高さ ${Math.round(run.eye * 100)}cm` : `目の高さ ${run.eye.toFixed(0)}m`;
  // Two labels that never sit on each other: the light's above its line, the eye's below its own.
  const ey = clamp(eye.y + 18, 16, h - 14);
  if (line >= 0) {
    // Clear of the face of somebody lying down.
    let ly = clamp(line - (beach && run.eye < 0.7 ? 62 : 20), 14, h - 40);
    if (Math.abs(ly - ey) < 28) ly = ey > 60 ? ey - 28 : ey + 28;
    label('日の光は、ここまで', 10, ly, '#ffe500', '#0f1014');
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
