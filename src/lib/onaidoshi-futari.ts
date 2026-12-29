/**
 * 「2人の年」 (/lives/onaidoshi/futari/): two ages at once. Where one life has a sentence at both, it is the same person twice,
 * and the years between lie between the two; else two people stand side by side. Names and ages travel in the link only.
 */
import { cut } from './kakushigoto';
import { FIRST_AGE, LAST_AGE } from './onaidoshi-letter';

export const NAME_MOST = 8;
export interface Side {
  name: string;
  age: number;
}
export interface Two {
  a: Side;
  b: Side;
  /** Which of the pairs. */
  at: number;
}
type Picks = Readonly<Record<string, readonly (readonly [slug: string, text: string])[]>>;
export interface Pair {
  a: readonly [slug: string, text: string];
  b: readonly [slug: string, text: string];
  same: boolean;
}

/** The same person first, then others side by side: never one sentence twice. */
export function pairsOf(picks: Picks, a: number, b: number): Pair[] {
  const [left, right] = [picks[String(a)] ?? [], picks[String(b)] ?? []];
  const all = left.flatMap((x) => right.filter((y) => x[1] !== y[1]).map((y) => ({ a: x, b: y, same: x[0] === y[0] && a !== b })));
  return [...all.filter((p) => p.same), ...all.filter((p) => !p.same).slice(0, 4)];
}

const isAge = (v: unknown): v is number => Number.isInteger(v) && (v as number) >= FIRST_AGE && (v as number) <= LAST_AGE;
export const nameOf = (raw: unknown, other: string): string => {
  const name = cut(raw, NAME_MOST);
  return !name || /https?:|www\.|:\/\//i.test(name) ? other : name;
};

export function futariHash({ a, b, at }: Two): string {
  const text = JSON.stringify([a.name, a.age, b.name, b.age, at]);
  return `#2=${btoa(String.fromCharCode(...new TextEncoder().encode(text))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')}`;
}
/** Anyone can write a link: names are cut, ages checked. */
export function readFutari(hash: string): Two | undefined {
  const code = /^#2=([\w-]{8,300})$/.exec(hash)?.[1];
  if (!code) return undefined;
  try {
    const raw: unknown = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(atob(code.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0))));
    if (!Array.isArray(raw) || !isAge(raw[1]) || !isAge(raw[3]) || !Number.isInteger(raw[4]) || raw[4] < 0) return undefined;
    return { a: { name: nameOf(raw[0], 'わたし'), age: raw[1] }, b: { name: nameOf(raw[2], 'あなた'), age: raw[3] }, at: raw[4] };
  } catch {
    return undefined;
  }
}
export const futariWords = ({ a, b }: Two): string => `${a.age}歳の${a.name}と、${b.age}歳の${b.name}。物語の中だと、こういう2人でした。`;
