import { describe, expect, it } from 'vitest';
import { GOODS, LIMIT, PAUSE, STUN, WARN, act, coming, script, start, step, tally } from '../public/play/makura-nage/sim.js';
import { ROOMS, roomOf } from '../public/play/makura-nage/rooms.js';
import { LAST, ROOMS as TE_ROOMS, TEACHER, can, darkAt, habits, naps, play, sheet, start as begin } from '../public/play/makura-nage/te.js';
import { softer, solve } from '../public/play/makura-nage/yomi.js';
import { MOST, fromHash, fromTe, teHash, toHash } from '../public/play/makura-nage/tomo.js';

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

type Te = ReturnType<typeof begin>;
type Happened = { acts: string[]; hits: { i: number }[]; seen: number[] };
/** Presses one move after another (T by itself after F). */
const go = (s: Te, keys: string) =>
  [...keys].reduce((a, k) => {
    const next = play(a, k).s as Te;
    return next.me.lift && !next.done ? (play(next, 'T').s as Te) : next;
  }, s);

describe('まくら投げは、見られている: one move at a time', () => {
  it('the next one does what was pressed, in the same order, and begins again', () => {
    const s = begin([{ who: 1, hp: 9, list: ['L', 'F', 'P'] }]);
    expect(sheet(s.foes[0], 0).slice(0, 6).map((x) => x[1])).toEqual(['L', 'F', 'T', 'P', 'L', 'F']);
  });
  it('whoever is hit lies still for one move, so everything after it comes one later, and a futon is dropped', () => {
    const s = play(begin([{ who: 1, hp: 9, list: ['F', 'Z', 'R'] }]), 'P').s;
    expect(s.foes[0]!.hp).toBe(8);
    expect(sheet(s.foes[0], 1).slice(0, 3).map((x) => x[1])).toEqual(['-', 'Z', 'R']);
  });
  it('two pillows fall, a futon goes through a pillow, and a sleeper is hurt twice as much', () => {
    const one = (list: string[], keys: string) => go(begin([{ who: 1, hp: 9, list }]), keys);
    expect([one(['P'], 'P').me.hp, one(['P'], 'P').foes[0]!.hp]).toEqual([3, 9]);
    expect(one(['P'], 'F')).toMatchObject({ me: { hp: 2 } });
    expect(one(['R', 'P'], 'RP').me.hp).toBe(3);
    expect(one(['Z'], 'P').foes[0]!.hp).toBe(7);
  });
  it('the teacher scolds whoever is not asleep, and nobody in the dark', () => {
    const wait = begin([{ who: 1, hp: 9, lane: 0, list: ['L'] }]);
    const lit = go(wait, 'ZZZZR');
    expect([lit.me.hp, lit.foes[0]!.hp]).toEqual([2, 8]);
    const dark = go(wait, 'ZZZDR');
    expect([dark.me.hp, dark.foes[0]!.hp]).toEqual([3, 9]);
    expect(TEACHER.at(-1)).toBe(LAST);
  });
  it('no futon from the middle ends the first room of imitators, and pillows leave an easier one than futons', () => {
    const after = (l: string) => solve(TE_ROOMS[1]!.foes([[...l]], null), undefined, 400, 1)[0]!.t;
    expect(after('PRPLZPLP')).toBeGreaterThan(2);
    expect(after('FF')).toBeGreaterThan(after('PRPLZPLP') + 3);
  });
  it('every room can be won after a player without futons and after one with all', () => {
    for (const use of ['LRPZ', 'LRPFZ']) {
      const past: string[][] = [];
      for (const room of TE_ROOMS) {
        const win = solve(room.foes(past, null), [...use, 'D'], 400, 1)[0];
        expect(win?.done, `${use} ${room.name}`).toBe('win');
        past.push(win.mine);
      }
    }
  });
  it('knows a slower win that leaves an easier opponent', () => {
    const foes = TE_ROOMS[1]!.foes([['F', 'F']], null);
    const next = (l: string[]) => TE_ROOMS[2]!.foes([['F', 'F'], l], null);
    const quick = solve(foes, undefined, 300, 1)[0]!;
    const now = solve(next(quick.mine), undefined, 300, 1)[0]!.t;
    expect(softer(foes, next, now)!.next).toBeLessThan(now);
  });
  it('says only habits that are counted from the moves', () => {
    expect(naps(['Z', 'F', 'P', 'Z'])).toBe(1);
    const said = habits([['P', 'R', 'P', 'R'], ['P', 'R'], ['P', 'R'], ['P', 'R']]);
    expect(said).toEqual(['投げたあと、5回のうち5回は「右へ動く」。', '4部屋のうち4部屋で、最初の手が「まくら」。']);
  });
  it('the paper never lies: what it says, and who will be scolded, is what happens as long as nobody is hit', () => {
    let x = 7;
    const dice = (n: number) => (x = (x * 16807) % 2147483647) % n;
    for (let g = 0; g < 300; g++) {
      const list = () => Array.from({ length: 2 + dice(8) }, () => 'LRPFZD'[dice(6)]!);
      let s: Te = begin([{ who: 1, hp: 9, lane: 1, list: list() }, { who: 2, hp: 9, lane: 4, list: list() }]);
      s.me.hp = 99;
      while (!s.done) {
        const said: Map<number, string>[] = s.foes.map((f: Te['foes'][number]) => new Map(sheet(f, s.t) as [number, string][]));
        const dim = darkAt(s);
        const keys = ['T', 'Z', 'L', 'R', 'D'].filter((k) => can(s, k));
        const [first, t] = [keys[dice(keys.length)]!, s.t + 1];
        const { s: next, ev } = play(s, first) as unknown as { s: Te; ev: Happened };
        s.foes.forEach((_: unknown, i: number) => {
          expect(ev.acts[i + 1]).toBe(said[i]!.get(t));
          const awake = !['Z', '-'].includes(said[i]!.get(t)!);
          if (TEACHER.includes(t) && !ev.hits.some((h) => h.i === i)) expect(ev.seen.includes(i)).toBe(awake && !dim.has(t));
        });
        // what stood there for the move after the next holds too, unless something was thrown or switched off
        if (first !== 'D' && !ev.hits.some((h) => h.i >= 0) && !next.done) next.foes.forEach((f: Te['foes'][number], i: number) => expect(sheet(f, t)[0]![1]).toBe(said[i]!.get(t + 1)));
        s = next;
      }
    }
  });
  it('says which move of which room it was that hit', () => {
    const hit = play(play(begin([{ who: 1, hp: 9, from: 1, list: ['Z', 'P'] }]), 'Z').s, 'Z').ev!;
    expect(hit.hits).toMatchObject([{ i: -1, by: 0, nth: 2, asleep: true, n: 2 }]);
  });
  it('a link carries the moves, and a broken one is refused', () => {
    expect(fromTe(teHash(['L', 'P', 'F'], 2))).toEqual({ turn: 2, list: ['L', 'P', 'F'] });
    for (const bad of ['', '#te=', '#te=B', '#te=BLL', '#te=BPX', '#te=APP']) expect(fromTe(bad), bad).toBeNull();
    expect(can(begin([{ who: 0, hp: 1, list: ['Z'] }]), 'T')).toBe(false);
  });
});
