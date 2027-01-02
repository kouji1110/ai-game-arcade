export interface SunPuzzle {
  n: number;
  shift: number;
  level: number;
  hard: number;
  /** The light: n + shift squares wide. */
  strip: number[];
  /** The board in the morning and in the evening. */
  views: number[][];
  regions: number[];
  solution: number[];
}
export function viewsOf(n: number, s: number, strip: number[], turns?: number): number[][];
export function whenNames(p: { views: number[][] }): string[];
export function isNoon(level: number): boolean;
export function countAnswers(n: number, views: number[][], cap?: number, found?: number[][] | null): number;
export function stepOf(p: SunPuzzle, marks: number[]): { cell: number; put: 'cat' | 'mark'; area: number[]; when: number; tier: number; why: string } | null;
export function thinkThrough(p: SunPuzzle): { solved: boolean; hard: number; sun: number };
export const SUN_LEVELS: { n: number; s: number; hard: [number, number]; noon?: boolean }[];
export function sunPuzzle(seed: number, level: number): SunPuzzle;
export const SUN_FROM: string;
export const SUN_ALL_FROM: string;
export const NOON_FROM: string;
export function sunLevelOf(ymd: string, i: number): number;
export function dailySun(ymd: string, i?: number): SunPuzzle;
export const SUN_FIRST: SunPuzzle;
