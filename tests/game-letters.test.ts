import { existsSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import cuts from '../scripts/lib/game-letters.json';
import { GAME_LETTERS, lettersOf } from '../scripts/lib/game-letters.mjs';

// Some games set their words in the lettering of their own poster, in a font cut down to the letters in use.
describe.each(GAME_LETTERS)('$file.woff2 of $slug', (cut) => {
  const dir = join(import.meta.dirname, '../public/play', cut.slug);

  it('holds every letter of the words set in it (else: node scripts/game-letters.mjs)', () => {
    const has = new Set((cuts as Record<string, string>)[`${cut.slug}/${cut.file}`]);
    expect([...lettersOf(cut)].filter((ch) => !has.has(ch)).join('')).toBe('');
  });

  it('is small, and has its licence beside it', () => {
    expect(statSync(join(dir, `${cut.file}.woff2`)).size).toBeLessThan(41 * 1024);
    expect(existsSync(join(dir, `${cut.licence ?? cut.file}-LICENSE.txt`))).toBe(true);
  });
});
