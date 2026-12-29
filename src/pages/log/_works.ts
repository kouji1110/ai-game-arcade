import { getCollection } from 'astro:content';
import { publishedCases } from '../../data/uso';
import { publishedArtworks } from '../../lib/artworks';
import { PUBLISHED, TRICKS, damashiePath } from '../../lib/damashie/list';
import { worksByDay } from '../../lib/devlog';
import { jstDayStart } from '../../lib/feed';
import { publishedGames } from '../../lib/games';
import { labArt } from '../../lib/lab/art';
import { EXPERIMENTS, labPath } from '../../lib/lab/list';
import { openedAs } from '../../lib/machi-history';
import { publishedMysteries } from '../../lib/mysteries';
import { artFilePath, artworkPath, coverPath, gamePath, joinBase, mysteryCoverPath, mysteryPath, storyPath, toolPath, usoPath } from '../../lib/paths';
import { publishedStories } from '../../lib/stories';
import { publishedTools, toolDate } from '../../lib/tools';

/** A picture of a work in its own shape: `ratio` is width by height. */
export interface WorkPicture {
  src?: string;
  svg?: string;
  ratio: number;
}

/** Upright works whose thumbnail is a wide one. */
const WIDE_THUMB = new Set(['yuki-no-michi', 'shiranai-teiryujo']);
const artRatio = (r: string) => {
  const [w = 4, h = 3] = r.split(':').map(Number);
  return w / h;
};

/** Works published on each JST day, for the log (build time only). `words`: what the log calls a work. */
export async function logWorksByDay(base: string) {
  const games = publishedGames(await getCollection('games'));
  const stories = publishedStories(await getCollection('stories'));
  const mysteries = publishedMysteries(await getCollection('mysteries'));
  const artworks = publishedArtworks(await getCollection('artworks'));
  const jpg = (path: string, ratio: number): WorkPicture => ({ src: joinBase(base, path), ratio });
  const dated = (w: { kind: string; title: string; href: string; publishedAt: Date; picture: WorkPicture; words?: string }) => ({ ...w, words: w.words ?? w.title });
  // A serial has one cover, under its first episode.
  const coverOf = (s: (typeof stories)[number]) =>
    (s.data.series ? stories.filter((x) => x.data.series === s.data.series).toSorted((a, b) => (a.data.episode ?? 0) - (b.data.episode ?? 0))[0]! : s).id;
  return worksByDay([
    ...games.map((g) => dated({ kind: 'ゲーム', title: g.data.title, href: gamePath(base, g.id), publishedAt: g.data.publishedAt, picture: jpg(`play/${g.id}/poster.jpg`, 3 / 4) })),
    ...stories.map((s) =>
      dated({
        kind: s.data.series ? `連載 第${s.data.episode ?? 1}話` : '小説',
        title: s.data.title,
        href: storyPath(base, s.id),
        publishedAt: s.data.publishedAt,
        picture: { src: coverPath(base, coverOf(s)), ratio: 2 / 3 },
      }),
    ),
    ...mysteries.map((m) => dated({ kind: 'マーダーミステリー', title: m.data.title, href: mysteryPath(base, m.id), publishedAt: m.data.publishedAt, picture: { src: mysteryCoverPath(base, m.id), ratio: 3 / 4 } })),
    ...publishedCases().map((u) => dated({ kind: 'うそさがし', title: u.title, href: usoPath(base, u.slug), publishedAt: jstDayStart(u.publishedAt), picture: { src: mysteryCoverPath(base, u.slug), ratio: 3 / 4 } })),
    ...artworks.map((a) => dated({ kind: 'ギャラリー', title: a.data.title, href: artworkPath(base, a.id), publishedAt: a.data.publishedAt, picture: { src: artFilePath(base, a.id, a.data.thumbnail), ratio: WIDE_THUMB.has(a.id) ? 4 / 3 : artRatio(a.data.aspectRatio) } })),
    ...publishedTools().map((t) => dated({ kind: 'ツール', title: t.title, href: toolPath(base, t.slug), publishedAt: toolDate(t), words: openedAs(`page:tools/${t.slug}/`), picture: jpg(`tools/thumbs/${t.slug}.jpg`, 8 / 5) })),
    ...EXPERIMENTS.map((e) => dated({ kind: '実験室', title: e.title, href: labPath(base, e.slug), publishedAt: new Date(e.publishedAt), words: openedAs(`page:lab/${e.slug}/`), picture: { svg: `<svg viewBox="0 0 320 200">${labArt(e.slug)}</svg>`, ratio: 8 / 5 } })),
    ...TRICKS.map((t) => dated({ kind: 'だまし絵', title: t.title, href: damashiePath(base, t.slug), publishedAt: new Date(t.publishedAt ?? PUBLISHED), words: t.publishedAt ? undefined : '「だまし絵」', picture: jpg(`damashie/${t.slug}.jpg`, 4 / 3) })),
  ]);
}
