import type { APIRoute } from 'astro';
import pledgeBook from '../data/promises.json';
import { aboutReviews, openPledgeKeys, pledgeKeys, type Pledge } from '../lib/promises';
import { promiseWords } from '../lib/rusu';

const book = pledgeBook as Pledge[];
const keys = pledgeKeys(book);

/**
 * `open`: the promises that still take predictions; the server reads this file (server/routes/predictions.ts).
 * `settled`: how the last thirty about the works came out, for 「おかえりなさい」 on the home page.
 */
export const GET: APIRoute = () =>
  new Response(
    JSON.stringify({
      open: openPledgeKeys(book),
      settled: Object.fromEntries(
        book
          .flatMap((p, i) => (p.result && !aboutReviews(p) ? [{ key: keys[i], at: p.settled ?? 0, result: p.result, text: promiseWords(p.text) }] : []))
          .sort((a, b) => a.at - b.at)
          .slice(-30)
          .map(({ key, result, text }) => [key, { result, text }]),
      ),
    }),
    { headers: { 'Content-Type': 'application/json' } },
  );
