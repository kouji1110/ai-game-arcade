import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import vm from 'node:vm';
import { describe, expect, it } from 'vitest';

/** 「貝がらの日記」: a shell's pattern is computed row by row at its lip, and its life changes the sum. */
const window: Record<string, any> = {};
vm.runInContext(readFileSync(join(import.meta.dirname, '../public/art/kaigara-no-nikki/grow.js'), 'utf8'), vm.createContext({ window }));
const { KAI } = window;
const shells = Array.from({ length: 40 }, (_, i) => KAI.make(i * 13 + 1));

describe('貝がらの日記', () => {
  it('gives the same shell for the same number', () => {
    const a = KAI.make(777), b = KAI.make(777);
    expect(Buffer.from(a.grid.buffer).equals(Buffer.from(b.grid.buffer))).toBe(true);
    expect(a.form).toEqual(b.form);
  });

  it('never leaves a shell blank or all noise', () => {
    for (const s of shells) {
      expect(s.mean, `seed ${s.seed}`).toBeGreaterThan(0.04);
      expect(s.mean, `seed ${s.seed}`).toBeLessThan(0.72);
      expect(s.rough, `seed ${s.seed}`).toBeLessThan(0.75);
    }
    expect(new Set(shells.map((s) => s.family.id)).size).toBeGreaterThanOrEqual(7);
  });

  it('writes only what is in the data, in at most 40 letters', () => {
    for (const s of shells) {
      s.seasons.forEach((p: { event: string | null }, i: number) => {
        const line: string = KAI.lineFor(s, i);
        expect([...line].length, line).toBeLessThanOrEqual(40);
        expect(line.includes('カニ')).toBe(p.event === 'crab');
        if (p.event) expect(line).toContain(KAI.WORDS[p.event]);
      });
      expect(s.scar.length).toBe(s.seasons.filter((p: { event: string | null }) => p.event === 'crab').length);
    }
  });

  it('really changes the pattern from the moment the crab came', () => {
    const hurt = shells.find((s) => s.scar.length)!, calm = KAI.make(hurt.seed, 'crab');
    const at = hurt.scar[0].row * hurt.cols;
    expect(Array.from(hurt.grid.slice(0, at))).toEqual(Array.from(calm.grid.slice(0, at)));
    expect(Array.from(hurt.grid.slice(at))).not.toEqual(Array.from(calm.grid.slice(at)));
  });
});
