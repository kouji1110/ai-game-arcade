import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  backlinks,
  byDecade,
  chapterPerson,
  chaptersOf,
  crossingCount,
  isFuture,
  jstYear,
  lifeEntries,
  lifeHue,
  lifeStretches,
  mentionsIn,
  opening,
  peopleInOrder,
  placesIn,
  placeVisits,
  plainLine,
  publishedPeople,
  splitMentions,
  timelineRows,
  writtenUpTo,
  ageStops,
  lifeHues,
} from '../src/lib/lives';
import { lifePath, lifeTimelinePath, livesPath } from '../src/lib/paths';

type Y = { age: number; events: string[] };
const person = (id: string, born: number, years: Y[] = [], extra: Partial<{ ended: boolean; draft: boolean }> = {}) => ({
  id,
  data: { short: id.toUpperCase(), born, ended: false, draft: false, years, ...extra },
});
const y = (age: number, ...events: string[]): Y => ({ age, events: events.length ? events : [`${age}歳`] });
const scene = (id: string, age: number, draft = false) => ({ id, body: `${id}の場面。続き。`, data: { age, title: id, draft } });

describe('entries', () => {
  it('merges short lines and scenes by age, leaving draft scenes out', () => {
    const p = person('a', 1934, [y(0), y(2)]);
    const scenes = [scene('a/02', 2), scene('a/01', 1), scene('b/00', 0), scene('a/03', 3, true)];
    expect(chapterPerson('a/03')).toBe('a');
    expect(chaptersOf(scenes, 'a').map((c) => c.id)).toEqual(['a/01', 'a/02']);
    const list = lifeEntries(p, scenes);
    expect(list.map((e) => [e.age, e.year, e.events.length, e.scene?.id])).toEqual([
      [0, 1934, 1, undefined],
      [1, 1935, 0, 'a/01'],
      [2, 1936, 1, 'a/02'],
    ]);
    expect(writtenUpTo(list)).toBe(2);
    expect(writtenUpTo([])).toBe(-1);
  });

  it('sorts people by birth year and hides drafts', () => {
    const list = [person('b', 1968), person('a', 1934), person('x', 1950, [], { draft: true })];
    expect(publishedPeople(list).map((p) => p.id)).toEqual(['a', 'b']);
  });
});

describe('mentions', () => {
  it('splits a line into text and people', () => {
    expect(splitMentions('帽子は{{hanna}}がかぶる。')).toEqual(['帽子は', { slug: 'hanna' }, 'がかぶる。']);
    expect(splitMentions('{{a}}')).toEqual([{ slug: 'a' }]);
    expect(mentionsIn('{{a}}と{{b-c}}')).toEqual(['a', 'b-c']);
    expect(plainLine('{{a}}と{{x}}', (s) => (s === 'a' ? 'アー' : undefined))).toBe('アーと');
  });

  it('reads places from the gallery and lists who lived where', () => {
    expect(splitMentions('{{灯島@mumeito-sokuryozu/311}}で{{a}}と')).toEqual([
      { label: '灯島', art: 'mumeito-sokuryozu', seed: 311 },
      'で',
      { slug: 'a' },
      'と',
    ]);
    expect(mentionsIn('{{灯島@x/1}}と{{a}}')).toEqual(['a']);
    expect(placesIn('{{灯島@x/1}}と{{a}}')).toEqual([{ label: '灯島', art: 'x', seed: 1 }]);
    expect(plainLine('{{灯島@x/1}}で{{a}}', () => 'アー')).toBe('灯島でアー');
    const a = person('a', 1955, [y(1, '{{灯島@x/311}}', '{{灯島@x/311}}'), y(0, '{{灯島@x/311}}で生まれる'), y(3, '{{鈴島@x/20}}'), y(4, '{{凪島@other/5}}')]);
    const b = person('b', 1940, [y(20, '{{灯島@x/311}}へ')]);
    expect(placeVisits([a, b], 'x').map((v) => [v.person.id, v.age, v.label, v.seed])).toEqual([
      ['a', 3, '鈴島', 20],
      ['a', 0, '灯島', 311],
      ['b', 20, '灯島', 311],
    ]);
  });

  it('finds who mentions whom in which year, and counts each link once', () => {
    const a = person('a', 1934, [y(12, '帽子を{{b}}へ', 'もう一度{{b}}'), y(13, '自分{{a}}')]);
    const b = person('b', 1945, [y(1, '帽子は{{a}}のもの')]);
    const map = backlinks([a, b]);
    expect(map.get('b:1946')?.map((l) => [l.from.id, l.age])).toEqual([['a', 12]]);
    expect(map.get('a:1946')?.map((l) => l.from.id)).toEqual(['b']);
    expect(map.has('a:1947')).toBe(false);
    expect(crossingCount([a, b])).toBe(1);
  });
});

describe('years', () => {
  it('uses Japan time for the current year', () => {
    expect(jstYear(new Date('2026-12-31T15:30:00Z'))).toBe(2027);
    expect(isFuture(2027, new Date('2026-12-14T00:00:00Z'))).toBe(true);
    expect(isFuture(2026, new Date('2026-12-14T00:00:00Z'))).toBe(false);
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
    const people = [person('b', 1936, [y(0)]), person('a', 1934, [y(0), y(2)]), person('c', 1934, [y(0)], { ended: true })];
    const rows = timelineRows(people, []);
    expect(rows.map((r) => r.year)).toEqual([1934, 1936]);
    expect(rows[0].cells.map((c) => c.person.id)).toEqual(['a', 'c', 'b']);
    expect(rows[0].cells.map((c) => c.cell.kind)).toEqual(['entry', 'entry', 'unborn']);
    expect(rows[1].cells.map((c) => c.cell.kind)).toEqual(['entry', 'gone', 'entry']);
  });

  it('groups by decade and puts the quiet cells in short lines', () => {
    const rows = timelineRows(
      [person('a', 1934, [y(0)]), person('b', 1936), person('c', 1900), person('d', 1900, [y(10)], { ended: true })],
      [],
    );
    expect(byDecade(rows).map((d) => d.decade)).toEqual([1910, 1930]);
    expect(rows[1].cells.map(({ cell }) => cell.kind).toSorted()).toEqual(['entry', 'gone', 'unborn', 'unwritten']);
  });
});

describe('paths', () => {
  it('builds the lives paths and highlights 小説 in the nav', () => {
    expect(livesPath('/x/')).toBe('/x/lives/');
    expect(lifePath('/x/', 'a')).toBe('/x/lives/a/');
    expect(lifePath('/x/', 'a', 23)).toBe('/x/lives/a/#age-23');
    expect(lifeTimelinePath('/x/')).toBe('/x/lives/nenpyo/');
    expect(lifeTimelinePath('/x/', 1936)).toBe('/x/lives/nenpyo/1930/#y1936');
    expect(lifeTimelinePath('/x/', undefined, 2000)).toBe('/x/lives/nenpyo/2000/');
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

  it('never tells readers when someone dies ahead of time', () => {
    for (const slug of people) {
      const text = readFileSync(`${dir}/${slug}.md`, 'utf8');
      expect(text).not.toMatch(/亡くなる年|没年|diesAt/);
    }
  });
});

describe('order and colour of the cast', () => {
  const at = (id: string, day: string) => ({ id, data: { publishedAt: new Date(day) } });

  it('keeps people in the order they joined, ties by id', () => {
    const list = [at('c', '2026-12-14'), at('b', '2026-12-13'), at('a', '2026-12-14')];
    expect(peopleInOrder(list).map((p) => p.id)).toEqual(['b', 'a', 'c']);
    expect(list.map((p) => p.id)).toEqual(['c', 'b', 'a']);
  });

  it('gives each position a hue, far from its neighbours', () => {
    const hues = Array.from({ length: 12 }, (_, i) => lifeHue(i));
    expect(hues.every((h) => h >= 0 && h < 360)).toBe(true);
    expect(new Set(hues).size).toBe(12);
    for (let i = 1; i < hues.length; i++) {
      const gap = Math.abs(hues[i] - hues[i - 1]);
      expect(Math.min(gap, 360 - gap)).toBeGreaterThan(90);
    }
  });
});

describe('lifeHues', () => {
  const person = (id: string, day: string) => ({ id, data: { publishedAt: new Date(`${day}T00:00:00+09:00`) } });

  it('gives each person the hue of the order they joined', () => {
    const hues = lifeHues([person('b', '2026-12-02'), person('a', '2026-12-01'), person('c', '2026-12-02')]);
    expect([...hues.keys()]).toEqual(['a', 'b', 'c']);
    expect(hues.get('a')).toBe(lifeHue(0));
    expect(hues.get('c')).toBe(lifeHue(2));
  });

  it('keeps earlier people on the same hue when someone joins', () => {
    const before = lifeHues([person('a', '2026-12-01'), person('b', '2026-12-02')]);
    const after = lifeHues([person('a', '2026-12-01'), person('b', '2026-12-02'), person('z', '2026-12-09')]);
    expect(after.get('a')).toBe(before.get('a'));
    expect(after.get('b')).toBe(before.get('b'));
  });
});

describe('ageStops', () => {
  it('offers the first written age of every ten years', () => {
    expect(ageStops([0, 1, 2, 9, 10, 11, 20, 21])).toEqual([0, 10, 20]);
  });

  it('uses the first age that exists when a round age was skipped', () => {
    expect(ageStops([12, 0, 5, 34])).toEqual([0, 12, 34]);
  });

  it('is empty for a life with no years', () => {
    expect(ageStops([])).toEqual([]);
  });
});

describe('newestScenes', () => {
  const scene = (id: string, day: string, draft = false) => ({
    id,
    data: { age: Number(id.split('/')[1]), title: id, draft, publishedAt: new Date(`${day}T00:00:00+09:00`) },
  });
  it('lists published scenes of shown people, newest first', async () => {
    const { newestScenes } = await import('../src/lib/lives');
    const list = [
      scene('a/10', '2026-12-10'),
      scene('b/19', '2026-12-17'),
      scene('a/20', '2026-12-17', true),
      scene('c/30', '2026-12-16'),
      scene('hidden/5', '2026-12-17'),
    ];
    expect(newestScenes(list, new Set(['a', 'b', 'c']), 2).map((c) => c.id)).toEqual(['b/19', 'c/30']);
  });
});

describe('portraits', () => {
  it('has a print for every person (portraits/<slug>.html, then node scripts/life-portraits.mjs)', () => {
    for (const f of readdirSync('src/content/lives').filter((n) => n.endsWith('.md'))) {
      if (/^draft: true/m.test(readFileSync(`src/content/lives/${f}`, 'utf8'))) continue;
      const slug = f.replace(/\.md$/, '');
      for (const file of [`portraits/${slug}.html`, `public/lives/${slug}.jpg`]) expect(existsSync(file), file).toBe(true);
    }
  });
});

describe('lifeStretches', () => {
  it('cuts a life by tens of age, and once more where the future begins', () => {
    const years = [8, 9, 10, 11, 12, 20].map((age) => ({ age }));
    const cut = lifeStretches(years, (e) => e.age > 11);
    expect(cut.map((s) => [s.decade, s.future, s.opens, s.entries.map((e) => e.age)])).toEqual([
      [0, false, true, [8, 9]],
      [10, false, true, [10, 11]],
      [10, true, false, [12]],
      [20, true, true, [20]],
    ]);
  });
});
