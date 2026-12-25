import { describe, expect, it } from 'vitest';
import { CASES, SAMPLE } from '../public/play/muzai-no-houga/cases.js';
import { askerOf, dealLap, defendantOf, pickCase, points, ranking, verdict } from '../public/play/muzai-no-houga/logic.js';
import { SCENE_IDS, scene } from '../public/play/muzai-no-houga/scenes.js';

describe('無罪のほうが、はずかしい', () => {
  it('has a picture for every case, and a shadow that does not tell which one it was', () => {
    const all = [...CASES, SAMPLE];
    expect(all.map((c) => c.id).toSorted()).toEqual([...SCENE_IDS].toSorted());
    for (const c of all) {
      expect(c.proof).toHaveLength(3);
      const shadow = scene(c.id, 'shadow', 1);
      // one ink only: no face, label or object of either story shows
      expect(new Set(shadow.match(/(?:fill|stroke)="#[0-9a-f]+"/g)?.map((s: string) => s.split('"')[1])), c.id).toEqual(new Set(['#14100e']));
      expect(shadow, c.id).not.toContain('<text');
      expect(scene(c.id, 'guilty', 1)).not.toBe(scene(c.id, 'innocent', 1));
    }
  });

  it('has somebody innocent and somebody guilty in every lap, in any place', () => {
    const first = Array.from({ length: 300 }, () => {
      const lap = dealLap(3);
      expect(new Set(lap).size).toBe(2);
      return lap[0];
    });
    expect(new Set(first).size).toBe(2);
  });

  it('plays every case once before any comes back', () => {
    const ids = CASES.map((c) => c.id);
    let used: string[] = [];
    for (let i = 0; i < ids.length; i++) {
      const { id, reset } = pickCase(ids, used, () => 0.99);
      expect(reset).toBe(false);
      expect(used).not.toContain(id);
      used = [...used, id];
    }
    expect(pickCase(ids, used).reset).toBe(true);
  });

  it('never lets the defendant ask the question', () => {
    for (const n of [3, 5, 8]) for (let r = 0; r < n; r++) {
      const askers = [0, 1, 2].map((s) => askerOf(r, s, n));
      expect(askers).not.toContain(defendantOf(r, n));
      expect(new Set(askers).size).toBe(Math.min(3, n - 1));
    }
  });

  it('counts votes and points', () => {
    expect(verdict({ 1: 'yuzai', 2: 'muzai' }).result).toBe('muzai');
    const votes = { 0: 'yuzai', 2: 'muzai', 3: 'yuzai' } as const;
    expect(verdict(votes)).toEqual({ yuzai: 2, muzai: 1, result: 'yuzai' });
    expect(points(votes, 1, true, 4)).toEqual([1, 1, 0, 1]);
    expect(points(votes, 1, false, 4)).toEqual([0, 1, 1, 0]);
    expect(ranking(['あ', 'い', 'う'], [2, 5, 2]).map((r) => [r.name, r.place])).toEqual([['い', 1], ['あ', 2], ['う', 2]]);
  });
});
