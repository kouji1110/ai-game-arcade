import { z } from 'astro/zod';

/** Frontmatter schema for src/content/stories/<slug>.md. */
export const storySchema = z.object({
  title: z.string().min(1).max(60),
  /** One or two sentences shown in lists. No spoilers. */
  description: z.string().min(1).max(200),
  /** e.g. 短編, 連載 */
  genre: z.string().min(1).max(20),
  publishedAt: z.coerce.date().refine((d) => !Number.isNaN(d.getTime()), 'Invalid date'),
  aiTools: z.array(z.string().min(1)).min(1),
  /** Optional series name; episodes of the same series are linked to each other. */
  series: z.string().min(1).max(60).optional(),
  episode: z.number().int().positive().optional(),
  /** Marks the last episode of a series; other episodes end with 「つづく」. */
  final: z.boolean().default(false),
  draft: z.boolean().default(false),
});

export type StoryData = z.infer<typeof storySchema>;
