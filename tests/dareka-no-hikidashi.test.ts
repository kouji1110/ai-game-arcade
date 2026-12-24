import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { describe, expect, it } from 'vitest';

interface Thing { when: string; say: string; t?: string; draw?: string; n?: string[]; paper?: [number, number, string, ...[string, number, string][]] }
const at = 'public/art/dareka-no-hikidashi';
const box: { window: { HOMES?: { things: Thing[] }[]; DRAWER?: { T: Record<string, unknown>; DRAWS: Record<string, unknown> } } } = { window: {} };
for (const file of ['things', 'draws', 'homes']) vm.runInNewContext(readFileSync(`${at}/${file}.js`, 'utf8'), box);
const homes = box.window.HOMES!;
const drawer = box.window.DRAWER!;
const month = (when: string) => { const m = /^(\d{4})年(\d{1,2})月$/.exec(when); return m ? Number(m[1]) * 12 + Number(m[2]) : null; };
const words = (o: Thing) => (o.paper ?? []).slice(3).map((l) => (l as [string, number, string])[2]).join(' ');

describe('だれかの引き出し', () => {
  it('goes back in time from the top to the bottom', () => {
    expect(homes).toHaveLength(6);
    for (const { things } of homes) {
      const months = things.map((o) => month(o.when)).filter((m) => m !== null);
      expect(months.length).toBeGreaterThanOrEqual(things.length - 1);
      expect(months).toEqual([...months].sort((a, b) => b - a));
    }
  });

  it('shows every thing with a picture and few words', () => {
    for (const o of homes.flatMap((h) => h.things)) {
      expect([...o.say].length, o.say).toBeLessThanOrEqual(40);
      expect(Boolean(o.paper) || (o.t ?? '') in drawer.T || (o.draw ?? '') in drawer.DRAWS, o.say).toBe(true);
    }
  });

  it('has the same notice on top, and the number that is missing on the board', () => {
    expect(homes.filter((h) => words(h.things[0]!).includes('ひので荘は、来年の'))).toHaveLength(3);
    const board = String((drawer.DRAWS.board as { draw: unknown }).draw);
    expect(board).toContain("'416', '418'");
    expect(board).not.toContain('417');
    expect(homes[2]!.things.filter((o) => o.draw === 'lottery').every((o) => o.n![2]!.endsWith('417'))).toBe(true);
  });
});
