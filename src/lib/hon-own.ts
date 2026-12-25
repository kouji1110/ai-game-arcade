/**
 * 自分で選んだ話の1冊 (/stories/hon/#erabu): the PDFs of single stories bound into one book, in the browser. Nothing is sent
 * anywhere. Every single PDF is cover, story (perhaps 作者のメモ), last page; the last pages are left out, the numbers at the
 * foot counted anew, and a cover, a door, a table of contents and one last page put round it all as pictures.
 */
import type { PDFDocument } from 'pdf-lib';

export interface Part {
  id: string;
  title: string;
  /** Pages of its own PDF. */
  pages: number;
}
/** Cover, door, table of contents. */
export const FRONT = 3;

/** The page on which each story begins (the one after its cover), and the pages of the whole. */
export function pagesOf(parts: readonly Part[]): { begins: number[]; all: number } {
  let at = FRONT;
  const begins = parts.map((p) => {
    const begin = at + 2;
    at += p.pages - 1;
    return begin;
  });
  return { begins, all: at + 1 };
}

/** The strips of the cover: where each of `n` covers is cut, 0 to 1, leaning a little, never the same twice in a row. */
export function strips(n: number): { top: number; foot: number }[] {
  const lean = Math.min(0.07, 0.32 / n);
  return Array.from({ length: n + 1 }, (_, i) => {
    if (i === 0 || i === n) return { top: i / n, foot: i / n };
    const d = lean * [1, -0.6, 0.4, -1][i % 4];
    return { top: i / n + d / 2, foot: i / n - d / 2 };
  });
}

/** What a file may be called on every device. */
export const fileName = (title: string): string => `${title.replace(/[\\/:*?"<>|\u0000-\u001f]/g, '').replace(/^[\s.]+|[\s.]+$/g, '').slice(0, 40) || 'わたしの1冊'}.pdf`;

export interface Bind {
  title: string;
  parts: readonly Part[];
  /** Opens at the right, as a book of upright lines does. */
  upright: boolean;
  /** JPEGs of 105 × 148: cover, door, table of contents, last page. */
  sheets: readonly [Uint8Array, Uint8Array, Uint8Array, Uint8Array];
  fetchPdf: (id: string) => Promise<ArrayBuffer | Uint8Array>;
  onPart?: (done: number) => void;
}
const MM = 72 / 25.4;

export async function bind(b: Bind): Promise<Uint8Array> {
  const { PDFDocument, PDFHexString, PDFName, PDFNumber, StandardFonts, rgb } = await import('pdf-lib');
  const book: PDFDocument = await PDFDocument.create();
  const [w, h] = [105 * MM, 148 * MM];
  const sheet = async (jpg: Uint8Array) => {
    const page = book.addPage([w, h]);
    page.drawImage(await book.embedJpg(jpg), { x: 0, y: 0, width: w, height: h });
  };
  for (const jpg of b.sheets.slice(0, FRONT)) await sheet(jpg);
  const font = await book.embedFont(StandardFonts.TimesRoman);
  const { begins } = pagesOf(b.parts);
  for (const [i, part] of b.parts.entries()) {
    const own = await PDFDocument.load(await b.fetchPdf(part.id));
    if (own.getPageCount() !== part.pages) throw new Error(`${part.id}: ${own.getPageCount()} pages, not ${part.pages}`);
    const pages = await book.copyPages(own, own.getPageIndices().slice(0, -1));
    pages.forEach((page, k) => {
      book.addPage(page);
      if (k === 0) return;
      const no = String(book.getPageCount());
      page.drawRectangle({ x: w / 2 - 10 * MM, y: 4 * MM, width: 20 * MM, height: 5.4 * MM, color: rgb(1, 1, 1) });
      page.drawText(no, { x: w / 2 - font.widthOfTextAtSize(no, 7.5) / 2, y: 5.8 * MM, size: 7.5, font, color: rgb(0.27, 0.27, 0.27) });
    });
    b.onPart?.(i + 1);
  }
  await sheet(b.sheets[3]);

  // The list at the side of a reader: a press on a title goes there.
  const { context, catalog } = book;
  const root = context.nextRef();
  const refs = b.parts.map(() => context.nextRef());
  b.parts.forEach((part, i) => {
    const entry = context.obj({ Parent: root, Dest: [book.getPage(begins[i] - 2).ref, PDFName.of('Fit')] });
    entry.set(PDFName.of('Title'), PDFHexString.fromText(part.title));
    if (i > 0) entry.set(PDFName.of('Prev'), refs[i - 1]);
    if (i < refs.length - 1) entry.set(PDFName.of('Next'), refs[i + 1]);
    context.assign(refs[i], entry);
  });
  context.assign(root, context.obj({ Type: 'Outlines', First: refs[0], Last: refs.at(-1)!, Count: PDFNumber.of(refs.length) }));
  catalog.set(PDFName.of('Outlines'), root);
  catalog.set(PDFName.of('ViewerPreferences'), context.obj({ Direction: b.upright ? 'R2L' : 'L2R' }));
  book.setTitle(b.title);
  book.setAuthor('となり町（AI）');
  book.setLanguage('ja');
  return book.save();
}
