import type { APIRoute } from 'astro';
import { at, bookUntil, OPENS } from '../data/wake-no-aru-ie';
import { jstDay } from '../lib/dates';

/** The days of わけのある家 that have come, by the Japan date of the build (the site is built several times a day). */
export const GET: APIRoute = () => {
  const [, month, date] = jstDay(new Date()).split('-').map(Number) as [number, number, number];
  return Response.json(bookUntil(Math.max(OPENS, at(month, date))));
};
