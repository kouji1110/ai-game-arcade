import { describe, expect, it } from 'vitest';
import {
  BUCHOU, MORE, RIDER_IDS, SEARCHES, atPlatform, begin, board, canBoard, canTurn, GUESSES, goalOf, known, limitOf, memory, placeOf, readRiddle, riddleHash, riddles, stand, step, unboard, type Evening, type Wheel,
} from '../src/lib/kanransha-mawasu';

const DT = 1 / 60;
/** Holds for `sec`, lets go, and waits until it stands. */
function press(from: number, sec: number): { w: Wheel; took: number } {
  let w: Wheel = { at: from, v: 0, goal: null };
  let took = 0;
  for (; took < sec; took += DT) w = step(w, true, DT);
  while ((w.v > 0 || w.goal !== null) && took < 60) {
    w = step(w, false, DT);
    took += DT;
  }
  return { w, took };
}

describe('the wheel', () => {
  it('always comes to stand at a whole step, one on for a short press', () => {
    for (let sec = 0.05; sec < 9; sec += 0.21) {
      const { w, took } = press(2, sec);
      expect(Number.isInteger(w.at)).toBe(true);
      expect(w.at).toBeGreaterThan(2);
      expect(took - sec).toBeLessThan(3);
    }
    expect(press(0, 0.05).w.at).toBe(1);
  });
  it('stands where goalOf said when the button was let go', () => {
    let w: Wheel = { at: 0, v: 0, goal: null };
    for (let i = 0; i < 200; i++) w = step(w, true, DT);
    const goal = goalOf(w);
    while (w.v > 0) w = step(w, false, DT);
    expect(w.at).toBe(goal);
  });
});

const go = (e: Evening, steps: number) => stand(e, e.at + steps);

describe('an evening', () => {
  it('lets somebody in only at an empty platform, and out again before the wheel turns', () => {
    let e = begin(0);
    expect(canTurn(e)).toBe(false);
    e = board(e, 'pan');
    expect(atPlatform(e)).toBe('pan');
    expect(canBoard(e, 'yubin')).toBe(false);
    expect(board(unboard(e, 'pan'), 'yubin').seats).toHaveLength(1);
    e = go(e, 1);
    expect(unboard(e, 'pan').seats).toHaveLength(1);
    expect(canBoard(e, 'yubin')).toBe(true);
    // Round once: out at the platform.
    expect(go(e, 5).seats).toHaveLength(0);
  });
  it('finds what stands still with one look at the right place, and tells something of its own at every wrong one', () => {
    for (const i of [0, 1]) {
      const s = SEARCHES[i]!;
      for (let place = 1; place <= 5; place++) {
        const e = go(board(begin(i), 'seeker'), place);
        expect(e.found).toBe(place === s.at);
        expect(e.now[0]!.text.length).toBeGreaterThan(5);
        expect(e.seats).toHaveLength(0);
      }
    }
  });
  it('lets the father walk against the wheel, one place a stop, and be met there', () => {
    let e = begin(2);
    const seen: number[] = [];
    for (let i = 0; i < 5; i++) {
      e = go(board(e, i ? 'pan' : 'yubin'), 1);
      seen.push(e.lost);
    }
    expect(seen).toEqual([4, 3, 2, 1, 5]);
    // At every moment there is a place at which the next stop finds him.
    for (let place = 1; place <= 5; place++) expect(go(board({ ...e, seats: [] }, 'seeker'), place).found).toBe(place === 4);
    const met = go(board(begin(2), 'pan'), 4);
    expect(met.now[0]!.text).toContain('フランスパン');
  });
  it('gives more stops after a look in vain, and in the dark takes only the one who looks', () => {
    let e = begin(0);
    for (let i = 0; i < SEARCHES[0]!.stops; i++) e = go(board(e, 'pan'), 1);
    expect(e.left).toBe(0);
    expect(canTurn({ ...e, seats: [{ who: 'yubin', from: e.at }] })).toBe(false);
    e = { ...e, seats: [] };
    expect(canBoard(e, 'pan')).toBe(false);
    expect(canBoard(e, 'seeker')).toBe(true);
    e = go(board(e, 'seeker'), 1);
    expect([e.found, e.left, e.tries]).toEqual([false, MORE, 1]);
  });
});

describe('the ride', () => {
  it('asks only what nobody has told, and from words about the thing itself', () => {
    const tried = go(board(begin(0), 'seeker'), 1);
    expect(known(tried.notes, 1)).toBe(true);
    expect(known(go(board(begin(0), 'pan'), 1).notes, 1)).toBe(false);
    // The socks hang beside the octopus and are no words about it.
    expect(memory(go(board(begin(1), 'pan'), 1).notes, 1)).toEqual([]);
    for (const g of GUESSES) expect(new Set(g.choices).size).toBe(3);
  });
  it('does not carry whoever looks past the last place, and says whether it was still light', () => {
    const e = board(begin(0), 'seeker');
    expect(limitOf(e)).toBe(5);
    expect(limitOf(board(begin(0), 'pan'))).toBeNull();
    expect(go(e, 4).light).toBe(true);
    expect(go(board({ ...begin(0), left: 0, stops: 5 }, 'seeker'), 4).light).toBe(false);
  });
});

describe('the words', () => {
  const all = SEARCHES.flatMap((s) => [...RIDER_IDS.flatMap((r) => [...(s.told[r] ?? []), ...(s.met?.[r] ?? [])]), ...s.wrong.filter((x) => x !== null), s.found, s.after, ...s.ask]);
  it('are there for every rider and place, short enough for the phone, and never the same twice', () => {
    for (const s of SEARCHES) for (const r of s.riders) expect(s.told[r]).toHaveLength(5);
    for (const line of all) expect([...line].length, line).toBeLessThanOrEqual(58);
    expect(new Set(all).size).toBe(all.length);
  });
  it('keep the secret of the うそさがし', () => {
    expect(JSON.stringify([SEARCHES, BUCHOU])).not.toMatch(/園長|久保|素手|手ぶくろ/);
  });
  it('come back at the end, two people a place at most, and one goes to a friend', () => {
    let e = board(begin(0), 'pan');
    e = go(e, 1);
    e = go(board(e, 'yubin'), 1);
    e = go(e, 1);
    expect(memory(e.notes, 1).map((n) => n.who)).toEqual(['pan', 'yubin']);
    const list = riddles(e.notes);
    expect(list[0]!.text).toContain('メロンパン');
    for (const n of list) expect(readRiddle(riddleHash(n))!.text).toBe(n.text);
    expect([riddles([]), readRiddle(''), readRiddle('#nazo=0-haha-3'), readRiddle('#nazo=1-pan-1')]).toEqual([[], null, null, null]);
    expect(placeOf(4, 3)).toBe(5);
  });
});
