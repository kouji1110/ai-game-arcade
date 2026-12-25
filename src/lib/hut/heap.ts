/** /log/mistakes/ from close by: the sheets of the drawer (drawer.ts) as a wide mound, one sheet a mistake. */
import { C, luck } from './cut';

export interface Mound { w: number; h: number; slips: { x: number; y: number; r: number }[] }

/** `count` sheets in a mound `w` wide and `h` high, from the back to the front, each as large as there is room for. */
export function moundOf(count: number, w: number, h: number, seed = 0, largest = 26): Mound {
  for (let r = largest; ; r *= 0.96) {
    const slips: Mound['slips'] = [];
    const top = h - r * 1.6;
    for (let row = 0; row * r * 0.9 <= top && slips.length < count; row++) {
      const up = row * r * 0.9;
      const half = (w / 2 - r) * Math.sqrt(1 - (up / (top * 1.06)) ** 2);
      const fit = Math.max(1, Math.round((half * 2) / (r * 1.3)));
      const here = Math.min(fit, count - slips.length);
      for (let i = 0; i < here; i++) {
        const rnd = luck(seed + slips.length * 7 + 11);
        slips.push({ x: w / 2 - half + ((i + 0.5) / here) * half * 2 + (rnd() - 0.5) * r * 0.7, y: h - r * 0.4 - up + (rnd() - 0.5) * r * 0.4, r: r * (0.88 + rnd() * 0.3) });
      }
    }
    if (slips.length === count || r < 0.5) return { w, h, slips: slips.toReversed() };
  }
}

/** The three papers every mound on the page is made of. */
export const slipPapers = () =>
  [C.cream, '#ffffff', C.sand].map((t, i) => `<g id="mt-x${i}"><path d="M-8.6-6.8 8.6-6.1 8.3 6.8-8.6 6.8z" fill="${t}" stroke="#bda57a"/><path d="M-2.6-2.6 2.6 2.6M2.6-2.6-2.6 2.6" stroke="${C.red}" stroke-width="2"/></g>`).join('');

export const drawMound = (mound: Mound, seed = 0): string =>
  mound.slips
    .map((s, i) => {
      const rnd = luck(seed + i + 77);
      return `<use href="#mt-x${Math.floor(rnd() * 3)}" transform="translate(${s.x.toFixed(1)} ${s.y.toFixed(1)})rotate(${Math.round((rnd() - 0.5) * 110)})scale(${(s.r / 10).toFixed(2)})"/>`;
    })
    .join('');
