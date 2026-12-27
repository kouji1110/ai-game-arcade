import { describe, expect, it } from 'vitest';
import { AFTER, HOLD, KEEP, SLOW, momentAt, recorder, viewOf } from '../public/play/kagefumi/replay.js';
import { BOTS, DAYS, LENGTH, begin, bellAt, lit, open, passed, play, reach, refund, trainAt, shadowsOf, steppedOn, stepping, sunAt, tick, turned, won, you } from '../public/play/kagefumi/logic.js';

const games = (i: number, bot: string, n: number) => Array.from({ length: n }, (_, k) => play(i, bot, { seed: k + 1, wide: k % 2 === 1 }));

describe('影ふみ: いちばん遠くでふんだ瞬間の記録', () => {
  const run = (seed: number) => {
    const g: any = begin(0, { seed });
    const tape = recorder();
    while (!g.over) {
      tick(g, 1 / 60, BOTS.hunt(g));
      tape.note(g);
    }
    return { g, clip: tape.clip(), mine: g.log.filter((e: any) => e.by === 'you' && e.why === 'step') };
  };
  const rounds = [1, 2, 3, 4, 5, 6].map(run);

  it('keeps only the farthest step of the visitor, with a short while before and after it', () => {
    expect(rounds.some((r) => r.mine.length > 1)).toBe(true);
    for (const { clip, mine } of rounds) {
      if (!mine.length) {
        expect(clip).toBeNull();
        continue;
      }
      expect(clip!.far).toBe(Math.max(...mine.map((e: any) => e.far)));
      const t = clip!.frames.map((f: any) => f.t);
      expect(t[clip!.step] - t[0]).toBeLessThanOrEqual(KEEP + 1e-6);
      expect(t.at(-1)! - t[clip!.step]).toBeLessThanOrEqual(AFTER + 1 / 60);
    }
  });
  it('the frozen frame measures the same shadow that was stepped on, with the visitor still it', () => {
    for (const { g, clip } of rounds) {
      if (!clip) continue;
      const view = viewOf(g, clip.frames[clip.step]);
      expect(view.oni.id).toBe('you');
      expect(steppedOn(view, view.all[0], view.all[clip.to])!.along).toBeCloseTo(clip.far, 6);
    }
  });
  it('plays slowly, stops at the step to draw the line, and ends standing there', () => {
    const clip = rounds.find((r) => r.clip)!.clip!;
    const t = clip.frames.map((f: any) => f.t);
    const before = (t[clip.step] - t[0]) / SLOW;
    expect(momentAt(clip, before / 2).line).toBe(0);
    expect(momentAt(clip, before + HOLD - 0.1)).toMatchObject({ a: clip.step, line: 1, done: false });
    expect(momentAt(clip, 1e9)).toMatchObject({ a: clip.step, line: 1, done: true });
  });
});

describe('影ふみ', () => {
  it('has the real sun of 24 December in Tokyo', () => {
    // Noon height 30.9°, gone at 16:32 in the south-west (azimuth about 241°).
    expect(sunAt(701).alt).toBeCloseTo(31.6, 0);
    expect(sunAt(992).alt).toBeLessThan(0.5);
    expect(sunAt(985).alt).toBeGreaterThan(0.5);
    const { dx, dy } = sunAt(990);
    expect((Math.atan2(dx, dy) * 180) / Math.PI).toBeCloseTo(61, -0.5);
    expect(1.2 * reach(sunAt(960).alt)).toBeGreaterThan(3 * 1.2 * reach(sunAt(870).alt));
  });
  it('a shadow hidden in a larger one cannot be stepped on, and a wall takes the rest of it', () => {
    const g = begin(0, { seed: 1 });
    const p = you(g);
    const s = shadowsOf(g, p)[0];
    const q = { x: p.x + s.dx * 2, y: p.y + s.dy * 2 };
    expect(stepping(g, q, p)).toBeCloseTo(2, 1);
    expect(stepping(g, { x: p.x - s.dx, y: p.y - s.dy }, p)).toBe(0);
    const pipes = g.day.things[0];
    const front = { ...p, x: pipes.x + pipes.w / 2, y: pipes.y - 0.4 };
    expect(shadowsOf(g, front)[0].wall).toBe(pipes);
    expect(shadowsOf(g, front)[0].len).toBeLessThan(1);
    expect(open(g, { ...p, x: pipes.x + pipes.w - 0.2, y: pipes.y + pipes.d + 0.4 })).toHaveLength(0);
  });
  it('nobody starts inside a thing, upright or wide', () => {
    for (const day of DAYS.flatMap((d: any) => [d, turned(d)])) {
      const g: any = begin(DAYS.findIndex((d: any) => d.name === day.name), { wide: day.w > day.h });
      for (const p of g.all) for (const b of g.day.things) if (!b.z0) expect(p.x > b.x && p.x < b.x + b.w && p.y > b.y && p.y < b.y + b.d, `${day.name} ${p.id}`).toBe(false);
    }
  });
  it.each(DAYS.map((d: any, i: number) => [d.name, i]))('%s: who watches the shadows is it for a short time, who stands still for a long one', (_, i) => {
    const mean = (bot: string) => games(i as number, bot, 6).reduce((s, g) => s + you(g).was, 0) / 6;
    const careful = games(i as number, 'careful', 6);
    expect(careful.filter((g) => won(g)).length).toBeGreaterThanOrEqual(4);
    expect(careful.reduce((s, g) => s + you(g).was, 0) / 6).toBeLessThan(mean('still') * 0.7);
  }, 60_000);
  it('opens the next day for who watches the shadows, mostly not for who runs about at random', () => {
    const rate = (bot: string) => {
      const all = DAYS.flatMap((_: any, i: number) => games(i, bot, 8));
      return all.filter((g) => passed(g)).length / all.length;
    };
    // Measured over 300 games a day: watching 76–96%, at random 1–18%.
    expect(rate('careful')).toBeGreaterThan(0.7);
    expect(rate('wild')).toBeLessThan(0.3);
  }, 90_000);
  it('you slide round a thing you run straight into', () => {
    const g: any = begin(0, { seed: 1 });
    const pipes = g.day.things[0];
    Object.assign(you(g), { x: pipes.x + pipes.w * 0.6, y: pipes.y - 0.5 });
    for (let k = 0; k < 90; k++) tick(g, 1 / 30, { x: 0, y: 1 });
    expect(you(g).y).toBeGreaterThan(pipes.y + pipes.d);
  });
  it('there is no place behind a thing where one can simply stand: who is it walks round', () => {
    // Before `around` the pipes of the first day held whoever was it on the other side for the whole day.
    const day: any = DAYS[0];
    let safe = 0;
    let all = 0;
    for (const b of day.things.filter((t: any) => !t.z0)) for (const [x, y] of [[b.x - 0.5, b.y], [b.x + 0.5, b.y + b.d + 0.5], [b.x + b.w, b.y + b.d + 0.9], [b.x + b.w + 0.6, b.y + 0.4]]) for (const seed of [1, 2]) {
      const g: any = begin(0, { seed });
      Object.assign(you(g), { x, y });
      while (!g.over) tick(g, 1 / 20);
      all += 1;
      safe += passed(g) ? 1 : 0;
    }
    expect(safe / all).toBeLessThan(0.1);
  }, 60_000);
  it('light thrown back by the windows gives a second shadow, the other way round, and only where it falls', () => {
    const g: any = begin(6, { seed: 1 });
    const [sun, back] = g.lights;
    expect(back.dx).toBe(sun.dx);
    expect(back.dy).toBe(-sun.dy);
    // The day opens with the visitor in it: both shadows are seen at once, upright and wide
    for (const wide of [false, true]) expect(lit(begin(6, { wide }), 1, you(begin(6, { wide })).x, you(begin(6, { wide })).y)).toBe(true);
    const spots = Array.from({ length: 400 }, (_, k) => ({ ...you(g), x: 0.5 + (k % 20) * 0.6, y: 0.5 + Math.floor(k / 20) }));
    const two = spots.filter((p) => lit(g, 1, p.x, p.y)).length;
    expect(two).toBeGreaterThan(20);
    expect(two).toBeLessThan(300);
  });
  it('a passing train adds a shadow to everybody and takes it away again, and the bell rings before it', () => {
    const g: any = begin(7, { seed: 1 });
    const seen = new Set<number>();
    while (!g.over) {
      tick(g, 1 / 20);
      seen.add(g.lights.length);
      expect(g.lights.length).toBe(trainAt(g.day, g.t) ? 2 : 1);
      if (trainAt(g.day, g.t)) expect(bellAt(g.day, g.t)).toBe(true);
    }
    expect(seen.size).toBe(2);
  });
  it('a shadow stepped on far from its feet gives seconds back, never more than were spent', () => {
    expect([3, 5.9, 6, 8.7, 40].map(refund)).toEqual([0, 0, 1, 3, 8]);
    for (const seed of [1, 2, 3]) expect(you(play(0, 'careful', { seed })).back).toBeLessThanOrEqual(Math.ceil(you(play(0, 'careful', { seed })).was));
  });
  it('ends at sunset, and the times of being it add up', () => {
    const g = begin(3, { seed: 5 });
    while (!g.over) tick(g, 1 / 30);
    expect(g.all.reduce((s: number, p: any) => s + p.was, 0)).toBeCloseTo(LENGTH, 0);
  });
});
