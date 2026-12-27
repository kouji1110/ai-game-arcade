/**
 * Validates every published game folder under public/play/.
 * This runs in CI, so a broken game.json or missing file blocks deployment.
 */
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';
import { describe, expect, it } from 'vitest';
import { MOMENTS } from '../scripts/lib/play-moments.mjs';
import { gameSchema, isValidSlug } from '../src/lib/game-schema';

const PLAY_DIR = join(import.meta.dirname, '../public/play');

const gameDirs = readdirSync(PLAY_DIR).filter((name) => statSync(join(PLAY_DIR, name)).isDirectory());

describe('public/play', () => {
  it('contains at least one game', () => {
    expect(gameDirs.length).toBeGreaterThan(0);
  });
});

describe.each(gameDirs)('game "%s"', (slug) => {
  const dir = join(PLAY_DIR, slug);

  it('has a valid slug as its folder name', () => {
    expect(isValidSlug(slug)).toBe(true);
  });

  it('has an index.html', () => {
    expect(existsSync(join(dir, 'index.html'))).toBe(true);
  });

  it('has a game.json that matches the schema', () => {
    const raw = JSON.parse(readFileSync(join(dir, 'game.json'), 'utf8'));
    const result = gameSchema.safeParse(raw);
    expect(result.success, JSON.stringify(result.error?.issues)).toBe(true);
  });

  it('has a poster for the wall on /games/, and the sheet it was made from', () => {
    if (JSON.parse(readFileSync(join(dir, 'game.json'), 'utf8')).draft) return;
    expect(existsSync(join(dir, 'poster.jpg'))).toBe(true);
    expect(existsSync(join(import.meta.dirname, '../posters', `${slug}.html`)), `posters/${slug}.html`).toBe(true);
  });

  it('has a picture of itself being played, for its page (scripts/play-shots.mjs)', () => {
    if (JSON.parse(readFileSync(join(dir, 'game.json'), 'utf8')).draft) return;
    expect(existsSync(join(dir, 'play.jpg'))).toBe((MOMENTS as Record<string, unknown>)[slug] !== null);
  });

  it('shows a picture of the game in 次はこれ, not its share card', async () => {
    // Seven games showed the card with the site's old name on it (2026-12-24): a card is 1.91:1, a picture 16:10.
    const { thumbnail } = JSON.parse(readFileSync(join(dir, 'game.json'), 'utf8'));
    if (!thumbnail || thumbnail.endsWith('.svg')) return;
    const { width, height } = await sharp(join(dir, thumbnail)).metadata();
    expect(width / height).toBeLessThan(1.75);
  });

  it('says how many can play when more than one person can, and only then', () => {
    const raw = JSON.parse(readFileSync(join(dir, 'game.json'), 'utf8'));
    expect(Boolean(raw.players)).toBe(raw.tags.includes('minna'));
  });

  it('lays itself out for a phone held upright when it is wider than tall', () => {
    const raw = JSON.parse(readFileSync(join(dir, 'game.json'), 'utf8'));
    const [w, h] = (raw.aspectRatio ?? '4:3').split(':').map(Number);
    // A 4:3 picture on an upright phone is a thin strip with 6px letters (review, 2026-12-22).
    if (w > h && !raw.draft) expect(raw.fill).toBe(true);
  });

  it('fills the screen when the page may enlarge it', () => {
    const raw = JSON.parse(readFileSync(join(dir, 'game.json'), 'utf8'));
    // "zoom" changes the room the game gets, so the game has to fit any shape.
    if (raw.zoom) expect(raw.fill).toBe(true);
  });

  it('shows a picture on its page and in a sent link once it is public', () => {
    // Two games were out for hours with thumbnail.jpg in the folder and no word of it here: their pages had no picture at all.
    const raw = JSON.parse(readFileSync(join(dir, 'game.json'), 'utf8'));
    if (raw.draft) return;
    expect(raw.thumbnail, 'thumbnail').toBeTruthy();
    expect(raw.ogImage ?? raw.thumbnail).toMatch(/\.(png|jpe?g|webp)$/);
  });

  it('has its thumbnail and share image files when declared', () => {
    const raw = JSON.parse(readFileSync(join(dir, 'game.json'), 'utf8'));
    for (const file of [raw.thumbnail, raw.ogImage].filter(Boolean)) {
      expect(existsSync(join(dir, file))).toBe(true);
    }
  });

  it('uses only relative paths and no remote scripts in index.html', () => {
    const html = readFileSync(join(dir, 'index.html'), 'utf8');
    // Root-absolute paths break under the GitHub Pages base path.
    expect(html).not.toMatch(/(src|href)=["']\/(?!\/)/);
    // Games must be self-contained; remote scripts can vanish or change.
    expect(html).not.toMatch(/<script[^>]+src=["'](https?:)?\/\//);
  });

  it('leaves the Tab key to the browser so keyboard users can leave the game', () => {
    const html = readFileSync(join(dir, 'index.html'), 'utf8');
    // Using Tab inside the iframe traps keyboard users (WCAG 2.1.2).
    expect(html).not.toMatch(/(key|code) === 'Tab'|'Tab'\]\.includes|'Tab',/);
  });

  it('does not say 「undefined」: `a + list[i] ?? b` never comes to b', () => {
    const js = readdirSync(dir).filter((f) => f.endsWith('.js')).map((f) => readFileSync(join(dir, f), 'utf8')).join('\n');
    expect(js.match(/\+ \[[^\n;]*\]\[[\w.]+\] \?\? .*/g) ?? []).toEqual([]);
  });

  it('has no leftover template placeholders', () => {
    const html = readFileSync(join(dir, 'index.html'), 'utf8');
    const json = readFileSync(join(dir, 'game.json'), 'utf8');
    expect(html + json).not.toMatch(/\{\{[A-Z]+\}\}/);
  });
});
