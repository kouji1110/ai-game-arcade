/**
 * The browser side of 約束帳の予想 (server: server/routes/predictions.ts).
 * - `aga-voter`: a random id this browser made, so one browser has one guess per promise.
 *   It says nothing about the visitor and is listed (and deletable) on the about page.
 * - `aga-votes`: this browser's own guesses, `{ "<made>-<n>": "keep" | "break" }`.
 */
export const VOTER_KEY = 'aga-voter';
export const VOTES_KEY = 'aga-votes';

export type Choice = 'keep' | 'break';

/** A fresh voter id: 24 random letters and digits (matches the server's VOTER_PATTERN). */
export function newVoterId(random: (n: number) => Uint8Array = (n) => crypto.getRandomValues(new Uint8Array(n))): string {
  const chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
  return Array.from(random(24), (b) => chars[b % chars.length]).join('');
}

/** This browser's guesses; anything unreadable becomes an empty book. */
export function parseVotes(raw: string | null): Record<string, Choice> {
  try {
    const data = JSON.parse(raw ?? '{}') as unknown;
    if (!data || typeof data !== 'object' || Array.isArray(data)) return {};
    return Object.fromEntries(
      Object.entries(data).filter((e): e is [string, Choice] => e[1] === 'keep' || e[1] === 'break'),
    );
  } catch {
    return {};
  }
}
