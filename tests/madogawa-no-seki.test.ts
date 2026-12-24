import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import vm from 'node:vm';
import { describe, expect, it } from 'vitest';

/** 「窓側の席」: every light has somebody under it, and a number is the same land on every device. */
const window: Record<string, any> = {};
const context = vm.createContext({ window });
for (const f of ['who.js', 'land.js']) vm.runInContext(readFileSync(join(import.meta.dirname, '../public/art/madogawa-no-seki', f), 'utf8'), context);
const { WHO, PAIRS, SEASON } = window.WHO as { WHO: string[][]; PAIRS: string[][]; SEASON: { days: string[]; who: string[][] }[] };

describe('窓側の席', () => {
  it('has whole lines that fit on the card, none of them twice', () => {
    const all = [...WHO, ...SEASON.flatMap((s) => s.who)];
    for (const l of all) expect(l, l.join('|')).toHaveLength(4);
    for (const p of PAIRS) expect(p, p.join('|')).toHaveLength(6);
    const texts = [...all.map((l) => l[3]!), ...PAIRS.flatMap((p) => [p[3]!, p[5]!])];
    expect(new Set(texts).size).toBe(texts.length);
    for (const t of texts) expect([...t].length, t).toBeLessThanOrEqual(42);
  });

  it('knows somebody for every kind of light at every hour', () => {
    for (const kind of ['h', 't', 's', 'b', 'c', 'r']) for (const hour of ['e', 'n', 'm']) {
      expect(WHO.filter((l) => l[0] === kind && (l[1] === 'a' || l[1] === hour)).length, kind + hour).toBeGreaterThanOrEqual(kind === 'h' || kind === 't' ? 8 : 3);
    }
  });

  it.each([1, 2, 3, 4, 5])('No.%i is one land: the same twice, nobody in the sea, the torch in sight', (seed) => {
    const a = window.LAND.make(seed), b = window.LAND.make(seed);
    expect(a.count).toBe(b.count);
    expect(Array.from(a.x)).toEqual(Array.from(b.x));
    expect(a.count).toBeGreaterThan(12000);
    expect(a.count).toBeLessThan(45000);
    let wet = 0, asleep = 0, homes = 0;
    for (let i = 0; i < a.count; i++) {
      if (a.kind[i] !== 0) continue;
      homes++;
      if (a.height(a.x[i], a.d[i]) < 0) wet++;
      if (a.off[i] < 1560) asleep++;
    }
    expect(wet).toBeLessThanOrEqual(1);
    // by two in the morning most homes are dark, and some are not
    expect(asleep / homes).toBeGreaterThan(0.7);
    expect(asleep / homes).toBeLessThan(0.95);
    expect(a.d[a.torch]).toBeGreaterThan(3000);
    expect(a.d[a.torch]).toBeLessThan(4800);
  });
});
