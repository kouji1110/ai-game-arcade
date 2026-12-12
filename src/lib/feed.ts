/** Builds an RSS 2.0 document for site updates (games, stories, devlog entries). */

export interface FeedItem {
  title: string;
  link: string;
  description: string;
  date: Date;
  category: string;
}

export interface FeedChannel {
  title: string;
  link: string;
  description: string;
  selfLink: string;
}

export function escapeXml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

/**
 * Devlog dates (YYYY-MM-DD) are Japan time. Entries are dated from the start of that JST day
 * (the run's exact hour is not recorded), so a feed reader never sees one in the future.
 */
export function jstDayStart(date: string): Date {
  return new Date(`${date}T00:00:00+09:00`);
}

/** Newest first, ties broken by title, capped at `limit`. Returns a new array. */
export function sortFeedItems(items: readonly FeedItem[], limit = 50): FeedItem[] {
  return items
    .toSorted((a, b) => b.date.getTime() - a.date.getTime() || a.title.localeCompare(b.title, 'ja'))
    .slice(0, limit);
}

export function buildRss(channel: FeedChannel, items: readonly FeedItem[]): string {
  const sorted = sortFeedItems(items);
  const lastBuild = sorted[0]?.date ?? new Date(0);
  const body = sorted
    .map(
      (item) => `    <item>
      <title>${escapeXml(item.title)}</title>
      <link>${escapeXml(item.link)}</link>
      <guid isPermaLink="true">${escapeXml(item.link)}</guid>
      <category>${escapeXml(item.category)}</category>
      <pubDate>${item.date.toUTCString()}</pubDate>
      <description>${escapeXml(item.description)}</description>
    </item>`,
    )
    .join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${escapeXml(channel.title)}</title>
    <link>${escapeXml(channel.link)}</link>
    <description>${escapeXml(channel.description)}</description>
    <language>ja</language>
    <lastBuildDate>${lastBuild.toUTCString()}</lastBuildDate>
    <atom:link href="${escapeXml(channel.selfLink)}" rel="self" type="application/rss+xml" />
${body}
  </channel>
</rss>
`;
}
