import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Hono } from 'hono';
import { afterAll, describe, expect, it } from 'vitest';
import { createApi } from '../server/api.ts';
import { openDb } from '../server/db.ts';
import { createRateLimiter } from '../server/guard.ts';
import { migrations } from '../server/migrations.ts';
import { KNOCK_GAP_MS as SERVER_GAP, STAY_MS, createRooms, gameSlugsFromFile, hereRoute, parseHere } from '../server/routes/here.ts';
import { KNOCK_GAP_MS, dotCount, signalsStat, hereLine, knockKind, newHereId, nextDelay, signalText } from '../src/lib/here';

const slugs = new Set(['daiya', 'otsuri']);
const A = 'aaaaaaaaaaaaaaaaaaaa';
const B = 'bbbbbbbbbbbbbbbbbbbb';
const C = 'cccccccccccccccccccc';
const dirs: string[] = [];
afterAll(() => dirs.forEach((dir) => rmSync(dir, { recursive: true, force: true })));

describe('parseHere', () => {
  it('takes known games, proper ids, known kinds and a cursor', () => {
    expect(parseHere({ slug: 'daiya', id: A }, slugs)).toEqual({ slug: 'daiya', id: A, kind: undefined, after: 0 });
    expect(parseHere({ slug: 'daiya', id: A, kind: 'knock', after: 4 }, slugs)?.kind).toBe('knock');
    expect(parseHere({ slug: 'nope', id: A }, slugs)).toBeUndefined();
    expect(parseHere({ slug: 'daiya', id: 'X!' }, slugs)).toBeUndefined();
    expect(parseHere({ slug: 'daiya', id: A, kind: 'shout' }, slugs)).toBeUndefined();
    expect(parseHere({ slug: 'daiya', id: A, after: -1 }, slugs)).toBeUndefined();
    expect(parseHere({ slug: 'daiya', id: A, after: '3' }, slugs)).toBeUndefined();
    expect(parseHere('x', slugs)).toBeUndefined();
  });

  it('reads the games the build wrote, and is empty without the file', () => {
    const dir = mkdtempSync(join(tmpdir(), 'arcade-here-'));
    dirs.push(dir);
    expect(gameSlugsFromFile(dir)().size).toBe(0);
    const other = mkdtempSync(join(tmpdir(), 'arcade-here-'));
    dirs.push(other);
    writeFileSync(join(other, 'game-slugs.json'), JSON.stringify({ slugs: ['daiya', 1] }));
    expect([...gameSlugsFromFile(other)()]).toEqual(['daiya']);
  });
});

describe('rooms', () => {
  const at = (slug: string, id: string, after = 0, kind?: 'knock' | 'reply' | 'solve' | 'round' | 'leave') => ({ slug, id, after, kind });

  it('counts the others on the same game, and forgets people who stopped calling', () => {
    const rooms = createRooms();
    expect(rooms.call(at('daiya', A), 0).others).toBe(0);
    expect(rooms.call(at('daiya', B), 1000).others).toBe(1);
    expect(rooms.call(at('otsuri', C), 1000).others).toBe(0);
    expect(rooms.call(at('daiya', A), 2000).others).toBe(1);
    expect(rooms.call(at('daiya', A), 2000 + STAY_MS + 1).others).toBe(0);
  });

  it('hands knocks to the others only, once, and not old ones to newcomers', () => {
    const rooms = createRooms();
    const a0 = rooms.call(at('daiya', A), 0);
    const b0 = rooms.call(at('daiya', B), 0);
    expect(b0.last).toBeGreaterThan(0);
    const sent = rooms.call(at('daiya', A, a0.last, 'knock'), 100);
    expect(sent.events).toEqual([]);
    rooms.call(at('daiya', A, sent.last, 'solve'), 300);
    const b2 = rooms.call(at('daiya', B, b0.last), 400);
    expect(b2.events.map((e) => e.kind)).toEqual(['knock', 'solve']);
    expect(rooms.call(at('daiya', B, b2.last), 500).events).toEqual([]);
    const late = rooms.call(at('daiya', C), 600);
    expect(late.events).toEqual([]);
  });

  it('keeps knocks apart, and ignores a knock with nobody to hear it', () => {
    const rooms = createRooms();
    const first = rooms.call(at('daiya', A, 0, 'knock'), 0);
    const b0 = rooms.call(at('daiya', B), 0);
    expect(b0.last).toBe(first.last);
    const k1 = rooms.call(at('daiya', A, 1, 'knock'), 100);
    const k2 = rooms.call(at('daiya', A, 1, 'knock'), 200);
    expect(k2.last).toBe(k1.last);
    const k3 = rooms.call(at('daiya', A, 1, 'knock'), 100 + SERVER_GAP);
    expect(k3.last).toBe(k1.last + 1);
    const seen = rooms.call(at('daiya', B, b0.last), 300 + SERVER_GAP);
    expect(seen.events.map((e) => e.kind)).toEqual(['knock', 'knock']);
  });

  it('lets a page leave, and drops empty rooms', () => {
    const rooms = createRooms();
    rooms.call(at('daiya', A), 0);
    rooms.call(at('daiya', B), 0);
    expect(rooms.call(at('daiya', A, 0, 'leave'), 10).others).toBe(1);
    rooms.call(at('daiya', B, 0, 'leave'), 20);
    expect(rooms.size()).toBe(0);
  });
});

describe('/api/here', () => {
  const app = () => {
    const db = openDb(null, migrations);
    const limiter = createRateLimiter({ limit: 100, windowMs: 60_000 });
    return new Hono().route('/api', createApi({ db, limiter }, [hereRoute(() => slugs, () => 1000)]));
  };
  const post = (body: unknown) => ({
    method: 'POST',
    body: typeof body === 'string' ? body : JSON.stringify(body),
    headers: { 'Content-Type': 'application/json', Origin: 'http://localhost', Host: 'localhost' },
  });

  it('answers with the others, and refuses bad input', async () => {
    const a = app();
    await a.request('/api/here', post({ slug: 'daiya', id: A }));
    const res = await a.request('/api/here', post({ slug: 'daiya', id: B }));
    expect(await res.json()).toEqual({ others: 1, events: [], last: 1 });
    expect((await a.request('/api/here', post({ slug: 'zzz', id: A }))).status).toBe(400);
    expect((await a.request('/api/here', post('{'))).status).toBe(400);
  });

  it('counts knocks and replies that were passed on, per Japan day', async () => {
    const a = app();
    // Alone: a knock has nobody to hear it and is not counted.
    await a.request('/api/here', post({ slug: 'daiya', id: A, kind: 'knock' }));
    await a.request('/api/here', post({ slug: 'daiya', id: B }));
    await a.request('/api/here', post({ slug: 'daiya', id: A, kind: 'knock' }));
    await a.request('/api/here', post({ slug: 'daiya', id: B, kind: 'reply' }));
    // Too soon after the last one: not passed on, not counted.
    await a.request('/api/here', post({ slug: 'daiya', id: B, kind: 'reply' }));
    const day = new Date(1000 + 9 * 3_600_000).toISOString().slice(0, 10);
    expect(await (await a.request(`/api/here/signals?day=${day}`)).json()).toEqual({ day, knocks: 1, replies: 1 });
    const yesterday = (await (await a.request('/api/here/signals?day=bad')).json()) as { day: string; knocks: number };
    expect(yesterday).toEqual({ day: '1969-12-31', knocks: 0, replies: 0 });
  });
});

describe('here (browser side)', () => {
  it('makes ids the server accepts', () => {
    expect(newHereId()).toMatch(/^[a-z0-9]{20}$/);
    expect(newHereId(() => 0.999999)).toBe('9'.repeat(20));
  });

  it('says how many are here and what happened', () => {
    expect(hereLine(0)).toContain('あなただけ');
    expect(hereLine(2)).toContain('2人');
    expect(signalText('knock')).toContain('合図');
    expect(signalText('reply')).toContain('返って');
    expect(signalText('solve')).toContain('解きました');
    expect(signalText('round')).toContain('遊び終えました');
  });

  it('reads yesterday\'s signals for the home page', () => {
    expect(signalsStat({ knocks: 7, replies: 3 })).toEqual({ replies: 3, note: '送られたのは7回' });
    expect(signalsStat({ knocks: 0, replies: 0 })?.note).toBe('だれも送らなかった');
    expect(signalsStat({ knocks: '1', replies: 0 })).toBeNull();
    expect(signalsStat(null)).toBeNull();
  });

  it('draws at most a few dots', () => {
    expect(dotCount(3)).toEqual({ dots: 3, more: 0 });
    expect(dotCount(12)).toEqual({ dots: 7, more: 5 });
    expect(dotCount(-1)).toEqual({ dots: 0, more: 0 });
  });

  it('calls faster with company, slower after errors, and answers recent knocks', () => {
    expect(nextDelay(0, false)).toBeGreaterThan(nextDelay(1, false));
    expect(nextDelay(1, true)).toBeGreaterThanOrEqual(30_000);
    expect(knockKind(null, 0)).toBe('knock');
    expect(knockKind(0, 5_000)).toBe('reply');
    expect(knockKind(0, 60_000)).toBe('knock');
    expect(KNOCK_GAP_MS).toBe(SERVER_GAP);
  });
});
