export const FIRST: string;
export function ymdNow(now?: number): string;
export function todayOf(ymd?: string): { on: string; md: string; place: string; seed: number };
export function streakOf(days: string[], today: string): number;
export function markDay(ymd: string): number;
export function streakLine(n: number): string;
export interface Result { md: string; place: string; people: boolean; days: string; votes: boolean[]; peak: number; streak: number }
export function resultOf(r: Result): string;
export function cardOf(r: Result, line: string, own: number[], colors: string[]): string;
