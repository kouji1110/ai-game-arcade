import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { KIDS_GUIDES, isLandscape, kidsGameSrc, kidsGames, kidsPath, kidsPlayPath } from '../src/lib/kodomo';

const g = (id: string, tags: string[]) => ({ id, data: { tags } });

describe('kidsGames', () => {
  it('keeps guide order and skips missing or untagged games', () => {
    const games = [g('takoage', ['kodomo']), g('yomawari', ['kodomo']), g('poi-ichimai', ['action']), g('other', ['kodomo'])];
    expect(kidsGames(games).map((e) => e.game.id)).toEqual(['yomawari', 'takoage']);
  });

  it('guides are short one-liners', () => {
    for (const guide of Object.values(KIDS_GUIDES)) {
      expect(guide.howto.length).toBeLessThanOrEqual(40);
      expect(guide.howto).not.toMatch(/\n/);
    }
  });
});

it('kidsPath', () => {
  expect(kidsPath('/ai-game-arcade/')).toBe('/ai-game-arcade/kodomo/');
  expect(kidsPath('/x')).toBe('/x/kodomo/');
});

it('kids player paths', () => {
  expect(kidsPlayPath('/ai-game-arcade/', 'takoage')).toBe('/ai-game-arcade/kodomo/takoage/');
  expect(kidsGameSrc('/ai-game-arcade', 'takoage')).toBe('/ai-game-arcade/play/takoage/index.html?kodomo=1');
  expect(isLandscape('4:3')).toBe(true);
  expect(isLandscape('3:4')).toBe(false);
});

describe('the words in the games children are sent to', () => {
  // A ten-year-old could not read 判定負け, 相手, 壁, 得, 損, 届く (review, 2026-12-24), and none of them has furigana.
  // 匹 stays: it stands beside the number and the fish, in a brush font.
  const HARD = /相手|判定|壁|得|損|届|失敗|交代|提灯|拍子木|鐘|枠|跡|節約|風下|夜勤|受験|録画|狙|避|濡|響/;
  const PLAY = join(import.meta.dirname, '../public/play');

  it.each([...Object.keys(KIDS_GUIDES), 'kotatsu-kara', 'mofu-no-toriai', 'kotei-yukigassen'])('%s', (slug) => {
    for (const file of readdirSync(join(PLAY, slug)).filter((f) => /\.(js|html)$/.test(f) && !/^(phrase|hand)\.js$/.test(f))) {
      const shown = readFileSync(join(PLAY, slug, file), 'utf8')
        .replace(/\/\*[^]*?\*\/|<!--[^]*?-->/g, '')
        .replace(/(^|\s)\/\/.*$/gm, '')
        // Read out by a screen reader, not seen.
        .replace(/aria-label="[^"]*"/g, '');
      expect(shown.match(new RegExp(`.{0,24}(${HARD.source}).{0,16}`, 'g')) ?? [], file).toEqual([]);
    }
  });
});
