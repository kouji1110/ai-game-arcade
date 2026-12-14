import { z } from 'astro/zod';

const date = z.coerce.date().refine((d) => !Number.isNaN(d.getTime()), 'Invalid date');

/**
 * 「いくつもの一生」: one person, src/content/lives/<slug>.md. The body is unused; everything a
 * reader sees about the person is here. Never put the age they die at here (that lives in the
 * private notes under docs/lives/).
 */
export const personSchema = z.object({
  /** Full name as shown on the person's page, e.g. ルシア・ベルティ */
  name: z.string().min(1).max(40),
  /** What the timeline calls them, e.g. ルシア */
  short: z.string().min(1).max(12),
  /** Year of birth (the chapter for age N is set in born + N). */
  born: z.number().int().min(1900).max(2100),
  /** Where they were born, e.g. ブエノスアイレス（アルゼンチン） */
  bornPlace: z.string().min(1).max(40),
  /** One or two sentences for the list. No spoilers. */
  description: z.string().min(1).max(160),
  publishedAt: date,
  /** Set when the last chapter (the year they die) is out. */
  ended: z.boolean().default(false),
  draft: z.boolean().default(false),
});

/** One year of one life: src/content/lives/<slug>/<age, two digits>.md (id = "<slug>/<NN>"). */
export const chapterSchema = z.object({
  age: z.number().int().min(0).max(130),
  /** The scene's title, e.g. ペンキの残り */
  title: z.string().min(1).max(30),
  /** Where the scene happens, e.g. ブエノスアイレス・ボカ地区 */
  place: z.string().min(1).max(40),
  /** For the first years, whose eyes the scene is told through, e.g. 母の目で */
  told: z.string().min(1).max(20).optional(),
  /** Another life this year touches (both sides are written). */
  crossings: z
    .array(
      z.object({
        person: z.string().min(1),
        age: z.number().int().min(0).max(130),
        note: z.string().min(1).max(80),
      }),
    )
    .max(4)
    .optional(),
  publishedAt: date,
  draft: z.boolean().default(false),
});

export type PersonData = z.infer<typeof personSchema>;
export type ChapterData = z.infer<typeof chapterSchema>;
