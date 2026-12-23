/**
 * 「ふたりの目で」 (/lives/futari/): the places where two lives touch, each drawn twice, once through
 * either person's eyes. The words shown are the lives' own lines, found by a phrase in them
 * (`line`), so a rewrite of the life is a rewrite here; tests/futari.test.ts says when one is gone.
 */
export interface Eye {
  slug: string;
  /** A phrase of the year's line to show. Without it the life says nothing about this day. */
  line?: string;
  /** What is in the picture, for the caption and for people who cannot see it. */
  sees: string;
}

export interface Moment {
  id: string;
  year: number;
  title: string;
  left: Eye;
  right: Eye;
  /** Where the yellow thing is, in %: the other view opens from here. */
  at: readonly [number, number];
  /** What neither of the two can know. */
  later: string;
}

export const MOMENTS: readonly Moment[] = [
  {
    id: 'boushi',
    year: 1946,
    title: '名前を縫った帽子',
    left: { slug: 'lucia-berti', line: '毛糸の帽子の内側に', sees: '教会の机で、帽子に自分の名前を縫いつけている。となりは、ヨーロッパへ送る箱。' },
    right: { slug: 'hanna-kowalska', line: '毛糸の帽子をもらう', sees: '母の手が、帽子をかぶせてくる。目の上に、さかさまの字が見える。' },
    at: [46, 45],
    later: '39年後の夏、ハンナの弟の娘が、この帽子をかぶっています。名前は、縫いつけられたままです。',
  },
  {
    id: 'ehagaki',
    year: 1967,
    title: '宛名の足りない絵はがき',
    left: { slug: 'hanna-kowalska', line: '造船所の雪の絵はがき', sees: '港の見える机で、絵はがきを書いている。宛名は、町の名前と「郵便局の近く」だけ。' },
    right: { slug: 'aminata-diallo', line: '外国の絵はがき', sees: '父が、絵はがきを壁にとめる。5歳のアミナタは、手をのばしても届かない。' },
    at: [55, 50],
    later: 'ハンナは、届いたことを知りません。アミナタは、だれが書いたのかを知りません。',
  },
  {
    id: 'binsen',
    year: 1970,
    title: '文房具店の、お昼寝',
    left: { slug: 'iwanaga-teruyo', line: '近くの文房具店で便箋を買う', sees: '便箋を買う。お店の人の背中で、女の子が眠っている。' },
    right: { slug: 'mitsuhashi-yoko', sees: '眠っている。まぶたの向こうで、声だけがする。' },
    at: [38, 60],
    later: '照代は、このあと大阪へ出て、ホテルの交換手になります。つぎの絵が、その5年後です。',
  },
  {
    id: 'juunikai',
    year: 1975,
    title: '12回の呼び出し',
    left: { slug: 'iwanaga-teruyo', line: 'ブエノスアイレスから泊まり客あて', sees: '大阪は夜中の2時10分。ホテルの交換台で、部屋の人が出るのを待っている。' },
    right: { slug: 'lucia-berti', line: '日本の大阪のホテルへ', sees: 'ブエノスアイレスは昼の2時10分。電話局の交換台で、切らずに待っている。' },
    at: [55, 48],
    later: '照代は手帳に「向こうの人、待つのがうまい」と書き、ルシアは家で「日本の人は、待つのがうまい」と言いました。',
  },
  {
    id: 'tanpa',
    year: 1987,
    title: '知らない言葉の番組',
    left: { slug: 'hanna-kowalska', line: '知らない言葉の番組が入る', sees: '日曜の夜おそく、団地の十階のラジオに、女の人の声が入る。' },
    right: { slug: 'aminata-diallo', sees: 'ダカールの放送局で、とどいた手紙を読んでいる。' },
    at: [45, 60],
    later: '絵はがきを壁にはってもらった、あの女の子の声です。ハンナもアミナタも、それを知りません。',
  },
  {
    id: 'teppan',
    year: 1987,
    title: '鉄の板をつんだ船',
    left: { slug: 'mitsuhashi-yoko', line: '鋼板を積む船を見る', sees: '北九州の岸壁。となりの釣りのおじさんが、船の行き先を知っている。' },
    right: { slug: 'lucia-berti', line: '日本から鋼板を積んできた船', sees: 'ブエノスアイレスの港。クレーンが、鉄の板をおろしている。' },
    at: [55, 38],
    later: '葉子は、あの日お昼寝をしていた女の子。ルシアは、大阪と12回待った交換手です。',
  },
  {
    id: 'shunsetsusen',
    year: 2006,
    title: '船の絵をかく少年',
    left: { slug: 'park-minjun', line: 'しゅんせつ船の絵を描いている少年', sees: '仕事場の近くの岸で、少年が船をかいている。うまい、と親指を立てる。' },
    right: { slug: 'ravi-menon', line: '外国の技師がのぞきこんで', sees: 'かいている紙の上に、ヘルメットの人の顔が出てくる。' },
    at: [44, 84],
    later: '少年は大人になって、船の機関士になります。絵は、ずっとかいています。',
  },
  {
    id: 'ikura',
    year: 2009,
    title: 'いくら',
    left: { slug: 'park-minjun', line: '朝の市場で魚を買うと', sees: '朝の市場。秤の向こうから、小さな女の子が値段を聞いてくる。' },
    right: { slug: 'nguyen-thi-thu', line: '「いくら」と言うと', sees: '台のふちにつかまって見あげると、大きな人が、指で数をかぞえている。' },
    at: [60, 58],
    later: 'トゥーは17年後、日本で日本語を習います。先生は、文房具店で眠っていた葉子です。',
  },
  {
    id: 'michi',
    year: 2016,
    title: '指でかいた道',
    left: { slug: 'ravi-menon', line: 'おばあさんは、鉛筆の線を指で', sees: 'おばあさんの指が、手帳の橋の横に、道をひいていく。' },
    right: { slug: 'lucia-berti', line: '指で道を1本引いた', sees: '若い船員が、手帳をさし出して、首をかしげている。' },
    at: [45, 77],
    later: 'ラヴィは、船の絵をほめられた少年。ルシアは、帽子に名前を縫った女の子です。70年たっています。',
  },
  {
    id: 'ooshio',
    year: 2017,
    title: '水が来た高さ',
    left: { slug: 'park-minjun', line: '柱の傷を指さす男の人', sees: '男の人が柱の傷を指さして、水がどこまで来たかを話す。うしろに、小さな男の子がいる。' },
    right: { slug: 'toma-kautu', line: '小さな手帳に書きとめた', sees: '父の足につかまって、知らない人の手帳をのぞく。数字は、まだ読めない。' },
    at: [70, 82],
    later: '大人になったトマは、港の事務所で、この数字ののった報告書を見つけます。横には、父の名前がありました。',
  },
  {
    id: 'tetsu',
    year: 2026,
    title: '「鉄」の字',
    left: { slug: 'nguyen-thi-thu', line: '「鉄」の字を見て', sees: '公民館の日本語教室。先生が、トゥーの書いた「鉄」の字を指さして、笑っている。' },
    right: { slug: 'mitsuhashi-yoko', sees: '机の向こうから見ると、字はさかさま。それでも、左の金へんが大きすぎるのは分かる。' },
    at: [50, 69],
    later: '来年の12月、葉子はトゥーの合格の紙より先に、「鉄」の字をほめます。金へんが、前より小さくなったからです。',
  },
  {
    id: 'hikari',
    year: 2034,
    title: '声の出せない部屋',
    left: { slug: 'toma-kautu', line: '手の合図を三つだけ', sees: '船の機関室。もらった絵の礼を言えないので、教わったばかりの合図で、親指を立てる。' },
    right: { slug: 'ravi-menon', sees: '天井からさす光を、まわりだけ塗ってかいた。下の細い島は、この見習いがかいた線。' },
    at: [40, 79],
    later: '15歳のラヴィの船の絵に親指を立てた人と、4歳のトマの前で潮の高さを書きとめた人は、同じ人です。',
  },
];

/** The moments a person is in, for a link from the year on their own page. */
export const momentsOf = (slug: string) => MOMENTS.filter((m) => m.left.slug === slug || m.right.slug === slug);
