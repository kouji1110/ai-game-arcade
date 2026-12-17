import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { publishedGames } from '../lib/games';

/** The published games, for 「いま同じゲームを開いている人」 (server/routes/here.ts reads this file). */
export const GET: APIRoute = async () => {
  const slugs = publishedGames(await getCollection('games')).map((g) => g.id);
  return new Response(JSON.stringify({ slugs }), { headers: { 'Content-Type': 'application/json' } });
};
