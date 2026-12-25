/**
 * No script of a game uses a name that exists nowhere. 「引き継ぎメモ」 asked for a list that was never imported, on the one
 * button that writes the last episode: it did nothing, for everybody, until a tester got that far (2026-12-25).
 */
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import ts from 'typescript';
import { describe, expect, it } from 'vitest';

const ROOT = join(import.meta.dirname, '../public/play');
const LIB = dirname(ts.getDefaultLibFilePath({}));
/** What every browser has, read out of TypeScript's own lists (checking against them in full takes half a minute). */
const known = new Set<string>(['undefined', 'globalThis', 'arguments']);
for (const f of readdirSync(LIB)) if (/^lib\.(es|dom)/.test(f)) for (const m of readFileSync(join(LIB, f), 'utf8').matchAll(/^\s*(?:declare )?(?:var|let|const|function|class|namespace|type|interface) (\w+)/gm)) known.add(m[1]!);

function missing(slug: string) {
  const dir = join(ROOT, slug);
  const src = new Map<string, string>();
  for (const f of readdirSync(dir)) {
    const text = /\.(js|html)$/.test(f) ? readFileSync(join(dir, f), 'utf8') : '';
    if (f.endsWith('.js')) src.set(join(dir, f), text);
    let n = 0;
    if (f.endsWith('.html')) for (const m of text.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/g)) if (m[2]!.trim() && !m[1]!.includes('json')) src.set(join(dir, `${f}.${n++}.js`), m[2]!);
  }
  // what a script puts on the page for the others: window.X = …, root.X = …
  const shared = new Set([...src.values()].flatMap((s) => [...s.matchAll(/\b(?:window|globalThis|root|self)\.(\w+)\s*=[^=]/g)].map((m) => m[1]!)));
  const opts: ts.CompilerOptions = { allowJs: true, checkJs: true, noEmit: true, noLib: true, types: [], target: ts.ScriptTarget.ESNext, module: ts.ModuleKind.ESNext, moduleResolution: ts.ModuleResolutionKind.Bundler };
  const host = ts.createCompilerHost(opts);
  host.fileExists = (f) => src.has(f) || (f.endsWith('.js') && existsSync(f));
  host.readFile = (f) => src.get(f);
  host.getSourceFile = (f, target) => (src.has(f) ? ts.createSourceFile(f, src.get(f)!, target, true) : undefined);
  const program = ts.createProgram([...src.keys()], opts, host);
  const out = new Set<string>();
  for (const f of src.keys())
    for (const d of program.getSemanticDiagnostics(program.getSourceFile(f))) {
      // 2304 and its relatives: "cannot find name"; 2305 and 2724: a module does not export it
      const text = ts.flattenDiagnosticMessageText(d.messageText, ' ');
      const name = /(?:name|member(?: named)?) '(\w+)'/.exec(text)?.[1];
      const at = (d.file?.text.slice(0, d.start) ?? '').match(/typeof\s+$/);
      if (/^Cannot find name|has no exported member/.test(text) && name && !at && !known.has(name) && !shared.has(name)) out.add(`${f.slice(ROOT.length + 1)}: ${name}`);
    }
  return [...out];
}

describe('the scripts of the games', () => {
  // four parts, so that no single step is long
  const slugs = readdirSync(ROOT).filter((s) => existsSync(join(ROOT, s, 'game.json')));
  it.each([0, 1, 2, 3])('use only names that exist (part %i)', (n) => {
    expect(slugs.length).toBeGreaterThan(60);
    expect(slugs.filter((_, i) => i % 4 === n).flatMap(missing)).toEqual([]);
  }, 30_000);
});
