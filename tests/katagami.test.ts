import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { A4, SIZES, foldLines, onSheet } from '../src/lib/katagami';
import { CRESTS, fold, hasPaper, made } from '../public/play/monkiri-gata/logic.js';
import { opened, wedge } from '../public/play/monkiri-gata/draw.js';

/** draw.js が使うだけの、紙の代わり */
interface Image { width: number; height: number; data: Uint8ClampedArray }
const fake = () => {
  const cv = {
    width: 0,
    height: 0,
    image: undefined as Image | undefined,
    getContext: () => ({
      createImageData: (width: number, height: number) => ({ width, height, data: new Uint8ClampedArray(width * height * 4) }),
      putImageData: (im: Image) => { cv.image = im; },
    }),
  };
  return cv;
};
const was = globalThis.document;
beforeAll(() => { globalThis.document = { createElement: fake } as unknown as Document; });
afterAll(() => { globalThis.document = was; });
const imageOf = (cv: unknown) => (cv as { image: Image }).image;

describe('the fold lines', () => {
  it.each([1, 4, 5, 6, 8])('n=%i: 2n lines that can be folded flat in this order', (n) => {
    const lines = foldLines(n);
    expect(lines.map((l) => l.deg)).toEqual(Array.from({ length: 2 * n }, (_, i) => (i * 180) / n));
    // 2枚重ねを、模様の扇をいちばん手前に残して、じゃばらに折った束。小さいほど手前。face +1 = 刷った面が手前向き
    const stack = Array.from({ length: 2 * n }, (_, s) => {
      const front = s < n;
      const k = front ? s : 2 * n - 1 - s;
      return { depth: 2 * k + (front === (k % 2 === 0) ? 0 : 1), face: (front ? 1 : -1) * (k % 2 === 0 ? 1 : -1) };
    });
    expect(stack[0]).toEqual({ depth: 0, face: 1 }); // 模様の扇は外側で、刷った面が見える
    expect(new Set(stack.map((s) => s.depth)).size).toBe(2 * n);
    lines.forEach((line, i) => {
      const a = stack[(i - 1 + 2 * n) % (2 * n)]!;
      const b = stack[i]!;
      // となりが刷っていない面の側にあれば、山折り
      const mountain = Math.sign(b.depth - a.depth) === a.face;
      expect(line.kind === 'half' ? 'mountain' : line.kind, `${line.deg}`).toBe(mountain ? 'mountain' : 'valley');
    });
    // 中心で平らにたためる条件（前川の定理）
    const m = lines.filter((l) => l.kind !== 'valley').length;
    expect(m - (lines.length - m)).toBe(2);
    expect(lines.filter((l) => l.kind === 'half').map((l) => l.deg)).toEqual([0, 180]);
  });
});

describe('cutting the folded sheet gives the crest', () => {
  it.each(CRESTS)('$id', (crest) => {
    const n = crest.n;
    const paper = made(crest);
    const R = 240;
    const printed = imageOf(wedge(paper, R).cv); // 紙に刷る、残すところ（そのほかの扇は灰色）
    const S = 401;
    const open = imageOf(opened(paper, S));
    const lines = foldLines(n);
    const alpha = 180 / n;
    let same = 0;
    let all = 0;
    let kept = 0;
    for (let y = 0; y < S; y += 3)
      for (let x = 0; x < S; x += 3) {
        const u = (x + 0.5 - S / 2) / (S / 2 - 1);
        const v = (y + 0.5 - S / 2) / (S / 2 - 1);
        const r = Math.hypot(u, v);
        if (r > 0.99) continue;
        let deg = ((Math.atan2(u, -v) * 180) / Math.PI + 360) % 360;
        // その扇から模様の扇まで、折り線で順に裏返していく
        for (let j = Math.min(2 * n - 1, Math.floor(deg / alpha)); j > 0; j--) deg = 2 * lines[j]!.deg - deg;
        expect(deg).toBeGreaterThanOrEqual(-1e-9);
        expect(deg).toBeLessThanOrEqual(alpha + 1e-9);
        const t = (deg * Math.PI) / 180;
        const [wx, wy] = [r * Math.cos(t), r * Math.sin(t)];
        // wedge() の絵の中心は (R, 1)
        const i = (Math.round(wy * R + 1) * printed.width + Math.round(wx * R + R)) * 4;
        const there = printed.data[i + 3]! > 127;
        const here = open.data[(y * S + x) * 4 + 3]! > 127;
        all++;
        if (here) kept++;
        if (there === here) same++;
        else if (hasPaper(paper, wx, wy) === here) same++; // ふちの1目
      }
    expect(kept / all).toBeGreaterThan(0.1);
    expect(kept).toBeLessThan(all);
    expect(same / all).toBeGreaterThan(0.99);
    expect(fold(n).angle).toBeCloseTo((alpha * Math.PI) / 180);
  });
});

describe('the A4 sheet', () => {
  it('keeps every circle on the paper, apart, and above the steps', () => {
    for (const { r, at } of Object.values(SIZES)) {
      for (const [x, y] of at) {
        expect(x - r).toBeGreaterThanOrEqual(10);
        expect(x + r).toBeLessThanOrEqual(A4.w - 10);
        expect(y - r).toBeGreaterThanOrEqual(19);
        expect(y + r).toBeLessThanOrEqual(212);
        for (const [a, b] of at) if (a !== x || b !== y) expect(Math.hypot(a - x, b - y)).toBeGreaterThan(2 * r + 3);
      }
    }
  });
  it('turns the sector of the game so that its first fold points up', () => {
    expect(onSheet(1, 0, 105, 100, 95)).toEqual([105, 5]);
    expect(onSheet(0, 1, 105, 100, 95)).toEqual([200, 100]);
  });
});
