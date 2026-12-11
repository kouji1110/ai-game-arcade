import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createGame } from '../scripts/lib/scaffold.mjs';

let root: string;

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'scaffold-'));
  mkdirSync(join(root, 'templates/game'), { recursive: true });
  mkdirSync(join(root, 'public/play'), { recursive: true });
  writeFileSync(join(root, 'templates/game/index.html'), '<title>{{TITLE}}</title>');
  writeFileSync(join(root, 'templates/game/game.json'), '{"title":"{{TITLE}}","publishedAt":"{{DATE}}"}');
});

afterEach(() => {
  rmSync(root, { recursive: true, force: true });
});

describe('createGame', () => {
  it('copies the template and fills placeholders', () => {
    const dir = createGame({ rootDir: root, slug: 'my-game', today: '2026-12-11' });
    expect(dir).toBe(join(root, 'public/play/my-game'));
    expect(readFileSync(join(dir, 'index.html'), 'utf8')).toBe('<title>my-game</title>');
    expect(JSON.parse(readFileSync(join(dir, 'game.json'), 'utf8'))).toEqual({
      title: 'my-game',
      publishedAt: '2026-12-11',
    });
  });

  it('rejects an invalid slug', () => {
    expect(() => createGame({ rootDir: root, slug: 'Bad Slug', today: '2026-12-11' })).toThrow(/slug/);
    expect(existsSync(join(root, 'public/play/Bad Slug'))).toBe(false);
  });

  it('refuses to overwrite an existing game', () => {
    mkdirSync(join(root, 'public/play/taken'));
    expect(() => createGame({ rootDir: root, slug: 'taken', today: '2026-12-11' })).toThrow(/already exists/);
  });
});
