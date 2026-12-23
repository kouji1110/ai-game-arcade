export interface Ev { k: string; id: number; day: number; s?: number; x?: number; y?: number; t?: boolean; how?: 'one' | 'trio' | 'pair'; set?: number[]; res?: { x: number; t: boolean }[]; first?: boolean; soft?: number }
export interface Line { s: number; act: string; x?: number | null; y?: number | null; r?: number | null; res?: { x: number; t: boolean }[]; e?: number; day: number; tic?: number; lie: boolean; v: number; th: { top: number; p: number; why: string; pal: number | null }; mood: number[] }
export interface Game { seed: number; place: string; rnd: () => number; roles: string[]; alive: boolean[]; day: number; ev: Ev[]; log: Line[]; sniffed: { x: number; t: boolean }[]; watched: { x: number; saved: boolean }[]; over: 'people' | 'tanuki' | null; how: string[] }
export const N: 7;
export const YOU: 0;
export const WORLDS: { a: number; b: number; s: number; g: number }[];
export function weight(e: Partial<Ev>, w: { a: number; b: number; s: number; g: number }): number;
export interface Mind { talk: number; vote: number; loud: number; bias: number }
export interface Setup { seed?: number; want?: string; place?: string; minds?: Mind[] }
export function newGame(o?: Setup): Game;
export function firstNight(g: Game, you?: number | null): unknown;
export function belief(g: Game, i: number, as?: 'self' | 'mask' | 'crowd', skip?: number): number[];
export function face(g: Game, i: number): number[];
export function reasons(g: Game, i: number, x: number, sign: 1 | -1, o?: { as?: string; min?: number; max?: number }): Ev[];
export function add(g: Game, e: Partial<Ev>): Ev;
export function youSuspect(g: Game, x: number, r: number | null): Line[];
export function autoplay(o?: Setup): Game;
