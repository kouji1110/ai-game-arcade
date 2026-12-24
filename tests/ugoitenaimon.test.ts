import { describe, expect, it } from 'vitest';
import * as L from '../public/play/ugoitenaimon/logic.js';

type G = any;
/** 1つの夕方を遊ぶ。rhythm は、つぎの1文字までの間。うごいた子は、1回に2人まで指す。 */
function play(ev: G, rhythm: (chant: number, said: number, near: number) => number, seed: number) {
  const r = L.lottery(seed * 31 + 7);
  const g: G = L.open(ev);
  let wait = 0.4;
  let look = 0.5;
  let named = 0;
  while (!g.over && g.t < 900) {
    L.tick(g, 1 / 60);
    if (g.phase === 'wall') {
      wait -= 1 / 60;
      if (wait <= 0 && L.say(g)) wait = rhythm(g.chant, g.said - 1, Math.min(...L.left(g).map((k: G) => k.d))) * (0.9 + r() * 0.2);
      look = 0.5;
      named = 0;
    } else if (g.phase === 'look') {
      wait = 0.5;
      look -= 1 / 60;
      const k = L.left(g).find((q: G) => q.moved && !q.kame);
      if (look <= 0 && k && named < 2) {
        L.point(g, k.id);
        named++;
        look = 0.5;
      }
    }
  }
  return g;
}
const rate = (rhythm: Parameters<typeof play>[1], days: G[]) => {
  let n = 0;
  for (const ev of days) for (let i = 0; i < 20; i++) n += L.won(play({ ...ev, seed: ev.seed + i * 100 }, rhythm, i)) ? 1 : 0;
  return n / (days.length * 20);
};

describe('うごいてないもん', () => {
  const later = L.EVENINGS.slice(1);

  it('is lost by an even rhythm and by a hurried one, and won by breaking it', () => {
    const even = rate(() => 0.35, later);
    const hurry = rate(() => 0.11, later);
    const change = rate((c, i, near) => (c % 2 ? (i < 6 ? 0.5 : 0.13) : i < 3 ? 0.15 : i < 8 ? 0.45 : 0.14) * (near < 3 ? 0.7 : 1), later);
    expect(even).toBeLessThan(0.1);
    expect(hurry).toBeLessThan(0.15);
    expect(change).toBeGreaterThan(0.5);
  });

  it('lets anybody win the first evening', () => {
    expect(rate(() => 0.3, [L.EVENINGS[0]])).toBeGreaterThan(0.7);
  });

  it('is honest: who has not moved cannot be caught, and comes three steps nearer', () => {
    const g: G = L.open(L.EVENINGS[1]);
    while (g.phase !== 'look') {
      L.say(g);
      L.tick(g, 1 / 60);
    }
    const k = g.kids[0];
    Object.assign(k, { moved: false, tipAt: 0 });
    const was = k.d;
    expect(L.point(g, k.id)).toBe(false);
    expect(k.out).toBe(false);
    expect(was - k.d).toBeCloseTo(1.6);
    k.moved = true;
    expect(L.point(g, k.id)).toBe(true);
    expect(k.out).toBe(true);
  });

  it('never shows the tortoise moving, and he comes nearer all the same', () => {
    const g: G = L.open(L.EVENINGS[5]);
    const kame = g.kids.find((k: G) => k.kame);
    const start = kame.d;
    for (let i = 0; i < 4000 && !g.over && g.chant < 4; i++) {
      const was = kame.d;
      if (i % 12 === 0) L.say(g);
      const looking = g.phase !== 'wall';
      L.tick(g, 1 / 60);
      if (looking) expect(kame.d).toBe(was);
      expect(kame.moved).toBe(false);
    }
    expect(kame.d).toBeLessThan(start - 1);
  });

  it('puts nobody behind the player, whose own shadow would hide them', () => {
    for (const ev of [...L.EVENINGS, L.anyEvening(3), L.anyEvening(8)]) for (const k of L.open(ev).kids) expect(Math.abs(k.lane)).toBeGreaterThan(0.15);
  });

  it('the hint after two lost tries is true: a slow round, then a quick one, catches those who remember', () => {
    for (const ev of later) {
      const caught = (rhythm: Parameters<typeof play>[1]) => [0, 1, 2, 3, 4, 5].reduce((n, i) => n + L.caughtOf(play({ ...ev, seed: ev.seed + i * 100 }, rhythm, i)).filter((k: G) => k.mem >= 0.6).length, 0);
      expect(caught((chant) => (chant % 2 ? 0.5 : 0.16)), ev.name).toBeGreaterThan(caught((_, said) => (said < 6 ? 0.5 : 0.16)));
    }
  });
});
