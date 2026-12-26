import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { beforeAll, describe, expect, it } from 'vitest';

// 「知らない町のバス停」: the lines and the calendar behind the picture.
const DIR = join(import.meta.dirname, '../public/art/shiranai-teiryujo');
type Bus = { t: number; mark: string; trip: number };
type Stop = {
  number: number; at: number; last: boolean; first: boolean; name: string;
  line: { start: number; count: number; stops: string[]; winterCut: number; ending: boolean; offsets: number[] };
  here(day: string): Bus[]; arrivals(day: string): Bus[]; notes: { title?: string; lines: string[] }[];
};
type Run = Bus & { at: number; day: string };
type World = {
  TEIRYUJO: { stopOf(n: number): Stop; catAt(n: number): string | null; lines: { start: number; count: number }[] };
  TEIRYUJO_BOARD: {
    calendar: { kind(day: number): string; school(day: number): boolean; season(ms: number): string };
    plan(stop: Stop): { next(ms: number): Run | null; ofDay(day: number): Run[]; nextOf(ms: number, kind: string, trip: number): Run | null };
  };
  TEIRYUJO_PLACES: { PLACES: Record<string, unknown>; placeOf(stop: Stop, zone: string, sea: boolean): { place: string } };
  TEIRYUJO_SCENE: { zoneOf(stop: Stop): string };
  TEIRYUJO_WORDS: { ADS: Record<string, string[]>; PLAIN: string[]; adOf(stop: Stop, place: string, base: string): string; fareOf(line: Stop['line'], from: number, to: number): number };
  TEIRYUJO_RIDE: { sightOf(from: Stop, zone: string, sea: boolean, snowy: boolean, ms: number): { kind: string } };
};
const W = globalThis as unknown as World;
const day = (s: string) => Date.parse(`${s}T00:00Z`) / 86_400_000;
const jst = (s: string) => Date.parse(`${s}+09:00`);

beforeAll(() => {
  for (const f of ['lines', 'kit', 'places', 'people', 'scene', 'light', 'board', 'ride-words', 'ride']) new Function(readFileSync(join(DIR, `${f}.js`), 'utf8'))();
});

describe('the network', () => {
  it('gives every number the name and the times it was given in 2026', () => {
    // People keep numbers. If this changes, a random call was added or taken away: put it back.
    const all = [];
    for (let n = 1; n <= 9999; n += 97) {
      const s = W.TEIRYUJO.stopOf(n);
      all.push([s.name, ['weekday', 'sat', 'holiday'].map((d) => s.here(d).map((b) => [b.t, b.mark])), s.notes.map((q) => q.lines)]);
    }
    expect(W.TEIRYUJO.stopOf(7).name).toBe('西田集会所前');
    expect(createHash('sha256').update(JSON.stringify(all)).digest('hex').slice(0, 16)).toBe('f8947ce29af8bab7');
  });

  it('lets the same bus come a few minutes later at the next stop', () => {
    const a = W.TEIRYUJO.stopOf(7), b = W.TEIRYUJO.stopOf(8);
    const later = b.here('weekday').map((x) => x.t - a.here('weekday').find((y) => y.trip === x.trip)!.t);
    expect(new Set(later).size).toBe(1);
    expect(later[0]).toBe(a.line.offsets[a.at + 1]! - a.line.offsets[a.at]!);
  });

  it('has the cat of a notice sitting at another stop of the same line', () => {
    let lost = 0;
    for (const line of W.TEIRYUJO.lines.slice(0, 120)) {
      const numbers = Array.from({ length: line.count }, (_, i) => line.start + i);
      const notices = numbers.filter((n) => W.TEIRYUJO.stopOf(n).notes.some((q) => q.lines[0] === 'ねこを探しています'));
      const seen = numbers.filter((n) => W.TEIRYUJO.catAt(n));
      if (notices.length) expect(seen.length, `line at ${line.start}`).toBeGreaterThan(0);
      else expect(seen).toEqual([]);
      if (notices.length === 1) expect(seen).not.toContain(notices[0]);
      lost += notices.length;
    }
    expect(lost).toBeGreaterThan(20);
  });

  it('has something of its own to stand behind every name', () => {
    const used = new Set<string>();
    for (let n = 1; n <= 9999; n += 3) {
      const s = W.TEIRYUJO.stopOf(n), { place } = W.TEIRYUJO_PLACES.placeOf(s, W.TEIRYUJO_SCENE.zoneOf(s), n % 5 === 0);
      expect(W.TEIRYUJO_PLACES.PLACES[place], `${s.name} → ${place}`).toBeTypeOf('function');
      used.add(place);
    }
    expect([...used].sort()).toEqual(Object.keys(W.TEIRYUJO_PLACES.PLACES).sort());
  });
});

describe('the calendar', () => {
  it('knows the holidays of Japan', () => {
    const { kind } = W.TEIRYUJO_BOARD.calendar;
    for (const d of ['2027-01-01', '2027-01-03', '2027-01-11', '2027-02-11', '2027-03-21', '2027-03-22', '2027-05-05', '2027-07-19', '2027-09-20', '2027-09-23', '2027-10-11', '2026-12-30', '2026-12-27']) expect(kind(day(d)), d).toBe('holiday');
    for (const d of ['2026-12-24', '2026-12-25', '2027-01-04', '2027-04-01']) expect(kind(day(d)), d).toBe('weekday');
    expect(kind(day('2026-12-26'))).toBe('sat');
  });

  it('sends no bus up the mountain before April, and none at all once a line has ended', () => {
    const { plan } = W.TEIRYUJO_BOARD, { stopOf } = W.TEIRYUJO;
    const nishida = plan(stopOf(42)).next(jst('2026-12-24T12:00'))!;
    expect(new Date(nishida.at + 9 * 3_600_000).toISOString().slice(0, 16)).toBe('2027-04-01T08:07');
    expect(plan(stopOf(900)).next(jst('2026-12-24T12:00'))).toBeNull();
  });

  it('finds the bus somebody pressed on the day it runs', () => {
    const stop = W.TEIRYUJO.stopOf(4000), p = W.TEIRYUJO_BOARD.plan(stop), b = stop.here('sat')[3]!;
    const run = p.nextOf(jst('2026-12-24T12:00'), 'sat', b.trip)!;
    expect(run.at).toBe(jst('2026-12-26T00:00') + b.t * 60_000);
    // School buses stay in the garage while there is no school.
    expect(p.ofDay(day('2027-01-05')).some((q) => q.mark === 'school')).toBe(false);
  });
});

describe('the ride', () => {
  it('has a sentence of two lines for every place where a bus stops', () => {
    const { ADS, PLAIN, adOf } = W.TEIRYUJO_WORDS;
    expect(Object.keys(ADS).sort()).toEqual(Object.keys(W.TEIRYUJO_PLACES.PLACES).sort());
    for (let n = 1; n <= 9999; n += 7) {
      const s = W.TEIRYUJO.stopOf(n), where = W.TEIRYUJO_PLACES.placeOf(s, W.TEIRYUJO_SCENE.zoneOf(s), false) as { place: string; base: string };
      const ad = adOf(s, where.place, where.base);
      expect([...ad].length, ad).toBeLessThanOrEqual(36);
      expect(ad).not.toMatch(/[{}]|undefined/);
    }
    expect(PLAIN.every((t) => [...t].length <= 36)).toBe(true);
  });

  it('never costs less to go further, and shows the same thing to everybody at the same hour', () => {
    const { line } = W.TEIRYUJO.stopOf(17);
    const fares = Array.from({ length: line.count }, (_, i) => W.TEIRYUJO_WORDS.fareOf(line, 0, i));
    expect(fares).toEqual([...fares].sort((a, b) => a - b));
    const { sightOf } = W.TEIRYUJO_RIDE, s = W.TEIRYUJO.stopOf(17), at = jst('2026-12-24T18:10');
    expect(sightOf(s, 'forest', false, false, at)).toEqual(sightOf(s, 'forest', false, false, at + 20 * 60_000));
    for (let n = 1; n < 400; n++) expect(['kites', 'scarecrows', 'runner']).not.toContain(sightOf(W.TEIRYUJO.stopOf(n), 'field', false, false, at).kind);
  });
});
