/** Every published work, keyed the way 町の地図 names it. Build time only. */
import { getCollection } from 'astro:content';
import { publishedUso } from '../data/uso';
import { publishedArtworks } from './artworks';
import { publishedGames } from './games';
import type { PlaceKind } from './machi';
import { artworkPath, gamePath, storyPath, usoPath } from './paths';
import { publishedStories, shelfEntries } from './stories';

export interface MachiWork {
  title: string;
  kind: PlaceKind;
  href: string;
}
export async function machiWorks(base: string): Promise<Map<string, MachiWork>> {
  const works = new Map<string, MachiWork>();
  for (const g of publishedGames(await getCollection('games'))) works.set(`game:${g.id}`, { title: g.data.title, kind: '遊ぶ', href: gamePath(base, g.id) });
  for (const a of publishedArtworks(await getCollection('artworks'))) works.set(`art:${a.id}`, { title: a.data.title, kind: '見る', href: artworkPath(base, a.id) });
  for (const entry of shelfEntries(publishedStories(await getCollection('stories')))) {
    // A serial is one place, under its first episode.
    const story = entry.kind === 'story' ? entry.story : (entry.episodes[0] ?? entry.latest);
    works.set(`story:${story.id}`, { title: entry.kind === 'story' ? story.data.title : entry.series, kind: '読む', href: storyPath(base, story.id) });
  }
  for (const u of publishedUso()) works.set(`uso:${u.slug}`, { title: u.title, kind: '読む', href: usoPath(base, u.slug) });
  return works;
}
