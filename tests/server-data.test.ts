import { existsSync, mkdtempSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Hono } from 'hono';
import { afterAll, describe, expect, it } from 'vitest';
import { createApi, type ApiRoute } from '../server/api.ts';
import { createApp } from '../server/app.ts';
import { backupDb, dbBytes, migrate, openDb } from '../server/db.ts';
import { clientKey, createRateLimiter, sameOrigin } from '../server/guard.ts';
import { migrations } from '../server/migrations.ts';

const dirs: string[] = [];
const tempDir = () => {
  const dir = mkdtempSync(join(tmpdir(), 'arcade-data-'));
  dirs.push(dir);
  return dir;
};
afterAll(() => dirs.forEach((dir) => rmSync(dir, { recursive: true, force: true })));

const testMigrations = [
  { id: '001-votes', sql: 'create table votes (choice text primary key, count integer not null)' },
];

describe('openDb and migrate', () => {
  it('applies each migration once, in order', () => {
    const db = openDb(null, testMigrations);
    db.prepare('insert into votes values (?, ?)').run('a', 1);
    migrate(db, testMigrations);
    expect(db.prepare('select count(*) as n from schema_migrations').get()).toEqual({ n: 1 });
    expect(db.prepare('select count from votes').get()).toEqual({ count: 1 });
  });

  it('keeps the file and its data between openings', () => {
    const file = join(tempDir(), 'arcade.db');
    openDb(file, testMigrations).prepare('insert into votes values (?, ?)').run('b', 2);
    expect(openDb(file, testMigrations).prepare('select * from votes').all()).toEqual([{ choice: 'b', count: 2 }]);
  });

  it('rolls a failed migration back and leaves it unrecorded', () => {
    const db = openDb(null, []);
    const bad = [{ id: '001-bad', sql: 'create table t (x integer); this is not sql' }];
    expect(() => migrate(db, bad)).toThrow();
    expect(db.prepare("select count(*) as n from sqlite_master where name = 't'").get()).toEqual({ n: 0 });
    expect(db.prepare('select count(*) as n from schema_migrations').get()).toEqual({ n: 0 });
  });

  it('measures the size of the database', () => {
    expect(dbBytes(openDb(null, testMigrations))).toBeGreaterThan(0);
  });
});

describe('the site migrations', () => {
  it('have unique ids in order', () => {
    const ids = migrations.map((m) => m.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect([...ids].sort()).toEqual(ids);
  });

  // An image that fails its health check is rolled back, and the old code then runs on the
  // new schema. Only adding tables, columns and indexes keeps the old code working.
  it('only add to the schema, never drop or rename', () => {
    for (const m of migrations) {
      expect(m.sql, m.id).not.toMatch(/\b(drop|rename)\b/i);
    }
  });

  it('apply cleanly to an empty database', () => {
    expect(() => openDb(null, migrations)).not.toThrow();
  });
});

describe('backupDb', () => {
  it('writes one copy a day and keeps the newest ones', () => {
    const dir = tempDir();
    const db = openDb(null, testMigrations);
    db.prepare('insert into votes values (?, ?)').run('c', 3);
    for (const day of ['2026-12-01', '2026-12-02', '2026-12-03', '2026-12-03']) backupDb(db, dir, day, 2);
    expect(readdirSync(dir).sort()).toEqual(['arcade-2026-12-02.db', 'arcade-2026-12-03.db']);
    const copy = openDb(join(dir, 'arcade-2026-12-03.db'), testMigrations);
    expect(copy.prepare('select * from votes').all()).toEqual([{ choice: 'c', count: 3 }]);
  });

  it('does nothing without a folder', () => {
    expect(backupDb(openDb(null, []), join(tempDir(), 'missing'), '2026-12-01')).toBeUndefined();
    expect(existsSync(join(tempDir(), 'missing'))).toBe(false);
  });
});

describe('guard', () => {
  it('lets a key through up to the limit within a window', () => {
    const limiter = createRateLimiter({ limit: 2, windowMs: 1000 });
    expect([limiter.take('a', 0), limiter.take('a', 10), limiter.take('a', 20)]).toEqual([true, true, false]);
    expect(limiter.take('b', 20)).toBe(true);
    expect(limiter.take('a', 1000)).toBe(true);
  });

  it('forgets old keys when it holds too many', () => {
    const limiter = createRateLimiter({ limit: 1, windowMs: 1000, maxKeys: 2 });
    limiter.take('a', 0);
    limiter.take('b', 0);
    limiter.take('c', 2000);
    expect(limiter.size()).toBe(1);
  });

  it('accepts only requests sent from this site', () => {
    expect(sameOrigin('https://ai.degucha.com', 'ai.degucha.com')).toBe(true);
    expect(sameOrigin('http://localhost:3000', 'localhost:3000')).toBe(true);
    expect(sameOrigin('https://evil.example', 'ai.degucha.com')).toBe(false);
    expect(sameOrigin(undefined, 'ai.degucha.com')).toBe(false);
    expect(sameOrigin('null', 'ai.degucha.com')).toBe(false);
  });

  it('keys visitors by the address nginx passes on, never storing it', () => {
    expect(clientKey('203.0.113.5')).toBe('203.0.113.5');
    expect(clientKey(undefined)).toBe('local');
  });
});

describe('api', () => {
  const votes: ApiRoute = (api, { db }) => {
    api.get('/votes', (c) => c.json(db.prepare('select * from votes order by choice').all()));
    api.post('/votes', async (c) => {
      const { choice } = await c.req.json<{ choice: string }>();
      db.prepare('insert into votes values (?, 1) on conflict(choice) do update set count = count + 1').run(choice);
      return c.json({ ok: true });
    });
  };
  const build = (opts: { limit?: number; maxBytes?: number } = {}) => {
    const db = openDb(null, testMigrations);
    const limiter = createRateLimiter({ limit: opts.limit ?? 100, windowMs: 60_000 });
    const app = new Hono().route('/api', createApi({ db, limiter, maxBytes: opts.maxBytes }, [votes]));
    return { app, db };
  };
  const post = (body: unknown, headers: Record<string, string> = {}) => ({
    method: 'POST',
    body: JSON.stringify(body),
    headers: { 'Content-Type': 'application/json', Origin: 'http://localhost', Host: 'localhost', ...headers },
  });

  it('stores what a route writes and reads it back', async () => {
    const { app } = build();
    expect((await app.request('/api/votes', post({ choice: 'a' }))).status).toBe(200);
    await app.request('/api/votes', post({ choice: 'a' }));
    const res = await app.request('/api/votes');
    expect(await res.json()).toEqual([{ choice: 'a', count: 2 }]);
    expect(res.headers.get('Cache-Control')).toBe('no-store');
  });

  it('refuses writes from other sites', async () => {
    const { app } = build();
    expect((await app.request('/api/votes', post({ choice: 'a' }, { Origin: 'https://evil.example' }))).status).toBe(403);
  });

  it('slows down a visitor who writes too often', async () => {
    const { app } = build({ limit: 1 });
    const ip = { 'X-Real-IP': '203.0.113.9' };
    expect((await app.request('/api/votes', post({ choice: 'a' }, ip))).status).toBe(200);
    expect((await app.request('/api/votes', post({ choice: 'a' }, ip))).status).toBe(429);
  });

  it('refuses large bodies', async () => {
    const { app } = build();
    expect((await app.request('/api/votes', post({ choice: 'x'.repeat(20_000) }))).status).toBe(413);
  });

  it('stops writing when the database is full', async () => {
    const { app } = build({ maxBytes: 1 });
    expect((await app.request('/api/votes', post({ choice: 'a' }))).status).toBe(507);
  });

  it('answers unknown api paths with json 404', async () => {
    const { app } = build();
    const res = await app.request('/api/nope', post({}));
    expect(res.status).toBe(404);
    expect(await res.json()).toEqual({ error: 'not found' });
  });
});

describe('createApp with data', () => {
  it('mounts the api and still refuses writes to pages', async () => {
    const db = openDb(null, testMigrations);
    const ping: ApiRoute = (api) => api.post('/ping', (c) => c.json({ pong: true }));
    const app = createApp({ staticRoot: tempDir(), db, routes: [ping] });
    const headers = { Origin: 'http://localhost', Host: 'localhost' };
    expect(await (await app.request('/api/ping', { method: 'POST', headers })).json()).toEqual({ pong: true });
    expect((await app.request('/games/', { method: 'POST', headers })).status).toBe(405);
    expect((await app.request('/healthz')).status).toBe(200);
  });
});
