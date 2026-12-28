import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';

const page = readFileSync('src/pages/stories/[slug].astro', 'utf8');

it('finds the words of every story that stands under the sheet, so that the bookmark is kept', () => {
  const below = page.match(/const below = ([^;]+);/)![1]!.split(' || ');
  const selector = page.match(/'under' in paper\.dataset \? document\.querySelector<HTMLElement>\('([^']+)'\)/)![1]!.split(', ').map((c) => c.slice(1));
  expect(below.length).toBeGreaterThan(5);
  for (const form of below) {
    const name = page.match(new RegExp(`\\{${form} && <(\\w+) `))![1]!;
    const classes = [...readFileSync(`src/components/${name}.astro`, 'utf8').matchAll(/class(?::list)?=(?:"|\{\[?')([\w-]+)/g)].map((m) => m[1]!);
    expect(classes.some((c) => selector.includes(c)), name).toBe(true);
  }
});
