/** 「干した大根は何kg？」 (/lab/daikon/): a hundred kilos, 99 of them water, and what is left when the water is 98%. */
export const WHOLE = 100;
/** What is not water: it never changes. */
export const DRY = 1;
export const GOAL = 0.98;

/** The share of water in something with `water` kilos of it. */
export const share = (water: number): number => water / (water + DRY);
/** What all of it weighs when `p` of it is water. */
export const weight = (p: number): number => DRY / (1 - p);
/** One kilo of water after another, until the share is `goal` or less. */
export function hang(goal = GOAL): { weight: number; share: number }[] {
  const days = [];
  for (let water = WHOLE - DRY; ; water--) {
    days.push({ weight: water + DRY, share: share(water) });
    if (share(water) <= goal + 1e-12) return days;
  }
}
