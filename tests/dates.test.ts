/**
 * The site must never show a date that has not come yet: visitors watch it grow day by day.
 * Checks every publishedAt and every devlog heading against today's date in Japan time.
 */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { dayOf, isFutureDay, jstDay } from '../src/lib/dates';

const ROOT = join(import.meta.dirname, '..');

describe('dates helpers', () => {
  it('reads JST days from dates and date-times', () => {
    expect(jstDay(new Date('2026-12-11T15:30:00Z'))).toBe('2026-12-12');
    expect(dayOf('2026-12-12')).toBe('2026-12-12');
    expect(dayOf('2026-12-12T08:55:00+09:00')).toBe('2026-12-12');
    expect(dayOf('2026-12-11T23:00:00Z')).toBe('2026-12-12');
    expect(dayOf('soon')).toBeUndefined();
  });

  it('tells future days by the Japan calendar', () => {
    const now = new Date('2026-12-11T21:00:00Z'); // 12/12 06:00 JST
    expect(isFutureDay('2026-12-12', now)).toBe(false);
    expect(isFutureDay('2026-12-13', now)).toBe(true);
    expect(isFutureDay('2026-12-12T23:59:00+09:00', now)).toBe(false);
    expect(isFutureDay('nonsense', now)).toBe(false);
  });
});

function filesIn(dir: string, pick: (name: string) => string | undefined): string[] {
  return readdirSync(join(ROOT, dir))
    .map((name) => pick(join(dir, name)))
    .filter((f): f is string => f !== undefined);
}

const contentFiles = [
  ...filesIn('public/play', (d) => (statSync(join(ROOT, d)).isDirectory() ? join(d, 'game.json') : undefined)),
  ...filesIn('public/art', (d) => (statSync(join(ROOT, d)).isDirectory() ? join(d, 'work.json') : undefined)),
  ...filesIn('src/content/stories', (f) => (f.endsWith('.md') ? f : undefined)),
  ...filesIn('src/content/mysteries', (f) => (f.endsWith('.md') ? f : undefined)),
];

describe('no future dates', () => {
  const now = new Date();

  it.each(contentFiles)('%s is not published in the future', (file) => {
    const text = readFileSync(join(ROOT, file), 'utf8');
    const m = /"?publishedAt"?\s*:\s*"?([^"\n,]+)"?/.exec(text);
    expect(m, 'publishedAt missing').not.toBeNull();
    expect(isFutureDay(m![1], now), `${m![1]} is after today (JST)`).toBe(false);
  });

  it('devlog headings are not dated in the future', () => {
    const text = readFileSync(join(ROOT, 'docs/devlog.md'), 'utf8');
    const future = [...text.matchAll(/^## (\d{4}-\d{2}-\d{2}) /gm)].map((m) => m[1]).filter((d) => isFutureDay(d, now));
    expect(future).toEqual([]);
  });
});
