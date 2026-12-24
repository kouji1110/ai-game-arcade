import { describe, expect, it } from 'vitest';
import { SEATS, aboard, lineAt, scriptOf, tripsOf } from '../src/lib/bus/lap';
import { DRAWN } from '../src/lib/bus/people';
import { MEET, RIDERS } from '../src/lib/bus/riders';
import { mapAt, mapSize } from '../src/lib/bus/on-map';
import { LAP, LAP_WORDS, LEG, STAND, STOPS, busAt, placesAt, stopOf } from '../src/lib/bus/route';
import { blockAt, measure } from '../src/lib/bus/street';
import { PLACES } from '../src/lib/machi';

const jst = (s: string) => Date.parse(`${s}:00+09:00`);
const lapOf = (s: string) => Math.ceil(jst(s) / 1000 / LAP);

describe('3番バス', () => {
  it('goes by the clock, stop after stop, without a jump', () => {
    const start = Math.ceil(jst('2026-12-24T09:00') / 1000 / LAP) * LAP;
    expect(busAt(start * 1000)).toEqual({ lap: start / LAP, stop: 0, t: 0, way: 0 });
    for (const shape of ['wide', 'tall'] as const) {
      let last = mapAt(shape, busAt(start * 1000));
      for (let s = 0.5; s <= LAP; s += 0.5) {
        const at = mapAt(shape, busAt((start + s) * 1000));
        expect(Math.hypot(at.x - last.x, at.y - last.y), `${shape} ${s}`).toBeLessThan(45);
        last = at;
      }
    }
    expect(busAt((start + STAND - 1) * 1000).way).toBe(0);
    expect(busAt((start + LEG - 0.001) * 1000).way).toBeCloseTo(1, 3);
  });

  it('stops at every place of the map once, but for the islets out at sea', () => {
    const onLand = PLACES.filter((p) => !p.district.sea);
    expect(STOPS.flatMap((_, i) => placesAt(i)).length).toBe(onLand.length);
    for (const p of onLand) expect(stopOf(p.ref), p.ref).toBeGreaterThanOrEqual(0);
  });

  it('says how long a lap takes, on the bus as on the page', () => {
    expect(LAP_WORDS).toBe('11分');
    // Somebody aboard says it too, and it went stale once when two stops were added.
    expect(RIDERS.flatMap((r) => r.say).filter((s) => s.includes('1周')).every((s) => s.includes(LAP_WORDS))).toBe(true);
    // 夜勤あけの人 wanted to get off at the stop after his own.
    const yakin = RIDERS.find((r) => r.id === 'yakin')!;
    expect(yakin.off).toContain(`${yakin.to - yakin.from - 1}個前`);
    expect(mapSize('wide')).toEqual([1440, 548 * 14]);
  });

  it('has riders with a body, short lines and a way to go', () => {
    expect(new Set(RIDERS.map((r) => r.id)).size).toBe(RIDERS.length);
    for (const r of RIDERS) {
      expect(DRAWN.has(r.id), r.id).toBe(true);
      expect(r.from, r.id).toBeLessThan(r.to);
      expect(r.to, r.id).toBeLessThan(STOPS.length);
      for (const s of [r.on, r.off]) expect(s.length, s).toBeLessThanOrEqual(34);
      for (const s of r.say) expect(s.length, s).toBeLessThanOrEqual(40);
    }
    for (const [a, b, words] of MEET) {
      expect(RIDERS.some((r) => r.id === a) && RIDERS.some((r) => r.id === b), words).toBe(true);
      expect(words.length, words).toBeLessThanOrEqual(40);
    }
  });

  it('carries the same people for everyone, never too many, and all of them in the end', () => {
    const seen = new Set<string>();
    const first = lapOf('2026-12-24T00:00');
    for (let lap = first; lap < first + 24 * 10; lap++) {
      const trips = tripsOf(lap);
      expect(tripsOf(lap)).toEqual(trips);
      for (const key of ['from', 'to'] as const) expect(new Set(trips.map((t) => t.rider[key])).size).toBe(trips.length);
      STOPS.forEach((_, s) => {
        const on = aboard(trips, s);
        expect(on.length).toBeLessThanOrEqual(SEATS);
        expect(new Set(on.map((t) => t.seat)).size).toBe(on.length);
      });
      for (const t of trips) seen.add(t.rider.id);
    }
    expect([...seen].toSorted()).toEqual(RIDERS.map((r) => r.id).toSorted());
  });

  it('tells one thing at a time, with time to read it', () => {
    const script = scriptOf(tripsOf(lapOf('2026-12-24T15:00')), (s) => (s === 2 ? 'ラジオ' : undefined));
    expect(script.flat().some((l) => l.text === 'ラジオ' && l.driver)).toBe(true);
    for (const lines of script)
      lines.forEach((l, i) => expect((lines[i + 1]?.from ?? LEG) - l.from, l.text).toBeGreaterThanOrEqual(4));
    expect(lineAt(script, 0, STAND + 1)?.text).toContain('峠の茶屋');
  });

  it('leaves the lunch only on Thursday nights', () => {
    const has = (when: string) => tripsOf(lapOf(when)).some((t) => t.rider.id === 'obento');
    const night = (day: string) => Array.from({ length: 46 }, (_, i) => `2026-12-${day}T${20 + Math.floor(i / 12)}:${String((i % 12) * 5).padStart(2, '0')}`);
    expect(night('24').some(has)).toBe(true);
    expect(night('25').some(has)).toBe(false);
    expect(has('2026-12-24T12:00')).toBe(false);
  });

  it('sets the buildings of the map along the street', () => {
    const blocks = STOPS.map((_, i) => blockAt(i));
    for (const b of blocks) expect(b.base + b.lights + b.near).not.toMatch(/NaN|undefined|Infinity/);
    // Two places share one building at the bath house, and two are the river itself.
    expect(blocks.reduce((n, b) => n + Object.keys(b.spots).length, 0)).toBeGreaterThanOrEqual(PLACES.filter((p) => !p.district.sea).length - 4);
    const { stops, length } = measure(blocks);
    expect(stops.every((x, i) => i === 0 || x > stops[i - 1])).toBe(true);
    expect(length).toBeGreaterThan(stops.at(-1)!);
  });
});
