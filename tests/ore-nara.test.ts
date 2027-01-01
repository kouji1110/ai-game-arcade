import { describe, expect, it } from 'vitest';
import { RUN, STEP, answer, call, careful, deal, effects, open, posts, reasons, run, spare, tick } from '../public/play/ore-nara/logic.js';
import { STAGES, WHY } from '../public/play/ore-nara/stages.js';
import { AFTER } from '../public/play/ore-nara/troubles.js';

interface Plan { id: string; say: string; note: string; back: string; does: Record<string, unknown> }
interface Choice { say: string; back: string; then?: string; does: Record<string, unknown> }
interface Trouble { id: string; say: string; t: number; usual: number; choices: Choice[] }
interface Stage { troubles: Trouble[]; more: Trouble[]; id: string; guests: number; picks: number; plans: Plan[]; memo: string; spots: { id: string; staff?: number }[] }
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
        answer(day, picked[asked++] ?? 0);
        expect(all()).toBe(before);
      }
      expect([asked, all(), day.happy + day.gone]).toEqual([day.troubles.length, before, s.guests]);
      expect(day.happy).toBe(run(s, [], null, { answers: day.answers }).happy);
    }
  });
  it('gives the organisers their own way when nobody answers, and the place of the helpers matters', () => {
    for (const s of stages) expect(run(s, [], null, { place: posts(s) }).happy).toBe(run(s).happy);
    expect(run(stages[4]!, [], null, { place: { iri: 2, meshi: 1, iken: 3 } }).happy).toBeGreaterThan(run(stages[4]!).happy);
    expect(run(stages[0]!, stages[0]!.plans.map((p) => p.id)).happy).toBeLessThan(run(stages[0]!).happy);
  });
  it('brings two other troubles every time, the unseen ones first, and any two of them leave the place winnable', () => {
    let seed = 1;
    const dice = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    for (const s of stages) {
      const met: string[] = [];
      for (let i = 0; i < 6; i++) {
        const day = deal(s, dice, met) as Trouble[];
        expect(new Set(day.map((v) => v.id)).size).toBe(2);
        expect(day[1]!.t - day[0]!.t).toBeGreaterThan(8);
        met.push(...day.map((v) => v.id));
        if (i === 1) expect(new Set(met).size).toBe(4);
        const them = run(s, [], null, { troubles: day }).happy;
        expect(choices(s).some((p) => Math.max(run(s, p, null, { troubles: day }).happy, run(s, p, careful(3), { troubles: day }).happy) > them)).toBe(true);
      }
      expect(new Set(met).size).toBe(5);
    }
  });
  it('knows every follow-up and every reason, and the organisers never cause a follow-up', () => {
    const all = [...stages.flatMap((s) => [...s.troubles, ...s.more]), ...(Object.values(AFTER) as unknown as Trouble[])];
    const wants = all.flatMap((v) => v.choices.flatMap((c) => c.then ?? []));
    expect(wants.toSorted()).toEqual(Object.keys(AFTER).toSorted());
    for (const v of all) {
      expect(v.choices).toHaveLength(3);
      expect(v.choices[v.usual]!.then).toBeUndefined();
      for (const c of v.choices) for (const k of ['sour', 'leave']) { const d = c.does[k] as { why: string } | undefined; if (d) expect(WHY).toHaveProperty(d.why); }
    }
    const day = run(stages[0], [], null, { answers: [1, 1] }).day;
    expect(day.troubles.map((v: Trouble) => v.id)).toEqual(['koge', 'aisatsu', 'kaichou']);
  });
  it('compares one answer with the organisers\u2019, by the name of the trouble: a follow-up that is gone must not shift the others', () => {
    const s = stages[0]!, all = [...s.troubles, ...s.more];
    // もちを甘酒に入れると、2つめの事件の前に、つづき（yaki）が起きる
    const troubles = [{ ...all.find((v) => v.id === 'mochi')!, t: 16 }, { ...all.find((v) => v.id === 'koge')!, t: 33 }];
    const day = run(s, ['tsugi'], null, { troubles, answers: [0, 1, 2] }).day;
    expect(day.troubles.map((v: Trouble) => v.id)).toEqual(['mochi', 'yaki', 'koge']);
    const [first] = effects(s, ['tsugi'], { troubles, day });
    const without = run(s, ['tsugi'], null, { troubles, answers: [2, 2] });
    expect(without.day.troubles.map((v: Trouble) => v.id)).toEqual(['mochi', 'koge']);
    expect(first!.by).toBe(day.happy - without.happy);
  });
  it('lets an answer be felt in every place: for some plan, most answers move at least two people', () => {
    for (const s of stages) {
      const moved = [...s.troubles, ...s.more].flatMap((v) => v.choices.flatMap((_, a) => {
        if (a === v.usual) return [];
        const troubles = [{ ...v, t: s.troubles[0]!.t }];
        return [Math.max(...choices(s).map((p) => Math.abs(run(s, p, null, { troubles, by: { [v.id]: a } }).happy - run(s, p, null, { troubles }).happy)))];
      }));
      expect(moved.filter((n) => n >= 2).length / moved.length, s.id).toBeGreaterThanOrEqual(0.8);
    }
  });
  it('a plan that changes what the stall sells changes its sign and the words of the troubles, not the numbers', () => {
    const fes = stages.find((s) => s.id === 'fes')!;
    const day = open(fes, ['onigiri'], { troubles: [...fes.troubles, ...fes.more] });
    expect(day.stage.spots.find((s: { id: string }) => s.id === 'yaki').name).toBe('おにぎり');
    const words = (list: Trouble[]) => list.map((v) => [v.say, ...v.choices.flatMap((c) => [c.say, c.back])].join()).join();
    expect(words([...day.troubles, day.dressed(AFTER.kaien)])).not.toMatch(/焼|ソース|鉄板/);
    expect(day.word(WHY.soba[0])).toBe('焼きそばが食べたかった');
    // Every phrase to be changed is still somewhere in the game.
    const said = JSON.stringify([fes, AFTER, WHY]);
    for (const [before] of (fes.plans.find((p) => p.id === 'onigiri') as unknown as { turns: { words: string[][] } }).turns.words) expect(said).toContain(`${before}`);
    expect(open(fes, ['hiroge']).stage).toBe(fes);
  });
});
