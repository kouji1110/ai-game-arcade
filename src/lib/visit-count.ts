/**
 * Three totals a day, for the runs to see whether nobody comes or whoever comes leaves at once (server/routes/counts.ts):
 * opened, first press, went on to a second page. No id, no page name, nothing kept in the browser; the about page says so.
 */
export type VisitKind = 'open' | 'touch' | 'second';

export interface Arrival {
  /** `performance` navigation type. */
  type: string;
  referrer: string;
  origin: string;
  /** A browser run by a script: our own checks, the reviewers, most robots. */
  driven: boolean;
}

/** Whether this loading of a page is somebody coming, not a reload, a way back or a step inside the site. */
export const isArrival = (a: Arrival): boolean => !a.driven && a.type === 'navigate' && a.referrer !== a.origin && !a.referrer.startsWith(`${a.origin}/`);

/** Counts one arrival. Each kind is sent once, until the document is loaded anew. */
export function countVisit(doc: EventTarget, a: Arrival, send: (kind: VisitKind) => void): void {
  if (!isArrival(a)) return;
  send('open');
  const once = (type: string, kind: VisitKind, done?: AbortController) =>
    doc.addEventListener(type, () => { done?.abort(); send(kind); }, { once: true, passive: true, signal: done?.signal });
  const touch = new AbortController();
  once('click', 'touch', touch);
  once('keydown', 'touch', touch);
  once('astro:after-swap', 'second');
}
