import { describe, expect, it } from 'vitest';
import { begin, fall } from '../src/lib/machi-ana';
import { meets, spot, type Who } from '../src/lib/machi-ana-guests';

const who = (round: number) => meets(round).filter((m) => !m.back).map((m) => m.who);

describe('穴ですれちがう相手', () => {
  it('gives three each time, others every time', () => {
    expect(who(1)).toEqual(expect.arrayContaining(['ura', 'mikan']));
    for (let r = 1; r < 9; r++) {
      expect(new Set(who(r)).size).toBe(3);
      expect(who(r + 1)).not.toEqual(who(r));
    }
    expect(who(1)).not.toContain('maeme');
  });
  it('meets every one of them on the way, and again on the way back', () => {
    for (const [top, end] of [[-1916, 384], [-3836, 656]] as const)
      for (const round of [1, 2, 3, 4]) {
        let f = begin(top);
        const waiting = new Set(meets(round));
        while (!f.rest) {
          f = fall(f, 1 / 60);
          for (const m of waiting) if (m.when(f, top, end)) waiting.delete(m);
        }
        expect(waiting.size).toBe(0);
      }
  });
  it('comes from out of sight and goes out of sight', () => {
    for (const w of ['ura', 'mikan', 'kame', 'maeme', 'kasa', 'kotatsu'] as Who[])
      for (const part of [0, 1]) expect(Math.abs(spot({ who: w }, part).dy)).toBeGreaterThan(0.6);
  });
  it('passes the one from the other side the other way round on the way back', () => {
    expect(spot({ who: 'ura' }, 0).dy).toBeGreaterThan(0);
    expect(spot({ who: 'ura', back: true }, 0).dy).toBeLessThan(0);
    expect(spot({ who: 'mikan' }, 0.5).dy).toBeLessThan(0.05);
    expect(spot({ who: 'maeme' }, 0.5).dy).toBeGreaterThan(0.2);
  });
});
