/**
 * Where the diary lies: this browser, one key. With `?at=2026-12-25T09:00` the clock is set and another diary is
 * used, for trying other days; it is gone when the tab closes.
 */
import { parseBook, trim, picsIn, type Book } from '../../lib/enikki';
import { ENIKKI_KEY } from '../../lib/storage-keys';

const asked = () => /^\d{4}-\d\d-\d\dT\d\d:\d\d$/.exec(new URLSearchParams(location.search).get('at') ?? '')?.[0];
export const nowMs = (): number => {
  const at = asked();
  return at ? Date.parse(`${at}:00+09:00`) : Date.now();
};
/** For links that have to stay on the same day. */
export const atQuery = (): string => (asked() ? `?at=${asked()}` : '');

const shelf = (): Storage => (asked() ? sessionStorage : localStorage);

/** null: this browser keeps nothing (a private window, or it is full of other things). */
export function readBook(): Book | null {
  try {
    const s = shelf();
    const book = parseBook(s.getItem(ENIKKI_KEY));
    s.setItem(`${ENIKKI_KEY}-ok`, '1');
    s.removeItem(`${ENIKKI_KEY}-ok`);
    return book;
  } catch {
    return null;
  }
}
/** Keeps the book, letting go of old pictures while there is no room for it. */
export function keepBook(book: Book): boolean {
  let b = trim(book);
  for (;;) {
    try {
      shelf().setItem(ENIKKI_KEY, JSON.stringify(b));
      return true;
    } catch {
      const n = picsIn(b);
      if (n < 2) return false;
      b = trim(b, Math.floor(n * 0.7));
    }
  }
}
