import { getCollection } from 'astro:content';
import { publishedUso } from '../data/uso';
import { TRICKS, damashiePath } from './damashie/list';
import { SEA, seaPath } from './zukan/umi';
import { ITEMS, zukanPath } from './zukan/items';
import { EXPERIMENTS, labPath } from './lab/list';
import { publishedArtworks } from './artworks';
import { publishedGames, tagLabel } from './games';
import { chaptersOf, lifeHues, plainLine, publishedPeople } from './lives';
import { publishedMysteries } from './mysteries';
import { artworkPath, gamePath, hakoPath, lifePath, mysteryPath, radioPath, storyPath, toolPath, tsuzukiPath, usoPath } from './paths';
import { BOX_TITLE, LETTERS, SENDERS } from './radio/box';
import { PIECES } from './radio/town';
import { scriptOf, whoSays } from './radio/schedule';
import { EPISODES, SERIAL_TITLE, episodeScript, episodesOut } from './radio/serial';
import { beforeTheEnd, plainLines, type SagasuWork } from './sagasu';
import { publishedStories } from './stories';
import { publishedTools } from './tools';

const line = (s: string) => ({ s });

/** Everything ことばでさがす may show. No answers: mysteries only by their public introduction. */
export async function sagasuWorks(base: string): Promise<SagasuWork[]> {
  const people = publishedPeople(await getCollection('people'));
  const chapters = await getCollection('chapters');
  const hues = lifeHues(people);
  const names = new Map(people.map((p) => [p.id, p.data.short]));
  const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Tokyo' });
  const said = PIECES.filter((p) => !p.since || p.since <= today);
  return [
    ...publishedGames(await getCollection('games')).map((g): SagasuWork => ({
      k: 'ゲーム', t: g.data.title, y: g.data.titleKana, h: gamePath(base, g.id),
      l: [line(g.data.description), line(g.data.tags.map(tagLabel).join('・'))],
    })),
    ...publishedStories(await getCollection('stories')).map((s): SagasuWork => ({
      k: '小説', t: s.data.series ? `${s.data.series} 第${s.data.episode ?? 1}話「${s.data.title}」` : s.data.title, h: storyPath(base, s.id),
      l: [
        { s: s.data.description, off: '紹介文' },
        // 「二十四時間営業」 shows only the part for the hour it is opened in.
        ...beforeTheEnd(plainLines(s.body ?? '')).map((t) => (s.data.hourly ? { s: t, off: '読める時間が決まっている所' } : line(t))),
      ],
    })),
    ...people.map((p): SagasuWork => ({
      k: '一生', t: p.data.name, h: lifePath(base, p.id), u: hues.get(p.id) ?? 0, b: p.data.born,
      l: [
        ...p.data.years.flatMap((y) => y.events.map((e) => ({ a: y.age, s: plainLine(e, (slug) => names.get(slug)) }))),
        ...chaptersOf(chapters, p.id).flatMap((c) => [c.data.title, ...plainLines(c.body ?? '')].map((s) => ({ a: c.data.age, s }))),
      ].toSorted((a, b) => a.a - b.a),
    })),
    ...said.map((p): SagasuWork => ({
      k: 'ラジオ', t: p.title, h: radioPath(base),
      l: scriptOf(p).map((s) => line(s.replace(/^[a-z0-9]+:\s*/, ''))),
    })),
    ...EPISODES.slice(0, episodesOut(Date.now() / 1000)).map((e, i): SagasuWork => ({
      k: 'ラジオ', t: `${SERIAL_TITLE} 第${i + 1}回「${e.name}」`, h: tsuzukiPath(base), l: episodeScript(i + 1).map((s) => line(whoSays(s).text)),
    })),
    // The first letters of the long programme, not how its stories began.
    { k: 'ラジオ', t: BOX_TITLE, h: hakoPath(base), l: LETTERS.slice(0, 30).flatMap((l) => l.lines.trim().split('\n').map((s) => line(`${s.startsWith('「') ? `${SENDERS[l.from].name}` : ''}${s.replace(/^[a-z]+:\s*/, '')}`))) },
    ...publishedArtworks(await getCollection('artworks')).map((a): SagasuWork => ({
      k: '絵', t: a.data.title, h: artworkPath(base, a.id), l: [a.data.description, ...a.data.note].map(line),
    })),
    ...publishedTools().map((t): SagasuWork => ({ k: 'ツール', t: t.title, h: toolPath(base, t.slug), l: [line(t.summary)] })),
    // What you seem to see, not the trick.
    ...TRICKS.map((t): SagasuWork => ({ k: '絵', t: `${t.title}（だまし絵）`, h: damashiePath(base, t.slug), l: [line(t.see)] })),
    ...SEA.map((i): SagasuWork => ({ k: '図鑑', t: `${i.yomi}（${i.name}）`, h: seaPath(base, i.slug), l: [i.pitch, ...i.body, i.care].map(line) })),
    ...ITEMS.map((i): SagasuWork => ({ k: '図鑑', t: `${i.yomi}（${i.name}）`, h: zukanPath(base, i.slug), l: [i.pitch, ...i.body, i.care].map(line) })),
    // The question only, never the answer.
    ...EXPERIMENTS.map((e): SagasuWork => ({ k: '実験室', t: e.title, h: labPath(base, e.slug), l: [e.known, e.summary, ...(e.ask ? [e.ask.q] : [])].map(line) })),
    ...publishedUso().map((u): SagasuWork => ({ k: 'ミステリー', t: u.title, h: usoPath(base, u.slug), l: [u.summary, ...u.intro].map(line) })),
    ...publishedMysteries(await getCollection('mysteries')).map((m): SagasuWork => ({
      k: 'ミステリー', t: m.data.title, h: mysteryPath(base, m.id), l: [line(m.data.description)],
    })),
  ];
}
