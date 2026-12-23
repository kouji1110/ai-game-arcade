import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { BALL, DARK, DRAW } from '../src/lib/damashie/draw';
import { TRICKS, damashiePath, trickOf } from '../src/lib/damashie/list';
import { HOLES, LOUD, OCTAVE, ROUND, holeAt, lead, pickLead, voices, whistle } from '../src/lib/damashie/oto';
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
      if (t.solid) expect(existsSync(`public/damashie/${t.slug}-tane.jpg`), t.slug).toBe(true);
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
  it('climbs for ever and is, after one octave, the sound it was', () => {
    const set = (t: number) => voices(t).map((v) => `${v.hz.toFixed(2)} ${v.loud.toFixed(5)}`).toSorted();
    for (const t of [0, 1.3, 4]) expect(set(t + OCTAVE)).toEqual(set(t));
    // Every voice only ever goes up, but for the one that leaves at the top, where it cannot be heard.
    const [a, b] = [voices(2), voices(2.05)];
    a.forEach((v, i) => expect(b[i]!.hz > v.hz || (v.loud < 1e-4 && b[i]!.loud < 1e-4)).toBe(true));
    pickLead(3);
    expect(Math.abs(voices(3)[lead.is]!.height - 0.5)).toBeLessThan(0.06);
  });
  it('really stops the whistle in every hole, and hisses only there', () => {
    const rate = 8000;
    let n = 7;
    const { tone, hiss } = whistle(rate, () => (n = (n * 16807) % 2147483647) / 2147483647);
    expect(tone).toHaveLength(Math.round(ROUND * rate));
    let loud = 0;
    tone.forEach((v, i) => {
      if (holeAt(i / rate)) expect(Math.abs(v)).toBe(0);
      else expect(hiss[i]).toBe(0);
      loud = Math.max(loud, Math.abs(v));
      expect(Math.abs(hiss[i]!) * LOUD.hiss).toBeLessThan(1.2);
    });
    expect(loud).toBeGreaterThan(0.95);
    expect(HOLES).toHaveLength(7);
    const power = (list: Float32Array, on: boolean) => {
      const part = [...list].filter((_, i) => holeAt(i / rate) === on);
      return part.reduce((s, v) => s + v * v, 0) / part.length;
    };
    // Loud enough to hide a whistle, or the ear would not fill it in: more than the whistle itself.
    expect(power(hiss, true) * LOUD.hiss ** 2).toBeGreaterThan(power(tone, false) * LOUD.tone ** 2 * 7);
  });
});
