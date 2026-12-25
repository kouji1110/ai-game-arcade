/**
 * A story as a book to leaf through (src/scripts/book.ts): the sums, without the page.
 *
 * Every line is as wide as every other, and a page is a whole number of lines, so no line is ever cut by the edge of a
 * page as long as each paragraph fills whole lines. `settle` says how many empty lines go before and after each.
 */
export interface Block {
  /** Lines it takes, rounded up. */
  lines: number;
  /** A heading stays with the two lines after it. */
  heading?: boolean;
  /** Empty lines asked for on either side; none is spent on the top of a page. */
  gap?: number;
}

/** Empty lines before each block, the line each begins on, and the number of pages. */
export function settle(blocks: readonly Block[], perPage: number): { before: number[]; start: number[]; pages: number } {
  const before: number[] = [];
  const start: number[] = [];
  let at = 0;
  let owed = 0;
  for (const block of blocks) {
    const here = at % perPage;
    let skip = here === 0 ? 0 : Math.max(owed, block.gap ?? 0);
    const left = perPage - ((at + skip) % perPage);
    // The rest of the page would hold the heading and nothing of what it heads.
    if (block.heading && here !== 0 && left < block.lines + 2 && block.lines + 2 <= perPage) skip = perPage - here;
    if (here !== 0 && here + skip > perPage) skip = perPage - here;
    before.push(skip);
    start.push(at + skip);
    at += skip + block.lines;
    owed = block.gap ?? 0;
  }
  return { before, start, pages: Math.max(1, Math.ceil(at / perPage)) };
}

/** The last block (了) would have a page to itself: it is left out, and the book ends with the last words of the story. */
export const endAlone = (settled: { start: readonly number[] }, perPage: number): boolean => settled.start.length > 1 && settled.start.at(-1)! % perPage === 0;

export interface Leaf {
  /** One page fills the window, or two lie side by side. */
  two: boolean;
  font: number;
  /** One line, in whole pixels. */
  line: number;
  /** Lines on a page. */
  lines: number;
  /** The text on a page: width and height. */
  w: number;
  h: number;
}

/** How a page is set in a window of this size; `scale` is the reader's 文字 小・大. */
export function leafFor(width: number, height: number, scale: number): Leaf {
  const two = width >= 700 && width > height * 1.15;
  /** A phone on its side: every bar and margin is small. */
  const low = height < 500;
  const font = Math.round((two ? Math.min(21, Math.max(17, height / 45)) : width >= 700 ? 21 : 18) * scale);
  const line = Math.round(font * 1.85);
  // Bars above and below, and the margins of the paper.
  const h = Math.min(Math.floor((height - (low ? 150 : two ? 200 : 164)) / font), 40) * font;
  const room = two ? low ? (width - 60) / 2 - 48 : Math.min((width - 180) / 2 - 104, h * 0.86) : Math.min(width - 60, h * 0.95);
  const lines = Math.max(4, Math.floor(room / line));
  return { two, font, line, lines, w: lines * line, h };
}

/** The blocks of which something stands on `count` pages from `page` on: first and last, both included. */
export function blocksOn(blocks: readonly Block[], start: readonly number[], page: number, count: number, perPage: number): [number, number] {
  const from = page * perPage;
  const to = from + count * perPage;
  const first = start.findIndex((s, i) => s + blocks[i]!.lines > from);
  return [first, start.findLastIndex((s) => s < to)];
}

/** The first page of the pair (or the page) that lies open when so much has been read. */
export function pageAt(position: number, pages: number, two: boolean): number {
  const n = Math.min(pages - 1, Math.max(0, Math.round(position * (pages - 1))));
  return two ? n - (n % 2) : n;
}

/** How much has been read with this page open: 1 once the last one is in sight. */
export function positionOf(page: number, pages: number, two: boolean): number {
  const seen = page + (two ? 1 : 0);
  return seen >= pages - 1 ? 1 : page / (pages - 1);
}

/** How thick a pile of pages looks, in pixels; `most` is what a window has room for. */
export const pile = (pages: number, most: number): number => Math.round(most * (1 - Math.exp(-pages / 30)));

/** Digits and marks for an upright line: up to three digits stand side by side (as in the printed books), longer numbers go down one by one; a star gets a square of its own. */
export function upright(text: string): { text: string; side?: boolean }[] {
  return text.split(/([★☆]|(?<![\dA-Za-z.,:])(?:\d{1,3}|[!?]{1,2})(?![\dA-Za-z.,:]))/).flatMap((part, i) => {
    if (!part) return [];
    if (i % 2) return [{ text: part, side: true }];
    return [{ text: part.replace(/(?<![A-Za-z\d.,:])\d{4,}(?![A-Za-z\d.,:])/g, (n) => String.fromCharCode(...[...n].map((d) => d.charCodeAt(0) + 0xfee0))) }];
  });
}
