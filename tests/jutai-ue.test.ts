import { describe, expect, it } from 'vitest';
import { rng } from '../public/play/jutai-wo-kesu/sim.js';
import { ROADS, better, createUe, over, playUe, ring, stepUe, tail, worth } from '../public/play/jutai-wo-kesu/ue.js';

/** Sees an animal step out, and `late` seconds later rings the car so many behind the red. */
function reader(road: any, behind: number, late: number) {
  const run: any = createUe(road);
  const due: number[] = [];
  while (!over(run)) {
    stepUe(run);
    for (const e of run.events) if (e.type === 'cross') due.splice(0, 1, run.t + late);
    if (due.length && run.t >= due[0]) {
      due.shift();
      if (run.red) ring(run, Math.min(tail(run) + behind, road.cars - 1));
    }
  }
  return run;
}

describe('渋滞を消す1台: 上から消す', () => {
  it.each(ROADS.map((r: any, i: number) => [i + 1, r]))('night %i: looking wins, nobody ringing and ringing blindly do not', (_n, road: any) => {
    expect(playUe(road).stood).toBeGreaterThan(road.most + 6);
    const wins = [4, 5, 6].flatMap((b) => [1.5, 3].map((l) => reader(road, b, l).stood <= road.most));
    expect(wins.filter(Boolean).length).toBeGreaterThanOrEqual(road === ROADS.at(-1) ? 4 : 5); // the last night forgives less
    let lucky = 0;
    for (let k = 1; k <= 20; k++) {
      const r = rng(k * 7919);
      const calls = Array.from({ length: road.calls }, () => [Math.floor((4 + r() * 50) * 30), 2 + Math.floor(r() * 28)]).sort((a, b) => a[0] - b[0]);
      if (playUe(road, calls).stood <= road.most) lucky++;
    }
    expect(lucky).toBeLessThanOrEqual(6);
  });

  it('says what each call was worth, and the same calls end the same', () => {
    const run = reader(ROADS[0], 5, 2.6);
    expect(playUe(ROADS[0], run.rung).stood).toBe(run.stood);
    // Together the calls make up the whole difference.
    for (const road of ROADS) {
      const q = reader(road, 5, 2.5);
      expect(worth(q).reduce((a: number, b: number) => a + b, 0)).toBe(playUe(road).stood - q.stood);
    }
  });

  it('after a call that did little, names a car that would have done more', () => {
    const run: any = createUe(ROADS[1]);
    let red = -1;
    while (!over(run)) {
      stepUe(run);
      if (red < 0 && run.red?.n >= 6) {
        red = tail(run);
        ring(run, 32);
      }
    }
    expect(worth(run)[0]).toBeLessThan(5);
    const b = better(run, 0, red);
    expect(b.saved).toBeGreaterThan(worth(run)[0]);
    expect(playUe(ROADS[1], [[run.rung[0][0], red + b.behind]]).stood).toBe(playUe(ROADS[1]).stood - b.saved);
  });

  it('never drives a car into the next one', () => {
    const run: any = createUe(ROADS[4]);
    let near = 99;
    while (!over(run)) {
      stepUe(run);
      for (let i = 1; i < run.cars.length; i++) near = Math.min(near, run.cars[i - 1].x - run.cars[i].x - 5);
    }
    expect(near).toBeGreaterThan(0);
  });
});
