import { describe, expect, it } from 'vitest';
import '../public/play/daiya/shogi.js';

type Piece = { k: string; me: boolean };
const S = (globalThis as unknown as { DaiyaShogi: { STEPS: (number[] | null)[]; FACES: string[][]; BOUGHT: number; after(day: number): { b: Record<string, Piece>; hand: { red: string[]; blue: string[] } }; scene(day: number, move: string): string } }).DaiyaShogi;

describe('the two drivers of ダイヤ and the board of the station master', () => {
  it('stands as the twenty mornings say: forty pieces, one pawn more for red after the fifteenth', () => {
    for (let day = 0; day < S.STEPS.length; day++) {
      const { b, hand } = S.after(day);
      expect(Object.keys(b).length + hand.red.length + hand.blue.length).toBe(40);
    }
    const late = S.after(14);
    expect([late.hand.red.length, late.hand.blue.length]).toEqual([3, 2]);
    expect(late.b['34']).toEqual({ k: '飛', me: true });
    expect(S.after(19).b['84']).toEqual({ k: '飛', me: false });
  });

  it('shows no board before he has bought one, and a cat on it on two mornings', () => {
    expect(S.FACES).toHaveLength(S.STEPS.length);
    expect(S.scene(S.BOUGHT - 1, 'x')).not.toContain('class="ban"');
    expect(S.scene(S.BOUGHT, 'x')).toContain('class="ban"');
    expect([12, 13, 14].map((d) => S.scene(d, 'x').includes('neko'))).toEqual([true, true, false]);
  });
});
