import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { listPages, sitemapXml, writeSitemap } from '../scripts/lib/sitemap.mjs';

function page(root: string, path: string, html = '<html></html>') {
  mkdirSync(join(root, path), { recursive: true });
  writeFileSync(join(root, path, 'index.html'), html);
}

describe('sitemap', () => {
  it('lists pages but not noindex pages or game files', () => {
    const root = mkdtempSync(join(tmpdir(), 'sitemap-'));
    page(root, '');
    page(root, 'games/daiya');
    page(root, 'play/daiya');
    page(root, 'art/kumori');
    page(root, 'mysteries/x/gm', '<meta name="robots" content="noindex" />');
    expect(listPages(root)).toEqual(['', 'games/daiya/']);
    expect(writeSitemap(root, 'https://ai.degucha.com/')).toBe(2);
    const xml = readFileSync(join(root, 'sitemap.xml'), 'utf8');
    expect(xml).toContain('<loc>https://ai.degucha.com/games/daiya/</loc>');
    expect(xml).not.toContain('/gm/');
  });

  it('escapes URLs', () => {
    expect(sitemapXml('https://a.b', ['x&y/'])).toContain('<loc>https://a.b/x&amp;y/</loc>');
  });
});
