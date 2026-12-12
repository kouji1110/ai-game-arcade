import { describe, expect, it } from 'vitest';
import { gameSchema, isValidSlug } from '../src/lib/game-schema';

const valid = {
  title: 'テストゲーム',
  description: 'テスト用のゲームです。',
  tags: ['action', 'one-button'],
  publishedAt: '2026-12-11',
  aiTools: ['Claude Opus 5.5'],
  controls: 'スペースでジャンプ',
};

describe('isValidSlug', () => {
  it.each(['star-catcher', 'game1', 'a-b-c'])('accepts %s', (slug) => {
    expect(isValidSlug(slug)).toBe(true);
  });

  it.each(['', 'Star', 'a_b', '-a', 'a-', 'a--b', 'ゲーム', 'a b'])('rejects "%s"', (slug) => {
    expect(isValidSlug(slug)).toBe(false);
  });
});

describe('gameSchema', () => {
  it('parses a minimal valid game and applies defaults', () => {
    const result = gameSchema.parse(valid);
    expect(result.publishedAt).toBeInstanceOf(Date);
    expect(result.draft).toBe(false);
    expect(result.aspectRatio).toBe('4:3');
    expect(result.thumbnail).toBeUndefined();
  });

  it('accepts an optional thumbnail with an image extension', () => {
    const result = gameSchema.parse({ ...valid, thumbnail: 'thumbnail.png' });
    expect(result.thumbnail).toBe('thumbnail.png');
  });

  it.each(['../x.png', 'thumb.gif', '/abs.png', 'dir/x.png'])('rejects thumbnail "%s"', (thumbnail) => {
    expect(gameSchema.safeParse({ ...valid, thumbnail }).success).toBe(false);
  });

  it('accepts only a raster share image', () => {
    expect(gameSchema.parse({ ...valid, ogImage: 'og.png' }).ogImage).toBe('og.png');
    for (const ogImage of ['og.svg', '../og.png', 'dir/og.jpg']) {
      expect(gameSchema.safeParse({ ...valid, ogImage }).success).toBe(false);
    }
  });

  it('rejects missing aiTools', () => {
    expect(gameSchema.safeParse({ ...valid, aiTools: [] }).success).toBe(false);
  });

  it('rejects tags that are not slugs', () => {
    expect(gameSchema.safeParse({ ...valid, tags: ['Action'] }).success).toBe(false);
  });

  it('accepts a kana reading and rejects one with kanji', () => {
    expect(gameSchema.safeParse({ ...valid, titleKana: 'たこあげ' }).success).toBe(true);
    expect(gameSchema.safeParse({ ...valid, titleKana: '凧あげ' }).success).toBe(false);
  });

  it('rejects an invalid date', () => {
    expect(gameSchema.safeParse({ ...valid, publishedAt: 'not-a-date' }).success).toBe(false);
  });

  it('rejects unknown aspect ratios', () => {
    expect(gameSchema.safeParse({ ...valid, aspectRatio: '2:1' }).success).toBe(false);
  });
});
