import { readFileSync } from 'node:fs';

/** Every letter that can stand on the pages of the notebook: all of its two word files, so no answer or date is missed. */
export function nikkiLetters() {
  const words = ['src/lib/nikki-pages.ts', 'src/lib/nikki.ts'].map((f) => readFileSync(f, 'utf8').replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '')).join('');
  return [...new Set(`${words}あしたの人と、交換日記1冊目0123456789`)].filter((ch) => ch > ' ').sort().join('');
}
