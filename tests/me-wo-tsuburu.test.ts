import { describe, expect, it } from 'vitest';
import '../public/art/me-wo-tsuburu/acts.js';
import '../public/art/me-wo-tsuburu/yuki.js';

interface Thing { x: number; y: number }
interface State { bear: Thing & { on: string }; daruma: Thing; tiger: Thing; mochi: Thing; mikan: Thing & { at: string }; brush: { at: string }; salmon: { at: string }; swapped: boolean; eye: number }
interface Night { U: number; L: number; END: number; AIR: [number, number][]; SOUNDS: [number, string, number, number][]; landed(t: number): number; stateAt(t: number, seed: number): State }
interface Snow extends State { daruma: Thing & { at: string }; guest: Thing & { at: string; melt: number; paint: number }; sash: number; bucket: string }
interface Two { nights: Night[]; nightOf(seed: number, done?: number): Night }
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

describe('もう1つの夜', () => {
  const two = M as unknown as Two;
  const night = two.nights[1]!;
  const at = (t: number) => night.stateAt(t, 5) as Snow;
  it('takes turns with the first one, whichever a number begins with', () => {
    expect([two.nightOf(1), two.nightOf(2), two.nightOf(1, 1), two.nightOf(2, 1)]).toEqual([M, night, night, M].map((n) => (n === M ? two.nights[0] : n)));
  });
  it('shows nobody in the air when the eyes open, and nobody jumps', () => {
    let last = at(0);
    for (const t of all) {
      const [s, seen] = [at(t), at(night.landed(t))];
      expect([t, seen.daruma.at, seen.guest.at, seen.brush.at]).not.toContain('air');
      for (const k of ['bear', 'daruma', 'tiger', 'mochi', 'guest'] as const) expect([t, k, Math.hypot(s[k].x - last[k].x, s[k].y - last[k].y) < 130]).toEqual([t, k, true]);
      last = s;
    }
  });
  it('begins like any other night, lets nobody through a shut window, and changes two of them', () => {
    const [a, b, first] = [at(0), at(M.END), M.stateAt(0, 5)];
    for (const k of ['bear', 'daruma', 'tiger', 'mochi'] as const) expect(Math.hypot(a[k].x - first[k].x, a[k].y - first[k].y)).toBeLessThan(3);
    for (const t of all) if (at(t).guest.at === 'air' || at(t).daruma.at === 'sill') expect(at(t).sash).toBe(1);
    expect([a.daruma.at, a.guest.at, a.sash]).toEqual(['shelf', 'out', 0]);
    expect([b.daruma.at, b.guest.at, b.sash, b.guest.paint, b.bucket]).toEqual(['out', 'shelf', 0, 1, 'daruma']);
    expect(Math.abs(b.guest.x - a.daruma.x)).toBeLessThan(3);
  });
});
