import type { Ev, Game, Line, Mind } from './logic.js';
export interface Voice { [key: string]: string[] | ((s: string) => string) }
export interface Place { id: string; NAMES: string[]; WHO: string[]; TICS: string[][]; VOICE: Record<number, Voice>; minds?: Mind[]; ui: Record<string, unknown>; mind: Record<string, unknown>; why: Record<string, unknown> }
export const PLACES: Record<string, Place>;
export function say(g: Game, l: Line): string;
export function thought(g: Game, l: Line): string;
export function gist(g: Game, l: Line): string;
export function reasonText(g: Game, e: Ev, x: number): string;
