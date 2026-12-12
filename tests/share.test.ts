import { describe, expect, it } from 'vitest';
import { parseResultMessage, shareText } from '../src/lib/share';

describe('share', () => {
  it('accepts a result message for this game only', () => {
    const msg = { type: 'arcade:result', slug: 'nagadenwa', text: ' 相づち長電話 120点 \n\n評価：聞き上手 ' };
    expect(parseResultMessage(msg, 'nagadenwa')).toBe('相づち長電話 120点\n評価：聞き上手');
    expect(parseResultMessage(msg, 'takoage')).toBeNull();
    for (const bad of [null, 'text', { type: 'other', slug: 'nagadenwa', text: 'x' }, { type: 'arcade:result', slug: 'nagadenwa', text: 3 }, { type: 'arcade:result', slug: 'nagadenwa', text: '  ' }, { type: 'arcade:result', slug: 'nagadenwa', text: 'あ'.repeat(201) }]) {
      expect(parseResultMessage(bad, 'nagadenwa')).toBeNull();
    }
  });

  it('builds the text from the last round, else the best record', () => {
    const url = 'https://example.com/games/x/';
    expect(shareText({ title: 'X', url, result: '120点', record: 'さいこう 300点' })).toBe(`120点\n${url}`);
    expect(shareText({ title: 'X', url, record: 'さいこう 300点' })).toBe(`「X」あなたの記録：さいこう 300点\n${url}`);
    expect(shareText({ title: 'X', url })).toBeNull();
  });
});
