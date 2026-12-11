import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { artworkSchema } from '../src/lib/artwork-schema';
import { SEED_MAX, parseSeed, printLabel, publishedArtworks, seedFrom } from '../src/lib/artworks';
import { isValidSlug } from '../src/lib/game-schema';
import { kindsOf } from '../src/lib/devlog';
import { artFilePath, artworkPath, galleryPath, sectionOf } from '../src/lib/paths';

const work = (id: string, date: string, draft = false) => ({
  id,
  data: { title: id, publishedAt: new Date(date), draft },
});

describe('artwork helpers', () => {
  it('lists published works newest first', () => {
    const list = publishedArtworks([work('a', '2026-12-01'), work('b', '2026-12-05'), work('c', '2026-12-09', true)]);
    expect(list.map((w) => w.id)).toEqual(['b', 'a']);
  });

  it('reads only seeds in range', () => {
    expect(parseSeed('?seed=42')).toBe(42);
    expect(parseSeed(`?seed=${SEED_MAX}`)).toBe(SEED_MAX);
    for (const bad of ['', '?seed=', '?seed=0', '?seed=10000', '?seed=-3', '?seed=1.5', '?seed=abc']) {
      expect(parseSeed(bad)).toBeUndefined();
    }
  });

  it('maps random numbers to seeds and labels them', () => {
    expect(seedFrom(0)).toBe(1);
    expect(seedFrom(0.99999999)).toBe(SEED_MAX);
    expect(printLabel(42)).toBe('第0042刷');
  });

  it('builds paths and knows the section', () => {
    expect(galleryPath('/b/')).toBe('/b/gallery/');
    expect(artworkPath('/b/', 'x')).toBe('/b/gallery/x/');
    expect(artworkPath('/b/', 'x', 7)).toBe('/b/gallery/x/?seed=7');
    expect(artFilePath('/b/', 'x')).toBe('/b/art/x/index.html');
    expect(artFilePath('/b/', 'x', 'thumbnail.jpg')).toBe('/b/art/x/thumbnail.jpg');
    expect(sectionOf('/b/', '/b/gallery/x/')).toBe('gallery');
    expect(kindsOf('新コンテンツ「展示室」')).toEqual(['art']);
  });
});

const ART_DIR = join(import.meta.dirname, '../public/art');
const dirs = readdirSync(ART_DIR).filter((name) => statSync(join(ART_DIR, name)).isDirectory());

describe.each(dirs)('artwork "%s"', (slug) => {
  const dir = join(ART_DIR, slug);
  const raw = JSON.parse(readFileSync(join(dir, 'work.json'), 'utf8'));
  const html = readFileSync(join(dir, 'index.html'), 'utf8');

  it('has a valid folder name and work.json', () => {
    expect(isValidSlug(slug)).toBe(true);
    const result = artworkSchema.safeParse(raw);
    expect(result.success, JSON.stringify(result.error?.issues)).toBe(true);
    expect(existsSync(join(dir, raw.thumbnail))).toBe(true);
  });

  it('is self-contained and reads its seed from the URL', () => {
    expect(html).not.toMatch(/(src|href)=["']\/(?!\/)/);
    expect(html).not.toMatch(/<script[^>]+src=["'](https?:)?\/\//);
    expect(html).not.toMatch(/fetch\(|XMLHttpRequest/);
    expect(html).toMatch(/get\('seed'\)/);
    expect(html).toMatch(/<canvas/);
  });
});
