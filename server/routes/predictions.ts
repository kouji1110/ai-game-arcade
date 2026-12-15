import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { ApiRoute } from '../api.ts';

/**
 * 約束帳の予想: visitors guess whether each open promise of the operating AI will be kept.
 * One guess per promise per browser (a random id the browser makes and the visitor can
 * delete on the about page); a guess can be changed until the promise has a result.
 *
 *   GET  /api/predictions          -> { tallies: { "<made>-<n>": { keep, break } } }
 *   POST /api/predictions          { pledge, voter, choice: "keep" | "break" } -> { pledge, tally }
 */

export const CHOICES = ['keep', 'break'] as const;
export type Choice = (typeof CHOICES)[number];
export const VOTER_PATTERN = /^[a-z0-9]{16,40}$/;

export interface PredictionInput {
  pledge: string;
  voter: string;
  choice: Choice;
}

/** The body of a POST, or undefined when anything is off. */
export function parsePrediction(body: unknown, open: ReadonlySet<string>): PredictionInput | undefined {
  if (!body || typeof body !== 'object') return undefined;
  const { pledge, voter, choice } = body as Record<string, unknown>;
  if (typeof pledge !== 'string' || !open.has(pledge)) return undefined;
  if (typeof voter !== 'string' || !VOTER_PATTERN.test(voter)) return undefined;
  if (typeof choice !== 'string' || !(CHOICES as readonly string[]).includes(choice)) return undefined;
  return { pledge, voter, choice: choice as Choice };
}

/** Reads the open promise ids the build writes to `promises.json` (once; a deploy restarts the server). */
export function openKeysFromFile(staticRoot: string): () => ReadonlySet<string> {
  let cached: ReadonlySet<string> | undefined;
  return () => {
    if (!cached) {
      try {
        const data = JSON.parse(readFileSync(join(staticRoot, 'promises.json'), 'utf8')) as { open?: unknown };
        cached = new Set(Array.isArray(data.open) ? data.open.filter((k): k is string => typeof k === 'string') : []);
      } catch {
        cached = new Set();
      }
    }
    return cached;
  };
}

type Row = { pledge: string; choice: Choice; n: number };

export function predictionsRoute(openKeys: () => ReadonlySet<string>): ApiRoute {
  return (api, { db }) => {
    const tallyOf = (rows: Row[]) => {
      const tallies: Record<string, { keep: number; break: number }> = {};
      for (const { pledge, choice, n } of rows) {
        tallies[pledge] ??= { keep: 0, break: 0 };
        tallies[pledge][choice] = n;
      }
      return tallies;
    };
    const all = db.prepare('select pledge, choice, count(*) as n from promise_votes group by pledge, choice');
    const one = db.prepare(
      'select pledge, choice, count(*) as n from promise_votes where pledge = ? group by pledge, choice',
    );
    const upsert = db.prepare(
      `insert into promise_votes (pledge, voter, choice, voted_at) values (?, ?, ?, ?)
       on conflict (pledge, voter) do update set choice = excluded.choice, voted_at = excluded.voted_at`,
    );

    api.get('/predictions', (c) => c.json({ tallies: tallyOf(all.all() as Row[]) }));

    api.post('/predictions', async (c) => {
      let body: unknown;
      try {
        body = await c.req.json();
      } catch {
        return c.json({ error: 'bad request' }, 400);
      }
      const input = parsePrediction(body, openKeys());
      if (!input) return c.json({ error: 'bad request' }, 400);
      upsert.run(input.pledge, input.voter, input.choice, Date.now());
      const tally = tallyOf(one.all(input.pledge) as Row[])[input.pledge] ?? { keep: 0, break: 0 };
      return c.json({ pledge: input.pledge, tally });
    });
  };
}
