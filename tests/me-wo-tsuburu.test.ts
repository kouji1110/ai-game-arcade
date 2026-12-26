import { describe, expect, it } from 'vitest';
import '../public/art/me-wo-tsuburu/acts.js';

interface Thing { x: number; y: number }
interface State { bear: Thing & { on: string }; daruma: Thing; tiger: Thing; mochi: Thing; mikan: Thing & { at: string }; brush: { at: string }; salmon: { at: string }; swapped: boolean; eye: number }
interface Night { U: number; L: number; END: number; AIR: [number, number][]; SOUNDS: [number, string, number, number][]; landed(t: number): number; stateAt(t: number, seed: number): State }
const M = (globalThis as unknown as { MABUTA: Night }).MABUTA;
const all = Array.from({ length: M.END * 10 + 1 }, (_, i) => i / 10);

describe('目をつぶっているあいだだけ', () => {
  it('shows nobody in the air when the eyes open', () => {
    for (const t of all.map(M.landed)) {
      const s = M.stateAt(t, 5);
      expect([t, s.bear.on]).not.toEqual([t, 'air']);
      expect([t, s.brush.at, s.salmon.at]).toEqual([t, expect.not.stringMatching('air'), expect.not.stringMatching('air')]);
    }
  });
  it('keeps everybody on the shelf, and nobody jumps from one place to another', () => {
    let last = M.stateAt(0, 5);
    for (const t of all) {
      const s = M.stateAt(t, 5);
      for (const k of ['bear', 'daruma', 'tiger', 'mochi'] as const) {
        expect(s[k].x).toBeGreaterThan(40);
        expect(s[k].x).toBeLessThan(860);
        expect([t, k, Math.hypot(s[k].x - last[k].x, s[k].y - last[k].y) < 130]).toEqual([t, k, true]);
      }
      last = s;
    }
  });
  it('ends in the morning with everybody at home, and not quite right', () => {
    const [a, b] = [M.stateAt(0, 5), M.stateAt(M.END, 5)];
    for (const k of ['bear', 'daruma', 'tiger', 'mochi'] as const) expect(Math.hypot(a[k].x - b[k].x, a[k].y - b[k].y)).toBeLessThan(3);
    expect([b.eye, b.swapped, b.mikan.at, b.salmon.at, b.brush.at]).toEqual([1, true, 'mouth', 'mochi', 'stand']);
  });
});
