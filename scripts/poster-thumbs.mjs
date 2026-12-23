#!/usr/bin/env node
// Usage: node scripts/poster-thumbs.mjs <slug ...>   (then: node scripts/og-images.mjs <slug ...>)
// Takes the big picture off a game's first screen (templates/title.css, .poster-art) without the title and buttons,
// saves it as thumbnail.jpg (1280x800) and points game.json at it, so the lists show the same picture the game opens on.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { posterShot } from './lib/poster-shot.mjs';

const { chromium } = createRequire(import.meta.url)('playwright');
const playDir = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'play');
const queue = process.argv.slice(2);
const browser = await chromium.launch({ args: ['--allow-file-access-from-files'], ...(process.env.PW_CHANNEL ? { channel: process.env.PW_CHANNEL } : {}) });

async function shoot(slug) {
  if (!existsSync(join(playDir, slug, 'title.css'))) throw new Error(`${slug} has no poster (title.css)`);
  writeFileSync(join(playDir, slug, 'thumbnail.jpg'), await posterShot(browser, join(playDir, slug), 1280, 800));
  const json = join(playDir, slug, 'game.json');
  writeFileSync(json, readFileSync(json, 'utf8').replace(/("thumbnail":\s*)"[^"]*"/, '$1"thumbnail.jpg"'));
  console.log(`thumbnail.jpg written for ${slug}`);
}
await Promise.all([0, 1, 2].map(async () => {
  while (queue.length) await shoot(queue.shift());
}));
await browser.close();
