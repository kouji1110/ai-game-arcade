import type { ApiRoute } from '../api.ts';
import { VOTER_PATTERN } from './predictions.ts';

/**
 * となり町日報 (/shinbun/): each issue asks one question, open until the next issue is out.
 * One vote per browser and question (the same random id as the promise guesses), changeable
 * while the question is open. Only the outcome of a closed question is told, never a count.
 *
 *   GET  /api/shinbun                            -> { results: { "1": "a" | "b" | "tie", … } }
 *   POST /api/shinbun  { issue, voter, choice }  -> { ok: true }   (409 when the question is not open)
 */
export const FIRST_DAY = '2026-12-23';
/** Questions; the paper after the last one asks nothing. */
export const QUESTIONS = 9;
const DAY = 86_400_000;
const START = Date.parse(`${FIRST_DAY}T00:00:00+09:00`);

/** The last question closes three minutes before midnight (the station clock may win). */
export const closesAt = (n: number): number => START + n * DAY - (n === QUESTIONS ? 180_000 : 0);

export interface VoteInput {
  issue: number;
  voter: string;
  choice: 'a' | 'b';
}
export function parseVote(body: unknown): VoteInput | undefined {
  if (!body || typeof body !== 'object') return undefined;
  const { issue, voter, choice } = body as Record<string, unknown>;
  if (!Number.isInteger(issue) || (issue as number) < 1 || (issue as number) > QUESTIONS) return undefined;
  if (typeof voter !== 'string' || !VOTER_PATTERN.test(voter)) return undefined;
  if (choice !== 'a' && choice !== 'b') return undefined;
  return { issue: issue as number, voter, choice };
}

export function shinbunRoute(clock: () => number = Date.now): ApiRoute {
  return (api, { db }) => {
    const tally = db.prepare(`select issue, sum(choice = 'a') as a, sum(choice = 'b') as b from shinbun_votes group by issue`);
    const upsert = db.prepare(
      `insert into shinbun_votes (issue, voter, choice, voted_at) values (?, ?, ?, ?)
       on conflict (issue, voter) do update set choice = excluded.choice, voted_at = excluded.voted_at`,
    );

    api.get('/shinbun', (c) => {
      const now = clock();
      const votes = new Map((tally.all() as { issue: number; a: number; b: number }[]).map((r) => [r.issue, r]));
      const results: Record<string, 'a' | 'b' | 'tie'> = {};
      for (let n = 1; n <= QUESTIONS && closesAt(n) <= now; n++) {
        const { a = 0, b = 0 } = votes.get(n) ?? {};
        results[n] = a === b ? 'tie' : a > b ? 'a' : 'b';
      }
      return c.json({ results });
    });

    api.post('/shinbun', async (c) => {
      let body: unknown;
      try {
        body = await c.req.json();
      } catch {
        return c.json({ error: 'bad request' }, 400);
      }
      const input = parseVote(body);
      if (!input) return c.json({ error: 'bad request' }, 400);
      const now = clock();
      if (now < START + (input.issue - 1) * DAY || now >= closesAt(input.issue)) return c.json({ error: 'closed' }, 409);
      upsert.run(input.issue, input.voter, input.choice, now);
      return c.json({ ok: true });
    });
  };
}
