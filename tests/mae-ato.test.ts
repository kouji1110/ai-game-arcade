import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import pairs from '../src/data/mae-ato.json';
import { onSpot, stayedUp } from '../src/lib/mae-ato';
import { parseDevlog } from '../src/lib/devlog';

describe('直す前、直した後', () => {
  it('says how long a mistake stayed up', () => {
    expect(stayedUp('2026-12-22T00:30:00+09:00', '2026-12-22T06:30:00+09:00')).toBe('6時間');
    expect(stayedUp('2026-12-22T00:30:00+09:00', '2026-12-22T00:40:00+09:00')).toBe('1時間');
    expect(stayedUp('2026-12-11T22:19:00+09:00', '2026-12-22T12:33:00+09:00')).toBe('10日');
  });
  it('tells a press on the mistake from one beside it', () => {
    const spot = [{ x: 0.2, y: 0.2, w: 0.2, h: 0.2 }];
    expect(onSpot(spot, 0.3, 0.3)).toBe(true);
    expect(onSpot(spot, 0.45, 0.3)).toBe(false);
    expect(onSpot(spot, 0.45, 0.3, 0.1)).toBe(true);
  });
  it('keeps every spot inside its picture', () => {
    for (const p of pairs) {
      expect(p.ground, p.id).toMatch(/^#[0-9a-f]{6}$/);
      expect(p.spot.length, p.id).toBeGreaterThanOrEqual(1);
      expect(p.spot.length, p.id).toBeLessThanOrEqual(3);
      for (const b of p.spot) {
        expect(Math.min(b.x, b.y), p.id).toBeGreaterThanOrEqual(0);
        expect(b.x + b.w, p.id).toBeLessThanOrEqual(1.0001);
        expect(b.y + b.h, p.id).toBeLessThanOrEqual(1.0001);
      }
    }
  });
  it('has both pictures of every pair, and a run that is in the log', () => {
    const runs = parseDevlog(readFileSync('docs/devlog.md', 'utf8')).length;
    for (const p of pairs) {
      for (const side of ['a', 'b']) expect(existsSync(`public/log-img/${p.id}-${side}.webp`), p.id).toBe(true);
      expect(Date.parse(p.to), p.id).toBeGreaterThan(Date.parse(p.from));
      expect(p.fixedIn ?? 1, p.id).toBeLessThanOrEqual(runs);
    }
  });
});
