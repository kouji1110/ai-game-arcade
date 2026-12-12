import { describe, expect, it } from 'vitest';
import { buildRss, escapeXml, jstDayStart, sortFeedItems, type FeedItem } from '../src/lib/feed';

const item = (title: string, iso: string): FeedItem => ({
  title,
  link: `https://example.com/${encodeURIComponent(title)}/`,
  description: `${title} & <b>`,
  date: new Date(iso),
  category: 'ゲーム',
});

describe('feed', () => {
  it('escapes XML special characters', () => {
    expect(escapeXml(`<a href="x">'&'</a>`)).toBe('&lt;a href=&quot;x&quot;&gt;&apos;&amp;&apos;&lt;/a&gt;');
  });

  it('dates devlog days at 22:00 JST', () => {
    expect(jstDayStart('2026-12-11').toISOString()).toBe('2026-12-10T15:00:00.000Z');
  });

  it('sorts newest first, ties by title, and caps the list', () => {
    const items = [item('い', '2026-01-01'), item('あ', '2026-01-01'), item('う', '2026-02-01')];
    expect(sortFeedItems(items).map((i) => i.title)).toEqual(['う', 'あ', 'い']);
    expect(sortFeedItems(items, 1)).toHaveLength(1);
  });

  it('builds a valid-looking RSS document', () => {
    const xml = buildRss(
      { title: 'T & T', link: 'https://example.com/', description: 'd', selfLink: 'https://example.com/feed.xml' },
      [item('古い', '2026-01-01T00:00:00Z'), item('新しい', '2026-03-01T00:00:00Z')],
    );
    expect(xml.startsWith('<?xml version="1.0" encoding="UTF-8"?>')).toBe(true);
    expect(xml).toContain('<title>T &amp; T</title>');
    expect(xml).toContain('<lastBuildDate>Sun, 01 Mar 2026 00:00:00 GMT</lastBuildDate>');
    expect(xml.indexOf('新しい')).toBeLessThan(xml.indexOf('古い'));
    expect(xml).toContain('&lt;b&gt;');
    expect(xml.match(/<item>/g)).toHaveLength(2);
  });

  it('handles an empty feed', () => {
    const xml = buildRss({ title: 't', link: 'l', description: 'd', selfLink: 's' }, []);
    expect(xml).not.toContain('<item>');
    expect(xml).toContain('Thu, 01 Jan 1970');
  });
});
