import { z } from 'astro/zod';

/** Lowercase words joined by single hyphens, e.g. "star-catcher". */
const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/** A file name inside the game folder, no directories. */
const THUMBNAIL_PATTERN = /^[\w.-]+\.(png|jpe?g|webp|svg)$/;
/** Share images must be raster: link previews do not render SVG. */
const OG_IMAGE_PATTERN = /^[\w.-]+\.(png|jpe?g)$/;

export const ASPECT_RATIOS = ['16:9', '4:3', '1:1', '3:4', '9:16'] as const;

export function isValidSlug(value: string): boolean {
  return SLUG_PATTERN.test(value);
}

/** Schema for public/play/<slug>/game.json. */
export const gameSchema = z.object({
  title: z.string().min(1).max(60),
  /** Reading of the title in kana, shown as furigana (ruby) for young readers. */
  titleKana: z.string().regex(/^[ぁ-んァ-ヶー・　 ]+$/).max(60).optional(),
  description: z.string().min(1).max(300),
  tags: z.array(z.string().regex(SLUG_PATTERN)).min(1).max(8),
  publishedAt: z.coerce.date().refine((d) => !Number.isNaN(d.getTime()), 'Invalid date'),
  aiTools: z.array(z.string().min(1)).min(1),
  controls: z.string().min(1),
  thumbnail: z.string().regex(THUMBNAIL_PATTERN).refine((f) => !f.includes('..')).optional(),
  /** Raster share image (1200×750 works best); falls back to a raster thumbnail. */
  ogImage: z.string().regex(OG_IMAGE_PATTERN).refine((f) => !f.includes('..')).optional(),
  aspectRatio: z.enum(ASPECT_RATIOS).default('4:3'),
  /**
   * The game lays itself out to any size (a page, not a fixed canvas). On touch screens its
   * full-screen layer then gives it the whole screen instead of keeping aspectRatio.
   */
  fill: z.boolean().default(false),
  /**
   * The game's letters keep the same size in any window (HTML with px sizes). The page may then
   * draw it larger on tablets and with 「文字を大きく」 (src/lib/game-zoom.ts).
   */
  zoom: z.boolean().default(false),
  /** How many can play around one device, fewest and most. Only for games more than one person can play; they also carry the tag `minna`. */
  players: z.tuple([z.number().int().min(1), z.number().int().min(2).max(20)]).refine(([a, b]) => a < b || a > 1).optional(),
  draft: z.boolean().default(false),
});

export type GameData = z.infer<typeof gameSchema>;
