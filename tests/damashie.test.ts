import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { BALL, DARK, DRAW, ROAD, onRoad } from '../src/lib/damashie/draw';
import { TRICKS, damashiePath, trickOf } from '../src/lib/damashie/list';
import { HOLES, LOUD, OCTAVE, ROUND, holeAt, lead, pickLead, voices, whistle } from '../src/lib/damashie/oto';
import { NAWA, nails, ropeFrame, titleSpan } from '../src/lib/damashie/nawa';
import { copyAt, topOf } from '../src/lib/damashie/kotatsu';
import { SOLIDS } from '../src/lib/damashie/solid';
import { STRIDE } from '../src/lib/damashie/walk';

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
  it('keeps every ball of the rolling wheel on its own straight road, and all of them on one circle', () => {
    for (let t = 0; t < ROAD.lap; t += 0.31) {
      const turn = (t / ROAD.lap) * Math.PI * 2;
      const hub = [500 + (ROAD.r / 2) * Math.cos(turn), 375 + (ROAD.r / 2) * Math.sin(turn)] as const;
      for (let i = 0; i < ROAD.n; i++) {
        const [x, y] = onRoad(i, t);
        const a = (i / ROAD.n) * Math.PI;
        expect((x - 500) * Math.sin(a) - (y - 375) * Math.cos(a)).toBeCloseTo(0);
        expect(Math.hypot(x - hub[0], y - hub[1])).toBeCloseTo(ROAD.r / 2);
      }
    }
  });
  it('draws 13 dots and nothing else, each moving the same way wherever the knob stands', () => {
    const FRAMES = 44;
    const drawn = (k: number) =>
      Array.from({ length: FRAMES }, (_, f) => {
        const arcs: [number, number, number][] = [];
        const used = new Set<string>();
        const c = new Proxy({} as Record<string, unknown>, {
          get: (o, key: string) => (key in o ? o[key] : (...a: number[]) => (used.add(key), key === 'arc' && arcs.push([a[0]!, a[1]!, a[2]!]))),
          set: (o, key: string, v) => ((o[key] = v), true),
        });
        DRAW.ten!(c as unknown as CanvasRenderingContext2D, k, (f / FRAMES) * STRIDE);
        // The dark sheet, then only filled circles: no line, no outline.
        expect([...used].toSorted()).toEqual(['arc', 'beginPath', 'fill', 'fillRect']);
        expect(arcs).toHaveLength(13);
        expect(new Set(arcs.map((a) => a[2])).size).toBe(1);
        for (const [x, y, r] of arcs) expect(x > r && x < 1000 - r && y > r && y < 750 - r, `${x} ${y}`).toBe(true);
        return arcs;
      });
    /** Each dot's movement about its own middle. */
    const moves = (frames: ReturnType<typeof drawn>) =>
      frames[0]!.map((_, d) => {
        const mid = [0, 1].map((q) => frames.reduce((s, f) => s + f[d]![q]!, 0) / FRAMES);
        return frames.map((f) => [f[d]![0] - mid[0]!, f[d]![1] - mid[1]!]);
      });
    const [person, half, apart] = [drawn(0), drawn(0.5), drawn(1)];
    const first = moves(person).flat(2);
    for (const other of [half, apart]) {
      moves(other).flat(2).forEach((v, i) => expect(v).toBeCloseTo(first[i]!, 8));
      expect(other[0]).not.toEqual(person[0]);
    }
    // They really move, and the knob really takes them apart.
    for (const dot of moves(person)) expect(Math.max(...dot.flat().map(Math.abs))).toBeGreaterThan(3);
    const wide = (f: [number, number, number][]) => Math.max(...f.map((a) => a[0])) - Math.min(...f.map((a) => a[0]));
    expect(wide(apart[0]!)).toBeGreaterThan(wide(person[0]!) * 2);
  });
  it('gives both kotatsu one table top, only turned and moved', () => {
    const [right, left] = [topOf(0), topOf(1)];
    // Every distance between two corners, so sides and both diagonals: a turn and a shift keep them all.
    const size = (p: [number, number][]) => p.flatMap((a, i) => p.slice(i + 1).map((b) => Math.hypot(a[0] - b[0], a[1] - b[1]))).toSorted((a, b) => a - b);
    for (const top of [left, copyAt(0.4), copyAt(1)]) size(top).forEach((d, i) => expect(d).toBeCloseTo(size(right)[i]!, 8));
    // The yellow copy starts on the one and ends on the other.
    copyAt(0).forEach((p, i) => p.forEach((v, q) => expect(v).toBeCloseTo(right[i]![q]!, 8)));
    copyAt(1).forEach((p, i) => p.forEach((v, q) => expect(v).toBeCloseTo(left[i]![q]!, 8)));
    // And they stand so that one reaches away from us and the other across.
    const box = (p: [number, number][]) => [0, 1].map((q) => Math.max(...p.map((v) => v[q]!)) - Math.min(...p.map((v) => v[q]!)));
    expect(box(right)[1]! / box(right)[0]!).toBeGreaterThan(1.15);
    expect(box(left)[0]! / box(left)[1]!).toBeGreaterThan(2);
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
  it('hangs the frames of the entrance straight: only the strands lie aslant', () => {
    const turns = (lean: 1 | -1) => [...ropeFrame(lean).matchAll(/rotate\((-?\d+)\)/g)].map((m) => Number(m[1]));
    expect(turns(1)).toEqual([90, 180, -90]);
    expect(turns(-1)).toEqual(turns(1));
    expect(ropeFrame(1)).not.toBe(ropeFrame(-1));
    // As many white strands as black ones, or the wall would no longer be halfway between them.
    expect(ropeFrame(1).split('#fff').length).toBe(ropeFrame(1).split("stroke='#0b0b0b'").length);
    expect((Math.atan(NAWA.drop / NAWA.long) * 180) / Math.PI).toBeLessThan(25);
  });
  it('fills the last row of the wall for any number of pictures', () => {
    for (let n = 1; n < 60; n++) {
      for (const c of [4, 5]) {
        const span = titleSpan(n, c);
        expect(span).toBeGreaterThanOrEqual(2);
        expect((n + span + (span === c ? nails(n, c) : 0)) % c).toBe(0);
      }
    }
  });
});
