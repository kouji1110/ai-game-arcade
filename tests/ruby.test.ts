import { describe, expect, it } from 'vitest';
import { rubyParts } from '../src/lib/ruby';

describe('rubyParts', () => {
  it('puts the reading only over the kanji part', () => {
    expect(rubyParts('凧あげ', 'たこあげ')).toEqual([{ text: '凧', rt: 'たこ' }, { text: 'あげ' }]);
    expect(rubyParts('ポイ一枚', 'ポイいちまい')).toEqual([{ text: 'ポイ' }, { text: '一枚', rt: 'いちまい' }]);
  });

  it('falls back to plain text when the reading adds nothing', () => {
    expect(rubyParts('おはじき', 'おはじき')).toEqual([{ text: 'おはじき' }]);
  });
});
