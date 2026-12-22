export interface Clue {
  before: string;
  after: string;
  x: number;
  y: number;
  kind: 'cross' | 'under' | 'round' | 'faint' | 'clear' | 'on' | 'stepped';
}
export interface YukiPuzzle {
  seed: number;
  level: number;
  order: string[];
  cards: string[];
  clues: Clue[];
  walkers: Record<string, { path: [number, number][]; at: number[] }>;
  man: [number, number] | null;
  porch: number | null;
  glove: { x: number; y: number; turn: number } | null;
}
export const W: number;
export const H: number;
export const SNOWMAN_R: number;
export const MAX_LEVEL: number;
export const DAILY_LEVELS: number[];
export const BACK_FROM: string;
export const GLOVE_FROM: string;
export const HOMERS: string[];
export function dailyLevels(ymd: string): number[];
export function kindOf(id: string): string;
export function params(level: number): { trails: number; snow: boolean; man: boolean; back: boolean; glove: boolean; items: number };
export function generate(seed: number, level: number): YukiPuzzle;
export function broken(p: YukiPuzzle, order: string[]): Clue[];
export function countOrders(p: YukiPuzzle, cap?: number): number;
export function hintFor(p: YukiPuzzle, placed: string[]): Clue | null;
export function steps(length: number, at: number[], stride: number): { s: number; pin: boolean }[];
export function along(path: [number, number][], s: number): { x: number; y: number; turn: number };
export function lengthOf(path: [number, number][]): number;
export function dailyPuzzle(ymd: string, i: number): YukiPuzzle;
export function endlessPuzzle(base: number, level: number, k?: number): YukiPuzzle;
