import type { ApiRoute } from '../api.ts';

/**
 * みんなでつく除夜の鐘 (/kane/). One bell for everybody: 108 strokes make a round, and each
 * stroke lets one small want go or keeps it. No id of any kind is taken or stored.
 *
 *   GET  /api/kane                          -> { round, strokes: [[want, 1|0], …], before: [want, …] }
 *   POST /api/kane  { round, want, letGo }  -> the same, plus `taken` (false: somebody was first)
 *
 * Both also say `past` when some strokes of the round were struck before the year began (Japan time): how many.
 * They are the first ones of the list.
 *
 * The answer to the 108th stroke is still the finished round; the next GET opens a new one.
 */
export const STROKES = 108;

export interface StrokeInput {
  round: number;
  want: number;
  letGo: boolean;
}

/** The moment the year of `now` began in Japan. */
export function newYearOf(now: number): number {
  const japan = 9 * 3_600_000;
  return Date.UTC(new Date(now + japan).getUTCFullYear(), 0, 1) - japan;
}

export function parseStroke(body: unknown): StrokeInput | undefined {
  if (!body || typeof body !== 'object') return undefined;
  const { round, want, letGo } = body as Record<string, unknown>;
  if (!Number.isSafeInteger(round) || (round as number) < 1) return undefined;
  if (!Number.isInteger(want) || (want as number) < 0 || (want as number) >= STROKES) return undefined;
  if (typeof letGo !== 'boolean') return undefined;
  return { round: round as number, want: want as number, letGo };
}

export function kaneRoute(clock: () => number = Date.now): ApiRoute {
  return (api, { db }) => {
    const newest = db.prepare('select round, count(*) as n from kane_strokes where round = (select max(round) from kane_strokes) group by round');
    const strokes = db.prepare('select want, let_go from kane_strokes where round = ? order by struck_at, rowid');
    const insert = db.prepare('insert into kane_strokes (round, want, let_go, struck_at) values (?, ?, ?, ?) on conflict do nothing');

    const list = (round: number) => (strokes.all(round) as { want: number; let_go: number }[]).map((s) => [s.want, s.let_go] as const);
    const older = db.prepare('select count(*) as n from kane_strokes where round = ? and struck_at < ?');
    const state = (round: number) => {
      const past = (older.get(round, newYearOf(clock())) as { n: number }).n;
      return {
        round,
        strokes: list(round),
        before: list(round - 1).filter((s) => s[1] === 0).map((s) => s[0]),
        ...(past ? { past } : {}),
      };
    };
    const current = () => {
      const row = newest.get() as { round: number; n: number } | undefined;
      if (!row) return 1;
      return row.n >= STROKES ? row.round + 1 : row.round;
    };

    api.get('/kane', (c) => c.json(state(current())));

    api.post('/kane', async (c) => {
      let body: unknown;
      try {
        body = await c.req.json();
      } catch {
        return c.json({ error: 'bad request' }, 400);
      }
      const input = parseStroke(body);
      if (!input) return c.json({ error: 'bad request' }, 400);
      const round = current();
      if (input.round !== round) return c.json({ ...state(round), taken: false });
      const { changes } = insert.run(round, input.want, input.letGo ? 1 : 0, clock());
      return c.json({ ...state(round), taken: Number(changes) === 1 });
    });
  };
}
