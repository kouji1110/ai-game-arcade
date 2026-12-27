/**
 * On a touch screen the page of a game shows its poster with 「遊ぶ」, and the game then opened on the same
 * poster with 「はじめる」: two presses for one wish. Somebody who has never opened this game is taken straight
 * into its first round. Only where the first button of the poster is that one beginning: a game that asks which
 * way to play (今日の問題, 1人で / 3人で) still asks.
 */
const BEGIN = new Set(['go', 'goPlay', 'goDraw', 'open']);

/** Whether the first button of a poster, by its id, simply begins. */
export const begins = (id: string | undefined): boolean => BEGIN.has(id ?? '');

/** Arriving from 「今日の1問」: the day's puzzle itself opens, not the poster with its other ways to play. */
export const DAILY_HASH = '#kyou';
/** Arriving from 「いない間のいちばん」: the game is opened, and begun where its poster only asks to begin. */
export const START_HASH = '#sugu';
export const DAILY_BUTTONS = ['goDaily', 'b-daily', 'btnDaily', 'bDaily', 'daily', 'goRace'] as const;

/** A link that carries what a friend made in the game (`#onaji-shashin=…`, `#uchi=…`): the cover says so before 「遊ぶ」. */
export const fromFriend = (hash: string): boolean => /^#[a-z][a-z-]{2,40}=.{4,}/.test(hash) && !hash.startsWith('#tomo=');

/** Whether this browser has nothing of the game yet. */
export const isNewTo = (slug: string, keys: readonly string[]): boolean => !keys.some((k) => k.startsWith(`${slug}:`) || k.startsWith(`${slug}-`) || k === `arcade:record:${slug}`);
