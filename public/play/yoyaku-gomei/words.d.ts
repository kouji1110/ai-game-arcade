import type { Ev, Game, Line } from './logic.js';
export const NAMES: string[];
export const TICS: string[][];
export function say(g: Game, l: Line): string;
export function thought(g: Game, l: Line): string;
export function reasonText(g: Game, e: Ev, x: number): string;
