import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

/** Page scripts stay registered while one goes on through links, so a name one page looks for must not stand on another. */
describe('the script of the home page', () => {
  it('looks for nothing in the whole document that another page has as well', () => {
    const home = readFileSync('src/pages/index.astro', 'utf8');
    const asked = [...home.matchAll(/document\.querySelector(?:All)?(?:<[^>]*>)?\('\[(data-[a-z-]+)\]'\)/g)].map((m) => m[1]!);
    expect(asked).toContain('data-home-next');
    const others = readdirSync('src/pages', { recursive: true, encoding: 'utf8' }).filter((f) => f.endsWith('.astro') && f !== 'index.astro').map((f) => `src/pages/${f}`);
    const parts = readdirSync('src/components').filter((f) => f.endsWith('.astro') && !home.includes(`<${f.slice(0, -6)}`)).map((f) => `src/components/${f}`);
    // On /log/ it once took the whole room of the hut for its own clock, and wrote over it.
    const clash = [...others, ...parts].flatMap((f) => {
      const body = readFileSync(f, 'utf8').replace(/<script[\s\S]*?<\/script>/g, '');
      return asked.filter((a) => new RegExp(`\\s${a}(?=[\\s=>/])`).test(body)).map((a) => `${f}: ${a}`);
    });
    expect(clash).toEqual([]);
  });
});
