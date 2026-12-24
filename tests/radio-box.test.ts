import { describe, expect, it } from 'vitest';
import { BOX_TITLE, LETTERS, PARTS, SENDERS, boxLines, boxPartAt, boxScript } from '../src/lib/radio/box';
import { boxMoment, drawBox } from '../src/lib/radio/draw-box';
import { SLOT, jst, slotNumber, slotOf, whoSays } from '../src/lib/radio/schedule';
import { nameOf } from '../src/lib/radio/who';

const at = (iso: string) => Date.parse(`${iso}+09:00`) / 1000;
const parts = PARTS.map((_, i) => i + 1);

describe('3年ぶんのおたより', () => {
  it('is fifty letters, five to a part, from the newest down', () => {
    expect(LETTERS.map((l) => l.no)).toEqual(Array.from({ length: 50 }, (_, i) => i + 1));
    expect(PARTS.every((p) => p.letters.length === 5)).toBe(true);
    LETTERS.forEach((l, i) => i && expect(l.date < LETTERS[i - 1].date, `${l.no}通目 ${l.date}`).toBe(true));
  });

  it('is on the air at 20 past noon and nine from its first day, for twenty minutes', () => {
    const first = slotNumber(at('2026-12-24T21:20:00'));
    for (const n of parts) {
      const s = slotOf(first + n - 1);
      expect([s.kind, s.part, s.title]).toEqual(['box', n, `${BOX_TITLE}（${n}）`]);
    }
    expect(jst(slotOf(first).start).minute).toBe(20);
    expect(slotOf(first + 10).kind).not.toBe('box');
    expect(slotOf(first - 1).kind).toBe('live');
    expect(slotOf(slotNumber(at('2026-12-23T21:20:00'))).part).toBeUndefined();
    expect(boxPartAt('2026-12-25', 13, 12)).toBe(0);
  });

  it('fits each part into its two minutes', () => {
    for (const n of parts) {
      const s = slotOf(slotNumber(at('2026-12-24T12:20:00')) + n - 1);
      expect(s.tune.at, `${n}`).toBeLessThan(SLOT - 9);
    }
  });

  it('keeps captions short enough to read, and names who speaks', () => {
    for (const l of parts.flatMap(boxScript)) expect(whoSays(l).text.length, l).toBeLessThanOrEqual(42);
    expect(nameOf('himari', 'box')).toBe('プリンの人');
    expect(nameOf('metan', 'box')).toBe(SENDERS.once.name);
  });

  it('gives each regular writer a voice of their own', () => {
    const voices = Object.entries(SENDERS).filter(([id]) => id !== 'box').map(([, s]) => s.voice);
    expect(new Set(voices).size).toBe(voices.length);
  });

  it('draws every line, and opens the door only at the end', () => {
    const bad: string[] = [];
    const ctx = new Proxy({} as Record<string, unknown>, {
      get: (_, key) => (...args: unknown[]) => {
        if (args.some((a) => typeof a === 'number' && !Number.isFinite(a))) bad.push(String(key));
        return key === 'measureText' ? { width: 10 } : String(key).endsWith('Gradient') ? { addColorStop: () => undefined } : undefined;
      },
      set: () => true,
    }) as unknown as CanvasRenderingContext2D;
    for (const n of parts) {
      const { lines } = slotOf(slotNumber(at('2026-12-24T21:20:00')) + n - 1);
      expect(lines).toHaveLength(boxLines(n).length);
      for (const l of lines) {
        const m = boxMoment(n, lines, l.at + 0.1);
        if (m.door !== undefined) expect(n).toBe(10);
        drawBox(ctx, 390, 304, 100, m);
      }
    }
    expect(bad).toEqual([]);
  });
});
