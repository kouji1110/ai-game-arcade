import { describe, expect, it } from 'vitest';
import { ITEMS, trainYears } from '../src/lib/zukan/items';
import { GAPS, LENGTH, LUNCH, lunchOf, pastOf, scrollOf, whereAt, yearsAt } from '../src/lib/zukan/train';

describe('宇宙行きの新幹線', () => {
  it('stops at every thing, nearest first, and stands still there for a while', () => {
    expect(GAPS).toHaveLength(ITEMS.length);
    ITEMS.forEach((item, i) => {
      if (i) expect(item.km).toBeGreaterThanOrEqual(ITEMS[i - 1].km);
      expect(whereAt(scrollOf(i + 1))).toBe(i + 1);
      expect(whereAt(scrollOf(i + 1) - 0.05)).toBe(i + 1);
    });
    expect(whereAt(-1)).toBe(0);
    expect(whereAt(LENGTH + 5)).toBe(ITEMS.length);
  });

  it('counts years that only grow, and the right ones at each stop', () => {
    expect(yearsAt(0)).toBe(0);
    ITEMS.forEach((item, i) => expect(yearsAt(i + 1) / trainYears(item.km)).toBeCloseTo(1, 6));
    for (let p = 0.1; p <= ITEMS.length; p += 0.1) expect(yearsAt(p)).toBeGreaterThanOrEqual(yearsAt(p - 0.1) - 1e-6);
  });

  it('says what was going on as long ago', () => {
    expect(ITEMS.map((i) => pastOf(trainYears(i.km)))).toEqual([
      '江戸時代のまん中', ...Array(5).fill('戦国時代'), '清少納言が「枕草子」を書いていたころ', '弥生時代。米づくりが広がるころ', '古代オリンピックが始まって30年ほど',
      '恐竜があらわれてまもないころ', '空気にまだ酸素がほとんどないころ', '太陽も地球も、まだないころ', ...Array(2).fill('まだ宇宙がない（始まりは138億年前）'),
      'まだ宇宙がない。宇宙の年齢の4.4倍', 'まだ宇宙がない。宇宙の年齢の6.4倍', 'まだ宇宙がない。宇宙の年齢の15万倍', 'まだ宇宙がない。宇宙の年齢の17万倍',
    ]);
  });

  it('has a drawing of the lunch for every age, and shows them all on the way', () => {
    expect(new Set([0, ...ITEMS.map((i) => trainYears(i.km))].map(lunchOf))).toEqual(new Set(LUNCH.keys()));
  });
});
