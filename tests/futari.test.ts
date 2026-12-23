import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { ART } from '../src/lib/futari/art';
import { MOMENTS, momentsOf } from '../src/lib/futari/moments';

const life = (slug: string) => readFileSync(new URL(`../src/content/lives/${slug}.md`, import.meta.url), 'utf8');

describe('ふたりの目で', () => {
  it('has a picture for both people of every moment, the shared thing in yellow in each', () => {
    expect(Object.keys(ART).toSorted()).toEqual(MOMENTS.map((m) => m.id).toSorted());
    for (const [id, [a, b]] of Object.entries(ART))
      for (const svg of [a(), b()]) {
        expect(svg, id).toContain('var(--y)');
        expect(svg, id).not.toMatch(/NaN|undefined/);
      }
  });

  it('quotes a line that is still in the life, in that very year', () => {
    for (const m of MOMENTS)
      for (const e of [m.left, m.right]) {
        const text = life(e.slug);
        const age = m.year - Number(/^born: (\d+)/m.exec(text)![1]);
        if (!e.line) continue;
        const year = text.split(/\n\s+- age: /).find((y) => y.startsWith(`${age}\n`)) ?? '';
        const hits = year.split('\n').filter((l) => l.includes(e.line!));
        expect(hits.length, `${m.id}: ${e.slug} ${age}歳「${e.line}」`).toBe(1);
      }
  });

  it('runs in the order of the years and finds a person’s moments', () => {
    const years = MOMENTS.map((m) => m.year);
    expect(years).toEqual(years.toSorted((a, b) => a - b));
    expect(momentsOf('toma-kautu').map((m) => m.id)).toEqual(['ooshio', 'hikari']);
    expect(momentsOf('nguyen-thi-thu').map((m) => m.id)).toEqual(['ikura', 'tetsu']);
  });
});
