import type { APIRoute } from 'astro';
import { baseSheet } from '../../lib/kanransha-sheet';

/** Every building of the town on one sheet, for the ride on the wheel. */
export const GET: APIRoute = () => new Response(baseSheet(), { headers: { 'Content-Type': 'image/svg+xml' } });
