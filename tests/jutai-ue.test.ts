import { describe, expect, it } from 'vitest';
import { rng } from '../public/play/jutai-wo-kesu/sim.js';
import { ROADS, better, createUe, over, playUe, ring, stepUe, tail, won, worth } from '../public/play/jutai-wo-kesu/ue.js';

/** Sees an animal step out, and `late` seconds later rings the car so many behind the red. */
function reader(road: any, behind: number, late: number, only = false) {
  const run: any = createUe(road);
  const due: number[] = [];
  while (!over(run)) {
    stepUe(run);
    for (const e of run.events) if (e.type === 'cross' && !(only && e.a.for > road.keep)) due.splice(0, 1, run.t + late);
    if (due.length && run.t >= due[0]) {
      due.shift();
      if (run.red) {
        // Whoever looks for a car takes a car: neither the lorry nor the ambulance.
        const no = Math.min(tail(run) + behind, road.cars - 1);
        ring(run, run.cars[no].lorry || run.cars[no].keep ? no - 1 : no);
      }
    }
  }
  return run;
}

describe('渋滞を消す1台: 上から消す', () => {
  it.each(ROADS.slice(0, 5).map((r: any, i: number) => [i + 1, r]))('night %i: looking wins, nobody ringing and ringing blindly do not', (_n, road: any) => {
    expect(playUe(road).stood).toBeGreaterThan(road.most + 6);
    const wins = [4, 5, 6].flatMap((b) => [1.5, 3].map((l) => reader(road, b, l).stood <= road.most));
    expect(wins.filter(Boolean).length).toBeGreaterThanOrEqual(road === ROADS[4] ? 4 : 5); // the last night forgives less
    let lucky = 0;
    for (let k = 1; k <= 20; k++) {
      const r = rng(k * 7919);
      const calls = Array.from({ length: road.calls }, () => [Math.floor((4 + r() * 50) * 30), 2 + Math.floor(r() * 28)]).sort((a, b) => a[0] - b[0]);
      if (playUe(road, calls).stood <= road.most) lucky++;
    }
    expect(lucky).toBeLessThanOrEqual(6);
  });

  /** Rings the next lorry as soon as the red is `behind` cars before it; reds behind the ambulance are left alone. */
  function lorry(road: any, behind: number) {
    const run: any = createUe(road);
    while (!over(run)) {
      stepUe(run);
      if (!run.red || !run.calls || (road.keep >= 0 && run.red.from > road.keep)) continue;
      const next = road.lorries.find((l: number) => l > run.red.n);
      if (next !== undefined && next - run.red.n <= behind) ring(run, next);
    }
    return run;
  }
  const tries = (road: any, only: boolean) => [4, 5, 6].flatMap((b) => [1.5, 3].map((l) => won(reader(road, b, l, only)))).filter(Boolean).length;
  const lucky = (road: any) =>
    Array.from({ length: 20 }, (_, k) => {
      const r = rng((k + 1) * 7919);
      return won(playUe(road, [[Math.floor((4 + r() * 50) * 30), 2 + Math.floor(r() * 28)]]));
    }).filter(Boolean).length;

  it('night 6: one call to a lorry puts out both reds, one to a car does not', () => {
    const road = ROADS[5];
    expect(won(playUe(road))).toBe(false);
    for (const b of [4, 5, 6, 7]) expect(won(lorry(road, b))).toBe(true);
    expect(tries(road, false)).toBeLessThanOrEqual(1);
    expect(lucky(road)).toBeLessThanOrEqual(4);
  });

  it('night 7: the call has to wait for the red that begins before the ambulance', () => {
    const road = ROADS[6];
    expect(won(playUe(road))).toBe(false);
    expect(tries(road, true)).toBeGreaterThanOrEqual(5);
    expect(tries(road, false)).toBe(0);
    expect(lucky(road)).toBeLessThanOrEqual(4);
    expect(ring(createUe(road), road.keep)).toBe(false);
  });

  it('night 8: the lorry, and for the right red', () => {
    const road = ROADS[7];
    expect(won(playUe(road))).toBe(false);
    for (const b of [5, 6, 7, 8]) expect(won(lorry(road, b))).toBe(true);
    expect(tries(road, false)).toBe(0);
    expect(tries(road, true)).toBeLessThanOrEqual(2);
    expect(lucky(road)).toBeLessThanOrEqual(4);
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
    let near = 99;
    for (const road of [ROADS[4], ROADS[5]]) {
      const run: any = createUe(road);
      while (!over(run)) {
        stepUe(run);
        for (let i = 1; i < run.cars.length; i++) near = Math.min(near, run.cars[i - 1].x - run.cars[i].x - (run.cars[i - 1].len + run.cars[i].len) / 2);
      }
    }
    expect(near).toBeGreaterThan(0);
  });
});
