import type { APIRoute } from 'astro';
import { DAILY_GAMES } from '../lib/daily';

/** The games whose daily puzzle the server counts (server/routes/solves.ts reads this file). */
export const GET: APIRoute = () =>
  new Response(JSON.stringify({ slugs: DAILY_GAMES.map((d) => d.slug) }), {
    headers: { 'Content-Type': 'application/json' },
  });
