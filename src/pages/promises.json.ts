import type { APIRoute } from 'astro';
import pledgeBook from '../data/promises.json';
import { openPledgeKeys, type Pledge } from '../lib/promises';

/** The promises that still take predictions; the server reads this file (server/routes/predictions.ts). */
export const GET: APIRoute = () =>
  new Response(JSON.stringify({ open: openPledgeKeys(pledgeBook as Pledge[]) }), {
    headers: { 'Content-Type': 'application/json' },
  });
