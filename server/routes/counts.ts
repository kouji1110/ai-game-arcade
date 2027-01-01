import type { ApiRoute } from '../api.ts';
import { jstYmd } from './solves.ts';

/**
 * How often the site was opened (allowed by the owner on 2027-01-02). Three totals a Japan day and nothing else: not which
 * page, not when, not who. The pages send them from src/lib/visit-count.ts.
 *
 *   GET  /api/counts           -> { days: [{ day, kind, n }, …] } (the last 30 days that have any)
 *   POST /api/counts { kind }  -> { ok: true }   kind: open | touch | second
 */
const KINDS: ReadonlySet<unknown> = new Set(['open', 'touch', 'second']);

export function countsRoute(clock: () => number = Date.now): ApiRoute {
  return (api, { db }) => {
    const add = db.prepare('insert into visit_days (day, kind, n) values (?, ?, 1) on conflict (day, kind) do update set n = n + 1');
    const list = db.prepare('select day, kind, n from visit_days where day > ? order by day, kind');
    api.get('/counts', (c) => c.json({ days: list.all(jstYmd(clock() - 30 * 86_400_000)) }));
    api.post('/counts', async (c) => {
      const body = (await c.req.json().catch(() => null)) as { kind?: unknown } | null;
      if (!KINDS.has(body?.kind)) return c.json({ error: 'bad request' }, 400);
      add.run(jstYmd(clock()), body!.kind as string);
      return c.json({ ok: true });
    });
  };
}
