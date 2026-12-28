export const KEY: string;
export const TURN: string;
export interface Trial { no: number; did: boolean; vote: 'yuzai' | 'muzai' | null; salt: number; eyes: boolean[] | null }
export function toCode(trial: { no: number; did: boolean; vote?: 'yuzai' | 'muzai' | null; salt: number; eyes?: boolean[] | null }): string;
export function fromHash(hash: string, count: number): Trial | { turn: true } | null;
export function heard(vote: 'yuzai' | 'muzai', did: boolean, sentence: string): { head: string; tail: string };
export function looked(eyes: boolean[], vote: 'yuzai' | 'muzai'): string;
