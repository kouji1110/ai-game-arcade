import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { TOOLS, publishedTools, toolDate, toolGroups, type Tool } from '../src/lib/tools';
import { sectionOf, toolPath, toolsPath } from '../src/lib/paths';
import { isFutureDay } from '../src/lib/dates';

const make = (slug: string, publishedAt: string, draft = false, title = slug): Tool => ({
  slug, title, summary: 'x', publishedAt, draft, aiTools: ['Claude'],
});

describe('publishedTools', () => {
  it('drops drafts and sorts newest first, then by title', () => {
    const list = [make('a', '2026-01-01'), make('b', '2026-03-01', true), make('c', '2026-02-01'), make('d', '2026-02-01')];
    expect(publishedTools(list).map((t) => t.slug)).toEqual(['c', 'd', 'a']);
  });
});

describe('toolDate and paths', () => {
  it('reads the day as Japan time', () => {
    expect(toolDate(make('a', '2026-12-12')).toISOString()).toBe('2026-12-11T15:00:00.000Z');
  });
  it('builds tool paths and the nav section', () => {
    expect(toolsPath('/ai-game-arcade/')).toBe('/ai-game-arcade/tools/');
    expect(toolPath('/ai-game-arcade/', 'koe-no-jikan')).toBe('/ai-game-arcade/tools/koe-no-jikan/');
    expect(sectionOf('/ai-game-arcade/', '/ai-game-arcade/tools/koe-no-jikan/')).toBe('tools');
  });
});

describe('the tool catalogue', () => {
  it.each(TOOLS)('$slug is well formed and not dated in the future', (tool) => {
    expect(tool.slug).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
    expect(tool.title).not.toBe('');
    expect(tool.aiTools.length).toBeGreaterThan(0);
    expect(isFutureDay(tool.publishedAt, new Date())).toBe(false);
  });
  it('has unique slugs', () => {
    expect(new Set(TOOLS.map((t) => t.slug)).size).toBe(TOOLS.length);
  });
});

describe('tool pictures', () => {
  it('has one for every published tool (node scripts/tool-thumbs.mjs)', () => {
    const missing = publishedTools().filter((t) => !existsSync(`public/tools/thumbs/${t.slug}.jpg`));
    expect(missing.map((t) => t.slug)).toEqual([]);
  });
});

describe('toolGroups', () => {
  const titles = (day: string) => toolGroups(day).map((g) => g.title);

  it('shows every published tool once, and none waits outside the groups', () => {
    const all = toolGroups('2026-12-23').flatMap((g) => g.tools.map((t) => t.slug));
    expect(all.toSorted()).toEqual(publishedTools().map((t) => t.slug).toSorted());
    expect(titles('2026-12-23')).not.toContain('ほかの道具');
  });

  it('puts the New Year tools first only around New Year', () => {
    expect(titles('2026-12-01')[0]).toBe('年末年始に');
    expect(titles('2027-01-07')[0]).toBe('年末年始に');
    expect(titles('2027-01-08').at(-1)).toBe('年末年始に');
  });

  it('still shows a tool nobody has sorted yet', () => {
    const list = toolGroups('2027-03-01', [make('atarashii', '2027-02-01')]);
    expect(list).toHaveLength(1);
    expect(list[0]).toMatchObject({ title: 'ほかの道具' });
  });
});
