import { z } from 'astro/zod';

/** A file name inside the artwork folder, no directories. */
const THUMBNAIL_PATTERN = /^[\w.-]+\.(png|jpe?g|webp|svg)$/;

export const ART_ASPECT_RATIOS = ['1:1', '4:3', '3:4', '16:10', '3:2', '2:3'] as const;

/** Schema for public/gallery/<slug>/work.json. */
export const artworkSchema = z.object({
  title: z.string().min(1).max(40),
  /** One sentence for lists and the museum label. */
  description: z.string().min(1).max(160),
  /** What one sees or can do, in a few words, under the title in the list (never the whole trick). */
  hook: z.string().min(1).max(18),
  /** Medium shown on the label, e.g. "動く絵・さわれる（番号ごとに変わる）". */
  medium: z.string().min(1).max(40),
  /** The artist's note: a few short paragraphs shown under the work. */
  note: z.array(z.string().min(1).max(400)).min(1).max(6),
  /** How to look at / touch the work, shown under the frame. Optional. */
  howTo: z.string().min(1).max(120).optional(),
  /**
   * True when the work reacts to a finger or the mouse. On touch screens such a work takes
   * touches only after 「絵にさわる」 is pressed, so swiping over it still scrolls the page.
   */
  touch: z.boolean().default(false),
  /**
   * Extra buttons that move the seed by a fixed amount, for works where
   * neighbouring numbers mean something (e.g. one number = one day).
   */
  seedSteps: z
    .array(z.object({ label: z.string().min(1).max(12), by: z.number().int().min(-9998).max(9998).refine((n) => n !== 0) }))
    .max(4)
    .optional(),
  /** The button that draws another number, where 「別の絵にする」 does not say what one gets. */
  another: z.string().min(1).max(14).optional(),
  /** The number a first visit opens with, where most numbers say little by themselves (a number that is a year). */
  first: z.number().int().min(1).max(9999).optional(),
  /** Traced from light, so it looks like a photograph: hung first in the gallery. */
  photo: z.boolean().default(false),
  /**
   * The finished pictures of a traced work, as seeds: prints/0042.jpg. Visitors get only these. Tracing in their own
   * browser froze an iPhone (the owner, 2026-12-23), so the tracer runs on our side alone.
   */
  prints: z.array(z.number().int().min(1).max(9999)).min(1).max(12).optional(),
  publishedAt: z.coerce.date().refine((d) => !Number.isNaN(d.getTime()), 'Invalid date'),
  aiTools: z.array(z.string().min(1)).min(1),
  thumbnail: z.string().regex(THUMBNAIL_PATTERN).refine((f) => !f.includes('..')),
  aspectRatio: z.enum(ART_ASPECT_RATIOS).default('4:3'),
  /** A tall picture in a 4:3 tile: which part of it shows. */
  crop: z.enum(['top', 'middle', 'bottom']).default('middle'),
  /** Wall and mat colour around the work on the detail page. */
  mat: z.string().regex(/^#[0-9a-fA-F]{6}$/).default('#f3efe6'),
  draft: z.boolean().default(false),
});

export type ArtworkData = z.infer<typeof artworkSchema>;
