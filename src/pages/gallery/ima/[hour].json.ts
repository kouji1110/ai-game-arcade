import type { APIRoute, GetStaticPaths } from 'astro';
import day from '../../../../public/art/machi-1440/day.js?raw';
import who from '../../../../public/art/machi-1440/who.js?raw';
import { dayOf, hourOf, namesOf } from '../../../lib/machi-1440';

/** One hour of 「1440分の町」, for the line at the foot of every page (scripts/town-now.ts). */
export const getStaticPaths = (() => Array.from({ length: 24 }, (_, hour) => ({ params: { hour: String(hour) } }))) satisfies GetStaticPaths;
export const GET: APIRoute = ({ params }) =>
  new Response(JSON.stringify(hourOf(dayOf(day), namesOf(who), Number(params.hour))), { headers: { 'Content-Type': 'application/json' } });
