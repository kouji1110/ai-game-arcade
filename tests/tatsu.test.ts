import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { cleanJi, EYES, eyeAt, fitTo, flat, hashOf, ITEMS, itemOf, readHash, rowsOf, SHEET } from '../src/lib/tatsu';

describe('flat', () => {
  it('lies on the line from the eye through the point, on the ground', () => {
    const eye = eyeAt(42);
    const p = flat(eye, 10, 20, 30);
    const along = (from: number, to: number, end: number) => (to - from) / (end - from);
    expect(along(0, 10, p.x)).toBeCloseTo(along(-eye.d, 20, p.y));
    expect(along(eye.h, 30, 0)).toBeCloseTo(along(0, 10, p.x));
  });
  it('leaves the ground where it is and draws longer the lower the eye', () => {
    expect(flat(eyeAt(42), 5, 7, 0)).toMatchObject({ x: 5, y: 7 });
    expect(flat(eyeAt(34), 0, 0, 40).y).toBeGreaterThan(flat(eyeAt(58), 0, 0, 40).y);
  });
});

describe('the things', () => {
  it('stay on their sheet from every height, and have a picture for each', () => {
    for (const item of ITEMS) for (const { deg } of EYES) {
      expect(flat(eyeAt(deg), 0, ...item.top).y, `${item.id} ${deg}`).toBeLessThan(SHEET.y1);
      if (item.id !== 'ji') expect(existsSync(`public/tools/tatsu/${item.id}-${deg}.avif`), `${item.id} ${deg}`).toBe(true);
    }
  });
  it('fit on a small phone, on Safari with its bars and on an iPad, and the sheet covers the foot of the screen', () => {
    for (const [w, h, mm] of [[360, 560, 6.25], [390, 664, 6.25], [820, 1100, 5.2], [1440, 800, 5.2]] as const)
      for (const item of ITEMS) for (const { deg } of EYES) {
        const { px, foot } = fitTo(item, deg, w, h, mm, 64);
        expect(foot + flat(eyeAt(deg), 0, ...item.top).y * px).toBeLessThanOrEqual(h - 64 + 0.01);
        expect(foot).toBeLessThanOrEqual(-SHEET.y0 * px + 0.01);
        expect(item.side * px * 2).toBeLessThanOrEqual(w + 0.01);
      }
  });
});

describe('own letters', () => {
  it('takes eight at most, without spaces, addresses or tags', () => {
    expect(cleanJi(' あけ おめ\n')).toBe('あけおめ');
    expect(cleanJi('https://a.b/<b>')).toBe('https:a.');
    expect(rowsOf('あけおめ')).toEqual(['あけおめ']);
    expect(rowsOf('ことしもよろ')).toEqual(['ことし', 'もよろ']);
  });
  it('comes back out of a link', () => {
    expect(readHash(hashOf('ji', 'あけおめ'))).toEqual({ id: 'ji', text: 'あけおめ' });
    expect(readHash('#cup')).toEqual({ id: 'cup', text: '' });
    for (const bad of ['', '#x', '#ji', '#ji=%E3%81', '#ji=%20']) expect(readHash(bad)).toBeUndefined();
    expect(itemOf('x').id).toBe('cup');
  });
});
