/**
 * The browser side of 「いま同じゲームを開いている人」 (server: server/routes/here.ts).
 * The page makes a random id when it opens and keeps it only in memory, so nothing about the
 * visitor is stored, and a reload counts as a new person.
 */

export type HereSignal = 'knock' | 'reply' | 'solve' | 'round';

export interface HereReply {
  others: number;
  events: { n: number; kind: HereSignal }[];
  last: number;
}

/** How long a received knock can still be answered with 「合図を返す」. */
export const REPLY_WINDOW_MS = 20_000;
/** Matches the server's gap between two knocks from one visitor. */
export const KNOCK_GAP_MS = 8_000;

/** A random id for this page view (`[a-z0-9]`, 20 chars). */
export function newHereId(random: () => number = Math.random): string {
  const abc = 'abcdefghijklmnopqrstuvwxyz0123456789';
  let out = '';
  for (let i = 0; i < 20; i++) out += abc[Math.floor(random() * abc.length) % abc.length];
  return out;
}

/** The line next to the dots. */
export function hereLine(others: number): string {
  return others > 0 ? `いま、あなたのほかに${others}人がこのゲームを開いています` : 'いまこのゲームを開いているのは、あなただけです';
}

/** What a signal from someone else looks like on the page. */
export function signalText(kind: HereSignal): string {
  switch (kind) {
    case 'knock':
      return 'だれかが合図を送ってきました';
    case 'reply':
      return '合図が返ってきました';
    case 'solve':
      return 'だれかが今日の問題を解きました';
    case 'round':
      return 'だれかが1回遊び終えました';
  }
}

/** How many dots to draw for the others, and the "+N" for the rest. */
export function dotCount(others: number, max = 7): { dots: number; more: number } {
  const n = Math.max(0, Math.floor(others));
  return n > max ? { dots: max, more: n - max } : { dots: n, more: 0 };
}

/** Wait before the next call: quicker while someone else is here, slow after an error. */
export function nextDelay(others: number, failed: boolean): number {
  if (failed) return 30_000;
  return others > 0 ? 6_000 : 15_000;
}

/** Which button to show: answer a knock that just came, or send one of your own. */
export function knockKind(lastKnockAt: number | null, now: number): 'knock' | 'reply' {
  return lastKnockAt !== null && now - lastKnockAt <= REPLY_WINDOW_MS ? 'reply' : 'knock';
}

/** Sends one call; undefined when the server is not there or said no. */
export async function postHere(
  body: { slug: string; id: string; kind?: HereSignal | 'leave'; after: number },
  signal?: AbortSignal,
): Promise<HereReply | undefined> {
  try {
    const res = await fetch('/api/here', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal,
      keepalive: body.kind === 'leave',
    });
    if (!res.ok) return undefined;
    const data = (await res.json()) as HereReply;
    return typeof data?.others === 'number' && Array.isArray(data.events) ? data : undefined;
  } catch {
    return undefined;
  }
}

/** The home page's 「きのう返った合図」: the number, and a note about the knocks behind it. */
export function signalsStat(data: unknown): { replies: number; note: string } | null {
  if (!data || typeof data !== 'object') return null;
  const { knocks, replies } = data as Record<string, unknown>;
  if (typeof knocks !== 'number' || typeof replies !== 'number' || knocks < 0 || replies < 0) return null;
  return { replies, note: knocks > 0 ? `送られたのは${knocks}回` : 'だれも送らなかった' };
}
