/**
 * "結果を送る" on the game detail page.
 *
 * A game may tell the page about the round that just ended:
 *   parent.postMessage({ type: 'arcade:result', slug: '<slug>', text: '…' }, location.origin)
 * Games that do not post anything still get a share text from the player's
 * best record (see records.ts).
 */

export const RESULT_MESSAGE = 'arcade:result';
const MAX_RESULT = 200;

/** Returns the result text from a game's message, or null if it is not a valid one for this game. */
export function parseResultMessage(data: unknown, slug: string): string | null {
  if (!data || typeof data !== 'object') return null;
  const { type, slug: from, text } = data as Record<string, unknown>;
  if (type !== RESULT_MESSAGE || from !== slug || typeof text !== 'string') return null;
  const clean = text
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .slice(0, 4)
    .join('\n');
  if (!clean || [...clean].length > MAX_RESULT) return null;
  return clean;
}

export interface ShareInput {
  title: string;
  url: string;
  /** Text of the round just played, from the game. */
  result?: string | null;
  /** The player's best, e.g. "さいこう 120点". */
  record?: string | null;
}

/** The text to send, or null when there is nothing to share yet. */
export function shareBody({ title, result, record }: ShareInput): string | null {
  if (result) return result;
  if (record) return `「${title}」あなたの記録：${record}`;
  return null;
}

/** The full text for the clipboard: body plus the page URL on its own line. */
export function shareText(input: ShareInput): string | null {
  const body = shareBody(input);
  return body ? `${body}\n${input.url}` : null;
}

/**
 * The button label, saying where the text goes: phones open the share sheet (LINE, messages…),
 * computers copy it. "結果を送る" alone left people unsure who would get what.
 */
export function shareLabel(hasResult: boolean, shareSheet: boolean): string {
  const what = hasResult ? 'いまの結果' : '記録';
  return shareSheet ? `${what}をLINEなどで送る` : `${what}をコピー`;
}

/** A one-line preview of what will be sent, shown under the button. */
export function sharePreview(body: string | null, max = 60): string {
  if (!body) return '';
  const line = body.replace(/\s*\n\s*/g, ' / ').trim();
  return line.length > max ? line.slice(0, max - 1) + '…' : line;
}
