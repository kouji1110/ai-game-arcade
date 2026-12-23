import { describe, expect, it } from 'vitest';
import { ARRIVE_WAIT, EVENTS, EYE, NIGHTS, TICKETS, bestLook, darkSpan, guests, habit, hiddenIn, left, nightOf, open as openNight, press, rng, sayHabit, step } from '../public/play/gesokuban/logic.js';

type G = { id: number; coat: number; head: number; item: number; inDark?: boolean };
type Box = { n: number; row: number; col: number; who: G | null };
type Night = ReturnType<typeof nightOf>;
interface World {
  night: Night;
  over: boolean;
  won?: boolean;
  tickets: number;
  boxes: Box[];
  arrival: { g: G; t: number; left: number; eye?: Box } | null;
  queue: { g: G; box: Box; left: number; max: number }[];
  log: { g: G; box: Box; chosen: boolean }[];
  back: { g: G; ok: boolean }[];
  events: { k: string; box?: Box }[];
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
  it('is no wall on Tuesday: not much longer than Monday, and rainy for everybody', () => {
    expect(NIGHTS[1]!.n - NIGHTS[0]!.n).toBeLessThanOrEqual(2);
    for (let i = 1; i < 7; i++) expect(NIGHTS[i]!.n).toBeGreaterThan(NIGHTS[i - 1]!.n);
  });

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

  it('shows for a good while which box a guest is going to use, and another box still helps', () => {
    const w = open(NIGHTS[0], 3);
    while (!w.arrival?.eye) step(w, 1 / 30);
    expect(EYE).toBeGreaterThan(2);
    expect(w.arrival.left).toBeGreaterThan(EYE - 0.1);
    expect(w.events.some((e) => e.k === 'eye')).toBe(true);
    const box = w.arrival.eye;
    // そのままなら、見つめていた箱へ
    const other = open(NIGHTS[0], 3);
    while (!other.log.length) step(other, 1 / 30);
    expect(other.log[0]!.box.n).toBe(box.n);
    expect(other.log[0]!.chosen).toBe(false);
    // 別の箱を押せば、そちらへ
    const mine = w.boxes.find((b) => !b.who && b !== box)!;
    expect(press(w, mine)).toBe('in');
    expect([w.log[0]!.box.n, w.log[0]!.chosen, box.who]).toEqual([mine.n, true, null]);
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
  }, 30000);

  /** 箱を選ぶ手を渡して、一晩。slip の割合で、うっかり適当な箱に入れる */
  type Pick = (g: G & { shoe: string }, empty: Box[], w: World) => Box[];
  function choose(night: Night, seed: number, pick: Pick, slip = 0.1) {
    const w = open(night, seed);
    const r = rng(seed + 3);
    while (!w.over) {
      step(w, 1 / 30);
      w.events.length = 0;
      if (w.queue[0]) press(w, w.queue[0].box);
      if (!w.arrival || w.arrival.t < 0.9) continue;
      const e = w.boxes.filter((b) => !b.who);
      const fit = r() < slip ? [] : pick(w.arrival.g as G & { shoe: string }, e, w);
      const from = fit.length ? fit : e;
      press(w, from[Math.floor(r() * from.length)]!);
    }
    return habit(w.log, w.night.boxes) as { kind: string; rules: { feature: string; axis: string; ex: string }[] };
  }
  const away = (a: Box, b: Box) => Math.abs(a.row - b.row) + Math.abs(a.col - b.col);

  it('reads the simpler ways too: with a hat or without, by the shoes, and in what order', () => {
    const ways: [string, Pick, (h: ReturnType<typeof choose>) => boolean, number][] = [
      ['帽子のあるなしで上下', (g, e) => e.filter((b) => b.row < 2 === g.head > 0), (h) => ['hat', 'head'].includes(h.rules[0]?.feature ?? ''), 10],
      ['荷物のあるなしで左右', (g, e) => e.filter((b) => b.col < 2 === g.item > 0), (h) => ['bag', 'item'].includes(h.rules[0]?.feature ?? ''), 10],
      ['靴の種類で段', (g, e) => e.filter((b) => b.row === g.shoe.length % 4), (h) => h.rules[0]?.feature === 'shoe', 9],
      ['左上から', (_, e) => [e[0]!], (h) => h.kind === 'order', 12],
      ['右下から', (_, e) => [e.at(-1)!], (h) => h.kind === 'back', 12],
      ['左の列から', (_, e) => [[...e].sort((a, b) => a.col - b.col || a.row - b.row)[0]!], (h) => h.kind === 'down', 12],
      ['前の人のとなり', (_, e, w) => e.filter((b) => w.log.length && away(b, w.log.at(-1)!.box) === 1), (h) => h.kind === 'next', 11],
      ['下の段は使わない', (_, e) => e.filter((b) => b.row < 3), (h) => h.kind === 'empty' && h.rules[0]!.ex === 'いちばん下の段', 9],
    ];
    for (const [name, pick, ok, least] of ways) {
      const found = Array.from({ length: 14 }, (_, i) => choose(NIGHTS[6], i + 1, pick, name.includes('使わない') ? 0 : 0.1));
      expect(found.filter(ok).length, name).toBeGreaterThanOrEqual(least);
      for (const h of found) expect(sayHabit(h as never)).not.toMatch(/undefined|あなた/);
    }
  }, 60000);

  it('seldom finds anything where there was nothing', () => {
    const found = [2, 4, 6].flatMap((n) => Array.from({ length: 25 }, (_, i) => choose(NIGHTS[n]!, i + 1, (_g, e) => e)));
    expect(found.filter((h) => h.kind !== 'none').length / found.length).toBeLessThan(0.16);
    // 決まりがない、とは言わない。読みとれなかっただけかもしれない
    expect(sayHabit({ kind: 'none', rules: [] } as never)).toBe('決まりは、読みとれなかった');
  }, 60000);

  it('says which mark was worth least that night', () => {
    const rain = play(NIGHTS[1], 4, null);
    expect(bestLook(rain.back, rain.night)!.at(-1)!.feature).toBe('item');
    const steam = play(NIGHTS[5], 4, null);
    expect(bestLook(steam.back, steam.night)!.at(-1)!.feature).toBe('head');
  });
});
