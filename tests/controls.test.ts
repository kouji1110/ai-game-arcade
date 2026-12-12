import { describe, expect, it } from 'vitest';
import { controlRows } from '../src/lib/controls';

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
