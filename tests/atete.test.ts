import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { openDb } from '../server/db.ts';
import { createApp } from '../server/app.ts';
import { migrations } from '../server/migrations.ts';
import { ateteRoute } from '../server/routes/atete.ts';
import { QUESTIONS, pack, pairOf, unpack, type Answer, type Letter } from '../src/lib/atete';
import { ENDS } from '../src/scripts/atete/art';

const FOUR = [0, 1, 2, 3] as const;

describe('わたしが何て答えたか、当てて', () => {
  it('has four short answers, ten lines and a picture for each', () => {
    for (const [q, one] of QUESTIONS.entries()) {
      expect(new Set(one.answers).size).toBe(4);
      for (const a of one.answers) expect([...a].length, a).toBeLessThanOrEqual(14);
      expect(one.pairs).toHaveLength(10);
      for (const [say, end] of one.pairs) {
        expect([...say].length, say).toBeLessThanOrEqual(60);
        expect(ENDS[q]![end], `${q} ${end}`).toBeTruthy();
      }
    }
  });
  it('tells every two people one thing, whoever began', () => {
    const seen = new Set<string>();
    for (const a of FOUR) for (const b of FOUR) {
      expect(pairOf(0, a, b)).toEqual(pairOf(0, b, a));
      seen.add(pairOf(0, a, b).say);
    }
    expect(seen.size).toBe(10);
  });
  it('reads back every link it writes', () => {
    for (let q = 0; q < QUESTIONS.length; q++) for (const a of FOUR) for (let salt = 0; salt < 32; salt += 5) {
      const ask: Letter = { kind: 'ask', q, a };
      expect(unpack(`#${pack(ask, salt)}`)).toEqual(ask);
      for (const guess of FOUR) for (const b of FOUR) {
        const back: Letter = { kind: 'back', q, a, guess, b: b as Answer };
        expect(unpack(pack(back, salt))).toEqual(back);
      }
    }
  });
  it('still opens links people already hold', () => {
    expect(unpack('#17i2k6v')).toEqual({ kind: 'ask', q: 0, a: 2 });
    expect(unpack('#1khwir7')).toEqual({ kind: 'back', q: 7, a: 3, guess: 1, b: 0 });
  });
  it('opens nothing else', () => {
    const good = pack({ kind: 'ask', q: 3, a: 1 }, 9);
    for (const bad of ['', '#', '#<b>hi</b>', '#1zzzzzz', `${good}0`, good.slice(0, -1), `2${good.slice(1)}`]) expect(unpack(bad), bad).toBeNull();
    // One wrong letter anywhere is noticed.
    for (let i = 1; i < good.length; i++) expect(unpack(good.slice(0, i) + (good[i] === 'a' ? 'b' : 'a') + good.slice(i + 1))).toBeNull();
  });
  it('counts how many a day, and nothing else', async () => {
    const app = createApp({ staticRoot: mkdtempSync(join(tmpdir(), 'atete-')), db: openDb(null, migrations), routes: [ateteRoute(() => Date.UTC(2026, 11, 25, 16))] });
    const post = (body: unknown) => app.request('http://x.test/api/atete', { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: 'http://x.test', Host: 'x.test' }, body: JSON.stringify(body) });
    expect((await post({ kind: 'sent' })).status).toBe(200);
    expect((await post({ kind: 'sent' })).status).toBe(200);
    expect((await post({ kind: 'secret' })).status).toBe(400);
    expect(await (await app.request('http://x.test/api/atete')).json()).toEqual({ days: [{ day: '2026-12-26', kind: 'sent', n: 2 }] });
  });
});
