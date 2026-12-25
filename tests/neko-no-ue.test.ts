import { describe, expect, it } from 'vitest';
import '../public/art/neko-no-ue/town.js';

interface Slot { k: number; u: number; i: number; row: number }
interface Town {
  EVERY: number; SLOTS: Slot[]; HOMES: Record<string, { name: string; lines: string[] }>; IDS: string[];
  PAIRS: [string, string, string][]; PLACES: Record<string, string[]>; SOON: string[]; FLY: string[]; AFTER: string[]; PURR: string[];
  townAt(seed: number, turn: number): string[]; besideOf(slot: number): number[]; talkOf(town: string[], slot: number): string[];
  clockOf(seconds: number): { turn: number; left: number };
}
const T = (globalThis as unknown as { NEKO: Town }).NEKO;

describe('この町は、ねこの上', () => {
  it('has a place for every house, and the same town for everybody at the same time', () => {
    expect(T.IDS).toHaveLength(T.SLOTS.length);
    const turn = T.clockOf(1_798_000_000).turn;
    expect(T.townAt(1, turn)).toEqual(T.townAt(1, turn));
    expect([...T.townAt(1, turn)].sort()).toEqual([...T.IDS].sort());
    expect(T.townAt(1, turn + 1)).not.toEqual(T.townAt(1, turn));
    expect(T.townAt(2, turn)).not.toEqual(T.townAt(1, turn));
  });
  it('turns over on the tenth minute', () => {
    expect(T.clockOf(600)).toEqual({ turn: 1, left: 600 });
    expect(T.clockOf(1199)).toEqual({ turn: 1, left: 1 });
  });
  it('lets somebody speak of the neighbour only while they are neighbours', () => {
    for (const [a, b, line] of T.PAIRS) {
      expect(T.IDS).toContain(a);
      expect(T.IDS).toContain(b);
      const rest = T.IDS.filter((id) => id !== a && id !== b);
      expect(T.talkOf([a, b, ...rest], 0)[0]).toBe(line);
      expect(T.talkOf([a, ...rest, b], 0)).not.toContain(line);
    }
    expect(T.besideOf(7)).toEqual([6]); // the end of one street is not beside the start of the next
  });
  it('says nothing too long for its balloon on a phone', () => {
    const said = [...Object.values(T.HOMES).flatMap((h) => h.lines), ...T.PAIRS.map((p) => p[2]), ...Object.values(T.PLACES).flat(), ...T.SOON, ...T.FLY, ...T.AFTER, ...T.PURR];
    for (const s of said) expect(s.length, s).toBeLessThanOrEqual(23);
  });
});
