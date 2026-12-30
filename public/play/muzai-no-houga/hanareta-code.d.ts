export const KEY: string;
export const TURN: string;
export interface Trial { no: number; did: boolean; vote: 'yuzai' | 'muzai' | null; salt: number; eyes: boolean[] | null; say: number }
export function toCode(trial: { no: number; did: boolean; vote?: 'yuzai' | 'muzai' | null; salt: number; eyes?: boolean[] | null; say?: number }): string;
export function fromHash(hash: string, count: number): Trial | { turn: true } | null;
export function heard(vote: 'yuzai' | 'muzai', did: boolean, sentence: string): { head: string; tail: string };
export function looked(eyes: boolean[], vote: 'yuzai' | 'muzai'): string;
export function message(crime: string, said: string): string;
export function excuseIn(pasted: string): string;
export const REMARKS: Record<'yuzai-true' | 'yuzai-false' | 'muzai-true' | 'muzai-false', string[]>;
