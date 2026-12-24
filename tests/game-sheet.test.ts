import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { OWN_SCREEN, forKeys, sheetIn } from '../src/lib/game-sheet';

const light = (hex: string) =>
  [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0);
const contrast = (a: string, b: string) => (Math.max(light(a), light(b)) + 0.05) / (Math.min(light(a), light(b)) + 0.05);

describe('the wall under a game', () => {
  const games = readdirSync('public/play').filter((slug) => existsSync(`public/play/${slug}/game.json`) && !JSON.parse(readFileSync(`public/play/${slug}/game.json`, 'utf8')).draft);
  it.each(games)('%s has the colour of its poster, and the ink reads on it', (slug) => {
    const wall = sheetIn(readFileSync(`public/play/${slug}/index.html`, 'utf8')) ?? OWN_SCREEN[slug];
    expect(wall).toBeDefined();
    expect(contrast(wall!.ink, wall!.sheet)).toBeGreaterThanOrEqual(4.5);
  });
  it('hides from a finger only what is about keys', () => {
    expect(forKeys({ label: 'キーボード', items: ['矢印'] })).toBe(true);
    expect(forKeys({ label: 'その他', items: ['M 音のオン・オフ', 'Esc もどる'] })).toBe(true);
    expect(forKeys({ label: 'その他', items: ['ヒントは2回目で答え', 'M 音'] })).toBe(false);
    expect(forKeys({ label: '指・マウス', items: ['押す'] })).toBe(false);
  });
});
