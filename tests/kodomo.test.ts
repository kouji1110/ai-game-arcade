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
