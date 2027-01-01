import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { createApp } from '../server/app.ts';
import { openDb } from '../server/db.ts';
import { migrations } from '../server/migrations.ts';
import { countsRoute } from '../server/routes/counts.ts';
import { countVisit, isArrival, type Arrival } from '../src/lib/visit-count';

const origin = 'https://ai.degucha.com';
const came: Arrival = { type: 'navigate', referrer: 'https://www.google.com/', origin, driven: false };

describe('開かれた回数', () => {
  it('counts somebody coming, and no reload, way back, step inside or driven browser', () => {
    expect([came, { ...came, referrer: '' }, { ...came, referrer: `${origin}.evil.test/` }].map(isArrival)).toEqual([true, true, true]);
    expect([{ ...came, type: 'reload' }, { ...came, type: 'back_forward' }, { ...came, referrer: `${origin}/games/` }, { ...came, driven: true }].map(isArrival)).toEqual([false, false, false, false]);
  });

  it('sends each of the three once', () => {
    const doc = new EventTarget();
    const sent: string[] = [];
    countVisit(doc, came, (k) => sent.push(k));
    for (const type of ['keydown', 'click', 'astro:after-swap', 'click', 'astro:after-swap']) doc.dispatchEvent(new Event(type));
    expect(sent).toEqual(['open', 'touch', 'second']);
    countVisit(doc, { ...came, type: 'reload' }, (k) => sent.push(k));
    expect(sent).toHaveLength(3);
  });

  it('keeps the totals of a Japan day and nothing else', async () => {
    const db = openDb(null, migrations);
    const app = createApp({ staticRoot: mkdtempSync(join(tmpdir(), 'counts-')), db, routes: [countsRoute(() => Date.UTC(2027, 0, 1, 16))] });
    const post = (body: unknown, from = 'http://x.test') => app.request('http://x.test/api/counts', { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: from, Host: 'x.test' }, body: JSON.stringify(body) });
    for (const kind of ['open', 'open', 'touch']) expect((await post({ kind, page: '/games/' })).status).toBe(200);
    expect((await post({ kind: 'who' })).status).toBe(400);
    expect((await post({ kind: 'open' }, 'http://other.test')).status).toBe(403);
    expect(await (await app.request('http://x.test/api/counts')).json()).toEqual({ days: [{ day: '2027-01-02', kind: 'open', n: 2 }, { day: '2027-01-02', kind: 'touch', n: 1 }] });
    expect((db.prepare('select name from pragma_table_info(?)').all('visit_days') as { name: string }[]).map((r) => r.name)).toEqual(['day', 'kind', 'n']);
  });
});
