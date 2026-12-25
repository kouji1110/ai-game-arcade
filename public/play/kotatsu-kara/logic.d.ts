export interface Round { kind: 'need' | 'bell' | 'otoshi' | 'last'; id?: string; limit: number; cat: number; rings?: number; real?: boolean; comes?: number; feint?: number }
export interface Lift { p: number; t: number }
export interface Plan { go: number | null; moves: number[]; flee?: number }
export const TOGETHER: number;
export const STOP: number;
export const RIVALS: string[];
export const TELL: { bell: number; otoshi: number };
export const CHORES: string[];
export const ERRANDS: Record<string, { say: string; ask: string; limit: number; none: string; gift?: number; back?: string }>;
export function shuffle<T>(list: T[], rng: () => number): T[];
export function makeNight(rng: () => number, people: number, self?: number): Round[];
export function settle(round: Round, lifts: Lift[], people: number): { delta: number[]; out: number[]; how: string };
export function stakes(round: Round, heard?: boolean, t?: number): [string, number, string][];
export function stay(t: number): number;
export function plan(who: string, round: Round, went: number, rng: () => number): Plan;
export function ranking(score: number[]): number[];
export const TIP: number;
export function tipAt(round: Round, t: number): number;
