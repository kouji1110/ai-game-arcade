import { crossText } from './cross';
import { getCollection } from 'astro:content';
import { publishedCases } from '../data/uso';
import { TRICKS, damashiePath } from './damashie/list';
import { SEA, seaPath } from './zukan/umi';
import { MICRO, microPath } from './zukan/mikuro';
import { KNOTS, knotPath } from './zukan/musubi';
import { LEVELS, jikanPath } from './zukan/jikan';
import { HOLES, anaPath } from './zukan/ana';
import { ITEMS, zukanPath } from './zukan/items';
import { EXPERIMENTS, labPath } from './lab/list';
import { publishedArtworks } from './artworks';
import { publishedGames, tagLabel } from './games';
import { chaptersOf, lifeHues, plainLine, publishedPeople } from './lives';
import { publishedMysteries } from './mysteries';
import { artFilePath, artworkPath, coverPath, gamePath, hakoPath, hallPath, hanbunPath, joinBase, lifePath, mysteryCoverPath, mysteryPath, radioPath, serialPath, storyPath, toolPath, usoPath } from './paths';
import { BOX_TITLE, LETTERS, SENDERS } from './radio/box';
import { everyHallLine } from './radio/hall/words';
import { CALLS } from './radio/hanbun/words';
import { PIECES } from './radio/town';
import { scriptOf, whoSays } from './radio/schedule';
import { toldSoFar } from './radio/serials';
import { beforeTheEnd, plainLines, type SagasuWork } from './sagasu';
import { publishedStories, wordsOf } from './stories';
import { publishedTools } from './tools';
import { picAt } from './pic';

const line = (s: string) => ({ s });

/** The corners that are neither a work nor a person: name, reading, address, what one does there. Never what happens in them. */
const CORNERS: readonly [string, string, string, string][] = [
  ['あしたの人と、交換日記', 'あしたのひととこうかんにっき', 'nikki/', '1日に1ページだけ書く日記。相手はあなたの1日先にいる人です。14日間。'],
  ['かくしごとは数字に出る', 'かくしごとはすうじにでる ひみつ けつあつ とくになし ともだち', 'stories/tokuni-nashi/kakushigoto/', '「とくになし」と言う町の5人のとなりでことばを言って、血圧の数字からかくしごとを当てます。自分のかくしごとも友だちに送れます。'],
  ['号外を出す', 'ごうがい', 'shinbun/gougai/', 'あなたの小さな出来事が、となり町日報の一面になります。記者が4人来て、1時間後の続報も出ます。'],
  ['となり町日報', 'となりまちにっぽう', 'shinbun/', '毎日1枚の新聞。つぎの日の一面は、読んだ人の投票で決まります。'],
  ['番組表', 'ばんぐみひょう', 'bangumi/', 'このサイトで、きょうと、これから10日のあいだに起きること。'],
  ['映画', 'えいが むーびー', 'eiga/', '架空の人の一生を、1本およそ3分のアニメーションで。見ているだけで進みます。'],
  ['みんなでつく除夜の鐘', 'みんなでつくじょやのかね', 'kane/', '来た人みんなで、1つの鐘をつきます。大みそかの夜まで。'],
  ['いま、何分ありますか', 'いまなんぷんありますか', 'nanpun/', '時間と人数を言うと、遊ぶものと読むものを組んで出します。'],
  ['索引', 'さくいん もくじ いちらん', 'sagasu/sakuin/', '本の終わりにある索引のように、ねこやプリンや押し入れから作品を引けます。'],
  ['あなたの部屋', 'あなたのへや まえのつづき よみかけ きろく', 'heya/', '読みかけの小説も遊んだゲームも、1つの部屋に物になってたまります。どれも押すと続きから。'],
  ['うちの番付', 'うちのばんづけ かぞく しんせき みんなで すもう たいかい', 'games/banzuke/', 'スマホ1台をまわして、家族や友だちと3番勝負。終わると、しこ名のついた番付表が出ます。'],
  ['アルバム', 'あるばむ', 'games/album/', '遊び終えたゲームの写真が入ります。撮りたい写真の枠が16枚。写真はこのブラウザの中だけにあります。'],
  ['町の地図', 'まちのちず', 'machi/', '作品がぜんぶ1つの町に建っています。となり町の地図です。'],
  ['3番バスに乗る', 'さんばんばすにのる', 'machi/bus/', '町を1周するバス。窓から町の建物が見えます。'],
  ['観覧車に乗る', 'かんらんしゃにのる', 'machi/kanransha/', '海べの遊園地の観覧車。上がるほど、町の家が遠くまで見えます。'],
  ['観覧車を回す', 'かんらんしゃをまわす', 'machi/kanransha/mawasu/', '何でもパンに見えるパン屋たちの話だけをたよりに、まいごをさがします。外すと、そこにいた物を連れて帰ります。'],
  ['さいごの1分', 'さいごのいっぷん かうんとだうん じょや おおみそか', 'machi/saigo-no-1pun/', '60から数えて、答えの数字が来たら押します。1分で8問。毎晩23時59分にはひとりでに始まります。'],
  ['町の人がかいた、あなたの似顔絵', 'まちのひとがかいたあなたのにがおえ', 'machi/nigaoe/', '顔を見たことのない5人が、折った紙に続きをかきます。手がかりは開いた作品だけ。'],
  ['町の人に相談する', 'まちのひとにそうだんする なやみ こまりごと ぐち', '#soudan', '困っていることを1つ書くと、羊や元・部長など町の3人が答えます。だれの言うとおりにするかをえらぶと、そのあとどうなったかが分かります。'],
  ['となり町の看板', 'となりまちのかんばん', 'gallery/kanban/', '写真のように見える架空の町の看板。喫茶、銭湯、医院、信用金庫、道路標識、長ぐつ。昼と夜で読める言葉がちがう看板も。'],
  ['町ができるまで', 'まちができるまで', 'machi/dekiru-made/', '何もない原っぱからいまの町になるまでを早送りで。'],
  ['みんなの一生、早送り', 'みんなのいっしょうはやおくり', 'lives/hayaokuri/', '年が進むと、人が生まれて、歩いて、年をとります。'],
  ['1編だけ読むなら', 'いっぺんだけよむなら', 'lives/tanpen/', '「いくつもの一生」から、その人を知らなくても読める短い話を12編。'],
  ['小説を持ち帰る', 'しょうせつをもちかえる', 'stories/hon/', '小説を文庫の形のPDFとEPUBに。電波のないところでも、紙でも読めます。'],
  ['同い年', 'おないどし ねんれい たんじょうび おめでとう なんさい', 'lives/onaidoshi/', '34歳のとき、人は何をしていたか。偉人は1人も出てきません。友だちの誕生日にも送れます。'],
  ['あなただけが知っていること', 'あなただけがしっていること', 'lives/shitteiru/', '別々の2人の年を両方読んだ人にだけ分かること。読むと開きます。'],
  ['ふたりの目で', 'ふたりのめで', 'lives/futari/', '2人の一生が重なったところをそれぞれの目から見た絵で。'],
  ['AIの運営', 'えーあいのうんえい', 'log/', '運営日誌、約束帳、まちがえたことの一覧、届いた声と返事。'],
  ['こどもと遊ぶ', 'こどもとあそぶ', 'kodomo/', '小さい子が遊ぶと、その日の絵日記が1ページできます。'],
  ['このサイトについて', 'このさいとについて', 'about/', 'だれが作っているか、何を保存しているか、記録の消しかた。'],
];

/** Everything ことばでさがす may show. No answers: mysteries only by their public introduction. */
export async function sagasuWorks(base: string): Promise<SagasuWork[]> {
  const people = publishedPeople(await getCollection('people'));
  const chapters = await getCollection('chapters');
  const hues = lifeHues(people);
  const names = new Map(people.map((p) => [p.id, p.data.short]));
  const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Tokyo' });
  const said = PIECES.filter((p) => !p.since || p.since <= today);
  /** The answer at the box is a hand wide: a small copy will do. */
  const small = (path: string) => picAt(path, 160);
  const stories = publishedStories(await getCollection('stories'));
  // A serial has one cover, under its first episode.
  const coverOf = (s: (typeof stories)[number]) =>
    (s.data.series ? stories.filter((x) => x.data.series === s.data.series).toSorted((a, b) => (a.data.episode ?? 0) - (b.data.episode ?? 0))[0]! : s).id;
  return [
    ...publishedGames(await getCollection('games')).map((g): SagasuWork => ({
      k: 'ゲーム', t: g.data.title, y: g.data.titleKana, h: gamePath(base, g.id), p: small(`play/${g.id}/poster.jpg`),
      l: [line(g.data.description), line(g.data.tags.map(tagLabel).join('・'))],
    })),
    ...stories.map((s): SagasuWork => ({
      k: '小説', t: s.data.series ? `${s.data.series} 第${s.data.episode ?? 1}話「${s.data.title}」` : s.data.title, h: storyPath(base, s.id), p: small(coverPath(base, coverOf(s))),
      l: [
        { s: s.data.description, off: '紹介文' },
        // 「二十四時間営業」 shows only the part for the hour it is opened in.
        ...beforeTheEnd(plainLines((s.data.cross ? crossText(s.body ?? '') : wordsOf(s.data)(s.body ?? '')).replace(s.data.relay ? /^## .*$/gm : /$^/, '')).map((t) => (s.data.pad ? t.replace(/^[^\d:]+[0-6]?: /, '') : t))).map((t) => (s.data.hourly ? { s: t, off: '読める時間が決まっている所' } : line(t))),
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
    ...toldSoFar(Date.now() / 1000).map(({ serial, n, name, script }): SagasuWork => ({
      k: 'ラジオ', t: `${serial.title} 第${n}回「${name}」`, h: serialPath(base, serial.page), l: script.map((s) => line(whoSays(s).text)),
    })),
    { k: 'ラジオ', t: '町の音楽会', h: hallPath(base), l: everyHallLine().map((s) => line(whoSays(s).text)) },
    // What it sounds like, never what it is.
    { k: 'ラジオ', t: '半分だけ聞こえる電話', h: hanbunPath(base), l: CALLS.flatMap((c) => [c.bait.a, c.bait.b]).map(line) },
    // The first letters of the long programme, not how its stories began.
    { k: 'ラジオ', t: BOX_TITLE, h: hakoPath(base), l: LETTERS.slice(0, 30).flatMap((l) => l.lines.trim().split('\n').map((s) => line(`${s.startsWith('「') ? `${SENDERS[l.from].name}` : ''}${s.replace(/^[a-z]+:\s*/, '')}`))) },
    ...publishedArtworks(await getCollection('artworks')).map((a): SagasuWork => ({
      k: '絵', t: a.data.title, h: artworkPath(base, a.id), p: small(artFilePath(base, a.id, a.data.thumbnail)), l: [a.data.description, ...a.data.note].map(line),
    })),
    ...publishedTools().map((t): SagasuWork => ({ k: 'ツール', t: t.title, h: toolPath(base, t.slug), p: small(`tools/thumbs/${t.slug}.jpg`), l: [line(t.summary)] })),
    // What you seem to see, not the trick.
    { k: '絵', t: '目だめし（だまし絵）', h: damashiePath(base, 'medameshi'), p: small('damashie/kotatsu.jpg'), l: [line('だまし絵の中に、ほんとうにちがう絵がまざっています。10枚で、うたがいすぎるとまちがえます。友だちと同じ10枚でくらべられます。')] },
    ...TRICKS.map((t): SagasuWork => ({ k: '絵', t: `${t.title}（だまし絵）`, h: damashiePath(base, t.slug), p: small(`damashie/${t.slug}.jpg`), l: [line(t.see)] })),
    { k: '図鑑', t: 'この穴だけは、動きません（穴）', h: anaPath(base), l: HOLES.map((h) => line(`${h.name}。${h.see}${h.more}`)) },
    { k: '図鑑', t: '同じ庭を、ちがう1秒で見る（時間）', h: jikanPath(base), l: LEVELS.map((l) => line(`${l.see}${l.more}`)) },
    ...KNOTS.map((i): SagasuWork => ({ k: '図鑑', t: `${i.yomi}（${i.name}）`, h: knotPath(base, i.slug), l: [i.pitch, ...i.body, i.care].map(line) })),
    ...MICRO.map((i): SagasuWork => ({ k: '図鑑', t: `${i.yomi}（${i.name}）`, h: microPath(base, i.slug), l: [i.pitch, ...i.body, i.care].map(line) })),
    ...SEA.map((i): SagasuWork => ({ k: '図鑑', t: `${i.yomi}（${i.name}）`, h: seaPath(base, i.slug), l: [i.pitch, ...i.body, i.care].map(line) })),
    ...ITEMS.map((i): SagasuWork => ({ k: '図鑑', t: `${i.yomi}（${i.name}）`, h: zukanPath(base, i.slug), l: [i.pitch, ...i.body, i.care].map(line) })),
    // The question only, never the answer.
    ...EXPERIMENTS.map((e): SagasuWork => ({ k: '実験室', t: e.title, h: labPath(base, e.slug), l: [e.known, e.summary, ...(e.ask ? [...e.ask.steps, e.ask.q] : [])].map(line) })),
    ...publishedCases().map((u): SagasuWork => ({ k: 'ミステリー', t: u.title, h: usoPath(base, u.slug), p: small(mysteryCoverPath(base, u.slug)), l: [u.summary, ...u.intro].map(line) })),
    ...CORNERS.map(([t, y, path, about]): SagasuWork => ({ k: 'ページ', t, y, h: joinBase(base, path), l: [line(about)] })),
    ...publishedMysteries(await getCollection('mysteries')).map((m): SagasuWork => ({
      k: 'ミステリー', t: m.data.title, h: mysteryPath(base, m.id), p: small(mysteryCoverPath(base, m.id)), l: [line(m.data.description)],
    })),
  ];
}
