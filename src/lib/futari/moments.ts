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
    left: { slug: 'lucia-berti', line: '毛糸の帽子の内側に', sees: '教会の机で帽子に自分の名前を縫いつけている。となりはヨーロッパへ送る箱。' },
    right: { slug: 'hanna-kowalska', line: '毛糸の帽子をもらう', sees: '目の前の母が帽子をかぶせてくる。目の上にさかさまの字が見える。' },
    at: [46, 45],
    later: '39年後の夏、ハンナの弟の娘がこの帽子をかぶっています。名前は縫いつけられたままです。',
  },
  {
    id: 'ehagaki',
    year: 1967,
    title: '宛名の足りない絵はがき',
    left: { slug: 'hanna-kowalska', line: '造船所の雪の絵はがき', sees: '港の見える机で絵はがきを書いている。宛名は、町の名前と「郵便局の近く」だけ。' },
    right: { slug: 'aminata-diallo', line: '外国の絵はがき', sees: '父が絵はがきを壁にとめる。5歳のアミナタは、手をのばしても届かない。' },
    at: [44, 50],
    later: 'ハンナは届いたことを知りません。アミナタは、だれが書いたのかを知りません。',
  },
  {
    id: 'tsuki',
    year: 1969,
    title: '月に人がおりた',
    left: { slug: 'edna-piercey', line: 'そこまで道は来るのかい', sees: '床屋のテレビに月の地面が映っている。ナンがふり向いて、何か聞いてくる。窓の外にも半分の月。' },
    right: { slug: 'iwanaga-teruyo', line: '月にも灯台守がおるとかね', sees: '縁側でラジオを聞く。祖父は手をかざして、昼の空に出た半分の月を見上げている。' },
    at: [50, 33],
    later: 'このとき照代の島の灯台には、まだ人がいます。いなくなるのは21年あとです。',
  },
  {
    id: 'binsen',
    year: 1970,
    title: '文房具店の、お昼寝',
    left: { slug: 'iwanaga-teruyo', line: '近くの文房具店で便箋を買う', sees: '便箋を買う。お店の人の背中で女の子が眠っている。' },
    right: { slug: 'mitsuhashi-yoko', sees: '眠っている。まぶたの向こうで声だけがする。' },
    at: [38, 60],
    later: '照代はこのあと大阪へ出て、ホテルの交換手になります。つぎの絵がその5年後です。',
  },
  {
    id: 'juunikai',
    year: 1975,
    title: '12回の呼び出し',
    left: { slug: 'iwanaga-teruyo', line: 'ブエノスアイレスから泊まり客あて', sees: '大阪は夜中の2時10分。ホテルの交換台で部屋の人が出るのを待っている。' },
    right: { slug: 'lucia-berti', line: '日本の大阪のホテルへ', sees: 'ブエノスアイレスは昼の2時10分。電話局の交換台で切らずに待っている。' },
    at: [50, 48],
    later: '照代は手帳に「向こうの人、待つのがうまい」と書き、ルシアは家で「日本の人は待つのがうまい」と言いました。',
  },
  {
    id: 'tanpa',
    year: 1987,
    title: '知らない言葉の番組',
    left: { slug: 'hanna-kowalska', line: '知らない言葉の番組が入る', sees: '日曜の夜おそく、団地の十階のラジオに女の人の声が入る。' },
    right: { slug: 'aminata-diallo', sees: 'ダカールの放送局でとどいた手紙を読んでいる。' },
    at: [45, 60],
    later: '絵はがきを壁にはってもらった、あの女の子の声です。ハンナもアミナタもそれを知りません。',
  },
  {
    id: 'teppan',
    year: 1987,
    title: '鉄の板をつんだ船',
    left: { slug: 'mitsuhashi-yoko', line: '鋼板を積む船を見る', sees: '北九州の岸壁。となりの釣りのおじさんが、船の行き先を知っている。' },
    right: { slug: 'lucia-berti', line: '日本から鋼板を積んできた船', sees: 'ブエノスアイレスの港。クレーンが鉄の板をおろしている。' },
    at: [55, 38],
    later: '葉子はあの日お昼寝をしていた女の子。ルシアは大阪と12回待った交換手です。',
  },
  {
    id: 'dentaku',
    year: 1991,
    title: '電卓は1台',
    left: { slug: 'hanna-kowalska', line: '一台の電卓を二人で取り合った', sees: 'イスタンブールの革の店。上着の値段を店番の人が電卓に打ってくる。高い。' },
    right: { slug: 'sevim-arslan', line: '上着の値段で一時間言い合った', sees: 'いとこの店の店番。大きな空のかばんを持ってきた人が、電卓の数字を打ちなおす。安い。' },
    at: [50, 82],
    later: 'セヴィムはこの日の帳面に、いちばん大きい丸をつけました。いちばん安くなった一着は、ハンナの夫が長い袖を折って着ています。',
  },
  {
    id: 'umi',
    year: 2003,
    title: '海を一口、売った日',
    left: { slug: 'gilson-amaral', line: 'その客に海を売った', sees: '氷の箱の上で海を競りにかけた。買った人が領収書をほしがるので、番号札の裏に書いている。' },
    right: { slug: 'toribio-condori', line: 'はじめて海へ行く', sees: '自分の国には海がない。浜で男の人が、海を売ると言っている。買った。' },
    at: [54, 86],
    later: '10年後、トリビオの国は海のことを外国の裁判所に訴えます。ジルソンは、海をたしかに売ったという証明を書くことになります。',
  },
  {
    id: 'shunsetsusen',
    year: 2006,
    title: '船の絵をかく少年',
    left: { slug: 'park-minjun', line: 'しゅんせつ船の絵を描いている少年', sees: '仕事場の近くの岸で少年が船をかいている。うまい、と親指を立てる。' },
    right: { slug: 'ravi-menon', line: '外国の技師がのぞきこんで', sees: 'かいている紙の上にヘルメットの人の顔が出てくる。' },
    at: [44, 84],
    later: '少年は大人になって、船の機関士になります。絵はずっとかいています。',
  },
  {
    id: 'ikura',
    year: 2009,
    title: 'いくら',
    left: { slug: 'park-minjun', line: '朝の市場で魚を買うと', sees: '朝の市場。秤の向こうから、小さな女の子が値段を聞いてくる。' },
    right: { slug: 'nguyen-thi-thu', line: '「いくら」と言うと', sees: '台のふちにつかまって見あげると、大きな人が指で数をかぞえている。' },
    at: [60, 58],
    later: 'トゥーは17年後、日本で日本語を習います。先生は文房具店で眠っていた葉子です。',
  },
  {
    id: 'michi',
    year: 2016,
    title: '指でかいた道',
    left: { slug: 'ravi-menon', line: 'おばあさんは鉛筆の線を指で', sees: 'おばあさんの指が手帳の橋の横に道をひいていく。' },
    right: { slug: 'lucia-berti', line: '指で道を1本引いた', sees: '若い船員が手帳をさし出して、首をかしげている。' },
    at: [45, 77],
    later: 'ラヴィは船の絵をほめられた少年。ルシアは帽子に名前を縫った女の子です。70年たっています。',
  },
  {
    id: 'ooshio',
    year: 2017,
    title: '水が来た高さ',
    left: { slug: 'park-minjun', line: '柱の傷を指さす男の人', sees: '男の人が柱の傷を指さして、水がどこまで来たかを話す。うしろに小さな男の子がいる。' },
    right: { slug: 'toma-kautu', line: '小さな手帳に書きとめた', sees: '父の足につかまって、知らない人の手帳をのぞく。数字はまだ読めない。' },
    at: [70, 82],
    later: '大人になったトマは港の事務所で、この数字ののった報告書を見つけます。横には父の名前がありました。',
  },
  {
    id: 'kiteki',
    year: 2018,
    title: '汽笛を3度',
    left: { slug: 'ravi-menon', line: '船に指を立てて怒っていた', sees: '船の手すりから見た、せまい海峡の岸。黄色いバスの横でだれかが怒っている。声は聞こえない。' },
    right: { slug: 'sevim-arslan', sees: '明け方の海ぎわ。バスの前を壁のような船が通っていく。朝から3度も鳴らすな、と指を立てる。' },
    at: [30, 55],
    later: 'ラヴィはこの人を手帳に小さく、指だけ大きく描きました。セヴィムは、自分の指がこの船で海をわたったことを知りません。',
  },
  {
    id: 'nekutai',
    year: 2021,
    title: '中継にうつる老人',
    left: { slug: 'wagih-nassar', sees: '運河の岸。記者の背中の向こうから、テレビのカメラがこっちを向いている。どけと手をふる人もいる。まずネクタイを直す。' },
    right: { slug: 'ravi-menon', line: '三度目に、老人は', sees: '船の食堂のテレビ。大きな船の前で白い背広の老人がネクタイを直している。みんなが立って手をたたく。' },
    at: [50, 80],
    later: 'ラヴィは、この老人が映画で何度も死んできた人だと知りません。ワギーフは、自分が絵になったことを知りません。',
  },
  {
    id: 'tetsu',
    year: 2026,
    title: '「鉄」の字',
    left: { slug: 'nguyen-thi-thu', line: '「鉄」の字を見て', sees: '公民館の日本語教室。先生が、トゥーの書いた「鉄」の字を指さして笑っている。' },
    right: { slug: 'mitsuhashi-yoko', sees: '机の向こうから見ると、字はさかさま。それでも、左の金へんが大きすぎるのは分かる。' },
    at: [50, 69],
    later: '来年の12月、葉子はトゥーの合格の紙より先に、「鉄」の字をほめます。金へんが、前より小さくなったからです。',
  },
  {
    id: 'hohaba',
    year: 2026,
    title: '足ではかった海',
    left: { slug: 'toribio-condori', sees: '学校の床に広げた「海」の長さを、子どもがかかととつま先をつけて歩いて数える。その数を紙に書く。' },
    right: { slug: 'marisol-cruz', line: 'まん中に縫い目が一本あります', sees: '夜の机。とどいた歩数を長さになおして、古い海図の大きさを決める。学校の海が何なのかは分からない。' },
    at: [54, 80],
    later: 'マリソルは、この手紙を書いた人が海を一口持っていることを知りません。',
  },
  {
    id: 'toudai',
    year: 2028,
    title: '海図にだけある灯台',
    left: { slug: 'iwanaga-teruyo', line: '船の灯りが一つ、消えてまたついた', sees: 'こわされた灯台の跡に立ち、頭の釣りの灯りを両手で押さえている。沖の船で、いちばん明るい灯りが消えて、またつく。' },
    right: { slug: 'ravi-menon', line: '小さな灯りが一つ上ってきて止まった', sees: '夜の甲板。灯台の印がある海図を持って、さわってはいけない作業灯のスイッチに指をかけている。島のはしに、灯りが一つ。' },
    at: [55, 32],
    later: 'ラヴィは、あの灯りが釣り客の忘れ物だったことを知りません。照代は、海図に灯台がまだのっていたことを知りません。',
  },
  {
    id: 'hikari',
    year: 2034,
    title: '声の出せない部屋',
    left: { slug: 'toma-kautu', line: '手の合図を三つだけ', sees: '船の機関室。もらった絵の礼を言えないので、教わったばかりの合図で、親指を立てる。' },
    right: { slug: 'ravi-menon', sees: '天井からさす光をまわりだけ塗ってかいた。下の細い島はこの見習いがかいた線。' },
    at: [40, 79],
    later: '15歳のラヴィの船の絵に親指を立てた人と、4歳のトマの前で潮の高さを書きとめた人は、同じ人です。',
  },
];

/** The moments a person is in, for a link from the year on their own page. */
export const momentsOf = (slug: string) => MOMENTS.filter((m) => m.left.slug === slug || m.right.slug === slug);
