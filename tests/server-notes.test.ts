import { readdirSync } from 'node:fs';
import { Hono } from 'hono';
import { describe, expect, it } from 'vitest';
import { createApi } from '../server/api.ts';
import { openDb } from '../server/db.ts';
import { createRateLimiter } from '../server/guard.ts';
import { migrations } from '../server/migrations.ts';
import { NOTES_PER_DAY, cleanNote, hiddenFromFile, notesRoute, parseNote } from '../server/routes/notes.ts';

const pages = new Set(['log', 'oshiire']);
const writer = 'abcdefghijklmnop1234';
const NOW = Date.parse('2026-12-20T03:00:00Z');

function app(hidden: ReadonlySet<number> = new Set(), clock = () => NOW) {
  const db = openDb(null, migrations);
  const api = createApi({ db, limiter: createRateLimiter({ limit: 1000, windowMs: 60_000 }) }, [
    notesRoute(() => pages, () => hidden, clock),
  ]);
  const root = new Hono().route('/api', api);
  const post = (body: unknown) =>
    root.request('/api/notes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: 'http://localhost', Host: 'localhost' },
      body: JSON.stringify(body),
    });
  const inbox = async () => (await (await root.request('/api/notes/inbox')).json()) as { notes: { id: number; body: string }[] };
  const mine = (body: unknown) =>
    root.request('/api/notes/mine', { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: 'http://localhost', Host: 'localhost' }, body: JSON.stringify(body) });
  return { post, inbox, mine };
}

describe('cleanNote', () => {
  it('trims and keeps short plain text', () => {
    expect(cleanNote('  ボタンが小さい\n\n\n\nです ')).toBe('ボタンが小さい\n\nです');
  });
  it('refuses empty, too long, links and banned words', () => {
    expect(cleanNote('   ')).toBeUndefined();
    expect(cleanNote('あ'.repeat(141))).toBeUndefined();
    expect(cleanNote('あ'.repeat(140))).toBe('あ'.repeat(140));
    expect(cleanNote('見て https://example.com')).toBeUndefined();
    expect(cleanNote('example.com を見て')).toBeUndefined();
    expect(cleanNote('し ね')).toBeUndefined();
    expect(cleanNote(3)).toBeUndefined();
  });
});

describe('parseNote', () => {
  it('needs a known page and a browser id', () => {
    expect(parseNote({ page: 'log', body: 'よい', writer }, pages)).toEqual({ page: 'log', body: 'よい', writer });
    expect(parseNote({ page: 'nope', body: 'よい', writer }, pages)).toBeUndefined();
    expect(parseNote({ page: 'stories-otsuresama', body: 'よい', writer }, pages)?.page).toBe('stories-otsuresama');
    expect(parseNote({ page: `stories-${'a'.repeat(80)}`, body: 'よい', writer }, pages)).toBeUndefined();
    expect(parseNote({ page: 'log', body: 'よい', writer: 'x' }, pages)).toBeUndefined();
    expect(parseNote(null, pages)).toBeUndefined();
  });
});

it('takes a note from every room of the site', () => {
  const rooms = readdirSync('src/pages').filter((f) => !/\.ts$|^404/.test(f)).map((f) => f.replace(/\.astro$/, '').replace('index', 'home'));
  expect(rooms.length).toBeGreaterThan(18);
  expect(rooms.filter((page) => !parseNote({ page, body: 'よい', writer }, pages))).toEqual([]);
});

describe('/api/notes', () => {
  it('keeps a note and lists it in the inbox without the writer', async () => {
    const { post, inbox } = app();
    const res = await post({ page: 'oshiire', body: '影が見えにくい', writer });
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ id: 1, day: '2026-12-20' });
    const { notes } = await inbox();
    expect(notes).toEqual([{ id: 1, day: '2026-12-20', page: 'oshiire', body: '影が見えにくい' }]);
  });

  it('tells a browser the numbers of its own notes, and nothing else', async () => {
    const { post, mine } = app();
    await post({ page: 'log', body: 'わたし', writer });
    await post({ page: 'log', body: 'ほかの人', writer: 'zzzzzzzzzzzzzzzz9999' });
    await post({ page: 'log', body: 'わたし2', writer });
    expect(await (await mine({ writer })).json()).toEqual({ ids: [3, 1] });
    expect(await (await mine({ writer: 'nobodynobodynobody12' })).json()).toEqual({ ids: [] });
    for (const bad of [{}, null, { writer: 'x' }, { writer: 3 }]) expect((await mine(bad)).status).toBe(400);
  });

  it('refuses bad notes and stops after the daily limit', async () => {
    const { post } = app();
    expect((await post({ page: 'log', body: 'http://a.b', writer })).status).toBe(400);
    for (let i = 0; i < NOTES_PER_DAY; i++) expect((await post({ page: 'log', body: `${i}`, writer })).status).toBe(200);
    expect((await post({ page: 'log', body: 'もう1つ', writer })).status).toBe(429);
  });

  it('leaves hidden and old notes out of the inbox', async () => {
    let now = NOW - 8 * 86_400_000;
    const { post, inbox } = app(new Set([2]), () => now);
    await post({ page: 'log', body: '古い', writer });
    now = NOW;
    await post({ page: 'log', body: '隠す', writer });
    await post({ page: 'log', body: '新しい', writer });
    expect((await inbox()).notes.map((n) => n.body)).toEqual(['新しい']);
  });

  it('reads the hidden list from its file, and falls back to none', () => {
    expect(hiddenFromFile()().size).toBe(0);
    expect(hiddenFromFile(new URL('file:///nonexistent.json'))().size).toBe(0);
  });
});
