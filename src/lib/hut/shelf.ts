/** The shelf of 運営の小屋: one notebook a run. */
import { C, fill, luck, poly, roomFor, sheet, turn } from './cut';

export interface Book {
  /** Days since the first run. The books of one day are a set: one colour, one height. */
  day: number;
}
export const SHELF = { w: 420, h: 250 } as const;
const BACKS = [C.red, C.cream, C.leaf, C.blue, C.clay, C.sand] as const;
export const BACKS_COUNT = BACKS.length;
/** The colour of the notebooks of one day. */
export const backOf = (day: number) => BACKS[day % BACKS.length]!;

/** Where every notebook stands. The newest is not among them: it lies open on the desk. */
export function standBooks(books: readonly Book[]) {
  const standing = books.slice(0, -1);
  const cap = roomFor(standing.length, [300, 450, 700, 1000, 1500, 2200], 6);
  const rows = cap <= 450 ? 3 : cap <= 1000 ? 4 : 5;
  const inner = SHELF.w - 24;
  const high = (SHELF.h - 12) / rows;
  const per = Math.ceil(cap / rows);
  const w = inner / per;
  return {
    rows, high, w,
    books: standing.map((b, i) => {
      const row = Math.floor(i / per);
      const tall = (high - 12) * (0.72 + luck(b.day + 7)() * 0.22 + luck(i + 1)() * 0.03);
      return { ...b, x: 12 + (i % per) * w, y: 6 + (row + 1) * high - 6 - tall, h: tall };
    }),
  };
}

export function drawShelf(books: readonly Book[]): string {
  const { rows, high, w, books: standing } = standBooks(books);
  const back = new Map<string, string>();
  const band: string[] = [];
  standing.forEach((b, i) => {
    const colour = backOf(b.day);
    const wide = Math.max(w - (w > 2 ? 0.7 : 0.35), 0.6);
    back.set(colour, (back.get(colour) ?? '') + `M${b.x.toFixed(1)} ${b.y.toFixed(1)}h${wide.toFixed(1)}v${b.h.toFixed(1)}h-${wide.toFixed(1)}z`);
    // The first book of a day has a label.
    if (b.day !== standing[i - 1]?.day) band.push(`M${b.x.toFixed(1)} ${(b.y + b.h * 0.2).toFixed(1)}h${wide.toFixed(1)}v${(b.h * 0.26).toFixed(1)}h-${wide.toFixed(1)}z`);
  });
  const rnd = luck(3);
  const boards = Array.from({ length: rows + 1 }, (_, r) => sheet(2, 1 + r * high, SHELF.w - 4, 7, 1.2, rnd)).join('');
  // The last one leans on the others, as the last one always does.
  const last = standing.at(-1);
  const lean = last && last.x + w * 5 < SHELF.w - 34
    ? fill(poly(turn([[last.x + w, last.y], [last.x + w * 2.6, last.y], [last.x + w * 2.6, last.y + last.h], [last.x + w, last.y + last.h]], last.x + w * 2.6, last.y + last.h, -9)), C.shade)
    : '';
  return fill(sheet(4, 4, SHELF.w - 8, SHELF.h - 6), C.deep)
    + [...back].map(([colour, d]) => fill(d, colour)).join('') + fill(band.join(''), C.ink)
    + lean + fill(boards, C.wood) + fill(sheet(0, 0, 8, SHELF.h, 1.5, rnd) + sheet(SHELF.w - 8, 0, 8, SHELF.h, 1.5, rnd), C.wood);
}

/** The notebooks of one day, standing side by side; the board under them belongs to the page. `day` counts from the first. */
export const DAY_BOOKS = { h: 34, wide: (runs: number) => runs * 4 + 1 } as const;
export function drawDay(day: number, runs: number): string {
  const books = Array.from({ length: runs }, (_, i) => {
    const h = 27 + luck(day + 7)() * 4 + luck(i + 1)() * 2;
    return `M${(i * 4 + 0.5).toFixed(1)} ${(DAY_BOOKS.h - h).toFixed(1)}h3.4v${h.toFixed(1)}h-3.4z`;
  }).join('');
  // The first of the day has a label, as in the room.
  return fill(books, backOf(day)) + fill('M.5 12h3.4v9H.5z', C.ink);
}
