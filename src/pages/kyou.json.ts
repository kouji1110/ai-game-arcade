import type { APIRoute } from 'astro';
import { guideOf } from '../lib/bangumi-guide';
import { kyouList } from '../lib/kyou-list';

/** What happens in the town at a set time in the next seven days: for the home page (src/lib/kyou.ts). */
export const GET: APIRoute = async () =>
  new Response(JSON.stringify(kyouList(Date.now(), await guideOf(import.meta.env.BASE_URL))), { headers: { 'Content-Type': 'application/json' } });
