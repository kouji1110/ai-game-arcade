export interface Wake {
  words: string[];
  /** The cats that are the reason. */
  from: number[];
}
export function wakeOf(n: number, marks: number[], area: number[], cell: number, suns: { name: string; view: number[] }[]): Wake | null;
export function onlyHere(wake: Wake | null): string;
