import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return files(path);
    return /\.(astro|css)$/.test(name) ? [path] : [];
  });
}

describe('type scale', () => {
  it('uses the --fs-* steps instead of raw rem font sizes', () => {
    const raw = files('src').flatMap((file) =>
      [...readFileSync(file, 'utf8').matchAll(/font-size:\s*[0-9.]+rem(?![\w(])/g)].map((m) => `${file}: ${m[0]}`),
    );
    expect(raw).toEqual([]);
  });

  it('defines every step it uses', () => {
    const css = readFileSync('src/styles/tokens.css', 'utf8');
    const defined = new Set([...css.matchAll(/--fs-([\w-]+):/g)].map((m) => m[1]));
    const used = new Set(
      files('src').flatMap((file) => [...readFileSync(file, 'utf8').matchAll(/var\(--fs-([\w-]+)\)/g)].map((m) => m[1])),
    );
    expect([...used].filter((name) => !defined.has(name))).toEqual([]);
    expect(defined.size).toBeLessThanOrEqual(9);
  });
});
