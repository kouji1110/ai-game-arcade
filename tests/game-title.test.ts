import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

// The puzzles open on the same kind of poster (review, 2026-12-23: 「はじめの画面に3つの流儀」).
// Games are self-contained, so each keeps its own copy of the sheet; this keeps the copies the same.
const PLAY = join(import.meta.dirname, '../public/play');
const sheet = readFileSync(join(import.meta.dirname, '../templates/title.css'), 'utf8');
const posters = readdirSync(PLAY).filter((slug) => existsSync(join(PLAY, slug, 'title.css')));

const light = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0);
const contrast = (a: string, b: string) => {
  const [x, y] = [light(a), light(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
};

describe.each(posters)('the first screen of %s', (slug) => {
  const html = readFileSync(join(PLAY, slug, 'index.html'), 'utf8');

  it('uses the shared sheet as it is', () => {
    expect(readFileSync(join(PLAY, slug, 'title.css'), 'utf8')).toBe(sheet);
    expect(html).toContain('href="title.css"');
  });

  it('has a title, a picture and one main button', () => {
    const title = html.slice(html.search(/id="title"/));
    expect(title).toMatch(/class="poster-head"/);
    expect(title).toMatch(/class="poster-art"/);
    expect(title.match(/class="poster-btn main"/g)).toHaveLength(1);
  });

  // The review of 2026-12-25: the same yellow pill under every poster made all of them look alike.
  it('makes its main button of something in its own poster, and its word can be read on it', () => {
    const css = readdirSync(join(PLAY, slug)).filter((f) => f.endsWith('.css') && f !== 'title.css').map((f) => readFileSync(join(PLAY, slug, f), 'utf8')).join('\n');
    expect(css).toMatch(/--btn: |\.poster-btn(\.main)? \{/);
    for (const [face, ink] of [['--btn', '--btn-ink'], ['--btn2', '--btn2-ink']]) {
      const [a, b] = [face, ink].map((name) => css.match(new RegExp(`^  ${name}: (#[0-9a-f]{6});`, 'm'))?.[1]);
      if (a && b) expect(contrast(a, b), `${face} ${a} ${b}`).toBeGreaterThan(4.5);
    }
  });

  it('hangs its poster whole, with the colours of the wall beside it, or keeps a picture of its own', () => {
    const section = html.match(/<section[^>]*id="title"[^>]*>/)![0];
    if (!/poster hung/.test(section)) return;
    expect(section).toMatch(/--sheet: #[0-9a-f]{6}; .*--sheet-ink: #(ffffff|0f1014)/);
    expect(html).toMatch(/<div class="poster-art" aria-hidden="true"><img src="poster\.jpg" alt=""/);
    // The title stands in the picture only, so the heading has to stay for people who cannot see it.
    expect(html).toMatch(/<h1[^>]*>[^]+?<\/h1>/);
  });
});
