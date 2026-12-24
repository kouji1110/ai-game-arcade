import { describe, expect, it } from 'vitest';
import { EVENT_MINUTES, EVENT_SECONDS, FIRST_NIGHT, SHOTO, eventAt, eventsOn, fitStars, isOut, isSoon, joinStars, untilTurn, type Star } from '../src/lib/shoto';

const jst = (s: string) => Date.parse(`${s}+09:00`);

describe('消灯', () => {
  it('puts the town out for half an hour from ten, by Japan’s clock', () => {
    expect(['21:59:59', '22:00:00', '22:29:59', '22:30:00'].map((t) => isOut(jst(`${FIRST_NIGHT}T${t}`)))).toEqual([false, true, true, false]);
    expect(isOut(jst('2026-12-23T22:10:00'))).toBe(false);
    expect(['20:59:00', '21:00:00', '22:00:00'].map((t) => isSoon(jst(`2027-03-01T${t}`)))).toEqual([false, true, false]);
    expect(untilTurn(jst('2026-12-24T21:59:00'))).toBe(60_000);
    expect(untilTurn(jst('2026-12-24T22:00:00'))).toBe(SHOTO.len * 60_000);
    expect(untilTurn(jst('2026-12-24T23:00:00'))).toBe(23 * 3_600_000);
  });

  it('joins every star with lines that never cross', () => {
    expect(joinStars([])).toEqual([]);
    expect(joinStars([[3, 3]])).toEqual([]);
    const stars: Star[] = Array.from({ length: 60 }, (_, i) => [(i * 397) % 1440, (i * 1511) % 7100]);
    const lines = joinStars(stars);
    expect(lines).toHaveLength(59);
    const met = new Set([0]);
    for (const [a, b] of lines) { expect(met.has(a)).toBe(true); met.add(b); }
    expect(met.size).toBe(60);
    const turn = (p: Star, q: Star, r: Star) => Math.sign((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]));
    for (const [a, b] of lines) for (const [c, d] of lines) {
      if (new Set([a, b, c, d]).size < 4) continue;
      const [p, q, r, s] = [a, b, c, d].map((i) => stars[i]!) as [Star, Star, Star, Star];
      expect(turn(p, q, r) !== turn(p, q, s) && turn(r, s, p) !== turn(r, s, q)).toBe(false);
    }
  });

  it('lays the whole of it on one sheet', () => {
    const box = { x: 10, y: 20, w: 100, h: 50 };
    expect(fitStars([[5, 5]], box)).toEqual([[60, 45]]);
    const on = fitStars([[0, 0], [1440, 7000], [700, 3000]], box);
    expect(on[0]).toEqual([10, 70]);
    expect(on[1]).toEqual([110, 20]);
    for (const [x, y] of on) expect(x >= 10 && x <= 110 && y >= 20 && y <= 70).toBe(true);
  });
});

describe('what passes over the dark town', () => {
  const at = (s: string) => jst(s);
  it('comes three times a night, never twice the same, and the last one goes before the lights are back', () => {
    for (let d = 0; d < 60; d++) {
      const tonight = eventsOn(at(`${FIRST_NIGHT}T22:00:00`) + d * 86_400_000);
      expect(new Set(tonight).size).toBe(3);
      expect(eventsOn(at(`${FIRST_NIGHT}T22:00:00`) + (d + 1) * 86_400_000)).not.toEqual(tonight);
    }
    expect(EVENT_MINUTES.at(-1)! * 60 + EVENT_SECONDS).toBeLessThan(SHOTO.len * 60);
    expect(eventsOn(at('2026-12-24T22:00:00'))[2]).toBe('sled');
    expect(eventsOn(at('2026-12-25T22:00:00'))).not.toContain('sled');
    expect(eventsOn(at('2026-12-31T22:00:00'))[2]).toBe('fireworks');
  });
  it('knows what goes on, what comes and what has been', () => {
    expect(eventAt(at('2026-12-24T21:59:00'))).toEqual({});
    const first = eventAt(at('2026-12-24T22:01:00'));
    expect([first.now, first.past, first.next?.time]).toEqual([undefined, undefined, '22時06分']);
    expect(eventAt(at('2026-12-24T22:06:10')).now?.since).toBeCloseTo(10);
    const after = eventAt(at('2026-12-24T22:08:00'));
    expect([after.past?.time, after.next?.time]).toEqual(['22時06分', '22時14分']);
    expect(eventAt(at('2026-12-24T22:28:00')).next).toBeUndefined();
  });
});
