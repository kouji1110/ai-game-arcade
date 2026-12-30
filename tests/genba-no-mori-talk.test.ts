import { describe, expect, it } from 'vitest';
import { TALKS, after, broadcast, callsOf, clean, digits, fromHash, move, toHash } from '../public/play/genba-no-mori/talk.js';

const pair = (talk: (typeof TALKS)[number]) => talk.cards.flatMap((_, a) => talk.cards.map((__, q) => `${a}${q}`)).filter((k) => k[0] !== k[1]);

describe('1問おくれのインタビュー', () => {
  it('the answers are heard as many questions late as said, and the last ones only after the broadcast', () => {
    const moon = TALKS[4]!;
    expect(moon.delay).toBe(2);
    expect(broadcast(moon, [0, 1, 2, 3, 4]).map((p: { a: number }) => p.a)).toEqual([-1, -1, 0, 1, 2]);
    expect(after(moon, [0, 1, 2, 3, 4])).toEqual([3, 4]);
  });
  it('every talk begins wrong and has one or two orders without a call', () => {
    for (const talk of TALKS) {
      expect(digits(talk.first).sort(), talk.name).toEqual(talk.cards.map((_, i) => i));
      expect(callsOf(talk, digits(talk.first)).length, talk.name).toBeGreaterThan(0);
      expect([1, 2], talk.name).toContain(clean(talk).length);
      // A call for a pair that does not exist would never be heard.
      for (const k of Object.keys(talk.calls)) expect(pair(talk), talk.name).toContain(k);
    }
  });
  it('no call is said twice in one talk', () => {
    for (const talk of TALKS) expect(new Set(Object.values(talk.calls)).size, talk.name).toBe(Object.keys(talk.calls).length);
  });
  it('a moved question pushes the others along', () => {
    expect(move([0, 1, 2, 3], 3, 0)).toEqual([3, 0, 1, 2]);
    expect(move([0, 1, 2, 3], 0, 2)).toEqual([1, 2, 0, 3]);
  });
  it('a broadcast goes into a link and comes out of it; a broken link is nothing', () => {
    expect(fromHash(toHash(3, [4, 3, 0, 2, 1]))).toEqual({ i: 3, order: [4, 3, 0, 2, 1] });
    for (const bad of ['#hoso=4-4302', '#hoso=4-43022', '#hoso=9-012', '#hoso=1-0123', '', undefined]) expect(fromHash(bad)).toBeNull();
  });
});
