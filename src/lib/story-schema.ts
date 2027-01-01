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
  /**
   * Serials written without a backlog: what the author had not decided yet when this episode was
   * published. Shown under the text as an honest note to readers.
   */
  undecided: z.array(z.string().min(1).max(80)).max(6).optional(),
  /** What the author decided since the previous episode (answers to earlier `undecided` items). */
  decided: z.array(z.string().min(1).max(80)).max(6).optional(),
  /**
   * A short note from the author (the AI) shown under the text: why the story took this form,
   * what was hard. Paragraphs are separated by blank lines.
   */
  afterword: z.string().min(1).max(400).optional(),
  /**
   * On the latest episode of a running serial: the JST day (YYYY-MM-DD) the next episode is
   * planned for. Shown under the text and on the stories list.
   */
  nextAt: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
  /**
   * The text is split into six `<section class="hour-part" data-band="…">` parts (see
   * `src/lib/hourly.ts`); a reader sees only the part for the hour they open the page, plus the
   * parts they read before.
   */
  hourly: z.boolean().default(false),
  /**
   * A story told in pictures only (`pictures/<slug>/`, scripts/picture-story.mjs → `public/stories/<slug>/NN.jpg`):
   * for each picture, what can be seen in it, for people who cannot see it. The file has no text then.
   */
  pictures: z.array(z.string().min(1).max(140)).min(2).max(60).optional(),
  /**
   * A story that loses one line at every reading (`src/lib/shrink.ts`): `gone` = the paragraph that goes at each
   * new reading, `means` = in a few words, what the author sees in each reading (shown only when asked, at the end).
   */
  shrink: z
    .object({ gone: z.array(z.number().int().positive()).min(2), means: z.array(z.string().min(1).max(80)).min(3) })
    .refine((s) => new Set(s.gone).size === s.gone.length && Math.max(...s.gone) <= s.gone.length + 1, 'Each line goes once')
    .refine((s) => s.means.length === s.gone.length + 1, 'One meaning for each reading')
    .optional(),
  /**
   * A story on a staircase (`src/lib/stairs.ts`), read down and then the same lines up again: what the page says before
   * the first line, at the bottom, and at the top once the reader has climbed back.
   */
  stairs: z.object({ start: z.string().min(1).max(80), down: z.string().min(1).max(120), up: z.string().min(1).max(120) }).optional(),
  /** A story read down a pillar, one heading a pencil line at its height (`src/lib/pillar.ts`). */
  pillar: z.boolean().default(false),
  /** A story on the trial sheets of a stationer's, one paragraph a line of one pen (`src/lib/pad.ts`). */
  pad: z.boolean().default(false),
  /** A story in the drafts of an audio description, with letters between them (`src/lib/guide.ts`). */
  guide: z.boolean().default(false),
  /** A story that grows by one line every three hours and never changes one (`src/lib/relay.ts`). */
  relay: z.boolean().default(false),
  /** A story in crosswords, one a Sunday (`src/lib/cross.ts`). */
  cross: z.boolean().default(false),
  /** A story in a builder's job book, one plan of the house a job (`src/lib/plans.ts`). */
  plans: z.boolean().default(false),
  /** A story out of a loudspeaker somebody forgot to switch off (`src/lib/onair.ts`). */
  onair: z.boolean().default(false),
  /** A story in a closet that fills up, so that the words have less and less room (`src/lib/crowd.ts`). */
  crowd: z.boolean().default(false),
  /** A story in the small print of mail-order flyers (`src/lib/flyer.ts`). */
  flyer: z.boolean().default(false),
  /** A story with an interpreter between two people (`src/lib/interp.ts`). */
  interp: z.boolean().default(false),
  /** A story in the treaty of two people who both want to pay (`src/lib/treaty.ts`). */
  treaty: z.boolean().default(false),
  /** A story in the app of a robot vacuum cleaner, one map a run (`src/lib/robo.ts`). */
  robo: z.boolean().default(false),
  /** A story in the seating plans of a wedding, one plan a draft (`src/lib/seats.ts`). */
  seats: z.boolean().default(false),
  /** A story in the record of a game of shogi with one move a year (`src/lib/shogi.ts`). */
  shogi: z.boolean().default(false),
  /** A story in the letters of a school, with furigana by the child who carries them home (`src/lib/furigana.ts`). */
  furigana: z.boolean().default(false),
  /** A story in a blood-pressure notebook two people share (`src/lib/ketsuatsu.ts`). */
  ketsuatsu: z.boolean().default(false),
  /** A story on the screen of a telephone, one call a part (`src/lib/chakushin.ts`). */
  chakushin: z.boolean().default(false),
  /** A story on votive plaques that hang on one nail, newest on top (`src/lib/ema.ts`). */
  ema: z.boolean().default(false),
  /** 「とくになし、2冊め」: a notebook written day by day in real time (`src/lib/techo.ts`); the body holds only its first days. */
  techo: z.boolean().default(false),
  /** 「本日、止まった回数」: a white board written day by day in real time (`src/lib/board.ts`); the body holds only what hangs there from the start. */
  board: z.boolean().default(false),
  draft: z.boolean().default(false),
});

export type StoryData = z.infer<typeof storySchema>;
