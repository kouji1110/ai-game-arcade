import { describe, expect, it } from 'vitest';
import * as sim from '../public/play/jutai-wo-kesu/sim.js';
import { STAGES, dailyStage, plan } from '../public/play/jutai-wo-kesu/stages.js';

/** Someone who watches the five cars ahead and keeps about 50 m. */
function careful(run: any): boolean {
  const me = run.cars[run.me];
  const ahead = run.cars.slice(Math.max(0, run.me - 5), run.me);
  const mean = ahead.reduce((a: number, c: any) => a + c.v, 0) / ahead.length;
  return me.v < mean + (ahead.at(-1).x - me.x - sim.CAR - 50) * 0.12;
}
function drive(stage: any, pedal: (run: any) => boolean) {
  const run = sim.createRun(stage);
  let closest = Infinity;
  while (!sim.done(run) && run.t < 400) {
    sim.step(run, pedal(run));
    for (let i = 1; i < run.cars.length; i++) closest = Math.min(closest, run.cars[i - 1].x - run.cars[i].x - sim.CAR);
  }
  return { run, last: run.cars.at(-1)!.at as number, me: run.cars[run.me].at as number, closest };
}

describe('渋滞を消す1台', () => {
  it.each(STAGES.map((s: any) => [s.id, s]))('%s: looking ahead saves the last car, the pedal to the floor does not', (_id, stage: any) => {
    const usual = plan(stage);
    const good = drive(stage, careful);
    const floor = drive(stage, () => true);
    expect(good.last).toBeLessThanOrEqual(usual.limit);
    expect(good.run.stops).toBeLessThan(usual.run.stops * 0.6);
    // The point of the game: you yourself lose next to nothing.
    expect(Math.abs(good.me - usual.me)).toBeLessThan(5);
    expect(floor.last).toBeGreaterThan(usual.limit);
    for (const r of [good, floor]) expect(r.closest).toBeGreaterThan(0);
  });

  it('is won by a slow hand that only does what the voice beside it says', () => {
    for (const stage of STAGES as any[]) {
      let cue = true;
      let since = -9;
      const said: boolean[] = [];
      const { run, last } = drive(stage, (r) => {
        const want = sim.coach(r, cue);
        if (want !== cue && r.t - since > 1) [cue, since] = [want, r.t];
        said.push(cue);
        return said[Math.max(0, said.length - 1 - Math.round(0.8 / sim.DT))];
      });
      expect(last, stage.id).toBeLessThanOrEqual(plan(stage).limit);
      expect(run.brakes, stage.id).toBe(0);
    }
  });

  it('leaves the road clear when the hand comes off after the goal', () => {
    for (const stage of STAGES as any[]) {
      const { last } = drive(stage, (r) => (r.cars[r.me].at ? (null as any) : careful(r)));
      expect(last, stage.id).toBeLessThanOrEqual(plan(stage).limit);
    }
  });

  it('cannot be won by one wait and then holding the pedal down', () => {
    for (const stage of [...STAGES.slice(0, 4), dailyStage('2026-12-25')]) {
      expect(drive(stage, careful).run.push).toBeLessThan(1);
      const limit = plan(stage).limit;
      for (const wait of [7, 9, 11, 13]) {
        const lazy = drive(stage, (run) => run.t > wait);
        expect(lazy.last > limit || lazy.run.push > sim.PUSH * 2, `${stage.id} ${wait}s`).toBe(true);
      }
    }
  });

  it('gives a road worth driving every day', () => {
    for (let i = 0; i < 45; i++) {
      const day = new Date(Date.UTC(2026, 11, 23 + i)).toISOString().slice(0, 10);
      const stage = dailyStage(day);
      expect(drive(stage, careful).last, day).toBeLessThanOrEqual(plan(stage).limit);
    }
  }, 30_000);
});
