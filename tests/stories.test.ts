import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { countChars, endMark, publishedStories, readingMinutes, seriesNeighbors, shelfEntries, storyLength, otherReads, nextEpisodeNote } from '../src/lib/stories';
import { sectionOf, storiesPath, storyOgPath, storyPath, storyPicturePath } from '../src/lib/paths';

const story = (id: string, publishedAt: string, extra: { draft?: boolean; series?: string; episode?: number; final?: boolean } = {}) => ({
  id,
  data: { title: id, publishedAt: new Date(publishedAt), draft: false, ...extra },
});

describe('publishedStories', () => {
  it('drops drafts and sorts newest first, then by title', () => {
    const input = [
      story('b', '2026-12-10'),
      story('a', '2026-12-11'),
      story('d', '2026-12-12', { draft: true }),
      story('c', '2026-12-11'),
    ];
    expect(publishedStories(input).map((s) => s.id)).toEqual(['a', 'c', 'b']);
  });
});

describe('countChars', () => {
  it('ignores front matter, whitespace and markdown markup', () => {
    const md = '---\ntitle: x\n---\n\n# 見出し\n\n　本文、です。\n\n---\n\n*強調* と [リンク](https://example.com)\n';
    expect(countChars(md)).toBe([...'見出し本文、です。強調とリンク'].length);
  });

  it('counts surrogate pairs as one character', () => {
    expect(countChars('𠮷野家')).toBe(3);
  });
});

describe('readingMinutes', () => {
  it('rounds and never goes below one minute', () => {
    expect(readingMinutes(0)).toBe(1);
    expect(readingMinutes(1200)).toBe(2);
    expect(readingMinutes(5600)).toBe(11);
  });
});

describe('seriesNeighbors', () => {
  const all = [
    story('ep2', '2026-12-12', { series: 's', episode: 2 }),
    story('ep1', '2026-12-11', { series: 's', episode: 1 }),
    story('ep3', '2026-12-13', { series: 's', episode: 3 }),
    story('other', '2026-12-11', { series: 't', episode: 1 }),
    story('solo', '2026-12-11'),
  ];

  it('links episodes of the same series in episode order', () => {
    const { prev, next } = seriesNeighbors(all[0], all);
    expect(prev?.id).toBe('ep1');
    expect(next?.id).toBe('ep3');
  });

  it('has no neighbours at the ends or outside a series', () => {
    expect(seriesNeighbors(all[1], all).prev).toBeUndefined();
    expect(seriesNeighbors(all[2], all).next).toBeUndefined();
    expect(seriesNeighbors(all[4], all)).toEqual({});
  });
});

describe('endMark', () => {
  it('ends standalone stories with 了 and serial episodes with つづく until the final one', () => {
    expect(endMark({})).toBe('了');
    expect(endMark({ series: 's' })).toBe('つづく');
    expect(endMark({ series: 's', final: true })).toBe('完');
  });
});

describe('story paths and sections', () => {
  it('builds story URLs under the base', () => {
    expect(storiesPath('/ai-game-arcade')).toBe('/ai-game-arcade/stories/');
    expect(storyPath('/ai-game-arcade/', 'x')).toBe('/ai-game-arcade/stories/x/');
    expect(storyOgPath('/ai-game-arcade/', 'x')).toBe('/ai-game-arcade/og/stories/x.png');
  });

  it('has a link-preview card for every published story (node scripts/story-og.mjs <slug>)', () => {
    const missing = readdirSync('src/content/stories')
      .filter((f) => f.endsWith('.md') && !/^draft:\s*true/m.test(readFileSync(`src/content/stories/${f}`, 'utf8')))
      .map((f) => f.replace(/\.md$/, ''))
      .filter((slug) => !existsSync(`public/og/stories/${slug}.png`));
    expect(missing).toEqual([]);
  });

  it('maps pages to navigation sections', () => {
    const base = '/ai-game-arcade';
    expect(sectionOf(base, '/ai-game-arcade/')).toBeUndefined();
    expect(sectionOf(base, '/ai-game-arcade')).toBeUndefined();
    expect(sectionOf(base, '/ai-game-arcade/games/x/')).toBe('games');
    expect(sectionOf(base, '/ai-game-arcade/tags/puzzle/')).toBe('games');
    expect(sectionOf(base, '/ai-game-arcade/stories/')).toBe('stories');
    expect(sectionOf(base, '/ai-game-arcade/stories/x/')).toBe('stories');
    expect(sectionOf(base, '/ai-game-arcade/404/')).toBeUndefined();
  });
});

describe('shelfEntries', () => {
  it('shows each series once, where its newest episode sits, with episodes in order', () => {
    const shelf = shelfEntries(
      publishedStories([
        story('s1', '2026-12-10', { series: 's', episode: 1 }),
        story('solo', '2026-12-11'),
        story('s2', '2026-12-12', { series: 's', episode: 2 }),
        story('t1', '2026-12-09', { series: 't', episode: 1, final: true }),
      ]),
    );
    expect(shelf.map((e) => (e.kind === 'story' ? e.story.id : e.series))).toEqual(['s', 'solo', 't']);
    const s = shelf[0];
    expect(s.kind === 'series' && s.episodes.map((e) => e.id)).toEqual(['s1', 's2']);
    expect(s.kind === 'series' && [s.latest.id, s.complete]).toEqual(['s2', false]);
    expect(shelf[2].kind === 'series' && shelf[2].complete).toBe(true);
  });
});

describe('otherReads', () => {
  it('suggests standalone stories and first episodes of other series, never the same series', () => {
    const all = publishedStories([
      story('a1', '2026-01-01', { series: 'A', episode: 1 }),
      story('a2', '2026-01-08', { series: 'A', episode: 2 }),
      story('b2', '2026-02-08', { series: 'B', episode: 2 }),
      story('b1', '2026-02-01', { series: 'B', episode: 1 }),
      story('solo', '2026-03-01'),
      story('solo2', '2026-01-15'),
    ]);
    expect(otherReads(all.find((s) => s.id === 'a2')!, all).map((s) => s.id)).toEqual(['solo', 'b1', 'solo2']);
    expect(otherReads(all.find((s) => s.id === 'solo')!, all).map((s) => s.id)).toEqual(['b1', 'solo2', 'a1']);
  });
});

describe('nextEpisodeNote', () => {
  const now = new Date('2026-12-13T03:00:00Z'); // 12/13 12:00 JST
  it('promises a day with its weekday', () => {
    expect(nextEpisodeNote('2026-12-15', now)).toEqual({ text: '次の話は12月15日（火）の夜に出す予定です', late: false });
  });
  it('says today when the day has come', () => {
    expect(nextEpisodeNote('2026-12-13', now)?.text).toBe('次の話は今日の夜に出す予定です');
  });
  it('admits a missed day', () => {
    expect(nextEpisodeNote('2026-12-12', now)).toEqual({ text: '次の話は12月12日（土）の予定でしたが、遅れています', late: true });
  });
  it('names the episode when asked', () => {
    expect(nextEpisodeNote('2026-12-15', now, '第7話')?.text).toBe('第7話は12月15日（火）の夜に出す予定です');
  });
  it('ignores malformed days', () => {
    expect(nextEpisodeNote('soon', now)).toBeUndefined();
  });
});

describe('stories told in pictures', () => {
  it('counts pictures instead of letters', () => {
    expect(storyLength({ body: '', data: { pictures: Array.from({ length: 18 }, () => 'え') } })).toEqual({ minutes: 3, amount: '絵18枚' });
    expect(storyLength({ body: 'あ'.repeat(1200), data: {} })).toEqual({ minutes: 2, amount: '約1,200字' });
    expect(storyPicturePath('/', 'x', 3)).toBe('/stories/x/03.jpg');
    expect(storyPicturePath('/', 'x', 12, true)).toBe('/stories/x/12-s.jpg');
  });

  it('has every picture in both sizes, and no more pictures than descriptions', () => {
    const dir = 'src/content/stories';
    for (const f of readdirSync(dir).filter((n) => n.endsWith('.md'))) {
      const head = readFileSync(`${dir}/${f}`, 'utf8').split(/^---$/m)[1];
      const list = /^pictures:\n((?: {2}- .*\n)+)/m.exec(head)?.[1].trim().split('\n').length;
      if (!list) continue;
      const slug = f.replace(/\.md$/, '');
      for (let n = 1; n <= list; n++) for (const small of [false, true]) expect(existsSync(`public${storyPicturePath('/', slug, n, small)}`), `${slug} ${n}`).toBe(true);
      expect(existsSync(`public${storyPicturePath('/', slug, list + 1)}`), slug).toBe(false);
    }
  });
});

describe('book covers', () => {
  it('has a cover for every book on the shelf (the first episode stands for a serial)', () => {
    const dir = 'src/content/stories';
    const books = readdirSync(dir).filter((f) => f.endsWith('.md')).flatMap((f) => {
      const text = readFileSync(`${dir}/${f}`, 'utf8').split(/^---$/m)[1];
      const later = /^episode: (\d+)/m.exec(text)?.[1];
      return /^draft: true/m.test(text) || (later && later !== '1') ? [] : [f.replace(/\.md$/, '')];
    });
    for (const id of books) for (const file of [`covers/${id}.html`, `public/covers/${id}.jpg`, `public/covers/${id}-s.jpg`]) expect(existsSync(file), file).toBe(true);
  });
});
