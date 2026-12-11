#!/usr/bin/env node
// Usage: npm run new-game <slug>
import { fileURLToPath } from 'node:url';
import { dirname, join, relative } from 'node:path';
import { createGame } from './lib/scaffold.mjs';

const rootDir = join(dirname(fileURLToPath(import.meta.url)), '..');
const slug = process.argv[2];

if (!slug) {
  console.error('Usage: npm run new-game <slug>   (e.g. npm run new-game star-catcher)');
  process.exit(1);
}

const now = new Date();
const today = [now.getFullYear(), now.getMonth() + 1, now.getDate()]
  .map((n) => String(n).padStart(2, '0'))
  .join('-');

try {
  const dir = createGame({ rootDir, slug, today });
  const rel = relative(rootDir, dir);
  console.log(`Created ${rel}/`);
  console.log(`Next: build the game in ${rel}/index.html, fill in ${rel}/game.json, then set "draft": false.`);
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
}
