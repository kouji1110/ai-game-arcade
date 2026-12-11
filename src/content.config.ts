import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { gameSchema } from './lib/game-schema';
import { storySchema } from './lib/story-schema';

// Each game folder public/play/<slug>/ holds a game.json; the folder name is the entry id.
const games = defineCollection({
  loader: glob({
    pattern: '*/game.json',
    base: './public/play',
    generateId: ({ entry }) => entry.split('/')[0],
  }),
  schema: gameSchema,
});

// Stories are Markdown files src/content/stories/<slug>.md; the file name is the entry id.
const stories = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/stories' }),
  schema: storySchema,
});

export const collections = { games, stories };
