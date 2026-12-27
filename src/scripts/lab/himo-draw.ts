/** The pictures of 「地球をひと回りするひも」: whoever goes under the rope, seen from the front, and what stands beside it. */
import type { TALL } from '../../lib/lab/himo';
import { hiLine, type Tones } from './kit';

type C = CanvasRenderingContext2D;
/** Draws with the feet at (x, y), `u` pixels to the centimetre. `here`: goes under; else only its outline waits. */
type Guest = (c: C, t: Tones, x: number, y: number, u: number, here: boolean) => void;
const INK = '#14161b';

function shape(c: C, t: Tones, here: boolean, fill: string, trace: () => void) {
  c.beginPath();
  trace();
  c.lineJoin = c.lineCap = 'round';
  if (here) {
    c.fillStyle = fill;
    c.fill();
    c.strokeStyle = INK;
    c.lineWidth = 3;
    c.stroke();
    return;
  }
  c.setLineDash([5, 6]);
  c.strokeStyle = t.muted;
  c.lineWidth = 2;
  c.stroke();
  c.setLineDash([]);
}

export const GUEST: Readonly<Record<'ari' | 'mikan' | 'neko', Guest>> = {
  ari(c, t, x, y, u, here) {
    // Half a centimetre is a few pixels: a ring shows where it is.
    c.fillStyle = here ? t.text : t.muted;
    for (const [dx, r] of [[-0.28, 0.17], [0, 0.12], [0.27, 0.2]] as const) (c.beginPath(), c.arc(x + dx * u, y - 0.25 * u, Math.max(1.4, r * u), 0, 7), c.fill());
    c.strokeStyle = here ? t.text : t.muted;
    c.lineWidth = 2;
    c.setLineDash(here ? [] : [4, 5]);
    c.beginPath();
    c.arc(x, y - 0.3 * u, Math.max(11, u), Math.PI * 1.02, Math.PI * 1.98);
    c.stroke();
    c.setLineDash([]);
  },
  mikan(c, t, x, y, u, here) {
    shape(c, t, here, '#ff9412', () => c.ellipse(x, y - 2.7 * u, 3.3 * u, 2.7 * u, 0, 0, Math.PI * 2));
    if (here) shape(c, t, true, '#2f7d32', () => { c.moveTo(x, y - 5.4 * u); c.quadraticCurveTo(x + 1.1 * u, y - 6.5 * u, x + 2.4 * u, y - 5.7 * u); c.quadraticCurveTo(x + 1.2 * u, y - 4.7 * u, x, y - 5.4 * u); });
  },
  neko(c, t, x, y, u, here) {
    const p = (dx: number, dy: number): [number, number] => [x + dx * u, y - dy * u];
    const fur = '#8d8f99';
    // The back and the haunches behind a round head; the tail lies along the ground. All of it under fourteen centimetres.
    const body = () => { c.moveTo(...p(-10.5, 0)); c.bezierCurveTo(...p(-13.5, 4.5), ...p(-9.5, 10.5), ...p(0, 10.5)); c.bezierCurveTo(...p(9.5, 10.5), ...p(13.5, 4.5), ...p(10.5, 0)); c.closePath(); };
    const head = () => { c.moveTo(...p(-5, 9.6)); c.lineTo(...p(-5.6, 13.6)); c.lineTo(...p(-2.2, 11.5)); c.quadraticCurveTo(...p(0, 12), ...p(2.2, 11.5)); c.lineTo(...p(5.6, 13.6)); c.lineTo(...p(5, 9.6)); c.bezierCurveTo(...p(7.4, 5.6), ...p(4.4, 2.6), ...p(0, 2.6)); c.bezierCurveTo(...p(-4.4, 2.6), ...p(-7.4, 5.6), ...p(-5, 9.6)); c.closePath(); };
    if (here) {
      c.strokeStyle = INK;
      c.lineCap = 'round';
      for (const [w, f] of [[2 * u + 5, INK], [2 * u, fur]] as const) { c.beginPath(); c.moveTo(...p(9, 1.3)); c.quadraticCurveTo(...p(14, 0.6), ...p(13.2, 4.4)); c.lineWidth = w; c.strokeStyle = f; c.stroke(); }
    }
    shape(c, t, here, fur, body);
    shape(c, t, here, fur, head);
    if (!here) return;
    for (const s of [-1, 1]) shape(c, t, true, '#ffffff', () => c.ellipse(...p(s * 3.4, 1), 2 * u, 1 * u, 0, 0, Math.PI * 2));
    c.fillStyle = '#ffffff';
    for (const s of [-1, 1]) (c.beginPath(), c.ellipse(...p(s * 1.05, 5), 1.5 * u, 1.15 * u, 0, 0, 7), c.fill());
    c.fillStyle = INK;
    for (const s of [-1, 1]) (c.beginPath(), c.ellipse(...p(s * 2.7, 8), 0.5 * u, 0.85 * u, 0, 0, 7), c.fill());
    c.beginPath();
    c.moveTo(...p(-0.6, 6.4)); c.lineTo(...p(0.6, 6.4)); c.lineTo(...p(0, 5.6));
    c.fill();
    c.strokeStyle = INK;
    c.lineWidth = 2;
    c.beginPath();
    // The stripes on the brow, the mouth, the whiskers.
    for (const x0 of [-1.1, 0, 1.1]) { c.moveTo(...p(x0, 11.2)); c.lineTo(...p(x0 * 0.8, 9.8)); }
    c.moveTo(...p(-1.2, 4.6)); c.quadraticCurveTo(...p(-0.4, 4.1), ...p(0, 5.4)); c.quadraticCurveTo(...p(0.4, 4.1), ...p(1.2, 4.6));
    for (const s of [-1, 1]) { c.moveTo(...p(s * 3.4, 5.4)); c.lineTo(...p(s * 7.8, 6)); c.moveTo(...p(s * 3.4, 4.7)); c.lineTo(...p(s * 7.6, 4)); }
    c.stroke();
  },
};

/** The rope from (x0, y) to (x1, y), a yellow cord with a dark edge. */
export const cord = (c: C, t: Tones, x0: number, x1: number, y: number, width = 6) => hiLine(c, t, width, () => { c.moveTo(x0, y); c.lineTo(x1, y); });

/** What stands on the ground at (x, y), `high` pixels tall. */
export function stand(c: C, t: Tones, id: (typeof TALL)[number]['id'], x: number, y: number, high: number) {
  c.fillStyle = t.text;
  c.beginPath();
  if (id === 'neko') {
    const u = high / 25;
    // One outline: pieces laid over each other cut holes into the ears.
    const at = (dx: number, dy: number) => [x + dx * u, y - dy * u] as const;
    c.moveTo(...at(-8, 0)); c.quadraticCurveTo(...at(-9.5, 9), ...at(-4.5, 13)); c.quadraticCurveTo(...at(-8, 17), ...at(-6.5, 25));
    c.lineTo(...at(-2.5, 21.5)); c.lineTo(...at(2.5, 21.5)); c.lineTo(...at(6.5, 25));
    c.quadraticCurveTo(...at(8, 17), ...at(4.5, 13)); c.quadraticCurveTo(...at(9.5, 9), ...at(8, 0)); c.closePath();
  } else if (id === 'hito') {
    c.arc(x, y - high * 0.91, high * 0.09, 0, 7);
    c.roundRect(x - high * 0.13, y - high * 0.8, high * 0.26, high * 0.8, high * 0.1);
  } else if (id === 'ie') {
    const w = high * 1.05;
    c.rect(x - w / 2, y - high * 0.68, w, high * 0.68);
    c.moveTo(x - w * 0.62, y - high * 0.66); c.lineTo(x, y - high); c.lineTo(x + w * 0.62, y - high * 0.66);
  } else if (id === 'biru') c.rect(x - high * 0.15, y - high, high * 0.3, high);
  else {
    const at = (dx: number, dy: number) => c.lineTo(x + dx * high, y - dy * high);
    c.moveTo(x - high * 0.15, y);
    at(-0.055, 0.42); at(-0.02, 0.75); at(0, 1); at(0.02, 0.75); at(0.055, 0.42); at(0.15, 0); at(0.09, 0); at(0, 0.2); at(-0.09, 0);
  }
  c.fill();
  c.fillStyle = t.bg;
  if (id === 'biru') for (let f = 1; f < 30; f += 1) c.fillRect(x - high * 0.115, y - (high * (f + 0.55)) / 30.5, high * 0.23, Math.max(0.8, high / 70));
  if (id === 'ie') for (const [dx, dy] of [[-0.3, 0.56], [0.12, 0.56], [-0.3, 0.26], [0.12, 0.26]] as const) c.fillRect(x + dx * high, y - dy * high, high * 0.19, high * 0.14);
}
