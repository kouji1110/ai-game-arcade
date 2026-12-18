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
export const SCHEDULE_AHEAD: number;
export const SCHEDULE_GAP: number;
export interface OnajiDay { day: string; year: number; slugs: string[] }
export function hideSelf(line: string, person: { name: string; short: string }): string;
export function fromEntry(data: OnajiData, entry: OnajiDay | undefined): OnajiCandidate | null;
export function extendSchedule(schedule: OnajiDay[], data: OnajiData, today: string, ahead?: number): OnajiDay[];
export function hash32(n: number): number;
export function dayNumber(ymd: string): number;
export function bestFour(data: OnajiData, year: number, gap?: number): OnajiCandidate['set'] | null;
export function candidates(data: OnajiData, gap?: number): OnajiCandidate[];
export function cycleOrder(n: number, c: number, memo?: Map<number, number[]>): number[];
export function dayIndex(n: number, ymd: string): number;
export function makePuzzle(data: OnajiData, cand: OnajiCandidate, seed: number): OnajiPuzzle;
export function dailyPuzzle(data: OnajiData, ymd: string, schedule?: OnajiDay[]): OnajiPuzzle | null;
export function practicePuzzle(data: OnajiData, seed: number): OnajiPuzzle | null;
export function countRight(puzzle: OnajiPuzzle, guess: number[]): number;
export interface OnajiCrossing { from: string; to: string; year: number; age: number; same: boolean }
export function findCrossings(data: OnajiData, puzzle: OnajiPuzzle, max?: number): OnajiCrossing[];
