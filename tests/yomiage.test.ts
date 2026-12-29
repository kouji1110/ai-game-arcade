import { describe, expect, it } from 'vitest';
import { sentences, spoken, voiceOf } from '../src/lib/yomiage';

describe('声で聞く', () => {
  it('says a line sentence by sentence, without its marks', () => {
    expect(sentences('エドナは「それ、わたしが穴をあけたやつ」と言った。父だった。')).toEqual(['エドナは、それ、わたしが穴をあけたやつ、と言った。', '父だった。']);
    expect(sentences('「沈むとか」')).toEqual(['沈むとか']);
    expect(sentences('「行こう。」と言う……。')).toEqual(['行こう。', 'と言う。']);
    expect(spoken('  \n ')).toBe('');
    expect(sentences('')).toEqual([]);
  });
  it('loses no letter of a very long sentence', () => {
    const long = `${'あいうえお'.repeat(12)}、${'かきくけこ'.repeat(30)}。`;
    expect(sentences(long).join('')).toBe(long);
    expect(Math.max(...sentences(long).map((s) => s.length))).toBeLessThanOrEqual(90);
  });
  it('takes a Japanese voice of the device, or none', () => {
    const v = (lang: string, localService: boolean, d = false) => ({ lang, localService, default: d });
    expect(voiceOf([v('en-US', true, true), v('ja-JP', false), v('ja_JP', true)])).toEqual(v('ja_JP', true));
    expect(voiceOf([v('en-US', true, true)])).toBeUndefined();
  });
});
