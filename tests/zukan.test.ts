import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { CLIFF, G_MIRANDA, ITEMS, byLight, byTrain, codeOf, fallTime, fallen, itemOf, round, zukanPath } from '../src/lib/zukan/items';
import { SPECIMENS, fragment } from '../src/lib/zukan/shader';
import { SEA, byLift, onHand, pressure, seaCode, seaOf, seaPath } from '../src/lib/zukan/umi';
import { UMI, umiFragment } from '../src/lib/zukan/umi-shader';
import { DARK_FROM, HAIR, MICRO, WAVES, farText, hairFor, isBeyond, length, lengthText, lightLeft, microCode, microOf, microPath, perMilli } from '../src/lib/zukan/mikuro';
import { MIKURO, mikuroFragment } from '../src/lib/zukan/mikuro-shader';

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
      for (const k of ['', '-dark']) expect(existsSync(`public/zukan/umi/${item.slug}${k}.jpg`), `${item.slug}${k}`).toBe(true);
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
  it('gets smaller and smaller in the third volume, each with two pictures, a source and what is guessed in it', () => {
    expect(MICRO.map((i) => i.slug).toSorted()).toEqual(Object.keys(MIKURO).toSorted());
    expect(MICRO.length).toBeGreaterThanOrEqual(10);
    MICRO.forEach((item, i) => {
      for (const kind of ['webp', 'jpg']) expect(existsSync(`public/zukan/mikuro/${item.slug}.${kind}`), `${item.slug}: node scripts/zukan-thumbs.mjs`).toBe(true);
      // Every button has its finished picture, for devices that cannot work the thing out
      for (const k of [...(item.act ? ['-act'] : []), ...(isBeyond(item) ? ['-paint', '-act-paint'].slice(0, item.act ? 2 : 1) : [])]) expect(existsSync(`public/zukan/mikuro/${item.slug}${k}.webp`), `${item.slug}${k}`).toBe(true);
      for (const s of [item.source, ...(item.more ?? [])]) expect(s.url).toMatch(/^https:\/\//);
      expect(item.drawn.length).toBeGreaterThan(20);
      expect(mikuroFragment(item.slug)).toContain('void main()');
      // The whole thing fits in its picture, and a picture never shows more than the one before it
      expect(item.span).toBeGreaterThan(item.m);
      if (i) {
        expect(item.m).toBeLessThan(MICRO[i - 1]!.m);
        expect(item.span).toBeLessThanOrEqual(MICRO[i - 1]!.span);
      }
      expect(microOf(item.slug)).toBe(item);
    });
    // From a grain of salt to less than 100 nm, across the edge of light
    expect(MICRO[0]!.m).toBeGreaterThan(HAIR);
    expect(MICRO.at(-1)!.m).toBeLessThan(100e-9);
    expect(MICRO.filter(isBeyond).map((i) => i.slug)).toEqual(['tabako', 'phage', 'kaze']);
    expect([microCode(MICRO[1]!), microPath('/', 'kaze')]).toEqual(['M-02', '/zukan/mikuro/kaze/']);
  });
  it('says small lengths in everyday words', () => {
    expect([0.014, 0.0014, 0.0004, 80e-6, 7.5e-6, 0.3e-6, 30e-9, 8.5e-9].map(lengthText)).toEqual(['1.4cm', '1.4mm', '0.4mm', '100分の8ミリ', '1000分の7.5ミリ', '1万分の3ミリ', '10万分の3ミリ', '100万分の8.5ミリ']);
    expect(length(9.99e-6)).toEqual({ pre: '100分の', n: '1', unit: 'ミリ' });
  });
  it('knows how thick a hair looks when you are as small as the thing', () => {
    expect(farText(hairFor(HAIR))).toBe('1.7m');
    expect(['shio', 'sekkekkyuu', 'tabako', 'kaze'].map((s) => farText(hairFor(microOf(s)!.m)))).toEqual(['34cm', '18m', '453m', '4.5km']);
    // What is said about them
    expect(hairFor(microOf('tabako')!.m)).toBeGreaterThan(333);
    expect(hairFor(microOf('phage')!.m)).toBeGreaterThan(634);
    expect(hairFor(microOf('kaze')!.m)).toBeGreaterThan(3776);
    expect(['rinpun', 'gaso'].map((s) => farText(hairFor(microOf(s)!.m)))).toEqual(['68cm', '2.5m']);
    // 1インチに460つぶ
    expect(Math.round((0.0254 / 460) * 1e6)).toBe(55);
    expect([perMilli(400e-6), perMilli(7.5e-6), perMilli(30e-9)]).toEqual([2.5, 133, 33300]);
    // 塩ひとつぶの1辺に、1万3千個 / 280京個 (0.282 nm between two neighbours)
    expect(Math.round(microOf('shio')!.m / microOf('kaze')!.m / 1000)).toBe(13);
    expect((microOf('shio')!.m / 0.282e-9) ** 3 / 1e16).toBeCloseTo(285, -1);
  });
  it('takes the light away red first, and leaves none beyond the shortest wave', () => {
    expect(lightLeft(2e-6)).toEqual([1, 1, 1]);
    const [r, g, v] = lightLeft(0.55e-6);
    expect(r).toBeLessThan(g);
    expect(g).toBeLessThan(v);
    expect(lightLeft(0.3e-6)).toEqual([0, 0, 0]);
    expect(DARK_FROM).toBeLessThan(WAVES.violet);
  });
});
