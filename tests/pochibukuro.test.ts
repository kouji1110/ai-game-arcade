import { describe, expect, it } from 'vitest';
import {
  A4, ANIMALS, CLEAR, FLAP, FOOT, HEAD, MARGIN, NOTES, NOTE_H, NOTE_W, REACH, RULER, WIDTH,
  addressed, boxOf, chinHeight, chinOutline, depth, flatten, foldLinesOf, foldedWidth, glueAreas, headSegments,
  place, pulled, tongue, type NoteKind,
} from '../src/lib/pochibukuro';

const kinds = Object.keys(NOTES).map(Number) as NoteKind[];

describe('the folded note', () => {
  it.each(kinds)('%i yen folded in three fits with 3mm or more on each side', (kind) => {
    expect(NOTES[kind][1]).toBe(NOTE_H);
    expect(foldedWidth(kind)).toBeGreaterThanOrEqual(50);
    expect(foldedWidth(kind)).toBeLessThanOrEqual(NOTE_W);
    expect((CLEAR - foldedWidth(kind)) / 2).toBeGreaterThanOrEqual(3);
  });

  it.each(ANIMALS)('%s: pushed to the bottom, 10 to 14mm stick out of the mouth', (a) => {
    expect(NOTE_H - depth(a)).toBe(tongue(a));
    expect(tongue(a)).toBeGreaterThanOrEqual(10);
    expect(tongue(a)).toBeLessThanOrEqual(14);
    // the bottom flap is the floor of the pocket
    expect(chinHeight(a) - FLAP).toBe(depth(a));
  });
});

describe.each(ANIMALS)('the two pieces of %s', (a) => {
  const head = flatten(headSegments(a));
  const chin = chinOutline(a);

  it('line up: same sides and the same bottom edge below the mouth', () => {
    const below = head.filter(([, y]) => y > 0);
    expect(below.length).toBeGreaterThan(0);
    for (const [x] of below) expect(Math.abs(x)).toBeCloseTo(WIDTH / 2);
    expect(boxOf(head).y1).toBe(chinHeight(a));
    const folds = foldLinesOf(a).flat();
    expect(boxOf(folds)).toMatchObject({ x0: -WIDTH / 2, x1: WIDTH / 2, y1: chinHeight(a) });
  });

  it('has a head that is symmetric and inside its room', () => {
    const box = boxOf(head);
    expect(box.y0).toBeGreaterThanOrEqual(-HEAD);
    expect(box.x1).toBeLessThanOrEqual(REACH);
    expect(box.x0).toBeCloseTo(-box.x1);
  });

  it('keeps the glue out of the way of the note', () => {
    const [left, right, bottom] = glueAreas(a);
    // folded back, a side flap covers only FLAP mm inside the edge
    for (const flap of [left!, right!]) {
      const reach = Math.max(...flap.map(([x]) => Math.abs(x) - WIDTH / 2));
      expect(WIDTH / 2 - reach).toBeGreaterThanOrEqual(NOTE_W / 2 + 3);
    }
    // the bottom flap, folded up, ends where the note stops
    const b = boxOf(bottom!);
    expect(chinHeight(a) - (b.y1 - b.y0)).toBe(depth(a));
  });

  it.each([0, 1] as const)('column %i: everything is inside the printable part of A4', (column) => {
    for (const [points, piece] of [[head, 'head'], [chin, 'chin']] as const) {
      const box = boxOf(points, place(column, piece));
      expect(box.x0).toBeGreaterThanOrEqual(MARGIN);
      expect(box.x1).toBeLessThanOrEqual(A4.w - MARGIN);
      expect(box.y0).toBeGreaterThanOrEqual(MARGIN);
      expect(box.y1).toBeLessThan(FOOT);
    }
  });

  it('does not overlap on the sheet', () => {
    expect(boxOf(head, place(0, 'head')).y1).toBeLessThan(boxOf(chin, place(0, 'chin')).y0);
    expect(boxOf(chin, place(0, 'chin')).x1).toBeLessThan(boxOf(head, place(1, 'head')).x0 + 0.01);
    expect(boxOf(head, place(0, 'head')).x1).toBeLessThan(boxOf(head, place(1, 'head')).x0);
  });
});

describe('the sheet', () => {
  it('has a 5cm ruler inside the margin', () => {
    expect(RULER.length).toBe(50);
    expect(RULER.y).toBeLessThanOrEqual(A4.h - MARGIN);
    expect(RULER.x).toBeGreaterThanOrEqual(MARGIN);
  });
});

describe('pulling the tongue', () => {
  it.each(ANIMALS)('%s: hangs below the mouth, then comes out whole', (a) => {
    expect(pulled(a, 0)).toMatchObject({ free: false, top: 0, bottom: tongue(a) });
    expect(pulled(a, 0.7).top).toBeCloseTo(-NOTE_H);
    const end = pulled(a, 1);
    expect(end.free).toBe(true);
    expect(end.bottom - end.top).toBeCloseTo(NOTE_H);
  });
});

describe('the name', () => {
  it('is cut at eight letters and left out when empty', () => {
    expect(addressed('  はるちゃん ')).toBe('はるちゃんへ');
    expect(addressed('あいうえおかきくけこ')).toBe('あいうえおかきくへ');
    expect(addressed('   ')).toBe('');
  });
});
