import { describe, expect, it } from 'vitest';
import * as L from '../public/play/ugoitenaimon/logic.js';
import * as R from '../public/play/ugoitenaimon/nigeru.js';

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

/** The other side: the player is a child, and the one who counts says it as somebody really did. */
describe('うごいてないもん, 走る側', () => {
  const run = (w: G, go: (g: G) => boolean) => {
    const g: G = R.start(w.rows, w.me, 1, w.need, w);
    while (!g.over) R.tick(g, 1 / 60, go(g));
    return g;
  };
  const end = (g: G) => R.BEFORE + R.rowOf(g).reduce((a: number, b: number) => a + b, 0) + L.TURN;

  it('can be won against everybody by letting go in time, and never by waiting or by never letting go', () => {
    for (const o of R.ONI) {
      const good = run(o, (g) => R.until(g) > g.me.stop + (g.me.sway ? 0.3 : 0) + 0.35);
      expect(good.over, o.id).toBe('touch');
      expect(run(o, () => true).over, o.id).toBe('caught');
      expect(run(o, () => false).over, o.id).toBe('dusk');
      expect(run(o, (g) => g.phase === 'wall' && g.said < 5).over, o.id).toBe('dusk');
    }
  });
  it('has two habits which the gaps alone do not tell', () => {
    const one = (id: string) => R.ONI.find((o: G) => o.id === id) as G;
    // ばあちゃん: who counts on the pace heard while standing still is turned on while still running
    const gran = one('mimi');
    const trusting = run(gran, (g) => g.phase === 'wall' && g.pt < end(g) - g.me.stop - 0.35);
    expect(trusting.over).toBe('caught');
    expect(R.why(trusting)).toContain('足音');
    // しゃしん屋さん: stopping at the last letter every time is safe and too early
    const photo = one('shashin');
    expect(run(photo, (g) => g.phase === 'wall' && g.said < 9).over).toBe('dusk');
    expect(run(photo, (g) => g.phase === 'wall').over).toBe('dusk');
    // and the hand, which is up before the turn, is warning enough
    expect(run(photo, (g) => g.phase !== 'look' && R.raiseOf(g) === 0).over).toBe('touch');
  });
  it('says what really happened when it was lost', () => {
    const tama = R.ONI.find((o: G) => o.me === 'tama');
    const g = run(tama, (q) => q.phase === 'wall' && q.pt < end(q) - q.me.stop - 0.12);
    expect(g.me.moved).toBe('balloon');
    expect(R.why(g)).toContain('風船');
  });
  it('carries a rhythm in a link and leaves alone what is no rhythm', () => {
    const rows = [[0.2, 0.3, 1, 0.15, 0.4, 0.4, 2.5, 0.2, 0.15], Array(9).fill(0.42), Array(9).fill(9)];
    const got: G = R.unpack(R.pack([...rows, [1, 2]], 'non', 3));
    expect(got).toMatchObject({ me: 'non', took: 3 });
    expect(got.rows).toHaveLength(3);
    got.rows[0].forEach((b: number, i: number) => expect(Math.abs(b / rows[0]![i]! - 1)).toBeLessThan(0.04));
    expect(got.rows[2][0]).toBeCloseTo(6, 1);
    for (const bad of ['', '#watashi-ga-oni=', '#watashi-ga-oni=13abc', '#watashi-ga-oni=93ggggggggg', '#watashi-ga-oni=13<b>aaaaaa']) expect(R.unpack(bad)).toBeNull();
    expect(R.tidy('x')).toEqual([]);
  });
});
