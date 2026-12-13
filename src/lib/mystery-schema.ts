import { z } from 'astro/zod';

const date = z.coerce.date().refine((d) => !Number.isNaN(d.getTime()), 'Invalid date');

/** Frontmatter for src/content/mysteries/<slug>.md: the spoiler-free introduction everyone may read. */
export const mysterySchema = z.object({
  title: z.string().min(1).max(60),
  /** Shown in lists. Must not spoil anything. */
  description: z.string().min(1).max(200),
  /** Number of players, not counting the game master. */
  players: z.number().int().min(2).max(12),
  /** e.g. 約2時間 */
  playTime: z.string().min(1).max(20),
  /**
   * false: played without a game master. The single `gm` handout is then the
   * 解答編 that everyone opens together after the vote, and clue cards live in
   * the public introduction.
   */
  gameMaster: z.boolean().default(true),
  /** Short note on heavy themes, shown as 「おとな向け・…」 in lists and on the intro page. */
  contentNote: z.string().min(1).max(40).optional(),
  /** Cover picture (3:4), a file name under public/covers/mysteries/, e.g. saigo-no-juji.svg. */
  cover: z
    .string()
    .regex(/^[a-z0-9-]+\.(svg|png|jpg|webp)$/)
    .optional(),
  publishedAt: date,
  aiTools: z.array(z.string().min(1)).min(1),
  draft: z.boolean().default(false),
});

/**
 * Frontmatter for src/content/mysteries/<slug>/<part>.md: one secret handout.
 * `character` pages belong to one player; the `gm` page holds the solution.
 */
export const handoutSchema = z.object({
  kind: z.enum(['character', 'gm']),
  /** Name shown on the intro page, e.g. 柴崎 灯子 */
  name: z.string().min(1).max(30),
  /** Reading in hiragana, optional. */
  reading: z.string().max(40).optional(),
  /** Public one-line profile shown to everyone. Must not reveal the secret. */
  profile: z.string().max(120).default(''),
  order: z.number().int().default(0),
});

export type MysteryData = z.infer<typeof mysterySchema>;
export type HandoutData = z.infer<typeof handoutSchema>;
