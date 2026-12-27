import type { ApiRoute } from '../api.ts';

/** What time it is, for 「0時ちょうどに、サビ」 (/tools/reiji/): GET /api/time -> { now: <ms> }. Nothing is kept. */
export function timeRoute(clock: () => number = Date.now): ApiRoute {
  return (api) => {
    api.get('/time', (c) => c.json({ now: clock() }));
  };
}
