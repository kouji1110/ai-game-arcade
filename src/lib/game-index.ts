import { IDEAS } from './nanpun-ideas';

/** The list of games in words (GameIndex.astro): a title and one sentence each, by how long one round takes. */
export interface IndexGame {
  id: string;
  title: string;
  description: string;
  players?: readonly [number, number];
}

/** The longest round of each group, in minutes. */
const LENGTHS = [
  { most: 3, label: '3分まで' },
  { most: 4, label: '4分' },
  { most: 5, label: '5分' },
  { most: 7, label: '6〜7分' },
  { most: Infinity, label: '8分から' },
] as const;

const minutes = new Map(IDEAS.flatMap((i) => (i.ref.startsWith('game:') ? [[i.ref.slice(5), i.min] as const] : [])));

/** Games whose description opens with a scene: what one does in them, in one sentence. */
const SAY: Readonly<Record<string, string>> = {
  'engawa-ohajiki': '相手の顔色を見て、いちばん当てにくい2枚のおはじきをはじかせる',
  'hikitsugi-memo': '3時間で記憶が消えるAIになって、次の自分に3行のメモを残す',
  'hitori-osouji': 'さっきの自分の動きがそのまま残る。何人もの自分とほこりをはくパズル',
  'hiza-neko': 'ひざのねこを起こさずに、すわったままみかんやスマホをたぐりよせる',
  ichijiya: '品物の名前を1字だけ入れかえて、お客のほしい物に変えて売るパズル',
  'ichiman-nen': 'かいた生きものを島に放して、子孫がどんな姿になるかを1万年ながめる',
  'ippo-juunen': '1歩で10年たつカメを、町にふさがれる前に友だちの所まで歩かせるパズル',
  'jidou-door': '自動ドアになって、入る人には開け、通りすぎる人には開けない',
  'jutai-wo-kesu': '車1台に電話してすきまを作り、うしろの渋滞を消す',
  'ki-no-tonari': '庭に漢字を置いてくっつけ、新しい字を見つける。人と木で「休」',
  'kitta-hito': 'みんなが選んだあとの1切れが自分の分。大きいのが残るようにケーキを切る',
  'kotei-yukigassen': '壁の雪を玉にして投げあう。はずすと、相手の壁が高くなる',
  'mae-neko-yoko-sakana': 'かわりばんこに木を1個ずつぬく。壁の影に穴をあけたほうの負け。6人までは、かいた絵の影を当てる',
  'sanpun-hakarenai': '停電の夜、じいちゃんの長話と妹の歌で、カップめんの3分をちょうどにはかる',
  'juubyou-damatte': '頭の中で10秒を数えて押す。そのあいだ、横から数字ばかり言われる',
  aiaigasa: '小さい傘を相手のほうへ寄せて歩く。こっちを見る瞬間だけ、まん中にもどす',
  tsukkomi: '漫才の舞台で、相方のおかしな話に1回だけつっこむ',
  'kabe-don': 'となりの人のノックの意味を読みとって、かべをたたいて返事をする',
  'tape-no-hashi': '1本のテープを家族と使う。つぎの人のくせを読んで、はしを折っておくかを決める',
  'moto-wa': '散らかった部屋の物を、最後に起きたことから順にもどし、もとが分かったら1回だけ手を出す',
  uchidokoro: '点のない貼り紙に「、」を1つ打つ。打った所のとおりのことが、町で起きる',
  tomarenai: '使うと小さくなる石けんを、桶やマットに当てて石けん置きまですべらせる',
  terebi: '切ったテレビから音がしたら、急につけて、休んでいる人を見つける',
  oyayubi: '電車でとなりの人の推理小説を横目で読み、降りる駅までに犯人を当てる',
  'mou-nai-mise': 'もうない店を目印にした電話の道案内で、いまの町を歩く',
  nagadenwa: '大家さんの長い電話に、ちょうどいい所でちょうどいい相づちを打つ',
  'nansai-no-toki': 'ある人の一生に起きたことを読んで、何歳のときの話かを当てる',
  'onaji-toshi': '同じ年の出来事が4つ。それぞれだれの1年かを当てる',
  'oyasumi-danchi': 'あくびを1回うつして、団地の明かりをぜんぶ消すパズル',
  'poi-ichimai': '紙のぬれていない所を使って、1枚で何匹すくえるかの金魚すくい',
  'rakugaki-aruku': '自分のかいた絵に足が生える。ほめて、歩きかたを覚えさせる',
  'santa-no-shitami': '明るいうちに部屋を覚えて、暗くなったらおもちゃをふまずに歩く',
  'sekken-suberi': '銭湯で石けんを1つはじいて、全員をすべらせる',
  shiritori: '「ん」で終わらせても続けてくる子を相手に、しりとりを終わらせる',
  'sonna-koto': '聞きちがえる人たちに話を伝えて、町のうわさと同じ文に変えるパズル',
  'star-catcher': '夜空から降ってくる星を、カゴで受けとめる',
  tateyomi: '手紙の1行の字数を変えて、たての列にかくれた本音をさがす',
  ugoitenaimon: '1人で鬼になって、だるまさんがころんだ。影を見て、うごいた子をつかまえる',
  yomawari: '拍子木を打って、火を消し忘れた家だけを起こす。赤ちゃんは起こさない',
  'yosoku-henkan': '前の持ち主のくせが残る予測変換だけで、メッセージに返事をする',
  'yoyaku-gomei': '7人のうち2人がたぬき。話を聞いて見つける、1人用の正体さがし',
  'zenbu-ka': '「か」で始まる32枚のかるた。もう出た歌を覚えていると、早く取れる',
};

const sentences = (text: string) => text.match(/(?:「[^」]*」|[^。？！「])*(?:[。？！]\s*|$)/g)!.filter(Boolean);

/** What one does in the game: the first sentence of its description, and the next one too when the first only sets the scene. */
export function inWords(text: string): string {
  const [first = '', second = ''] = sentences(text);
  const some = first.length < 18 && first.length + second.length <= 56 ? first + second : first;
  return some.trim().replace(/。$/, '');
}

export function byMinutes<T extends IndexGame>(games: readonly T[]) {
  let from = 0;
  return LENGTHS.map(({ most, label }) => {
    // A game without a plan of its own counts as a middle one, so that none is missing.
    const some = games.filter((g) => {
      const min = minutes.get(g.id) ?? 5;
      return min > from && min <= most;
    });
    from = most;
    return { label, games: some.map((g) => ({ id: g.id, title: g.title, players: g.players, say: SAY[g.id] ?? inWords(g.description) })) };
  }).filter((g) => g.games.length);
}
