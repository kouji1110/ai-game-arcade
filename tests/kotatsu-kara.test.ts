import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { LESSONS, hint, planned } from '../public/play/kotatsu-kara/first.js';
import { ERRANDS, PAIRS, RIVALS, STOP, TELL, TIP, TOGETHER, WAIT, comes, makeNight, plan, ranking, settle, stakes, stay, tipAt, type Lift, type Round } from '../public/play/kotatsu-kara/logic.js';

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
    expect(settle(need(), [{ p: 1, t: 0.5 }], 3).delta).toEqual([2, 0, 2]);
    expect(settle(need(), [{ p: 1, t: 2 }], 3).delta).toEqual([2, 1, 2]);
    expect(settle(need(), [{ p: 1, t: 2 }, { p: 0, t: 2.2 }], 3).delta).toEqual([-1, -1, 2]);
    expect(settle(need(), [], 3).delta).toEqual([-2, -2, -2]);
  });

  it('does not count the one who wakes the cat', () => {
    expect(settle(need({ cat: 0 }), [{ p: 0, t: 1 }], 3)).toMatchObject({ delta: [-3, -2, -2], how: 'cat' });
    expect(settle(need({ cat: 0 }), [{ p: 0, t: 1 }, { p: 2, t: 3 }], 3).delta).toEqual([-3, 2, 2]);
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

  it('makes both lose when only two play and one of them stays', () => {
    expect(settle({ kind: 'pair', id: 'kadomatsu', limit: 6, cat: -1 }, [{ p: 1, t: 1 }], 2).delta).toEqual([-2, -2]);
    expect(settle({ kind: 'pair', id: 'kadomatsu', limit: 6, cat: -1 }, [{ p: 1, t: 1 }], 3).delta).toEqual([0, -2, 0]);
  });

  it('is not won by never going, nor by always going: it is won by watching them', () => {
    const never = average(() => null);
    const always = average(() => 0.6);
    const early = average((round) => round.limit * 0.26);
    const watching = average((round, moves) => (moves.some((m) => m.who === 'jii') ? null : round.limit * 0.5));
    expect(watching).toBeGreaterThan(never + 0.5);
    expect(watching).toBeGreaterThan(early + 0.5);
    expect(watching).toBeGreaterThan(always + 0.5);
    // Sitting still all evening was the best play until 2026-12-25; now it falls behind the three.
    expect(never).toBeLessThan(average((round) => round.limit * 0.5) - 3);
  });

  it('melts the ice while everybody waits: neither jumping nor sitting still wins it, a breath to look around does', () => {
    const ice = need({ id: 'aisu', limit: ERRANDS.aisu!.limit });
    expect([0, 0.9, 1.2, 2.3, 5.9].map((t) => tipAt(ice, t))).toEqual([4, 4, 3, 2, 0]);
    const value = (me: (said: boolean) => number | null) => {
      let sum = 0;
      for (let s = 1; s <= 2000; s++) {
        const rng = seeded(s);
        const plans = RIVALS.map((who) => plan(who, ice, 0, rng));
        const goes: Lift[] = plans.flatMap((p, i) => (p.go === null ? [] : [{ p: i + 1, t: p.go }]));
        const t = me(Boolean(plans.some((p) => p.say)));
        const first = Math.min(...goes.map((g) => g.t), t ?? 99);
        const lifts = goes.filter((g) => g.t <= first + STOP);
        if (t !== null && t <= first + 0.3) lifts.push({ p: 0, t });
        sum += settle(ice, lifts.filter((l) => l.t <= first + TOGETHER), 4).delta[0]!;
      }
      return sum / 2000;
    };
    const jump = value(() => 0.5), sit = value(() => null), look = value((said) => (said ? null : 0.8));
    expect(look).toBeGreaterThan(jump + 0.7);
    expect(look).toBeGreaterThan(sit + 0.7);
    for (let s = 1; s < 80; s++) expect(makeNight(seeded(s), 4, 0).filter((r) => r.id === 'aisu')).toHaveLength(1);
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

describe('2人いないと、できない用事', () => {
  const pair: Round = { kind: 'pair', id: 'kadomatsu', limit: 6, cat: -1 };
  const at = (...t: number[]) => t.map((time, p) => ({ p, t: time }));

  it('pays two who go, costs the one left waiting and the one too many', () => {
    expect(settle(pair, at(1, 3), 4)).toMatchObject({ delta: [3, 3, 0, 0], how: 'pair' });
    expect(settle(pair, at(1, 2, 2.2), 4).delta).toEqual([3, 3, -1, 0]);
    expect(settle(pair, at(1), 3)).toMatchObject({ delta: [-2, 0, 0], how: 'alone' });
    expect(settle(pair, at(1, 1.2 + WAIT), 3)).toMatchObject({ how: 'alone' });
    expect(settle(pair, [], 3)).toMatchObject({ delta: [-1, -1, -1], how: 'nopair' });
    expect(settle(pair, at(1, 2), 2).delta).toEqual([3, 3]);
  });

  it('says on the table what is paid, before and while somebody waits', () => {
    const before = stakes(pair).map(([, n]) => n);
    expect(before).toEqual([settle(pair, at(1, 2), 4).delta[0], settle(pair, at(1), 4).delta[0], settle(pair, [], 4).delta[0]]);
    const waiting = stakes(pair, true).map(([, n]) => n);
    expect(waiting).toEqual([3, -2, settle(pair, at(1, 2, 2.1), 4).delta[2]]);
    expect(stakes(pair, true, 0, 2).map(([, n]) => n)).toEqual([3, -2]);
    expect(Object.keys(PAIRS)).toHaveLength(2);
  });

  it('comes once every night, in the middle', () => {
    for (let s = 1; s < 80; s++) {
      const night = makeNight(seeded(s), 4, 0);
      expect(night.filter((r) => r.kind === 'pair')).toHaveLength(1);
      expect(night.findIndex((r) => r.kind === 'pair')).toBeGreaterThan(1);
    }
  });

  // Me against the three, by the same steps as the game: what I saw is at least 0.3 s old.
  type Me = (t: number, said: string[], gone: boolean) => boolean;
  const who = ['ani', ...RIVALS];
  function average(me: Me): number {
    let total = 0, rounds = 0;
    for (let s = 1; s <= 900; s++) {
      const rng = seeded(s);
      const round = makeNight(rng, 4, 0).find((r) => r.kind === 'pair')!;
      const plans = RIVALS.map((id) => plan(id, round, 0, rng));
      const lifts: Lift[] = [];
      for (let t = 0; ; t += 0.05) {
        const said = plans.flatMap((p) => (p.say && p.moves[0]! <= t - 0.2 ? [p.say] : []));
        plans.forEach((p, i) => {
          const go = comes(p, lifts, who);
          if (go !== null && t >= go && !lifts.some((l) => l.p === i + 1)) lifts.push({ p: i + 1, t });
        });
        if (!lifts.some((l) => l.p === 0) && me(t, said, lifts.some((l) => l.t <= t - 0.3))) lifts.push({ p: 0, t });
        const [first, second] = lifts;
        if (t > 1.2 && t < 1.25) expect(said).toHaveLength(1); // somebody always says what to reckon with
        if (second ? t >= second.t + TOGETHER : t >= (first ? first.t + WAIT : round.limit)) break;
      }
      const { delta } = settle(round, lifts, 4);
      total += delta[0]! + delta[0]! - (delta[1]! + delta[2]! + delta[3]!) / 3;
      rounds++;
    }
    return total / rounds;
  }

  it('is won by hearing them, not by one fixed way', () => {
    const never = average(() => false);
    const first = average((t) => t >= 0.6);
    const follow = average((_, __, gone) => gone);
    const watching = average((t, said, gone) => gone || (t >= 1.6 && said.some((w) => w === 'だれか行けば……' || w === 'あにきが行くなら')));
    expect(watching).toBeGreaterThan(never + 1);
    expect(watching).toBeGreaterThan(first + 0.6);
    expect(watching).toBeGreaterThan(follow + 1);
  });
});

describe('テーブルに出す点', () => {
  // The points were only in the rules, read once before nine turns (2026-12-24). What the table says is what settle() pays.
  it('promises what is paid', () => {
    for (const id of Object.keys(ERRANDS)) {
      const round = need({ id });
      const say = new Map(stakes(round, false, 2).map(([word, n]) => [word, n]));
      const one = settle(round, [{ p: 0, t: 2 }], 3).delta;
      expect(say.get('残る人'), id).toBe(one[1]);
      expect(say.get('行く人'), id).toBe(one[0]);
      expect(say.get('だれも行かない'), id).toBe(settle(round, [], 3).delta[0]);
    }
    for (const kind of ['bell', 'otoshi'] as const) for (const good of [true, false]) {
      const round: Round = { kind, rings: good ? 2 : 1, real: good, limit: 4, cat: -1 };
      const paid = settle(round, [{ p: 0, t: 2 }], 3).delta[0];
      expect(stakes(round, true).at(-1)![1]).toBe(paid);
      if (kind === 'otoshi' && !good) expect(stakes(round, true)[0]![1]).toBe(settle(round, [{ p: 0, t: 2 }], 3).delta[1]);
      expect(stakes(round).map(([, n]) => n)[good ? 0 : 1]).toBe(paid);
    }
    const last: Round = { kind: 'last', comes: 9, limit: 9, cat: -1 };
    expect(stakes(last)[1]![1]).toBe(settle(last, [], 2).delta[0]);
    expect(stakes(last, false, 5)[0]![1]).toBe(settle(last, [{ p: 0, t: 5 }], 2).delta[0]);
  });

  it('pays more the longer nobody goes, up to the end', () => {
    for (const id of Object.keys(ERRANDS).filter((k) => !ERRANDS[k]!.falls)) {
      const round = need({ id, limit: ERRANDS[id]!.limit }), gift = ERRANDS[id]!.gift ?? 0;
      const all = [0, 0.3, 0.5, 0.8, 1].map((k) => tipAt(round, k * round.limit));
      expect(all).toEqual([0, 1, 2, 3, 3].map((n) => n + gift));
    }
    expect(TIP).toBeGreaterThan(2); // more than staying pays, or nobody would ever go
  });

  it('does not say, before it is heard, whether the good thing is real', () => {
    const say = (r: Partial<Round>) => stakes({ kind: 'bell', limit: 4, cat: -1, ...r });
    expect(say({ rings: 1 })).toEqual(say({ rings: 2 }));
    expect(say({ kind: 'otoshi', real: true })).toEqual(say({ kind: 'otoshi', real: false }));
  });
});

describe('はじめて1人で遊ぶ人', () => {
  // 札を読ませず、さいしょの2つの用事でやってみる（第255回の決まり）
  const who = ['ani', ...RIVALS];
  const rounds = makeNight(seeded(3), 4, 0);
  const goes = (idx: number): Lift[] => who.flatMap((id, p) => { const go = p ? planned(id, idx).go : null; return go === null ? [] : [{ p, t: go }]; });

  it('nobody else goes for the first errand: it is up to me, and both ways show the rule', () => {
    expect(goes(0)).toEqual([]);
    expect(settle(rounds[0]!, [], 4)).toMatchObject({ how: 'none', delta: [-2, -2, -2, -2] });
    expect(settle(rounds[0]!, [{ p: 0, t: 1 }], 4)).toMatchObject({ how: 'one', delta: [1, 2, 2, 2] });
  });

  it('じいちゃん goes for the second, and says so first', () => {
    const jii = planned('jii', 1);
    expect(goes(1).map((l) => who[l.p])).toEqual(['jii']);
    expect(jii.go! - jii.moves[0]!).toBeGreaterThan(1);
    expect(jii.go!).toBeLessThan(rounds[1]!.limit);
    expect(settle(rounds[1]!, goes(1), 4).delta[0]).toBe(2);
  });

  it('says one short thing at a time, where it is needed', () => {
    const S = { idx: 0, phase: 'wait', at: 0, done: false, slipped: false, who, down: [false, true, true, true], hist: [] as string[], lifts: [] as Lift[], plans: who.map((id, i) => (i ? planned(id, 1) : null)) };
    const at = (over: object, by = 'touch') => hint({ ...S, ...over } as never, by as never) as { text: string; seat: number; hand?: string } | null;
    const down = [true, true, true, true];
    expect(at({})).toEqual({ text: 'ここに指を置いたまま', seat: 0, hand: 'hold' });
    expect(at({ slipped: true })!.text).toBe('はなさないで、置いたまま');
    expect(at({ phase: 'calm', down })).toBeNull();
    expect(at({ phase: 'call', at: 2, down })).toMatchObject({ text: '指をはなすと、取りに行く', hand: 'lift' });
    expect(at({ phase: 'out', at: 1, hist: ['one'] })).toBeNull();
    expect(at({ phase: 'out', at: 2, hist: ['one'] })!.text).toBe('また、指を置いたまま');
    expect(at({ idx: 1, phase: 'call', at: 1, down })).toBeNull();
    expect(at({ idx: 1, phase: 'call', at: 2.5, down })).toMatchObject({ text: 'じいちゃんが行きそう', seat: 2 });
    expect(at({}, 'key')!.hand).toBeUndefined();
    expect(LESSONS).toBe(2);
  });

  it('opens the card only for people round one phone, where somebody reads it out', () => {
    const start = /const start = [^]*?\n\};/.exec(readFileSync('public/play/kotatsu-kara/game.js', 'utf8'))![0];
    expect(start.indexOf('if (solo) return newGame(')).toBeGreaterThan(0);
    expect(start.indexOf('if (solo) return newGame(')).toBeLessThan(start.indexOf('rules(()'));
  });
});
