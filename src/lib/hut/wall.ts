/** The letters and the framed town of 運営の小屋. */
import { C, fill, luck, poly, roomFor, sheet, turn, type Point } from './cut';

export const POST = { w: 170, h: 130 } as const;
/** The letters stand in a box, the newest sixty: from visitors with a red seal, from the reviewing AI blue. */
export function drawLetters(from: readonly ('visitor' | 'review')[]): string {
  const shown = from.slice(0, 60);
  const per = Math.max(6, Math.ceil(shown.length / 2));
  const letters = shown.map((f, i) => {
    const row = Math.floor(i / per);
    const rnd = luck(i + 41);
    const x = 14 + ((i % per) / per) * 100 + rnd() * 6;
    const y = 14 + row * 24 + rnd() * 12;
    const deg = (rnd() - 0.5) * 26;
    const at = (p: Point[]) => poly(turn(p, x + 24, y + 40, deg));
    return fill(at([[x, y], [x + 50, y], [x + 50, y + 62], [x, y + 62]]), f === 'visitor' ? C.cream : C.blue)
      + `<path d="${at([[x, y], [x + 25, y + 20], [x + 50, y]]).slice(0, -1)}" fill="none" stroke="${f === 'visitor' ? '#c9b48a' : '#5f8fae'}" stroke-width="2"/>`
      + (f === 'visitor' ? fill(at([[x + 20, y + 13], [x + 30, y + 13], [x + 30, y + 23], [x + 20, y + 23]]), C.red) : '');
  });
  const rnd = luck(8);
  return letters.join('') + fill(sheet(4, 70, 162, 56, 3, rnd), C.red) + fill(sheet(50, 84, 70, 9, 1, rnd), '#8e2719');
}

export const FRAME = { w: 200, h: 140 } as const;
/** One house a work, on both sides of the river. */
export function drawTown(works: number): string {
  const [w, h] = [FRAME.w - 28, FRAME.h - 28];
  const cap = roomFor(works, [220, 320, 480, 720, 1000], 4);
  const s = Math.sqrt((w * h * 0.8) / cap);
  const cols = Math.floor(w / s);
  const colours = [C.red, C.navy, C.green, C.wood];
  const d = ['', '', '', ''];
  let [i, k] = [0, 0];
  for (; i < works && k < cols * 80; k++) {
    const [x, y] = [14 + (k % cols) * s, 14 + Math.floor(k / cols) * s];
    // The river runs from the upper right to the lower left.
    if (Math.abs(x + s / 2 + (y - 14) * 0.7 - 142) < s * 0.95) continue;
    const c = Math.floor(luck(i + 71)() * 4);
    d[c] += `M${(x + s * 0.16).toFixed(1)} ${(y + s * 0.92).toFixed(1)}v-${(s * 0.42).toFixed(1)}l${(s * 0.34).toFixed(1)}-${(s * 0.36).toFixed(1)} ${(s * 0.34).toFixed(1)} ${(s * 0.36).toFixed(1)}v${(s * 0.42).toFixed(1)}z`;
    i++;
  }
  const rnd = luck(2);
  return fill(sheet(0, 0, FRAME.w, FRAME.h, 1.5, rnd), C.wood) + fill(sheet(10, 10, FRAME.w - 20, FRAME.h - 20, 1, rnd), C.cream)
    + `<path d="M144 12L64 128" stroke="${C.blue}" stroke-width="${(s * 1.1).toFixed(1)}"/>` + d.map((p, c) => fill(p, colours[c]!)).join('');
}
