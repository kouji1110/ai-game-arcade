export interface Person {
  at: number;
  name: string;
  wet: string[];
  vain: string[];
  art: string;
}
export const PEOPLE: Person[];
export function carries(person: Person, p: number, doubt?: boolean): boolean;
export function umbrellas(p: number, doubt?: boolean): number;
export function speaker(p: number, rained: boolean): Person | null;
export function voiceOf(p: number, rained: boolean, nth?: number, doubt?: boolean): string;
export const DOUBTER: Person;
export function doubts(ps: number[], days: { rained: boolean }[]): boolean;
export function turnOf(was: boolean, is: boolean): string;
export function tally(ps: number[], days: { rained: boolean }[]): { name: string; wet: number; vain: number }[];
export function tallyWord(list: { wet: number; vain: number }[]): string;
export function personSvg(i: number): string;
export function crowdSvg(): string;
