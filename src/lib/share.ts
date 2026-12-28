/**
 * "結果を送る" on the game detail page.
 *
 * A game may tell the page about the round that just ended:
 *   parent.postMessage({ type: 'arcade:result', slug: '<slug>', text: '…' }, location.origin)
 * It may add `image`: a picture of that one round (1280×800, a data: URL), which 画像にする puts
 * on top of the card in place of the game's usual picture. A daily puzzle must not show its answer there.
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

/** Longest data: URL taken from a game (about 900KB of picture). */
const MAX_IMAGE = 1_200_000;

/** The picture of the round from the same message, or null. Only a raster data: URL made by the game itself. */
export function parseResultImage(data: unknown): string | null {
  if (!data || typeof data !== 'object') return null;
  const { image } = data as Record<string, unknown>;
  if (typeof image !== 'string' || image.length > MAX_IMAGE) return null;
  return /^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/]+=*$/.test(image) ? image : null;
}

/** `hash` of the same message: where in the game the friend is to begin (`#saifu-hitotsu-de=1231`), or ''. Only letters and figures of the game's own.
 * Long enough for a friend's whole hand (解約ボタンはどこですか, 出口をかくす係: sixty presses and their seconds). */
export function parseResultHash(data: unknown): string {
  const hash = data && typeof data === 'object' ? (data as Record<string, unknown>).hash : undefined;
  return typeof hash === 'string' && /^#[a-z][a-z-]{2,40}=[0-9a-z-]{4,280}$/.test(hash) ? hash : '';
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

/** A press this soon after the result is still the end of that round (a last tap, key repeat). */
export const SAME_ROUND_MS = 1500;

/**
 * Whether a press inside the game starts the next round, so the button that sends the last
 * result should go. `key` is set for key presses; moving focus or closing is not playing.
 */
export function startsNextRound(resultAt: number, now: number, key?: string): boolean {
  if (key === 'Tab' || key === 'Escape' || key === 'Shift') return false;
  return now - resultAt >= SAME_ROUND_MS;
}
