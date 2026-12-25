/**
 * What the bear dreams: ten mornings, each in a form of its own, and in each form a line for every one of the twelve things, so
 * whatever was laid down is really what the dream is about. A dream is `open`, the lines of all things of the day before, `close`.
 * Rules (docs/kuma-no-yume.md, from the three who read the samples): papers and lists on three mornings of ten at most, never a
 * second bear, one morning of a few letters after a long one, and the dragon comes back. Every line has to work alone, beside
 * any other, and for somebody who has read none of the days before.
 */
import { DAYS, THINGS, dayAfter, indexOf, type Laid, type ThingId } from './days';

export interface Morning {
  /** What kind of thing it is, over the dream. */
  form: string;
  open?: string;
  lines: Readonly<Record<ThingId, string>>;
  close?: string;
}

/** The first night nobody could lay anything down yet: the lid lay there already. */
export const FIRST_THING: ThingId = 'futa';
const FIRST_DREAM = 'くまは盾を手に入れ、勇者になった。竜が火をふいた。盾で受けた。竜が言った。「それ、うちのなべのふた」。返したら、カレーをよそってくれた。甘口だった。';

/** For the mornings from 3 to 11 January. */
export const MORNINGS: readonly Morning[] = [
  {
    form: '寝言',
    open: '夜中に、寝言を言いました。',
    lines: {
      mikan: '「みかん、あと1個だけ。……箱で」',
      tebukuro: '「右手さん。右手さん。お連れさまが、お待ちです」',
      tokei: '「あと5分。……あと5分。……あと、3か月」',
      nagagutsu: '「左です。どうがんばっても、左です」',
      futa: '「ふた、返したよね。……じゃあ、これは、どこのふた」',
      kitte: '「ぼくを、春まで。……速達で」',
      banana: '「もしもし。……すみません。いま、電話を食べてしまって」',
      mushimegane: '「でかい。アリが、でかい。……あ、すみません、アリさん」',
      taiko: '「はい、いま開けます。……どんどんって、だれ」',
      hasami: '「干さないで。……ぬれてないから。干さないで」',
      makura: '「となり、空いてますよ。……どうぞ。……足、冷たいですね」',
      botan: '「押してない。……押してない。……さわっただけ」',
    },
  },
  {
    form: '夢',
    open: 'くまは、山のコンビニで夜勤をしていた。',
    lines: {
      mikan: 'みかんを「あたためますか」と聞いてしまった。客は「はい」と言った。',
      tebukuro: '手袋を、片方だけ返品したい客が来た。理由は「けんか別れ」だった。',
      tokei: '目ざまし時計が、棚で鳴った。商品が、ぜんぶ起きた。おにぎりまで。',
      nagagutsu: '左の長ぐつが、買い物に来た。「右の人は、もう来ましたか」と聞かれた。',
      futa: '竜が、なべのふたを買いに来た。袋はいらないと言って、かぶって帰った。',
      kitte: 'おでこに切手をはった客が、そのまま棚にならんだ。朝の便で出るそうだ。',
      banana: 'バナナで払う客が来た。おつりに、皮をわたした。',
      mushimegane: '客が、値札のうらの小さい字を、虫めがねで読み上げた。「冬眠中の方には、お売りできません」',
      taiko: 'たいこが、入口に立っていた。だれか来るたびに、どん、と鳴って、そのたびに全員がおじぎをした。',
      hasami: '立ち読みの客のページを、洗たくばさみでとめておいた。客は、まだ同じページを読んでいる。',
      makura: '2つめの枕に「半額」のシールをはった。1つめの枕が、それを見て、泣いた。',
      botan: 'レジの画面に「20さい以上ですか」と出た。ボタンには「押すな」と書いてある。くまは7さいなので、押さなかった。',
    },
    close: '朝になった。給料は、どんぐりで出た。',
  },
  {
    form: '夢の中の天気予報',
    open: 'くまの夢の、あすの天気です。',
    lines: {
      mikan: '山ぞいでは、昼すぎから、みかんが降ります。皮にくるまれているので、ぬれる心配はありません。',
      tebukuro: 'あすの気温は、手袋のある手が18度、ない手が氷点下3度。',
      tokei: '目ざまし前線が、北へ進んでいます。通りすぎた町から順に、「あと5分」が観測されています。',
      nagagutsu: '水たまりは、左の長ぐつ用です。右足の方は、けんけんでお通りください。',
      futa: '雨は、なべのふたで十分ふせげます。ただし、竜の火が降る所では、おかずもご用意ください。',
      kitte: '南風が強くなります。切手をはっていない方は飛ばされません。はった方は、とどきます。',
      banana: '夜は、黄色い三日月が出ます。手のとどく方は、皮をむいてからごらんください。',
      mushimegane: '虫めがねで見るような大きな雪になるでしょう。1つぶで、出口がふさがる見こみです。',
      taiko: '夜おそく、かみなり。たいこの音だけです。光のほうは、係が寝ています。',
      hasami: '風で雲が飛ばされそうなので、洗たくばさみでとめました。朝の雲には、あとがつきます。',
      makura: '所により、寝ぐせ。枕が2つある所では、両がわに出るでしょう。',
      botan: '空に「押すな」と書いたボタンが1つ出ています。だれかが押すと、夏になります。だれかが、押しそうです。',
    },
    close: 'ふとんの中は、あすも、あたたかいでしょう。',
  },
  {
    form: '夢',
    open: '夢の中は、夏だった。くまは、海にいた。',
    lines: {
      mikan: '水平線に、みかんが半分しずんでいた。みんな、夕日だと言って写真をとっていた。くまは、食べた。夜になった。',
      tebukuro: '手袋が、片方流れてきた。もう片方は、向こう岸で、手をふっていた。',
      tokei: '砂の中で、目ざまし時計が鳴った。カニが、全員、出勤した。',
      nagagutsu: '左の長ぐつに、海をくんだ。のぞくと、小さい海で、小さい船が、右の長ぐつをさがしていた。',
      futa: '竜が、なべのふたで波に乗っていた。じゅっ、と音がして、波が、ぜんぶ湯気になった。',
      kitte: '海に、切手を1枚はった。つぎの日、海がとどいた家から、電話が来た。',
      banana: 'バナナの舟で、沖へ出た。沖で、腹がへった。',
      mushimegane: '虫めがねで砂を1つぶ見たら、岩だった。登るのに、午前中いっぱいかかった。',
      taiko: 'たいこをたたくと、花火が上がった。昼なので見えなかったが、みんな「きれい」と言ってくれた。',
      hasami: '日かげがないので、自分の影を、洗たくばさみで背中にとめた。影は、早く帰りたがった。',
      makura: '2つめの枕を、浮き輪にした。寝たまま、沖まで行った。',
      botan: '沖に「押すな」と書いたボタンがあった。泳いでいって、押した。海が、ごぼごぼと、ぬけはじめた。',
    },
    close: '波の音が、ずっとしていた。起きている人は、それを、くまのいびきと呼ぶ。',
  },
  {
    form: '夢への苦情',
    open: '夢に出た物から、苦情がとどいた。',
    lines: {
      mikan: 'みかんより。「出るたびに食べられます。一度くらい、さいごまで話を聞いてください」',
      tebukuro: '手袋より。「『片方だけ』と呼ばないでください。『もう片方が、いま来るところ』です」',
      tokei: '目ざまし時計より。「わたしは、起こすのが仕事です。冬眠中の方のとなりに置くのは、いやがらせです」',
      nagagutsu: '左の長ぐつより。「くまさんの足は4本です。わたしが何本目か、はっきりさせてください」',
      futa: 'なべのふたより。「盾にされました。竜にも持っていかれました。わたしは、なべに帰りたいだけです」',
      kitte: '切手より。「うらをなめるのは、かまいません。なめたあと『もう1枚』と言うのは、やめてください」',
      banana: 'バナナより。「電話ではありません。舟でもありません。そろそろ、むいてください」',
      mushimegane: '虫めがねより。「大きく見えるのは、わたしのせいではありません。アリから、あやまれと言われています」',
      taiko: 'たいこより。「どん、と言うたびに『どうぞ』と言われます。ノックではありません。曲です」',
      hasami: '洗たくばさみより。「夢のはしを、毎晩とめているのは、わたしです。手がつかれました。はなしても、いいですか」',
      makura: '2つめの枕より。「1つめの枕に、頭。わたしに、よだれ。この分けかたは、だれが決めましたか」',
      botan: 'ボタンより。「『押すな』と書いてあります。読めないのかと思ったら、声に出して読んでから、押しました」',
    },
    close: 'くまの返事。「寝ていたので、わかりません」',
  },
  {
    form: '夢',
    lines: {
      mikan: 'むいた。中も、みかんだった。',
      tebukuro: '片手で、拍手した。',
      tokei: '鳴る前に、止めた。',
      nagagutsu: 'はいた。ぬげない。',
      futa: '開けた。春だった。閉めた。',
      kitte: 'おでこに、はられた。',
      banana: 'すべった。まだ、すべっている。',
      mushimegane: 'アリをのぞいた。のぞき返された。',
      taiko: 'どん。',
      hasami: '鼻を、とめられた。',
      makura: '夢の中でも、寝た。',
      botan: '押した。',
    },
  },
  {
    form: '夢',
    open: '竜から手紙が来た。なべのふたを返してもらったお礼に、夕飯をごちそうしたいという。',
    lines: {
      mikan: '手みやげのみかんを、竜は、鼻息で焼きみかんにしてくれた。',
      tebukuro: '手みやげの手袋は、片方だけだった。竜は「ちょうどいい。もう片手は、おたまを持つので」と言った。',
      tokei: '目ざまし時計をわたすと、竜は「300年後に鳴るようにして」とたのんだ。',
      nagagutsu: '玄関で、左の長ぐつをぬいだ。竜のくつ箱には、左ばかり、34足あった。',
      futa: 'くまは、べつのなべのふたを持っていった。竜の、べつのなべに、ぴったりだった。竜は、少し泣いた。',
      kitte: '切手を1枚、竜のうでにはった。竜は「どこへとどくの」と言って、うれしそうに荷物をまとめた。',
      banana: 'バナナは、カレーに入った。「かくし味です」。かくれずに、1本、立っていた。',
      mushimegane: '虫めがねで見ると、竜のうろこの1枚ずつに、小さく「おかわりどうぞ」と書いてあった。',
      taiko: '家の前で、たいこをたたいた。竜が出てきて、「ベル、ありますよ」と言った。',
      hasami: '竜は、洗たくばさみで、口のはしをとめた。「食事中に火が出ると、いけないので」',
      makura: '枕を持っていったので、泊まる気だと思われた。泊まった。',
      botan: '「押すな」と書いたボタンをわたすと、竜は、じっと見て、「どうぞ、お先に」と言った。',
    },
    close: 'カレーは、また甘口だった。竜は言った。「辛いと、火が出るから」',
  },
  {
    form: '夢で見た「春の作り方」',
    open: '用意するもの。冬を、1つ。',
    lines: {
      mikan: 'みかんの皮を、雪の上にならべる。太陽が、仲間だと思って寄ってくる。',
      tebukuro: '片方だけの手袋を、木の枝にかけておく。枝が手を出したら、それが芽。',
      tokei: '目ざまし時計を、土にうめる。カエル用なので、カエルに、何時がいいか聞いておく。',
      nagagutsu: '左の長ぐつに、雪どけ水を入れる。右に入れると、秋になる。',
      futa: 'なべのふたで、北風をあおぐ。むこうが先に、いやになるまで。',
      kitte: '切手をはった封筒に「南」とだけ書いて、ポストへ。4日ほどで、南風がとどく。',
      banana: 'バナナを、軒下につるす。黄色い鳥が見て、「あ、もう来ていいんだ」と思う。',
      mushimegane: '虫めがねで、日なたを集める。こげる前に、日かげにも分ける。',
      taiko: 'たいこを、そっとたたく。雪が「かみなりかな」と思って、川のほうへ逃げる。',
      hasami: '冬のはしを洗たくばさみでとめて、日に干す。かわくと、軽くなって、飛んでいく。',
      makura: '2つめの枕をやぶって、羽を外にまく。雪が、自分はもう古いと思う。',
      botan: 'ボタンの「押すな」を消して、「さくら」と書く。だれかが、がまんできずに押す。',
    },
    close: 'さいごに、ふたをして、3か月ねかせる。',
  },
  {
    form: 'くま、起きる',
    open: 'くまが、目をさました。夢ではない。',
    lines: {
      mikan: 'みかんは、しわしわになっていた。くまは「ぼくもだ」と言って、食べた。',
      tebukuro: '片方だけの手袋を、右手にはめた。左手がじっと見ていたので、かわりばんこにした。',
      tokei: '起きたのは、目ざまし時計のせいだった。3か月、早かった。',
      nagagutsu: '左の長ぐつに、頭を入れた。あたたかかった。足を入れる物だと、だれも教えていない。',
      futa: 'なべのふたを見て、くまは、あたりを見まわした。カレーのにおいは、しなかった。',
      kitte: '鼻の頭に、切手がくっついていた。どこへ出されるところだったのだろう。',
      banana: 'バナナは、まっ黒になっていた。「夜のバナナだ」と、くまは言った。',
      mushimegane: '虫めがねで、自分の足のうらを見た。山だった。',
      taiko: 'たいこを、1回だけたたいた。屋根から、雪がぜんぶ落ちた。それで、やめた。',
      hasami: '耳に、洗たくばさみがついていた。どうりで、静かだった。',
      makura: '2つめの枕に、よだれのあとがあった。いつ行ったのか、くまにも分からない。',
      botan: 'ボタンを押した。「押すな」と書いてあるのに気づいたのは、そのあとだった。',
    },
    close: '枕元の物を押し入れにしまったら、もう一度、寝るそうだ。春まで、まだ3か月ある。',
  },
];

export interface Dream {
  day: string;
  form: string;
  open?: string;
  /** One line for each thing, with the thing it is about. */
  lines: readonly { thing: ThingId; text: string }[];
  close?: string;
  /** Nothing lay there: no dream, it only turned over. */
  none?: true;
}
/** The dream of a morning; undefined before the first and after the last. */
export function dreamOf(day: string, laid: Laid): Dream | undefined {
  const i = indexOf(day);
  if (i < 0 || i >= DAYS.length) return undefined;
  if (i === 0) return { day, form: '夢', open: '枕元に、なべのふたが1つあった夜の夢です。', lines: [{ thing: FIRST_THING, text: FIRST_DREAM }] };
  const { form, open, lines, close } = MORNINGS[i - 1];
  const things = laid[dayAfter(day, -1)] ?? [];
  const last = i === DAYS.length - 1;
  if (!things.length && !last) return { day, form: '夢は、見ませんでした', lines: [], none: true };
  return { day, form, open, lines: THINGS.map((t) => t.id).filter((id) => things.includes(id)).map((thing) => ({ thing, text: lines[thing] })), close };
}
