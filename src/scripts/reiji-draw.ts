/** The strips of 0時ちょうどに、サビ: each runs from the press at the left to the line where the clock turns, and a little over it. */
import { loud, type Kind } from '../lib/reiji';

const CREAM = '#fff3dc';
const INK = '#231a3b';
const LIT = '#ffe100';
const DIM = 'rgba(255,243,220,.46)';

/** `way` 0–1: how far it has come. `line` is where the year turns, in px. */
export function drawStrip(c: CanvasRenderingContext2D, w: number, h: number, line: number, kind: Kind, seed: number, way: number, on: boolean, t: number): void {
  c.clearRect(0, 0, w, h);
  const mid = h / 2;
  const here = way * line;
  const ink = (x: number) => (way >= 1 ? (x >= line ? CREAM : INK) : x >= line ? INK : on && x <= here ? LIT : DIM);
  if (kind === 'uta') {
    for (let x = 1; x < w; x += 6) {
      const alive = way >= 1 && x >= line ? 0.75 + 0.25 * Math.sin(t * 9 + x) : 1;
      const tall = Math.max(4, loud('uta', seed, x / line) * h * alive);
      c.fillStyle = ink(x);
      c.fillRect(x, mid - tall / 2, 4, tall);
    }
  } else if (kind === 'eiga') {
    const wide = h * 1.05;
    for (let x = line - Math.ceil(line / wide) * wide; x < w; x += wide) {
      c.fillStyle = ink(Math.max(0, x + 1));
      c.fillRect(x + 1, 2, wide - 2, h - 4);
      c.fillStyle = way >= 1 || x + 1 >= line ? '#ff7a45' : INK;
      for (let i = 0; i < 5; i += 1) for (const y of [5, h - 10]) c.fillRect(x + (i + 0.35) * (wide / 5), y, wide / 9, 5);
      c.fillRect(x + 5, 14, wide - 10, h - 28);
      // In the frame somebody walks towards the line; there the two meet.
      const step = Math.round((x - line) / wide);
      const a = ink(Math.max(0, x + 1));
      c.fillStyle = a;
      const gap = step >= 0 ? 4 : Math.min(wide * 0.3, 4 - step * 3);
      for (const e of [-1, 1]) {
        c.beginPath();
        c.arc(x + wide / 2 + e * gap, mid - 3, 4, 0, 7);
        c.fill();
        c.fillRect(x + wide / 2 + e * gap - 3.5, mid + 1, 7, h / 2 - 15);
      }
    }
  } else if (kind === 'soba') {
    // Noodles: what has been eaten is gone.
    c.lineWidth = 4;
    c.lineCap = 'round';
    for (let i = 0; i < 4; i += 1) {
      const from = on ? here : 0;
      if (from >= line - 3) break;
      c.beginPath();
      for (let x = from + 3; x <= line - 2; x += 4) {
        const y = mid + (i - 1.5) * (h / 5) + Math.sin(x / 11 + i * 0.6 + (on ? t * 3 : 0)) * h * 0.07;
        if (x === from + 3) c.moveTo(x, y);
        else c.lineTo(x, y);
      }
      c.strokeStyle = on ? LIT : DIM;
      c.stroke();
    }
    c.lineWidth = 5;
    c.strokeStyle = way >= 1 ? CREAM : INK;
    for (const e of [-1, 1]) {
      c.beginPath();
      c.moveTo(line + 5, mid + e * (way >= 1 ? 2 : 7));
      c.lineTo(Math.min(w - 5, line + 92), mid + e * 12);
      c.stroke();
    }
  } else if (kind === 'gohan') {
    // Grains of rice, two and two; at the line the bowl, heaped and steaming when it is time.
    const step = 15;
    for (let i = 0; i * step < line - 14; i += 1) {
      const x = line - 14 - i * step;
      for (const e of [-1, 1]) {
        c.fillStyle = ink(x);
        c.beginPath();
        c.ellipse(x + e * 2, mid + e * h * 0.19, 6.5, 3.6, ((i * 5 + e) % 7) * 0.45, 0, 7);
        c.fill();
      }
    }
    const [x, full] = [line + 40, way >= 1];
    c.fillStyle = full ? '#fff' : INK;
    c.beginPath();
    c.ellipse(x, h * 0.56, 24, full ? h * 0.24 : 2, 0, Math.PI, 0);
    c.fill();
    c.fillStyle = full ? '#ff7a45' : INK;
    c.beginPath();
    c.moveTo(x - 29, h * 0.56);
    c.quadraticCurveTo(x - 24, h - 4, x - 10, h - 3);
    c.lineTo(x + 10, h - 3);
    c.quadraticCurveTo(x + 24, h - 4, x + 29, h * 0.56);
    c.fill();
    if (full) {
      c.strokeStyle = CREAM;
      c.lineWidth = 2.5;
      c.lineCap = 'round';
      for (const e of [-1, 0, 1]) {
        c.beginPath();
        c.moveTo(x + e * 12, h * 0.27);
        c.quadraticCurveTo(x + e * 12 + Math.sin(t * 3 + e) * 7, h * 0.15, x + e * 12, 2);
        c.stroke();
      }
    }
  } else {
    const step = 17;
    const last = Math.floor((line - 12) / step);
    for (let i = 0; i <= last; i += 1) {
      const x = line - 12 - (last - i) * step;
      c.fillStyle = ink(x);
      c.beginPath();
      c.ellipse(x, mid + (i % 2 ? 9 : -9), 7, 4, 0, 0, 7);
      c.fill();
    }
    // The door at the end, open when one is there.
    const d = way >= 1 ? CREAM : INK;
    c.fillStyle = d;
    c.beginPath();
    c.moveTo(line + 6, h * 0.42);
    c.lineTo(line + 40, 3);
    c.lineTo(line + 74, h * 0.42);
    c.closePath();
    c.fill();
    c.fillRect(line + 14, h * 0.4, 52, h * 0.6 - 2);
    c.fillStyle = way >= 1 ? LIT : '#ff7a45';
    c.fillRect(line + 32, h * 0.55, 16, h * 0.45 - 2);
  }
  if (on && way < 1) {
    c.fillStyle = '#fff';
    c.fillRect(here - 1.5, 0, 3, h);
  }
}
