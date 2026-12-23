/**
 * On a touch screen the page of a game shows its poster with 「遊ぶ」, and the game then opened on the same
 * poster with 「はじめる」: two presses for one wish. Somebody who has never opened this game is taken straight
 * into its first round. Only where the first button of the poster is that one beginning: a game that asks which
 * way to play (今日の問題, 1人で / 3人で) still asks.
 */
const BEGIN = new Set(['go', 'goPlay', 'goDraw', 'open']);

/** Whether the first button of a poster, by its id, simply begins. */
export const begins = (id: string | undefined): boolean => BEGIN.has(id ?? '');

/** Whether this browser has nothing of the game yet. */
export const isNewTo = (slug: string, keys: readonly string[]): boolean => !keys.some((k) => k.startsWith(`${slug}:`) || k.startsWith(`${slug}-`) || k === `arcade:record:${slug}`);
