import { describe, expect, it } from 'vitest';
import { MAP, mapX, mapY } from '../src/lib/hinode-map';
import {
  CROWD, LIE, PLACES, STAND, climb, defaultDay, earthFrom, gapOf, inLight, lastFloor, lightOf, morningLon, morningOf, placeOf, riseAt, seesAt, stairs, startRun, step, sunAt, TALL, eyeFor, turnOf, type Run,
} from '../src/lib/hinode';

const jst = (ms: number) => new Date(ms + 9 * 3_600_000).toISOString().slice(11, 19);
const minutes = (s: string) => Number(s.slice(0, 2)) * 60 + Number(s.slice(3, 5)) + Number(s.slice(6, 8) || 0) / 60;
const rate = climb('2027-01-01', placeOf('tokyo'));
const play = (run: Run, decide: (run: Run) => boolean) => {
  for (let i = 0; i < 60 * 200 && !run.over; i++) {
    run.down = decide(run);
    step(run, 1 / 60);
  }
  return run;
};

describe('sunrise', () => {
  // The times almanacs print for New Year's Day at sea level, to the minute.
  it.each([['tokyo', '06:51'], ['osaka', '07:05'], ['fukuoka', '07:23'], ['sapporo', '07:06'], ['naha', '07:17'], ['sendai', '06:53'], ['choshi', '06:46'], ['nemuro', '06:49']])('%s on 1 January is %s', (id, want) => {
    expect(Math.abs(minutes(jst(riseAt('2027-01-01', placeOf(id), 0))) - minutes(`${want}:00`))).toBeLessThanOrEqual(1.2);
  });
  it('comes up due east at the equinox and well south of it at New Year', () => {
    const at = (ymd: string) => sunAt(riseAt(ymd, placeOf('tokyo'), 0), 35.66, 139.74).az;
    expect(at('2027-03-21')).toBeCloseTo(90, -0.5);
    expect(at('2027-01-01')).toBeGreaterThan(115);
    expect(at('2027-01-01')).toBeLessThan(121);
  });
  it('starts on Minamitorishima and ends on Yonaguni, with Fuji ahead of the mainland coast', () => {
    const order = morningOf('2027-01-01').map((x) => x.place.id);
    expect(order[0]).toBe('minamitori');
    expect(order.at(-1)).toBe('yonaguni');
    expect(order.indexOf('fuji')).toBeLessThan(order.indexOf('choshi'));
  });
  it('puts the edge of morning through a place at its own sunrise', () => {
    const t = placeOf('tokyo');
    expect(morningLon(riseAt('2027-01-01', t, STAND), t.lat)).toBeCloseTo(t.lon, 1);
  });
  it('knows each place once', () => expect(new Set(PLACES.map((x) => x.id)).size).toBe(PLACES.length));
});

describe('seeing it twice', () => {
  it('gives somebody on a beach about nine seconds, and the Earth back from them', () => {
    const gap = gapOf(rate, STAND, LIE);
    // The sun turns 15 degrees an hour; at New Year in Tokyo it climbs at some 47 degrees to the horizon. Without air the gap would be 8.4 s; the air makes it longer, never shorter.
    const bare = ((Math.sqrt(2 / 6_371_000) * (Math.sqrt(STAND) - Math.sqrt(LIE))) / (Math.PI / 180)) / rate;
    expect(bare).toBeCloseTo(8.4, 1);
    expect(gap).toBeGreaterThan(bare);
    expect(gap).toBeLessThan(bare * 1.12);
    expect(earthFrom(rate, gap, STAND, LIE)).toBeCloseTo(6371, -1);
    const slower = riseAt('2027-01-01', placeOf('tokyo'), LIE) - riseAt('2027-01-01', placeOf('tokyo'), STAND);
    expect(slower / 1000).toBeCloseTo(gap, 0);
  });
  it('lets stairs win only from a low floor', () => {
    const [last, over] = [stairs(rate, lastFloor(rate)), stairs(rate, lastFloor(rate) + 1)];
    expect(last.legs).toBeLessThan(last.light);
    expect(over.legs).toBeGreaterThan(over.light);
  });
  it('shows one sunrise to somebody who only stands, two to somebody who lies down at once', () => {
    expect(play(startRun('beach', rate), () => false).count).toBe(1);
    expect(play(startRun('beach', rate), (r) => r.count >= 1).count).toBe(2);
    expect(play(startRun('beach', rate), (r) => r.t > 9).count).toBe(1);
    expect(play(startRun('beach', rate), () => true).count).toBe(1);
  });
  it('lets the lift be caught by the light many times', () => {
    expect(play(startRun('tower', rate), () => false).count).toBe(1);
    expect(play(startRun('tower', rate), (r) => r.count >= 1).count).toBe(2);
    let chase = false;
    const quick = play(startRun('tower', rate), (r) => {
      chase = inLight(r) ? r.lit >= 1 : chase && r.eye > lightOf(r) - 0.3;
      return chase;
    });
    expect(quick.count).toBeGreaterThan(18);
  });
});

describe('the map', () => {
  it('holds every place except the far island, which is written at its edge', () => {
    for (const x of PLACES.filter((q) => q.id !== 'minamitori')) {
      expect(mapX(x.lon)).toBeGreaterThan(10);
      expect(mapX(x.lon)).toBeLessThan(MAP.w - 10);
      expect(mapY(x.lat)).toBeGreaterThan(10);
      expect(mapY(x.lat)).toBeLessThan(MAP.h - 10);
    }
  });
});

describe('the day shown first', () => {
  it.each([['2026-12-23T12:00', '2027-01-01'], ['2027-01-01T06:50', '2027-01-01'], ['2027-01-01T13:00', '2027-01-02'], ['2027-02-10T05:00', '2027-02-10'], ['2027-02-10T20:00', '2027-02-11']])('at %s is %s', (now, day) => {
    expect(defaultDay(Date.parse(`${now}:00+09:00`))).toBe(day);
  });
});

describe('the others on the beach', () => {
  it('see it one after the other, from the highest eye to the lowest, and we lying down just before the tortoise', () => {
    const at = CROWD.map((c) => seesAt(rate, c.eye));
    expect(at).toEqual(at.toSorted((a, b) => a - b));
    expect(at[0]).toBeLessThan(0);
    const lying = seesAt(rate, LIE);
    expect(lying).toBeGreaterThan(at.at(-2)!);
    expect(lying).toBeLessThan(at.at(-1)!);
  });
  it('take their turn round our own height, and however tall we are there is a second sunrise', () => {
    expect(eyeFor(TALL.usual)).toBe(STAND);
    expect([80, 110, 130, 160, 175, 200].map((cm) => turnOf(eyeFor(cm)))).toEqual([5, 4, 3, 3, 2, 2]);
    for (const cm of [TALL.least, 120, TALL.most]) {
      const start = startRun('beach', rate, eyeFor(cm));
      expect(start.t).toBeLessThan(seesAt(rate, CROWD[0].eye, eyeFor(cm)));
      const run = play(start, (r) => r.count > 0);
      expect(run.count, `${cm}cm`).toBe(2);
      expect(run.seen[1]! - run.seen[0]!).toBeCloseTo(gapOf(rate, eyeFor(cm), LIE), 0);
    }
  });
  it('are waited for: the scene ends only after the tortoise has seen it', () => {
    const run = play(startRun('beach', rate), (r) => r.count > 0);
    expect(run.count).toBe(2);
    expect(run.t).toBeGreaterThan(seesAt(rate, CROWD.at(-1)!.eye));
  });
});
