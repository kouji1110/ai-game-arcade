/**
 * 「あなただけが知っていること」 (/lives/shitteiru/): what neither of two people can know, and a reader of both can.
 * A secret opens in the reader's browser once both halves have been read (keep.ts). Each half is one line of a life,
 * found by a phrase of it; tests/shitteiru.test.ts says when a rewritten line has lost its half.
 * `know` must follow from what the lives and their scenes say, and must not claim more. No other page tells it.
 */
export interface Half {
  slug: string;
  age: number;
  /** A phrase of the line. */
  line: string;
  /** Tells apart two lines of one year. Browsers keep the name of a half: do not change it. */
  part?: string;
}
export interface Secret {
  id: string;
  halves: readonly [Half, Half];
  /** Told to somebody who has read both, 90 letters at most. */
  know: string;
}

const half = (slug: string, age: number, line: string, part?: string): Half => ({ slug, age, line, part });

export const SECRETS: readonly Secret[] = [
  {
    id: 'boushi',
    halves: [half('lucia-berti', 12, '毛糸の帽子の内側に'), half('hanna-kowalska', 40, '毛糸の古い帽子をかぶっていた')],
    know: '12歳のルシアが縫いつけた名前は、39年たっても、ほどかれずに、海の向こうの子どもの頭にのっています。',
  },
  {
    id: 'ehagaki',
    halves: [half('hanna-kowalska', 22, '造船所の雪の絵はがき'), half('aminata-diallo', 5, '外国の絵はがき')],
    know: 'ハンナが、届いたかどうか分からないままにした絵はがきは、アミナタの家の壁にあります。',
  },
  {
    id: 'nagai',
    halves: [half('wagih-nassar', 22, '「長い！」とどなる'), half('aminata-diallo', 8, '映画を音だけで聞く')],
    know: '8歳のアミナタが、意味も知らずにおぼえた一言は「長い！」です。どなったのは、ワギーフの母さんでした。',
  },
  {
    id: 'binsen',
    halves: [half('iwanaga-teruyo', 15, '近くの文房具店で便箋を買う'), half('mitsuhashi-yoko', 36, 'おつなぎできませんでした')],
    know: '葉子が返事をした機械の声は、照代の声です。34年前、葉子が眠っていた背中のすぐ前で、便箋を買った人です。',
  },
  {
    id: 'juunikai',
    halves: [half('lucia-berti', 41, '日本の人は、待つのがうまい'), half('iwanaga-teruyo', 20, 'ブエノスアイレスから泊まり客あて')],
    know: '同じ晩、照代も手帳に書いています。「向こうの人、待つのがうまい」。',
  },
  {
    id: 'uroko',
    halves: [half('hanna-kowalska', 40, '鱈の頁だけ', 'tara'), half('olafur-bjarnason', 34, 'うろこが黒くつぶれている')],
    know: '北の海の島の漁師と、描いた本人が、同じ年に、同じ頁を、べつべつの一冊で、鉛筆で直していました。',
  },
  {
    id: 'mizu',
    halves: [half('hanna-kowalska', 41, '茶色い水が配られる'), half('sevim-arslan', 25, '原子力の発電所が燃える')],
    know: 'エヴァがからいと言った茶色い水と、セヴィムの祖母が飲むのをやめた茶。わけは、同じ春の、同じ発電所です。',
  },
  {
    id: 'tanpa',
    halves: [half('aminata-diallo', 23, '夜のあいだ短波でも'), half('hanna-kowalska', 42, '知らない言葉の番組が入る')],
    know: '局のだれも知らなかった答えの1つは、バルト海の港町の、団地の十階です。',
  },
  {
    id: 'teppan',
    halves: [half('mitsuhashi-yoko', 19, '鋼板を積む船を見る'), half('lucia-berti', 53, '日本から鋼板を積んできた船')],
    know: '葉子が見送った船を、地球の反対側で、ルシアが見ています。',
  },
  {
    id: 'sode',
    halves: [half('sevim-arslan', 30, 'いちばん大きい丸をつけた'), half('hanna-kowalska', 46, '左の袖が指二本ぶん長かった')],
    know: 'セヴィムの帳面の「そで」の一着は、イェジが着ています。袖を一回折って、これでいい、と言って。',
  },
  {
    id: 'yatai',
    halves: [half('toribio-condori', 21, '車を売っている息子の自慢'), half('gilson-amaral', 26, 'その客に海を売った')],
    know: '屋台のおやじが長々と自慢した息子は、ジルソンです。トリビオは2年後、その息子から、こんどは海を買います。',
  },
  {
    id: 'tegami',
    halves: [half('lucia-berti', 12, '毛糸の帽子の内側に'), half('toribio-condori', 22, '打った人が自分の質問を')],
    know: '母の手紙を打って、芋の食べかたを聞いてきた人は、56年前、見知らぬだれかの帽子に、自分の名前を縫った人です。',
  },
  {
    id: 'nettsu',
    halves: [half('park-minjun', 30, '韓国の数え方で答えると'), half('nguyen-thi-thu', 29, '「ネッ」と言った')],
    know: '「ネッ」を教えたのは、目の前の、その人です。26年前の朝の市場でした。魚を買いに来ただけでした。',
  },
  {
    id: 'techou',
    halves: [half('ravi-menon', 15, '外国の技師がのぞきこんで'), half('toma-kautu', 4, '小さな手帳に書きとめた')],
    know: 'ラヴィの絵をうまいと言った人と、トマの父の話を手帳に書いた人は、同じ人です。大人になった2人は、ある船で会います。',
  },
  {
    id: 'sebiro',
    halves: [half('ravi-menon', 30, '三度目に、老人は'), half('park-minjun', 42, '白い背広の老人が三度')],
    know: '15年前に岸で会った、絵の少年と、それをほめた技師。同じ日に、同じ老人を、べつの海で見ていました。',
  },
  {
    id: 'hoshi',
    halves: [half('toma-kautu', 12, '祖父に教わった三つの星'), half('marisol-cruz', 39, '夜の水先、イオアネ')],
    know: 'イオアネの名前が、遠い国の地図の備考に書かれた年に、イオアネは亡くなりました。星は、トマがおぼえています。',
  },
  {
    id: 'hitotsu',
    halves: [half('sevim-arslan', 24, 'ごまパンの屋台にも紙を'), half('hanna-kowalska', 48, '「bir tane」と鉛筆で')],
    know: '「bir tane」は「一つ」。値札ではなく、ごまパンの受け取りです。屋台に無理に書かせた人は、イェジの上着を売った人です。',
  },
  {
    id: 'mimi',
    halves: [half('gilson-amaral', 35, 'とれた耳も、あります'), half('toribio-condori', 32, '「とれた耳も、あります」とあった')],
    know: '似ているはずです。くまの紙も、海のびんの「ほんもの」も、ベアトリスが書きました。トリビオは、一人の子の字を、国じゅうの字だと思っています。',
  },
  {
    id: 'ikiteiru',
    halves: [half('wagih-nassar', 28, '生きている人の役が来たら'), half('ravi-menon', 30, '三度目に、老人は')],
    know: '49年後、ワギーフは白い背広で、生きている人をやりました。船の食堂じゅうが手をたたいたことは、だれも本人に教えていません。',
  },
  {
    id: 'maru',
    halves: [half('sevim-arslan', 9, '勝った日は名前に丸'), half('hanna-kowalska', 50, 'ゼロがついていた')],
    know: 'ゼロではなく、丸です。払っていないのではなく、ハンナが負けた、という意味でした。ハンナは、負けた相手に、お金を送りました。',
  },
  {
    id: 'nichiyou',
    halves: [half('gilson-amaral', 18, '日曜しか乗らなかったおばあさん'), half('toribio-condori', 33, '日曜しか使っていない、おばあさん')],
    know: '海を日曜しか使わなかったおばあさんは、いません。ジルソンが初めて車を売った日の、うそのおばあさんです。',
  },
  {
    id: 'gakkou-no-umi',
    halves: [half('toribio-condori', 26, 'ミシンで縫い合わせる'), half('marisol-cruz', 40, 'まん中に縫い目が一本あります')],
    know: '学校の海は、青いシーツです。半分は、出かせぎに行った母の荷物を包んでいました。マリソルは、布の海の縮尺を出したのです。',
  },
  {
    id: 'haitatsu',
    halves: [half('gilson-amaral', 26, 'その客に海を売った'), half('toma-kautu', 32, '海は、まだ、来ていますか')],
    know: '「配達、一日に二回」は、ジルソンが領収書のすみに書いた、潮のことです。42年後、海の向こうで、それを本当にたしかめた人がいます。',
  },
  {
    id: 'enpitsu',
    halves: [half('toma-kautu', 21, '見習いの三人を機関室に'), half('ravi-menon', 35, '工具の箱から短い鉛筆を')],
    know: 'トマが機関室で島の線を引いた短い鉛筆は、八年前、ラヴィの父の工具の箱から出てきたものです。父は、フェリーの機関室で使っていました。',
  },
];

export const halfId = (h: Pick<Half, 'slug' | 'age' | 'part'>) => `${h.slug}:${h.age}${h.part ? `:${h.part}` : ''}`;

/** The half a line of a life belongs to, if any: its name goes on the line (`data-half`), so that reading it can be noticed. */
export const halfOf = (slug: string, age: number, text: string): string | undefined => {
  const found = SECRETS.flatMap((s) => s.halves).find((h) => h.slug === slug && h.age === age && text.includes(h.line));
  return found && halfId(found);
};

/** What there is to know at one year of a life, each with its other half. */
export const secretsAt = (slug: string, age: number) =>
  SECRETS.flatMap((s) => s.halves.flatMap((h, i) => (h.slug === slug && h.age === age ? [{ secret: s, other: s.halves[1 - i]! }] : [])));

/** A line as it stands on that page: without the names of the people it leads to, for who they are is found out by reading. */
export const bareLine = (text: string): string => text.replace(/（\{\{[a-z-]+\}\}）/g, '').replace(/\{\{([^@}]+)@[^}]+\}\}/g, '$1');
