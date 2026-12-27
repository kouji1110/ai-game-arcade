import type { APIRoute } from 'astro';
import { sagasuWorks } from '../../lib/sagasu-works';
import { firstSentence } from '../../lib/games';
import type { Ware } from '../../lib/fukubukuro/shelf';

/** What can be put into a bag: every work with a picture, by its address. No text of theirs beyond the first sentence of the introduction. */
export const GET: APIRoute = async () => {
  const wares = (await sagasuWorks(import.meta.env.BASE_URL))
    .filter((w) => w.p && w.h !== '/tools/fukubukuro/')
    .map((w): Ware => ({ r: w.h.replace(/^\/|\/$/g, ''), k: w.k, t: w.t, ...(w.y && { y: w.y }), p: w.p!, s: firstSentence(w.l[0]?.s ?? '').slice(0, 60) }));
  return new Response(JSON.stringify(wares), { headers: { 'Content-Type': 'application/json' } });
};
