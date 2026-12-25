import { describe, expect, it } from 'vitest';
import { REASONS, THINGS, clockOf, dueFrom, meets, newsOf, placeOf, reportOf, thingsFor, wayOf, type Leave } from '../src/lib/riseki';

const MIN = 60_000;
const leave = (minutes: number, n = 3): Leave => ({ reason: REASONS[0]!, from: 0, due: minutes * MIN, things: thingsFor(7, n) });

describe('カメが着くころ、戻ります', () => {
  it('has him on the cushion at the minute that was said, not before', () => {
    const l = leave(20);
    expect(wayOf(l, 0)).toBe(0);
    expect(wayOf(l, 20 * MIN - 1)).toBeLessThan(1);
    expect(wayOf(l, 20 * MIN)).toBe(1);
    expect(wayOf(l, 90 * MIN)).toBe(1);
  });
  it('meets every thing once on the way and never two at once', () => {
    for (const n of [3, 5]) {
      const seen = Array.from({ length: 1001 }, (_, i) => meets(i / 1000, n));
      expect([...new Set(seen)].filter((i) => i >= 0)).toEqual(Array.from({ length: n }, (_, i) => i));
      expect(placeOf(n - 1, n)).toBeLessThan(0.9);
    }
  });
  it('never puts two high things side by side, and none twice', () => {
    for (let seed = 1; seed < 400; seed++) {
      const list = thingsFor(seed, 5);
      expect(new Set(list.map((t) => t.id)).size).toBe(5);
      list.slice(1).forEach((t, i) => expect((t.over?.high ?? 0) > 20 && (list[i]!.over?.high ?? 0) > 20).toBe(false));
    }
    expect(new Set(Array.from({ length: 60 }, (_, i) => thingsFor(i * 977, 3).map((t) => t.id).join())).size).toBeGreaterThan(30);
  });
  it('tells what happened: early, in time, late, and who came by', () => {
    const l = leave(20);
    expect(reportOf(l, 5 * MIN).head).toBe('5分で9cm');
    expect(reportOf(l, 5 * MIN).lines.at(-1)).toContain('あと27cm');
    expect(reportOf(l, 20 * MIN).lines.at(-1)).toContain('同時');
    const late = reportOf(l, 83 * MIN, ['10:42']);
    expect(late.head).toBe('1時間23分で36cm');
    expect(late.lines[0]).toContain('10:42');
    expect(late.lines.at(-1)).toContain('1時間3分早く');
    expect(newsOf(l, 23 * MIN)).toContain('3枚');
    expect(reportOf(l, 9_000).lines).toHaveLength(1);
  });
  it('reads a time of the clock, today or tomorrow, and nothing too far away', () => {
    const now = new Date(2026, 11, 26, 23, 50);
    expect(clockOf(dueFrom('0:10', now)!)).toBe('0:10');
    expect(dueFrom('0:10', now)! - now.getTime()).toBe(20 * MIN);
    expect(dueFrom('23:49', now)).toBeUndefined();
    expect(dueFrom('25:00', now)).toBeUndefined();
    expect(dueFrom('', now)).toBeUndefined();
  });
  it('keeps the words short enough for one look', () => {
    for (const t of THINGS) expect(t.now.length, t.now).toBeLessThanOrEqual(16);
  });
});
