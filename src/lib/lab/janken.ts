/** 「10人でじゃんけん、1回で決まる？」: how often a throw of n people is a draw, and how long one winner takes. */
import type { Rnd } from './rng';

/** 0 グー, 1 チョキ, 2 パー: each beats the next one round. */
export type Hand = 0 | 1 | 2;
export const NAMES = ['グー', 'チョキ', 'パー'] as const;
export const MOST = 20;

export const throwHands = (rnd: Rnd, n: number): Hand[] => Array.from({ length: n }, () => Math.floor(rnd() * 3) as Hand);
/** The hand that wins, or null for a draw (all three kinds there, or only one). */
export function winning(hands: readonly Hand[]): Hand | null {
  const there = ([0, 1, 2] as const).filter((h) => hands.includes(h));
  if (there.length !== 2) return null;
  const [a, b] = there as [Hand, Hand];
  return (a + 1) % 3 === b ? a : b;
}
/** Draws among `times` throws of n people, really thrown. */
export function countDraws(rnd: Rnd, n: number, times: number): number {
  let draws = 0;
  for (let i = 0; i < times; i++) if (winning(throwHands(rnd, n)) === null) draws++;
  return draws;
}

const choose = (n: number, k: number): number => {
  let ways = 1;
  for (let i = 1; i <= k; i++) ways = (ways * (n - i + 1)) / i;
  return ways;
};
/** The exact share of draws: one of the three pairs of kinds, without the two throws where only one of the pair is there. */
export const drawShare = (n: number): number => 1 - (3 * (2 ** n - 2)) / 3 ** n;

/** Throws on average until one of n is left, the winners going on each time. */
export function untilOne(n: number): number {
  const e = [0, 0];
  for (let m = 2; m <= n; m++) {
    let sum = 1;
    for (let k = 1; k < m; k++) sum += ((3 * choose(m, k)) / 3 ** m) * e[k]!;
    e[m] = sum / (1 - drawShare(m));
  }
  return e[n]!;
}
/** Two halves each find one winner, and the two throw it out. All throws counted, one after the other. */
export const inTwoGroups = (n: number): number => untilOne(Math.floor(n / 2)) + untilOne(Math.ceil(n / 2)) + untilOne(2);
/**
 * Everybody shows グー or パー and the smaller side goes on; all alike or half and half is thrown again.
 * The last two play ordinary じゃんけん.
 */
export function fewerWins(n: number): number {
  const e = [0, 0, untilOne(2)];
  for (let m = 3; m <= n; m++) {
    let sum = 1;
    let decided = 0;
    for (let k = 1; 2 * k < m; k++) {
      const p = (2 * choose(m, k)) / 2 ** m;
      decided += p;
      sum += p * e[k]!;
    }
    e[m] = sum / decided;
  }
  return e[n]!;
}

/** The three hands as shapes, fingers up, the wrist at y = 30 (for SVG). Outlined by drawing the shapes twice. */
const finger = (x: number, y: number, w: number, h: number, turn = 0, cx = 0, cy = 0) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${w < h ? w / 2 : h / 2}"${turn ? ` transform="rotate(${turn} ${cx} ${cy})"` : ''}/>`;
const palm = '<rect x="-21" y="-8" width="42" height="42" rx="15"/>';
export const SHAPES: readonly { body: string; lines: string }[] = [
  { body: `${palm}${finger(-23, -22, 12.5, 28)}${finger(-11.5, -25, 12.5, 30)}${finger(0, -24, 12.5, 30)}${finger(11.5, -19, 12, 26)}`, lines: '<path d="M-11 -13V1M1 -13V1M12 -11V1M-21 8Q-6 1 9 9q4 4-2 8q-6 2-14 0"/>' },
  { body: `${palm}${finger(-17, -52, 13.5, 56, -15, -10, 0)}${finger(0, -52, 13.5, 56, 13, 7, 0)}${finger(9, -10, 13, 24)}${finger(-23, -4, 12, 22)}`, lines: '<path d="M10 0V10M-19 14Q-6 5 8 12q4 4-2 8q-6 2-13 0"/>' },
  { body: `${palm}${finger(-22, -44, 11, 52, -10, -16, 6)}${finger(-10.5, -52, 11, 58, -3, -5, 6)}${finger(1, -51, 11, 58, 4, 6, 6)}${finger(12, -40, 10.5, 48, 12, 17, 6)}${finger(-36, 2, 32, 13.5, 36, -14, 12)}`, lines: '<path d="M-12 8q14 6 12 22"/>' },
];
