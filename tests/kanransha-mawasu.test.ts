import { describe, expect, it } from 'vitest';
import { ACC, DEC, GENTLE, LAST_WORDS, MARK, NEAR_ROUND, RIDERS, ROUND, VMAX, advance, apart, newTurn, slide, step, tally, wake, type Turn } from '../src/lib/kanransha-mawasu';

const DT = 1 / 60;
type Hand = (t: Turn) => boolean;
/** Plays one rider with a rule for the finger, at most 60 seconds. */
function play(rider: number, hand: Hand): { t: Turn; sec: number } {
  let t = newTurn(rider);
  let sec = 0;
  while (!t.done && sec < 60) {
    t = advance(t, hand(t), DT);
    sec += DT;
  }
  return { t, sec };
}
/** Holds until letting go brings the gondola to `place`, then never again until the wish is judged. */
const stopAt = (place: number): Hand => {
  let let_go = false;
  return (t) => {
    if (t.grade !== null) return true;
    if (t.turn + slide(t.v) >= place) let_go = true;
    return !let_go;
  };
};
let down = false;
const gentle: Hand = (t) => (down = t.v < 0.025 ? true : t.v > GENTLE - 0.004 ? false : down);

describe('the wheel', () => {
  it('speeds up while held and slides between one and two seconds', () => {
    let w = { turn: 0, v: 0 };
    for (let i = 0; i < 300; i++) w = step(w, true, DT);
    expect(w.v).toBeCloseTo(VMAX);
    const from = w.turn;
    let sec = 0;
    for (; w.v > 0; sec += DT) w = step(w, false, DT);
    expect(sec).toBeGreaterThan(1);
    expect(sec).toBeLessThan(2);
    expect(w.turn - from).toBeCloseTo(slide(VMAX), 3);
    expect(slide(VMAX)).toBeCloseTo((VMAX * VMAX) / (2 * DEC));
    expect(ACC).toBeLessThan(DEC);
  });
});

describe('six riders', () => {
  it('each has a way to go well, within 40 seconds', () => {
    [stopAt(0.5), stopAt(1), gentle, stopAt(MARK)].forEach((hand, i) => {
      const { t, sec } = play(i, hand);
      expect([t.done, t.grade], RIDERS[i]!.name).toEqual([true, 0]);
      expect(sec, RIDERS[i]!.name).toBeLessThan(40);
    });
    expect(tally([stopAt(0.5), stopAt(1), gentle, stopAt(MARK)].map((hand, i) => play(i, hand).t))).toEqual({ ok: 4, off: 0, far: 0 });
  });

  it('gives the watchmaker 30 seconds only when the round is held up somewhere', () => {
    // Stops at the top, waits until `sec`, goes on.
    const waitTill = (sec: number): Hand => {
      const up = stopAt(0.5);
      return (t) => (t.clock > sec ? true : up(t));
    };
    const { t } = play(4, waitTill(21));
    expect([t.done, t.grade]).toEqual([true, 0]);
    expect(Math.abs(t.clock - ROUND)).toBeLessThanOrEqual(NEAR_ROUND.ok);
    expect(play(4, waitTill(26)).t.grade).toBe(1);
    expect(play(4, () => true).t.grade).toBe(2);
    // Resting close to the platform is not getting out yet.
    expect(play(4, stopAt(0.96)).t.done).toBe(false);
  });

  it('judges a little off and far off', () => {
    expect(play(0, stopAt(0.42)).t.grade).toBe(1);
    expect(play(0, () => true).t.grade).toBe(2);
    // Let go once on the way.
    let sec = 0;
    const home = stopAt(1);
    expect(play(1, (t) => { sec += DT; return (sec < 6 || sec > 9) && home(t); }).t.grade).toBe(1);
    expect(play(1, () => true).t.grade).toBe(1);
    sec = 0;
    expect(play(1, () => { sec += DT; return sec % 7 < 4; }).t.grade).toBe(2);
    expect(play(2, () => true).t.grade).toBe(2);
    sec = 0;
    expect(play(2, (t) => { sec += DT; return sec < 4 ? true : gentle(t); }).t.grade).toBe(1);
    expect(play(3, stopAt(0.38)).t.grade).toBe(1);
    expect(play(3, () => true).t.grade).toBe(2);
  });

  it('always lets the rider out, whatever the finger does', () => {
    for (let i = 0; i < 5; i++) expect(play(i, () => true).t.done, RIDERS[i]!.name).toBe(true);
  });

  it('lets 部長 out when spoken to at the platform, by how often he went round', () => {
    expect(wake(newTurn(5)).grade).toBe(0);
    let t = newTurn(5);
    const hand = stopAt(1);
    while (t.turn < 0.9 || t.v > 0) t = advance(t, hand(t), DT);
    expect(apart(t.turn, 0)).toBeLessThan(0.06);
    expect(wake(t).grade).toBe(1);
    expect(wake({ ...newTurn(5), turn: 0.5 }).done).toBe(false);
  });

  it('tells short stories and keeps the secret of the うそさがし', () => {
    for (const r of RIDERS) for (const line of r.told) expect([...line].length, line).toBeLessThanOrEqual(60);
    expect(JSON.stringify(RIDERS) + LAST_WORDS).not.toMatch(/園長|久保|素手|赤い|手ぶくろ/);
  });
});
