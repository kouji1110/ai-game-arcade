import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

// The puzzles open on the same kind of poster (review, 2026-12-23: 「はじめの画面に3つの流儀」).
// Games are self-contained, so each keeps its own copy of the sheet; this keeps the copies the same.
const PLAY = join(import.meta.dirname, '../public/play');
const sheet = readFileSync(join(import.meta.dirname, '../templates/title.css'), 'utf8');
const posters = readdirSync(PLAY).filter((slug) => existsSync(join(PLAY, slug, 'title.css')));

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

  it('hangs its poster whole, with the colours of the wall beside it, or keeps a picture of its own', () => {
    const section = html.match(/<section[^>]*id="title"[^>]*>/)![0];
    if (!/poster hung/.test(section)) return;
    expect(section).toMatch(/--sheet: #[0-9a-f]{6}; .*--sheet-ink: #(ffffff|0f1014)/);
    expect(html).toMatch(/<div class="poster-art" aria-hidden="true"><img src="poster\.jpg" alt=""/);
    // The title stands in the picture only, so the heading has to stay for people who cannot see it.
    expect(html).toMatch(/<h1[^>]*>[^]+?<\/h1>/);
  });
});
