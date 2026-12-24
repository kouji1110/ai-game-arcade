import { describe, expect, it } from 'vitest';
import { slotNumber, soundSlotOf } from '../src/lib/radio/schedule';
import { SPOTS, STAY, noisesOf, spotAt, wordsAt } from '../src/lib/radio/sounds';

const FROM = slotNumber(Date.parse('2026-12-24T00:00:00+09:00') / 1000);
const DAYS = Array.from({ length: (30 * 24 * 7) / STAY }, (_, i) => FROM + i * STAY);

describe('町の音: the microphone in the town', () => {
  it('stays ten minutes, never twice running in one place, and only where something is to be heard', () => {
    const met = new Map<string, number>();
    for (const [i, n] of DAYS.entries()) {
      const spot = spotAt(n);
      const hour = Math.floor(n / 30) % 24;
      expect(hour >= spot.open[0] && hour < spot.open[1], `${spot.name} at ${hour}`).toBe(true);
      for (let k = 1; k < STAY; k++) expect(spotAt(n + k)).toBe(spot);
      if (i) expect(spotAt(n - 1), `${hour}:00`).not.toBe(spot);
      met.set(spot.id, (met.get(spot.id) ?? 0) + 1);
    }
    expect(met.size).toBe(SPOTS.length);
    expect(Math.min(...met.values())).toBeGreaterThan(15);
  });

  it('writes one short line for every two minutes', () => {
    for (const s of SPOTS) {
      expect(s.words.length).toBe(STAY);
      for (const w of s.words) expect(w.length, w).toBeLessThanOrEqual(42);
    }
    expect(new Set(DAYS.slice(0, 1).flatMap((n) => [0, 1, 2, 3, 4].map((k) => wordsAt(n + k)))).size).toBe(STAY);
  });

  it('makes sounds a phone can play: in order, inside the slot, not too many, never silent for long', () => {
    for (const n of DAYS.slice(0, 144))
      for (const sky of ['clear', 'rain', 'wind', 'snow'] as const) {
        const all = noisesOf(n, sky);
        expect(all).toEqual(noisesOf(n, sky));
        expect(all.length).toBeLessThan(1300);
        expect(all.every((x, i) => x.at < 120 && x.gain > 0 && x.from > 40 && x.to > 40 && x.from < 9000 && (!i || x.at >= all[i - 1].at))).toBe(true);
        const beds = all.filter((x) => x.len > 4);
        for (let t = 1; t < 119; t++) expect(beds.some((x) => x.at <= t && x.at + x.len >= t)).toBe(true);
      }
    expect(soundSlotOf(FROM).lines).toEqual([]);
  });
});
