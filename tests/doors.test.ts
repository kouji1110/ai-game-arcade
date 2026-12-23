import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { ALL_DOORS, DOORS, doorOf, roomsOn } from '../src/lib/doors';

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
    }
    // One row of a phone: letters of 14px, 20px of padding, 6px between.
    for (const d of [...DOORS, ...ALL_DOORS].filter((x) => x.id !== 'ai')) expect(d.rooms.reduce((n, r) => n + [...r.label].length * 14 + 26, -6), d.label).toBeLessThanOrEqual(358);
  });

  it('light up on every page behind them, and show their rooms only on the first page of each', () => {
    expect(doorOf('/', '/stories/x/')?.id).toBe('yomu');
    expect(doorOf('/', '/lives/a')?.id).toBe('yomu');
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
