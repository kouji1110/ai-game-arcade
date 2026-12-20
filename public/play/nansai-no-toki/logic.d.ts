export interface NansaiPerson { slug: string; name: string; short: string; born: number; bornPlace: string; country: string; hue: number; years: { age: number; events: string[] }[] }
export interface NansaiData { people: NansaiPerson[] }
export interface NansaiDay { day: string; slug: string; ages: number[] }
export interface NansaiPuzzle {
  person: { slug: string; name: string; short: string; born: number; bornPlace: string; country: string; hue: number; last: number };
  rounds: { age: number; year: number; lines: string[] }[];
}
export const ROUNDS: number;
export const MIN_YEARS: number;
export const MIN_CHARS: number;
export const NO_REPEAT_DAYS: number;
export const SCHEDULE_AHEAD: number;
export const PER_YEAR: number;
export function hash32(n: number): number;
export function dayNumber(ymd: string): number;
export function usableYears(person: NansaiPerson): NansaiPerson['years'];
export function usablePeople(data: NansaiData): NansaiPerson[];
export function pickAges(person: NansaiPerson, seed: number, n?: number): number[] | null;
export function lastAge(person: NansaiPerson): number;
export function makePuzzle(data: NansaiData, slug: string, ages: number[], seed: number): NansaiPuzzle | null;
export function scoreOf(guess: number, age: number): number;
export function markOf(guess: number, age: number): string;
export function totalOf(puzzle: NansaiPuzzle, guesses: (number | null)[]): number;
export function extendSchedule(schedule: NansaiDay[], data: NansaiData, today: string, ahead?: number): NansaiDay[];
export function dailyPuzzle(data: NansaiData, ymd: string, schedule?: NansaiDay[]): NansaiPuzzle | null;
export function practicePuzzle(data: NansaiData, seed: number, skip?: string): NansaiPuzzle | null;
export function shareText(puzzle: NansaiPuzzle, guesses: (number | null)[], label: string): string;
