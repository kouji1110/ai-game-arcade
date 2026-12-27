import { Hono } from 'hono';
import { describe, expect, it } from 'vitest';
import { createApi } from '../server/api.ts';
import { openDb } from '../server/db.ts';
import { createRateLimiter } from '../server/guard.ts';
import { migrations } from '../server/migrations.ts';
import { STROKES as SERVER_STROKES, kaneRoute, newYearOf, parseStroke } from '../server/routes/kane.ts';
import { DESIRES, EMPTY, STROKES, daysToEve, keptOf, nextWant, overYear, parseState, sayDay, sayWhere, strike } from '../src/lib/kane';

describe('除夜の鐘の煩悩', () => {
  it('are exactly 108, all different and short enough for a phone', () => {
    expect(DESIRES).toHaveLength(108);
    expect(new Set(DESIRES).size).toBe(108);
    expect(SERVER_STROKES).toBe(STROKES);
    for (const d of DESIRES) expect(d.length, d).toBeLessThanOrEqual(28);
  });

  it('come once each in a round, and the last is 「もう1回、鐘をつきたい」', () => {
    let state = EMPTY;
    let last: number | undefined;
    for (let i = 0; i < STROKES; i++) {
      last = nextWant(state, (i * 0.37) % 1);
      state = strike(state, last!, i % 3 > 0);
    }
    expect(last).toBe(STROKES - 1);
    expect(state.strokes).toHaveLength(STROKES);
    expect(nextWant(state, 0.5)).toBeUndefined();
    expect(keptOf(state)).toHaveLength(36);
    expect(strike(state, 3, true)).toBe(state);
  });

  it('reads only a proper answer from the server', () => {
    expect(parseState({ round: 2, strokes: [[5, 1]], before: [1, 999] })).toEqual({ round: 2, strokes: [[5, 1]], before: [1] });
    for (const bad of [null, {}, { round: 0, strokes: [], before: [] }, { round: 1, strokes: [[108, 1]], before: [] }, { round: 1, strokes: [[1, 1], [1, 0]], before: [] }])
      expect(parseState(bad)).toBeUndefined();
  });

  it('counts the days to 大みそか', () => {
    expect(daysToEve('2026-12-23')).toBe(8);
    expect(daysToEve('2026-12-31')).toBe(0);
    expect(['2026-12-28', '2026-12-31', '2027-01-01', '2027-02-01'].map(sayDay)).toEqual(['大みそかまであと3日。', '今夜は大みそか。', 'つづきは今年も、いつでもつけます。', '']);
  });

  it('says what came along over New Year', () => {
    const state = parseState({ round: 1, strokes: [[4, 0], [22, 1], [53, 0]], before: [], past: 2 })!;
    expect(overYear(state)).toEqual({ over: [4], since: [53] });
    expect(sayWhere(state)).toBe('3回目までつきました');
    expect(sayWhere({ ...state, past: 3 })).toBe('3回目で年が明けました');
    expect(sayWhere(EMPTY)).toBe('まだ、だれもついていません');
    expect(parseState({ round: 1, strokes: [[4, 0]], before: [], past: 9 })?.past).toBe(1);
    expect(parseState({ round: 1, strokes: [[4, 0]], before: [], past: 'x' })?.past).toBeUndefined();
  });
});

describe('/api/kane', () => {
  const app = () => {
    let now = 0;
    const limiter = createRateLimiter({ limit: 1000, windowMs: 60_000 });
    return new Hono().route('/api', createApi({ db: openDb(null, migrations), limiter }, [kaneRoute(() => ++now)]));
  };
  const post = (body: unknown) => ({
    method: 'POST',
    body: JSON.stringify(body),
    headers: { 'Content-Type': 'application/json', Origin: 'http://localhost', Host: 'localhost' },
  });

  it('is one bell for everybody, and the first to strike decides', async () => {
    const a = app();
    expect(await (await a.request('/api/kane')).json()).toEqual({ round: 1, strokes: [], before: [] });
    await a.request('/api/kane', post({ round: 1, want: 7, letGo: false }));
    const second = await (await a.request('/api/kane', post({ round: 1, want: 7, letGo: true }))).json();
    expect(second).toEqual({ round: 1, strokes: [[7, 0]], before: [], taken: false });
  });

  it('shows the finished round once, then starts the next with what was kept', async () => {
    const a = app();
    let res: Response | undefined;
    for (let want = 0; want < STROKES; want++) res = await a.request('/api/kane', post({ round: 1, want, letGo: want !== 4 }));
    expect(((await res!.json()) as { strokes: unknown[] }).strokes).toHaveLength(STROKES);
    expect(await (await a.request('/api/kane')).json()).toEqual({ round: 2, strokes: [], before: [4] });
    const late = await (await a.request('/api/kane', post({ round: 1, want: 4, letGo: true }))).json();
    expect(late).toEqual({ round: 2, strokes: [], before: [4], taken: false });
  });

  it('knows which strokes are older than the year, by the clock of Japan', async () => {
    let now = Date.parse('2026-12-31T23:59:00+09:00');
    const a = new Hono().route('/api', createApi({ db: openDb(null, migrations), limiter: createRateLimiter({ limit: 99, windowMs: 60_000 }) }, [kaneRoute(() => now)]));
    await a.request('/api/kane', post({ round: 1, want: 7, letGo: false }));
    now = Date.parse('2027-01-01T00:00:00+09:00');
    expect(newYearOf(now)).toBe(now);
    const after = await (await a.request('/api/kane', post({ round: 1, want: 8, letGo: true }))).json();
    expect(after).toMatchObject({ strokes: [[7, 0], [8, 1]], past: 1 });
  });

  it('refuses anything else', async () => {
    for (const bad of [null, { round: 1, want: 108, letGo: true }, { round: 1, want: 1, letGo: 1 }, { round: 0, want: 1, letGo: true }, { round: 1, want: 1.5, letGo: true }])
      expect(parseStroke(bad)).toBeUndefined();
    expect((await app().request('/api/kane', post({ want: 1 }))).status).toBe(400);
  });
});
