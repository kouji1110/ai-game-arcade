/**
 * The colour of the wall round a game's poster (`--sheet` in its index.html, worked out by scripts/hang-poster.mjs)
 * and the ink that reads on it: the game's own page goes on in it under the game (src/styles/games.css).
 */
export interface Sheet {
  sheet: string;
  ink: string;
}

const HUNG = /--sheet: (#[0-9a-f]{6});[^"]*? --sheet-ink: (#[0-9a-f]{6})/;

export function sheetIn(html: string): Sheet | undefined {
  const m = HUNG.exec(html);
  return m ? { sheet: m[1], ink: m[2] } : undefined;
}

/** Games whose first screen is a moving picture of their own: the colour their poster has at its long edges. */
export const OWN_SCREEN: Record<string, Sheet> = {
  'ichiman-nen': { sheet: '#86cfbc', ink: '#0f1014' },
  'jidou-door': { sheet: '#cdecf2', ink: '#0f1014' },
  'mae-neko-yoko-sakana': { sheet: '#b7b2a8', ink: '#0f1014' },
  'wake-no-aru-ie': { sheet: '#26201c', ink: '#f3e6c8' },
  'rakugaki-aruku': { sheet: '#fcfbf6', ink: '#0f1014' },
};

const KEYS_ONLY = /^(?:[A-Z]|Esc|Enter|Space)(?:[ ・]|$)/;
/** Rows a finger has no use for: the keyboard's, and 「その他」 when it speaks of keys only. */
export const forKeys = (row: { label?: string; items: string[] }): boolean =>
  row.label === 'キーボード' || (row.label === 'その他' && row.items.every((i) => KEYS_ONLY.test(i)));
