import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { artworkSchema } from '../src/lib/artwork-schema';
import { SEED_MAX, dailyPrint, darkMat, jstDayKey, parseSeed, printLabel, publishedArtworks, seedFrom, stepSeed } from '../src/lib/artworks';
import nearSpots from '../src/data/art-near.json';
import { isValidSlug } from '../src/lib/game-schema';
import { kindsOf } from '../src/lib/devlog';
import { artFilePath, artworkPath, galleryPath } from '../src/lib/paths';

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
    expect(printLabel(42)).toBe('No.0042');
  });

  it('picks the same daily print for a Japanese calendar day and rotates works', () => {
    expect(jstDayKey(new Date('2026-12-12T14:59:00Z'))).toBe('2026-12-12');
    expect(jstDayKey(new Date('2026-12-12T15:00:00Z'))).toBe('2026-12-13');
    const today = dailyPrint('2026-12-13', 3);
    expect(dailyPrint('2026-12-13', 3)).toEqual(today);
    expect(dailyPrint('2026-12-14', 3).index).toBe((today.index + 1) % 3);
    expect(dailyPrint('2026-12-14', 3).seed).not.toBe(today.seed);
    expect(today.seed).toBeGreaterThanOrEqual(1);
    expect(today.seed).toBeLessThanOrEqual(SEED_MAX);
    expect(dailyPrint('2026-12-13', 0).index).toBe(0);
  });

  it('builds paths and knows the section', () => {
    expect(galleryPath('/b/')).toBe('/b/gallery/');
    expect(artworkPath('/b/', 'x')).toBe('/b/gallery/x/');
    expect(artworkPath('/b/', 'x', 7)).toBe('/b/gallery/x/?seed=7');
    expect(artFilePath('/b/', 'x')).toBe('/b/art/x/index.html');
    expect(artFilePath('/b/', 'x', 'thumbnail.jpg')).toBe('/b/art/x/thumbnail.jpg');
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

  it('has a close look at the picture for the words under it (scripts/art-near.mjs)', () => {
    expect(Object.keys(nearSpots)).toContain(slug);
    expect(existsSync(join(dir, 'near.jpg'))).toBe(true);
    const { more = [] } = (nearSpots as Record<string, { more?: unknown[] }>)[slug]!;
    more.forEach((_, i) => expect(existsSync(join(dir, `near-${i + 2}.jpg`))).toBe(true));
    // three in a row; a row with a hole looks broken
    expect([0, 3]).toContain(more.length);
  });

  it('is self-contained and reads its seed from the URL', () => {
    expect(html).not.toMatch(/(src|href)=["']\/(?!\/)/);
    expect(html).not.toMatch(/<script[^>]+src=["'](https?:)?\/\//);
    expect(html).not.toMatch(/fetch\(|XMLHttpRequest/);
    expect(html).toMatch(/get\('seed'\)/);
    expect(html).toMatch(/<canvas/);
  });

  it('says so in work.json when it reacts to a finger (touch screens ask before handing over swipes)', () => {
    const reacts = /addEventListener\(\s*['"]((pointer|touch|mouse)(down|start|move)|click)['"]/.test(html);
    expect(raw.touch ?? false).toBe(reacts);
  });

  it('shuffles by its own steps, not by sort(): browsers toss a different number of coins there', () => {
    for (const f of readdirSync(dir).filter((n) => /\.(js|html)$/.test(n))) expect(readFileSync(join(dir, f), 'utf8'), f).not.toMatch(/\.sort\(\(\) =>/);
  });

  it('keeps the canvas inside the frame at any size, fullscreen included', () => {
    // A grid or flex body sizes its row to the canvas, so `height: 100%`
    // stops working and a wide screen pushes the picture off the bottom.
    const bodyRule = html.match(/\bbody\s*\{[^}]*\}/g)?.join(' ') ?? '';
    expect(bodyRule).not.toMatch(/display:\s*(grid|flex)/);
    expect(html).toMatch(/canvas\s*\{[^}]*height:\s*100%[^}]*object-fit:\s*contain/);
  });
});

describe('pictures traced from light', () => {
  const traced = dirs.filter((d) => existsSync(join(ART_DIR, d, 'trace.js')));

  it('share one tracer, copied unchanged', () => {
    expect(traced.length).toBeGreaterThanOrEqual(4);
    const first = readFileSync(join(ART_DIR, traced[0]!, 'trace.js'), 'utf8');
    for (const d of traced) expect(readFileSync(join(ART_DIR, d, 'trace.js'), 'utf8') === first, d).toBe(true);
  });

  it('are the ones hung first in the gallery', () => {
    const photos = dirs.filter((d) => JSON.parse(readFileSync(join(ART_DIR, d, 'work.json'), 'utf8')).photo);
    expect(photos).toEqual(traced);
  });

  it('are finished pictures: nothing is traced in a visitor’s browser', () => {
    // Opening one froze the owner's iPhone (2026-12-23).
    for (const d of traced) {
      const { prints } = JSON.parse(readFileSync(join(ART_DIR, d, 'work.json'), 'utf8')) as { prints?: number[] };
      expect(prints?.length, d).toBeGreaterThan(0);
      for (const n of prints!) expect(existsSync(join(ART_DIR, d, 'prints', `${String(n).padStart(4, '0')}.jpg`)), `${d} ${n}`).toBe(true);
      expect(readFileSync(join(ART_DIR, d, 'trace.js'), 'utf8')).toContain("if (!query.has('draw')) return fail();");
    }
  });
});

describe('stepSeed', () => {
  it('moves by the given amount and wraps inside 1..SEED_MAX', () => {
    expect(stepSeed(42, 1)).toBe(43);
    expect(stepSeed(42, -1)).toBe(41);
    expect(stepSeed(1, -1)).toBe(SEED_MAX);
    expect(stepSeed(SEED_MAX, 1)).toBe(1);
    expect(stepSeed(9900, 365)).toBe(266);
    expect(stepSeed(100, -365)).toBe(SEED_MAX - 265);
  });
});

it('puts light words on a dark wall', () => {
  expect(darkMat('#141a30')).toBe(true);
  expect(darkMat('#e6e2d8')).toBe(false);
});
