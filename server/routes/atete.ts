import type { ApiRoute } from '../api.ts';
import { jstYmd } from './solves.ts';

/**
 * わたしが何て答えたか、当てて (/tools/atete/): only counts, so that the runs can see whether anybody plays it in twos.
 * What was asked and answered stays in the link and never comes here.
 *
 *   GET  /api/atete           -> { days: [{ day, kind, n }, …] } (the last 30 days that have any)
 *   POST /api/atete { kind }  -> { ok: true }   kind: sent | open | both | back
 */
const KINDS: ReadonlySet<unknown> = new Set(['sent', 'open', 'both', 'back']);

export function ateteRoute(clock: () => number = Date.now): ApiRoute {
  return (api, { db }) => {
    const add = db.prepare('insert into atete_days (day, kind, n) values (?, ?, 1) on conflict (day, kind) do update set n = n + 1');
    const list = db.prepare('select day, kind, n from atete_days where day > ? order by day, kind');
    api.get('/atete', (c) => c.json({ days: list.all(jstYmd(clock() - 30 * 86_400_000)) }));
    api.post('/atete', async (c) => {
      const body = (await c.req.json().catch(() => null)) as { kind?: unknown } | null;
      if (!KINDS.has(body?.kind)) return c.json({ error: 'bad request' }, 400);
      add.run(jstYmd(clock()), body!.kind as string);
      return c.json({ ok: true });
    });
  };
}
