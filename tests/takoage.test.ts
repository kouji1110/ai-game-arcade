/** 凧あげ: the wind that is called out on the first day is the wind that really comes, in time to do something about it. */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const page = readFileSync('public/play/takoage/index.html', 'utf8');
const core = page.slice(page.indexOf('// ================= CORE'), page.indexOf('// ================= END CORE'));
interface Wind {
  events: { t0: number; dur: number; gust: boolean }[];
}
interface Kite {
  alt: number;
  over: string | null;
  t: number;
}
const { makeWind, windAt, nextWind, newKite, stepKite, DAY_LEN } = new Function('KIDS', `${core}\nreturn { makeWind, windAt, nextWind, newKite, stepKite, DAY_LEN };`)(false) as {
  makeWind: (day: number, seed: number) => Wind;
  windAt: (w: Wind, t: number) => number;
  nextWind: (w: Wind, t: number, ahead: number) => { gust: boolean; wait: number } | null;
  newKite: () => Kite;
  stepKite: (g: Kite, s: number, hold: boolean, dt: number) => void;
  DAY_LEN: number;
};

describe('the first day', () => {
  it('names every strong and weak wind before it reaches the kite', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const w = makeWind(0, seed);
      for (const e of w.events) {
        expect(nextWind(w, e.t0 - 2, 2.4)).toEqual({ gust: e.gust, wait: expect.closeTo(2) });
        expect(nextWind(w, e.t0 + e.dur * 0.3, 2.4)).toEqual({ gust: e.gust, wait: 0 });
        const top = windAt(w, e.t0 + e.dur * 0.3);
        expect(e.gust ? top > 1.1 : top < 0.75, `${seed}`).toBe(true);
      }
      expect(nextWind(w, w.events[0]!.t0 - 3, 2.4)).toBeNull();
    }
  });

  it('can be flown to sunset by doing only what the words say', () => {
    let kept = 0;
    for (let seed = 1; seed <= 40; seed++) {
      const w = makeWind(0, seed);
      const g = newKite();
      while (!g.over && g.t < DAY_LEN) {
        const n = nextWind(w, g.t, 2.4);
        stepKite(g, windAt(w, g.t), n ? !n.gust : g.alt < 60, 1 / 60);
      }
      if (!g.over) kept++;
      expect(g.alt).toBeGreaterThan(2);
    }
    expect(kept).toBe(40);
  });
});
