import type { ApiRoute } from '../api.ts';
import { VOTER_PATTERN } from './predictions.ts';

/**
 * くまの夢 (/kuma/): one thing a day beside a sleeping bear's pillow, changeable until midnight (Japan time).
 * Only which things lay there on a day is told, never how often or by how many.
 *
 *   GET  /api/kuma                     -> { days: { "2027-01-02": ["mikan", …], … } }
 *   POST /api/kuma  { voter, thing }   -> the same, with today's thing stored (409 when nothing can be laid today)
 *
 * The server image has no src/: the ids and the two dates stand here too (tests/kuma-server.test.ts
 * checks them against src/lib/kuma/days.ts).
 */
export const FIRST = '2027-01-02';
export const LAST = '2027-01-11';
export const THINGS: readonly string[] = [
  'mikan', 'tebukuro', 'tokei', 'nagagutsu', 'futa', 'kitte', 'banana', 'mushimegane', 'taiko', 'hasami', 'makura', 'botan',
];

const dayOf = (ms: number): string => new Date(ms + 9 * 3_600_000).toISOString().slice(0, 10);

export function parseLay(body: unknown): { voter: string; thing: string } | undefined {
  if (!body || typeof body !== 'object') return undefined;
  const { voter, thing } = body as Record<string, unknown>;
  if (typeof voter !== 'string' || !VOTER_PATTERN.test(voter)) return undefined;
  if (typeof thing !== 'string' || !THINGS.includes(thing)) return undefined;
  return { voter, thing };
}

export function kumaRoute(clock: () => number = Date.now): ApiRoute {
  return (api, { db }) => {
    const laid = db.prepare('select distinct day, thing from kuma_things where day <= ?');
    const upsert = db.prepare(
      `insert into kuma_things (day, voter, thing, laid_at) values (?, ?, ?, ?)
       on conflict (day, voter) do update set thing = excluded.thing, laid_at = excluded.laid_at`,
    );
    const answer = (today: string) => {
      const rows = (laid.all(today) as { day: string; thing: string }[]).toSorted(
        (a, b) => a.day.localeCompare(b.day) || THINGS.indexOf(a.thing) - THINGS.indexOf(b.thing),
      );
      const days: Record<string, string[]> = {};
      for (const { day, thing } of rows) (days[day] ??= []).push(thing);
      return { days };
    };

    api.get('/kuma', (c) => c.json(answer(dayOf(clock()))));

    api.post('/kuma', async (c) => {
      let body: unknown;
      try {
        body = await c.req.json();
      } catch {
        return c.json({ error: 'bad request' }, 400);
      }
      const input = parseLay(body);
      if (!input) return c.json({ error: 'bad request' }, 400);
      const now = clock();
      const today = dayOf(now);
      if (today < FIRST || today >= LAST) return c.json({ error: 'closed' }, 409);
      upsert.run(today, input.voter, input.thing, now);
      return c.json(answer(today));
    });
  };
}
