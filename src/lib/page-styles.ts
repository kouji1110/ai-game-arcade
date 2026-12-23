/**
 * The styles of the next page, when a link is followed inside the site (Astro's <ClientRouter />).
 *
 * Every page sends global.css and one sheet of its own. The router keeps the sheets that both pages
 * have and puts the others at the end of <head>, so after a few pages they could stand in another
 * order than on a page opened by itself, and a rule would win that should lose. Here the new sheets
 * are fetched before the change without taking part yet (`media="print"`), each at its own place, and
 * switched on in the same moment the page changes: no wrong order, and no page without its styles.
 */
const SHEET = 'link[rel="stylesheet"],style';
const WAITING = 'data-next-page';
/** A slow sheet does not hold the page back longer than this. */
const PATIENCE = 4000;

const key = (el: Element): string => el.getAttribute('href') ?? el.textContent ?? '';
const sheets = (doc: Document): Element[] => [...doc.head.querySelectorAll(SHEET)];

/** Puts what `next` has and this page lacks into <head>, in the order of `next`. */
function place(next: Document): Promise<unknown>[] {
  const mine = sheets(document);
  const loading: Promise<unknown>[] = [];
  let last: Element | null = null;
  for (const el of sheets(next)) {
    const k = key(el);
    let here = mine.find((m) => key(m) === k && (!last || last.compareDocumentPosition(m) & Node.DOCUMENT_POSITION_FOLLOWING));
    if (!here) {
      here = document.importNode(el, true);
      here.setAttribute(WAITING, el.getAttribute('media') ?? '');
      here.setAttribute('media', 'print');
      if (here.localName === 'link') {
        const link = here;
        loading.push(new Promise((done) => ['load', 'error'].forEach((type) => link.addEventListener(type, done, { once: true }))));
      }
      if (last) last.after(here);
      else if (mine[0]) mine[0].before(here);
      else document.head.append(here);
    }
    last = here;
  }
  return loading;
}

export function keepStyleOrder(): void {
  // The dev server puts styles in and out by itself.
  if (import.meta.env.DEV) return;
  document.addEventListener('astro:before-preparation', (event) => {
    const load = event.loader;
    event.loader = async () => {
      await load();
      // Left over from a change that was given up.
      document.head.querySelectorAll(`[${WAITING}]`).forEach((el) => el.remove());
      const loading = event.defaultPrevented ? [] : place(event.newDocument);
      if (loading.length) await Promise.race([Promise.all(loading), new Promise((done) => setTimeout(done, PATIENCE))]);
    };
  });
  document.addEventListener('astro:before-swap', (event) => {
    const wanted = new Set(sheets(event.newDocument).map(key));
    const seen = new Set<string>();
    for (const el of document.head.querySelectorAll(`[${WAITING}]`)) {
      const media = el.getAttribute(WAITING);
      if (media) el.setAttribute('media', media);
      else el.removeAttribute('media');
      el.removeAttribute(WAITING);
    }
    // The same sheet twice (it stood in another order here): the last one stays.
    for (const el of sheets(document).reverse()) {
      if (seen.has(key(el)) || !wanted.has(key(el))) el.remove();
      seen.add(key(el));
    }
  });
}
