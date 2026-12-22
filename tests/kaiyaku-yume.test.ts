import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { describe, expect, it } from 'vitest';

// 「解約ボタンはどこですか」の2社目。index.html の道具のかわりに、決まった順の乱数だけを渡して読みこむ
const src = readFileSync('public/play/kaiyaku/yume.js', 'utf8');
const box = {
  deck: [] as string[],
  mulberry32: (seed: number) => () => {
    seed = (seed * 16807 + 11) % 2147483647;
    return seed / 2147483647;
  },
  shuffle: <T>(a: T[], r: () => number) => a.map((v) => [r(), v] as const).sort((x, y) => x[0] - y[0]).map((x) => x[1]),
};
const y = runInNewContext(`${src};({ yumeBuild, round: () => ({ deck, ...Y }), YUME_SCREENS, YUME_PATTERNS, YUME_STAGES, DREAMS, YEN })`, box);

describe('ゆめの定期便', () => {
  it('has a screen and an explanation for every trick', () => {
    const keys = y.YUME_PATTERNS.map((p: string[]) => p[0]);
    for (const s of [...y.YUME_STAGES, 'asa']) {
      expect(typeof y.YUME_SCREENS[s]).toBe('function');
      expect(keys).toContain(s);
    }
  });

  it('can always be left: five different tricks, the right dream among the four, the turn inside the five questions', () => {
    for (let n = 1; n <= 300; n++) {
      y.yumeBuild(n);
      const r = y.round();
      expect(new Set(r.deck).size).toBe(5);
      expect(r.four).toContain(r.tonight);
      expect(r.links).toContain('さめる');
      expect(r.flip).toBeGreaterThanOrEqual(2);
      expect(r.flip).toBeLessThan(5);
    }
  });

  it('draws a picture for every dream that can be charged for', () => {
    for (const k of Object.keys(y.YEN)) expect(y.DREAMS[k][1]).toContain('<');
  });
});
