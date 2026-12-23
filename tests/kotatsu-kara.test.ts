import { describe, expect, it } from 'vitest';
import { ERRANDS, RIVALS, STOP, TELL, TOGETHER, makeNight, plan, ranking, settle, stakes, stay, type Lift, type Round } from '../public/play/kotatsu-kara/logic.js';

function seeded(seed: number) {
  let a = seed * 7919 + 13;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const need = (over: Partial<Round> = {}): Round => ({ kind: 'need', id: 'yakan', limit: 5, cat: -1, ...over });

describe('だれがこたつを出る？ の点', () => {
  it('wants exactly one person to go', () => {
    expect(settle(need(), [{ p: 1, t: 2 }], 3).delta).toEqual([2, 0, 2]);
    expect(settle(need(), [{ p: 1, t: 2 }, { p: 0, t: 2.2 }], 3).delta).toEqual([-1, -1, 2]);
    expect(settle(need(), [], 3).delta).toEqual([-2, -2, -2]);
  });

  it('does not count the one who wakes the cat', () => {
    expect(settle(need({ cat: 0 }), [{ p: 0, t: 1 }], 3)).toMatchObject({ delta: [-3, -2, -2], how: 'cat' });
    expect(settle(need({ cat: 0 }), [{ p: 0, t: 1 }, { p: 2, t: 3 }], 3).delta).toEqual([-3, 2, 0]);
  });

  it('gives good things to the first, and only good things', () => {
    const two = [{ p: 2, t: 1.9 }, { p: 1, t: 1.6 }];
    expect(settle({ kind: 'bell', rings: 2, limit: 4, cat: -1 }, two, 3).delta).toEqual([0, 3, 0]);
    expect(settle({ kind: 'bell', rings: 1, limit: 4, cat: -1 }, two, 3).delta).toEqual([0, -2, -2]);
    expect(settle({ kind: 'otoshi', real: false, limit: 4, cat: -1 }, [{ p: 0, t: 1 }], 3).delta).toEqual([-2, 1, 1]);
  });

  it('pays for staying until she comes', () => {
    expect(stay(0)).toBe(0);
    expect(settle({ kind: 'last', comes: 9, limit: 9, cat: -1 }, [{ p: 0, t: 7.6 }], 2).delta).toEqual([5, -4]);
    expect(ranking([5, 9, 5, 1])).toEqual([2, 1, 2, 4]);
  });
});

describe('だれがこたつを出る？ の一晩', () => {
  it('starts plainly, has both bells, and ends with the round', () => {
    for (let s = 1; s < 80; s++) {
      const night = makeNight(seeded(s), 4, 0);
      expect(night).toHaveLength(9);
      expect(night.slice(0, 2).map((r) => r.id)).toEqual(['mikan', 'yakan']);
      expect(night.filter((r) => r.kind === 'bell').map((r) => r.rings).toSorted()).toEqual([1, 2]);
      expect(night.filter((r) => r.cat >= 0)).toHaveLength(1);
      expect(night.every((r) => r.cat !== 0)).toBe(true);
      const last = night.at(-1)!;
      expect(last.kind).toBe('last');
      if (last.feint! >= 0) expect(last.comes! - 1.7 - last.feint!).toBeGreaterThan(1.7);
    }
  });

  // Me against the three: when do I go for an errand, given what I can see?
  type Me = (round: Round, moves: { who: string; t: number }[], rng: () => number) => number | null;
  function average(me: Me): number {
    let mine = 0, theirs = 0;
    const nights = 900;
    for (let s = 1; s <= nights; s++) {
      const rng = seeded(s), went = [0, 0, 0], score = [0, 0, 0, 0];
      for (const round of makeNight(rng, 4, 0)) {
        if (round.kind !== 'need') continue;
        const plans = RIVALS.map((who, i) => plan(who, round, went[i], rng));
        const moves = plans.flatMap((p, i) => p.moves.map((t) => ({ who: RIVALS[i], t })));
        const goes: Lift[] = plans.flatMap((p, i) => (p.go === null ? [] : [{ p: i + 1, t: p.go }]));
        const t = me(round, moves, rng);
        const first = Math.min(...goes.map((g) => g.t), t ?? 99);
        const lifts = goes.filter((g) => g.t <= first + STOP);
        // I see somebody get up and stop, but not faster than a person can
        if (t !== null && t <= first + 0.3) lifts.push({ p: 0, t });
        const { delta, out } = settle(round, lifts.filter((l) => l.t <= first + TOGETHER), 4);
        delta.forEach((d, i) => { score[i] += d; });
        went.forEach((_, i) => { went[i] = out.includes(i + 1) ? 0 : went[i] + 1; });
      }
      mine += score[0];
      theirs += (score[1] + score[2] + score[3]) / 3;
    }
    return (mine - theirs) / nights + mine / nights;
  }

  it('is not won by never going, nor by always going: it is won by watching them', () => {
    const never = average(() => null);
    const always = average(() => 0.6);
    const watching = average((round, moves) => (moves.some((m) => m.who === 'jii') ? null : round.limit * 0.9));
    expect(watching).toBeGreaterThan(never + 0.5);
    expect(watching).toBeGreaterThan(always + 0.5);
  });

  it('gives a person time to be first at the door', () => {
    for (let s = 1; s < 200; s++) {
      const rng = seeded(s);
      const bell: Round = { kind: 'bell', rings: 2, limit: 4.2, cat: -1 };
      for (const who of RIVALS) expect(plan(who, bell, 0, rng).go!).toBeGreaterThan(TELL.bell + 0.48);
    }
    expect(Object.values(ERRANDS).every((e) => e.limit >= 5)).toBe(true);
  });
});

describe('テーブルに出す点', () => {
  // The points were only in the rules, read once before nine turns (2026-12-24). What the table says is what settle() pays.
  it('promises what is paid', () => {
    for (const id of Object.keys(ERRANDS)) {
      const round = need({ id });
      const say = new Map(stakes(round).map(([word, n]) => [word, n]));
      const one = settle(round, [{ p: 0, t: 2 }], 3).delta;
      expect(say.get('残る人'), id).toBe(one[1]);
      expect(say.get('行く人') ?? 0, id).toBe(one[0]);
      expect(say.get('だれも行かない'), id).toBe(settle(round, [], 3).delta[0]);
    }
    for (const kind of ['bell', 'otoshi'] as const) for (const good of [true, false]) {
      const round: Round = { kind, rings: good ? 2 : 1, real: good, limit: 4, cat: -1 };
      const paid = settle(round, [{ p: 0, t: 2 }], 3).delta[0];
      expect(stakes(round, true)).toHaveLength(1);
      expect(stakes(round, true)[0]![1]).toBe(paid);
      expect(stakes(round).map(([, n]) => n)[good ? 0 : 1]).toBe(paid);
    }
    const last: Round = { kind: 'last', comes: 9, limit: 9, cat: -1 };
    expect(stakes(last)[0]![1]).toBe(settle(last, [], 2).delta[0]);
  });

  it('does not say, before it is heard, whether the good thing is real', () => {
    const say = (r: Partial<Round>) => stakes({ kind: 'bell', limit: 4, cat: -1, ...r });
    expect(say({ rings: 1 })).toEqual(say({ rings: 2 }));
    expect(say({ kind: 'otoshi', real: true })).toEqual(say({ kind: 'otoshi', real: false }));
  });
});
