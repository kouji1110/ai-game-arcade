import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { LAST_SLOT, faults, missed, nextSlot, parseRelay, sealOf, slotAt, waiting, writeLine, type RelayLine } from '../src/lib/relay';
import { PLACES, SHEET, TRACK, placeAt } from '../src/lib/relay-map';
import { relayRow } from '../src/lib/rusu';

const jst = (s: string) => Date.parse(`${s}+09:00`);
const real = parseRelay(readFileSync('src/content/stories/san-jikan-oki.md', 'utf8'));

describe('三時間おきに生きています', () => {
  it('has every line as it was written', () => {
    expect(real.length).toBeGreaterThan(0);
    expect(faults(real)).toEqual([]);
    // The first line, for good: a chain sealed anew from its beginning would not be noticed otherwise.
    expect(real[0]!.seal).toBe('0sekx8i');
  });
  it('notices an old line that was changed, a second line of one hour, and somebody who flies', () => {
    const chain = (rows: [string, number, string][]) => rows.reduce<RelayLine[]>((all, [slot, km, text], i) => [...all, ...parseRelay(writeLine({ slot, km, run: 310 + i, text }, all.at(-1)?.seal ?? ''))], []);
    const good = chain([['2026-12-24T21', 11, 'a'], ['2026-12-25T00', 14, 'b'], ['2026-12-25T06', 14, 'c']]);
    expect(faults(good)).toEqual([]);
    expect(faults(good.map((l, i) => (i ? l : { ...l, text: 'A' })))).toHaveLength(1);
    expect(faults(chain([['2026-12-25T00', 11, 'a'], ['2026-12-25T00', 11, 'b']]))[0]).toContain('2行');
    expect(faults(chain([['2026-12-25T00', 11, 'a'], ['2026-12-25T03', 40, 'b']]))[0]).toContain('速すぎる');
    expect(faults(chain([['2026-12-25T00', 11, 'a'], ['2026-12-25T03', 9, 'b']]))[0]).toContain('へって');
    expect(faults(chain([['2027-01-01T03', 11, 'a']]))[0]).toContain('この時刻');
    expect(sealOf('', good[0]!)).toBe(good[0]!.seal);
  });
  it('knows the hours and what to say under the last line', () => {
    expect(slotAt(jst('2026-12-25T02:59:00'))).toBe('2026-12-25T00');
    expect(nextSlot('2026-12-31T21')).toBe(LAST_SLOT);
    expect(missed('2026-12-24T21', '2026-12-25T06')).toEqual(['2026-12-25T00', '2026-12-25T03']);
    expect(waiting('2026-12-24T21', jst('2026-12-25T01:30:00'))).toEqual({ state: 'coming', slot: '2026-12-25T00' });
    expect(waiting('2026-12-24T21', jst('2026-12-25T05:10:00'))).toEqual({ state: 'late', slot: '2026-12-25T03' });
    expect(waiting('2026-12-31T21', jst('2027-02-01T05:10:00')).slot).toBe(LAST_SLOT);
    expect(waiting(LAST_SLOT, jst('2027-02-01T05:10:00')).state).toBe('over');
  });
  it('tells only those who have read it that more has come', () => {
    expect(relayRow(null, 5)).toBeUndefined();
    expect(relayRow('5', 5)).toBeUndefined();
    expect(relayRow('3', 5)?.fresh).toBe(2);
  });
});

describe('the map after the last line', () => {
  it('goes out from the door and comes back to it, and stays on the sheet', () => {
    expect(Math.hypot(TRACK[0]![0] - TRACK.at(-1)![0], TRACK[0]![1] - TRACK.at(-1)![1])).toBeLessThan(30);
    for (const [x, y] of TRACK) expect(x > 20 && x < SHEET.w - 20 && y > 20 && y < SHEET.h - 20).toBe(true);
  });
  it('sets every thing beside the way at a line of its own, in order, none on top of another', () => {
    const ns = PLACES.map((p) => p.n);
    expect(ns).toEqual([...new Set(ns)].toSorted((a, b) => a - b));
    const at = PLACES.map((p) => placeAt(real[p.n - 1]!.km, p.aside));
    at.forEach((a, i) => at.slice(i + 1, -1).forEach((b) => expect(Math.hypot(a[0] - b[0], a[1] - b[1]), `${PLACES[i]!.name}`).toBeGreaterThan(44)));
  });
});
