import { describe, expect, it } from 'vitest';
import { CELL, RIDE, SEA_FROM, SEA_TO, SIGHTS, SLOTS, cellAt, edgeOf, heightAt, lineAt, panLimit, programme, project, sledNight, type View } from '../src/lib/kanransha';
import { HOUSES, LAND, baseSheet, lightSheet } from '../src/lib/kanransha-sheet';
import { PLACES } from '../src/lib/machi';

const none = new Set<string>();

describe('観覧車に乗る', () => {
  it('goes up, over the top and down again', () => {
    expect([0, RIDE / 2, RIDE].map(heightAt).map((n) => Math.round(n * 100) / 100)).toEqual([0, 1, 0]);
    expect(heightAt(30)).toBeLessThan(heightAt(50));
  });

  it('shows the town as it lies on the map: near below far, left on the left, the sea the other way round', () => {
    for (const [w, h] of [[390, 740], [1440, 820]] as const)
      for (const high of [0, 0.5, 1]) {
        const v: View = { w, h, high, side: 'town', pan: 0 };
        const rows = [300, 900, 2000, 3500, 5000].map((d) => project(v, 200, d));
        rows.slice(1).forEach((r, i) => {
          expect(r.y).toBeLessThan(rows[i].y);
          expect(r.s).toBeLessThan(rows[i].s);
          expect(r.y).toBeGreaterThanOrEqual(edgeOf(v) - 1);
        });
        expect(project(v, -200, 900).x).toBeLessThan(project(v, 200, 900).x);
        expect(project({ ...v, side: 'sea' }, -200, 500).x).toBeGreaterThan(project({ ...v, side: 'sea' }, 200, 500).x);
      }
    // Higher up more ground lies open between two rows.
    const gap = (high: number) => project({ w: 1440, h: 820, high, side: 'town', pan: 0 }, 0, 900).y - project({ w: 1440, h: 820, high, side: 'town', pan: 0 }, 0, 3000).y;
    expect(gap(1)).toBeGreaterThan(gap(0) * 2);
    expect(panLimit(390)).toBeGreaterThan(200);
  });

  it('has every building of the map in the window, except those beside the wheel', () => {
    const seen = new Set(HOUSES.flatMap((h) => h.refs));
    expect(PLACES.filter((p) => p.district.id !== 'yuen' && p.district.id !== 'ryuhyo' && p.district.id !== 'fune' && p.district.id !== 'kujira' && p.district.id !== 'shizunda' && p.district.id !== 'kaitei' && p.district.id !== 'chika' && p.district.id !== 'shiwa' && p.district.id !== 'mae' && p.district.id !== 'fukaeki' && p.district.id !== 'yu' && p.district.id !== 'manaka' && p.district.id !== 'uragawa' && !seen.has(p.ref)).map((p) => p.ref)).toEqual([]);
    expect(HOUSES.filter((h) => h.side === 'sea').every((h) => h.d < 1600)).toBe(true);
    for (const svg of [baseSheet(), lightSheet()]) expect(svg).not.toMatch(/NaN|undefined|Infinity/);
    expect(cellAt(CELL.cols + 1)).toEqual({ x: CELL.w, y: CELL.h });
    expect(JSON.stringify(LAND)).not.toContain('null');
  });

  it('points only at houses that stand on the side it faces, in short lines', () => {
    const side = new Map(HOUSES.flatMap((h) => h.refs.map((r) => [r, h.side] as const)));
    SIGHTS.forEach((shelf, i) => {
      for (const s of shelf) {
        expect(side.get(s.ref), s.ref).toBe(i === 4 ? 'sea' : 'town');
        expect([...s.say].length, s.say).toBeLessThanOrEqual(44);
      }
    });
    for (const [sec, shelf] of SLOTS) expect(shelf === 4, `${sec}`).toBe(sec > SEA_FROM && sec < SEA_TO);
  });

  it('says one thing at a time, new things first, and other things at the next ride', () => {
    const lines = programme(3, none, true, false);
    lines.slice(1).forEach((l, i) => expect(l.from).toBeGreaterThanOrEqual(lines[i].to - 0.01));
    expect(new Set(lines.flatMap((l) => l.ref ?? [])).size).toBe(SLOTS.length);
    expect(programme(4, none, true, false).map((l) => l.text)).not.toEqual(lines.map((l) => l.text));
    const been = new Set(SIGHTS[0].slice(1).map((s) => s.ref));
    expect(lineAt(programme(9, been, false, false), SLOTS[0][0] + 1)?.ref).toBe(SIGHTS[0][0].ref);
    // Somebody who has been everywhere is still told something.
    expect(programme(2, new Set(SIGHTS.flat().map((s) => s.ref)), false, false)).toHaveLength(lines.length);
  });

  it('sees the sled on one night only', () => {
    expect([sledNight('2026-12-24', 21), sledNight('2026-12-24', 12), sledNight('2026-12-25', 21)]).toEqual([true, false, false]);
  });
});
