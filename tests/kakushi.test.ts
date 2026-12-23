import { describe, expect, it } from 'vitest';
import { MAX_HONNE, columnText, decodeLetter, encodeLetter, hasOther, letterText, makeLetter, toHonne, type VoiceId } from '../src/lib/kakushi';

const WORDS = (
  'ごめんね ありがとう だいすき あいたい さびしい かえりたい おなかすいた かねかえせ ねむい やめたい つかれた すきです けっこんして またあおうね ' +
  'もうむり おめでとう はらへった うそでした ゆるして ぷりんたべた おまえだろ いきたくない だいきらい げんきだして へんじして がんばれ びーるのみたい ' +
  'しごといやだ あけおめ らーめん ごはんまだ さみしい にげたい じつはかぜ むりしないで おもち いつもどうも'
).split(' ');

describe('本音を、たてにかくす手紙', () => {
  it.each(['hito', 'neko'] as VoiceId[])('hides nearly every everyday word (%s)', (voice) => {
    const made = WORDS.map((w) => [w, makeLetter(voice, w, 5)] as const);
    const missed = made.filter(([, l]) => !l).map(([w]) => w);
    expect(missed.length, missed.join(' ')).toBeLessThanOrEqual(1);
    for (const [word, letter] of made) {
      if (!letter) continue;
      const text = letterText(letter);
      expect(columnText(text, letter.width, letter.column).startsWith(word)).toBe(true);
      expect(text.replaceAll('、', '')).not.toContain(word); // never readable sideways
      expect(new Set(letter.parts.map((p) => p.line)).size).toBe(letter.parts.length);
    }
  }, 30_000);

  it('survives the trip through a link, names and all', () => {
    const letter = { ...makeLetter('neko', 'だいすき', 3)!, to: 'ミカさん', from: 'たろう' };
    const code = encodeLetter(letter);
    expect(code.length).toBeLessThan(160);
    expect(decodeLetter(code)).toEqual(letter);
  });

  it('refuses broken or made-up links', () => {
    const code = encodeLetter(makeLetter('hito', 'ごめんね', 1)!);
    for (const bad of ['', 'あ', 'AAAAAAAAAAAA', code.slice(0, -6), `B${code.slice(1)}`]) expect(decodeLetter(bad)).toBeNull();
    const lie = { ...makeLetter('hito', 'ごめんね', 1)!, honne: 'うそうそ' };
    expect(decodeLetter(encodeLetter(lie))).toBeNull();
  });

  it('opens links sent before: lines in the bank are only ever added at the end', () => {
    for (const [code, text] of SENT) expect(letterText(decodeLetter(code)!)).toBe(text);
  });

  it('reads what people type', () => {
    expect(toHonne('ダイスキ！')).toBe('だいすき');
    expect(hasOther('大すき')).toBe(true);
    expect(hasOther('だいすき！')).toBe(false);
    expect(makeLetter('hito', 'あ'.repeat(MAX_HONNE + 1), 1)).toBeNull();
  });
});

const SENT: [string, string][] = [
  ['AQALAAMDBBRBUy0ES5BSkAMAA4AAAA', 'ごぶさたしています。こめをとぎすぎました。げんきだけがとりえです。ねこは、あいかわらず太っています。きのうは、せんべいを三枚たべました。それでは。'],
  ['AQEJCAMCBCAEGQ0GFQAOADwAPwAWEBaAAAA', 'わたしです。心配だからです。もったいないです。運動です。くせです。水はきらいです。じゃ口の水は、べつです。では、ねます。'],
];
