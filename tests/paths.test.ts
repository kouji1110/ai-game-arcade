import { describe, expect, it } from 'vitest';
import { gamePath, gamesPath, joinBase, playPath, tagPath, thumbnailPath } from '../src/lib/paths';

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
