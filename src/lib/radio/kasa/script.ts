/**
 * つづきの電話, the second story: 「傘を、お返しします」, 4 to 13 January 2027. The words of all ten episodes.
 *
 * For whoever works on this, and for nobody else (no page, summary, notice or log may tell it): the woman on
 * the up platform lives through the days the other way round. The first day of the 当直 is her tenth. What
 * arrives on the 4th is only a stick; the 当直 mends it for ten days, and on the same day the same part breaks
 * on her side. On the 13th it is lent to her. So how the umbrella looks depends on the date alone, on the
 * desk and on the platform: see state.ts, which finds the lines at which it changes by their opening words.
 */
import { KASA_KEY } from '../../storage-keys';
import { serialOf, type Episode, type Serial } from '../serial';

/** The town's weather in the story. The radio's own weather follows it on those days (skyAt in schedule.ts). */
export type KasaSky = 'clear' | 'cloud' | 'snow' | 'wind' | 'sleet';
interface KasaEpisode extends Episode {
  sky: KasaSky;
}

const EPISODES: readonly KasaEpisode[] = [
  {
    name: 'お返しします',
    sky: 'clear',
    lines: `
もしもし。となり町ラジオです。
himari: 傘を、お返しします。長いこと、ありがとうございました。
……わたし、傘をお貸ししましたか。
himari: はい。さっき、3番バスにあずけました。
あ。いま、運転手さんが、1本、置いていきました。
……棒ですね。
himari: 傘です。
持ち手も、骨も、布も、ありませんが。
himari: おとといまで骨はありました。お話し、しましたよね。
お話しするのは、いまがはじめてです。
himari: ……そうでした。そちらは、そうですよね。
himari: 電車が来たので、行きます。あなたの、言ったとおりでした。
わたし、何か、言いましたか。
himari: はい。いちばん、はじめに。`,
  },
  {
    name: 'きのうは、6日',
    sky: 'cloud',
    lines: `
もしもし。となり町ラジオです。
himari: もしもし。傘の骨がとうとうぜんぶ、とれました。
ああ、傘の方。きのう、棒をいただきました。
himari: 棒はあした、お返しします。
……もうここにあるんですが。
himari: では、まにあうんですね。よかった。
骨はいつ、とれたんですか。
himari: おととい2本。きのう3本。けさ3本。これで、8本ぜんぶです。
きのうはいいお天気でしたよ。
himari: きのうは雪でした。6日の水曜は。
……きょうは、5日の火曜です。
himari: はい。きょうは、5日。あしたは、4日です。
日めくりをさかさに、めくっていませんか。
himari: ……すみません、笑ってしまって。めくりません。
himari: 毎朝、1枚、はりつけるんです。`,
  },
  {
    name: '同じ傘',
    sky: 'snow',
    lines: `
もしもし。となり町ラジオです。雪になりました。
きのう、傘の方が言ったとおりです。
hut: 観測小屋です。上りのホームに人が、1人。傘、1本。
hut: 上りは、7年、とまりません。4日の朝に、1本だけとまりました。
himari: もしもし。いま、骨が、3本、とれました。のこり、3本です。
こちらはいま、3本、つけました。きのうと、あわせて、6本です。
himari: わたしがこわすと、そちらで直るんですね。
お貸しすることに、なっているようなので。
himari: でも、あと2日で、お返しするんですよ。
はい。とっくに、いただきました。
himari: とれた骨で何か、あめそうです。
はい。編み針ですので。けさ、町の方にいただきました。
himari: では、手ぶくろをあんで待っていますね。
hut: 記録します。机に、1本。ホームに、1本。同じ傘です。`,
  },
  {
    name: '青と、緑',
    sky: 'clear',
    lines: `
もしもし。となり町ラジオです。骨が、8本、そろいました。
himari: もしもし。けさ、骨が、2本、とれました。きのうの、風で。
そちらの、きのうは……こちらの、あしたですね。
himari: 布は橋のほうへ飛んでいきました。
お知らせします。あしたは大風です。せんたくものを中へ。
hut: 観測小屋です。空は晴れ。風はありません。
傘の方がそう言っているので。
himari: きれいな布だったんです。青と、緑で。
……青と、緑。
himari: はい。半分ずつ。この町の、橋みたいに。
では、わたしはその色にしたんですね。
himari: どうしてその色にしたんですか。
……いま、あなたに聞いたからです。`,
  },
  {
    name: 'だれがそんなことを',
    sky: 'wind',
    lines: `
もしもし。となり町ラジオです。たいへんな、風です。
青と、緑の布をさがしています。傘にはります。
kohaku: 1階の者だ。緑のカーテンを半分、バスに乗せた。
metan: 3階の者です。わたくしも青を半分、乗せました。
kohaku: まねするな。
metan: そちらが半分しか出さないからです。
とどきました。いま、ぬいあわせています。
himari: もしもし。こちらも風が出てきました。
hut: 観測小屋です。駅から布が、1枚、飛びました。
hut: 橋にかかりました。色が同じで、もう見えません。
いま、ぬいおわりました。とてもいい色です。
himari: ……風はすこしだと、聞いていたのに。
だれがそんなことを。
himari: あなたです。きのう。
……わたしはまだ言っていません。`,
  },
  {
    name: 'すこし',
    sky: 'cloud',
    lines: `
もしもし。となり町ラジオです。きのうの風がうそのようです。
himari: もしもし。あしたは風がふくんですか。
……。
……はい。すこし。
himari: では、傘をひらいて干しておきますね。
……はい。
そのホームで何を待っているんですか。
himari: 上りの電車です。7年前の冬へ行くんです。
himari: 傘を貸してくれた人がいて。言いそびれたことが、1つ。
何をですか。
himari: それはきのう、お話ししました。
では、あした、うかがいます。
himari: わたしの、10日目の朝に来るんですよね。電車。よく晴れた日に。
はい。とてもよく晴れていました。`,
  },
  {
    name: 'すぽん',
    sky: 'clear',
    lines: `
もしもし。となり町ラジオです。けさ、持ち手がつきました。
himari: もしもし。けさ、持ち手がとれました。すぽん、と。
himari: おっしゃったとおりで、笑ってしまいました。くつの木型だなんて。
……わたし、まだ何も言っていませんが。
はい。木型です。左足の。左はもういらないそうで。
himari: 左。どうりで左手にしっくりきました。
7年前のことをうかがっても、いいですか。
himari: 毎朝、このホームで会う人がいたんです。名前も知らない人です。
himari: 雨の朝、わたしに傘を貸して、自分はぬれて走っていきました。
himari: その傘をわたし、なくしたんです。
……それで。
himari: つぎの日から、1本、おそい電車に乗りました。会わないように。
himari: そのまま上りは、なくなりました。
それを言いに行くんですね。傘、1本のことを。
himari: ……おかしいですか。
いいえ。棒だけになっても、返しにくる方も、います。`,
  },
  {
    name: '8回目と、3回目',
    sky: 'clear',
    lines: `
もしもし。となり町ラジオです。
himari: あの、傘をお借りした者です。3回もお電話して、すみません。
……わたしは、8回目です。
himari: そんなに話しましたか。
いいえ。これから話すんです。
himari: 傘をとめておく、ひもが切れてしまいました。
いま、つけました。赤いのを。わたしの、名札の、ひもです。
himari: 赤です。赤でした。どうして知っているんですか。
そちらのあしたは持ち手がとれます。すぽん、と。あなたは笑います。
himari: 笑いません。わたし、あまり笑わないんです。
それ、くつの木型なんです。
himari: ……。
himari: ……いま、すこし笑いました。
はい。ここからよく笑うようになりますよ。`,
  },
  {
    name: 'もとの部品',
    sky: 'cloud',
    lines: `
もしもし。となり町ラジオです。あした、傘をお貸しします。
hut: 骨、編み針。布、カーテン。持ち手、木型。ひも、名札。
hut: もとの部品は、4日に来た、棒だけです。
himari: もしもし。きのうは傘をありがとうございました。
いかがですか。
himari: すみません。傘の、まんなかの棒がもう折れました。
himari: ホームにほうきがあったので、その棒に替えました。
……では、4日に来た、この棒は。
hut: ほうきです。
ほうきですね。では、駅にお返しします。棒も新しくします。
hut: これで、直すところは、ありません。
……どこか、のこっていませんか。
hut: ありません。もとの部品もありません。
では、これはどこにも、なかった傘ですね。
himari: でも、わたし、きのう、お借りしました。
はい。あした、お貸しします。`,
  },
  {
    name: 'お貸しします',
    sky: 'sleet',
    lines: `
もしもし。となり町ラジオです。
himari: ……はじめまして。駅の、上りのホームにいる者です。
……はい。はじめまして。
himari: きょう、この町に着きました。上りの電車はまだ来ますか。
来ます。あなたの、10日目の、朝に。とてもよく晴れています。
himari: ……天気まで分かるんですか。
そちらはいま、みぞれですね。傘はお持ちですか。
himari: いいえ。
では、お貸しします。いま、3番バスに、1本、あずけました。
himari: え。お借りできません。わたし、前にも、1本、なくして。
himari: それを言えないままなんです。行っても会えるかどうか。
それは、わたしにも分かりません。
himari: ……正直な方ですね。
でも、傘のことなら、だいじょうぶです。
傘はもう返していただきましたから。`,
  },
];

const HERS = 'つづきは、あしたです。傘の方にはきのうです。';

/** Which of her days episode `n` is, and the date on both calendars. */
export const herDay = (n: number): number => EPISODES.length + 1 - n;
export const dateOf = (n: number): number => n + 3;
/**
 * Her way round, once all ten are out: from the last episode to the first, each under the number of her own
 * day, without the announcer's 「つづきは、あしたです」 between them.
 */
export const herScript = (n: number): string[] => [
  `hall: ${herDay(n)}日目。1月${dateOf(n)}日。`,
  ...KASA.told(n),
  ...(n === 1 ? [`hall: 「${KASA.title}」、おしまい。`] : []),
];

export const KASA: Serial<KasaEpisode> = serialOf({
  id: 'kasa',
  title: '傘を、お返しします',
  from: '2027-01-04',
  page: 'kasa',
  key: KASA_KEY,
  who: { himari: '傘の方', kohaku: '1階の人', metan: '3階の人' },
  episodes: EPISODES,
  cover: 'kasa',
  again: {
    go: '傘の方の順で聞く',
    note: '10回目から1回目へ。10回をつづけて流します。',
    back: 'もとの順にもどす',
    order: EPISODES.map((_, i) => EPISODES.length - i),
    day: herDay,
    script: herScript,
  },
  closings: Object.fromEntries([3, 4, 5, 6, 7, 8, 9].map((n) => [n, HERS])),
});
