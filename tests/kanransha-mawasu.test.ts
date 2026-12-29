import { describe, expect, it } from 'vitest';
import {
  BUCHOU, RIDER_IDS, SEARCHES, TOWNS, atPlatform, begin, board, buchouAt, canBoard, canTurn, GUESSES, goalOf, goneFrom, homeWith, known, limitOf, memory, placeOf, readRiddle, riddleHash, riddles, stand, step, unboard, type Evening, type Wheel,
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
  it('in the dark takes only the one who looks, and lets nobody look twice', () => {
    let e = begin(0);
    for (let i = 0; i < SEARCHES[0]!.stops; i++) e = go(board(e, 'pan'), 1);
    expect(e.left).toBe(0);
    expect(canTurn({ ...e, seats: [{ who: 'yubin', from: e.at }] })).toBe(false);
    e = { ...e, seats: [] };
    expect(canBoard(e, 'pan')).toBe(false);
    e = go(board(e, 'seeker'), 1);
    expect([e.over, e.found, e.home, homeWith(e).name]).toEqual([true, false, 1, 'タコ']);
    expect(canBoard(e, 'seeker') || canTurn(e)).toBe(false);
  });
  it('sends everybody home with something, whatever happened before', () => {
    const ends = [1, 2, 3, null, 5];
    const names = new Set<string>();
    for (const boy of ends) for (const granny of [1, 2, 3, 4, null]) for (let place = 1; place <= 5; place++) {
      for (const [n, past] of [[1, [boy]], [2, [boy, granny]]] as const) {
        const e = go(board(begin(n, past), 'seeker'), place);
        const home = homeWith(e);
        names.add(home.name);
        expect(e.now[0]!.text.length).toBeGreaterThan(5);
        expect([...home.then].length, home.then).toBeLessThanOrEqual(58);
        for (const who of SEARCHES[n]!.riders) expect(go(board(begin(n, past), who), place).now[0]!.text.length).toBeGreaterThan(5);
        expect(new Set(goneFrom([...past, e.home])).size).toBe(goneFrom([...past, e.home]).length);
      }
    }
    // All but よそのお父さん, for whom the father has to have walked on.
    expect(names.size).toBe(11);
  });
  it('hides everything somewhere else on the next day, and still sends everybody home with something', () => {
    expect(TOWNS[1]!.map((s) => s.at).every((at, i) => at !== SEARCHES[i]!.at)).toBe(true);
    const homes = [1, 2, 3, 4, 5, null];
    for (const town of [0, 1] as const) for (const boy of homes) for (const granny of homes) for (let n = 1; n <= 3; n++) {
      const right = TOWNS[town]!.map((s) => s.at);
      if (boy === right[0] || granny === right[1]) continue;
      const past = [boy, granny, null].slice(0, n);
      for (let place = 1; place <= 5; place++) {
        const e = go(board(begin(n, past, town), 'seeker'), place);
        expect(e.now[0]!.text.length).toBeGreaterThan(5);
        if (n !== 2) expect(e.found).toBe(place === right[n]);
        expect([...homeWith(e).then].length, homeWith(e).then).toBeLessThanOrEqual(58);
        const gone = goneFrom([...past, e.home], town);
        expect(new Set(gone).size, gone.join()).toBe(gone.length);
        expect([...buchouAt(place, [...past, e.home], town)].length).toBeLessThanOrEqual(45);
      }
    }
  });
  it('lets the real bread be known by one thing: it gets less', () => {
    for (const s of TOWNS.map((t) => t[3]!)) {
      expect(s.riders).not.toContain('pan');
      s.told.tokei!.forEach((line, i) => expect(/口ぶんへります/.test(line), line).toBe(i + 1 === s.at));
      expect(s.wrong.every((w) => w === null || w.startsWith('ありました'))).toBe(true);
    }
  });
  it('tells of the gap somebody left', () => {
    const at = (n: number, past: (number | null)[], place: number) => go(board(begin(n, past), 'pan'), place).now[0]!.text;
    expect(at(1, [5], 5)).toContain('じかに');
    expect(at(1, [null], 5)).not.toContain('じかに');
    expect(homeWith(go(board(begin(2, [2, null]), 'seeker'), 2)).name).toBe('とこ屋さん');
    expect(goneFrom([2, null, 2])).toContain('tokoya');
    expect(buchouAt(1, [1])).toContain('皿');
    expect(buchouAt(1, [null])).toBe(BUCHOU[0]);
    // A gap is no riddle for a friend.
    expect(riddles(go(board(begin(2, [3, null]), 'pan'), 3).notes)).toEqual([]);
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
  it('does not carry whoever looks past the last place', () => {
    expect(limitOf(board(begin(0), 'seeker'))).toBe(5);
    expect(limitOf(board(begin(0), 'pan'))).toBeNull();
  });
});

describe('the words', () => {
  const linesOf = (list: (typeof TOWNS)[number]) => list.flatMap((s) => [...RIDER_IDS.flatMap((r) => [...(s.told[r] ?? []), ...(s.met?.[r] ?? [])]), ...s.wrong.filter((x) => x !== null), s.found, s.after, ...s.ask]);
  const all = linesOf(SEARCHES);
  it('are there for every rider and place, short enough for the phone, and never the same twice', () => {
    for (const s of SEARCHES) for (const r of s.riders) expect(s.told[r]).toHaveLength(5);
    for (const line of [...all, ...linesOf(TOWNS[1]!)]) expect([...line].length, line).toBeLessThanOrEqual(58);
    for (const list of [all, linesOf(TOWNS[1]!)]) expect(new Set(list).size).toBe(list.length);
  });
  it('keep the secret of the うそさがし', () => {
    expect(JSON.stringify([TOWNS, BUCHOU])).not.toMatch(/園長|久保|素手|手ぶくろ/);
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
