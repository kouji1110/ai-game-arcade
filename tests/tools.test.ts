import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { TEN_TOOLS, TOOLS, publishedTools, todaysTool, toolDate, toolGroups, type Tool } from '../src/lib/tools';
import { TOOL_EXAMPLES } from '../src/lib/tool-examples';
import { toolPath, toolsPath } from '../src/lib/paths';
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
  it('has a sign for every published tool (node scripts/tool-signs.mjs)', () => {
    const missing = publishedTools().filter((t) => !existsSync(`public/tools/thumbs/${t.slug}.jpg`));
    expect(missing.map((t) => t.slug)).toEqual([]);
  });
});

describe('tool examples', () => {
  it('says for every published tool what goes in and what came out, short enough for a phone', () => {
    expect(publishedTools().map((t) => t.slug).filter((slug) => !TOOL_EXAMPLES[slug])).toEqual([]);
    for (const { put, get } of Object.values(TOOL_EXAMPLES)) expect(Math.max(put.length, get.length)).toBeLessThanOrEqual(18);
  });
});

describe('the ten in front', () => {
  it('are ten published tools', () => {
    expect(new Set(TEN_TOOLS).size).toBe(10);
    expect(TEN_TOOLS.filter((slug) => !publishedTools().some((t) => t.slug === slug))).toEqual([]);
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

describe('todaysTool', () => {
  const open = publishedTools().map((t) => t.slug);
  const slugOn = (day: string) => todaysTool(day, open)?.slug;

  it('follows the days around New Year', () => {
    expect(['2026-12-01', '2026-12-23', '2026-12-24', '2026-12-25', '2026-12-26', '2026-12-30'].map(slugOn)).toEqual(['tsutsumi', 'tsutsumi', 'cake', 'cake', 'jikka-shiori', 'futon']);
    expect(['2026-12-31', '2027-01-01', '2027-01-02', '2027-01-03'].map(slugOn)).toEqual(['reiji', 'hatsuhinode', 'kakizome', 'otoshidama']);
  });

  it('takes another tool of the whole year each other day, each with its own words', () => {
    const days = Array.from({ length: 30 }, (_, i) => new Date(Date.UTC(2027, 5, 1 + i)).toISOString().slice(0, 10));
    const picks = days.map((day) => todaysTool(day, open)!);
    expect(picks.every((p, i) => i === 0 || p.slug !== picks[i - 1]!.slug)).toBe(true);
    const newYear = toolGroups('2027-06-01').at(-1)!.tools.map((t) => t.slug);
    expect(picks.filter((p) => newYear.includes(p.slug))).toEqual([]);
    expect(picks.filter((p) => p.why === 'この道具がいる人に')).toEqual([]);
  });

  it('picks only what is published', () => {
    expect(todaysTool('2026-12-24', ['kuji'])?.slug).toBe('kuji');
    expect(todaysTool('2026-12-24', [])).toBeUndefined();
  });
});
