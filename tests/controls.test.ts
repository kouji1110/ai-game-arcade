import { describe, expect, it } from 'vitest';
import { controlRows, keyPieces } from '../src/lib/controls';

describe('controlRows', () => {
  it('splits lines into labels and items', () => {
    expect(controlRows('指・マウス：引いてはなす\nキーボード：←→ 向き／Space はじく\n')).toEqual([
      { label: '指・マウス', items: ['引いてはなす'] },
      { label: 'キーボード', items: ['←→ 向き', 'Space はじく'] },
    ]);
  });

  it('keeps unlabeled lines as plain rows', () => {
    expect(controlRows('画面を押している間、糸を引く。')).toEqual([{ items: ['画面を押している間、糸を引く。'] }]);
  });
});

describe('keyPieces', () => {
  const drawn = (item: string) => keyPieces(item).map((p) => (p.key ? `[${p.text}]` : p.text)).join(' ');
  it('finds the keys wherever they stand', () => {
    expect(drawn('矢印ですべる')).toBe('[矢印] ですべる');
    expect(drawn('←→ 向き（Shift で細かく）')).toBe('[←] [→] 向き（ [Shift] で細かく）');
    expect(drawn('Space・Enter 置く')).toBe('[Space] [Enter] 置く');
    expect(drawn('1〜8 足をえらぶ')).toBe('[1〜8] 足をえらぶ');
    expect(drawn('歩く、Z もどす')).toBe('歩く [Z] もどす');
  });
  it('leaves alone what only looks like one', () => {
    expect(drawn('Space × → ねこ → 空')).toBe('[Space] × → ねこ → 空');
    expect(drawn('数字キー 0〜9 で 0〜90%')).toBe('数字キー [0〜9] で 0〜90%');
    expect(drawn('同じ番号（例 7-3021）で同じ盤')).toBe('同じ番号（例 7-3021）で同じ盤');
  });
});
