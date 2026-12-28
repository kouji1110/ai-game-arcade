/**
 * 「同い年」 (/lives/onaidoshi/<age>/): what people of one age were doing that year. The sentences are the lives' own
 * (src/data/onaidoshi.json, best first; tests/onaidoshi.test.ts finds each of them in its life). What friends send each other
 * is in onaidoshi-letter.ts, which the browser loads without the sentences.
 */
import picks from '../data/onaidoshi.json';

export interface Pick {
  slug: string;
  text: string;
}
export const PICKS = picks as unknown as Readonly<Record<string, readonly (readonly [slug: string, text: string])[]>>;
export const AGES: readonly number[] = Object.keys(PICKS).map(Number).toSorted((a, b) => a - b);
export const picksAt = (age: number): Pick[] => (PICKS[String(age)] ?? []).map(([slug, text]) => ({ slug, text }));
