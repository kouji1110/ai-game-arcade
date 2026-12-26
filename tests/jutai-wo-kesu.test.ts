import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import * as sim from '../public/play/jutai-wo-kesu/sim.js';
import * as rings from '../public/play/jutai-wo-kesu/ring.js';
import * as replay from '../public/play/jutai-wo-kesu/replay.js';
import { share, sign, views } from '../public/play/jutai-wo-kesu/film.js';
import { STAND, trackFront } from '../public/play/jutai-wo-kesu/wave.js';
import { TURNS } from '../public/play/jutai-wo-kesu/days.js';
import { STAGES, dailyRoad, dailyStage, plan, turnFor } from '../public/play/jutai-wo-kesu/stages.js';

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

  it('goes up and down on every road after the first, and on the snow road a hand 0.2 s late still wins', () => {
    for (const stage of STAGES.slice(1) as any[]) expect(stage.slopes?.length, stage.id).toBeGreaterThan(0);
    const snow: any = STAGES.find((s: any) => s.sky === 'snow');
    expect(snow.slopes.map(([, , pulls]: number[]) => Math.sign(pulls))).toEqual([-1, 1]);
    expect(drive(snow, late(careful, 0.2)).last).toBeLessThanOrEqual(plan(snow).limit);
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

  it('gives a road worth driving every day, and keeps the promise of the scale there too', () => {
    for (let i = 0; i < 30; i++) {
      const day = new Date(Date.UTC(2026, 11, 25 + i)).toISOString().slice(0, 10);
      const stage = dailyRoad(day);
      expect(stage.who, day).toBe(dailyStage(day).who);
      const { limit } = plan(stage);
      expect(drive(stage, careful).last, day).toBeLessThanOrEqual(limit);
      expect(drive(stage, scale()).last, day).toBeLessThanOrEqual(limit);
      expect(drive(stage, close()).last, day).toBeGreaterThan(limit);
    }
    // A day that is out stays as it was
    expect(dailyRoad('2026-12-24')).toEqual(dailyStage('2026-12-24'));
    // Written down, not tried on the visitor's device, and written down right: node scripts/jutai-days.mjs
    expect(TURNS.length).toBeGreaterThan(400);
    for (const day of ['2026-12-25', '2027-01-01', '2027-02-14', '2027-07-07', '2027-12-31']) expect(dailyRoad(day), day).toEqual(dailyStage(day, turnFor(day)));
    expect(readFileSync('public/play/jutai-wo-kesu/game.js', 'utf8')).not.toMatch(/turnFor/);
  }, 60_000);

  it('shows a wave from ahead on the map well before it is there, and lets it go out only where there was room', () => {
    for (const stage of STAGES as any[]) {
      const watch = (want: (run: any) => boolean) => {
        const run = sim.createRun(stage);
        const waves: any[] = [];
        const log = { first: 0, near: 0, gone: 0, out: 0 };
        while (!run.cars[run.me].at) {
          sim.step(run, want(run));
          const e = trackFront(waves, run, DT) as any;
          if (waves.length && !log.first) log.first = run.t;
          if (e && !e.gone && !e.born && e.i === run.me - 1 && !log.near) log.near = run.t;
          if (e?.gone && !log.gone++) {
            expect(gapOf(run)).toBeGreaterThan(20);
            log.out = run.t;
          }
        }
        return log;
      };
      const good = watch(careful);
      expect(good.near - good.first, stage.id).toBeGreaterThan(6);
      expect(good.gone, stage.id).toBeGreaterThan(0);
      // The first one of somebody who drives close ends in a brake, never in a yellow ring
      const bad = watch(close());
      expect(bad.out === 0 || bad.out > good.out + 20, stage.id).toBe(true);
    }
  });
});

describe('the cars that did not have to stand', () => {
  /** Drives a road and collects who is said to have been spared a stop, as the game does. */
  function spared(stage: any, want: (run: any) => boolean) {
    const run: any = sim.createRun(stage);
    const waves: any[] = [];
    const kept: any[] = [];
    while (!run.cars[run.me].at) {
      sim.step(run, want(run));
      const e = trackFront(waves, run, DT) as any;
      for (const k of kept) {
        replay.note(k.stood, run);
        const no = k.list && replay.rolledOn(k.list, k.stood, run.t);
        if (no) k.ok.push(no);
      }
      if (e?.born) kept.push({ t: run.t, run: structuredClone(run), stood: [], ok: [] });
      if (e?.gone) {
        const k = kept.find((q) => q.t === e.from);
        k.list = replay.wouldStand(k.run);
      }
    }
    return kept.filter((k) => k.ok.length);
  }
  it.each(STAGES.map((s: any) => [s.id, s]))('%s: several after the first wave that goes out, and none of them stands later in it', (_id, stage: any) => {
    const [first] = spared(stage, careful);
    expect(first.ok.length).toBeGreaterThan(4);
    expect(first.ok.filter((no: number) => first.stood.includes(no))).toEqual([]);
    // One after the other from the yellow car backwards.
    expect(first.ok).toEqual(first.ok.toSorted((a: number, b: number) => a - b));
  });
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
    const [mine, other] = views(q, stage) as any[];
    expect(mine.last).toBe(`うしろの${q.n}台が止まった`);
    expect(other.last).toContain(`${q.sooner.n}台`);
    // Both are shown to the end: the last car really arrives in the one, and is still on its way in the other.
    const { limit } = plan(stage);
    const [a, b] = [mine, other].map((v) => replay.drive(sim.createRun(stage), v.hand, (r: any) => r.t < v.until && !r.cars.at(-1).at));
    expect([mine.until, other.until]).toEqual([limit, limit]);
    expect(sign(a)).toBe(`あと${Math.ceil(stage.goal - a.cars.at(-1).x)}m`);
    expect(mine.late).toContain('時間切れ');
    if (q.sooner.made) expect([sign(b), b.t <= limit]).toEqual(['着いた', true]);
  });

  it('tells a careful driver who was too slow just that, not that the brake was pressed', () => {
    const { hand, run } = drive(STAGES[4], home((r) => gapOf(r) > 90));
    const q: any = replay.mistake(STAGES[4], hand);
    expect(run.brakes).toBe(0);
    expect(q.kind).toBe('crawl');
    expect(q.room).toBeGreaterThan(45);
    expect(views(q, STAGES[4])[0].lines.join()).not.toContain('ブレーキ');
  });

  it.each(STAGES.map((s: any) => [s.id, s]))('%s: after a good drive, the jam from the front that ended at the yellow car', (_id, stage: any) => {
    const { hand, still } = drive(stage, home(careful));
    const q: any = replay.rescue(stage, hand);
    expect(q.clean).toBe(true);
    expect(q.n).toBeLessThan(q.usual.n);
    expect(q.still).toBeCloseTo(still, 0);
    expect(q.still).toBeLessThan(q.usual.still);
    // What was won: the jam against that of an ordinary driver, and where the last car would still be at that moment
    const [mine, usual] = views(q, stage) as any[];
    expect(mine.last).toBe(share(q));
    expect(share(q)).toMatch(/ふつうの[1-5]割|ほとんど消えた/);
    const end = (v: any) => replay.drive(sim.createRun(stage), v.hand, (r: any) => r.t < v.until && !r.cars.at(-1).at);
    expect(usual.until).toBe(mine.until);
    expect(sign(end(mine))).toBe('着いた');
    expect(Number(sign(end(usual)).replace(/\D/g, ''))).toBeGreaterThan(100);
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
