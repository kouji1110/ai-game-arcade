import type { Ev, Game, Knot, Line, Mind } from './logic.js';
export interface Voice { me: string; [key: string]: string | string[] | ((s: string) => string) }
export interface Place { id: string; NAMES: string[]; WHO: string[]; TICS: string[][]; CLUES: Record<string, string[]>; VOICE: Record<number, Voice>; minds?: Mind[]; san: (x: number) => string; ui: Record<string, unknown>; mind: Record<string, unknown>; why: Record<string, unknown> }
export const PLACES: Record<string, Place>;
export function say(g: Game, l: Line): string;
export function thought(g: Game, l: Line): string;
export function gist(g: Game, l: Line): string;
export function pushText(g: Game, l: Line): string;
export function murmurs(g: Game, l: Line): { i: number; state: string; text: string }[];
export function reasonText(g: Game, e: Ev | Knot, x: number, self?: number): string;
export function heardOf(g: Game): Record<string, number[]>;
