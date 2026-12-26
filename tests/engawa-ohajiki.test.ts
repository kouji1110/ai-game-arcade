import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { COUNT, FINGER, GOAL, H, PEOPLE, R, VMAX, W, YOU, aimFor, blocker, chance, choose, dist, NONE, faceFor, flick, habit, hand, judge, liftPick, live, newGame, pairs, pressPick, reachPick, readYou, rng, scatter, settle, speedFor, step, test, thread, threadTo, watch } from '../public/play/engawa-ohajiki/logic.js';
import { SLEEVE, TALK } from '../public/play/engawa-ohajiki/people.js';

type Piece = { id: number; x: number; y: number; vx: number; vy: number; color: number; on: boolean };
type Board = { pieces: Piece[]; cups: { x: number; y: number; r: number }[]; wools: { x: number; y: number; w: number; h: number }[]; seed: number; fence?: boolean };
type Person = (typeof PEOPLE)[number];
const by = (id: string) => PEOPLE.find((p) => p.id === id) as Person;
/** 板に、決めた所だけに置く。 */
const lay = (...at: [number, number][]) =>
  ({ pieces: at.map(([x, y], id) => ({ id, x, y, vx: 0, vy: 0, color: id % 6, on: true })), cups: [], wools: [], seed: 1 }) as Board;
const run = (w: Board, a: number, b: number, dx: number, dy: number, v: number) => {
  const s = flick(w as never, w.pieces[a] as never, w.pieces[b] as never, dx, dy, v);
  while (!s.done) step(w as never, s);
  return s;
};

/** 1勝負。me: はじく腕前、give: 相手にわたす2枚の選びかた */
function match(who7: Person, seed: number, give: 'any' | 'face', me = { ...YOU, jit: 0.22, shake: 0.03 }) {
  let man = who7;
  const g = newGame(seed, man.items as never, man.count);
  const r = rng(seed + 9);
  const w = g.w as unknown as Board;
  let n = 0;
  while (!g.over) {
    const who = g.turn;
    man = watch(who7 as never, g.shots as never) as unknown as Person;
    let a: Piece;
    let b: Piece;
    if (who === 0) [a, b] = choose(man, g.w, readYou((g.shots as { who: number }[]).filter((q) => q.who === 0) as never), seed + n) as unknown as [Piece, Piece];
    else {
      const all = pairs(g.w) as unknown as [Piece, Piece][];
      const tries = Array.from({ length: give === 'any' ? 1 : 8 }, () => all[Math.floor(r() * all.length)]);
      const face = ([p, q]: [Piece, Piece]) => faceFor(man, chance(man, g.w, p as never, q as never, 1, 8)) * (man.face === 'opposite' ? -1 : 1);
      [a, b] = give === 'any' ? tries[0] : tries.sort((x, y) => face(y) - face(x))[0];
    }
    const m = who === 0 ? me : man;
    const h = hand(m as never, aimFor(m as never, g.w, a as never, b as never, r), dist(a, b), r);
    const s = flick(g.w, a as never, b as never, h.x, h.y, h.v);
    while (!s.done) step(g.w, s);
    settle(g, s, who, judge(s, who ? man.finger : FINGER));
    n++;
    expect(live(g.w).length + g.got[0].length + g.got[1].length, `${man.name} ${seed}`).toBe(man.count);
    for (const p of live(w as never) as Piece[]) expect(p.x > 0 && p.x < W && p.y > 0 && p.y <= H).toBe(true);
    expect(n).toBeLessThan(man.count);
  }
  return g;
}

describe('はじく', () => {
  it('goes as far as the speed says, and gives the same result every time', () => {
    const w = lay([150, 300], [20, 20]);
    run(w, 0, 1, 0, -1, speedFor(120));
    expect(Math.abs(300 - w.pieces[0].y - 120)).toBeLessThan(2);
    const go = () => {
      const q = scatter(4, ['cup', 'futon'] as never) as unknown as Board;
      run(q, 0, 1, 30, 70, 400);
      return q.pieces.map((p) => [p.x, p.y, p.on]);
    };
    expect(go()).toEqual(go());
  });

  it('uses no sine, power or built-in chance, so that every device flicks alike', () => {
    expect(readFileSync('public/play/engawa-ohajiki/logic.js', 'utf8')).not.toMatch(/Math\.(sin|cos|tan|atan2?|pow|exp|log|random|hypot)/);
  });

  it('tells the six ways it can end', () => {
    expect(judge(run(lay([150, 200], [150, 120]), 0, 1, 0, -1, speedFor(70)))).toBe('ok');
    expect(judge(run(lay([150, 200], [150, 120]), 0, 1, 0, -1, speedFor(30)))).toBe('short');
    // 触れただけでは、指が通らない。細い指なら通る
    const soft = run(lay([150, 200], [150, 120]), 0, 1, 0, -1, speedFor(60));
    expect([judge(soft), judge(soft, 0)]).toEqual(['tight', 'ok']);
    expect(judge(run(lay([150, 200], [150, 120]), 0, 1, 1, -1, speedFor(140)))).toBe('wide');
    expect(judge(run(lay([150, 200], [150, 120], [150, 70]), 0, 1, 0, -1, speedFor(140)))).toBe('other');
    expect(judge(run(lay([150, 200], [150, 300]), 0, 1, 0, 1, speedFor(200)))).toBe('fall');
  });

  it('stops short on the cushion and bounces off the cup', () => {
    const w = lay([150, 300], [20, 20]);
    w.wools.push({ x: 100, y: 180, w: 84, h: 84 });
    run(w, 0, 1, 0, -1, speedFor(200));
    expect(w.pieces[0].y).toBeGreaterThan(200);
    const q = lay([150, 300], [20, 20]);
    q.cups.push({ x: 150, y: 200, r: 21 });
    run(q, 0, 1, 0, -1, speedFor(200));
    expect(q.pieces[0].y).toBeGreaterThan(221);
  });

  it('keeps everything on the veranda for small children', () => {
    const w = { ...lay([150, 300], [20, 20]), fence: true };
    const s = run(w, 0, 1, 0, 1, VMAX);
    expect(s.fell).toHaveLength(0);
    expect(w.pieces[0].on).toBe(true);
  });
});

describe('2枚のあいだに指を通す', () => {
  const [a, b] = lay([100, 100], [140, 100]).pieces;
  const go = (...at: [number, number][]) => {
    const q = thread(a as never, b as never) as { done: boolean; touch: Piece | null };
    for (const [x, y] of at) threadTo(q as never, { x, y } as never);
    return q.touch ? q.touch.id : q.done;
  };
  it('goes through the middle, slowly or at once, from either side', () => {
    expect(go([120, 60], [120, 140])).toBe(true);
    expect(go([120, 140], [120, 60])).toBe(true);
    expect(go(...Array.from({ length: 81 }, (_, i): [number, number] => [120, 60 + i]))).toBe(true);
  });
  it('tells which one was touched, even by a finger that leaps', () => {
    expect(go([113, 60], [113, 140])).toBe(0);
    expect(go([105, 60], [135, 140])).toBe(true);
    expect(go([60, 60], [200, 130])).toBe(1);
  });
  it('is not through when it went round, turned back or began on a stone', () => {
    expect(go([120, 60], [70, 60], [70, 140], [120, 140])).toBe(false);
    expect(go([120, 60], [120, 105], [120, 60])).toBe(false);
    expect(go([100, 100], [120, 100], [120, 140])).toBe(false);
  });
  it('can still be done through the narrowest gap that is allowed', () => {
    const [p, q] = lay([100, 100], [100 + 2 * R + FINGER, 100]).pieces;
    const t = thread(p as never, q as never) as { done: boolean };
    for (const y of [60, 140]) threadTo(t as never, { x: 100 + R + FINGER / 2 + 1.8, y } as never);
    expect(t.done).toBe(true);
  });
});

describe('線を引く', () => {
  it('does not let a line pass through another piece', () => {
    const w = lay([50, 50], [250, 50], [150, 55], [150, 200]);
    expect(blocker(w as never, w.pieces[0] as never, w.pieces[1] as never)).toBe(w.pieces[2]);
    expect(blocker(w as never, w.pieces[0] as never, w.pieces[3] as never)).toBeNull();
    expect(pairs(w as never).some(([a, b]) => (a as Piece).id === 0 && (b as Piece).id === 1)).toBe(false);
  });

  it('scatters twelve that stand apart, and always leaves a line to draw', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const w = scatter(seed, ['cup', 'futon'] as never) as unknown as Board;
      expect(w.pieces).toHaveLength(COUNT);
      for (const p of w.pieces) for (const q of w.pieces) if (p !== q) expect(dist(p, q)).toBeGreaterThan(2 * R);
      expect(pairs(w as never).length).toBeGreaterThan(20);
    }
  });

  it('nobody is handed two that cannot be hit', () => {
    for (const m of PEOPLE)
      for (let seed = 1; seed <= 4; seed++) {
        const w = scatter(seed, m.items as never, m.count);
        const [a, b] = choose(m, w, YOU, seed);
        expect(chance(YOU as never, w, a, b, seed, 8), `${m.name} ${seed}`).toBeGreaterThanOrEqual(0.3);
      }
  });
});

describe('7人のくせ', () => {
  const near = lay([150, 200], [150, 150]);
  const far = lay([150, 340], [150, 60]);
  const p = (id: string, w: Board) => chance(by(id), w as never, w.pieces[0] as never, w.pieces[1] as never, 3, 60);

  it('makes each of them bad at something you can see', () => {
    // となりの子は力いっぱい: 当てる1枚の先に、ほかの1枚があると、かならず当たる
    expect(p('tonari', lay([150, 200], [150, 150], [150, 90]))).toBeLessThan(0.3);
    expect(p('tonari', near)).toBeGreaterThan(0.6);
    // いとこは右へそれる: 右どなりに1枚あると、失敗しやすい
    expect(p('itoko', lay([150, 300], [150, 130], [184, 134]))).toBeLessThan(p('itoko', lay([150, 300], [150, 130], [116, 134])));
    // じいちゃん、ばあちゃん、部長は、遠いほど苦手
    for (const id of ['jii', 'baa', 'bucho']) expect(p(id, near), id).toBeGreaterThan(p(id, far) + 0.15);
  });

  it('shows on the face, except where it does not', () => {
    expect([0.9, 0.5, 0.3, 0.05].map((q) => faceFor(by('jii'), q))).toEqual([0, 1, 2, 3]);
    expect([0.9, 0.05].map((q) => faceFor(by('okusan'), q))).toEqual([3, 0]);
    expect([0.9, 0.05].map((q) => faceFor(by('baa'), q))).toEqual([0, 0]);
    expect([0.9, 0.05].map((q) => faceFor(by('bucho'), q))).toEqual([1, 1]);
  });

  it('the little one flicks as hard as you just did, and hands you two as far apart as those you handed him', () => {
    const otouto = by('otouto');
    const at = (x: number, y: number) => ({ x, y });
    const seen = watch(otouto as never, [
      { who: 0, v: 111, from: at(0, 0), aim: at(0, 9) }, { who: 1, v: 5, from: at(0, 0), aim: at(0, 170) }, { who: 0, v: 300, from: at(0, 0), aim: at(0, 9) },
    ] as never) as unknown as Person;
    expect(aimFor(seen, near as never, near.pieces[0] as never, near.pieces[1] as never, rng(1)).v).toBe(300);
    for (let seed = 1; seed <= 6; seed++) {
      const [a, b] = choose(seen, scatter(seed, otouto.items as never, otouto.count), YOU, seed) as unknown as [Piece, Piece];
      expect(Math.abs(dist(a, b) - 170), `${seed}`).toBeLessThan(45);
    }
    // After a hard one of yours, two that lie close together with a third behind are what he cannot do.
    const hard = watch(otouto as never, [{ who: 0, v: VMAX, from: at(0, 0), aim: at(0, 9) }] as never) as unknown as Person;
    const soft = watch(otouto as never, [{ who: 0, v: 90, from: at(0, 0), aim: at(0, 9) }] as never) as unknown as Person;
    const odds = (m: Person, w: Board) => chance(m, w as never, w.pieces[0] as never, w.pieces[1] as never, 3, 40);
    expect(odds(hard, lay([150, 200], [150, 150], [150, 90]))).toBeLessThan(0.2);
    expect(odds(soft, far)).toBeLessThan(0.2);
    expect(watch(by('jii') as never, [])).toBe(by('jii'));
  });

  it('gives everybody something to say', () => {
    for (const m of PEOPLE) {
      const t = TALK[m.id as keyof typeof TALK];
      expect(SLEEVE[m.id as keyof typeof SLEEVE]).toMatch(/^#/);
      const all = [t.hello, ...t.draw, ...t.ok, ...Object.values(t.bad), ...t.yok, ...t.ybad, t.eat, t.win, t.lose];
      for (const q of all) expect(q.length, q).toBeLessThanOrEqual(22);
      expect(Object.keys(t.bad).sort()).toEqual(['fall', 'other', 'short', 'tight', 'wide']);
    }
  });
});

describe('勝負', () => {
  it('always ends with six for somebody', () => {
    for (const m of PEOPLE)
      for (let seed = 1; seed <= 3; seed++) {
        const g = match(m, seed, 'any');
        expect(g.got[g.winner].length).toBeGreaterThanOrEqual(GOAL);
        expect(g.got[1 - g.winner].length).toBeLessThan(GOAL);
      }
  }, 30000);

  it('is won more often by somebody who reads the face, and can still be lost', () => {
    let any = 0;
    let read = 0;
    for (const id of ['tonari', 'itoko', 'jii', 'okusan'])
      for (let seed = 1; seed <= 5; seed++) {
        any += match(by(id), seed, 'any').winner === 0 ? 1 : 0;
        read += match(by(id), seed, 'face').winner === 0 ? 1 : 0;
      }
    expect(read).toBeGreaterThan(any);
    expect(read).toBeGreaterThanOrEqual(14);
    let last = 0;
    for (let seed = 1; seed <= 8; seed++) last += match(by('bucho'), seed, 'any').winner === 0 ? 1 : 0;
    expect(last).toBeLessThan(8);
  }, 90000);

  it('beats whoever always flicks along the line with the same strength, more and more', () => {
    // Until 2026-12-26 that alone hit 95 times of 100 against the first three.
    const same = (man: Person) => {
      let ok = 0;
      let n = 0;
      for (let seed = 1; seed <= 24; seed++) {
        const w = scatter(seed, man.items as never, man.count);
        const [a, b] = choose(man, w, YOU, seed) as unknown as [Piece, Piece];
        ok += test(w, a as never, b as never, b.x - a.x, b.y - a.y, speedFor(dist(a, b) - 2 * R + 34)) === 'ok' ? 1 : 0;
        n++;
      }
      return ok / n;
    };
    expect(same(by('tonari'))).toBeGreaterThan(0.85);
    expect(same(by('jii'))).toBeLessThan(0.8);
    expect(same(by('baa'))).toBeLessThan(0.5);
    expect(same(by('bucho'))).toBeLessThan(0.35);
  }, 30000);

  it('gives what fell into the garden to the one who drew the line', () => {
    const g = newGame(1);
    g.w = lay([150, 200], [150, 330], [60, 60]) as never;
    g.turn = 0;
    const w = g.w as unknown as Board;
    const s = run(w, 0, 1, 0, 1, VMAX);
    expect(settle(g, s, 0)).toMatchObject({ kind: 'fall', to: 1 });
    expect(g.got[1].length).toBe((s.fell as Piece[]).includes(w.pieces[0]) ? 2 : 1);
    expect(g.got[0]).toHaveLength(0);
  });

  it('sees how somebody flicks', () => {
    const shot = (kind: string, v: number) => ({ kind, v, need: 100, hit: kind !== 'short', from: { x: 0, y: 0 }, aim: { x: 0, y: -100 }, dir: { x: 0, y: -1 } });
    const strong = habit([shot('other', 190), shot('fall', 180), shot('ok', 170)] as never);
    expect(strong.strong).toBe(2);
    expect(readYou([shot('other', 190), shot('fall', 180), shot('ok', 170), shot('ok', 170)] as never).pow).toBeGreaterThan(1.2);
    const weak = habit([shot('short', 90), shot('short', 85)] as never);
    expect(weak.weak).toBe(2);
    expect(test(lay([150, 200], [150, 150]) as never, { id: 0 } as never, { id: 1 } as never, 0, -1, speedFor(60))).toBe('ok');
  });
});

describe('choosing the two for the other one', () => {
  type Pick = { a: Piece | null; b: Piece | null; held: Piece | null };
  const press = pressPick as unknown as (pick: Pick, p: Piece) => Pick;
  const reach = reachPick as unknown as (pick: Pick, p: Piece) => Pick;
  const lift = liftPick as unknown as (pick: Pick, pulled: boolean) => [Pick, boolean];
  const [p, q, r] = lay([50, 50], [150, 50], [250, 50]).pieces as [Piece, Piece, Piece];
  const both: Pick = { a: p, b: q, held: null };

  it('takes two presses, or one drag from stone to stone', () => {
    expect(lift(press(lift(press(NONE as Pick, p), false)[0], q), false)).toEqual([both, false]);
    expect(lift(reach(press(NONE as Pick, p), q), true)).toEqual([both, false]);
  });

  it('keeps both when a stone is pulled before the button is pressed', () => {
    // Review of 2026-12-24: the second stone, the button and the words all vanished.
    for (const stone of [p, q, r]) {
      const during = press(both, stone);
      expect(during).toMatchObject({ a: p, b: q });
      expect(lift(during, true)).toEqual([both, true]);
    }
  });

  it('changes them only for another whole pair, or for a tap on a third stone', () => {
    expect(lift(reach(press(both, q), r), true)).toEqual([{ a: q, b: r, held: null }, false]);
    expect(lift(press(both, r), false)).toEqual([{ a: r, b: null, held: null }, false]);
    expect(lift(press(both, q), false)).toEqual([both, false]);
    expect(reach(both, q)).toBe(both);
  });

  it('ends without telling the player what kind of person they are', () => {
    const game = readFileSync('public/play/engawa-ohajiki/game.js', 'utf8');
    expect(game).not.toMatch(/相手から見た|な人'|い人'/);
  });
});
