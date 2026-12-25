import { describe, expect, it } from 'vitest';
import { EARLY, GIVE_UP, GUESTS, LIMIT, NEED, PEOPLE, SETTLE, below, next, open, over, press, rush, seen, step, versus } from '../public/play/atodashi/logic.js';
import { SAID } from '../public/play/atodashi/words.js';

type Match = any;
const DT = 1 / 120;
/** The hand that wins against everybody on the table (or loses, where losing is better). */
const best = (g: Match, hands: number[]) => [0, 1, 2].find((h) => (g.who.lose ? versus(h, hands) < 0 : versus(h, hands) > 0)) ?? over(hands[0]);
/** One match by somebody who needs `react` seconds from seeing a hand open to pressing; `blind` never looks. */
function match(who: (typeof PEOPLE)[number], seed: number, how: { react?: number; blind?: boolean; fake?: boolean }, speed = 1) {
  const g: Match = open(who, seed, speed);
  let luck = seed * 16807;
  const any = () => Math.floor(((luck = (luck * 16807) % 2147483647) / 2147483647) * 3);
  while (!g.over) {
    const th = g.th;
    let plan: { h: number; t: number } | null = null;
    const guess = any();
    for (let t = th.t0; !th.done; t += DT) {
      if (how.blind) {
        if (t >= 0.05 && th.pick === null) press(g, guess, t);
      } else if (who.sees && how.fake) {
        if (t > -0.6 && t < -0.5) press(g, 0, t);
        if (t > 0.05) press(g, 1, t);
      } else {
        const settled = th.hands.length && th.keys.length && t >= th.keys.at(-1)!.t + th.open * 0.5;
        if (settled && !plan) plan = { h: best(g, th.hands), t: Math.max(-0.1, t + how.react!) };
        // whoever hears what will be put out can have the hand ready
        if (who.says && !plan) plan = { h: over(th.says), t: 0 };
        if (plan && t >= plan.t) press(g, plan.h, t);
      }
      step(g, t);
    }
    if (!g.over) next(g, th.done.kind === 'draw');
  }
  return g.me >= NEED;
}
const share = (who: (typeof PEOPLE)[number], how: Parameters<typeof match>[2], speed = 1) => Array.from({ length: 300 }, (_, i) => match(who, i + 1, how, speed)).filter(Boolean).length / 300;

describe('あとだしは、0.2秒まで', () => {
  it('is won by looking and not by pressing blindly', () => {
    for (const who of PEOPLE) {
      expect(share(who, { blind: true }), `${who.id} blind`).toBeLessThan(0.62);
      if (!who.sees) expect(share(who, { react: 0.4 }), `${who.id} looking`).toBe(1);
    }
    // somebody slow gets past the first people and not past the fast ones
    const slow = PEOPLE.filter((p) => !p.sees && share(p, { react: 0.56 }) > 0.9).map((p) => p.id);
    expect(slow).toEqual(expect.arrayContaining(['yuu', 'baa', 'jii', 'futa', 'bucho']));
    expect(slow).not.toContain('mio');
  });

  it('lets 課長 be beaten only by showing him another hand first', () => {
    const kacho = PEOPLE.find((p) => p.sees)!;
    expect(share(kacho, { fake: true })).toBe(1);
    const g: Match = open(kacho, 3);
    press(g, 2, -0.4);
    for (let t = -0.4; !g.th.done; t += DT) step(g, t);
    expect(g.th.hands[0]).toBe(over(2));
    expect(g.th.keys[0].t).toBeGreaterThanOrEqual(SETTLE);
    expect(g.th.done).toMatchObject({ kind: 'hand', won: false });
  });

  it('counts the last hand and its moment', () => {
    const g: Match = open(PEOPLE[0], 5);
    const h = g.th.hands[0];
    press(g, below(h), -0.1);
    press(g, over(h), 0.19);
    step(g, LIMIT + 0.03);
    expect(g.th.done).toMatchObject({ kind: 'hand', won: true, late: 0.19 });
    // a hand that is out cannot be changed any more after the 0.2 seconds, and a first one then is 「あとだし」
    next(g);
    press(g, below(g.th.hands[0]), 0);
    expect(press(g, over(g.th.hands[0]), 0.21)).toBeNull();
    step(g, 0.23);
    expect(g.th.done.won).toBe(false);
    next(g);
    press(g, over(g.th.hands[0]), 0.24);
    expect(step(g, 0.25)).toMatchObject({ kind: 'late', won: false });
    next(g);
    expect(step(g, GIVE_UP)).toMatchObject({ kind: 'none' });
    expect(g.you).toBe(3);
  });

  it('starts again after the first hand that is too early, and takes a point for the second', () => {
    const g: Match = open(PEOPLE[1], 9);
    expect(press(g, 0, -EARLY - 0.1)).toBe('early');
    expect([g.me, g.you]).toEqual([0, 0]);
    next(g);
    press(g, 0, -EARLY - 0.1);
    expect(g.you).toBe(1);
  });

  it('keeps what each of them says about their own hand', () => {
    const run = (id: string, n = 200) => {
      const g: Match = open(PEOPLE.find((p) => p.id === id)!, 11);
      return Array.from({ length: n }, () => {
        const th = next(g);
        for (let t = 0.3; !th.done; t += 0.1) step(g, t);
        return th;
      });
    };
    run('mio').reduce((a: any, b: any) => (expect(b.hands[0]).not.toBe(a.hands[0]), b));
    for (const th of run('dai')) {
      expect(th.keys).toHaveLength(2);
      expect(seen(th, -0.5).to).not.toBe(th.hands[0]);
      expect(seen(th, 0).to).toBe(th.hands[0]);
    }
    const beats = run('bucho').map((th) => th.beat);
    expect(Math.max(...beats) - Math.min(...beats)).toBeGreaterThan(1.4);
  });

  it('knows the rule for three hands: two kinds decide, one or three are a draw', () => {
    expect([versus(0, [1]), versus(1, [0]), versus(2, [2])]).toEqual([1, -1, 0]);
    expect([versus(0, [1, 2]), versus(0, [0, 1]), versus(1, [0, 1]), versus(2, [0, 0])]).toEqual([0, 1, -1, 1]);
  });

  it('sends three guests into the long one who are beaten by thinking, not by quick eyes', () => {
    const [mirror, liar, barber] = GUESTS.map((who, i) => {
      let wins = 0;
      let losses = 0;
      const g: Match = open(who as any, 40 + i, 1, 2);
      for (let n = 0; n < 200; n++) {
        const th = g.th;
        // what somebody knows before 「ぽん」: their own last hand, the word of the mayor, the barber's trade
        const h = who.mirror ? over(g.mine) : who.liar ? below(th.says) : 0;
        press(g, h, 0);
        for (let t = 0; !th.done; t += DT) step(g, t);
        if (th.done.kind === 'hand') th.done.won ? wins++ : losses++;
        if (who.liar) expect(th.hands[0]).not.toBe(th.says);
        next(g, th.done.kind === 'draw');
      }
      return { wins, losses };
    });
    expect(mirror).toEqual({ wins: 200, losses: 0 });
    expect(barber).toEqual({ wins: 200, losses: 0 });
    // the hand that loses to what he says never loses: it wins about half of the time and draws the rest
    expect(liar.losses).toBe(0);
    expect(liar.wins).toBeGreaterThan(60);
    // the hand is out too late for the eye: with 0.4 seconds nobody can wait for it
    for (const who of GUESTS) expect(0.4 - who.tell).toBeGreaterThan(LIMIT);
  });

  it('gives everybody of the thirteen a turn in the long one, faster and faster', () => {
    const all = [...PEOPLE, ...GUESTS];
    for (let seed = 1; seed < 60; seed++) {
      const ids = all.map((_, n) => rush(seed, n).who.id);
      expect(new Set(ids).size).toBe(all.length);
      expect(ids[0]).not.toBe('kagami');
    }
    expect(rush(4, 60).speed).toBeCloseTo(0.7);
    for (const p of PEOPLE) expect(SAID[p.id as keyof typeof SAID].win.length).toBeGreaterThan(5);
  });
});
