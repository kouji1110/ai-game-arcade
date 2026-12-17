export interface OnajiPerson { slug: string; name: string; short: string; born: number; bornPlace: string; country: string; hue: number; years: { age: number; events: string[] }[] }
export interface OnajiData { people: OnajiPerson[] }
export interface OnajiCandidate { year: number; set: { person: OnajiPerson; age: number; events: string[] }[] }
export interface OnajiPuzzle {
  year: number;
  people: { slug: string; name: string; short: string; born: number; bornPlace: string; country: string; hue: number; age: number; lines: string[] }[];
  entries: { answer: number; lines: string[] }[];
}
export const GAP: number;
export const NO_REPEAT_DAYS: number;
export function hash32(n: number): number;
export function dayNumber(ymd: string): number;
export function bestFour(data: OnajiData, year: number): OnajiCandidate['set'] | null;
export function candidates(data: OnajiData): OnajiCandidate[];
export function cycleOrder(n: number, c: number, memo?: Map<number, number[]>): number[];
export function dayIndex(n: number, ymd: string): number;
export function makePuzzle(data: OnajiData, cand: OnajiCandidate, seed: number): OnajiPuzzle;
export function dailyPuzzle(data: OnajiData, ymd: string): OnajiPuzzle | null;
export function practicePuzzle(data: OnajiData, seed: number): OnajiPuzzle | null;
export function countRight(puzzle: OnajiPuzzle, guess: number[]): number;
