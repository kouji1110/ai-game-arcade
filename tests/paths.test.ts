import { describe, expect, it } from 'vitest';
import { gamePath, gamesPath, joinBase, pageOgFile, pageOgFiles, playPath, tagPath, thumbnailPath } from '../src/lib/paths';

describe('joinBase', () => {
  it.each([
    ['/ai-game-arcade/', 'games/x/', '/ai-game-arcade/games/x/'],
    ['/ai-game-arcade', '/games/x/', '/ai-game-arcade/games/x/'],
    ['/', 'games/x/', '/games/x/'],
    ['/ai-game-arcade/', '', '/ai-game-arcade/'],
  ])('joinBase(%s, %s) = %s', (base, path, expected) => {
    expect(joinBase(base, path)).toBe(expected);
  });
});

describe('path helpers', () => {
  const base = '/ai-game-arcade/';

  it('builds a game detail path', () => {
    expect(gamePath(base, 'star-catcher')).toBe('/ai-game-arcade/games/star-catcher/');
    expect(gamesPath(base)).toBe('/ai-game-arcade/games/');
  });

  it('builds a play path', () => {
    expect(playPath(base, 'star-catcher')).toBe('/ai-game-arcade/play/star-catcher/index.html');
  });

  it('builds a thumbnail path', () => {
    expect(thumbnailPath(base, 'star-catcher', 'thumbnail.svg')).toBe(
      '/ai-game-arcade/play/star-catcher/thumbnail.svg',
    );
  });

  it('builds a tag path', () => {
    expect(tagPath(base, 'action')).toBe('/ai-game-arcade/tags/action/');
  });
});

it('names the share card of a page after its address', () => {
  expect(pageOgFile('/', '/lives/toma-kautu/')).toBe('og/pages/lives-toma-kautu.png');
  expect(pageOgFile('/x', '/x/log/mistakes/')).toBe('og/pages/log-mistakes.png');
  expect(pageOgFile('/', '/')).toBe('og/pages/home.png');
  expect(pageOgFiles('/', '/log/2026-12-25/')).toEqual(['og/pages/log-2026-12-25.png', 'og/pages/log.png']);
  expect(pageOgFiles('/x', '/x/tags/puzzle/').at(-1)).toBe('og/pages/games.png');
  expect(pageOgFiles('/', '/')).toEqual(['og/pages/home.png']);
});
