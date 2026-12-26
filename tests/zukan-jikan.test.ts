import { describe, expect, it } from 'vitest';
import { LEVELS, YEAR, meanwhile, sayTime, follow, levelAt, whereAt } from '../src/lib/zukan/jikan';
import { LIFE, catAt, lookAt, mixLook, seasonAt, sitting, skyAt, woodAt } from '../src/lib/zukan/jikan-scene';

describe('図鑑「時間」', () => {
  it('goes from the shortest second to the longest, and the counter says each as its heading does', () => {
    LEVELS.reduce((a, b) => { expect(b.rate).toBeGreaterThan(a.rate); return b; });
    for (const l of LEVELS) expect(sayTime(l.rate)).toBe(l.time);
    expect([sayTime(2e-7), sayTime(90), sayTime(YEAR * 2.6e6)]).toEqual(['500万分の1秒', '1.5分', '260万年']);
  });

  it('always comes to rest on a level, wherever the page is left', () => {
    for (let way = -1; way < 16; way += 0.13) {
      let p = 6;
      for (let n = 0; n < 60 * 4; n++) p = follow(p, levelAt(way), 1 / 60);
      const { i, mix, rate } = whereAt(p);
      expect([0, 1]).toContain(mix);
      expect(sayTime(rate)).toBe(LEVELS[i + mix]!.time);
    }
    expect(whereAt(4.5).rate).toBeCloseTo(Math.sqrt(LEVELS[4]!.rate * LEVELS[5]!.rate));
    expect(whereAt(99)).toMatchObject({ i: LEVELS.length - 2, mix: 1 });
  });

  it('shows by day what the clock says, and by the seasons what the tree does', () => {
    expect([skyAt(0).light, skyAt(12).light, skyAt(36).light]).toEqual([0, 1, 1]);
    expect(seasonAt(0.3)).toMatchObject({ leaves: 1, fruit: 0, snow: 0 });
    expect(seasonAt(0.82)).toMatchObject({ leaves: 0, fruit: 0, snow: 1 });
    expect(catAt(7)).toBeLessThan(catAt(16));
  });

  it('has two or three generations on the veranda, and nobody older than a life', () => {
    for (let t = 0; t < 60; t += 0.3) {
      const now = sitting(t);
      expect(now.length).toBeGreaterThanOrEqual(2);
      for (const p of now) expect(p.age).toBeLessThan(LIFE * 10);
    }
  });

  it('lets the wood have the garden for a thousand years, and a house stands at both ends of them', () => {
    expect(woodAt(0)).toMatchObject({ stands: 1, wood: 0 });
    expect(woodAt(5)).toMatchObject({ stands: 0, wood: 1 });
    expect(woodAt(12.9)).toMatchObject({ stands: 1, wood: 0 });
  });

  it('never flickers: no level changes the light of the whole picture more than twice a second', () => {
    LEVELS.forEach((_, i) => {
      let turns = 0;
      const light = (n: number) => lookAt(i, n / 60).light;
      for (let n = 1; n < 1200; n++) if (Math.sign(light(n + 1) - light(n)) * Math.sign(light(n) - light(n - 1)) < 0) turns++;
      expect(turns / 20, LEVELS[i]!.id).toBeLessThanOrEqual(2.1);
    });
  });

  it('never loses a number between any two looks', () => {
    for (let i = 1; i < LEVELS.length; i++) for (const v of Object.values(mixLook(lookAt(i - 1, 3), lookAt(i, 3), 0.4)).flat()) expect(Number.isFinite(v)).toBe(true);
    expect(meanwhile(60).nail).toBeCloseTo(0.79, 2);
    expect(meanwhile(60).hawaii).toBeCloseTo(1.14, 2);
  });
});
