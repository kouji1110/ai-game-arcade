import { ISSUES, type Pick } from './issues';

/**
 * When となり町日報 comes out, and who decided what. An issue opens at midnight in Japan; its
 * question closes when the next one opens. The last can open three minutes early, by the station clock.
 * The server (server/routes/shinbun.ts) holds the votes and tells only the outcome, never a count.
 */
export const FIRST_DAY = '2026-12-23';
export const DAYS = ISSUES.length;
const DAY = 86_400_000;
const START = Date.parse(`${FIRST_DAY}T00:00:00+09:00`);
const EARLY = 3 * 60_000;

export type Outcome = Pick | 'tie';
export interface Decision {
  pick: Pick;
  /** The votes were even, so the tortoise chose. */
  byBucho: boolean;
}

/** The outcome of each closed question, `{ "1": "a", "2": "tie" }`, from the server's answer. */
export function parseResults(data: unknown): Record<number, Outcome> | undefined {
  const results = data && typeof data === 'object' ? (data as { results?: unknown }).results : undefined;
  if (!results || typeof results !== 'object') return undefined;
  return Object.fromEntries(
    Object.entries(results).filter((e): e is [string, Outcome] => /^\d+$/.test(e[0]) && (e[1] === 'a' || e[1] === 'b' || e[1] === 'tie')),
  );
}

/** All decisions, in order. A question with no outcome counts as even. */
export function decide(results: Record<number, Outcome>): Decision[] {
  return ISSUES.slice(0, -1).map((issue, i) => {
    const r = results[i + 1];
    return r === 'a' || r === 'b' ? { pick: r, byBucho: false } : { pick: issue.bucho, byBucho: true };
  });
}

export function opensAt(n: number, decisions: readonly Decision[]): number {
  return START + (n - 1) * DAY - (n === DAYS && decisions[7]?.pick === 'a' ? EARLY : 0);
}
/** The last question closes at 23:57 whatever the clock, so that the paper can be early. */
export const closesAt = (n: number): number => START + n * DAY - (n === DAYS - 1 ? EARLY : 0);

/** The newest issue out at `now`: 0 before the first. */
export function newest(now: number, decisions: readonly Decision[]): number {
  let n = 0;
  while (n < DAYS && opensAt(n + 1, decisions) <= now) n++;
  return n;
}

const WEEK = '日月火水木金土';
export function dayOf(n: number): { month: number; date: number; week: string } {
  const d = new Date(START + (n - 1) * DAY + 9 * 3_600_000);
  return { month: d.getUTCMonth() + 1, date: d.getUTCDate(), week: WEEK[d.getUTCDay()] };
}

/** This browser's own votes, `{ "3": "a" }`. */
export { SHINBUN_KEY } from '../storage-keys';
export function parseMine(raw: string | null): Record<string, Pick> {
  try {
    const data = JSON.parse(raw ?? '{}') as unknown;
    if (!data || typeof data !== 'object' || Array.isArray(data)) return {};
    return Object.fromEntries(Object.entries(data).filter((e): e is [string, Pick] => e[1] === 'a' || e[1] === 'b'));
  } catch {
    return {};
  }
}
