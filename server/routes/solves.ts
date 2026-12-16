import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { ApiRoute } from '../api.ts';
import { VOTER_PATTERN } from './predictions.ts';

/**
 * 今日の問題を解いた人の数: when a browser finishes a daily puzzle, it reports the Japan date
 * and the game once; the home page shows how many browsers finished each puzzle today.
 *
 *   GET  /api/solves?day=YYYY-MM-DD   -> { day, counts: { "<slug>": n } }
 *   POST /api/solves  { day, slug, solver }  -> { day, slug, count }
 *
 * Only today and yesterday (Japan time, by the server's clock) are accepted, so a page left
 * open over midnight still counts, and nobody can fill in old days.
 */

const YMD = /^\d{4}-\d{2}-\d{2}$/;

/** The Japan-time date of a moment, `YYYY-MM-DD`. */
export function jstYmd(now: number): string {
  return new Date(now + 9 * 3_600_000).toISOString().slice(0, 10);
}

export interface SolveInput {
  day: string;
  slug: string;
  solver: string;
}

/** The body of a POST, or undefined when anything is off. */
export function parseSolve(body: unknown, slugs: ReadonlySet<string>, now: number): SolveInput | undefined {
  if (!body || typeof body !== 'object') return undefined;
  const { day, slug, solver } = body as Record<string, unknown>;
  if (typeof day !== 'string' || !YMD.test(day)) return undefined;
  if (day !== jstYmd(now) && day !== jstYmd(now - 86_400_000)) return undefined;
  if (typeof slug !== 'string' || !slugs.has(slug)) return undefined;
  if (typeof solver !== 'string' || !VOTER_PATTERN.test(solver)) return undefined;
  return { day, slug, solver };
}

/** Reads the daily games the build writes to `daily.json` (once; a deploy restarts the server). */
export function dailySlugsFromFile(staticRoot: string): () => ReadonlySet<string> {
  let cached: ReadonlySet<string> | undefined;
  return () => {
    if (!cached) {
      try {
        const data = JSON.parse(readFileSync(join(staticRoot, 'daily.json'), 'utf8')) as { slugs?: unknown };
        cached = new Set(Array.isArray(data.slugs) ? data.slugs.filter((k): k is string => typeof k === 'string') : []);
      } catch {
        cached = new Set();
      }
    }
    return cached;
  };
}

export function solvesRoute(slugs: () => ReadonlySet<string>, clock: () => number = Date.now): ApiRoute {
  return (api, { db }) => {
    const counts = db.prepare('select slug, count(*) as n from daily_solves where day = ? group by slug');
    const one = db.prepare('select count(*) as n from daily_solves where day = ? and slug = ?');
    const insert = db.prepare(
      'insert into daily_solves (day, slug, solver, solved_at) values (?, ?, ?, ?) on conflict do nothing',
    );

    api.get('/solves', (c) => {
      const asked = c.req.query('day') ?? '';
      const day = YMD.test(asked) ? asked : jstYmd(clock());
      const rows = counts.all(day) as { slug: string; n: number }[];
      return c.json({ day, counts: Object.fromEntries(rows.map((r) => [r.slug, r.n])) });
    });

    api.post('/solves', async (c) => {
      let body: unknown;
      try {
        body = await c.req.json();
      } catch {
        return c.json({ error: 'bad request' }, 400);
      }
      const input = parseSolve(body, slugs(), clock());
      if (!input) return c.json({ error: 'bad request' }, 400);
      insert.run(input.day, input.slug, input.solver, clock());
      const { n } = one.get(input.day, input.slug) as { n: number };
      return c.json({ day: input.day, slug: input.slug, count: n });
    });
  };
}
