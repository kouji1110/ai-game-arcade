import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  chapterPerson,
  chaptersOf,
  isFuture,
  jstYear,
  opening,
  progressLabel,
  publishedPeople,
  timelineRows,
  writtenUpTo,
} from '../src/lib/lives';
import { lifePath, lifeTimelinePath, livesPath, sectionOf } from '../src/lib/paths';

const person = (id: string, born: number, extra: Partial<{ ended: boolean; draft: boolean }> = {}) => ({
  id,
  data: { short: id, born, ended: false, draft: false, publishedAt: new Date('2026-12-14'), ...extra },
});
const chapter = (id: string, age: number, draft = false) => ({
  id,
  body: `${id}の場面。続き。`,
  data: { age, title: id, draft },
});

describe('chapters', () => {
  it('reads the person from the id and sorts by age, leaving drafts out', () => {
    expect(chapterPerson('a/03')).toBe('a');
    const list = [chapter('a/01', 1), chapter('b/00', 0), chapter('a/00', 0), chapter('a/02', 2, true)];
    expect(chaptersOf(list, 'a').map((c) => c.id)).toEqual(['a/00', 'a/01']);
    expect(writtenUpTo(chaptersOf(list, 'a'))).toBe(1);
    expect(writtenUpTo([])).toBe(-1);
  });

  it('sorts people by birth year and hides drafts', () => {
    const list = [person('b', 1968), person('a', 1934), person('x', 1950, { draft: true })];
    expect(publishedPeople(list).map((p) => p.id)).toEqual(['a', 'b']);
  });
});

describe('years', () => {
  it('uses Japan time for the current year', () => {
    expect(jstYear(new Date('2026-12-31T15:30:00Z'))).toBe(2027);
    expect(isFuture(2027, new Date('2026-12-14T00:00:00Z'))).toBe(true);
    expect(isFuture(2026, new Date('2026-12-14T00:00:00Z'))).toBe(false);
  });

  it('labels progress', () => {
    expect(progressLabel(1934, 2, false)).toBe('いま2歳まで（1936年）');
    expect(progressLabel(1934, 85, true)).toBe('85歳まで・完結（2019年）');
    expect(progressLabel(1934, -1, false)).toBe('まだ書いていません');
  });
});

describe('opening', () => {
  it('takes the first sentence and keeps a quoted line whole', () => {
    expect(opening('朝が来た。夜が来た。')).toBe('朝が来た。');
    expect(opening('「まだ。まだよ」と母は言った。')).toBe('「まだ。まだよ」');
    expect(opening('妹は「ティ」と呼ぶ。次。')).toBe('妹は「ティ」と呼ぶ。');
    expect(opening('あ'.repeat(100), 10)).toBe(`${'あ'.repeat(9)}…`);
  });
});

describe('timelineRows', () => {
  it('lists each written year with what everyone was doing', () => {
    const people = [person('b', 1936), person('a', 1934), person('c', 1934, { ended: true })];
    const chapters = [chapter('a/00', 0), chapter('a/02', 2), chapter('b/00', 0), chapter('c/00', 0)];
    const rows = timelineRows(people, chapters);
    expect(rows.map((r) => r.year)).toEqual([1934, 1936]);
    const [first, second] = rows;
    expect(first.cells.map((c) => c.person.id)).toEqual(['a', 'c', 'b']);
    expect(first.cells.map((c) => c.cell.kind)).toEqual(['chapter', 'chapter', 'unborn']);
    expect(first.cells[2].cell).toEqual({ kind: 'unborn', yearsUntil: 2 });
    expect(second.cells.map((c) => c.cell.kind)).toEqual(['chapter', 'gone', 'chapter']);
  });

  it('marks a year not written yet', () => {
    const rows = timelineRows([person('a', 1934), person('b', 1930)], [chapter('a/00', 0)]);
    expect(rows[0].cells[0].cell).toEqual({ kind: 'unwritten', age: 4 });
  });
});

describe('paths', () => {
  it('builds the lives paths and highlights 小説 in the nav', () => {
    expect(livesPath('/x/')).toBe('/x/lives/');
    expect(lifePath('/x/', 'a')).toBe('/x/lives/a/');
    expect(lifePath('/x/', 'a', 0)).toBe('/x/lives/a/#age-0');
    expect(lifeTimelinePath('/x/')).toBe('/x/lives/nenpyo/');
    expect(sectionOf('/x/', '/x/lives/a/')).toBe('stories');
  });
});

describe('lives content', () => {
  const dir = 'src/content/lives';
  const people = readdirSync(dir)
    .filter((f) => f.endsWith('.md'))
    .map((f) => f.replace(/\.md$/, ''));

  it('keeps a private note for every person and no slug that clashes with a page', () => {
    for (const slug of people) {
      expect(slug).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
      expect(slug).not.toBe('nenpyo');
      expect(existsSync(`docs/lives/${slug}.md`), `docs/lives/${slug}.md`).toBe(true);
    }
  });

  it('names each chapter file after its age and puts it under a known person', () => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      if (!entry.isDirectory()) continue;
      expect(people).toContain(entry.name);
      for (const file of readdirSync(`${dir}/${entry.name}`)) {
        const age = Number(readFileSync(`${dir}/${entry.name}/${file}`, 'utf8').match(/^age: (\d+)$/m)?.[1]);
        expect(file, `${entry.name}/${file}`).toBe(`${String(age).padStart(2, '0')}.md`);
      }
    }
  });

  it('never tells readers when someone dies in the public files', () => {
    for (const slug of people) {
      const text = readFileSync(`${dir}/${slug}.md`, 'utf8');
      expect(text).not.toMatch(/亡くなる|没年|死ぬ/);
    }
  });
});
