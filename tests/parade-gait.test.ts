import { describe, expect, it } from 'vitest';
import { foot } from '../src/lib/film/gait';
import { YEAR, stopAt, type Lead, type Walker } from '../src/lib/film/parade';
import { YEAR_W, gaitAt, heightAt, march } from '../src/lib/film/parade-gait';

describe('walking in 「みんなの一生、早送り」', () => {
  const who = (id: string, born: number, upTo: number): Walker => ({ id, short: id, born, upTo, ended: false, hue: born % 360 });
  const walkers = [who('a', 1950, 40), who('b', 1952, 85), who('c', 1980, 20)];
  const leads: Lead[] = [{ id: 'a', from: 1950.12 }, { id: 'b', from: stopAt(walkers[0]) }];

  it('leaves a foot that is down where it is on the road, at every age, and never hurries a grown-up', () => {
    const dt = 1 / 60 / YEAR;
    for (const [i, w] of walkers.entries()) {
      for (const hw of [500, 890]) {
        let last: { p: number; x: number } | undefined;
        let slid = 0;
        let cycles = 0;
        let before = 0;
        for (let time = w.born + 2; time < stopAt(w); time += dt) {
          const m = march(w, i, walkers.length, leads, time, hw, false);
          const g = gaitAt(m.age);
          const p = (((m.phase / (Math.PI * 2)) % 1) + 1) % 1;
          const x = m.at * YEAR_W + m.offset + foot(m.phase, g.stride, g.lift, g.down).x * heightAt(m.age) * m.size;
          // Both in the same stance of the near foot.
          if (last && p < g.down && p > last.p && last.p > 0.02) slid = Math.max(slid, Math.abs(x - last.x));
          last = { p, x };
          if (w.id === 'a' && m.age > 20 && before) cycles = Math.max(cycles, (m.phase - before) / (Math.PI * 2) / (1 / 60));
          before = m.phase;
        }
        // The road itself goes about three units a frame.
        expect(slid, `${w.id} ${hw}`).toBeLessThan(0.25);
        expect(cycles * 2).toBeLessThan(2.3);
      }
    }
  });
});
