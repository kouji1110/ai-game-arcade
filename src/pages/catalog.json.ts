import type { APIRoute } from 'astro';
import { catalogOf } from '../lib/catalog';

/** Every published work, for 「前に来てから増えたもの」 on the home page (NewMarks.astro). */
export const GET: APIRoute = async () => new Response(JSON.stringify(await catalogOf(import.meta.env.BASE_URL)), { headers: { 'Content-Type': 'application/json' } });
