import { describe, expect, it } from 'vitest';
import { W, begin, blow, reach, replay, tick, who, won } from '../public/play/kami-no-kaze/logic.js';
import { STAGES } from '../public/play/kami-no-kaze/stages.js';
import { WAYS } from '../public/play/kami-no-kaze/ways.js';
import { LOOKS } from '../public/play/kami-no-kaze/people.js';
import { LOOK, pace } from '../public/play/kami-no-kaze/pace.js';
import { careless } from '../scripts/kami-no-kaze-ways.mjs';

type Gust = [number, number, number, number];
const ways = WAYS as unknown as Record<string, Gust[]>;
const stage = (id: string) => STAGES.find((s) => s.id === id)!;

describe('神さまは風しか吹かせられない', () => {
  it('has a way for every morning, with a gust to spare in some, and still when every gust comes a little late', () => {
    for (const s of STAGES) {
      const way = ways[s.id]!;
      expect(way.length, s.name).toBeLessThanOrEqual(s.winds);
      expect(won(replay(s, way)), s.name).toBe(true);
      expect(won(replay(s, way.map(([t, ...z]) => [t + 0.15, ...z]))), `${s.name}, late`).toBe(true);
    }
  });
  it('grants nothing by itself, and seldom to somebody who blows at whatever flutters', () => {
    for (const s of STAGES) expect(won(replay(s, [])), s.name).toBe(false);
    for (const s of STAGES.slice(4)) expect(careless(s, 60), s.name).toBeLessThan(0.2);
  });
  it('runs on by itself only while there is nothing left to do and nothing to see', () => {
    const idle = { drag: false, fast: false, waiting: true, since: LOOK, failing: false };
    expect(pace(idle)).toBeGreaterThan(2);
    for (const held of [{ waiting: false }, { since: 0 }, { failing: true }]) expect(pace({ ...idle, ...held })).toBe(1);
    expect(pace({ ...idle, drag: true })).toBeLessThan(1);
  });
  it('says so when the cap of the driver was blown off too early', () => {
    const s = stage('bus');
    const why = (s.wishes[0] as unknown as { why: (g: unknown) => string }).why;
    expect(why(replay(s, [[4, 2, 176, -1]]))).toContain('早すぎて');
    expect(why(replay(s, []))).not.toContain('早すぎて');
  });
  it('does the same whenever the same gusts blow, and can go back to before the last one', () => {
    const s = stage('inu');
    const way = ways.inu!;
    const g = replay(s, way.slice(0, -1), way.at(-1)![0] - 1);
    expect(g.t).toBeCloseTo(way.at(-1)![0] - 1, 1);
    while (g.t < way.at(-1)![0] - 1e-6) tick(g);
    blow(g, way.at(-1)![1], way.at(-1)![2], way.at(-1)![3]);
    while (!g.over) tick(g);
    expect(won(g)).toBe(true);
  });
  it('moves only what is light, never upwards, and only as often as was paid for', () => {
    const g = begin(stage('kami'));
    expect(reach(g, 2, 200, 1).items).toHaveLength(0);
    expect(blow(g, 2, 200, 1)).toBe(true);
    expect(blow(g, 2, 200, 1)).toBe(true);
    expect(blow(g, 2, 200, 1)).toBe(false);
    for (const s of STAGES)
      for (const t of [2, 6, 10]) {
        const q = replay(s, [], t) as ReturnType<typeof replay> & { items: { owner: string; tier: number; x: number }[] };
        for (const it of q.items) {
          const p = who(q, it.owner);
          const from = p.tier;
          blow(q, from, p.x, 1, true);
          expect(it.tier).toBeGreaterThanOrEqual(from);
          expect(it.x).toBeGreaterThan(0);
          expect(it.x).toBeLessThan(W);
        }
      }
  });
  it('knows a face for everybody', () => {
    for (const s of STAGES) {
      for (const p of s.people) if (!('dog' in p)) expect(LOOKS, p.id).toHaveProperty(p.look);
      for (const w of s.wishes) expect(w.text.replaceAll('|', '').length, w.text).toBeLessThanOrEqual(24);
    }
  });
});

it('神さまは風しか: nobody ever holds two things, whatever is blown when', () => {
  let a = 11;
  const rnd = () => (a = (a * 16807) % 2147483647) / 2147483647;
  for (let r = 0; r < 300; r++) {
    const g = begin(STAGES[r % STAGES.length]!) as ReturnType<typeof begin> & { items: { on: string | null }[] };
    const at = Array.from({ length: 5 }, () => rnd() * 18).sort((p, q) => p - q);
    while (!g.over) {
      if (at.length && g.t >= at[0]!) (at.shift(), blow(g, Math.floor(rnd() * 3), rnd() * W, rnd() < 0.5 ? -1 : 1, true));
      tick(g);
    }
    const held = g.items.flatMap((i) => (i.on ? [i.on] : []));
    expect(new Set(held).size).toBe(held.length);
  }
});
