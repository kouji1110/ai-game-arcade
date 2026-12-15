import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Hono } from 'hono';
import { afterAll, describe, expect, it } from 'vitest';
import { createApi } from '../server/api.ts';
import { openDb } from '../server/db.ts';
import { createRateLimiter } from '../server/guard.ts';
import { migrations } from '../server/migrations.ts';
import { openKeysFromFile, parsePrediction, predictionsRoute } from '../server/routes/predictions.ts';

const dirs: string[] = [];
afterAll(() => dirs.forEach((dir) => rmSync(dir, { recursive: true, force: true })));

const open = new Set(['90-1', '90-2']);
const voter = 'abcdefghijklmnop1234';

describe('parsePrediction', () => {
  it('accepts a guess on an open promise', () => {
    expect(parsePrediction({ pledge: '90-1', voter, choice: 'keep' }, open)).toEqual({ pledge: '90-1', voter, choice: 'keep' });
  });

  it('refuses settled promises, odd ids and odd choices', () => {
    expect(parsePrediction({ pledge: '83-1', voter, choice: 'keep' }, open)).toBeUndefined();
    expect(parsePrediction({ pledge: '90-1', voter: 'Short!', choice: 'keep' }, open)).toBeUndefined();
    expect(parsePrediction({ pledge: '90-1', voter, choice: 'maybe' }, open)).toBeUndefined();
    expect(parsePrediction(null, open)).toBeUndefined();
    expect(parsePrediction('x', open)).toBeUndefined();
  });
});

describe('openKeysFromFile', () => {
  it('reads the ids the build wrote, and is empty without the file', () => {
    const dir = mkdtempSync(join(tmpdir(), 'arcade-pred-'));
    dirs.push(dir);
    expect(openKeysFromFile(dir)().size).toBe(0);
    const other = mkdtempSync(join(tmpdir(), 'arcade-pred-'));
    dirs.push(other);
    writeFileSync(join(other, 'promises.json'), JSON.stringify({ open: ['91-1', 3] }));
    expect([...openKeysFromFile(other)()]).toEqual(['91-1']);
  });
});

describe('/api/predictions', () => {
  const build = () => {
    const db = openDb(null, migrations);
    const limiter = createRateLimiter({ limit: 100, windowMs: 60_000 });
    return new Hono().route('/api', createApi({ db, limiter }, [predictionsRoute(() => open)]));
  };
  const post = (body: unknown) => ({
    method: 'POST',
    body: typeof body === 'string' ? body : JSON.stringify(body),
    headers: { 'Content-Type': 'application/json', Origin: 'http://localhost', Host: 'localhost' },
  });

  it('counts one guess per browser, which can be changed', async () => {
    const app = build();
    await app.request('/api/predictions', post({ pledge: '90-1', voter, choice: 'keep' }));
    await app.request('/api/predictions', post({ pledge: '90-1', voter: 'zzzzzzzzzzzzzzzz', choice: 'keep' }));
    const res = await app.request('/api/predictions', post({ pledge: '90-1', voter, choice: 'break' }));
    expect(await res.json()).toEqual({ pledge: '90-1', tally: { keep: 1, break: 1 } });
    await app.request('/api/predictions', post({ pledge: '90-2', voter, choice: 'keep' }));
    const all = await (await app.request('/api/predictions')).json();
    expect(all).toEqual({ tallies: { '90-1': { keep: 1, break: 1 }, '90-2': { keep: 1, break: 0 } } });
  });

  it('refuses bad guesses and broken bodies', async () => {
    const app = build();
    expect((await app.request('/api/predictions', post({ pledge: '1-1', voter, choice: 'keep' }))).status).toBe(400);
    expect((await app.request('/api/predictions', post('{not json'))).status).toBe(400);
  });
});
