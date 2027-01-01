import { z } from 'astro/zod';

const date = z.coerce.date().refine((d) => !Number.isNaN(d.getTime()), 'Invalid date');

/**
 * One year of a life: one to four short lines of what happened. A line may name another person
 * as {{slug}}; it is shown as their name, linked to their page at the same year.
 */
export const lifeYearSchema = z.object({
  age: z.number().int().min(0).max(130),
  events: z.array(z.string().min(1).max(140)).min(1).max(4),
});

/**
 * 「いくつもの一生」: one person, src/content/lives/<slug>.md (the body is unused). Never put the
 * age they die at here (that lives in the private notes under docs/lives/).
 */
export const personSchema = z.object({
  /** Full name, e.g. ルシア・ベルティ */
  name: z.string().min(1).max(40),
  /** What the 年表 calls them, e.g. ルシア */
  short: z.string().min(1).max(12),
  /** Year of birth (age N is the year born + N). */
  born: z.number().int().min(1900).max(2100),
  /** Where they were born, e.g. ブエノスアイレス */
  bornPlace: z.string().min(1).max(40),
  /** e.g. アルゼンチン (used to keep the cast spread over the world) */
  country: z.string().min(1).max(20),
  /** Under the print on the wall of /lives/: what makes one want to choose this one, by somebody who knows none of them. No spoilers. */
  who: z.string().min(4).max(14).optional(),
  /** One or two sentences for the list. No spoilers. */
  description: z.string().min(1).max(160),
  publishedAt: date,
  /** The JST day the newest years were written. */
  updatedAt: date,
  /** Set when the last year (the year they die) is out. */
  ended: z.boolean().default(false),
  years: z.array(lifeYearSchema).default([]),
  draft: z.boolean().default(false),
});

/**
 * A longer scene for an important year: src/content/lives/<slug>/<NN>.md (NN = age, two digits;
 * id = "<slug>/<NN>"). Most years have only their short lines.
 */
export const chapterSchema = z.object({
  age: z.number().int().min(0).max(130),
  /** The scene's title, e.g. ペンキの残り */
  title: z.string().min(1).max(30),
  /** Where the scene happens */
  place: z.string().min(1).max(40),
  /** For the first years, whose eyes the scene is told through, e.g. 母の目で */
  told: z.string().min(1).max(20).optional(),
  publishedAt: date,
  draft: z.boolean().default(false),
});

export type PersonData = z.infer<typeof personSchema>;
export type ChapterData = z.infer<typeof chapterSchema>;
