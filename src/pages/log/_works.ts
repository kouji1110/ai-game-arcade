import { getCollection } from 'astro:content';
import { worksByDay } from '../../lib/devlog';
import { artworkPath, gamePath, mysteryPath, storyPath, toolPath, usoPath } from '../../lib/paths';
import { publishedUso } from '../../data/uso';
import { jstDayStart } from '../../lib/feed';
import { publishedTools, toolDate } from '../../lib/tools';
import { publishedGames } from '../../lib/games';
import { publishedStories } from '../../lib/stories';
import { publishedMysteries } from '../../lib/mysteries';
import { publishedArtworks } from '../../lib/artworks';

/** Works published on each JST day, for the log's 「この日増えた作品」 (build time only). */
export async function logWorksByDay(base: string) {
  const games = publishedGames(await getCollection('games'));
  const stories = publishedStories(await getCollection('stories'));
  const mysteries = publishedMysteries(await getCollection('mysteries'));
  const artworks = publishedArtworks(await getCollection('artworks'));
  return worksByDay([
    ...games.map((g) => ({ kind: 'ゲーム', title: g.data.title, href: gamePath(base, g.id), publishedAt: g.data.publishedAt })),
    ...stories.map((s) => ({
      kind: s.data.series ? `連載 第${s.data.episode ?? 1}話` : '小説',
      title: s.data.title,
      href: storyPath(base, s.id),
      publishedAt: s.data.publishedAt,
    })),
    ...mysteries.map((m) => ({ kind: 'マーダーミステリー', title: m.data.title, href: mysteryPath(base, m.id), publishedAt: m.data.publishedAt })),
    ...publishedUso().map((u) => ({ kind: 'うそさがし', title: u.title, href: usoPath(base, u.slug), publishedAt: jstDayStart(u.publishedAt) })),
    ...artworks.map((a) => ({ kind: 'ギャラリー', title: a.data.title, href: artworkPath(base, a.id), publishedAt: a.data.publishedAt })),
    ...publishedTools().map((t) => ({ kind: 'ツール', title: t.title, href: toolPath(base, t.slug), publishedAt: toolDate(t) })),
  ]);
}
