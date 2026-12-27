export interface Person {
  at: number;
  name: string;
  wet: string[];
  vain: string[];
  art: string;
}
export const PEOPLE: Person[];
export function carries(person: Person, p: number): boolean;
export function umbrellas(p: number): number;
export function speaker(p: number, rained: boolean): Person | null;
export function voiceOf(p: number, rained: boolean, nth?: number): string;
export function tally(ps: number[], days: { rained: boolean }[]): { name: string; wet: number; vain: number }[];
export function tallyWord(list: { wet: number; vain: number }[]): string;
export function personSvg(i: number): string;
export function crowdSvg(): string;
