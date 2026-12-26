import { describe, expect, it } from 'vitest';
import { acting, share, type Habit } from '../src/lib/film/crowd';
import type { Figure } from '../src/lib/film/figures';

const seated: Figure = { x: 0, y: 200, h: 340, face: -1, robe: '#555555', trim: '#eeeeee', head: 'short', sit: true, chair: 20, near: [17, -10], far: [18, -8], nod: -0.06, t: 0 };
const all = ['fan', 'whisper', 'listen', 'doze', 'scratch', 'count', 'watch', 'read', 'peer', 'yawn', 'arms', 'cup', 'dab'] as const;

describe('the people round about', () => {
  it('leaves a figure alone before and after', () => {
    const habits: Habit[] = [['fan', 1, 3]];
    expect(acting(seated, habits, 0.9).f).toBe(seated);
    expect(acting(seated, habits, 3).f).toBe(seated);
    expect(share(2, 1, 3)).toBe(1);
  });
  it('begins and leaves off without a jump', () => {
    for (const what of all) {
      const habits: Habit[] = [[what, 1, 4]];
      let last = acting(seated, habits, 0.9).f;
      for (let i = 1; i <= 200; i++) {
        const now = acting(seated, habits, 0.9 + i / 60).f;
        for (const hand of ['near', 'far'] as const) expect(Math.hypot(now[hand]![0] - last[hand]![0], now[hand]![1] - last[hand]![1]), what).toBeLessThan(3);
        expect(Math.abs((now.nod ?? 0) - (last.nod ?? 0)), what).toBeLessThan(0.08);
        last = now;
      }
    }
  });
  it('never reaches farther than an arm can', () => {
    for (const what of all) for (const sit of [true, false]) {
      const { f } = acting({ ...seated, sit }, [[what, 0, 4]], 2);
      const s = sit ? -41 : -77;
      expect(Math.hypot(f.near![0] + 4.5, f.near![1] - s - 4.5) < 35.5 || f.near![1] === -10, what).toBe(true);
      if (what === 'scratch' || what === 'count' || what === 'read' || what === 'arms') expect(Math.hypot(f.far![0] - 4.5, f.far![1] - s - 4.5), what).toBeLessThan(35);
    }
  });
});
