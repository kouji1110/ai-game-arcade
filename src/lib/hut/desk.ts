/** The desk of 運営の小屋 with its lamp, its coat and the open notebook, and a corner of the room for the home page. */
import { C, fill, luck } from './cut';
import { drawShelf, type Book } from './shelf';

export const PAGE = { w: 80, h: 120 } as const;
/** The left page: one line of handwriting for every line of that run's diary, as many as fit. */
export function drawWriting(lines: number): string {
  const fit = Math.min(Math.max(lines, 3), 13);
  const step = Math.min(100 / fit, 11);
  const d = Array.from({ length: fit }, (_, i) => {
    const rnd = luck(i + 31);
    const y = 12 + i * step;
    const end = 30 + rnd() * 38;
    let line = `M10 ${y.toFixed(1)}`;
    for (let x = 13; x < end + 10; x += 3.4) line += `L${x.toFixed(1)} ${(y + (rnd() - 0.5) * 4.4).toFixed(1)}`;
    return line;
  }).join('');
  return `<path d="${d}" fill="none" stroke="${C.ink}" stroke-width="1.5" stroke-linejoin="round"/>`;
}

/** 120×150. `.hut-lamp-head` nods while somebody writes. */
export const drawLamp = () =>
  fill('M24 140H72V150H20z', C.red) + `<path d="M46 142 26 84 62 40" fill="none" stroke="${C.red}" stroke-width="7" stroke-linejoin="round"/>`
  + `<g class="hut-lamp-head">${fill('M50 26 74 18 108 54 62 72z', C.red)}${fill('M70 69 106 55 104 68 84 76z', C.yellow)}</g>`;

/**
 * 240×280. One yellow coat for every run: it hangs on the chair until the next one comes, and while one is at work it
 * sits at the desk and writes. Nobody is in it. The parent shows one of the two by `data-state` (hut-coat.css).
 */
export const drawCoat = () => {
  const seams = (d: string) => `<path d="${d}" stroke="${C.ink}" stroke-width="3" fill="none"/>`;
  return fill('M112 210H128V262H112zM64 262 118 246 122 246 176 262 176 272 120 262 64 272z', C.ink)
    + `<g class="hut-coat-rest">${fill('M46 60 60 46H180L194 60V214H46z', C.wood)}${fill('M74 40 104 30 136 30 166 40 196 56 206 92 200 178 178 180 172 112 174 204 66 204 68 112 62 180 40 178 34 92 44 56z', C.yellow)}${fill('M104 30 120 40 136 30 132 26H108z', C.ink)}${seams('M68 112 66 84M172 112 174 84')}</g>`
    + `<g class="hut-coat-work">${fill('M48 128 58 116H182L192 128V214H48z', C.wood)}${fill('M80 36 102 25 138 25 158 35 200 44 262 58 268 84 206 88 183 90 182 212 58 212 57 96 44 126 62 158 40 170 8 128 22 80 44 48z', C.yellow)}${fill('M98 24 120 15 142 24 137 37 120 43 103 37z', C.ink)}${seams('M57 98 62 74M183 92 180 72')}</g>`
    + `<text x="120" y="142" text-anchor="middle" font-size="74" fill="${C.ink}">AI</text>`;
};

/** The desk, 552×300, drawn to any width. */
export const drawDesk = () => fill('M34 140H56L52 300H38zM496 140H518L514 300H500z', '#c9ad76') + fill('M18 2 536 0 552 132 0 130z', C.sand) + fill('M0 130 552 132 551 150 1 149z', '#c9ad76');

/** A corner of the room for the home page: the shelf with every notebook, the desk, the coat. */
export const CORNER = { w: 640, h: 300 } as const;
export const drawCorner = (books: readonly Book[]) => {
  const at = (x: number, y: number, scale: number, what: string) => `<g transform="translate(${x} ${y}) scale(${scale})">${what}</g>`;
  return fill(`M0 0H${CORNER.w}V${CORNER.h}H0z`, C.navy) + fill('M88 60 116 66 330 246H40z', C.lit) + fill(`M0 246H${CORNER.w}V${CORNER.h}H0z`, C.clay)
    + at(356, 36, 0.62, drawShelf(books)) + at(24, 130, 0.56, drawDesk()) + at(34, 68, 0.56, drawLamp()) + at(196, 136, 0.9, fill('M6 4 40 0 96 3 98 40 42 38 4 42z', C.cream) + seam)
    + at(70, 96, 0.68, drawCoat());
};
const seam = `<path d="M40 0 42 38M12 12 34 10M12 20 30 18M12 28 34 26" stroke="${C.shade}" stroke-width="2" fill="none"/>`;
