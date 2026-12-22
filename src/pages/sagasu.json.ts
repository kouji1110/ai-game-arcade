import type { APIRoute } from 'astro';
import { sagasuWorks } from '../lib/sagasu-works';

/** The texts for 「ことばでさがす」, fetched when that page is opened. */
export const GET: APIRoute = async () =>
  new Response(JSON.stringify(await sagasuWorks(import.meta.env.BASE_URL)), { headers: { 'Content-Type': 'application/json' } });
