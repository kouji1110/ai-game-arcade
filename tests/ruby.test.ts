import { describe, expect, it } from 'vitest';
import { rubyParts } from '../src/lib/ruby';

describe('rubyParts', () => {
  it('puts the reading only over the kanji part', () => {
    expect(rubyParts('凧あげ', 'たこあげ')).toEqual([{ text: '凧', rt: 'たこ' }, { text: 'あげ' }]);
    expect(rubyParts('ポイ一枚', 'ポイいちまい')).toEqual([{ text: 'ポイ' }, { text: '一枚', rt: 'いちまい' }]);
  });

  it('splits the reading at kana inside the title, so no ruby runs long', () => {
    expect(rubyParts('予測変換しか使えない', 'よそくへんかんしかつかえない')).toEqual([
      { text: '予測変換', rt: 'よそくへんかん' },
      { text: 'しか' },
      { text: '使', rt: 'つか' },
      { text: 'えない' },
    ]);
  });

  it('keeps one ruby when the kana in the title is not in the reading', () => {
    expect(rubyParts('夜更', 'よふけ')).toEqual([{ text: '夜更', rt: 'よふけ' }]);
    expect(rubyParts('星ひろい', 'ほしあつめ')).toEqual([{ text: '星ひろい', rt: 'ほしあつめ' }]);
  });

  it('never puts a reading over katakana', () => {
    expect(rubyParts('ダイヤ', 'だいや')).toEqual([{ text: 'ダイヤ' }]);
    expect(rubyParts('引き継ぎメモ', 'ひきつぎめも').filter((p) => p.rt)).toEqual([
      { text: '引', rt: 'ひ' },
      { text: '継', rt: 'つ' },
    ]);
  });

  it('falls back to plain text when the reading adds nothing', () => {
    expect(rubyParts('おはじき', 'おはじき')).toEqual([{ text: 'おはじき' }]);
  });
  it('never puts a reading over kana, nor a mark or a space above', () => {
    for (const [title, kana] of [['この足、だれの？', 'このあし　だれの'], ['のり巻きがこっちを見ている', 'のりまきが　こっちを　みている'], ['しりとりが、おわらない', 'しりとりが　おわらない'], ['1杯めはうすい', 'いっぱいめは　うすい']] as const) {
      for (const part of rubyParts(title, kana)) if (part.rt !== undefined) {
        expect(part.text, title).not.toMatch(/[ぁ-んァ-ヶ]/);
        expect(part.rt, title).toMatch(/^[ぁ-んァ-ヶー]+$/);
      }
    }
  });
});
