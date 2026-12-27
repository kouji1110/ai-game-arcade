import { describe, expect, it } from 'vitest';
import { AHEAD, ask, grow, later, plan, start, step, why } from '../public/play/genba-no-mori/sim.js';
import { LIVE, SPOTS } from '../public/play/genba-no-mori/spots.js';

/** The same numbers every time. */
function dice(seed: number) {
  let s = seed;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}
const run = (s: ReturnType<typeof start>, sec: number) => Array.from({ length: Math.round(sec * 60) }).flatMap(() => step(s) as string[]);

describe('現場の森さん、とんで！', () => {
  it('a word is only heard when the delay is over, and still after the fall', () => {
    const s = start(SPOTS[5]!); // 3 seconds
    ask(s, 'jump');
    expect(run(s, 2.9)).toEqual([]);
    expect(run(s, 0.2)).toEqual(['jump']);
    const f = start(SPOTS[5]!);
    run(f, 3);
    ask(f, 'duck');
    ask(f, 'jump');
    expect(run(f, 3.1)).toEqual(['duck', 'jump']);
    expect(f.dead).toBe('hole');
  });
  it('the shadow is where the reporter really is when the word arrives', () => {
    const s = start(SPOTS[2]!);
    ask(s, 'stop');
    const g = later(s);
    run(s, 2);
    expect(g.x).toBeCloseTo(s.x, 5);
  });
  it('every place can be passed, also by somebody a fifth of a second early or late, and nothing comes before a word can', () => {
    const r = dice(7);
    for (const spot of SPOTS) {
      const good = plan(spot);
      expect(good.ok, spot.name).toBe(true);
      expect(good.out[0]!.at, spot.name).toBeGreaterThan(spot.delay + 1);
      for (let i = 0; i < 12; i += 1) expect(plan(spot, () => (r() * 2 - 1) * 0.2).ok, spot.name).toBe(true);
      // What has to be jumped is on the screen when the word has to go out.
      const fastest = spot.things.some(({ k }: { k: string }) => k === 'dog') ? 2.32 : ((spot as { walk?: number }).walk ?? 1.6);
      expect(fastest * spot.delay + 1, spot.name).toBeLessThan(AHEAD);
    }
  });
  it('in the valley every word comes twice, so that one is enough for two', () => {
    const spot = SPOTS.at(-1) as (typeof SPOTS)[number] & { echo: number };
    expect(spot.echo).toBe(2);
    const s = start({ ...spot, things: [] });
    ask(s, 'stop');
    expect(run(s, 5)).toEqual(['stop', 'go']);
    // Nine things in the way, and six words.
    expect(plan(spot).out).toHaveLength(6);
  });
  it('the broadcast that never ends can always go on', () => {
    for (let i = 1; i <= 25; i += 1) {
      const spot = grow({ ...LIVE, things: [{ k: 'hole', x: 8, w: 1 }], end: 9 }, 200, dice(i * 991));
      expect(plan(spot).ok, `${i}`).toBe(true);
    }
  });
  it('says by how much one was early or late', () => {
    const s = start(SPOTS[0]!);
    run(s, 0.6);
    ask(s, 'jump');
    run(s, 4);
    expect(s.dead).toBe('hole');
    expect(why(s)).toMatch(/「とんで」が、0\.\d秒はやかった/);
    const none = start(SPOTS[0]!);
    run(none, 6);
    expect(why(none)).toContain('届いていませんでした');
  });
});
