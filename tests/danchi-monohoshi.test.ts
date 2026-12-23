import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import vm from 'node:vm';
import { describe, expect, it } from 'vitest';

/**
 * 「三号棟の物干し」: a number is a day, and people keep numbers. The page is run with a canvas that only writes down what it is
 * told to draw, so one more random call, or one line drawn differently, shows as another sum.
 */
const DIR = join(import.meta.dirname, '../public/art/danchi-monohoshi');
const html = readFileSync(join(DIR, 'index.html'), 'utf8');
const inline = html.match(/<script>\n([\s\S]*)<\/script>/)![1]!;
const ame = readFileSync(join(DIR, 'ame.js'), 'utf8');

function draw(search: string) {
  const log: string[] = [];
  const context = (canvas: object) => {
    const kept: Record<string, unknown> = { canvas };
    return new Proxy(kept, {
      get: (_, key: string) => {
        if (key in kept) return kept[key];
        if (key === 'measureText') return (t: string) => ({ width: t.length * 10 });
        return (...args: unknown[]) => { log.push(`${key}(${args.map((a) => (typeof a === 'number' ? Math.round(a * 1000) / 1000 : typeof a === 'string' ? a : typeof a)).join()})`); return { addColorStop: (o: number, c: string) => log.push(`stop ${o} ${c}`) }; };
      },
      set: (_, key: string, value) => { kept[key] = value; log.push(`${key}=${typeof value === 'object' ? 'paint' : value}`); return true; },
    });
  };
  const canvas = (): any => { const c: any = { width: 0, height: 0, setAttribute: (k: string, v: string) => { c[k] = v; }, addEventListener() {}, getBoundingClientRect: () => ({ left: 0, top: 0, width: 1200, height: 900 }) }; const x = context(c); c.getContext = () => x; return c; };
  const page = canvas(), window: Record<string, any> = {};
  const world = vm.createContext({ window, location: { search }, URLSearchParams, document: { getElementById: () => page, createElement: canvas } });
  vm.runInContext(ame, world);
  const real = window.AME; let day: any = null;
  window.AME = (k: unknown) => (day = real(k));
  vm.runInContext(inline, world);
  return { sum: createHash('sha1').update(log.join('\n')).digest('hex').slice(0, 12), label: page['aria-label'] as string, day };
}

/** Taken from the version before the rainy days were drawn (2026-12-24): fine and cloudy days, the repair, sixteen Julys. */
const KEPT: Record<string, string> = {
  '1': '356c474c05db',
  '1000': '7f3ae0868221',
  '200': '00d622c9b82b',
  '200&room=7': 'a933ddf21f2e',
  '2222': '4470800905ef',
  '4800': '82d2c4c81070',
  '5555': 'bf18043f6fb7',
  '7777': 'a1402dd38c54',
  '9998': '84015f1e7691',
  '9999&room=30': '62a4e55fedb6',
};

describe('三号棟の物干し', () => {
  it.each(Object.entries(KEPT))('draws ?seed=%s as it always has', (n, sum) => {
    const { sum: now, day } = draw(`?seed=${n}`);
    expect(day).toBeNull();
    expect(now).toBe(sum);
  });

  it('has nobody small at home alone, and washing left out only where nobody could take it in', () => {
    const wet = Array.from({ length: 40 }, (_, i) => 60 + i * 247).map((n) => draw(`?seed=${n}`)).filter((d) => d.day);
    expect(wet.length).toBeGreaterThan(5);
    for (const { day, label } of wet) {
      expect(label).toContain('の夕方');
      const homes = day.homes.filter(Boolean);
      expect(day.lights / homes.length).toBeGreaterThan(0.4); // never again a dark, empty building
      for (const h of homes) {
        expect(h.lit).toBe(h.home.length > 0);
        if (h.home.some((q: any) => q.age < 6)) expect(h.home.some((q: any) => q.age >= 10)).toBe(true);
        if (h.forgot) expect(h.lit).toBe(false);
        for (const q of h.home) expect(h.live).toContain(q);
      }
    }
  }, 60_000);

  it('draws a wet day the same every time', () => {
    expect(draw('?seed=2256').sum).toBe(draw('?seed=2256').sum);
  });
});
