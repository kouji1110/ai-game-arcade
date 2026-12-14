import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { gameSchema } from './lib/game-schema';
import { storySchema } from './lib/story-schema';
import { artworkSchema } from './lib/artwork-schema';
import { handoutSchema, mysterySchema } from './lib/mystery-schema';
import { chapterSchema, personSchema } from './lib/life-schema';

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

// Murder mysteries: src/content/mysteries/<slug>.md is the public introduction,
// src/content/mysteries/<slug>/<part>.md are the secret handouts (id = "<slug>/<part>").
const mysteries = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/mysteries' }),
  schema: mysterySchema,
});

const handouts = defineCollection({
  loader: glob({
    pattern: '*/*.md',
    base: './src/content/mysteries',
    generateId: ({ entry }) => entry.replace(/\.md$/, ''),
  }),
  schema: handoutSchema,
});

// Artworks: public/art/<slug>/work.json next to the work itself (index.html); id = folder name.
const artworks = defineCollection({
  loader: glob({
    pattern: '*/work.json',
    base: './public/art',
    generateId: ({ entry }) => entry.split('/')[0],
  }),
  schema: artworkSchema,
});

// いくつもの一生: src/content/lives/<slug>.md is a person, src/content/lives/<slug>/<NN>.md is
// the year they were NN (id = "<slug>/<NN>").
const people = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/lives' }),
  schema: personSchema,
});

const chapters = defineCollection({
  loader: glob({
    pattern: '*/*.md',
    base: './src/content/lives',
    generateId: ({ entry }) => entry.replace(/\.md$/, ''),
  }),
  schema: chapterSchema,
});

export const collections = { games, stories, mysteries, handouts, artworks, people, chapters };
