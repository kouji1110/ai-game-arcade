import type { APIRoute } from 'astro';
import { sagasuWorks } from '../../lib/sagasu-works';
import { firstSentence } from '../../lib/games';
import type { Ware } from '../../lib/fukubukuro/shelf';
import { hungIn, TEN_WALL } from '../../lib/gallery-rooms';
import { TEN_STORIES } from '../../lib/story-shelves';
import { TEN } from '../../lib/ten';
import { TEN_TOOLS } from '../../lib/tools';

/** From these the bag of the day is filled: the ten of every entrance, pictures and tools in turn. */
const walls = hungIn(TEN_WALL).map((h) => `gallery/${h.id}`);
const DAY = [...TEN.map((s) => `games/${s}`), ...TEN_STORIES.map((s) => `stories/${s}`), ...TEN_TOOLS.flatMap((s, i) => [walls[i]!, `tools/${s}`])];

/** What can be put into a bag: every work with a picture, by its address. No text of theirs beyond the first sentence of the introduction. */
export const GET: APIRoute = async () => {
  const wares = (await sagasuWorks(import.meta.env.BASE_URL))
    .filter((w) => w.p && w.h !== '/tools/fukubukuro/')
    .map((w) => ({ w, r: w.h.replace(/^\/|\/$/g, '') }))
    .map(({ w, r }): Ware => ({ r, k: w.k, t: w.t, ...(w.y && { y: w.y }), p: w.p!, s: firstSentence(w.l[0]?.s ?? ''), ...(DAY.includes(r) && { d: DAY.indexOf(r) }) }));
  return new Response(JSON.stringify(wares), { headers: { 'Content-Type': 'application/json' } });
};
