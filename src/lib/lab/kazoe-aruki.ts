/**
 * クラスカルの数え歩き (the Kruskal count). A pack is laid out face up in one row; from a card one steps as many
 * cards on as the number on it, again and again, until the next step would leave the row. Two who start at
 * different cards very often stop on the same one: once they have stood on one card they walk together.
 * A card is 0..51 (rank = card % 13, suit = card / 13).
 */
import type { Rnd } from './rng';

export const CARDS = 52;
/** Where one may start: among the first ten. */
export const FIRST = 10;
export const SUITS = ['♠', '♥', '♦', '♣'] as const;
export const RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'] as const;

export const suitOf = (card: number) => SUITS[Math.floor(card / 13)]!;
export const rankName = (card: number) => RANKS[card % 13]!;
export const isRed = (card: number) => Math.floor(card / 13) === 1 || Math.floor(card / 13) === 2;
/** How many cards one steps on from this one: its number, and 5 for J, Q and K. */
export const stepOf = (card: number) => (card % 13 >= 10 ? 5 : (card % 13) + 1);

export function pack(rnd: Rnd): number[] {
  const p = Array.from({ length: CARDS }, (_, i) => i);
  for (let i = CARDS - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [p[i], p[j]] = [p[j]!, p[i]!];
  }
  return p;
}

/** Every place stood on, from `start` to the last. */
export function walk(p: readonly number[], start: number): number[] {
  const at = [start];
  for (let k = start; k + stepOf(p[k]!) < p.length; ) at.push((k += stepOf(p[k]!)));
  return at;
}
export const endOf = (p: readonly number[], start: number) => walk(p, start).at(-1)!;

/** Another start among the first ten than `not`. */
export function other(rnd: Rnd, not: number): number {
  const b = Math.floor(rnd() * (FIRST - 1));
  return b >= not ? b + 1 : b;
}
/** Two different starts among the first ten. */
export function two(rnd: Rnd): [number, number] {
  const a = Math.floor(rnd() * FIRST);
  return [a, other(rnd, a)];
}

/** How many of `n` rounds two different starters stop on the same card. */
export function together(rnd: Rnd, n: number): number {
  let same = 0;
  for (let i = 0; i < n; i++) {
    const p = pack(rnd);
    const [a, b] = two(rnd);
    if (endOf(p, a) === endOf(p, b)) same++;
  }
  return same;
}

/**
 * The card trick: the other person starts at any of the first ten, you start at the first card.
 * The share of rounds in which you both stop on the same card.
 */
export function trick(rnd: Rnd, n: number): number {
  let same = 0;
  for (let i = 0; i < n; i++) {
    const p = pack(rnd);
    if (endOf(p, 0) === endOf(p, Math.floor(rnd() * FIRST))) same++;
  }
  return same / n;
}
