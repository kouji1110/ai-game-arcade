import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { SHARE_ROOM, shareLine } from '../src/lib/share-line';

describe('the line under a sent link', () => {
  it('is made of whole sentences from the beginning, as many as fit', () => {
    expect(shareLine('みじかい。', 10)).toBe('みじかい。');
    expect(shareLine('一つめ。二つめ。三つめは、とても長い文です。', 10)).toBe('一つめ。二つめ。');
    expect(shareLine('一つめだけでも、もう長すぎる文。二つめ。', 5)).toBe('一つめだけでも、もう長すぎる文。');
    expect(shareLine('「はい。どうぞ。」と言う人。次の文。', 14)).toBe('「はい。どうぞ。」と言う人。');
    expect(shareLine('終わりに丸のない文', 4)).toBe('終わりに丸のない文');
  });

  it('is short enough for a phone for every game', () => {
    for (const slug of readdirSync('public/play')) {
      const game = JSON.parse(readFileSync(`public/play/${slug}/game.json`, 'utf8')) as { draft?: boolean; description: string };
      if (game.draft) continue;
      const line = shareLine(game.description);
      expect([...line].length, `${slug}: ${line}`).toBeLessThanOrEqual(SHARE_ROOM);
      expect(line, slug).toMatch(/[。！？]$/);
    }
  });
});
