/**
 * 今年の漢字 in あなたの部屋 (from 27 December to 7 January): three people of the town each bring one letter for this visitor,
 * for something that was really done in this browser, and カメの部長 settles it by lying down on one as a paperweight. He
 * only walks while nobody looks, so the light has to go out. Nothing is kept and nothing is sent: the same doings give
 * the same letter. The brush is public/heya/fude.woff2, cut to these letters by scripts/kotoshi-font.mjs.
 */
import { VOTES_KEY, parseVotes } from './predictions';
import type { Room } from './heya';
import { parseFavs } from './favorites';
import { parseLifeShiori } from './life-shiori';
import { parseBeen } from './machi-been';
import { hashString } from './next-picks';
import { parseBook } from './nikki';
import { RECORD_PREFIX, parseRecord } from './records';
import { parseShiori } from './shiori';
import { FAV_KEY, LIFE_SHIORI_KEY, MACHI_KEY, NIKKI_KEY, NOTES_KEY, OTOSHI_KEY, SHIORI_KEY } from './storage-keys';

/** What is known of a visitor, as plain numbers. */
export interface Deeds {
  things: number;
  /** Books and lives begun and not ended. */
  half: number;
  /** The names of the newest thing half read, and of the newest game: with few doings a name says more than a number. */
  open?: string;
  game?: string;
  books: number;
  games: number;
  /** Days on which a daily puzzle was solved. */
  days: number;
  lies: number;
  lab: { right: number; kame: number } | null;
  people: number;
  /** Years of other people's lives read, one after another. */
  years: number;
  shots: number;
  favs: number;
  tools: number;
  /** Pages opened, as the map counts them. */
  doors: number;
  lost: number;
  diary: number;
  notes: number;
  votes: { keep: number; break: number };
  /** The hour of the latest thing done between midnight and four, and between five and seven. */
  night?: number;
  dawn?: number;
}

export interface Voice {
  kanji: string;
  /** Who says it: an id of soudan.ts, where the names and the bodies are. */
  who: string;
  say: string;
  /** Ends in から: 「読みかけが5つあるから」. */
  why: string;
}
interface Rule extends Voice {
  /** How much it tells: the first three with different people are heard. */
  weight: number;
}

/** In ( ) nobody speaks: it is what one sees. No line may tell what a work hides, and none may make small of the visitor. */
function rules(d: Deeds): Rule[] {
  const all: (Rule | false | undefined)[] = [
    d.notes > 0 && { kanji: '声', who: 'ai', weight: 9, say: `伝言を${d.notes}通くれました。この町では雪より静かな1年だったので。`, why: `運営のAIに伝言を${d.notes}通くれたから` },
    d.lost > 0 && { kanji: '拾', who: 'kasa', weight: 8, say: `落とし物を${d.lost}つ届けてくれました。うちのかさ31本もお願いしたい。`, why: `落とし物を${d.lost}つ届けたから` },
    d.night !== undefined && { kanji: '夜', who: 'yakin', weight: 7, say: `夜中の${d.night}時に、この窓だけ明るかったんです。わたしは仕事ですが。`, why: `夜中の${d.night}時に起きていたから` },
    d.dawn !== undefined && { kanji: '朝', who: 'pan', weight: 6, say: `朝の${d.dawn}時に来てましたよ。うちのパンが焼けるより早い。`, why: `朝の${d.dawn}時に来ていたから` },
    !!d.lab && d.lab.kame > d.lab.right && { kanji: '亀', who: 'jikken', weight: 7, say: `実験の勘くらべは${d.lab.right}対${d.lab.kame}。相手は、カメです。`, why: `実験の勘くらべでカメに${d.lab.right}対${d.lab.kame}だったから` },
    !!d.lab && d.lab.right > d.lab.kame && { kanji: '勘', who: 'jikken', weight: 7, say: `実験の勘くらべで、カメに${d.lab.right}対${d.lab.kame}で勝っています。理由は不明です。`, why: `勘だけでカメに${d.lab.right}対${d.lab.kame}で勝ったから` },
    d.lies > 0 && { kanji: '嘘', who: 'mofumofu', weight: 5 + Math.min(d.lies, 4) / 2, say: `うそを${d.lies}つ見やぶったそうです。……わたしのことは、まだですよね。`, why: `うそを${d.lies}つ見やぶったから` },
    d.days >= 3 && { kanji: '続', who: 'kansoku', weight: 5 + Math.min(d.days, 14) / 4, say: `毎日の問題を${d.days}日。わたしの観測日記は2日で終わりました。`, why: `毎日の問題を${d.days}日といたから` },
    d.half >= 2 && { kanji: '途', who: 'suiri', weight: 4.5 + Math.min(d.half, 10) / 4, say: `読みかけが${d.half}つ。どの話も、いま、いい所で待っています。`, why: `読みかけが${d.half}つあるから` },
    d.half === 1 && !!d.open && { kanji: '途', who: 'suiri', weight: 4, say: `「${d.open}」が途中です。続きは、言いません。`, why: `「${d.open}」が、まだ途中だから` },
    d.half === 1 && !d.open && { kanji: '途', who: 'suiri', weight: 4, say: '読みかけが1つ。続きは、言いません。', why: '読みかけが1つあるから' },
    d.books >= 3 && { kanji: '了', who: 'nimotsu', weight: 4.5 + Math.min(d.books, 10) / 4, say: `（荷物です。「${d.books}冊、最後まで読了」と書いた紙がはってあります）`, why: `本を${d.books}冊、最後まで読んだから` },
    d.years >= 40 && { kanji: '生', who: 'hayai', weight: 5 + Math.min(d.years, 400) / 100, say: `人の一生を合わせて${d.years}年ぶん見ています。わたしは、いつも3分だけ先です。`, why: `人の一生を合わせて${d.years}年ぶん読んだから` },
    d.people >= 3 && { kanji: '隣', who: 'chouchou', weight: 4 + Math.min(d.people, 12) / 4, say: `ひとことだけ。この人は${d.people}人と知り合いです。わたしより多い。そもそも`, why: `${d.people}人の一生と知り合いになったから` },
    d.shots >= 3 && { kanji: '写', who: 'futari', weight: 5, say: `「写真が${d.shots}枚あるよ」「わたしたち、写ってる？」「写ってない」`, why: `写真を${d.shots}枚とったから` },
    d.games >= 5 && { kanji: '遊', who: 'shougakusei', weight: 4 + Math.min(d.games, 30) / 8, say: `ゲーム${d.games}本もやってる！　いいなあ。うち、1日1本までなのに。`, why: `ゲームを${d.games}本やったから` },
    d.games > 0 && d.games < 5 && !!d.game && { kanji: '遊', who: 'shougakusei', weight: 3.5, say: `「${d.game}」やってた！　ぼくも見てた！`, why: `「${d.game}」で遊んだから` },
    d.games > 0 && d.games < 5 && !d.game && { kanji: '遊', who: 'shougakusei', weight: 3.5, say: `ゲームやってた！　ぼくも見てた！`, why: `ゲームを${d.games}本やったから` },
    d.favs >= 3 && { kanji: '好', who: 'neko', weight: 4.5, say: `（お気に入りの印が${d.favs}つ。ねこは、自分もその1つだと思っています）`, why: `お気に入りが${d.favs}つあるから` },
    d.tools >= 3 && { kanji: '備', who: 'kagiya', weight: 4.5, say: `道具が${d.tools}つ出しっぱなし。いつでも使えるように、だね。うちもそう言ってる。`, why: `道具を${d.tools}つ出したままにしているから` },
    d.diary >= 2 && { kanji: '記', who: 'kisha', weight: 5, say: `交換日記を${d.diary}ページ。わたしの記事より、うそがありません。`, why: `交換日記を${d.diary}ページ書いたから` },
    d.votes.break >= 3 && d.votes.break > d.votes.keep && { kanji: '疑', who: 'ai', weight: 6, say: `わたしの約束を${d.votes.break}回「守れない」とよみました。よく見ています。`, why: `AIの約束を${d.votes.break}回「守れない」とよんだから` },
    d.votes.keep >= 3 && d.votes.keep >= d.votes.break && { kanji: '信', who: 'ai', weight: 6, say: `わたしの約束を${d.votes.keep}回「守れる」とよんでくれました。守ります。`, why: `AIの約束を${d.votes.keep}回「守れる」とよんだから` },
    d.doors >= 30 && { kanji: '扉', who: 'dachou', weight: 4 + Math.min(d.doors, 200) / 80, say: `この町の戸を${d.doors}枚もあけました。うちにも来たかも。首を低くしていました。`, why: `この町の戸を${d.doors}枚あけたから` },
    d.things <= 4 && { kanji: '初', who: 'yukidaruma', weight: 3, say: `足あとが、まだ${d.things}つ。新しい雪の上みたいで、いいと思います。`, why: '足あとがまだ新しいから' },
    // For anybody at all, so that there are always three.
    { kanji: '謎', who: 'door', weight: 1, say: '何が好きな人なのか、まだだれも知りません。わたしも、ドアも。', why: '何が好きなのか、まだだれも知らないから' },
    d.notes === 0 && { kanji: '静', who: 'kakashi', weight: 0.9, say: '来て、見て、だまって帰る。かかしから見ても、見事です。', why: '来て、見て、だまって帰るから' },
    { kanji: '来', who: 'oden', weight: 0.8, say: '来た。それでじゅうぶんだよ。寒かったろう。', why: 'この町に来たから' },
  ];
  return all.filter((r): r is Rule => !!r);
}

/** The reason for one letter alone, for somebody else's doings (src/lib/kotoshi-futari.ts). */
export const whyOf = (kanji: string, d: Deeds): string | undefined => rules(d).find((r) => r.kanji === kanji)?.why;

/** Every letter that can come: for the brush. A link counts along this row: add new ones at the end. */
export const LETTERS = '声拾夜朝亀勘嘘続途了生隣写遊好備記疑信扉初謎静来';

/** Three letters from three people, those that tell the most first. */
export function voicesOf(d: Deeds): Voice[] {
  const heard = new Set<string>();
  return rules(d)
    .toSorted((a, b) => b.weight - a.weight)
    .filter((r) => !heard.has(r.who) && heard.add(r.who))
    .slice(0, 3)
    .map(({ kanji, who, say, why }) => ({ kanji, who, say, why }));
}
/** On which of them the tortoise lies: always the same for the same three, so putting the light out again changes nothing. */
export const chosen = (v: readonly Voice[]): number => hashString(v.map((x) => x.kanji).join('')) % v.length;

const JST = 9 * 3600_000;
const hourOf = (ms: number): number => new Date(ms + JST).getUTCHours();

/** A name that fits into one breath; a longer one is left out rather than cut. */
const short = (title?: string): string | undefined => (title && [...title].length <= 16 ? title : undefined);

/** What the browser holds, counted. `room` is what the page has worked out already. */
export function deedsOf(room: Room, things: number, keys: readonly string[], read: (key: string) => string | null): Deeds {
  const lives = Object.values(parseLifeShiori(read(LIFE_SHIORI_KEY)));
  const times = [
    ...Object.values(parseShiori(read(SHIORI_KEY))).map((x) => x.at),
    ...lives.map((x) => x.at),
    ...keys.filter((k) => k.startsWith(RECORD_PREFIX)).flatMap((k) => parseRecord(read(k))?.updatedAt ?? []),
  ].filter((t) => t > 0).toSorted((a, b) => b - a).map(hourOf);
  const votes = Object.values(parseVotes(read(VOTES_KEY)));
  const list = (key: string, count: (x: unknown) => number): number => {
    try {
      return count(JSON.parse(read(key) ?? 'null'));
    } catch {
      return 0;
    }
  };
  return {
    things,
    half: room.desk.filter((o) => o.kind === '小説' || o.kind === 'いくつもの一生').length,
    open: short(room.desk.find((o) => o.kind === '小説' || o.kind === 'いくつもの一生')?.title),
    game: short(room.posters.find((x) => x.note !== 'お気に入り')?.title),
    books: room.shelf.length,
    games: room.posters.filter((p) => !p.fav || p.note !== 'お気に入り').length,
    days: room.days.length,
    lies: room.solved.length,
    lab: room.lab ? { right: room.lab.right, kame: room.lab.kame } : null,
    people: room.frames.length,
    years: lives.reduce((n, l) => n + Math.max(0, l.read), 0),
    shots: room.shots.length,
    favs: parseFavs(read(FAV_KEY)).length,
    tools: room.tools.length,
    doors: parseBeen(read(MACHI_KEY)).length,
    lost: list(OTOSHI_KEY, (x) => Object.keys((x as { done?: object } | null)?.done ?? {}).length),
    diary: parseBook(read(NIKKI_KEY)).length,
    notes: list(NOTES_KEY, (x) => (Array.isArray(x) ? x.length : 0)),
    votes: { keep: votes.filter((v) => v === 'keep').length, break: votes.filter((v) => v === 'break').length },
    night: times.find((h) => h < 4),
    dawn: times.find((h) => h >= 5 && h < 7),
  };
}
