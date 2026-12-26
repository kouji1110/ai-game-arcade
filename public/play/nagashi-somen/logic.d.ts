export interface SomenNode {
  id: number;
  kind: 's' | 'j' | 'm' | 'b';
  layer: number;
  x: number;
  l: number;
  r: number;
  j?: number;
  order?: number;
}
export interface SomenPuzzle {
  seed: number;
  level: number;
  n: number;
  nodes: SomenNode[];
  junctions: number;
  start: number[];
  solution: number[];
  nSolutions: number;
  /** ピンクの1本: ほしがるお椀のノード番号と、本数だけの答えの数 */
  pink?: number;
  nCounts?: number;
}
export function mulberry32(a: number): () => number;
export function hash32(n: number): number;
export const SETTINGS: string[];
export const MAX_JUNCTIONS: number;
export const MAX_COLS: number;
export const DAILY_LEVELS: number[];
export function params(level: number): { J: number; B: number; N: number[]; mNodes: number; merges: number; maxSolutions: number };
export function split(n: number, setting: number): [number, number];
export function flow(p: SomenPuzzle, settings: number[]): { inflow: number[]; out: [number, number][] };
export function bowls(p: SomenPuzzle): SomenNode[];
export function bowlCounts(p: SomenPuzzle, settings: number[]): number[];
export function isSolved(p: SomenPuzzle, settings: number[]): boolean;
export function countSolutions(p: SomenPuzzle, cap?: number, each?: (settings: number[]) => void): number;
export function findSolution(p: SomenPuzzle): number[] | null;
export function generate(seed: number, level: number, opts?: { legacy?: boolean; effort?: boolean }): SomenPuzzle;
export function firstPuzzle(): SomenPuzzle;
export function minMoves(p: SomenPuzzle, start?: number[]): { presses: number; changed: number };
export function effortFloor(level: number): { presses: number; changed: number } | null;
export const LEGACY_UNTIL: number;
export const EFFORT_FROM: number;
export function dailyBase(ymd: string): number;
export const BANDS: [number, number][];
export function dailyPuzzle(ymd: string, i: number): SomenPuzzle;
export function endlessPuzzle(base: number, level: number, n?: number): SomenPuzzle;
export function pinkPath(p: SomenPuzzle, settings: number[]): number[];
export function isSolvedPink(p: SomenPuzzle, settings: number[]): boolean;
export function pinkParams(level: number): { J: number; B: number; mNodes: number; merges: number; floor: number; most: number; cross: number; N: number[] };
export function pinkPuzzle(base: number, level: number, n?: number): SomenPuzzle;
export function firstPinkPuzzle(): SomenPuzzle;
