/**
 * Every published work, newest first: the list behind the 新着 marks (NewMarks.astro). The browser gets it as
 * two files, the ids alone (every visit) and the whole (only when something is new on the home page).
 */
import { getCollection } from 'astro:content';
import { publishedGames } from './games';
import { publishedStories } from './stories';
import { publishedMysteries } from './mysteries';
import { publishedCases } from '../data/uso';
import { jstDayStart } from './feed';
import { publishedArtworks } from './artworks';
import { PUBLISHED as DAMASHIE_AT, TRICKS, damashiePath } from './damashie/list';
import { SEA, SEA_PUBLISHED, seaPath } from './zukan/umi';
import { MICRO, MICRO_PUBLISHED, microPath } from './zukan/mikuro';
import { JIKAN_PUBLISHED, jikanPath } from './zukan/jikan';
import { ANA_PUBLISHED, anaPath } from './zukan/ana';
import { KNOTS, KNOTS_PUBLISHED, knotPath } from './zukan/musubi';
import { ITEMS as ZUKAN, PUBLISHED, zukanPath } from './zukan/items';
import { EXPERIMENTS, labPath } from './lab/list';
import { publishedTools, toolDate } from './tools';
import { artworkPath, gamePath, mysteryPath, storyPath, toolPath, usoPath } from './paths';

export interface CatalogItem {
  id: string;
  kind: string;
  title: string;
  href: string;
}

export async function catalogOf(base: string): Promise<CatalogItem[]> {
  return [
    ...publishedGames(await getCollection('games')).map((g) => ({
      id: `g:${g.id}`, kind: 'ゲーム', title: g.data.title, href: gamePath(base, g.id), at: g.data.publishedAt,
    })),
    ...publishedStories(await getCollection('stories')).map((s) => ({
      id: `s:${s.id}`,
      kind: s.data.series ? `連載・第${s.data.episode ?? 1}話` : '小説',
      title: s.data.title,
      href: storyPath(base, s.id),
      at: s.data.publishedAt,
    })),
    ...publishedMysteries(await getCollection('mysteries')).map((m) => ({
      id: `m:${m.id}`, kind: 'マーダーミステリー', title: m.data.title, href: mysteryPath(base, m.id), at: m.data.publishedAt,
    })),
    ...publishedCases().map((u) => ({
      id: `u:${u.slug}`, kind: 'うそさがし', title: u.title, href: usoPath(base, u.slug), at: jstDayStart(u.publishedAt),
    })),
    ...publishedArtworks(await getCollection('artworks')).map((a) => ({
      id: `a:${a.id}`, kind: 'ギャラリー', title: a.data.title, href: artworkPath(base, a.id), at: a.data.publishedAt,
    })),
    { id: 'd:medameshi', kind: 'だまし絵', title: '目だめし', href: damashiePath(base, 'medameshi'), at: new Date('2026-12-27T16:45:00+09:00') },
    ...TRICKS.map((t) => ({ id: `d:${t.slug}`, kind: 'だまし絵', title: t.title, href: damashiePath(base, t.slug), at: new Date(t.publishedAt ?? DAMASHIE_AT) })),
    { id: 'z:ana', kind: 'マニアック図鑑', title: 'この穴だけは、動きません', href: anaPath(base), at: new Date(ANA_PUBLISHED) },
    { id: 'z:jikan', kind: 'マニアック図鑑', title: '同じ庭を、ちがう1秒で見る', href: jikanPath(base), at: new Date(JIKAN_PUBLISHED) },
    ...KNOTS.map((i) => ({ id: `z:${i.slug}`, kind: 'マニアック図鑑', title: i.yomi, href: knotPath(base, i.slug), at: new Date(KNOTS_PUBLISHED) })),
    ...MICRO.map((i) => ({ id: `z:${i.slug}`, kind: 'マニアック図鑑', title: i.yomi, href: microPath(base, i.slug), at: new Date(MICRO_PUBLISHED) })),
    ...SEA.map((i) => ({ id: `z:${i.slug}`, kind: 'マニアック図鑑', title: i.yomi, href: seaPath(base, i.slug), at: new Date(SEA_PUBLISHED) })),
    ...ZUKAN.map((i) => ({ id: `z:${i.slug}`, kind: 'マニアック図鑑', title: i.yomi, href: zukanPath(base, i.slug), at: new Date(PUBLISHED) })),
    ...EXPERIMENTS.map((e) => ({ id: `x:${e.slug}`, kind: '実験室', title: e.title, href: labPath(base, e.slug), at: new Date(e.publishedAt) })),
    ...publishedTools().map((t) => ({
      id: `t:${t.slug}`, kind: 'ツール', title: t.title, href: toolPath(base, t.slug), at: toolDate(t),
    })),
  ]
    .toSorted((a, b) => b.at.getTime() - a.at.getTime())
    .map(({ at: _at, ...rest }) => rest);
}
