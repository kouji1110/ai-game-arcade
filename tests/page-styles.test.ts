import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join, normalize } from 'node:path';
import { brotliCompressSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';

/**
 * Every page sends global.css and one sheet of its own (`<style is:global>` with `@import`s, in a page or in a
 * part only that page has). These checks read the sources, so they run without a build: the common part stays
 * small, and no page shows a class whose rules it does not send.
 */
const read = (path: string) => readFileSync(path, 'utf8');
const files = readdirSync('src', { recursive: true, encoding: 'utf8' })
  .filter((f) => /\.(astro|ts)$/.test(f))
  .map((f) => join('src', f));
const source = new Map(files.map((f) => [f, read(f)]));
const pages = files.filter((f) => f.endsWith('.astro')).filter((f) => f.startsWith('src/pages/'));
const sheets = readdirSync('src/styles').filter((f) => f.endsWith('.css') && f !== 'global.css');

const importsOf = (css: string) => [...css.matchAll(/@import '(?:\.\.?\/)+(?:styles\/)?([\w-]+\.css)'/g)].map((m) => m[1]!);
const bare = (css: string) => css.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\s+/g, ' ');
const common = importsOf(bare(read('src/styles/global.css')));
const text = (names: readonly string[]) => bare(names.map((n) => read(join('src/styles', n))).join('\n'));

/** A page and everything it is made of: its parts, their scripts and what those import. */
function partsOf(file: string, seen = new Set<string>()): Set<string> {
  if (seen.has(file) || !source.has(file)) return seen;
  seen.add(file);
  for (const m of source.get(file)!.replace(/^\s*import type [^;]*;/gm, '').matchAll(/(?:from|import\() ?'(\.[^']+)'/g)) {
    const to = normalize(join(dirname(file), m[1]!));
    for (const name of [to, `${to}.ts`, `${to}/index.ts`]) partsOf(name, seen);
  }
  return seen;
}
const ownSheet = (page: string) => [...partsOf(page)].flatMap((f) => importsOf(source.get(f)!));

/** What the layout writes into a page itself, only where it shows it (the row of rooms): not a part of every page's sheet. */
const written = [...read('src/layouts/BaseLayout.astro').matchAll(/([\w-]+\.css)\?inline'/g)].map((m) => m[1]!);

const classesIn = (css: string) => new Set([...bare(css).matchAll(/\.([a-zA-Z][\w-]*)/g)].map((m) => m[1]!));
const styled = new Map(sheets.map((f) => [f, classesIn(read(join('src/styles', f)))]));
/** The class names a source file writes: `class="…"`, the strings of `class:list` and `class={…}`, `className = '…'`,
 * `classList.add('…')`. Not the `is-…`: they say how something is, and are styled together with what it is. */
function classesUsed(text: string): string[] {
  const markup = text.replace(/<style\b[\s\S]*?<\/style>/g, '');
  const plain = [...markup.matchAll(/\bclass="([^"]*)"/g)].map((m) => m[1]!);
  const listed = [...markup.matchAll(/\bclass(?::list)?=\{([^\n]*)/g), ...markup.matchAll(/\bclassName(?: =|:) ([^\n]*)/g), ...markup.matchAll(/\bclassList\.\w+\(([^)]*)/g)].flatMap((m) => [...m[1]!.matchAll(/['"`]([\w -]+)['"`]/g)].map((s) => s[1]!));
  return [...plain, ...listed].flatMap((s) => s.split(/\s+/)).filter((name) => name && !name.startsWith('is-'));
}

/** The same letters, another thing: words in a script, and parts of the town's picture that only one page treats in its own way. */
const NOT_MEANT = new Set(['open', 'has', 'clue', 'yamanami', 'yoko-kawa']);

describe('styles of the pages', () => {
  it('keeps what every page sends small', () => {
    expect(common).toEqual(['tokens.css', 'base.css', 'layout.css', 'ui.css', 'bars.css']);
    // 4.7KB on 2026-12-23. What only some pages need belongs into their own sheets.
    expect(brotliCompressSync(text(common)).length).toBeLessThan(5200);
  });

  it('keeps the sheet of each page small', () => {
    // In letters without comments; the home page is the largest, with 36,000 (6KB when sent).
    expect(pages.map((p) => [p, text(ownSheet(p)).length] as const).filter(([, size]) => size > 42_000)).toEqual([]);
  });

  // `?inline` is text, not a sheet: a script puts it into its own box, after everything else.
  it('brings styles in by @import only, so that their order is the one written down', () => {
    for (const [file, text] of source) {
      expect([...text.matchAll(/^import .*\.css(?!\?inline).*$/gm)].map((m) => m[0]).filter((l) => !l.includes('global.css?url')), file).toEqual([]);
    }
  });

  it('uses every file of src/styles', () => {
    const used = new Set([...common, ...written, ...pages.flatMap(ownSheet)]);
    expect(sheets.filter((f) => !used.has(f))).toEqual([]);
  });

  it('sends every page the rules of the classes it shows', () => {
    const missing: string[] = [];
    for (const page of pages) {
      const sheet = [...common, ...written, ...ownSheet(page)].map((f) => styled.get(f)!);
      const missed = new Set<string>();
      for (const part of partsOf(page)) {
        // A part's own `<style>` counts for that part only: a rule about somebody else's class is not that class's look.
        const own = classesIn([...source.get(part)!.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/g)].map((m) => m[1]!).join('\n'));
        for (const name of classesUsed(source.get(part)!)) if (!own.has(name) && !NOT_MEANT.has(name) && !sheet.some((s) => s.has(name))) missed.add(name);
      }
      for (const name of missed) {
        const where = sheets.filter((f) => styled.get(f)!.has(name));
        if (where.length) missing.push(`${page}: .${name} is in ${where.join(', ')}`);
      }
    }
    expect(missing).toEqual([]);
  });

  it('draws no ring round what only scripts give the focus to, as <main> after a page change', () => {
    const css = readFileSync('src/styles/base.css', 'utf8');
    const ring = /:where\(([^{]*)\):focus-visible \{/.exec(css)![1]!;
    expect(ring).toContain("[tabindex]:not([tabindex='-1'])");
    expect(/:where\(\[tabindex='-1'\][^{]*:focus \{([^}]*)\}/.exec(css)![1]).toMatch(/outline: none;\s*box-shadow: none;/);
  });

  it('gives upright words a height Safari knows: 100% of a grid row ran on over the title on an iPhone', () => {
    // uso-papers.css: its parent has a height in pixels (--h).
    const sheets = readdirSync('src/styles').filter((n) => n.endsWith('.css') && n !== 'uso-papers.css');
    const bad = sheets.flatMap((n) => (readFileSync(`src/styles/${n}`, 'utf8').match(/\{[^{}]*\}/g) ?? []).filter((b) => /writing-mode:\s*vertical/.test(b) && /[^-]height:\s*100%/.test(b)).map(() => n));
    expect(bad).toEqual([]);
  });
});
