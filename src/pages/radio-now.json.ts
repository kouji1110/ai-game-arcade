import type { APIRoute } from 'astro';
import { nowList } from '../lib/radio/now-list';

/** What となり町ラジオ plays in the next four days, by title only: for the home page (src/lib/radio/now.ts). */
export const GET: APIRoute = () => new Response(JSON.stringify(nowList(Date.now() / 1000)), { headers: { 'Content-Type': 'application/json' } });
