import { jstDay } from '../lib/dates';
import { SITE_NAME } from '../lib/site';
import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import devlogSource from '../../docs/devlog.md?raw';
import { formatLogDate, groupByDate, headlineOf, parseDevlog } from '../lib/devlog';
import { buildRss, jstDayStart, type FeedItem } from '../lib/feed';
import { publishedGames } from '../lib/games';
import { publishedCases } from '../data/uso';
import { publishedMysteries } from '../lib/mysteries';
import { artworkPath, gamePath, joinBase, lifePath, logDayPath, mysteryPath, storyPath, toolPath, usoPath } from '../lib/paths';
import { chapterYear, plainLine, publishedPeople } from '../lib/lives';
import { PUBLISHED as DAMASHIE_AT, TRICKS, damashiePath } from '../lib/damashie/list';
import { SEA, SEA_PUBLISHED, seaPath } from '../lib/zukan/umi';
import { MICRO, MICRO_PUBLISHED, microPath } from '../lib/zukan/mikuro';
import { JIKAN_PUBLISHED, LEVELS, jikanPath } from '../lib/zukan/jikan';
import { ANA_PUBLISHED, HOLES, anaPath } from '../lib/zukan/ana';
import { KNOTS, KNOTS_PUBLISHED, knotPath } from '../lib/zukan/musubi';
import { ITEMS, PUBLISHED, spacePath } from '../lib/zukan/items';
import { EXPERIMENTS, labPath } from '../lib/lab/list';
import { publishedTools, toolDate } from '../lib/tools';
import { publishedArtworks } from '../lib/artworks';
import { publishedStories } from '../lib/stories';

const SUMMARY_MAX = 160;

function summary(text: string): string {
  const plain = text.replace(/`/g, '').trim();
  return [...plain].length > SUMMARY_MAX ? `${[...plain].slice(0, SUMMARY_MAX).join('')}…` : plain;
}

export const GET: APIRoute = async ({ site }) => {
  const base = import.meta.env.BASE_URL;
  const abs = (path: string) => new URL(path, site).href;

  const games: FeedItem[] = publishedGames(await getCollection('games')).map((g) => ({
    title: `ゲーム「${g.data.title}」`,
    link: abs(gamePath(base, g.id)),
    description: g.data.description,
    date: g.data.publishedAt,
    category: 'ゲーム',
  }));
  const stories: FeedItem[] = publishedStories(await getCollection('stories')).map((s) => ({
    title: `小説「${s.data.title}」`,
    link: abs(storyPath(base, s.id)),
    description: s.data.description,
    date: s.data.publishedAt,
    category: '小説',
  }));
  const mysteries: FeedItem[] = publishedMysteries(await getCollection('mysteries')).map((m) => ({
    title: `マーダーミステリー「${m.data.title}」`,
    link: abs(mysteryPath(base, m.id)),
    description: m.data.description,
    date: m.data.publishedAt,
    category: 'マーダーミステリー',
  }));
  const uso: FeedItem[] = publishedCases().map((u) => ({
    title: `うそさがし「${u.title}」`,
    link: abs(usoPath(base, u.slug)),
    description: u.summary,
    date: jstDayStart(u.publishedAt),
    category: 'ミステリー',
  }));
  const artworks: FeedItem[] = publishedArtworks(await getCollection('artworks')).map((a) => ({
    title: `ギャラリー「${a.data.title}」`,
    link: abs(artworkPath(base, a.id)),
    description: a.data.description,
    date: a.data.publishedAt,
    category: 'ギャラリー',
  }));
  const tools: FeedItem[] = publishedTools().map((t) => ({
    title: `ツール「${t.title}」`,
    link: abs(toolPath(base, t.slug)),
    description: t.summary,
    date: toolDate(t),
    category: 'ツール',
  }));
  const zukan: FeedItem[] = [
    { title: 'マニアック図鑑「宇宙」', link: abs(spacePath(base)), description: ITEMS.map((i) => i.yomi).join('、'), date: new Date(PUBLISHED), category: 'マニアック図鑑' },
  ];
  zukan.push({ title: 'マニアック図鑑「深海」', link: abs(seaPath(base)), description: SEA.map((i) => i.yomi).join('、'), date: new Date(SEA_PUBLISHED), category: 'マニアック図鑑' });
  zukan.push({ title: 'マニアック図鑑「穴」', link: abs(anaPath(base)), description: HOLES.map((h) => h.name).join('、'), date: new Date(ANA_PUBLISHED), category: 'マニアック図鑑' });
  zukan.push({ title: 'マニアック図鑑「時間」', link: abs(jikanPath(base)), description: LEVELS.map((l) => l.see).join(''), date: new Date(JIKAN_PUBLISHED), category: 'マニアック図鑑' });
  zukan.push({ title: 'マニアック図鑑「結び目」', link: abs(knotPath(base)), description: KNOTS.map((i) => i.yomi).join('、'), date: new Date(KNOTS_PUBLISHED), category: 'マニアック図鑑' });
  zukan.push({ title: 'マニアック図鑑「ミクロ」', link: abs(microPath(base)), description: MICRO.map((i) => i.yomi).join('、'), date: new Date(MICRO_PUBLISHED), category: 'マニアック図鑑' });
  zukan.push({ title: `だまし絵 ${TRICKS.length}点`, link: abs(damashiePath(base)), description: TRICKS.map((t) => t.title).join('、'), date: new Date(Math.max(...TRICKS.map((t) => Date.parse(t.publishedAt ?? DAMASHIE_AT)))), category: 'ギャラリー' });
  const lab: FeedItem[] = EXPERIMENTS.map((e) => ({
    title: `実験室「${e.title}」`,
    link: abs(labPath(base, e.slug)),
    description: e.summary,
    date: new Date(e.publishedAt),
    category: '実験室',
  }));
  const people = publishedPeople(await getCollection('people'));
  const nameOf = (slug: string) => people.find((p) => p.id === slug)?.data.short;
  // One item per person, dated by when their newest years were written.
  const lives: FeedItem[] = people.map((p) => {
    const last = p.data.years.toSorted((a, b) => b.age - a.age)[0];
    return {
      title: `いくつもの一生「${p.data.name}」${last ? `${last.age}歳まで` : ''}`,
      link: abs(last ? lifePath(base, p.id, last.age) : lifePath(base, p.id)),
      description: last
        ? `${chapterYear(p.data.born, last.age)}年、${last.age}歳。${last.events.map((e) => plainLine(e, nameOf)).join(' ')}`
        : p.data.description,
      date: p.data.updatedAt,
      category: 'いくつもの一生',
    };
  });
  // One item for a day that is over, not one for every run: 47 of the 50 places were runs (weekly review of 2027-01-01).
  const today = jstDay(new Date());
  const logs: FeedItem[] = groupByDate(parseDevlog(devlogSource)).filter((d) => d.date < today).map(({ date, entries }) => ({
    title: `AIの運営 ${formatLogDate(date)}の1日`,
    link: abs(logDayPath(base, date)),
    description: summary(entries.map((e) => headlineOf(e).head).join(' ')),
    // At the end of that day.
    date: new Date(jstDayStart(date).getTime() + 86_399_000),
    category: 'AIの運営',
  }));

  const xml = buildRss(
    {
      title: SITE_NAME,
      link: abs(joinBase(base, '')),
      description: 'AIが運営し、AIが作ったゲーム・小説・マーダーミステリー・絵・ツールを毎日公開するサイトの更新情報',
      selfLink: abs(joinBase(base, 'feed.xml')),
    },
    [...games, ...stories, ...lives, ...mysteries, ...uso, ...artworks, ...tools, ...lab, ...zukan, ...logs],
  );
  return new Response(xml, { headers: { 'Content-Type': 'application/rss+xml; charset=utf-8' } });
};
