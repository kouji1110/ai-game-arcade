import type { APIRoute } from 'astro';
import { lightSheet } from '../../lib/kanransha-sheet';

/** What shines in the buildings after dark, in the same cells, for the ride on the wheel. */
export const GET: APIRoute = () => new Response(lightSheet(), { headers: { 'Content-Type': 'image/svg+xml' } });
