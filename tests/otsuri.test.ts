import { beforeAll, describe, expect, it } from 'vitest';

interface Puzzle { price: number; wallet: number[]; tray: number; best: number }
interface Result { valid: boolean; coinsLeft: number }
interface Logic {
  generate(level: number, seed: string): Puzzle;
  evaluate(p: Puzzle, pay: number[]): Result;
  lazyPay(wallet: number[], price: number): number[];
  smallFirstPay(wallet: number[], price: number, tray: number): number[];
  improve(p: Puzzle, pay: number[]): { add: number[]; drop: number[]; e: Result } | null;
  dailyLevels(ymd: string): number[];
}
let L: Logic;
beforeAll(async () => {
  // @ts-expect-error: a game script without types
  await import('../public/play/otsuri/logic.js');
  L = (globalThis as unknown as { OtsuriLogic: Logic }).OtsuriLogic;
});

describe('おつりぴったり', () => {
  it('always has one change to suggest that can be paid and leaves fewer coins, and none for the best', () => {
    for (let level = 1; level <= 12; level++) {
      for (let k = 0; k < 6; k++) {
        const p = L.generate(level, `t${k}`);
        for (const pay of [L.lazyPay(p.wallet, p.price), L.smallFirstPay(p.wallet, p.price, p.tray)]) {
          const mine = L.evaluate(p, pay);
          const tip = L.improve(p, pay);
          if (mine.coinsLeft === p.best) {
            expect(tip).toBeNull();
            continue;
          }
          const better = L.evaluate(p, pay.map((c, i) => c + tip!.add[i]! - tip!.drop[i]!));
          expect(better.valid).toBe(true);
          expect(better.coinsLeft).toBeLessThan(mine.coinsLeft);
          expect(tip!.e.coinsLeft).toBe(better.coinsLeft);
        }
      }
    }
  });

  it('climbs gently from one daily puzzle to the next, and leaves the days before as they were', () => {
    expect(L.dailyLevels('2026-12-24')).toEqual([1, 3, 5, 6, 10]);
    for (let d = 1; d <= 28; d++) {
      const levels = L.dailyLevels(`2027-02-${String(d).padStart(2, '0')}`);
      levels.slice(1).forEach((lv, i) => {
        expect(lv).toBeGreaterThan(levels[i]!);
        expect(lv - levels[i]!).toBeLessThanOrEqual(4);
      });
    }
  });
});
