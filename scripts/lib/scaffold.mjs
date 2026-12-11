import { cpSync, existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const TEXT_FILES = new Set(['index.html', 'game.json']);

/**
 * Copies templates/game into public/play/<slug> and fills {{SLUG}}, {{TITLE}} and {{DATE}}.
 * @param {{ rootDir: string, slug: string, today: string }} options
 * @returns {string} The created game directory.
 */
export function createGame({ rootDir, slug, today }) {
  if (!SLUG_PATTERN.test(slug)) {
    throw new Error(`Invalid slug "${slug}". Use lowercase letters, numbers and single hyphens (e.g. star-catcher).`);
  }
  const target = join(rootDir, 'public/play', slug);
  if (existsSync(target)) {
    throw new Error(`Game "${slug}" already exists at ${target}`);
  }

  cpSync(join(rootDir, 'templates/game'), target, { recursive: true });

  const fill = (text) =>
    text.replaceAll('{{SLUG}}', slug).replaceAll('{{TITLE}}', slug).replaceAll('{{DATE}}', today);

  readdirSync(target)
    .filter((name) => TEXT_FILES.has(name))
    .forEach((name) => {
      const file = join(target, name);
      writeFileSync(file, fill(readFileSync(file, 'utf8')));
    });

  return target;
}
