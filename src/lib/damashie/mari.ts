/**
 * 「まりは、どこへ落ちる？」: まりは真下へ落ちる。中のしまだけが横へ流れる。まりの場所（mariAt）は、つまみのことを何も知らない。
 */
export const MARI = { x: 690, top: 90, bottom: 660, r: 66, fall: 2.2, rest: 0.25, stripe: 44 } as const;
/** Where the middle of the ball is at t seconds; null while the next one is still to come. */
export function mariAt(t: number): readonly [number, number] | null {
  const lap = MARI.fall + MARI.rest;
  const u = (((t % lap) + lap) % lap) / MARI.fall;
  return u <= 1 ? [MARI.x, MARI.top + (MARI.bottom - MARI.top) * u] : null;
}
/** How far the stripes inside have run to the right. `k` 1 = they stand still in the ball. */
export const stripesAt = (k: number, t: number): number => (1 - k) * t * 150;
