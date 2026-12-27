import { describe, expect, it } from 'vitest';
import { createApi } from '../server/api.ts';
import { openDb } from '../server/db.ts';
import { createRateLimiter } from '../server/guard.ts';
import { timeRoute } from '../server/routes/time.ts';
import {
  KINDS, MAX_ROWS, clockSec, counter, fromHash, hourWords, kindOf, leftWords, loud, markOf, nextMidnight, nextRow, nextYear, offsetOf, offsetWords,
  phaseOf, placeNow, practice, pressAt, sendText, toHash, wayOf, type Row,
} from '../src/lib/reiji';
import { reijiRow } from '../src/lib/rusu';

const song: Row = { kind: 'uta', name: '', lead: 72 };
const soba: Row = { kind: 'soba', name: '', lead: 480 };
const now = new Date(2026, 11, 27, 21, 30, 5, 400).getTime();
const year = nextYear(now);

describe('0時ちょうどに、サビ', () => {
  it('finds the press before the turn of the year', () => {
    expect(new Date(year).getFullYear()).toBe(2027);
    expect(clockSec(pressAt(year, song))).toBe('23:58:48');
    expect(clockSec(nextMidnight(now))).toBe('0:00:00');
    expect(new Date(nextMidnight(now)).getDate()).toBe(28);
    expect(nextYear(year)).toBe(new Date(2028, 0, 1).getTime());
  });
  it('knows what comes next, and where a song has to be when the press was missed', () => {
    const at = pressAt(year, soba);
    expect(nextRow(year, [song, soba], at - 1)).toBe(soba);
    expect(nextRow(year, [song, soba], at)).toBe(song);
    expect(nextRow(year, [song], year)).toBeUndefined();
    expect([at - 61_000, at - 60_000, at, year].map((t) => phaseOf(year, soba, t))).toEqual(['wait', 'soon', 'on', 'done']);
    expect(placeNow(year, song, year - 30_000)).toBe(42);
    expect(wayOf(year, song, year - 36_000)).toBe(0.5);
    expect(wayOf(year, song, year + 5)).toBe(1);
  });
  it('practises on a whole second, with time to get ready', () => {
    const t = practice(now, song);
    expect(t % 1000).toBe(0);
    const wait = pressAt(t, song) - now;
    expect(wait).toBeGreaterThanOrEqual(12_000);
    expect(wait).toBeLessThan(13_000);
  });
  it('writes times the way a clock and a player do', () => {
    expect([counter(72), counter(6150), counter(59.9)]).toEqual(['1:12', '1:42:30', '0:59']);
    expect(hourWords(year)).toBe('0時');
    expect(hourWords(new Date(2026, 0, 1, 20, 30).getTime())).toBe('20時30分');
    expect([leftWords(900), leftWords(70_000), leftWords(3_700_000), leftWords(90_000_000)]).toEqual(['あと1秒', 'あと1分10秒', 'あと1時間1分', 'あと1日と1時間']);
  });
  it('trusts the quickest answer about the time', () => {
    const slow = { sent: 0, got: 900, there: 5000 };
    const quick = { sent: 1000, got: 1040, there: 3020 };
    expect(offsetOf([slow, quick])).toBe(2000);
    expect(offsetOf([])).toBeUndefined();
    expect(offsetWords(2000)).toContain('2.0秒おくれて');
    expect(offsetWords(-120_000)).toContain('2分進んで');
    expect(offsetWords(100)).toContain('と合っています');
    expect(offsetWords(undefined)).toContain('この端末の時計で');
  });
  it('goes into a link and comes out again, and nothing else does', () => {
    const rows: Row[] = [{ kind: 'uta', name: 'A.B & C＃1', lead: 72 }, soba];
    expect(fromHash(toHash(year, rows))).toEqual({ target: year, rows });
    for (const bad of ['', '#t=1', '#r=uta.72.', '#t=x&r=uta.72.', '#t=1798729200&r=nani.72.', '#t=1798729200&r=uta.-4.', '#t=99999999999&r=uta.72.']) expect(fromHash(bad), bad).toBeUndefined();
    const long = fromHash(`#t=1798729200${`&r=uta.999999.${'あ'.repeat(50)}`.repeat(9)}`)!;
    expect(long.rows).toHaveLength(MAX_ROWS);
    expect(long.rows[0]).toMatchObject({ lead: 21_599, name: 'あ'.repeat(20) });
  });
  it('says in the message who has to press what and when, first things first', () => {
    const text = sendText(year, [{ ...song, name: 'うちの歌' }, soba]);
    expect(text.split('\n')).toEqual(['0時ちょうどに、みんなで合わせよう。', '23:52:00 お湯を入れる', '23:58:48 うちの歌：再生を押す', '0時 完食・うちの歌のサビ！']);
    expect(markOf(song)).toBe('サビ');
  });
  it('is quiet before the moment and loud from it on', () => {
    for (const k of KINDS) for (let u = 0; u < 1; u += 0.01) expect(loud(k.id, 3, u)).toBeLessThan(loud(k.id, 3, 1.01));
    expect(kindOf('soba').skips).toBe(false);
    expect(clockSec(pressAt(year, { kind: 'gohan', name: '', lead: kindOf('gohan').usual }))).toBe('23:10:00');
  });
  it('is told on the home page on the last day only, to whom has used it', () => {
    const raw = JSON.stringify({ rows: [song, soba] });
    expect(reijiRow(raw, new Date(2026, 11, 31, 18))).toMatchObject({ line: '今夜23:52:00にお湯を入れる', more: '完食が0時に来ます' });
    expect(reijiRow(raw, new Date(2026, 11, 31, 23, 59, 50))).toBeUndefined();
    for (const [kept, day] of [[raw, 30], [null, 31], ['{', 31], ['{}', 31]] as const) expect(reijiRow(kept, new Date(2026, 11, day, 18))).toBeUndefined();
  });
  it('the server says what time it is', async () => {
    const api = createApi({ db: openDb(null, []), limiter: createRateLimiter({ limit: 9, windowMs: 1000 }) }, [timeRoute(() => 1234)]);
    const res = await api.request('/time');
    expect(await res.json()).toEqual({ now: 1234 });
    expect(res.headers.get('cache-control')).toBe('no-store');
  });
});
