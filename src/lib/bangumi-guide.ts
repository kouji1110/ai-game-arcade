import { getCollection } from 'astro:content';
import type { Guide } from './bangumi';
import { DAILY_GAMES } from './daily';
import { publishedGames } from './games';
import { showings } from './eiga';
import { gamePath, storyPath } from './paths';
import { publishedStories } from './stories';

/** The titles and addresses 番組表 needs from the collections (at build time only). */
export async function guideOf(base: string): Promise<Guide> {
  const daily = new Set([...DAILY_GAMES.map((d) => d.slug), 'terebi']);
  const games = publishedGames(await getCollection('games')).filter((g) => daily.has(g.id));
  const hourly = publishedStories(await getCollection('stories')).find((s) => s.data.hourly);
  return {
    base,
    films: showings().map((f) => f.title),
    games: Object.fromEntries(games.map((g) => [g.id, { title: g.data.title, href: gamePath(base, g.id) }])),
    ...(hourly && { hourly: { title: hourly.data.title, href: storyPath(base, hourly.id) } }),
  };
}
