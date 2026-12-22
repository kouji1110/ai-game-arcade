import { describe, expect, it } from 'vitest';
import { MIN_H, MIN_W, gameZoom } from '../src/lib/game-zoom';

describe('gameZoom', () => {
  it('leaves a phone alone until 文字を大きく is on', () => {
    expect(gameZoom(390, 792, false)).toBe(1);
    expect(gameZoom(390, 792, true)).toBeGreaterThan(1.1);
  });

  it('makes a tablet larger from the start, and larger still when asked', () => {
    expect(gameZoom(820, 1128, false)).toBe(1.25);
    expect(gameZoom(820, 1128, true)).toBeGreaterThan(1.5);
  });

  it('never squeezes a game below the smallest size it fits in', () => {
    for (const [w, h] of [[360, 588], [390, 792], [430, 765], [820, 1128], [1180, 768]] as const) {
      const z = gameZoom(w, h, true);
      expect(z).toBeGreaterThanOrEqual(1);
      if (z > 1) {
        expect(w / z).toBeGreaterThan(MIN_W - 3);
        expect(h / z).toBeGreaterThan(MIN_H - 5);
      }
    }
  });

  it('is 1 when the frame has no size yet', () => {
    expect(gameZoom(0, 0, true)).toBe(1);
  });
});
