export const KEY: string;
export const TURN: string;
export interface Trial { no: number; did: boolean; vote: 'yuzai' | 'muzai' | null; salt: number }
export function toCode(trial: { no: number; did: boolean; vote?: 'yuzai' | 'muzai' | null; salt: number }): string;
export function fromHash(hash: string, count: number): Trial | { turn: true } | null;
export function heard(vote: 'yuzai' | 'muzai', did: boolean, sentence: string): { head: string; tail: string };
