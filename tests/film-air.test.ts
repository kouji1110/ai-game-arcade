import { describe, expect, it } from 'vitest';
import { FILMS } from '../src/lib/film';
import { aminata } from '../src/lib/film/aminata';
import { AIR_FADE, AIR_LAYERS, AIR_RATE, airAt, airLoop, airPlan, airSince } from '../src/lib/film/ambience';
import { shotStarts } from '../src/lib/film/engine';
import { RINGS, lucia } from '../src/lib/film/lucia';
import { apart } from '../src/lib/film/sound';

const plan = airPlan(lucia);
const starts = shotStarts(lucia);
const startOf = (id: string) => starts[lucia.shots.findIndex((s) => s.id === id)];

describe('the air of the places in Aminata’s film', () => {
  it('has a tape wherever one runs, the sea with the sailor, and never drowns her voice', () => {
    const heard = Object.fromEntries(Object.entries(aminata.air!).map(([id, mix]) => [id, Object.keys(mix).join('+')]));
    expect(heard).toEqual({ bridge: 'river', moon: 'insects', cut: 'tape', hum: 'tape', sunday: 'tape', sea: 'sea', reply: 'tape', breath: 'tape', hands: 'tape', night: 'insects+tape' });
    const loud = (x: Float32Array) => Math.sqrt(x.reduce((n, v) => n + v * v, 0) / x.length);
    for (const layer of ['tape', 'insects', 'sea'] as const) expect(loud(airLoop(layer)), layer).toBeLessThan(0.02);
    // Her humming (0.16 at the least) is more than ten times the hiss behind it.
    expect(loud(airLoop('tape')) + loud(airLoop('insects'))).toBeLessThan(0.016);
  });
});

describe('the air of the places in Lucia’s film', () => {
  it('has the river, the snow and the exchange where the picture shows them', () => {
    const heard = Object.fromEntries(Object.entries(lucia.air!).map(([id, mix]) => [id, Object.keys(mix).join('+')]));
    expect(heard).toEqual({ bridge: 'river', board: 'hum+relays', two: 'hum+relays', osaka: 'hum', twelve: 'hum', snow: 'snow', again: 'river' });
    for (const film of Object.values(FILMS)) for (const id of Object.keys(film.air ?? {})) expect(film.shots.map((s) => s.id)).toContain(id);
  });

  it('keeps relays away while rings are counted', () => {
    for (const [id, r] of Object.entries(RINGS)) {
      for (let t = r.from; t <= r.from + r.gap * r.n; t += 0.1) expect(airAt(plan, 'relays', startOf(id) + t)).toBe(0);
    }
  });

  it('gives way smoothly from one shot to the next', () => {
    for (const layer of AIR_LAYERS) {
      for (let t = 0, last = 0; t < starts.at(-1)!; t += 0.02) {
        const v = airAt(plan, layer, t);
        expect(Math.abs(v - last)).toBeLessThan(0.04);
        last = v;
      }
    }
    expect(airAt(plan, 'river', startOf('bridge'))).toBe(0);
    expect(airAt(plan, 'river', startOf('bridge') + AIR_FADE)).toBe(1);
  });

  it('counts a loop from where its run began, also while it fades away', () => {
    expect(airSince(plan, 'hum', startOf('two') + 3)).toBe(startOf('board'));
    expect(airSince(plan, 'hum', startOf('song') + 0.5)).toBe(startOf('board'));
    expect(airSince(plan, 'snow', startOf('snow') + 3)).toBe(startOf('snow'));
  });
});

describe('air loops', () => {
  it('keeps a loop going when the picture runs a hair ahead of the sound', () => {
    expect(apart(8 - 0.01, 8)).toBeCloseTo(0.01);
    expect(apart(-0.01, 8)).toBeCloseTo(0.01);
    expect(apart(3, 8)).toBe(3);
  });

  it.each(AIR_LAYERS)('%s is quiet, the same every time, and meets itself at the ends', (layer) => {
    const x = airLoop(layer);
    expect(x.length % AIR_RATE).toBe(0);
    let peak = 0;
    let step = 0;
    for (let i = 1; i < x.length; i++) {
      peak = Math.max(peak, Math.abs(x[i]));
      step = Math.max(step, Math.abs(x[i] - x[i - 1]));
    }
    expect(peak).toBeGreaterThan(0.005);
    expect(peak).toBeLessThan(0.15);
    expect(Math.abs(x[0] - x.at(-1)!)).toBeLessThanOrEqual(step);
    expect(airLoop(layer)).toEqual(x);
  });
});
