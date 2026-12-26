import { existsSync, readFileSync, statSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import cuts from '../scripts/lib/game-letters.json';
import { GAME_LETTERS, lettersOf } from '../scripts/lib/game-letters.mjs';

// What a font itself does not have, whatever is cut from it. These words stand partly in the letters of the device.
const NOT_IN_THE_FONT = ['tabeta-no-wa/tsuki', 'fukuwarai/fuku'];
const { create } = createRequire(import.meta.url)('fontkitten') as { create: (data: Buffer) => { characterSet: number[] } };

// Some games set their words in the lettering of their own poster, in a font cut down to the letters in use.
describe.each(GAME_LETTERS)('$file.woff2 of $slug', (cut) => {
  const dir = join(import.meta.dirname, '../public/play', cut.slug);

  it('holds every letter of the words set in it (else: node scripts/game-letters.mjs)', () => {
    const has = new Set((cuts as Record<string, string>)[`${cut.slug}/${cut.file}`]);
    expect([...lettersOf(cut)].filter((ch) => !has.has(ch)).join('')).toBe('');
  });

  // The list says what was asked for, not what came: eight games once showed their numbers in Arial.
  it('really has them, digits too (else: python3 scripts/game-letters-fill.py)', () => {
    const name = `${cut.slug}/${cut.file}`;
    if (NOT_IN_THE_FONT.includes(name)) return;
    const has = new Set(create(readFileSync(join(dir, `${cut.file}.woff2`))).characterSet);
    expect([...lettersOf(cut)].filter((ch) => !has.has(ch.codePointAt(0)!) && !/[\s→✕＋]/.test(ch)).join('')).toBe('');
  });

  it('is small, and has its licence beside it', () => {
    expect(statSync(join(dir, `${cut.file}.woff2`)).size).toBeLessThan(42 * 1024);
    expect(existsSync(join(dir, `${cut.licence ?? cut.file}-LICENSE.txt`))).toBe(true);
  });
});
