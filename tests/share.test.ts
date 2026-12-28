import { describe, expect, it } from 'vitest';
import { SAME_ROUND_MS, startsNextRound, parseResultHash, parseResultImage, parseResultMessage, shareLabel, sharePreview, shareText } from '../src/lib/share';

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

  it('takes a picture of the round only as a small raster data: URL', () => {
    const image = 'data:image/jpeg;base64,/9j/4AAQ==';
    expect(parseResultImage({ image })).toBe(image);
    for (const bad of [undefined, 3, 'https://example.com/a.png', 'data:image/svg+xml;base64,AAAA', 'data:image/png;base64,<b>', 'data:image/png;base64,' + 'A'.repeat(1_200_001)]) {
      expect(parseResultImage({ image: bad })).toBeNull();
    }
    expect(parseResultImage(null)).toBeNull();
  });

  it('says where the text goes', () => {
    expect(shareLabel(true, true)).toBe('いまの結果をLINEなどで送る');
    expect(shareLabel(false, false)).toBe('記録をコピー');
  });

  it('previews the text on one short line', () => {
    expect(sharePreview('押し入れ\n0:55\n3日続けています')).toBe('押し入れ / 0:55 / 3日続けています');
    expect(sharePreview('あ'.repeat(80), 10)).toBe('あ'.repeat(9) + '…');
    expect(sharePreview(null)).toBe('');
  });
});

describe('startsNextRound', () => {
  it('ignores presses right after the result, so the button can still be seen and pressed', () => {
    expect(startsNextRound(1000, 1000 + SAME_ROUND_MS - 1)).toBe(false);
    expect(startsNextRound(1000, 1000 + SAME_ROUND_MS)).toBe(true);
  });

  it('does not count keys that only move focus or close', () => {
    for (const key of ['Tab', 'Escape', 'Shift']) expect(startsNextRound(0, 10_000, key)).toBe(false);
    expect(startsNextRound(0, 10_000, ' ')).toBe(true);
  });
  it('takes a place to begin from a game, and nothing that could be anything else', () => {
    expect(parseResultHash({ hash: '#saifu-hitotsu-de=1231' })).toBe('#saifu-hitotsu-de=1231');
    for (const hash of [undefined, 5, '', '1231', '#kyou', '#a=1231', '#saifu=12 31', '#saifu=<b>12', `#saifu=${'1'.repeat(300)}`]) expect(parseResultHash({ hash })).toBe('');
  });
});
