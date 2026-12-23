/**
 * 「さっき開いたもの」 on the home page: the way back to what was open a moment ago, or yesterday. Every work's page ends in
 * 「次はこれ」 (NextPicks.astro), which knows the work itself too, so that is where it is written down.
 */
export { RECENT_KEY } from './storage-keys';

export interface Last {
  href: string;
  title: string;
  /** Its small picture; `up` when the picture stands upright (a poster, a cover). */
  pic?: string;
  up?: boolean;
  /** Where it stands on the shelves, said when there is no picture. */
  shelf?: string;
}
/** How many are kept, and how many the home page shows. */
const KEEP = 6;
export const SHOW = 3;

const path = (v: unknown): v is string => typeof v === 'string' && /^\/(?!\/)[^\s"'<>]*$/.test(v);
export function parseLast(raw: string | null | undefined): Last[] {
  try {
    const list: unknown = JSON.parse(raw ?? '[]');
    if (!Array.isArray(list)) return [];
    return list
      .filter((x): x is Last => !!x && path(x.href) && typeof x.title === 'string' && x.title !== '')
      .map((x) => ({ href: x.href, title: x.title.slice(0, 60), ...(path(x.pic) && { pic: x.pic }), ...(x.up === true && { up: true }), ...(typeof x.shelf === 'string' && { shelf: x.shelf.slice(0, 10) }) }))
      .slice(0, KEEP);
  } catch {
    return [];
  }
}
/** The work opened now comes first, and stands in the list once. */
export const addLast = (raw: string | null | undefined, now: Last): string => JSON.stringify([now, ...parseLast(raw).filter((x) => x.href !== now.href)].slice(0, KEEP));
