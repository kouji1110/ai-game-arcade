export interface NekoPuzzle {
  seed: number;
  level: number;
  n: number;
  regions: number[];
  solution: number[];
  tier: number;
}
export function mulberry32(a: number): () => number;
export function hash32(n: number): number;
export function params(level: number): { n: number; min: number; max: number };
export const MAX_LEVEL_TABLE: number;
export function countSolutions(p: { n: number; regions: number[] }, cap?: number): number;
export function otherSolution(p: { n: number; regions: number[] }, sol: number[]): number[] | null;
export function isSolved(p: { n: number; regions: number[] }, cats: number[]): boolean;
export function conflicts(p: { n: number; regions: number[] }, cats: number[]): Set<number>;
export function logicSolve(p: { n: number; regions: number[] }, maxTier?: number): { solved: boolean; tier: number };
export function generate(seed: number, level: number): NekoPuzzle | null;
export const DAILY_LEVELS: number[];
export const DAILY_LEVELS_FROM: string;
export function dailyLevels(ymd: string): number[];
export function dailyBase(ymd: string): number;
export function dailyPuzzle(ymd: string, i: number): NekoPuzzle;
export function endlessPuzzle(base: number, level: number, k?: number): NekoPuzzle;
export function nextStep(
  p: { n: number; regions: number[] },
  marks: number[],
): { cell: number; put: 'cat' | 'mark'; area: number[]; why: string } | null;
