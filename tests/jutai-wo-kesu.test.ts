import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import * as sim from '../public/play/jutai-wo-kesu/sim.js';
import * as rings from '../public/play/jutai-wo-kesu/ring.js';
import * as replay from '../public/play/jutai-wo-kesu/replay.js';
import { clock, views } from '../public/play/jutai-wo-kesu/film.js';
import { STAND } from '../public/play/jutai-wo-kesu/wave.js';
import { STAGES, dailyStage, plan } from '../public/play/jutai-wo-kesu/stages.js';

const { DT, gapOf } = sim;
/** A hand that is always `sec` seconds late. */
function late(want: (run: any) => boolean, sec: number) {
  const said: boolean[] = [];
  return (run: any) => {
    said.push(want(run));
    return said[Math.max(0, said.length - 1 - Math.round(sec / DT))];
  };
}
/** Knows only the scale under the car: brings the needle to 50 m, looking at how it moves. */
function scale() {
  let on = false;
  return late((run) => {
    const off = gapOf(run) + 5 * (run.cars[run.me - 1].v - run.cars[run.me].v) - 50;
    if (on ? off < -4 : off > 4) on = !on;
    return on;
  }, 0.5);
}
/** Drives as close as most people do, and lets go only when the lamps right ahead are red. */
function close() {
  let on = true;
  return late((run) => {
    const [front, me] = [run.cars[run.me - 1], run.cars[run.me]];
    const gap = gapOf(run);
    if (on && (gap < 10 + (me.v - front.v) * 2.5 || (front.brake > 0 && gap < 20))) on = false;
    else if (!on && gap > 20) on = true;
    return on;
  }, 0.6);
}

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
  /** Seconds that the cars behind stood, together. */
  let still = 0;
  const hand: number[] = [];
  while (!sim.done(run) && run.t < 400) {
    const p = pedal(run);
    hand.push(p === null ? replay.OTHER : Number(p));
    sim.step(run, p as any);
    still += run.cars.slice(run.me + 1).filter((c: any) => c.v < STAND).length * DT;
    for (let i = 1; i < run.cars.length; i++) closest = Math.min(closest, run.cars[i - 1].x - run.cars[i].x - sim.CAR);
  }
  return { run, hand, still, last: (run.cars.at(-1)!.at as number) || Infinity, me: run.cars[run.me].at as number, closest };
}

describe('渋滞を消す1台', () => {
  it.each(STAGES.map((s: any) => [s.id, s]))('%s: looking ahead saves the last car, the pedal to the floor does not', (_id, stage: any) => {
    const usual = plan(stage);
    const good = drive(stage, careful);
    const floor = drive(stage, () => true);
    expect(good.last).toBeLessThanOrEqual(usual.limit);
    expect(good.run.stops).toBeLessThan(usual.run.stops);
    expect(good.still).toBeLessThan(drive(stage, () => null as any).still * 0.6);
    // The point of the game: you yourself lose next to nothing.
    expect(Math.abs(good.me - usual.me)).toBeLessThan(5);
    expect(floor.last).toBeGreaterThan(usual.limit);
    for (const r of [good, floor]) expect(r.closest).toBeGreaterThan(0);
  });

  it('keeps the promise of the scale: the needle in the yellow is enough, driving close is not', () => {
    for (const stage of STAGES as any[]) {
      const { limit } = plan(stage);
      expect(drive(stage, scale()).last, stage.id).toBeLessThanOrEqual(limit);
      expect(drive(stage, close()).last, stage.id).toBeGreaterThan(limit);
    }
  });

  it('is not won by pressing without looking', () => {
    for (const stage of STAGES as any[]) {
      const { limit } = plan(stage);
      let won = 0;
      for (let k = 1; k <= 8; k++) {
        const r = sim.rng(k * 7919);
        let on = false;
        let till = 0;
        const { last } = drive(stage, (run) => {
          if (run.t > till) [on, till] = [!on, run.t + (on ? 1.6 : 1) * (0.3 + 1.4 * r())];
          return on;
        });
        if (last <= limit) won++;
      }
      expect(won, stage.id).toBeLessThanOrEqual(1);
    }
  }, 30_000);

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
        expect(lazy.last > limit || lazy.run.push > sim.PUSH, `${stage.id} ${wait}s`).toBe(true);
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

describe('まるい道: the first half minute', () => {
  /** Drives until the jam is gone or `sec` are over; the hand follows what it wants `late` seconds later. */
  function round(want: (run: any) => boolean | null, sec = 60, late = 0.35) {
    const run: any = rings.createRing();
    const asked: (boolean | null)[] = [];
    let closest = Infinity;
    while (!rings.flows(run) && run.t < sec) {
      asked.push(want(run));
      rings.stepRing(run, asked[Math.max(0, asked.length - 1 - Math.round(late / sim.DT))] as any);
      closest = Math.min(closest, rings.roomOf(run), ...run.cars.slice(1).map((c: any, i: number) => run.cars[i].x - c.x - sim.CAR));
    }
    expect(closest).toBeGreaterThan(0);
    return { gone: rings.flows(run), run };
  }

  const cured = () => {
    let cue = true;
    let since = -9;
    return round((r) => {
      const want = rings.coachRing(r, cue);
      if (want !== cue && r.t - since > 0.6) [cue, since] = [want, r.t];
      return cue;
    }, 60, 0.8);
  };

  it('flows until the player closes up: no jam comes by itself', () => {
    const { run } = round(() => false, 120);
    expect(run.act).toBe('make');
    expect(Math.max(...run.log)).toBe(0);
  });

  it('is jammed by one brake of the player, car by car from the front to the back', () => {
    const { run } = cured();
    expect(run.brakes).toBe(1);
    expect(run.waves[0].stood).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
  });

  it('is cured by a slow hand that follows the voice, and the wave dies in the room it left', () => {
    const { gone, run } = cured();
    expect(gone).toBe(true);
    expect(run.t).toBeLessThan(50);
    expect(run.gone.room).toBeGreaterThan(40);
    expect(run.gone.least).toBeGreaterThan(10);
  });

  it('is not cured by holding, by never touching the pedal again, nor by pressing without looking', () => {
    expect(round(() => true, 100).gone).toBe(false);
    expect(round((r) => r.act === 'make', 100).gone).toBe(false);
    let won = 0;
    for (let k = 1; k <= 20; k++) {
      const r = sim.rng(k * 7919);
      let on = true;
      let till = 0;
      if (round((run) => {
        if (run.t > till) [on, till] = [!on, run.t + 0.3 + 1.4 * r()];
        return on;
      }, 75, 0).gone) won++;
    }
    expect(won).toBeLessThanOrEqual(1);
  }, 30_000);

  it('makes a new wave when the player closes up again', () => {
    let again = 0;
    const { run } = round((r) => r.act === 'make' || (r.brakes === 1 && r.t > 16) || (again++, false), 45);
    expect(run.brakes).toBeGreaterThan(1);
    expect(again).toBeGreaterThan(0);
    expect(run.waves).toHaveLength(run.brakes);
  });
});

describe('the seconds that decided it', () => {
  /** Who stands behind the yellow car between two times, driven again from the hand. */
  const stood = (stage: any, hand: number[], from: number, to: number) => {
    const seen = new Set<number>();
    replay.drive(sim.createRun(stage), hand, (run: any) => {
      if (run.t >= from) for (const c of run.cars.slice(run.me + 1)) if (c.v < STAND) seen.add(c.no);
      return run.t < to;
    });
    return seen.size;
  };
  const home = (want: (run: any) => boolean) => (run: any) => (run.cars[run.me].at ? (null as any) : want(run));

  it('the drive comes back from its pedal alone', () => {
    const { run, hand } = drive(STAGES[1], home(close()));
    const again = replay.drive(sim.createRun(STAGES[1]), hand, () => true);
    expect(again.cars.map((c: any) => c.at)).toEqual(run.cars.map((c: any) => c.at));
  });

  it.each(STAGES.map((s: any) => [s.id, s]))('%s: after driving too close, the brake and the cars it stopped, and a drive that is really in time', (_id, stage: any) => {
    const { hand } = drive(stage, home(close()));
    const q: any = replay.mistake(stage, hand);
    expect(['brake', 'slow']).toContain(q.kind);
    expect(q.n).toBe(stood(stage, hand, q.from, q.to));
    expect(q.n).toBeGreaterThan(5);
    expect(q.sooner.n).toBe(stood(stage, q.sooner.hand, q.from, q.to));
    expect(q.sooner.n).toBeLessThan(q.n);
    // Only the seconds after the change are driven otherwise.
    const cut = q.sooner.lead === Infinity ? 0 : Math.round((q.t - q.sooner.lead) / DT);
    expect(q.sooner.hand.slice(0, cut)).toEqual(hand.slice(0, cut));
    if (q.sooner.made) expect(replay.drive(sim.createRun(stage), q.sooner.hand, () => true).cars.at(-1).at).toBeLessThanOrEqual(plan(stage).limit);
    const [mine, other] = views(q);
    expect(mine.last).toBe(`うしろの${q.n}台が止まった`);
    expect(other.last).toBe(q.sooner.made ? 'これなら、まにあっていた' : `ここで止まったのは、${q.sooner.n}台`);
  });

  it('tells a careful driver who was too slow just that, not that the brake was pressed', () => {
    const { hand, run } = drive(STAGES[4], home((r) => gapOf(r) > 90));
    const q: any = replay.mistake(STAGES[4], hand);
    expect(run.brakes).toBe(0);
    expect(q.kind).toBe('crawl');
    expect(q.room).toBeGreaterThan(45);
    expect(views(q)[0].lines.join()).not.toContain('ブレーキ');
  });

  it.each(STAGES.map((s: any) => [s.id, s]))('%s: after a good drive, the jam from the front that ended at the yellow car', (_id, stage: any) => {
    const { hand, still } = drive(stage, home(careful));
    const q: any = replay.rescue(stage, hand);
    expect(q.clean).toBe(true);
    expect(q.n).toBeLessThan(q.usual.n);
    expect(q.still).toBeCloseTo(still, 0);
    expect(q.still).toBeLessThan(q.usual.still);
    expect(views(q)[0].last).toContain(clock(still));
  });
});

describe('one word for one thing', () => {
  const file = (name: string) => readFileSync(new URL(`../public/play/jutai-wo-kesu/${name}`, import.meta.url), 'utf8');
  it('the pedal has one name that never changes, and nobody gets a cross', () => {
    expect(file('index.html')).toMatch(/id="pedal"[^>]*><span>アクセル<\/span>/);
    expect(file('game.js')).not.toMatch(/pedal'\)[^;]*textContent/);
    for (const name of ['index.html', 'game.js', 'film.js', 'board.js', 'draw.js', 'ring-draw.js']) expect(/['`>][^'`<\n]*×/.test(file(name)), name).toBe(false);
  });
});
