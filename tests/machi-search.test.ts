import { describe, expect, it } from 'vitest';
import { findNames, nameKey } from '../src/lib/machi-search';

const list = [
  { id: 'a', names: ['夜更けのおでん'], near: '商店街' },
  { id: 'b', names: ['ひなたねこ'], near: '空き地のあたり' },
  { id: 'c', names: ['となりのWi-Fi'], near: '団地' },
  { id: 'd', names: ['家の裁判', '無罪のほうが、はずかしい'], near: '横丁のあたり' },
  { id: 'e', names: ['亀の庭'], near: '団地' },
  { id: 'f', names: ['おでん屋'], near: '商店街' },
];
const ids = (q: string) => findNames(list, q).map((h) => h.id);

describe('町の地図の名前さがし', () => {
  it('ignores the kind of kana, width, case, spaces and punctuation', () => {
    expect(nameKey('ｵﾃﾞﾝ')).toBe('おでん');
    expect(ids('オデン')).toEqual(['f', 'a']);
    expect(ids(' ひな　た ')).toEqual(['b']);
    expect(ids('ｗｉ-ｆｉ')).toEqual(['c']);
  });
  it('knows the other name of a work and the other writing of a word', () => {
    expect(findNames(list, 'むざい')).toEqual([]);
    expect(findNames(list, '無罪のほうがはずかしい')[0].name).toBe('無罪のほうが、はずかしい');
    expect(ids('かめ')).toEqual(['e']);
  });
  it('finds nothing for an empty or unknown word', () => {
    expect(ids('  ')).toEqual([]);
    expect(ids('ぬるぽがっ')).toEqual([]);
  });
});
