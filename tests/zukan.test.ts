import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { CLIFF, G_MIRANDA, ITEMS, byLight, byTrain, codeOf, fallTime, fallen, itemOf, round, zukanPath } from '../src/lib/zukan/items';
import { SPECIMENS, fragment } from '../src/lib/zukan/shader';
import { SEA, byLift, onHand, pressure, seaCode, seaOf, seaPath } from '../src/lib/zukan/umi';
import { UMI, umiFragment } from '../src/lib/zukan/umi-shader';

describe('マニアック図鑑', () => {
  it('has a specimen, a still picture and a source for everything, nearest first', () => {
    expect(ITEMS.map((i) => i.slug).toSorted()).toEqual(Object.keys(SPECIMENS).toSorted());
    ITEMS.forEach((item, i) => {
      expect(existsSync(`public/zukan/${item.slug}.jpg`), `${item.slug}: node scripts/zukan-thumbs.mjs`).toBe(true);
      expect(item.source.url).toMatch(/^https:\/\//);
      expect(fragment(item.slug)).toContain('void main()');
      if (i) expect(item.km).toBeGreaterThanOrEqual(ITEMS[i - 1]!.km - 4e8);
      expect(itemOf(item.slug)).toBe(item);
    });
    expect(codeOf(ITEMS[0]!)).toBe('U-01');
    expect(zukanPath('/', 'pan')).toBe('/zukan/pan/');
  });
  it('says how long the train and the light take', () => {
    expect(byTrain(9.5 * 149_600_000)).toBe('510年');
    expect(byLight(9.5 * 149_600_000)).toBe('1時間19分');
    expect(byLight(149_600_000)).toBe('8分');
    expect(byLight(750 * 9.4607e12)).toBe('750年');
    expect([round(42), round(1234), round(12_345), round(6e8), round(2.36e15)]).toEqual(['42', '1,230', '1.2万', '6億', '2,360兆']);
  });
  it('takes about twelve minutes to fall down the cliff of Miranda', () => {
    const t = fallTime(CLIFF, G_MIRANDA);
    expect(t / 60).toBeCloseTo(11.86, 1);
    expect(fallen(t, G_MIRANDA).m).toBeCloseTo(CLIFF);
    expect(fallen(t, G_MIRANDA).kmh).toBeGreaterThan(195);
    // What the page says on the way down
    expect(fallen(4, G_MIRANDA).m).toBeLessThan(1);
    expect(Math.round(fallen(40, G_MIRANDA).m)).toBe(63);
    expect(fallen(300, G_MIRANDA).m).toBeLessThan(CLIFF / 4);
  });
  it('goes down the sea in order, each with a picture, a source and words for the dark', () => {
    expect(SEA.map((i) => i.slug).toSorted()).toEqual(Object.keys(UMI).toSorted());
    SEA.forEach((item, i) => {
      expect(existsSync(`public/zukan/umi/${item.slug}.jpg`), item.slug).toBe(true);
      expect(item.source.url).toMatch(/^https:\/\//);
      expect(item.dark.length).toBeGreaterThan(5);
      expect(umiFragment(item.slug)).toContain('void main()');
      if (i) expect(item.m).toBeGreaterThan(SEA[i - 1]!.m);
      expect(seaOf(item.slug)).toBe(item);
    });
    expect(seaCode(SEA[1]!)).toBe('D-02');
    expect(seaPath('/', 'cup')).toBe('/zukan/umi/cup/');
    expect(pressure(5000)).toBe(501);
    expect(Math.round(onHand(1000))).toBe(16);
    expect(byLift(600)).toBe(10);
  });
});
