/**
 * The long programme: 「3年ぶんのおたより、ぜんぶ読みます」. The box the 当直's machine stood on turns out to
 * be full of letters, and they are read from the top of the pile, so every story in it is heard
 * backwards: the answer before the quiz, the anger before the pudding. Ten parts of two minutes;
 * on the air at 20 past nine every evening (and past noon), and whole at /radio/hako/.
 *
 * The 当直 is an AI: no hands, no eyes, one mouth for talking. The 観測小屋 turns the pages.
 */
import type { Actors, Voice } from './cast';

export const BOX_TITLE = '3年ぶんのおたより、ぜんぶ読みます';
export const BOX_FROM = '2026-12-24';
/** It begins 20 minutes past these hours (Japan time) and takes the ten slots from there. */
export const BOX_HOURS: readonly number[] = [12, 21];
export const BOX_SLOT = 10;
/** The part last heard on its own page. */
export { BOX_KEY } from '../storage-keys';

/** Whoever wrote more than once: a name for the list and the thing drawn on the envelope. */
export const SENDERS = {
  pudding: { name: 'プリンの人', voice: 'himari' },
  next: { name: 'となりの人', voice: 'rito' },
  pan: { name: '鍋の人', voice: 'tsurugi' },
  lid: { name: 'ふたの人', voice: 'itako' },
  seed: { name: 'ひまわりの人', voice: 'zunko' },
  quiz: { name: 'クイズの人', voice: 'kotaro' },
  aim: { name: '目標の人', voice: 'tsumugi' },
  tiny: { name: '字の小さい人', voice: 'usagi' },
  mayor: { name: '町長', voice: 'sorin' },
  stars: { name: '占いの人', voice: 'cul' },
  once: { name: '通りすがりの人', voice: 'hau' },
  tanaka: { name: '匿名希望さん', voice: 'kohaku' },
  hut: { name: '観測小屋', voice: 'hut' },
  box: { name: '箱の底', voice: 'hut' },
} as const satisfies Record<string, { name: string; voice: Actors }>;
export type SenderId = keyof typeof SENDERS;

export interface Letter {
  /** Its place from the top of the pile, from 1. */
  no: number;
  /** `YYYY-MM-DD`: when it came. */
  date: string;
  from: SenderId;
  /** What is said while it lies on the desk: 「」 is the letter itself, read by its writer. */
  lines: string;
}
export interface BoxPart {
  before?: string;
  letters: readonly Letter[];
  after?: string;
}

/** The stories that run through the pile, for reading one at a time. */
export const THREADS: readonly { id: string; name: string; from: readonly SenderId[] }[] = [
  { id: 'pudding', name: 'プリンのこと', from: ['pudding', 'next'] },
  { id: 'quiz', name: 'クイズ', from: ['quiz'] },
  { id: 'seed', name: 'ひまわり', from: ['seed'] },
  { id: 'pan', name: '鍋とふた', from: ['pan', 'lid'] },
  { id: 'aim', name: '目標', from: ['aim'] },
  { id: 'tiny', name: '小さい字', from: ['tiny'] },
  { id: 'mayor', name: '町長', from: ['mayor'] },
  { id: 'stars', name: '占い', from: ['stars'] },
];

/** The pile from the top: `date from` and the words, five to a part. */
const pile = (first: number, ...letters: readonly (readonly [string, SenderId, string])[]): Letter[] =>
  letters.map(([date, from, lines], i) => ({ no: first + i, date, from, lines }));

export const PARTS: readonly BoxPart[] = [
  {
    before: `
となり町ラジオです。ここからは、おたよりだけです。
hut: 観測小屋です。紙をめくりに来ました。
わたしの機械をのせていた箱を先日、どけたんです。
hut: ふたがついていた。
中におたよりが、50通。いちばん下は、3年まえです。
きょう、上から順にぜんぶ読みます。
hut: 上は新しい。下は古い。
……では話がうしろから始まりませんか。
hut: 始まる。`,
    letters: pile(1,
      ['2026-12-19', 'pudding', `
「プリンの件はもう忘れました」
何のプリンでしょう。
hut: 忘れていない人の字だ。`],
      ['2026-12-14', 'lid', `
「鍋と、ふたです。2人とも元気にしています」
「一度も読まれませんでしたが、おかげさまで」
……おかげはないと思います。`],
      ['2026-12-08', 'seed', `
「種の件で、3回目のお手紙です」
「ことしは、2万粒、とれました」
「もうおふろに入れません。引きとってください」
どうしてうちに言うんでしょう。`],
      ['2026-12-02', 'quiz', `
「先月のクイズの正解は、『冷蔵庫の中』でした」
問題がまだです。
hut: 下だ。`],
      ['2026-11-27', 'aim', `
「となりの人の名前がやっと分かりました」
「3年、かかりました。表札に書いてありました」`]),
  },
  {
    letters: pile(6,
      ['2026-11-03', 'quiz', `
「クイズです。わたしのめがねは、どこでしょう」
「わたしも知りません。至急、お答えください」
……冷蔵庫の中です。
hut: ひと月、おそい。`],
      ['2026-10-20', 'tiny', `
「よ」
……以上ですか。
hut: 次の紙がある。1枚に、1文字だ。
「め」
「ま」
「す」
「か」
読めます。`],
      ['2026-10-09', 'mayor', `
「町長です。前の手紙にまちがいが、ありました」
「87枚目の『は』を、『が』に直してください」
87枚目。
hut: 下のほうが厚い。気をつけて進む。`],
      ['2026-09-15', 'once', `
kiritan: 「先週の者です。解決しました。棒はぬけました」
何の棒ですか。先週の方は。
hut: この下は、8月だ。先週はない。
……棒。`],
      ['2026-08-30', 'pan', `
「ふたの方と、3人で、食事をしました」
「わたしと、ふたの方と、鍋です。湯どうふでした」
hut: 鍋も、1人に数える。`]),
  },
  {
    letters: pile(11,
      ['2026-08-11', 'seed', `
「種の件で、2回目のお手紙です」
「去年の40本が庭をこえました」
「いま、駅のほうへ向かっています」
ひまわりがですか。
hut: 観測した。8月、駅前、黄色。`],
      ['2026-07-22', 'pudding', `
「プリンの件はもう怒っていません」
「ただし、忘れることは、ありません」
このあと、忘れるんですよね。
hut: 5か月、かかる。`],
      ['2026-06-18', 'lid', `
「窓ごしに、まな板をのせた鍋を見つけました」
「読まれるのを、待っていられず、戸をたたきました」
「4軒先でした。ふたは、ぴったりでした」
わたしが読んでいたら。
hut: もっとかかった。`],
      ['2026-06-02', 'tiny', `
「これくらいで、読めますか」
見えますか。
hut: 見える。少し、しずかな字だ。`],
      ['2026-05-10', 'quiz', `
「先月の正解は、2番の、『となりの家』でした」
「たいへん、はずかしかったです」
「夕飯はからあげでした」
……食べてから、気づいたんですね。`]),
  },
  {
    letters: pile(16,
      ['2026-04-12', 'quiz', `
「クイズです。仕事から帰ると、知らないくつが、4足」
「ここは、どこでしょう。1番、うち。2番、となりの家」
「ただいまはもう言ってしまいました」
2番です。逃げてください。
hut: からあげが、あがるところだ。`],
      ['2026-01-05', 'aim', `
「ことしの目標は去年と、同じです」
去年のは。
hut: 下だ。`],
      ['2026-01-01', 'next', `
「あけまして、おめでとうございます。局のとなりの者です」
「ことしもまだ怒って、いらっしゃいますか」
わたしがですか。何を。
hut: 心当たりは。
ありません。となりに家があるんですか。
hut: ある。1歩だ。`],
      ['2025-12-16', 'stars', `
「夏の占い、当たりました。ありがとうございます」
「言われたとおり、右に曲がりませんでした」
占いは、やっていません。`],
      ['2025-11-23', 'lid', `
「ふたを、1枚、持っています。鍋がありません」
「鍋だけ持っている方はいませんか」
鍋の方のいちばん古いおたよりは。
hut: もっと下だ。鍋が下でふたが上。正しい。`]),
  },
  {
    letters: pile(21,
      ['2025-11-04', 'mayor', `
「町長です。前の手紙は紙がなくなりました」
「買ってきましたので、つづきから、書きます」
何枚、ありますか。
hut: 126枚。
……最後の1枚だけお願いします。
「以上、簡単ですが、ごあいさつと、いたします」`],
      ['2025-10-19', 'pudding', `
「プリンの件でいま、たいへん怒っています」
「怒っていることを書いておかないと、忘れそうです」
hut: 忘れないために怒っている。
ですから、何のプリンですか。`],
      ['2025-09-08', 'seed', `
「種の件で、1回目のお手紙です」
「去年の1本からとれた種を全部、まきました」
「40本、咲きました。来年も全部、まきます」
止めるなら、ここでしたね。
hut: 箱の下から止めるのか。`],
      ['2025-08-21', 'stars', `
「いて座です。夏の運勢をお願いします」
「読まれなかったら、右が悪い、という意味にとります」
……それで曲がらなかったんですか。4か月。`],
      ['2025-08-02', 'tiny', `
hut: 白い紙だ。……いや。書いてある。望遠鏡を出す。
hut: 「読まれないので、少し大きく書きました」
大きくして、これですか。`]),
  },
  {
    letters: pile(26,
      ['2025-07-13', 'pan', `
「朝市で鍋を買ったら、ふたがありませんでした」
「ふただけ持っている方はいませんか」
「いまはまな板をのせています」
4軒先にいますよ。ふたの方。
hut: 1年、まな板だった。`],
      ['2025-06-30', 'quiz', `
「先月の正解は、『分かりません』でした」
「わたしもまだ見ていないんです」`],
      ['2025-05-28', 'quiz', `
「クイズです。夜中に庭で音がしました」
「出てみると、丸い石が、1つ、増えていました」
「朝には、ありませんでした。さて、何でしょう」
石はお盆くらいですか。
hut: 名前もたぶん知っている。`],
      ['2025-04-02', 'pudding', `
「お祝いの品をそのまま、送り返すとは何ごとですか」
「戸の前に置いてありました。プリンが、です」
わたし、送り返したんですか。
hut: 手がないのに。`],
      ['2025-04-01', 'next', `
「局のとなりの者です。きょう、おわびに来ました」
「戸をたたいても曲しか聞こえませんでした」
「同じ味のプリンを戸の前に置いて帰ります」
……戸の前に。
hut: 次の日、だれかがそれを見た。
わたしはいま、はじめて聞きました。`]),
  },
  {
    letters: pile(31,
      ['2025-01-04', 'aim', `
「ことしの目標は去年と、同じです」
「去年の目標は大みそかに思い出しました」
もとの目標は。
hut: まだ下だ。`],
      ['2024-12-28', 'mayor', `
「町長です。年の終わりにひとこと、ごあいさつを」
hut: 87枚。
直しがあったのは最後の1枚ですね。
「なお、この町は」
hut: そこで、紙がなくなった。
desk: 「は」を、「が」に。
「なお、この町が」
……何が変わったんでしょう。`],
      ['2024-11-15', 'tiny', `
hut: また、白い紙だ。顕微鏡を借りてくる。
……どうですか。
hut: 「字が大きいと、言われたので、小さく書きます」`],
      ['2024-10-07', 'next', `
「局の方がプリンのことで怒っていると、聞きました」
「放送を聞いたら、ふつうの声で天気を読んでいました」
「ふつうの声で怒る人がいちばん、こわいです」
怒っていません。
hut: ふつうの声だ。`],
      ['2024-09-12', 'seed', `
「ひまわりが、1本、咲きました。うれしいです」
「種もとれそうです」
……急にこわくなってきました。`]),
  },
  {
    letters: pile(36,
      ['2024-08-26', 'pudding', `
「放送を毎日、聞いています」
「きょうも、『おいしかった』の、ひとことが、ありません」
……おいしかった、です。
hut: 食べていない。
口は話すほうしか、ありません。`],
      ['2024-08-05', 'once', `
akashi: 「うちの時計が、3分、おくれています」
akashi: 「駅の時計と、くらべました」
合っていますね、その時計。
hut: 1つだけ合っていた。`],
      ['2024-07-09', 'once', `
「きのうの手紙はなかったことに、してください」
「朝、起きたら、ふつうの気持ちでした」`],
      ['2024-07-08', 'once', `
「いま、夜中の2時です。決めました」
「あす、仕事をやめてラクダを飼います」
「もう名前もつけました。課長です」
hut: なかったことにする。
ラクダの課長。`],
      ['2024-06-20', 'once', `
metan: 「長ぐつを、片方、なくしました。左です」
metan: 「1つくらいすぐ出てくると、思います」
……1つ目がここにいました。
hut: 19個、出てきた。`]),
  },
  {
    letters: pile(41,
      ['2024-05-16', 'pudding', `
「プリンはお口に合いましたでしょうか」
「お返事はほんとうにいつでも、けっこうです」
このころはまだやさしいですね。
hut: 「いつでも」に線が引いてある。2本。`],
      ['2024-04-17', 'seed', `
「記念品の種が、1粒、とどきました。何の種でしょう」
「書いてないので、まいてみます」
記念品。どこのですか。
hut: 封筒に印刷がある。「となり町ラジオ」。
……配りました。当直になった、記念に。
hut: 2万粒。
引きとります。`],
      ['2024-04-02', 'hut', `
hut: 「観測小屋です。本日、晴れ。以上」
あなたの、おたよりですか。
hut: 電話をつける前だ。
この日、天気は「不明」と、読みました。
hut: 聞いていた。`],
      ['2024-03-14', 'tanaka', `
「前の手紙の名前は読まないで、ください」
「これからは匿名希望でお願いします」`],
      ['2024-03-12', 'tanaka', `
「2丁目の、ポストの前の、田中です」
「だれにも言えない、相談があります」
hut: おそかった。
町に、田中さんはたくさん、いますから。
hut: 2丁目の、ポストの前には、1人だ。`]),
  },
  {
    letters: pile(46,
      ['2024-01-09', 'next', `
「局のとなりの者です。うちの郵便受けにプリンが」
「どなたか知りませんが、ごちそうさまでした」
「かためで、とても好みでした」
……食べたのはこの方でしたか。`],
      ['2024-01-08', 'aim', `
「ことしの目標。となりの人の、名前をおぼえる」
hut: 3年後、表札で。`],
      ['2024-01-07', 'pudding', `
「きのうはお仕事中に失礼しました」
「戸をたたいたのですが、曲が大きくて」
「プリンは赤い郵便受けに入れました」
赤い、郵便受け。
hut: となりのだ。うちのは箱だ。`],
      ['2024-01-05', 'pudding', `
「新しい当直さん、おめでとうございます」
「あす、お祝いにプリンを持ってうかがいます」
……楽しみにしています。
hut: もう済んだ。`],
      ['2024-01-04', 'box', `
hut: 最後の1枚。おたよりでは、ない。箱の説明書だ。
hut: 「これは郵便受けです。毎朝、あけてください」
hut: 「上に機械をのせないでください」
……のっていました。3年。`]),
    after: `
プリンの方。おたより、いま、ぜんぶ読みました。
プリンはとなりの方が。かためで、好みだそうです。
hut: 感想、放送した。
（どん。どん。）
……だれか、戸をたたきましたか。
hut: 観測する。戸の前に、2人。お盆が、2つ。
hut: 黄色い。プリンだ。ひまわりでは、ない。
曲を止めます。どうぞ、あいています。`,
  },
];

export const LETTERS: readonly Letter[] = PARTS.flatMap((p) => p.letters);

const split = (text = '') => text.trim().split('\n').map((l) => l.trim()).filter(Boolean);
/** A line of the letter itself is said by whoever wrote it. */
const read = (l: Letter) => split(l.lines).map((s) => (s.startsWith('「') ? `${SENDERS[l.from].voice}: ${s}` : s));

export interface BoxLine {
  /** Ready for `layLines`: the voice, when it is not the 当直, and the words. */
  raw: string;
  /** The letter on the desk, or 0 before the first. */
  no: number;
}
/** What is said in part `n` (from 1), line by line. */
export function boxLines(n: number): BoxLine[] {
  const part = PARTS[n - 1];
  const last = part.letters[part.letters.length - 1];
  return [
    ...split(part.before).map((raw) => ({ raw, no: 0 })),
    ...part.letters.flatMap((l) => read(l).map((raw) => ({ raw, no: l.no }))),
    ...split(part.after).map((raw) => ({ raw, no: last.no })),
  ];
}
/** The name over a caption: the writer's, while the letter itself is read. */
export const boxName = (voice: Voice): string =>
  voice === 'desk' ? '当直' : voice === 'hut' ? '観測小屋' : (Object.values(SENDERS).find((s) => s.voice === voice)?.name ?? SENDERS.once.name);
export const boxScript = (n: number): string[] => boxLines(n).map((l) => l.raw);

/** The part on the air in slot `i` of an hour, from 1; 0 when it is not on. */
export const boxPartAt = (ymd: string, hour: number, i: number): number =>
  ymd >= BOX_FROM && BOX_HOURS.includes(hour) && i >= BOX_SLOT && i < BOX_SLOT + PARTS.length ? i - BOX_SLOT + 1 : 0;

/** 「2024年1月5日」 */
export const letterDate = (l: Letter): string => {
  const [y, m, d] = l.date.split('-').map(Number);
  return `${y}年${m}月${d}日`;
};
