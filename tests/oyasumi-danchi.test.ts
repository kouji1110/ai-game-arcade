import { describe, expect, it } from 'vitest';
import * as logic from '../public/play/oyasumi-danchi/logic.js';

type Night = { cols: number; rows: number; cast?: Record<string, number>; seed: number; tight?: number };
interface Room {
  i: number;
  who: string;
  doze: number;
  from: number;
  home: number;
  link: number;
  state: string;
  held: boolean;
  alert: number;
}
interface Game {
  t: number;
  cols: number;
  rows: number;
  start: number;
  at: number;
  rooms: Room[];
  yawns: { t: number; i: number; n: number }[];
  order: { i: number; by: number }[];
  events: { k: string; i: number }[];
  over: boolean;
  won: boolean;
  knocks: number;
  tries: number;
}
const { DAWN, DT, HOUR, LINGER, NIGHTS, PASS, YAWN, beside, clockOf, dayOf, minuteOf } = logic;
const nightOf = logic.nightOf as unknown as (i: number) => Night;
const rooms = logic.rooms as unknown as (n: Night) => { rooms: Room[]; start: number; at: number };
const open = logic.open as unknown as (n: Night, o?: { kids?: boolean; turn?: boolean }) => Game;
const step = logic.step as unknown as (g: Game, dt?: number) => void;
const press = logic.press as unknown as (g: Game, i: number) => string | null;
const isDozy = logic.isDozy as unknown as (g: Game, i: number) => boolean;
const chain = logic.chain as unknown as (r: Room[], cols: number, rows: number, i: number, t: number) => { n: number; by: number[] } | null;
const threads = logic.threads as unknown as (g: Game) => { at: string; room: string; n: number }[];
const first = logic.first as unknown as () => Game;
const asleep = logic.asleep as unknown as (g: Game) => number;
const drowse = logic.drowse as unknown as (g: Game, i: number) => { dozy: boolean; near: number };
const until = (g: Game, t: number) => {
  while (g.t < t && !g.over) step(g);
};
/** 部屋が横に並んだだけの団地。みんな、いつでも起きている（ねむらせたい人だけ、あとで変える）。 */
function row(whos: string[]) {
  const g = open({ cols: whos.length, rows: 1, seed: 1 });
  g.rooms = whos.map((who, i) => ({ ...g.rooms[i], i, who, doze: 3, from: 4, home: 0, link: -1, state: 'up', held: false, alert: -1 }));
  return g;
}

describe('あくびは、うつる', () => {
  it('goes to the drowsy neighbours only, and the light goes out after it', () => {
    const g = row(['kodomo', 'kodomo', 'kodomo', 'kodomo']);
    for (const i of [0, 1, 2]) g.rooms[i].from = 0;
    step(g);
    expect(isDozy(g, 1)).toBe(true);
    expect(isDozy(g, 3)).toBe(false);
    expect(press(g, 0)).toBe('yawn');
    until(g, PASS * 2 + LINGER + YAWN + 0.3);
    expect(g.rooms.map((q) => q.state)).toEqual(['sleep', 'sleep', 'sleep', 'up']);
    expect(g.yawns).toEqual([expect.objectContaining({ i: 0, n: 3 })]);
    expect(g.order.map((o) => o.by)).toEqual([-1, 0, 1]);
  });

  it('cannot be started by somebody who is wide awake', () => {
    const g = row(['kodomo', 'kodomo']);
    step(g);
    expect(press(g, 0)).toBeNull();
    expect(g.yawns).toHaveLength(0);
    expect(g.events.at(-1)!.k).toBe('no');
  });

  it('waits a moment at the window for somebody who is just getting drowsy', () => {
    const g = row(['kodomo', 'kodomo']);
    g.rooms[0].from = 0;
    g.rooms[1].from = PASS + LINGER * 0.6;
    step(g);
    press(g, 0);
    until(g, 3);
    expect(g.won).toBe(true);
    const h = row(['kodomo', 'kodomo']);
    h.rooms[0].from = 0;
    h.rooms[1].from = PASS + LINGER + 0.3;
    step(h);
    press(h, 0);
    until(h, 3);
    expect(h.won).toBe(false);
  });
});

describe('起きている人をたたくと、目がさめる', () => {
  it('and the next wave passes without making that person drowsy', () => {
    const g = row(['kodomo', 'kodomo']);
    until(g, 3);
    press(g, 0);
    expect(drowse(g, 0)).toMatchObject({ dozy: false, alert: true });
    until(g, 5);
    expect([isDozy(g, 0), isDozy(g, 1)]).toEqual([false, true]);
    until(g, 5 + HOUR);
    expect(isDozy(g, 0)).toBe(true);
  });

  it('and somebody already asleep gets up again; a cat does not', () => {
    const g = row(['kodomo', 'neko', 'kodomo']);
    g.rooms[0].from = 0;
    step(g);
    press(g, 0);
    until(g, 3);
    expect(g.rooms.map((q) => q.state)).toEqual(['sleep', 'sleep', 'up']);
    press(g, 0);
    press(g, 1);
    expect(g.rooms.map((q) => q.state)).toEqual(['up', 'sleep', 'up']);
    expect(g.knocks).toBe(1);
  });

  it('forgives a finger that comes just after the window has turned light again', () => {
    const g = row(['kodomo', 'kodomo']);
    g.rooms[0].from = 0;
    until(g, 3.1);
    expect(isDozy(g, 0)).toBe(false);
    expect(press(g, 0)).toBe('yawn');
  });
});

/** 窓を順に、毎秒 rate 回、押しつづける。 */
function mash(n: Night, rate: number) {
  const g = open(n);
  let k = 0;
  while (!g.over) {
    step(g);
    while (!g.over && k < g.t * rate) press(g, k++ % g.rooms.length);
  }
  return g;
}
/** 色だけ見て、だいだいの窓を、見つけしだい押す。 */
function hurry(n: Night) {
  const g = open(n);
  let wait = 0;
  while (!g.over) {
    step(g);
    if ((wait -= DT) > 0 || g.rooms.some((o) => o.state === 'yawn')) continue;
    const q = g.rooms.find((o) => isDozy(g, o.i));
    if (q) press(g, q.i);
    if (q) wait = 0.4;
  }
  return g;
}
describe('考えない人は、見て待つ人より、ずっとへた', () => {
  it.each([0, 1, 2, 3, 4, 5, 6, 9])('night %i: pressing every window in turn wakes the whole building up', (i) => {
    for (const rate of [2, 3, 5, 8, 12]) {
      const g = mash(nightOf(i), rate);
      expect(g.won, `${rate}/s`).toBe(false);
      expect(asleep(g), `${rate}/s`).toBeLessThan(g.rooms.length / 3);
    }
  });

  it('pressing whatever is orange does get there, in many yawns', () => {
    const all = [0, 1, 2, 3, 4, 5, 6].map((i) => hurry(nightOf(i)));
    expect(all.every((g) => g.won)).toBe(true);
    expect(all.reduce((a, g) => a + g.yawns.length, 0) / all.length).toBeGreaterThan(4);
  });
});

describe('はじめの3部屋', () => {
  it('starts again by itself after a yawn that came too early, and is done by waiting', () => {
    const g = first();
    until(g, 1.8); // いちばん先にねむくなった人を、すぐ押す
    expect(press(g, 0)).toBe('yawn');
    until(g, 6);
    expect(g).toMatchObject({ over: false, tries: 1, yawns: [] });
    expect(g.rooms.every((q) => q.state === 'up')).toBe(true);
    until(g, HOUR + 4.6); // 3人とも、だいだいになってから
    expect(g.rooms.every((q) => isDozy(g, q.i))).toBe(true);
    press(g, 0);
    until(g, HOUR + 8);
    expect(g.won).toBe(true);
  });

  it('can be opened from any of the three windows, but not by hitting them all', () => {
    for (const i of [0, 1, 2])
      for (const t of [4.5, 5.4]) {
        const g = first();
        until(g, t);
        press(g, i);
        until(g, 8.5);
        expect(g.won).toBe(true);
      }
    const g = first();
    for (let k = 0; k < 400; k++) {
      until(g, g.t + 0.15);
      press(g, k % 3);
    }
    expect(g.won).toBe(false);
  });
});

describe('住んでいる人', () => {
  it('a cat is always drowsy, a scary film takes two yawns', () => {
    const g = row(['neko', 'eiga', 'neko']);
    g.rooms[1].from = 0;
    step(g);
    expect(isDozy(g, 0)).toBe(true);
    press(g, 0);
    until(g, 1);
    expect(g.rooms[1]).toMatchObject({ state: 'up', held: true });
    press(g, 2);
    until(g, 3);
    expect(g.rooms[1].state).not.toBe('up');
  });

  it('a yawn goes through the telephone line', () => {
    const g = row(['denwa', 'kodomo', 'kodomo', 'denwa']);
    g.rooms[0].link = 3;
    g.rooms[3].link = 0;
    g.rooms[0].from = g.rooms[3].from = 0;
    step(g);
    press(g, 0);
    until(g, 2.2);
    expect(g.rooms[3].state).toBe('sleep');
    expect(g.rooms[1].state).toBe('up');
  });

  it('a baby cries an hour later and wakes the rooms beside it', () => {
    const g = row(['kodomo', 'baby', 'kodomo', 'kodomo']);
    for (const i of [0, 1, 2]) g.rooms[i].from = 0;
    step(g);
    press(g, 1);
    until(g, 3);
    expect(g.rooms.map((q) => q.state)).toEqual(['sleep', 'sleep', 'sleep', 'up']);
    until(g, HOUR + 4);
    expect(g.rooms.map((q) => q.state)).toEqual(['up', 'up', 'up', 'up']);
  });

  it('nobody is at home before the night shift ends', () => {
    const n = NIGHTS[4] as unknown as Night;
    const g = open(n);
    const i = g.rooms.findIndex((q) => q.who === 'yakin');
    expect(g.rooms[i].state).toBe('away');
    expect(press(g, i)).toBeNull();
    until(g, 2 * HOUR);
    expect(g.rooms[i].state).toBe('up');
  });
});

describe('どの夜にも、ひとあくびで全部ねむる窓と時刻がある', () => {
  it.each(Array.from({ length: 40 }, (_, i) => i))('night %i, played for real, upright and turned', (i) => {
    const n = nightOf(i);
    for (const turn of [false, true]) {
      const g = open(n, { turn });
      // 夜勤の人が帰ったあとの、つぎの波で
      const home = Math.max(...g.rooms.map((q) => q.home));
      let t = g.at;
      while (t < home + 0.5) t += HOUR;
      until(g, t);
      expect(press(g, g.start)).toBe('yawn');
      until(g, t + HOUR * 0.9);
      expect(g.won, `${dayOf(i)} turn ${turn}`).toBe(true);
      expect(g.yawns).toHaveLength(1);
    }
  });

  it('does not come by itself: a yawn at any time puts to sleep less than half on average', () => {
    for (let i = 1; i < 12; i++) {
      const n = nightOf(i);
      const { rooms: list } = rooms(n);
      let sum = 0;
      let m = 0;
      for (let t = 3 * HOUR; t < 4 * HOUR; t += 0.25)
        for (const q of list) {
          const c = chain(list, n.cols, n.rows, q.i, t);
          if (!c) continue;
          sum += c.n;
          m++;
        }
      expect(sum / m / list.length, dayOf(i)).toBeLessThan(0.5);
    }
  });

  it('is the same night every time it is played', () => {
    expect(rooms(nightOf(9))).toEqual(rooms(nightOf(9)));
  });
});

describe('夜の終わり', () => {
  it('comes at six in the morning, asleep or not', () => {
    const g = open(nightOf(0));
    until(g, DAWN + 1);
    expect(g.over).toBe(true);
    expect(g.won).toBe(false);
    expect([0, HOUR, 3 * HOUR, DAWN].map(clockOf)).toEqual(['21:00', '22:00', '0:00', '6:00']);
    expect(minuteOf(HOUR / 2)).toBe(30);
  });

  it('never comes for a small child: every window can be pressed, and a few presses are enough', () => {
    let taps = 0;
    for (let seed = 1; seed <= 12; seed++) {
      const g = open({ cols: 3, rows: 4, cast: { neko: 3, kodomo: 3 }, seed }, { kids: true });
      until(g, DAWN + 5);
      expect(g.over).toBe(false);
      for (let k = 0; k < 40 && !g.over; k++) {
        const q = g.rooms.find((o) => o.state === 'up');
        if (q) {
          expect(press(g, q.i)).toBe('yawn');
          taps++;
        }
        until(g, g.t + 3);
      }
      expect(g.won).toBe(true);
    }
    expect(taps / 12).toBeGreaterThan(2);
    expect(taps / 12).toBeLessThan(9);
  });

  it('leaves one thread for every yawn, unbroken when there was only one', () => {
    const g = open(nightOf(0));
    expect(threads(g)).toEqual([]);
    until(g, g.at);
    press(g, g.start);
    until(g, DAWN);
    expect(threads(g)).toEqual([{ at: clockOf(g.at), room: expect.stringMatching(/^[1-3]0[1-3]$/), n: 9 }]);
    const h = hurry(nightOf(3));
    expect(threads(h)).toHaveLength(h.yawns.length);
    expect(threads(h).reduce((a, y) => a + y.n, 0)).toBe(16);
  });

  it('shows how near somebody is to getting drowsy', () => {
    const g = row(['kodomo']);
    until(g, 1);
    const a = drowse(g, 0).near;
    until(g, 3);
    expect(drowse(g, 0).near).toBeGreaterThan(a);
    until(g, 4.2);
    expect(drowse(g, 0).dozy).toBe(true);
    expect(beside(0, 1, 1)).toEqual([]);
  });
});
