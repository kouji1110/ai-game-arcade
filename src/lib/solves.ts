/**
 * The browser side of 「今日 ○人が解きました」 (server: server/routes/solves.ts).
 *
 * Games already keep the dates a daily puzzle was finished (`arcade:daily:<slug>`, see daily.ts).
 * The site reports each finished day once to the server, with the same random browser id as the
 * promise votes (`aga-voter`), and remembers what it sent in `aga-solved` so it is not sent again.
 */
import { dailyKey, parseDays, shiftYmd } from './daily';
import { VOTER_KEY, newVoterId } from './predictions';
import { SOLVED_KEY } from './storage-keys';

/**
 * 人数を見せるもの（今日 ○人が解きました・○人目・いま同じゲームを開いている人と合図）を出すか。
 * 2026-12-21、使った人の声「人が少ないので、何人目とかは不要」で止めた。人が増えたら true に戻せる。
 * 解いたことを知らせるだけは、下の COUNT_SOLVES が決める。
 */
export const SHOW_PEOPLE_COUNTS = false;

/**
 * 毎日の問題を解いたことを、見せないまま数えるか（2026-12-25 の企画会議）。毎日の3本が本当に使われているかを
 * 運営が知るためだけに送り、ページには出さない。about ページに書いてある。読むのは /api/solves?day=…
 */
export const COUNT_SOLVES = true;

export { SOLVED_KEY };
const MAX_SENT = 60;

export interface Solve {
  day: string;
  slug: string;
}

/** What `aga-solved` holds: `"YYYY-MM-DD:slug"` strings; anything odd is dropped. */
export function parseSent(raw: string | null): string[] {
  try {
    const data = JSON.parse(raw ?? '[]') as unknown;
    return Array.isArray(data) ? data.filter((s): s is string => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}:[a-z0-9-]+$/.test(s)) : [];
  } catch {
    return [];
  }
}

/** Finished days of today and yesterday that were not sent yet. */
export function unsentSolves(finished: Readonly<Record<string, readonly string[]>>, sent: readonly string[], today: string): Solve[] {
  const done = new Set(sent);
  const days = [shiftYmd(today, -1), today];
  const out: Solve[] = [];
  for (const [slug, list] of Object.entries(finished)) {
    for (const day of days) if (list.includes(day) && !done.has(`${day}:${slug}`)) out.push({ day, slug });
  }
  return out;
}

/** Adds sent solves, keeping the newest MAX_SENT. */
export function markSent(sent: readonly string[], solves: readonly Solve[]): string[] {
  const all = [...new Set([...sent, ...solves.map((s) => `${s.day}:${s.slug}`)])];
  return all.sort().slice(-MAX_SENT);
}

/** Below this many people, a count says more about the empty room than about the puzzle, so it stays hidden. */
export const SHOW_FROM = 3;

/**
 * The line under a daily puzzle: empty until SHOW_FROM people have solved it today
 * (the 2026-12-18 weekly review: 「人のいないことを、いちばん目立つ場所で見せている」).
 * `mine` and `quiet` are kept for callers; the count itself decides.
 */
export function solversLine(n: number, _mine = false, _quiet = false): string {
  return n >= SHOW_FROM ? `今日 ${n}人が解きました` : '';
}

interface Store {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

/**
 * Reports this browser's unsent finished puzzles. Never throws; a solve that fails to send
 * is tried again on the next page.
 */
export async function reportSolves(
  slugs: readonly string[],
  today: string,
  store: Store,
  send: (body: Solve & { solver: string }) => Promise<boolean>,
): Promise<number> {
  try {
    const finished: Record<string, string[]> = {};
    for (const slug of slugs) finished[slug] = parseDays(store.getItem(dailyKey(slug)));
    const todo = unsentSolves(finished, parseSent(store.getItem(SOLVED_KEY)), today);
    if (!todo.length) return 0;
    let solver = store.getItem(VOTER_KEY) ?? '';
    if (!/^[a-z0-9]{16,40}$/.test(solver)) {
      solver = newVoterId();
      store.setItem(VOTER_KEY, solver);
    }
    const ok: Solve[] = [];
    for (const s of todo) if (await send({ ...s, solver }).catch(() => false)) ok.push(s);
    if (ok.length) store.setItem(SOLVED_KEY, JSON.stringify(markSent(parseSent(store.getItem(SOLVED_KEY)), ok)));
    return ok.length;
  } catch {
    return 0;
  }
}

/** localStorage that never throws (private windows, blocked storage). */
export function safeStorage(): Store {
  return {
    getItem: (key) => {
      try {
        return localStorage.getItem(key);
      } catch {
        return null;
      }
    },
    setItem: (key, value) => {
      try {
        localStorage.setItem(key, value);
      } catch {
        /* nothing to keep */
      }
    },
  };
}

/** Sends one solve; true when the server took it. */
export async function postSolve(body: Solve & { solver: string }, signal?: AbortSignal): Promise<boolean> {
  return (await postSolveCount(body, signal)) !== null;
}

/**
 * Sends one solve and returns how many have solved that puzzle that day, counting this one,
 * or null when the server did not take it. Right after a first solve this is the solver's place.
 */
export async function postSolveCount(body: Solve & { solver: string }, signal?: AbortSignal): Promise<number | null> {
  const res = await fetch('/api/solves', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal,
  });
  if (!res.ok) return null;
  const data = (await res.json().catch(() => null)) as { count?: unknown } | null;
  const n = Number(data?.count);
  return Number.isInteger(n) && n > 0 ? n : 0;
}

/**
 * The note shown over a game right after its daily puzzle is finished.
 * `place`: this browser's place today when it was just counted (null when it had been counted
 * before, e.g. solved again in another tab). `total`: everyone who solved it today.
 */
export function solvedNote(place: number | null, total: number): string {
  if (place === 1) return '今日いちばん先に解きました';
  if (place && place > 1) return `今日 ${place}人目に解きました`;
  if (total >= SHOW_FROM) return `今日 ${total}人が解きました`;
  return '';
}
