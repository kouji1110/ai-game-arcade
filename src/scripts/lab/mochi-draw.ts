/**
 * The picture of 「のびるもちの上を歩くカメ」: the whole mochi always fills the width, so the longer it gets the further away
 * one stands and the smaller the tortoise is. Close by (the round window) he stays as large as ever and the mochi runs away
 * from him on both sides. Under it, how much of the way is behind him.
 */
import { START, lengthAt, shareAt, size } from '../../lib/lab/nobiru-mochi';
import { bucho } from '../enikki/lines';
import { font, hiLine, type Tones } from './kit';

type C = CanvasRenderingContext2D;
const INK = '#14161b';

/** 部長 walking to the right, `wide` pixels from nose to tail, his feet on (x, y). */
function turtle(c: C, t: Tones, x: number, y: number, wide: number) {
  const k = wide / 196;
  c.save();
  c.translate(x, y);
  c.scale(-k, k);
  c.translate(8, 0);
  bucho(c, { ink: t.text });
  c.restore();
}

/** A white mochi from x0 to x1 with its top on y, a little thinner in the middle the more it has been pulled. */
function mochi(c: C, x0: number, x1: number, y: number, thick: number, pulled: number) {
  const waist = thick * 0.18 * Math.min(1, pulled);
  const mid = (x0 + x1) / 2;
  c.beginPath();
  c.moveTo(x0 + thick / 2, y);
  c.quadraticCurveTo(mid, y + waist, x1 - thick / 2, y);
  c.arc(x1 - thick / 2, y + thick / 2, thick / 2, -Math.PI / 2, Math.PI / 2);
  c.quadraticCurveTo(mid, y + thick - waist, x0 + thick / 2, y + thick);
  c.arc(x0 + thick / 2, y + thick / 2, thick / 2, Math.PI / 2, (Math.PI * 3) / 2);
  c.fillStyle = '#fffdf6';
  c.fill();
  c.strokeStyle = INK;
  c.lineWidth = 3;
  c.stroke();
}

/** The window on his feet: flecks in the mochi move away from him, new ones coming up between them. */
function closeBy(c: C, t: Tones, x: number, y: number, w: number, h: number, length: number) {
  c.save();
  c.beginPath();
  c.roundRect(x, y, w, h, 12);
  c.fillStyle = t.surface;
  c.fill();
  c.clip();
  const ground = y + h * 0.68;
  c.fillStyle = '#fffdf6';
  c.fillRect(x, ground, w, h);
  c.fillStyle = INK;
  c.fillRect(x, ground - 1.5, w, 3);
  const mid = x + w / 2;
  const grown = Math.log2(length / START);
  const phase = grown - Math.floor(grown);
  const gap = 26 * 2 ** phase;
  for (let i = -Math.ceil(w / gap); i <= Math.ceil(w / gap); i++) {
    c.globalAlpha = i % 2 ? phase : 1;
    c.beginPath();
    c.arc(mid + i * gap, ground + (y + h - ground) / 2, 3.5, 0, Math.PI * 2);
    c.fill();
  }
  c.globalAlpha = 1;
  turtle(c, t, mid, ground - 1, Math.min(w * 0.55, h * 0.95));
  c.restore();
  c.beginPath();
  c.roundRect(x, y, w, h, 12);
  c.strokeStyle = t.text;
  c.lineWidth = 2.5;
  c.stroke();
  c.textAlign = 'left';
  c.textBaseline = 'alphabetic';
  c.font = font(13);
  c.fillStyle = t.muted;
  c.fillText('足もと', x + 10, y + 20);
}

/**
 * Draws the moment `time` between `top` and `h`. `walking` false: only what the question tells (no window, no share).
 */
export function mochiScene(c: C, t: Tones, w: number, h: number, top: number, time: number, grow: number, walking: boolean) {
  const length = lengthAt(time, grow);
  const share = shareAt(time, grow);
  const pad = 14;
  const wide = w - pad * 2;
  const room = h - top;
  const thick = Math.max(14, Math.min(24, room * 0.08));
  // Walking, the two rows of words and the bar stay clear of each other under it, however low the picture.
  const line = walking ? Math.min(top + room * 0.57, h - 90 - thick) : top + room * 0.62;
  if (walking) {
    const tall = Math.min(110, line - top - 44);
    const box = Math.min(wide, 280);
    closeBy(c, t, (w - box) / 2, top + 4, box, tall, length);
  }

  // The whole of it, and at its right end the goal.
  mochi(c, pad, pad + wide, line, thick, Math.log10(length / START) / 1.5);
  c.strokeStyle = t.text;
  c.lineWidth = 3;
  c.beginPath();
  c.moveTo(pad + wide - 2, line);
  c.lineTo(pad + wide - 2, line - 34);
  c.stroke();
  c.fillStyle = t.hi;
  c.beginPath();
  c.moveTo(pad + wide - 3, line - 34);
  c.lineTo(pad + wide - 25, line - 26);
  c.lineTo(pad + wide - 3, line - 18);
  c.closePath();
  c.fill();
  c.lineWidth = 2;
  c.stroke();

  // As large as he really is beside the mochi, until that is too small to be seen at all.
  const body = Math.max(20, Math.min(wide * 0.3, (wide * 2.6) / length));
  const at = pad + wide * share;
  const x = Math.max(body / 2 + 2, Math.min(w - body / 2 - 2, at));
  turtle(c, t, x, line + 1, body);
  if (body < 34) {
    // A mark over him, for when he is a speck.
    const y = line - body * 0.6 - 8;
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x - 8, y - 12);
    c.lineTo(x + 8, y - 12);
    c.closePath();
    c.fillStyle = t.hi;
    c.fill();
    c.strokeStyle = t.text;
    c.lineWidth = 2;
    c.stroke();
  }

  // How long it was at the start, at the same scale: it shrinks as one stands further off.
  const first = (wide * START) / length;
  const under = line + thick + 12;
  c.fillStyle = t.text;
  c.fillRect(pad, under - 5, 2, 10);
  c.fillRect(pad + Math.max(2, first) - 2, under - 5, 2, 10);
  c.fillRect(pad, under - 1, Math.max(2, first), 2);
  c.textBaseline = 'alphabetic';
  c.font = font(13);
  c.textAlign = 'left';
  c.fillStyle = t.muted;
  const words = `はじめの${START}cm`;
  c.fillText(words, pad, under + 20);
  if (!walking) {
    c.textAlign = 'right';
    c.fillText(`右の端まで${START}cm`, pad + wide, under + 20);
    return;
  }
  c.textAlign = 'right';
  c.fillStyle = t.text;
  c.font = font(15);
  c.fillText(`もち ${size(length)}`, pad + wide, under + 20);

  const bar = h - 24;
  c.textAlign = 'left';
  c.font = font(14);
  c.fillText(share >= 1 ? '右の端に着いた' : `あと${Math.ceil((1 - share) * 100)}%`, pad, bar - 8);
  c.textAlign = 'right';
  c.fillText(`${Math.floor(share * 100)}%まで来た`, pad + wide, bar - 8);
  c.fillStyle = t.soft;
  c.beginPath();
  c.roundRect(pad, bar, wide, 16, 8);
  c.fill();
  if (share > 0) hiLine(c, t, 10, () => { c.moveTo(pad + 8, bar + 8); c.lineTo(pad + 8 + (wide - 16) * share, bar + 8); });
}
