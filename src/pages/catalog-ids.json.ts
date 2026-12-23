import type { APIRoute } from 'astro';
import { catalogOf } from '../lib/catalog';

/** The ids alone, for the 新着 marks (NewMarks.astro). */
export const GET: APIRoute = async () => new Response(JSON.stringify((await catalogOf(import.meta.env.BASE_URL)).map((w) => w.id)), { headers: { 'Content-Type': 'application/json' } });
