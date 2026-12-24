import { describe, expect, it } from 'vitest';
import { REST, SITTERS, ago, nextSitter, parseKagi, settle, undo, whichDay } from '../src/lib/kagi';
import { ANIMAL, PEEK } from '../src/scripts/kagi/art';

/** Contrast of two #rrggbb colours, as WCAG counts it. */
function contrast(a: string, b: string): number {
  const light = (hex: string) => {
    const [r, g, bl] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r! + 0.7152 * g! + 0.0722 * bl!;
  };
  const [hi, lo] = [light(a), light(b)].sort((x, y) => y - x);
  return (hi! + 0.05) / (lo! + 0.05);
}

const at = (day: number, hour: number, min = 0) => new Date(2026, 11, day, hour, min).getTime();

describe('the sitters', () => {
  it('are twelve, each drawn, with words that can be read on its wall', () => {
    expect(new Set(SITTERS.map((s) => s.id)).size).toBe(12);
    for (const s of SITTERS) {
      expect(ANIMAL[s.id], s.id).toBeTruthy();
      expect(PEEK[s.id], s.id).toBeTruthy();
      expect(contrast(s.wall, s.ink), s.id).toBeGreaterThanOrEqual(4.5);
    }
  });

  it('never come again within six', () => {
    const came: string[] = [];
    for (let i = 0; i < 300; i++) {
      const next = nextSitter(came, ((i * 7919) % 101) / 101);
      expect(came.slice(-REST)).not.toContain(next);
      came.push(next);
    }
    expect(new Set(came).size).toBe(SITTERS.length);
  });
});

describe('what the browser remembers', () => {
  it('takes nothing on trust', () => {
    for (const raw of [null, '', '{', '3', '{"sitter":"neko"}']) expect(parseKagi(raw)).toBeNull();
    const k = parseKagi('{"sitter":"tako","phase":"out","lockedAt":"8","checks":["konro","x","konro"],"done":{"x":1,"konro":-1},"recent":7}')!;
    expect(k).toMatchObject({ phase: 'ready', checks: ['konro'], done: {}, recent: ['tako'], lockedAt: 0 });
  });

  it('stays out until somebody is home, and brings another sitter another day', () => {
    const ready = settle(null, at(24, 8), 0);
    const out = { ...ready, phase: 'out' as const, lockedAt: at(24, 8, 12) };
    expect(settle(out, at(27, 9), 0.5)).toEqual(out);
    const home = { ...out, phase: 'home' as const, backAt: at(24, 19) };
    expect(settle(home, at(24, 19, 30), 0.5)).toEqual(home);
    expect(settle(home, at(24, 21), 0.5)).toMatchObject({ phase: 'ready', lockedAt: 0 });
    expect(settle(ready, at(25, 8), 0).sitter).not.toBe(ready.sitter);
    expect(settle({ ...ready, done: { konro: at(24, 8) } }, at(24, 12), 0).done).toEqual({});
  });

  it('says when', () => {
    expect(ago(at(24, 8), at(24, 8))).toBe('たった今');
    expect(ago(at(24, 8), at(24, 10, 10))).toBe('2時間10分前');
    expect(ago(at(24, 8), at(26, 9))).toBe('2日前');
    expect([at(24, 9), at(25, 1), at(27, 1)].map((now) => whichDay(at(24, 8), now))).toEqual(['', 'きのう', '12月24日']);
  });

  it('goes one step back when the button was pressed by mistake', () => {
    const ready = settle(null, 1_000_000, 0.5);
    const out = { ...ready, phase: 'out' as const, lockedAt: 1_000_000 };
    expect(undo(out)).toEqual(ready);
    expect(undo({ ...out, phase: 'home', backAt: 2_000_000 })).toEqual(out);
    expect(undo(ready)).toBe(ready);
  });
});
