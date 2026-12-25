import { describe, expect, it } from 'vitest';
import '../public/play/daiya/rail.js';
import '../public/play/daiya/mornings.js';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const { DaiyaRail: R, DaiyaMornings: DAYS } = globalThis as any;
const kinds = (p: unknown, want: unknown) => R.troubles(p, R.timetable(p, want)).map((t: { kind: string }) => t.kind);
const line = (more = {}) => ({ seg: [6, 6], two: [1, 1, 1], end: 40, trains: [{ c: 0, from: 0, to: 2, start: 0 }, { c: 1, from: 2, to: 0, start: 2 }], ...more });

describe('ダイヤ: 線路が1本の朝', () => {
  it('lines may cross at a station, never between two', () => {
    const p = line();
    expect(kinds(p, R.plain(p))).toEqual(['x']);
    // Red waits in the middle until blue has come out of the single track.
    expect(kinds(p, [[0, 8], [2, 8]])).toEqual([]);
  });

  it('a station with one track lets nobody pass, and a third train finds no room', () => {
    expect(kinds(line({ two: [1, 0, 1] }), [[0, 9], [2, 8]])).toContain('full');
    // Not even when both are there at the same minute only.
    expect(kinds(line({ two: [1, 0, 1] }), [[2, 8], [2, 8]])).toContain('full');
    const three = line({ trains: [{ c: 0, from: 0, to: 2, start: 0 }, { c: 2, from: 0, to: 2, start: 2 }, { c: 1, from: 2, to: 0, start: 4 }] });
    expect(kinds(three, [[0, 12], [2, 13], [4, 10]])).toContain('full');
  });

  it('a wait is soaked up by a later one', () => {
    const p = line();
    expect(R.timetable(p, [[3, 12], [2, 8]])[0]).toMatchObject({ arr: [0, 9, 18], dep: [3, 12] });
  });

  it('sixteen mornings: each has a way, and from the fifth on no single habit finds it', () => {
    expect(DAYS).toHaveLength(16);
    DAYS.forEach((p: { trains: unknown[] }, d: number) => {
      const w = R.solve(p, null, 9000);
      expect(w, `day ${d + 1}`).not.toBeNull();
      expect(kinds(p, w), `day ${d + 1}`).toEqual([]);
      expect(kinds(p, R.plain(p)), `day ${d + 1}`).toContain('x');
      if (d >= 4) for (const h of Object.values(R.HABITS)) expect(R.habit(p, h), `day ${d + 1}`).toBe(R.FAR);
    });
  });
});
