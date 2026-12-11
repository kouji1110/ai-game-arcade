import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { gameSchema } from './lib/game-schema';

// Each game folder public/play/<slug>/ holds a game.json; the folder name is the entry id.
const games = defineCollection({
  loader: glob({
    pattern: '*/game.json',
    base: './public/play',
    generateId: ({ entry }) => entry.split('/')[0],
  }),
  schema: gameSchema,
});

export const collections = { games };
