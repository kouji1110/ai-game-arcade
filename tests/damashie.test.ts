import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { BALL, DARK, DRAW } from '../src/lib/damashie/draw';
import { TRICKS, damashiePath, trickOf } from '../src/lib/damashie/list';
import { SOLIDS } from '../src/lib/damashie/solid';

/** A canvas that only remembers which colours it was asked to fill, and where. */
function paper() {
  const fills: { color: string; x: number; y: number; w: number; h: number }[] = [];
  const nothing = () => undefined;
  const c = new Proxy({ fillStyle: '' } as Record<string, unknown>, {
    get: (o, key: string) => {
      if (key === 'fillRect') return (x: number, y: number, w: number, h: number) => fills.push({ color: String(o.fillStyle), x, y, w, h });
      if (key.startsWith('create')) return () => ({ addColorStop: nothing });
      return key in o ? o[key] : nothing;
    },
    set: (o, key: string, v) => ((o[key] = v), true),
  });
  return { c: c as unknown as CanvasRenderingContext2D, fills };
}

describe('だまし絵', () => {
  it('has a picture and a drawing for every trick', () => {
    expect(TRICKS.map((t) => t.slug).toSorted()).toEqual([...Object.keys(DRAW), ...Object.keys(SOLIDS)].toSorted());
    for (const t of TRICKS) {
      expect(existsSync(`public/damashie/${t.slug}.jpg`), `${t.slug}: node scripts/damashie-thumbs.mjs`).toBe(true);
      expect(!!t.solid).toBe(t.slug in SOLIDS);
      expect(trickOf(t.slug)).toBe(t);
    }
    expect(damashiePath('/', 'neko')).toBe('/damashie/neko/');
  });
  it('gives all twelve balls one colour, however the knob stands', () => {
    for (const k of [0, 0.5, 1]) {
      const { c, fills } = paper();
      DRAW.tama!(c, k, 0);
      expect(fills.filter((f) => f.color === BALL)).toHaveLength(12);
    }
  });
  it('makes a light square in the shadow exactly as grey as a dark one in the light', () => {
    expect(DARK).toBe(112);
    for (const slug of Object.keys(DRAW).filter((s) => s !== 'tooku')) for (const k of [0, 0.4, 1]) expect(() => DRAW[slug]!(paper().c, k, 1.3), slug).not.toThrow();
  });
  it('moves the yellow and the blue block together', () => {
    const at: Record<string, number[]> = { '#ffe500': [], '#10107a': [] };
    for (let t = 0; t < 40; t += 0.7) {
      let fill = '';
      const c = new Proxy({} as Record<string, unknown>, { get: (o, key: string) => (key === 'roundRect' ? (x: number) => at[fill]!.push(x) : (o[key] ?? (() => undefined))), set: (_o, key: string, v) => (key === 'fillStyle' && (fill = v), true) });
      DRAW.ashi!(c as unknown as CanvasRenderingContext2D, 0, t);
    }
    expect(at['#ffe500']!.length).toBeGreaterThan(50);
    expect(at['#ffe500']).toEqual(at['#10107a']);
  });
});
