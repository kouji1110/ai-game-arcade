import { describe, expect, it } from 'vitest';
import { RUN, STEP, answer, call, careful, open, posts, reasons, run, spare, tick } from '../public/play/ore-nara/logic.js';
import { STAGES, WHY } from '../public/play/ore-nara/stages.js';

interface Plan { id: string; say: string; note: string; back: string; does: Record<string, unknown> }
interface Stage { id: string; guests: number; picks: number; plans: Plan[]; memo: string; spots: { id: string; staff?: number }[] }
const stages = STAGES as Stage[];
const choices = (s: Stage) => s.plans.flatMap((p, i) => (s.picks === 1 ? [[p.id]] : s.plans.slice(i + 1).map((q) => [p.id, q.id])));

describe('俺ならこうする', () => {
  it.each(stages)('$id: counts everybody once, and the same day comes out the same', (s) => {
    for (const picks of [[], ...choices(s)]) {
      const a = run(s, picks, careful(3));
      expect(a.happy + a.day.gone).toBe(s.guests);
      expect(run(s, picks, careful(3)).happy).toBe(a.happy);
      for (const [why] of reasons(a.day)) expect(why.startsWith('wait:') || why in WHY, why).toBe(true);
    }
  });
  it.each(stages)('$id: can be won, but most of what is shouted does not win', (s) => {
    const them = run(s).happy;
    const wins = choices(s).filter((p) => Math.max(run(s, p).happy, run(s, p, careful(3)).happy) > them).length;
    expect(wins).toBeGreaterThan(0);
    expect(wins / choices(s).length).toBeLessThanOrEqual(0.8);
  });
  it('sends the same guests at the same time, whoever runs the day', () => {
    for (const s of stages) for (const p of s.plans.filter((v) => !v.does.later)) {
      const of = (day: { guests: { id: number; at: number; luck: number[] }[] }) => day.guests.map((g) => [g.id, g.at, ...g.luck]);
      expect(of(open(s, [p.id]))).toEqual(of(open(s)));
    }
  });
  it('moves the helper with the least to do, who is away for a while, and never makes one out of nothing', () => {
    const day = open(STAGES[2]);
    const all = () => Object.values(day.spots as Record<string, { staff: number }>).reduce((n, v) => n + v.staff, 0) + day.running.length + day.away.length;
    const before = all();
    for (let i = 0; i < 200; i++) tick(day);
    const from = spare(day, 'yaki');
    expect(call(day, 'yaki')).toBe(from);
    expect([all(), day.running.length]).toEqual([before, 1]);
    for (let i = 0; i <= RUN / STEP; i++) tick(day);
    expect([all(), day.running.length]).toEqual([before, 0]);
  });
  it('lets the loudest idea of the first place lose, and the armbands win the last', () => {
    const [first, last] = [stages[0]!, stages.at(-1)!];
    expect(run(first, ['reji'], careful(3)).happy).toBeLessThan(run(first).happy);
    const best = choices(last).toSorted((p, q) => run(last, q, careful(3)).happy - run(last, p, careful(3)).happy)[0]!;
    expect(best).toContain('wan');
  });
  it('stops the clock for a trouble until it is answered, and gives every helper back', () => {
    for (const s of stages) for (let i = 0; i < 9; i++) {
      const day = open(s, [], { ask: true });
      const all = () => (Object.values(day.spots) as { staff: number }[]).reduce((n, v) => n + v.staff, 0) + day.running.length + day.away.length;
      const [before, picked] = [all(), [i % 3, Math.floor(i / 3)]];
      let asked = 0;
      while (!day.over) {
        tick(day);
        if (!day.waiting) continue;
        const t = day.t;
        tick(day);
        expect(day.t).toBe(t);
        answer(day, picked[asked++]!);
        expect(all()).toBe(before);
      }
      expect([asked, all(), day.happy + day.gone]).toEqual([2, before, s.guests]);
      expect(day.happy).toBe(run(s, [], null, { answers: picked }).happy);
    }
  });
  it('gives the organisers their own way when nobody answers, and the place of the helpers matters', () => {
    for (const s of stages) expect(run(s, [], null, { place: posts(s) }).happy).toBe(run(s).happy);
    expect(run(stages[4]!, [], null, { place: { iri: 2, meshi: 1, iken: 3 } }).happy).toBeGreaterThan(run(stages[4]!).happy);
    expect(run(stages[0]!, stages[0]!.plans.map((p) => p.id)).happy).toBeLessThan(run(stages[0]!).happy);
  });
});
