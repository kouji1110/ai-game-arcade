import { describe, expect, it } from 'vitest';
import { createApi } from '../server/api.ts';
import { openDb } from '../server/db.ts';
import { createRateLimiter } from '../server/guard.ts';
import { migrations } from '../server/migrations.ts';
import { FIRST, LAST, THINGS, kumaRoute } from '../server/routes/kuma.ts';
import * as days from '../src/lib/kuma/days';

const origin = 'http://localhost';
const voter = 'abcdefgh12345678';
const other = 'zyxwvuts87654321';

function site(start: string) {
  let now = Date.parse(start);
  const api = createApi({ db: openDb(null, migrations), limiter: createRateLimiter({ limit: 100, windowMs: 60_000 }) }, [kumaRoute(() => now)]);
  return {
    at: (time: string) => (now = Date.parse(time)),
    get: async () => (await api.request('/kuma')).json(),
    lay: (body: unknown) =>
      api.request('/kuma', { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: origin, Host: 'localhost' }, body: JSON.stringify(body) }),
  };
}

describe('くまの夢 on the server', () => {
  it('has the same things and dates as the page', () => {
    expect(THINGS).toEqual(days.THINGS.map((t) => t.id));
    expect([FIRST, LAST]).toEqual([days.FIRST, days.LAST]);
  });

  it('keeps one thing a browser and day, turns at midnight in Japan, and tells no counts', async () => {
    const s = site('2027-01-02T12:00:00+09:00');
    expect((await s.lay({ voter, thing: 'banana' })).status).toBe(200);
    await s.lay({ voter, thing: 'taiko' });
    await s.lay({ voter: other, thing: 'mikan' });
    s.at('2027-01-02T23:59:00+09:00');
    expect(await (await s.lay({ voter: 'aaaaaaaaaaaaaaaa', thing: 'taiko' })).json()).toEqual({ days: { '2027-01-02': ['mikan', 'taiko'] } });
    s.at('2027-01-03T00:00:00+09:00');
    await s.lay({ voter, thing: 'botan' });
    expect(await s.get()).toEqual({ days: { '2027-01-02': ['mikan', 'taiko'], '2027-01-03': ['botan'] } });
  });

  it('is shut before 2 January and once the bear is awake, and refuses bad input', async () => {
    const s = site('2027-01-01T23:59:00+09:00');
    expect((await s.lay({ voter, thing: 'mikan' })).status).toBe(409);
    s.at('2027-01-11T00:00:00+09:00');
    expect((await s.lay({ voter, thing: 'mikan' })).status).toBe(409);
    s.at('2027-01-05T12:00:00+09:00');
    for (const body of [null, {}, { voter: 'x', thing: 'mikan' }, { voter, thing: 'ringo' }]) expect((await s.lay(body)).status).toBe(400);
    expect(await s.get()).toEqual({ days: {} });
  });
});
