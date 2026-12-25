import { describe, expect, it } from 'vitest';
import * as L from '../public/play/norimaki/logic.js';
import { STAGES } from '../public/play/norimaki/stages.js';

type Stage = { id: string; who: string; say: string; way: [string, number, number?][]; fixed?: number[]; start: number[]; after: string[] };
const all = STAGES as unknown as Stage[];
const lay = (s: Stage, end: 'a' | 'b' = 'a') => s.way.map(([id, a, b]) => ({ id, s: end === 'b' ? (b ?? a) : a }));
const two = (s: Stage) => s.way[0]!.length > 2;

describe('のり巻きがこっちを見ている', () => {
  it('rolls all of the rice: every turn lies on the one before, and the area is that of the sheet', () => {
    const R = L.roll([]);
    for (let i = 360; i < R.out.length; i++) expect(R.out[i]).toBeGreaterThan(R.out[i - 360]!);
    expect(R.at.at(-1)).toBeGreaterThan(L.LONG);
    // A plain roll of 24 cm of rice is about as thick as its area says.
    expect(L.radius(R)).toBeGreaterThan(Math.sqrt((L.LONG * L.RICE) / Math.PI) * 0.95);
    expect(L.radius(R)).toBeLessThan(Math.sqrt((L.LONG * (L.RICE + L.NORI)) / Math.PI) * 1.25);
    // What lies near the front comes out in the middle.
    expect(L.pointAt(R, 1).r).toBeLessThan(L.pointAt(R, 12).r);
  });
  it('something thick moves everything that is rolled after it', () => {
    const at = (list: { id: string; s: number }[]) => L.turnAt(L.roll(list), 20);
    expect(at([{ id: 'tamago', s: 6 }])).toBeLessThan(at([]) - 8);
  });
  it('every order comes out when laid like its model, also with an unsteady hand, but not as it lies at first', () => {
    for (const s of all) for (const end of (two(s) ? ['a', 'b'] : ['a']) as ('a' | 'b')[]) {
      expect(L.judge(s, lay(s, end), end).ok, s.id).toBe(true);
      const shaken = lay(s, end).map((q, i) => ({ ...q, s: q.s + (s.fixed?.includes(i) ? 0 : i % 2 ? 0.2 : -0.2) }));
      expect(L.judge(s, L.settle(shaken), end).ok, `${s.id} ${end} shaken`).toBe(true);
      const gap = L.LONG / (s.way.length + 1);
      const first = s.way.map(([id, a], k) => ({ id, s: s.fixed ? (s.fixed.includes(k) ? a : 5) : gap * (s.start.indexOf(k) + 1) }));
      expect(L.judge(s, L.settle(first), end).ok && !two(s), `${s.id} at first`).toBe(false);
    }
  });
  it('the places of a model lie on the sheet and not on each other', () => {
    for (const s of all) for (const end of ['a', 'b'] as const) {
      const l = lay(s, end);
      (L.settle(l) as { id: string; s: number }[]).forEach((q, i) => expect(Math.abs(q.s - l[i]!.s), `${s.id} ${end}`).toBeLessThan(0.12));
      expect([...s.start].sort()).toEqual(s.way.map((_, i) => i));
    }
  });
  it('in an order of eight slices one straight bar does not do', () => {
    for (const s of all.filter(two)) expect(L.judge(s, lay(s, 'a'), 'b').ok && L.judge(s, lay(s, 'b'), 'a').ok, s.id).toBe(false);
  });
  it('bars laid on each other move apart and stay on the rice', () => {
    const l = L.settle([{ id: 'konbu', s: 1 }, { id: 'me', s: 1 }, { id: 'kani', s: 23.8 }], 1);
    const q = [...l].sort((a, b) => a.s - b.s);
    for (let i = 1; i < q.length; i++) expect(q[i]!.s - q[i - 1]!.s).toBeGreaterThan(((L.THINGS as any)[q[i]!.id].w + (L.THINGS as any)[q[i - 1]!.id].w) / 2 - 0.05);
    for (const o of l) expect(o.s).toBeLessThan(L.LONG);
  });
});
