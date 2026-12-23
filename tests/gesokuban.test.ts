import { describe, expect, it } from 'vitest';
import { ARRIVE_WAIT, EVENTS, NIGHTS, TICKETS, bestLook, darkSpan, guests, habit, hiddenIn, left, nightOf, open as openNight, press, rng, step } from '../public/play/gesokuban/logic.js';

type G = { id: number; coat: number; head: number; item: number; inDark?: boolean };
type Box = { n: number; row: number; col: number; who: G | null };
type Night = ReturnType<typeof nightOf>;
interface World {
  night: Night;
  over: boolean;
  won?: boolean;
  tickets: number;
  boxes: Box[];
  arrival: { g: G; t: number } | null;
  queue: { g: G; box: Box; left: number; max: number }[];
  log: { g: G; box: Box; chosen: boolean }[];
  back: { g: G; ok: boolean }[];
  events: { k: string }[];
}
const open = openNight as unknown as (night: Night, seed: number) => World;
type Rule = (g: G, rows: number) => [number | null, number | null];
const look = (g: G) => ({ coat: g.coat, head: g.head, item: g.item }) as Record<string, number>;

/** 決めた目印でしまい、返すときは覚えているとおり（wrong の割合で、まちがえる）に押す人。 */
function play(night: Night, seed: number, rule: Rule | null, wrong = 0, react = 0.9) {
  const w = open(night, seed);
  const r = rng(seed + 3);
  const rows = night.boxes / 4;
  let guard = 0;
  while (!w.over && guard++ < 40000) {
    step(w, 1 / 30);
    w.events.length = 0;
    const q = w.queue[0];
    if (q && q.max - q.left > react) {
      const other = w.boxes.find((b) => b.who && b !== q.box);
      press(w, other && r() < wrong ? other : q.box);
      q.left -= 0.01;
    } else if (w.arrival && w.arrival.t > react) {
      const e = w.boxes.filter((b) => !b.who);
      const [row, col] = rule ? rule(w.arrival.g, rows) : [null, null];
      const fit = e.filter((b) => (row === null || b.row === row) && (col === null || b.col === col));
      const near = e.filter((b) => row === null || b.row === row);
      const list = fit.length ? fit : near.length ? near : e;
      press(w, list[Math.floor(r() * list.length)]);
    }
  }
  expect(guard).toBeLessThan(40000);
  return w;
}

describe('下足番の客', () => {
  it('can always be told apart by what can be seen that night', () => {
    for (let i = 0; i < 16; i++) {
      const night = nightOf(i);
      const keys = ['coat', 'head', 'item'].filter((k) => !hiddenIn(night.events).includes(k));
      for (let seed = 1; seed <= 25; seed++) {
        const list = guests(night, seed) as G[];
        expect(list).toHaveLength(night.n);
        list.forEach((g, a) => {
          for (const q of list.slice(Math.max(0, a - 15), a)) expect(keys.some((k) => look(g)[k] !== look(q)[k]), `${night.name} ${seed}`).toBe(true);
        });
      }
    }
  });

  it('does what the blackboard says', () => {
    const ame = guests(NIGHTS[1], 5) as G[];
    expect(new Set(ame.map((g) => g.item))).toEqual(new Set([1]));
    const dantai = guests(NIGHTS[2], 5) as G[];
    expect(dantai.filter((g) => g.coat === 6)).toHaveLength(6);
    expect((guests(NIGHTS[0], 5) as G[]).some((g) => g.coat === 6)).toBe(false);
    for (const n of NIGHTS) for (const e of n.events) expect(EVENTS[e as keyof typeof EVENTS]).toBeTruthy();
    const [a, b] = darkSpan(18);
    expect(b - a).toBe(7);
  });
});

describe('下足番の一晩', () => {
  it('can be won on every night by somebody who remembers', () => {
    for (let i = 0; i < 14; i++) {
      const w = play(nightOf(i), 40 + i, (g, rows) => [g.head % rows, g.item % 4]);
      expect(w.won, w.night.name).toBe(true);
      expect(left(w)).toBe(0);
      expect(w.back).toHaveLength(w.night.n);
      expect(w.boxes.every((b) => !b.who)).toBe(true);
    }
  });

  it('is lost by wrong boxes, and by doing nothing', () => {
    expect(play(NIGHTS[4], 7, null, 0.9).won).toBe(false);
    const w = open(NIGHTS[0], 3);
    let t = 0;
    while (!w.over && t < 300) {
      step(w, 1 / 30);
      t += 1 / 30;
    }
    expect(w.over).toBe(true);
    expect(w.won).toBe(false);
    expect(w.tickets).toBe(0);
    // だれも箱を決めなくても、客は自分で入れる
    expect(w.log.length).toBeGreaterThanOrEqual(TICKETS);
    expect(w.log.every((l) => !l.chosen)).toBe(true);
    expect(ARRIVE_WAIT).toBeGreaterThan(4);
  });

  it('puts shoes only into an empty box and gives back only from a full one', () => {
    const w = open(NIGHTS[0], 9);
    expect(press(w, w.boxes[0])).toBe('no');
    while (!w.arrival) step(w, 1 / 30);
    expect(press(w, w.boxes[5])).toBe('in');
    expect(w.boxes[5].who).toBeTruthy();
    expect(press(w, w.boxes[5])).toBe('no');
    while (!w.queue.length) step(w, 1 / 30);
    while (w.arrival) press(w, w.boxes.find((b) => !b.who)!);
    const other = w.boxes.find((b) => b.who && b !== w.queue[0].box);
    if (other) {
      expect(press(w, other)).toBe('miss');
      expect(w.tickets).toBe(TICKETS - 1);
    }
    expect(press(w, w.queue[0].box)).toBe('ok');
  });
});

describe('しまい方の決まり', () => {
  it('finds the rule somebody used, whichever it is', () => {
    const rules: [string, string, Rule][] = [
      ['coat', 'row', (g, rows) => [g.coat % rows, null]],
      ['head', 'row', (g, rows) => [g.head % rows, null]],
      ['item', 'col', (g) => [null, g.item % 4]],
      ['coat', 'col', (g) => [null, g.coat % 4]],
    ];
    for (const [feature, axis, rule] of rules) {
      let hit = 0;
      for (let seed = 1; seed <= 12; seed++) {
        const w = play(NIGHTS[4], seed, rule);
        const h = habit(w.log, w.night.boxes);
        if (h.kind === 'rule' && h.rules[0].feature === feature && h.rules[0].axis === axis) hit++;
      }
      expect(hit, `${feature} ${axis}`).toBeGreaterThanOrEqual(10);
    }
  });

  it('seldom finds a rule where there was none, and knows left to right', () => {
    let found = 0;
    for (let seed = 1; seed <= 40; seed++) {
      const w = play(NIGHTS[4], seed, null);
      if (habit(w.log, w.night.boxes).kind === 'rule') found++;
    }
    expect(found).toBeLessThanOrEqual(6);
    const w = open(NIGHTS[4], 2);
    while (!w.over) {
      step(w, 1 / 30);
      if (w.queue[0]) press(w, w.queue[0].box);
      if (w.arrival) press(w, w.boxes.find((b) => !b.who)!);
    }
    expect(habit(w.log, 16).kind).toBe('order');
  });

  it('says which mark was worth least that night', () => {
    const rain = play(NIGHTS[1], 4, null);
    expect(bestLook(rain.back, rain.night)!.at(-1)!.feature).toBe('item');
    const steam = play(NIGHTS[5], 4, null);
    expect(bestLook(steam.back, steam.night)!.at(-1)!.feature).toBe('head');
  });
});
