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
……わたし、傘を、お貸ししましたか。
himari: はい。さっき、3番バスに、あずけました。
あ。いま、運転手さんが、1本、置いていきました。
……棒ですね。
himari: 傘です。
持ち手も、骨も、布も、ありませんが。
himari: きのうまで、骨は、ありました。お話し、しましたよね。
お話しするのは、いまが、はじめてです。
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
himari: もしもし。傘の骨が、とうとう、ぜんぶ、とれました。
ああ、傘の方。きのう、棒を、いただきました。
himari: 棒は、あした、お返しします。
……もう、ここに、あるんですが。
himari: では、まにあうんですね。よかった。
骨は、いつ、とれたんですか。
himari: おととい2本。きのう3本。けさ3本。これで、8本ぜんぶです。
きのうは、いいお天気でしたよ。
himari: きのうは、雪でした。6日の、水曜は。
……きょうは、5日の、火曜です。
himari: はい。きょうは、5日。あしたは、4日です。
日めくりを、さかさに、めくっていませんか。
himari: ……すみません、笑ってしまって。めくりません。
himari: 毎朝、1枚、はりつけるんです。`,
  },
  {
    name: '同じ傘',
    sky: 'snow',
    lines: `
もしもし。となり町ラジオです。雪に、なりました。
きのう、傘の方が、言ったとおりです。
hut: 観測小屋です。上りのホームに、人が、1人。傘、1本。
hut: 上りは、7年、とまりません。4日の朝に、1本だけ、とまりました。
himari: もしもし。いま、骨が、3本、とれました。のこり、3本です。
こちらは、いま、3本、つけました。きのうと、あわせて、6本です。
himari: わたしが、こわすと、そちらで、直るんですね。
お貸しすることに、なっているようなので。
himari: でも、あと2日で、お返しするんですよ。
はい。とっくに、いただきました。
himari: この骨、編み針ですよね。1本ずつ、太さが、ちがって。
はい。けさ、町の方に、いただきました。
himari: ああ。それで、あたたかいんですね。この傘。
hut: 記録します。机に、1本。ホームに、1本。同じ傘です。`,
  },
  {
    name: '青と、緑',
    sky: 'clear',
    lines: `
もしもし。となり町ラジオです。骨が、8本、そろいました。
himari: もしもし。けさ、骨が、2本、とれました。きのうの、風で。
そちらの、きのうは……こちらの、あしたですね。
himari: 布は、橋のほうへ、飛んでいきました。
お知らせします。あしたは、大風です。せんたくものを、中へ。
hut: 観測小屋です。空は、晴れ。風は、ありません。
傘の方が、そう言っているので。
himari: きれいな布だったんです。青と、緑で。
……青と、緑。
himari: はい。半分ずつ。この町の、橋みたいに。
では、わたしは、その色に、したんですね。
himari: どうして、その色に、したんですか。
……いま、あなたに、聞いたからです。`,
  },
  {
    name: 'だれが、そんなことを',
    sky: 'wind',
    lines: `
もしもし。となり町ラジオです。たいへんな、風です。
青と、緑の布を、さがしています。傘に、はります。
kohaku: 1階の者だ。緑のカーテンを、半分、バスに、乗せた。
metan: 3階の者です。わたくしも、青を、半分、乗せました。
kohaku: まねするな。
metan: そちらが、半分しか、出さないからです。
とどきました。いま、ぬいあわせています。
himari: もしもし。こちらも、風が、出てきました。
hut: 観測小屋です。駅から、布が、1枚、飛びました。
hut: 橋に、かかりました。色が、同じで、もう、見えません。
いま、ぬいおわりました。とても、いい色です。
himari: ……風は、すこしだと、聞いていたのに。
だれが、そんなことを。
himari: あなたです。きのう。
……わたしは、まだ、言っていません。`,
  },
  {
    name: 'すこし',
    sky: 'cloud',
    lines: `
もしもし。となり町ラジオです。きのうの風が、うそのようです。
himari: もしもし。あしたは、風が、ふくんですか。
……。
……はい。すこし。
himari: では、傘を、ひらいて、干しておきますね。
……はい。
そのホームで、何を、待っているんですか。
himari: 上りの電車です。7年前の冬へ、行くんです。
himari: 傘を、貸してくれた人が、いて。言いそびれたことが、1つ。
何を、ですか。
himari: それは、きのう、お話ししました。
では、あした、うかがいます。
himari: わたしの、10日目の朝に、来るんですよね。電車。よく晴れた日に。
はい。とても、よく晴れて、いました。`,
  },
  {
    name: 'すぽん',
    sky: 'clear',
    lines: `
もしもし。となり町ラジオです。けさ、持ち手が、つきました。
himari: もしもし。けさ、持ち手が、とれました。すぽん、と。
himari: おっしゃったとおりで、笑ってしまいました。くつの木型だなんて。
……わたし、まだ、何も、言っていませんが。
はい。木型です。左足の。左は、もう、いらないそうで。
himari: 左。どうりで、左手に、しっくりきました。
7年前のことを、うかがっても、いいですか。
himari: 毎朝、このホームで会う人が、いたんです。名前も、知らない人です。
himari: 雨の朝、わたしに傘を貸して、自分は、ぬれて、走っていきました。
himari: その傘を、わたし、なくしたんです。
……それで。
himari: つぎの日から、1本、おそい電車に、乗りました。会わないように。
himari: そのまま、上りは、なくなりました。
それを、言いに行くんですね。傘、1本のことを。
himari: ……おかしいですか。
いいえ。棒だけになっても、返しにくる方も、います。`,
  },
  {
    name: '8回目と、3回目',
    sky: 'clear',
    lines: `
もしもし。となり町ラジオです。
himari: あの、傘をお借りした者です。3回も、お電話して、すみません。
……わたしは、8回目です。
himari: そんなに、話しましたか。
いいえ。これから、話すんです。
himari: 傘を、とめておく、ひもが、切れてしまいました。
いま、つけました。赤いのを。わたしの、名札の、ひもです。
himari: 赤です。赤でした。どうして、知っているんですか。
そちらの、あしたは、持ち手が、とれます。すぽん、と。あなたは、笑います。
himari: 笑いません。わたし、あまり、笑わないんです。
それ、くつの、木型なんです。
himari: ……。
himari: ……いま、すこし、笑いました。
はい。ここから、よく笑うように、なりますよ。`,
  },
  {
    name: 'もとの部品',
    sky: 'cloud',
    lines: `
もしもし。となり町ラジオです。あした、傘を、お貸しします。
hut: 骨、編み針。布、カーテン。持ち手、木型。ひも、名札。
hut: もとの部品は、4日に来た、棒だけです。
himari: もしもし。きのうは、傘を、ありがとうございました。
いかがですか。
himari: すみません。傘の、まんなかの棒が、もう、折れました。
himari: ホームに、ほうきがあったので、その棒に、替えました。
……では、4日に来た、この棒は。
hut: ほうきです。
ほうきですね。では、駅に、お返しします。棒も、新しくします。
hut: これで、直すところは、ありません。
……どこか、のこっていませんか。
hut: ありません。もとの部品も、ありません。
では、これは、どこにも、なかった傘ですね。
himari: でも、わたし、きのう、お借りしました。
はい。あした、お貸しします。`,
  },
  {
    name: 'お貸しします',
    sky: 'sleet',
    lines: `
もしもし。となり町ラジオです。
himari: ……はじめまして。駅の、上りのホームに、いる者です。
……はい。はじめまして。
himari: きょう、この町に、着きました。上りの電車は、まだ、来ますか。
来ます。あなたの、10日目の、朝に。とても、よく晴れています。
himari: ……天気まで、分かるんですか。
そちらは、いま、みぞれですね。傘は、お持ちですか。
himari: いいえ。
では、お貸しします。いま、3番バスに、1本、あずけました。
himari: え。お借りできません。わたし、前にも、1本、なくして。
himari: それを、言えないままなんです。行っても、会えるかどうか。
それは、わたしにも、分かりません。
himari: ……正直な方ですね。
でも、傘のことなら、だいじょうぶです。
傘は、もう、返していただきましたから。`,
  },
];

const HERS = 'つづきは、あしたです。傘の方には、きのうです。';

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
    note: '10回目から1回目へ。10回を、つづけて流します。',
    back: 'もとの順にもどす',
    order: EPISODES.map((_, i) => EPISODES.length - i),
    day: herDay,
    script: herScript,
  },
  closings: Object.fromEntries([3, 4, 5, 6, 7, 8, 9].map((n) => [n, HERS])),
});
