import { describe, expect, it } from 'vitest';
import { DAYS } from '../public/play/ippo-juunen/days.js';
import { arrived, begin, hasty, isBridge, isHouse, lostGift, prep, solve, step } from '../public/play/ippo-juunen/logic.js';
import { STAGES } from '../public/play/ippo-juunen/stages.js';
import { HOUSE, TALK } from '../public/play/ippo-juunen/words.js';

const land = (...m: string[]) => prep({ w: m[0]!.length, h: m.length, m, y: 500 });
const walk = (p: ReturnType<typeof prep>, ...to: number[]) => to.reduce((s, i) => step(p, s, i)!, begin(p));

describe('1歩10年', () => {
  it('builds a house or a bridge beside the road in 30 years, and lets nobody in that arrives as late', () => {
    const p = land('G~', '.S', '..');
    const two = walk(p, 3, 3);
    expect(isHouse(two, 2)).toBe(false);
    expect(step(p, two, 2)).toBeNull();
    const three = step(p, two, 3)!;
    expect([isHouse(three, 2), isBridge(three, 1)]).toEqual([true, true]);
    expect(step(p, two, 1)).not.toBeNull();
  });

  it('fells a wood beside a house in the next ten years, and keeps every road open', () => {
    const p = land('GT.', 'S..');
    const s = walk(p, 4, 3, 3, 3, 3);
    expect(isHouse(s, 5)).toBe(true);
    const q = land('GTT', '..S');
    const late = walk(q, 4, 5, 5, 5);
    expect(late.land[1]).toBe(1);
    expect(isHouse(late, 3)).toBe(true);
    expect(step(q, late, 4)).not.toBeNull();
  });

  it('loses a present when a house is built on it', () => {
    const p = land('G..', '...', 'S*.');
    expect(lostGift(p, walk(p, 6, 6, 6))).toBe(0);
  });

  it('has twelve lands that end in 2026, and says something at each', () => {
    expect(STAGES).toHaveLength(12);
    expect(TALK).toHaveLength(12);
    expect(HOUSE).toHaveLength(9);
    STAGES.forEach((q, i) => expect(q.y + q.best * 10).toBe(STAGES[i + 1]?.y ?? 2026));
  });

  it('can be done in exactly the years it says; whoever only looks at the next step comes late', () => {
    for (const q of [...STAGES, ...DAYS.slice(0, 60)]) {
      const p = prep(q);
      const way = solve(p, begin(p), q.best, 400000)!;
      expect(way, q.m.join('/')).toHaveLength(q.best);
      expect(arrived(p, walk(p, ...way))).toBe(true);
    }
    for (const q of STAGES.slice(0, 4)) expect(hasty(prep(q)), q.m.join('/')).toBe(Infinity);
    for (const q of STAGES) expect(hasty(prep(q))).toBeGreaterThan(q.best);
  });
});
