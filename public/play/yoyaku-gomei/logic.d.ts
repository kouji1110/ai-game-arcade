export interface Ev { k: string; id: number; day: number; s?: number; x?: number; y?: number; t?: boolean; how?: 'one' | 'trio' | 'pair'; set?: number[]; res?: { x: number; t: boolean }[]; first?: boolean; soft?: number }
/** つじつま（knots.js）。id は 'miss:3' のような名前 */
export interface Knot { id: string; kind: string; x: number; y?: number; of?: number; t?: boolean; sign: 1 | -1; ids: number[]; day: number }
/** 一言で、だれの見こみがどう動いたか */
export interface Shift { i: number; from: number; to: number; state: 'hit' | 'knew' | 'calm' }
export interface Line { s: number; act: string; x?: number | null; y?: number | null; r?: number | string | null; res?: { x: number; t: boolean }[]; push?: Shift[]; e?: number; day: number; tic?: number; lie: boolean; v: number; k?: number; th: { top: number; p: number; why: string; pal: number | null }; mood: number[] }
export interface Game { seed: number; place: string; rnd: () => number; roles: string[]; alive: boolean[]; day: number; ev: Ev[]; log: Line[]; knots: Map<string, Knot>; told: Map<string, { by: number; day: number }>; got: Set<string>[]; used: Record<string, number[]>; sniffed: { x: number; t: boolean }[]; watched: { x: number; saved: boolean }[]; over: 'people' | 'tanuki' | null; how: string[] }
export const N: 7;
export const YOU: 0;
export const TUNE: Record<string, unknown>;
export const WORLDS: { a: number; b: number; s: number; g: number }[];
export function weight(e: Partial<Ev>, w: { a: number; b: number; s: number; g: number }): number;
export interface Mind { talk: number; vote: number; loud: number; bias: number }
export interface Setup { seed?: number; want?: string; place?: string; minds?: Mind[]; heard?: Record<string, number[]> }
export const MINDS: Mind[];
export function newGame(o?: Setup): Game;
export function firstNight(g: Game, you?: number | null): unknown;
export function belief(g: Game, i: number, as?: 'self' | 'mask' | 'crowd'): number[];
export function face(g: Game, i: number): number[];
export function reasons(g: Game, i: number, x: number, sign: 1 | -1, o?: { as?: string; min?: number; max?: number }): (Ev | Knot)[];
export function add(g: Game, e: Partial<Ev>): Ev;
export function bathe(g: Game, x: number, votes: Record<number, number>): boolean;
export function claimNose(g: Game, i: number, res: { x: number; t: boolean }[]): Line;
export function rest(g: Game): Line[];
export function clue(g: Game): Ev | null;
export function order(g: Game): number[];
export function speak(g: Game, i: number): Line;
export function youSuspect(g: Game, x: number, r: number | string | null): Line[];
export function youTrust(g: Game, x: number, r: number | string | null): Line[];
export function youClaim(g: Game, res: { x: number; t: boolean }[]): Line[];
export function youWatch(g: Game): Line[];
export function vote(g: Game, yours: number | null): { votes: Record<number, number>; turns: Line[]; n: Record<number, number>; top: number[] };
export function night(g: Game, you?: number | null): { taken: number | null; saved: boolean };
export function sniffTarget(g: Game, i: number): number;
export function watchTarget(g: Game, i: number): number;
export function autoplay(o?: Setup): Game;
