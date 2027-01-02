import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { ROOM_HOUSES, ROOM_PINES, SLEEPS_THROUGH } from '../src/lib/room-houses';
import { ALL_DOORS, DOORS, doorOf, roomsOn, todayRooms } from '../src/lib/doors';

describe('the doors of the site', () => {
  const rooms = ALL_DOORS.flatMap((d) => d.rooms);

  it('are five in the header, each a word of at most three letters', () => {
    // Owner request 29: the header had grown to 18 entries. A new kind of work becomes a room behind a door.
    expect(DOORS).toHaveLength(5);
    for (const d of DOORS) {
      expect([...d.label].length, d.label).toBeLessThanOrEqual(3);
      // Under the word stands what is behind it: a visitor could not guess 「見る」 or 「きょう」 alone.
      expect([...(d.hint ?? '')].length, d.label).toBeGreaterThan(0);
      expect([...(d.hint ?? '')].length, d.label).toBeLessThanOrEqual(6);
    }
  });

  it('lead to pages that exist, each behind one door only, with short names', () => {
    expect(new Set(rooms.map((r) => r.path)).size).toBe(rooms.length);
    for (const r of rooms) {
      const at = r.path.slice(0, -1);
      expect(existsSync(`src/pages/${at}.astro`) || existsSync(`src/pages/${at}/index.astro`), r.path).toBe(true);
      expect([...r.label].length, r.label).toBeLessThanOrEqual(9);
      // On a phone the hint stands under the name (12px under 14px) and must not make the button wider.
      if (r.hint) expect([...r.hint].length * 11.6, r.hint).toBeLessThanOrEqual([...r.label].length * 14 + 20);
    }
    // One row of a phone: letters of 14px, 20px of padding, 6px between.
    for (const d of [...DOORS, ...ALL_DOORS].filter((x) => x.id !== 'ai')) expect(d.rooms.reduce((n, r) => n + [...r.label].length * 14 + 26, -6), d.label).toBeLessThanOrEqual(358);
  });

  it('have a house for every room, no two alike', () => {
    const paths = [...rooms, ...todayRooms('2027-01-05')].filter((r) => !['log/', 'about/'].includes(r.path)).map((r) => r.path);
    for (const p of paths) expect(ROOM_HOUSES[p], p).toBeTruthy();
    expect(new Set(Object.values(ROOM_HOUSES)).size).toBe(Object.keys(ROOM_HOUSES).length);
  });

  it('put pines at every door but the one of the bear, who sleeps through the New Year', () => {
    expect(ROOM_HOUSES[SLEEPS_THROUGH]).toBeTruthy();
    // they stand beside the house (0 to 44 wide), never in it
    const starts = [...ROOM_PINES.matchAll(/M(-?[\d.]+)/g)].map((m) => Number(m[1]));
    expect(starts.every((x) => x < -1 || x > 44)).toBe(true);
  });

  it('give the bear the seat of the newspaper from 2 to 11 January, and keep both behind 「きょう」', () => {
    const labels = (day: string) => todayRooms(day).map((r) => r.label);
    expect(labels('2027-01-01')).toContain('となり町日報');
    expect(labels('2027-01-01')).not.toContain('くまの夢');
    for (const day of ['2027-01-02', '2027-01-03']) {
      expect(labels(day)).toContain('くまの夢');
      expect(labels(day)).not.toContain('となり町日報');
      expect(todayRooms(day).reduce((n, r) => n + [...r.label].length * 14 + 26, -6)).toBeLessThanOrEqual(358);
    }
    expect(labels('2027-01-12')).toEqual(['番組表', 'ラジオ', 'となり町日報']);
    for (const path of ['/kuma/', '/shinbun/', '/kane/']) expect(doorOf('/', path)?.id).toBe('kyou');
  });

  it('take the bell of New Year\'s Eve off the row on 4 January, and put the newspapers there', () => {
    expect(todayRooms('2027-01-03').map((r) => r.path)).toContain('kane/');
    const rooms = todayRooms('2027-01-04');
    expect(rooms.map((r) => r.path)).toEqual(['bangumi/', 'radio/', 'kuma/', 'shinbun/']);
    expect(rooms.reduce((n, r) => n + [...r.label].length * 14 + 26, -6)).toBeLessThanOrEqual(358);
  });

  it('light up on every page behind them, and show their rooms only on the first page of each', () => {
    expect(doorOf('/', '/stories/x/')?.id).toBe('yomu');
    expect(doorOf('/', '/lives/a')?.id).toBe('yomu');
    expect(doorOf('/', '/lives/a/movie/')?.id).toBe('miru');
    expect(doorOf('/', '/mysteries/case/gm/')?.id).toBe('yomu');
    expect(doorOf('/b/', '/b/tags/puzzle/')?.id).toBe('asobu');
    expect(doorOf('/b/', '/b/log/mistakes/')?.id).toBe('ai');
    expect(doorOf('/', '/')).toBeUndefined();
    expect(roomsOn('/', '/zukan')?.id).toBe('miru');
    expect(roomsOn('/', '/zukan/umi/')).toBeUndefined();
    expect(roomsOn('/', '/tools/')).toBeUndefined();
    expect(roomsOn('/', '/log/')).toBeUndefined();
  });
});
