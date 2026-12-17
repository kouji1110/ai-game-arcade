import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Hono } from 'hono';
import { afterAll, describe, expect, it } from 'vitest';
import { createApi } from '../server/api.ts';
import { openDb } from '../server/db.ts';
import { createRateLimiter } from '../server/guard.ts';
import { migrations } from '../server/migrations.ts';
import { dailySlugsFromFile, jstYmd, parseSolve, solvesRoute } from '../server/routes/solves.ts';
import { SOLVED_KEY, markSent, parseSent, postSolveCount, reportSolves, solvedNote, solversLine, unsentSolves } from '../src/lib/solves';
import { VOTER_KEY } from '../src/lib/predictions';

const dirs: string[] = [];
afterAll(() => dirs.forEach((dir) => rmSync(dir, { recursive: true, force: true })));

// 2026-12-17 00:30 in Japan = 2026-12-16 15:30 UTC
const NOW = Date.parse('2026-12-16T15:30:00Z');
const slugs = new Set(['daiya', 'otsuri']);
const solver = 'abcdefghijklmnop1234';

describe('parseSolve', () => {
  it('uses the Japan date', () => {
    expect(jstYmd(NOW)).toBe('2026-12-17');
  });

  it('accepts today and yesterday only, known games and proper ids', () => {
    expect(parseSolve({ day: '2026-12-17', slug: 'daiya', solver }, slugs, NOW)).toEqual({ day: '2026-12-17', slug: 'daiya', solver });
    expect(parseSolve({ day: '2026-12-16', slug: 'daiya', solver }, slugs, NOW)).toBeDefined();
    expect(parseSolve({ day: '2026-12-15', slug: 'daiya', solver }, slugs, NOW)).toBeUndefined();
    expect(parseSolve({ day: '2026-12-18', slug: 'daiya', solver }, slugs, NOW)).toBeUndefined();
    expect(parseSolve({ day: '2026-12-17', slug: 'nope', solver }, slugs, NOW)).toBeUndefined();
    expect(parseSolve({ day: '2026-12-17', slug: 'daiya', solver: 'X!' }, slugs, NOW)).toBeUndefined();
    expect(parseSolve(null, slugs, NOW)).toBeUndefined();
  });

  it('reads the daily games the build wrote, and is empty without the file', () => {
    const dir = mkdtempSync(join(tmpdir(), 'arcade-solves-'));
    dirs.push(dir);
    expect(dailySlugsFromFile(dir)().size).toBe(0);
    const other = mkdtempSync(join(tmpdir(), 'arcade-solves-'));
    dirs.push(other);
    writeFileSync(join(other, 'daily.json'), JSON.stringify({ slugs: ['daiya', 3] }));
    expect([...dailySlugsFromFile(other)()]).toEqual(['daiya']);
  });
});

describe('/api/solves', () => {
  const app = () => {
    const db = openDb(null, migrations);
    const limiter = createRateLimiter({ limit: 100, windowMs: 60_000 });
    return new Hono().route('/api', createApi({ db, limiter }, [solvesRoute(() => slugs, () => NOW)]));
  };
  const post = (body: unknown) => ({
    method: 'POST',
    body: typeof body === 'string' ? body : JSON.stringify(body),
    headers: { 'Content-Type': 'application/json', Origin: 'http://localhost', Host: 'localhost' },
  });

  it('counts each browser once per day and game', async () => {
    const a = app();
    await a.request('/api/solves', post({ day: '2026-12-17', slug: 'daiya', solver }));
    await a.request('/api/solves', post({ day: '2026-12-17', slug: 'daiya', solver }));
    const res = await a.request('/api/solves', post({ day: '2026-12-17', slug: 'daiya', solver: 'zzzzzzzzzzzzzzzz' }));
    expect(await res.json()).toEqual({ day: '2026-12-17', slug: 'daiya', count: 2 });
    await a.request('/api/solves', post({ day: '2026-12-16', slug: 'otsuri', solver }));
    expect(await (await a.request('/api/solves?day=2026-12-17')).json()).toEqual({ day: '2026-12-17', counts: { daiya: 2 } });
    expect(await (await a.request('/api/solves')).json()).toEqual({ day: '2026-12-17', counts: { daiya: 2 } });
  });

  it('refuses bad bodies', async () => {
    const a = app();
    expect((await a.request('/api/solves', post('{'))).status).toBe(400);
    expect((await a.request('/api/solves', post({ day: '2020-01-01', slug: 'daiya', solver }))).status).toBe(400);
  });
});

describe('solves in the browser', () => {
  it('finds finished days not sent yet and remembers sent ones', () => {
    const finished = { daiya: ['2026-12-15', '2026-12-16', '2026-12-17'], otsuri: ['2026-12-17'] };
    const sent = ['2026-12-16:daiya'];
    expect(unsentSolves(finished, sent, '2026-12-17')).toEqual([
      { day: '2026-12-17', slug: 'daiya' },
      { day: '2026-12-17', slug: 'otsuri' },
    ]);
    expect(markSent(sent, [{ day: '2026-12-17', slug: 'otsuri' }])).toEqual(['2026-12-16:daiya', '2026-12-17:otsuri']);
    expect(parseSent('["2026-12-17:daiya", 3, "bad"]')).toEqual(['2026-12-17:daiya']);
    expect(parseSent('{')).toEqual([]);
  });

  it('words the count plainly', () => {
    expect(solversLine(0, false)).toBe('今日はまだだれも解いていません');
    expect(solversLine(0, true)).toBe('');
    expect(solversLine(0, false, true)).toBe('');
    expect(solversLine(3, false, true)).toBe('今日 3人が解きました');
    expect(solversLine(1, true)).toBe('今日解いたのは、まだあなただけです');
    expect(solversLine(5, true)).toBe('今日 5人が解きました');
  });

  it('reports once, keeps failed ones for later', async () => {
    const data = new Map<string, string>([['arcade:daily:daiya', '["2026-12-17"]'], ['arcade:daily:otsuri', '["2026-12-17"]']]);
    const store = { getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => void data.set(k, v) };
    const sent: string[] = [];
    const send = async (b: { slug: string; solver: string }) => {
      sent.push(b.slug);
      return b.slug === 'daiya';
    };
    expect(await reportSolves(['daiya', 'otsuri'], '2026-12-17', store, send)).toBe(1);
    expect(data.get(VOTER_KEY)).toMatch(/^[a-z0-9]{24}$/);
    expect(JSON.parse(data.get(SOLVED_KEY)!)).toEqual(['2026-12-17:daiya']);
    expect(await reportSolves(['daiya', 'otsuri'], '2026-12-17', store, send)).toBe(0);
    expect(sent).toEqual(['daiya', 'otsuri', 'otsuri']);
    const broken = { getItem: () => { throw new Error('x'); }, setItem: () => undefined };
    expect(await reportSolves(['daiya'], '2026-12-17', broken, send)).toBe(0);
  });
});

describe('solvedNote', () => {
  it('names the place when just counted, else the day total', () => {
    expect(solvedNote(1, 1)).toBe('今日いちばん先に解きました');
    expect(solvedNote(7, 7)).toBe('今日 7人目に解きました');
    expect(solvedNote(null, 4)).toBe('今日 4人が解きました');
    expect(solvedNote(null, 1)).toBe('今日解いたのは、まだあなただけです');
    expect(solvedNote(0, 0)).toBe('今日解いたのは、まだあなただけです');
  });
});

describe('postSolveCount', () => {
  const body = { day: '2026-12-17', slug: 'daiya', solver };
  const stub = (res: Response) => {
    const real = globalThis.fetch;
    globalThis.fetch = (async () => res) as typeof fetch;
    return () => {
      globalThis.fetch = real;
    };
  };

  it('returns the count from the server, or null when refused', async () => {
    let undo = stub(new Response(JSON.stringify({ count: 3 }), { status: 200 }));
    expect(await postSolveCount(body)).toBe(3);
    undo();
    undo = stub(new Response('{}', { status: 400 }));
    expect(await postSolveCount(body)).toBeNull();
    undo();
    undo = stub(new Response('not json', { status: 200 }));
    expect(await postSolveCount(body)).toBe(0);
    undo();
  });
});
