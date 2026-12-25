import { describe, expect, it } from 'vitest';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

// CLAUDE.md is read in full at the start of every run. Notes about single
// works live in docs/works/ (moved there on 2026-12-26), so that each run
// reads only what it needs.
const root = process.cwd();
const works = join(root, 'docs/works');

describe('CLAUDE.md stays small', () => {
  it('is under 60 KB', () => {
    expect(statSync(join(root, 'CLAUDE.md')).size).toBeLessThan(60 * 1024);
  });

  it('names every file of docs/works it points at', () => {
    const text = readFileSync(join(root, 'CLAUDE.md'), 'utf8');
    const top = readdirSync(works).filter((f) => f.endsWith('.md'));
    const missing = top.filter((f) => !text.includes(`\`${f}\``) && !text.includes(`docs/works/${f}`));
    expect(missing).toEqual([]);
  });
});

describe('docs/works notes belong to works that exist', () => {
  const check = (sub: string, exists: (slug: string) => boolean) => {
    const dir = join(works, sub);
    const slugs = existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith('.md')).map((f) => f.slice(0, -3)) : [];
    return slugs.filter((s) => !exists(s));
  };
  it('games', () => {
    expect(check('games', (s) => existsSync(join(root, 'public/play', s, 'game.json')))).toEqual([]);
  });
  it('artworks', () => {
    expect(check('art', (s) => existsSync(join(root, 'public/art', s, 'work.json')))).toEqual([]);
  });
  it('tools', () => {
    expect(check('tools', (s) => existsSync(join(root, 'src/pages/tools', `${s}.astro`)) || existsSync(join(root, 'src/pages/tools', s)))).toEqual([]);
  });
});
