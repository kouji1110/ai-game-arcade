import { describe, expect, it } from 'vitest';
import { HOLES, KOME, grainRow, parseDropped, sayGrain, sayLeft, stopAt, unitsOf, whereIs } from '../src/lib/zukan/ana';
import { drawHole } from '../src/lib/zukan/ana-art';

const kora = HOLES.find((h) => h.id === 'kora')!;

describe('図鑑「穴」', () => {
  it('has a picture for every hole, and the hole is the same black circle in all of them', () => {
    for (const h of HOLES) {
      expect(drawHole(h.id), h.id).toContain('<circle cx="0" cy="0" r="100" fill="#000"/>');
      expect(drawHole(h.id)).not.toMatch(/NaN|undefined/);
    }
    expect(new Set(HOLES.map((h) => h.id)).size).toBe(HOLES.length);
  });

  it('lets a grain through only where it fits', () => {
    for (const h of HOLES.filter((x) => x.fate !== 'none' && x.id !== 'koori')) {
      const [long, wide] = [unitsOf(h, KOME.long), unitsOf(h, KOME.wide)];
      if (h.fate === 'stuck') expect(wide, h.id).toBeGreaterThan(200);
      else if (h.fate === 'stand') expect(long >= 200 && wide < 200, h.id).toBe(true);
      else expect(long, h.id).toBeLessThan(200);
    }
  });

  it('goes from small to large, and ends with the eye that saw them', () => {
    const sizes = HOLES.slice(0, -1).map((h) => h.mm);
    expect(sizes).toEqual([...sizes].sort((a, b) => a - b));
    expect(HOLES.at(-1)!.id).toBe('hitomi');
    expect([stopAt(-2), stopAt(0.6), stopAt(0.8), stopAt(99)]).toEqual([0, 0, 1, HOLES.length]);
  });

  it('counts the half hour down to the bottom of コラ, and says so once on the home page', () => {
    expect(kora.secs).toBe(1803);
    expect(whereIs(kora, 0, 901_500)).toMatchObject({ m: 6131, there: false });
    expect(sayGrain(kora, 0, 60_000)).toBe('落ちています。いま408m。底まで、あと29分03秒。');
    expect(sayGrain(kora, 0, 1_804_000)).toContain('底に着きました');
    expect([sayLeft(-3), sayLeft(59.2), sayLeft(61)]).toEqual(['0秒', '1分00秒', '1分01秒']);
    const raw = JSON.stringify({ kora: 1000 });
    expect(grainRow(raw, 1_000_000, [])).toBeUndefined();
    const row = grainRow(raw, 1_900_000, [])!;
    expect(row.line).toContain('底に着きました');
    expect(grainRow(raw, 1_900_000, [row.told])).toBeUndefined();
  });

  it('forgets what it cannot read', () => {
    expect(parseDropped('{')).toEqual({});
    expect(parseDropped('null')).toEqual({});
    expect(parseDropped('{"kora":"x","goen":5,"mir":7}')).toEqual({ mir: 7 });
  });
});
