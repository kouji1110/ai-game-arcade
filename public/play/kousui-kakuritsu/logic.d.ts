export interface Obs {
  id: string;
  s: number;
}
export interface Day {
  obs: Obs[];
  rained: boolean;
  chance: number;
}
export const PRIOR: number;
export const RAIN_IF_FRONT: number;
export const RAIN_IF_CLEAR: number;
export const SIGNS_PER_DAY: number;
export const SIGNS: { id: string; name: string; states: { text: string; f: number; n: number }[] }[];
export const DAILY_DAYS: number;
export const FREE_DAYS: number;
export function mulberry32(a: number): () => number;
export function hashStr(s: string): number;
export function trueChance(obs: Obs[]): number;
export function steps(obs: Obs[]): number[];
export const EASY_SIGNS: number[];
export function easier(day: Day, n: number): Day;
export function makeDay(rng: () => number): Day;
export function makeRound(seed: number, n: number): Day[];
export function dailyRound(ymd: string): Day[];
export function dayScore(p: number, rained: boolean): number;
export function signed(n: number): string;
export function minus(n: number): string;
export function fromOldScore(total: number, n: number): number;
export function snap(p: unknown): number;
export function effectWord(id: string, s: number): { word: string; dir: number };
/** しるしのカードに付ける言葉（5文字まで）。 */
export function effectTag(id: string, s: number): { word: string; dir: number };
export function signText(id: string, s: number): { name: string; text: string };
export function cleanHist(raw: unknown): Record<string, [number, number]>;
export function addHist(hist: unknown, p: number, rained: boolean): Record<string, [number, number]>;
export function histRows(hist: unknown): { p: number; n: number; wet: number; rate: number }[];
export function expectedScore(p: number, c: number): number;
export interface Review {
  mine: number;
  calc: number;
  luck: number;
  read: number;
  miss: { i: number; p: number; calc: number } | null;
}
export function review(ps: number[], days: { chance: number; rained: boolean }[]): Review;
export function reviewWord(ps: number[], r: Review): string;
export type Notes = Record<string, [number, number, string]>;
export const NOTE_KEEP: number;
export function cleanNotes(raw: unknown): Notes;
export function addNotes(notes: unknown, obs: Obs[], rained: boolean): Notes;
export function noteRows(notes: unknown): { id: string; s: number; name: string; text: string; n: number; wet: number; last: string }[];
