import { describe, expect, it } from 'vitest';
import { GOODS, LIMIT, PAUSE, STUN, WARN, act, coming, script, start, step, tally } from '../public/play/makura-nage/sim.js';
import { ROOMS, roomOf } from '../public/play/makura-nage/rooms.js';
import { MOST, fromHash, toHash } from '../public/play/makura-nage/tomo.js';

type Press = [number, string];
type Fight = ReturnType<typeof start>;
/** Presses the buttons of a list at their own times; gives back what was thrown, by whom and when. */
function run(s: Fight, list: Press[], ticks: number) {
  const seen: [number, string, string][] = [];
  const todo = [...list];
  for (let i = 0; i < ticks && !s.done; i++) {
    while (todo.length && todo[0]![0] <= s.t) act(s, todo.shift()![1]);
    for (const e of step(s) as [string, string, string][]) if (e[0] === 'throw') seen.push([s.t, e[1], e[2]]);
  }
  return seen;
}
const past: Press[] = [[10, 'left'], [40, 'pillow'], [80, 'right'], [110, 'futon'], [220, 'pillow']];

describe('まくら投げは、見られている', () => {
  it('the next one throws what was thrown, in the same order and with the same time between', () => {
    const mine = run(start([{ who: 0, hp: 99 }]), past, 400);
    const s = start([{ who: 1, hp: 99, record: past }]);
    s.me.hp = 99;
    const theirs = run(s, [], 330).filter((x) => x[1] === 'f0');
    expect(theirs.map((x) => x[2])).toEqual(mine.map((x) => x[2]));
    const gaps = (l: typeof mine) => l.slice(1).map((x, i) => x[0] - l[i]![0]);
    expect(gaps(theirs)[0]).toBe(gaps(mine)[0]);
  });
  it('a long wait is not learned', () => {
    expect(script([[5, 'left'], [2000, 'pillow']])).toEqual([[5, 'left'], [5 + PAUSE, 'pillow']]);
  });
  it('only a button that did something is written down', () => {
    const s = start([{ who: 0, hp: 9 }]);
    expect(act(s, 'pillow')).toBe(true);
    expect(act(s, 'futon')).toBe(false);
    expect(s.record).toEqual([[0, 'pillow']]);
    expect(tally(s.record)).toMatchObject({ pillow: 1, futon: 0 });
  });
  it('a pillow falls to a pillow and loses to a futon', () => {
    for (const [a, b, left] of [['pillow', 'pillow', []], ['pillow', 'futon', ['futon']], ['futon', 'futon', []]] as const) {
      const s = start([{ who: 0, hp: 99 }]);
      const air = s.air as { k: string; lane: number; y: number; up: number; by: string }[];
      air.push({ k: a, lane: 2, y: 0.4, up: 1, by: 'me' }, { k: b, lane: 2, y: 0.5, up: -1, by: 'f0' });
      for (let i = 0; i < 6; i++) step(s);
      expect((s.air as typeof air).map((x) => x.k)).toEqual([...left]);
    }
  });
  it('the strip above says a throw before it comes, and the lamp makes everybody wait', () => {
    const s = start([{ who: 1, hp: 9, record: past }]);
    expect(coming(s.foes[0], 400).slice(0, 3).map((x) => x[1])).toEqual(['pillow', 'futon', 'pillow']);
    act(s, 'lamp');
    const at = s.foes[0]!.clock;
    for (let i = 0; i < STUN - 2; i++) step(s);
    expect(s.foes[0]!.clock).toBe(at);
  });
  it('the futon wins sooner, which is why anybody uses it', () => {
    const need = (k: 'pillow' | 'futon', hp: number) => Math.ceil(hp / GOODS[k].hurt) * (GOODS[k].wind + GOODS[k].rest);
    expect(need('futon', 9)).toBeLessThan(need('pillow', 9));
  });
  it('every room after the first is made of the rooms before it, and the hall of all of them', () => {
    const records = Array.from({ length: 9 }, (_, i): Press[] => [[i, 'pillow']]);
    const from = (foes: unknown) => (foes as { record: Press[] }[]).map((f) => f.record[0]![0]);
    expect(from(ROOMS[4]!.foes(records)).sort()).toEqual([0, 1, 2, 3]);
    for (let i = 1; i < 9; i++) expect(Math.max(...from(roomOf(i, records).foes))).toBeLessThan(i);
  });
  it('standing in one place and pressing まくら does not win the second room', () => {
    const mash = (s: Fight) => {
      while (!s.done) {
        act(s, 'pillow');
        step(s);
      }
      return s;
    };
    const first = mash(start(ROOMS[0]!.foes([])));
    expect(first.done).toBe('win');
    expect(mash(start(ROOMS[1]!.foes([first.record]))).done).not.toBe('win');
  });
  it('while the teacher looks, whoever moves loses one, and nobody is seen in the dark', () => {
    const at = 20 + WARN + 5;
    const go = (dark: boolean) => {
      const s = start([{ who: 1, hp: 9, record: [50, 100, 150, 200, 250].map((t, i): Press => [t, i % 2 ? 'left' : 'right']) }], [20]);
      run(s, [], at);
      if (dark) act(s, 'lamp');
      act(s, 'left');
      for (let i = 0; i < 100; i++) step(s);
      return [s.me.hp, s.foes[0]!.hp];
    };
    expect(go(false)).toEqual([3, 8]);
    expect(go(true)[0]).toBe(4);
  });
  it('a link carries what was pressed, and a broken one is refused', () => {
    const got = fromHash(toHash(past, 3))!;
    expect(got.turn).toBe(3);
    expect(got.record).toEqual(script(past));
    const long: Press[] = Array.from({ length: 300 }, (_, i) => [i * 30, 'pillow']);
    expect(fromHash(toHash(long, 1))!.record).toHaveLength(MOST);
    for (const bad of ['', '#makura=', '#makura=C', '#makura=CEG_', '#makura=C__', '#makura=A' + 'EG', toHash([[4, 'left']], 1)]) expect(fromHash(bad), bad).toBeNull();
  });
  it('the teacher comes when nobody wins', () => {
    const s = start([{ who: 0, hp: 9 }]);
    run(s, [], LIMIT + 5);
    expect(s.done).toBe('late');
  });
});
