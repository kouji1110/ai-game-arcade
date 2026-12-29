/**
 * 観覧車を回す (/machi/kanransha/mawasu/): the visitor holds the button of the wheel and never sees the town.
 * Riders tell what they see from where the wheel stands, each as their trade makes them see it. From two
 * people's words for one thing one works out what it is, and sends up whoever has lost something. That goes once:
 * whoever looks in the wrong place takes home what is there, and it is gone from the town for the rest of the
 * evening. In the end the visitor rides and sees what it all was. Whoever comes again finds the next day, on which
 * the lost things are somewhere else (`TOWNS`). Pure: the wheel, who sees what, and every word.
 * The screen is src/scripts/machi/kanransha-mawasu.ts, the town src/components/MawasuTown.astro.
 */

import type { ThingId } from './kanransha-faces';

/* ---------- the wheel ---------- */
/** Six gondolas: at every stop one of them stands at the platform, the others at the five places. */
export const STEPS = 6;
export const PLACES = ['乗り場', '右の下', '右の上', 'てっぺん', '左の上', '左の下'] as const;
/** Steps a second, at its fastest; how it speeds up and brakes (steps a second, each second). */
export const VMAX = 1.1;
export const ACC = 2.2;
export const DEC = 2.4;
/** While it glides to its place after the button is let go it never goes slower than this. */
const CREEP = 0.12;

export interface Wheel {
  /** Steps made since the evening began. */
  at: number;
  v: number;
  /** The step at which it will stand, once the button has been let go. */
  goal: number | null;
}
/** Where it stands if the button is let go now: always at a whole step, and never where it already stood. */
export function goalOf(w: Pick<Wheel, 'at' | 'v'>): number {
  return Math.max(Math.ceil(w.at + 1e-6), Math.ceil(w.at + (w.v * w.v) / (2 * DEC) - 0.12));
}
export function step(w: Wheel, held: boolean, dt: number): Wheel {
  if (held) {
    const v = Math.min(VMAX, w.v + ACC * dt);
    return { at: w.at + ((w.v + v) / 2) * dt, v, goal: null };
  }
  if (w.goal === null && w.v === 0) return w;
  const goal = w.goal ?? goalOf(w);
  const left = goal - w.at;
  const v = Math.max(CREEP, Math.min(VMAX, w.v + ACC * dt, Math.sqrt(2 * DEC * Math.max(0, left))));
  return left <= v * dt ? { at: goal, v: 0, goal: null } : { at: w.at + v * dt, v, goal };
}

/* ---------- who ---------- */
export type RiderId = 'pan' | 'yubin' | 'tokei' | 'haha';
export const RIDER_IDS: readonly RiderId[] = ['pan', 'yubin', 'tokei', 'haha'];
export const NAMES: Record<RiderId, string> = { pan: 'パン屋', yubin: '郵便屋', tokei: '時計屋', haha: '赤ちゃんを抱いた人' };
/** What somebody took home who looked at a wrong place: its name, the picture, and how that went. */
export interface Taken { name: string; id: ThingId; then: string }
type Five = readonly [string, string, string, string, string];

export interface Search {
  who: string;
  /** What is lost, as the head of the page of notes. */
  lost: string;
  /** Said at the platform before it begins. */
  ask: readonly string[];
  riders: readonly RiderId[];
  /** Who has not been there before says one thing about themselves. */
  hello: string;
  /** Stops until it is dark. After that only whoever is looking may go up. */
  stops: number;
  /** Where the lost thing is at the first stop (1 to 5). */
  at: number;
  /** It goes one place on at every stop, against the wheel. */
  walks: boolean;
  /** What each rider says at the five places, from 右の下 round to 左の下. */
  told: Partial<Record<RiderId, Five>>;
  /** For what walks: what each says who has it before their eyes, the first time and later. */
  met?: Partial<Record<RiderId, readonly [string, string]>>;
  /** What whoever looks for it calls down from each place; null where it really is, in a search that stands still. */
  wrong: readonly (string | null)[];
  /** What comes home with whoever looked there. */
  taken: readonly (Taken | null)[];
  found: string;
  after: string;
  right: ThingId;
}

/** Said by 郵便屋 with the eyes shut, whenever the father is somewhere up there. */
export const EYES_SHUT: readonly number[] = [2, 3, 4];
const HEARD = '目をつぶっています。「もしもし、いま上を見てる」と聞こえます。';

export const SEARCHES: readonly Search[] = [
  {
    who: '男の子',
    lost: '風船',
    ask: ['風船が飛んでっちゃった。', '赤くて、丸くて、ひもが1本。ぼくが乗ったら、どこで止めれば見える？'],
    riders: ['pan', 'yubin'],
    hello: 'パン屋は、何でもパンに見えます。郵便屋は、高い所では目をつぶります。',
    // With four, two riders told of every place but one, and nobody ever took a wrong thing home.
    stops: 3,
    at: 4,
    walks: false,
    told: {
      pan: [
        '赤くて丸い物が、ひもでさがっています。焼きすぎです。',
        'いちごのチョココロネが、立って回っています。だれも食べません。',
        'メロンパンが3つあります。まん中に、赤いあめ玉がのっています。',
        '長いパンの先に、いちごが1つのっています。まだ売れていません。',
        '屋根の上に、白いお皿があります。何ものっていません。',
      ],
      yubin: [
        '赤い洗濯物です。そでが8本あります。',
        '目をつぶっています。はさみの音がします。',
        '目をつぶっています。赤い光が、まぶたの上でついたり消えたりします。',
        '目をつぶっています。ぽふ、ぽふ、と何か軽い物が当たっています。',
        '八百屋の屋根に、大きなお皿です。表札はありません。',
      ],
    },
    wrong: [
      '赤い！ 丸い！ ……タコだった。足が8本あった。',
      'しましまの棒が回ってる。とこ屋さんだった。',
      '丸いけど、ガスのタンクだった。3つもいらない。',
      null,
      'お皿じゃなくて、テレビのアンテナだった。',
    ],
    taken: [
      { name: 'タコ', id: 'tako', then: '男の子は、タコにひもを付けて帰りました。手をつなごうとすると、8本とも出してきます。' },
      { name: 'とこ屋の棒', id: 'bou', then: '男の子は、とこ屋の棒をかかえて帰りました。家の前に立てたら、もう3人ならんでいます。' },
      { name: 'ガスのタンク', id: 'tank', then: '男の子は、いちばん小さいタンクをころがして帰りました。坂の上までは順調でした。' },
      null,
      { name: 'テレビのアンテナ', id: 'antenna', then: '男の子は、アンテナをかさにして帰りました。雨の日は、天気予報が聞こえます。' },
    ],
    right: 'fuusen',
    found: 'あった！ おふろ屋さんのえんとつに、ひっかかってる！',
    after: 'おふろ屋さんが、番台のさおで取ってくれました。',
  },
  {
    who: 'おばあさん',
    lost: 'ねこ',
    ask: ['うちのねこがいないんです。', '白くて、丸くて、寝ています。夕方の町は、白い物だらけですけどね。'],
    riders: ['pan', 'yubin', 'tokei'],
    hello: '時計屋が来ました。何でも、時間をはかります。',
    stops: 4,
    at: 5,
    walks: false,
    told: {
      pan: [
        '白くて長い生地が、さおに12本たれています。よくのびています。',
        '白いロールパンが、かごに山もりです。湯気が出ています。',
        'まん中のメロンパンに、白いクリームがひとしぼりあります。',
        '長いパンから、白いわたあめが出ています。つかめません。',
        '屋根の白いお皿に、大福がのっています。だれかの食べ残しです。',
      ],
      yubin: [
        '白いくつ下が12。ぜんぶ右足です。',
        '目をつぶっています。「熱くないですか」と聞こえます。',
        '目をつぶっています。カモメの寝言が聞こえます。',
        '目をつぶっています。おけの音と、演歌です。',
        '八百屋の屋根のお皿に、毛布が届いています。受け取りはまだです。',
      ],
      tokei: [
        '白いふりこが12本。ぜんぶ、ばらばらにゆれています。',
        '白い筒が9本。3分に1本ずつへっています。',
        '丸いタンクの上に白い物が1つ。10秒ごとに首が回ります。',
        '白くて丸い物が、4秒に1回ふくらみます。',
        '白い文字盤のまん中が、4秒に1回ふくらみます。針はありません。',
      ],
    },
    wrong: [
      'くつ下ですね。うちのねこは、ほしても干からびません。',
      'とこ屋さんのおしぼりです。うちのより、あたたかそう。',
      'カモメですね。……でも、いま「ニャー」と言いましたよ。',
      'けむりです。うちのは重いので、空へは行けません。',
      null,
    ],
    taken: [
      { name: 'くつ下12枚', id: 'kutsushita', then: 'おばあさんは、くつ下をなでながら帰りました。町のどこかで、12人の右足が寒がっています。' },
      { name: 'おしぼり', id: 'oshibori', then: 'おばあさんは、おしぼりをひざにのせて帰りました。冷めるまでは、ねこと同じです。' },
      { name: 'カモメ', id: 'kamome', then: 'おばあさんは、カモメを抱いて帰りました。ニャーと鳴くので、まだ気づいていません。' },
      { name: 'けむり', id: 'kemuri', then: 'おばあさんは、けむりをふろしきに包んで帰りました。ほどくのを楽しみにしています。' },
      null,
    ],
    right: 'neko',
    found: 'いました。テレビのアンテナに、ぴったり入っています。',
    after: '八百屋さんは、1週間テレビが映らなくて困っていたそうです。',
  },
  {
    who: '女の子',
    lost: 'お父さん',
    ask: ['お父さんが、まいごです。しましまの服で、長いパンを持って、電話しています。', 'お父さんもわたしをさがして、輪の5つの場所をぐるぐる歩いています。止まるたびに1つ、いつも同じ向き。'],
    riders: ['pan', 'yubin', 'tokei', 'haha'],
    hello: '赤ちゃんを抱いた人が来ました。小さい声で話します。',
    stops: 4,
    at: 5,
    walks: true,
    told: {
      pan: [
        '細長いパンを、海にひたして待っている人がいます。',
        'チョココロネは、まだ売れ残っています。',
        'メロンパンが3つ。1つもへっていません。',
        '長いパンから、わたあめが出ています。できたてです。',
        '長くて白いパンを持った人が、電話で値切られています。',
      ],
      yubin: [
        '長い棒を持った人が、海からの返事を待っています。',
        '目をつぶっています。「前髪は残して」と聞こえます。',
        '目をつぶっています。いま、いちばん上ですね。言わないでください。',
        '目をつぶっています。「せっけん貸して」と聞こえます。',
        '八百屋の人です。大根と電話を、1本ずつ持っています。',
      ],
      tokei: [
        '長い棒の先が、12秒に1回しずみます。本人は寝ています。',
        'しましまの物が、同じ所で回っています。ねじなら、もうしまっています。',
        '船のえんとつが、しましまです。1分に親指1本ぶん進みます。',
        'けむりの出かたが、いつもより4分おそいです。',
        '電話の人は、20分前から同じ所にいます。右手の物が太いです。',
      ],
      haha: [
        'つりの人です。糸を持ったまま、自分が先に寝ました。',
        'しましまの人が、ずっと立っています。ひざがじょうぶです。',
        '大きい頭が3つ、ならんで寝ています。うらやましいです。',
        '白いけむりが、空の背中をとんとんしています。',
        '電話をしながら、大根を抱っこしています。首がすわっています。',
      ],
    },
    met: {
      pan: ['フランスパンで背中をかいている人がいます。もう売れません。', '背中をかいたフランスパンが、こっちへ来ました。先が少しへっています。'],
      yubin: ['1軒ずつ、中をのぞいている人がいます。配達ではなさそうです。', 'さっき1軒ずつのぞいていた人です。こんどは、ごみ箱を見ています。'],
      tokei: ['しましまの人が、1分に120歩で歩いています。電話はつながっていません。', 'しましまの人です。1分に140歩になりました。'],
      haha: ['しましまの人が、だれかを呼んでいます。泣きそうなのは、あの人のほうです。', 'さっき呼んでいた人です。声が、かれてきました。'],
    },
    wrong: [
      '長いの持ってる。でも、しましまじゃない。つりの人。',
      'しましま、いた！ ……とこ屋さんの棒だった。',
      'しましまの船がいる。お父さんは、あんなに大きくない。',
      'おふろ屋さんから、だれか出てきた！ ……よそのお父さんだった。',
      '電話してる！ 長いの持ってる！ ……大根だった。',
    ],
    taken: [
      { name: 'つりの人', id: 'tsuri', then: '女の子は、つりの人の手を引いて帰りました。晩ごはんは魚です。まだ1匹もつれていません。' },
      { name: 'とこ屋の棒', id: 'bou', then: '女の子は、とこ屋の棒と帰りました。お母さんは「やせた？」と聞きました。' },
      { name: 'しましまの船', id: 'fune', then: '女の子は、船に乗って帰りました。「ただいま」が「ポー」でした。' },
      { name: 'よそのお父さん', id: 'yoso', then: '女の子は、よそのお父さんと帰りました。湯上がりで、つやつやしています。' },
      { name: '八百屋さん', id: 'yaoya', then: '女の子は、八百屋さんと帰りました。さっきから、大根のほうに電話がかかってきます。' },
    ],
    right: 'otousan',
    found: 'お父さん、いた！ おーい、上！ 上！',
    after: 'お父さんは最初に「どこに行ってたの」と言いました。女の子も同じことを言いました。',
  },
  {
    // The one who takes everything for bread has lost a real one. Whatever is there, he is sure that this is it.
    who: 'パン屋',
    lost: '本物のパン',
    ask: ['じつは、わたしも落としました。本物のメロンパンです。丸くて、あみもようです。', 'わたしが見ると、どれも本物に見えます。ちがいは1つ。本物は、放っておくと、へります。'],
    riders: ['yubin', 'tokei', 'haha'],
    hello: 'パン屋は、何を見ても「ありました」と言います。',
    stops: 3,
    at: 3,
    walks: false,
    told: {
      yubin: [
        '砂の上に、丸い小包です。自分で海へ帰ろうとしています。',
        '目をつぶっています。「まだ、ふくらみますか」と聞こえます。',
        '目をつぶっています。カモメが3羽、1つの物を取りあっています。',
        '目をつぶっています。カコン、カコン、と丸い音がします。',
        '八百屋に、丸い荷物です。頭に、T字の取っ手があります。高そうです。',
      ],
      tokei: [
        '丸い物が、10分に1歩ずつ動きます。おそいですが、休みません。',
        '丸い物が、40分前からふくらんでいます。まだ大きくなります。',
        '大きい丸が3つと、小さい丸が1つ。小さいほうは、10分に1口ぶんへります。',
        '丸い物が8つ。1時間たっても、8つのままです。',
        '丸い物が、3日前から待っています。食べごろまで、あと2日です。',
      ],
      haha: [
        '丸い子が、はいはいしています。海のほうです。',
        'ふわふわの丸い頭です。あたたかい風で、うとうとしています。',
        '大きい頭が3つ。足もとの小さい子が、鳥につつかれています。泣きません。',
        '丸い口をぜんぶ下にして、8人で寝ています。',
        'あみもようの丸い子です。1人だけ、ざぶとんをもらっています。',
      ],
    },
    wrong: [
      'ありました！ ……足が4本ついています。焼く前は、なかったのに。',
      'ありました！ よくふくらんでいます。いま「あと10分」と言いました。',
      null,
      'ありました！ 8つもあります。重ねても、つぶれていません。',
      'ありました！ ざぶとんまで、しいてもらっています。いいお店です。',
    ],
    taken: [
      { name: 'カメ', id: 'kame', then: 'パン屋は、カメを棚にならべました。売れても、夜には歩いて帰ってきます。' },
      { name: 'パーマのお客さん', id: 'perm', then: 'パン屋は、パーマのお客さんと帰りました。「よく焼けています」とほめたら、照れています。' },
      null,
      { name: 'おけ', id: 'oke', then: 'パン屋は、おけを売り出しました。「固めの新作」です。常連さんが、もう2つ買いました。' },
      { name: 'メロン', id: 'melon', then: 'パン屋は、メロンを持って帰りました。パンのほうが見つからないので、まだ切っています。' },
    ],
    right: 'honpan',
    found: 'ありました！ ……これだけ、かじったあとがあります。',
    after: 'パン屋は、カモメと半分ずつ食べました。何でもパンに見える人が、「やっぱり本物だ」と泣いています。',
  },
];

/* ---------- the next day ---------- */
const swap = (five: Five, more: Partial<Record<1 | 2 | 3 | 4 | 5, string>>): Five => five.map((x, i) => more[(i + 1) as 1] ?? x) as unknown as Five;
const put = <T>(list: readonly T[], more: Record<number, T>): T[] => list.map((x, i) => (i + 1 in more ? more[i + 1]! : x));
const [BALLOON, CAT, FATHER, BREAD] = SEARCHES as readonly [Search, Search, Search, Search];
/** The same people and the same town, but what is lost is somewhere else. Lines that are not here are those of the first day. */
const NEXT_DAY: readonly Search[] = [
  {
    ...BALLOON,
    ask: ['また風船が飛んでっちゃった。', '赤くて、丸くて、ひもが1本。きのうとは、ちがうほうへ行った。'],
    hello: 'つぎの日です。さがし物は、きのうとはちがう所にあります。',
    at: 3,
    told: {
      pan: swap(BALLOON.told.pan!, { 3: 'メロンパンが3つあります。きょうは、赤いあめ玉が2つのっています。', 4: '長いパンが1本、立ててあります。上には何ものっていません。' }),
      yubin: swap(BALLOON.told.yubin!, { 3: '目をつぶっています。赤い光のそばで、ぽふ、ぽふ、と音がします。', 4: '目をつぶっています。だれかが100まで数えて、また1から数えています。' }),
    },
    wrong: put(BALLOON.wrong, { 3: null, 4: 'えんとつだけだった。下に、「ゆ」って書いた布がある。' }),
    taken: put(BALLOON.taken, { 3: null, 4: { name: 'のれん', id: 'noren', then: '男の子は、のれんをマントにして帰りました。走ると、知らない人が「いま、やってる？」と聞いてきます。' } }),
    found: 'あった！ 丸いタンクの上の、赤いランプにからまってる！',
    after: 'ガスの人が取ってくれました。赤いのが2つ見えて、目が悪くなったと思っていたそうです。',
  },
  {
    ...CAT,
    ask: ['ねこが、またいません。', '白くて、丸くて、寝ています。きのうの所には、もういないと思います。'],
    hello: 'ねこは、同じ所で2日つづけて寝ません。',
    stops: 3,
    at: 2,
    told: {
      pan: swap(CAT.told.pan!, { 2: '白いロールパンの山に、大きいのが1つまざっています。値段は同じです。', 5: '屋根の白いお皿は、きょうも空です。注文を忘れられています。' }),
      yubin: swap(CAT.told.yubin!, { 2: '目をつぶっています。ゴロゴロ、と低い音がします。', 5: '八百屋の屋根に、お皿です。中には、何も届いていません。' }),
      tokei: swap(CAT.told.tokei!, { 2: '白い筒が9本。1本だけ太くて、4秒に1回ふくらみます。', 5: '白い文字盤です。針も数字もありません。何も動きません。' }),
    },
    wrong: put(CAT.wrong, { 2: null, 5: 'アンテナです。ねこが入るのに、ちょうどいい大きさですけどねえ。' }),
    taken: put(CAT.taken, { 2: null, 5: { name: 'テレビのアンテナ', id: 'antenna', then: 'おばあさんは、アンテナを持って帰りました。置いておけば、そのうちねこが入るそうです。' } }),
    found: 'いました。おしぼりのかごで、おしぼりのふりをしています。',
    after: 'とこ屋さんは、けさから3人の顔を、ねこでふいたそうです。',
  },
  {
    ...FATHER,
    ask: ['お父さんが、またまいごです。服もパンも、きのうと同じです。', 'きょうも輪の5つの場所を歩いています。止まるたびに1つ、きのうと同じ向き。'],
    hello: '歩く向きも同じです。歩きはじめる所だけ、ちがいます。',
    stops: 3,
    at: 3,
    found: 'いた！ お父さん、きょうは、わたしの名前を書いた紙を持ってる！',
    after: '紙には「この子をさがしています」とあります。女の子も、きょうは同じ紙を持ってきました。',
  },
  {
    ...BREAD,
    ask: ['また1つ、落としました。本物のメロンパンです。', 'きょうも、ぜんぶ本物に見えます。放っておくと、へるほうが本物です。'],
    hello: 'パン屋は、きのう袋の穴をぬいました。ぬった所は、穴のとなりでした。',
    at: 4,
    told: {
      yubin: swap(BREAD.told.yubin!, { 1: '砂の上に、きのうの丸い小包です。海まで、あと半分です。', 3: '目をつぶっています。カモメが、くしゃみをしました。', 4: '目をつぶっています。カコン、チュン、カコン、チュン、と聞こえます。' }),
      tokei: swap(BREAD.told.tokei!, { 5: '丸い物が、4日前から待っています。食べごろまで、あと1日です。', 3: '大きい丸が3つ。5年前から、1つもふえず、1つもへりません。', 4: '丸い物が9つ。いちばん上だけ、10分に1口ぶんへります。' }),
      haha: swap(BREAD.told.haha!, { 2: 'ふわふわの丸い頭です。きのうの人は、もう帰りました。べつの人です。', 3: '大きい頭が3つ、ならんで寝ています。きょうも寝相がいいです。', 4: '8人で、丸い口をふせて寝ています。上に1人、口のない子がいます。' }),
    },
    wrong: put(BREAD.wrong, { 3: 'ありました！ 大きいのが3つ。袋には、どうやって入れたのでしょう。', 4: null }),
    taken: put(BREAD.taken, { 3: { name: 'ガスのタンク', id: 'tank', then: 'パン屋は、ガスのタンクをころがして帰りました。窯に入れる前に、町じゅうの人が止めました。' }, 4: null }),
    found: 'ありました！ おけの山の、てっぺんです。スズメが2羽ついています。',
    after: 'パン屋は、スズメがかじった所から食べました。「そこがいちばん、よく焼けています」。',
  },
];
/** The first evening, and the next day; after that they take turns. */
export type Town = 0 | 1;
export const TOWNS: readonly (readonly Search[])[] = [SEARCHES, NEXT_DAY];
export const searchOf = (e: Pick<Evening, 'search' | 'town'>): Search => TOWNS[e.town]![e.search]!;

/* ---------- the town after somebody took something home ---------- */
/** Where whoever looked before was let out: a place, or null for whoever found what was lost. */
export type Past = readonly (number | null)[];
interface Change {
  /** It holds when the one of search `if[0]` looked at the place `if[1]`; 0 stands for any wrong place. */
  if: readonly [number, number];
  /** Only on this day; without it on both. */
  town?: Town;
  search: number;
  place: number;
  told?: Partial<Record<RiderId, string>>;
  wrong?: string;
  taken?: Taken;
  found?: string;
  after?: string;
}
/** The first one that holds and has a word for it is said. */
const CHANGES: readonly Change[] = [
  { if: [0, 1], search: 1, place: 1, told: { pan: '長い生地が12本。となりにあった赤いパンは、売れたようです。' } },
  { if: [0, 3], search: 1, place: 3, told: { pan: 'メロンパンが2つに減りました。残ったほうに、白いクリームがひとしぼりあります。' } },
  {
    if: [0, 5], town: 1, search: 1, place: 5,
    told: {
      pan: '屋根の上に、くしが1本立っています。お皿は、だれかが持っていきました。',
      yubin: '八百屋の屋根に、棒が1本です。お皿は、受け取りずみです。',
      tokei: '文字盤が外されて、棒だけ残っています。棒は動きません。',
    },
    wrong: 'アンテナの棒だけ残っています。ねこなら、棒より皿を選びます。',
    taken: { name: 'アンテナの棒', id: 'sao', then: 'おばあさんは、アンテナの棒を持って帰りました。毛糸を結んでふると、よそのねこが3びき来ました。' },
  },
  {
    if: [0, 5], town: 0, search: 1, place: 5,
    told: {
      pan: '屋根の上に、大福がじかに置いてあります。お皿は、だれかが持っていきました。',
      yubin: '八百屋の屋根に、毛布がじかに届いています。受け取りはまだです。',
      tokei: '文字盤が外されて、まん中だけ残っています。4秒に1回ふくらみます。',
    },
    found: 'いました。アンテナのあった所で、アンテナの形に寝ています。',
    after: '八百屋さんは、アンテナに毛が生えたと思っていたそうです。',
  },
  { if: [0, 0], town: 0, search: 1, place: 4, told: { pan: '長いパンから、わたあめ。横のいちごは、まだ売れ残っています。' } },
  {
    if: [0, 2], search: 2, place: 2,
    told: {
      pan: 'チョココロネは売れました。かわりに、しましまのあんぱんが回っています。',
      yubin: '目をつぶっています。「目が回る」と聞こえます。',
      tokei: 'しましまの服の人が、店の前で回っています。1分に9回、だんだんおそくなります。',
      haha: 'しましまの服の人が、くるくるしています。あれでは、自分が先に寝ます。',
    },
    wrong: 'しましまの服！ ……棒のかわりに回ってる、とこ屋さんだった。',
    taken: { name: 'とこ屋さん', id: 'tokoya', then: '女の子は、とこ屋さんと帰りました。まっすぐ歩けないので、3時間かかりました。' },
  },
  {
    if: [0, 3], search: 2, place: 3,
    told: { pan: 'メロンパンが2つ。朝は3つありました。', haha: '大きい頭が2つ、ならんで寝ています。1人、家を出ました。' },
  },
  {
    if: [1, 4], search: 2, place: 4,
    told: { pan: '長いパンから、何も出ていません。わたあめは、お持ち帰りだそうです。', tokei: 'けむりが止まっています。だれかが、ふろしきに包んだ時間からです。', haha: '白いけむりがいません。空が、1人で起きています。' },
  },
  { if: [0, 0], town: 0, search: 2, place: 4, told: { pan: '長いパンの先のいちごに、だれも手を出しません。わたしも、もう3回見ました。' } },
  {
    if: [0, 3], search: 3, place: 3,
    told: { tokei: '大きい丸が2つと、小さい丸が1つ。小さいほうは、10分に1口ぶんへります。', haha: '大きい頭が2つ。足もとの小さい子が、鳥につつかれています。泣きません。' },
  },
];
const changes = ({ past, search, town }: Pick<Evening, 'past' | 'search' | 'town'>, place: number): Change[] =>
  CHANGES.filter((c) => c.search === search && c.place === place && (c.town ?? town) === town && c.if[0] < past.length && past[c.if[0]] != null && (c.if[1] === 0 || past[c.if[0]] === c.if[1]));
const changed = <K extends 'wrong' | 'taken' | 'found' | 'after'>(e: Pick<Evening, 'past' | 'search' | 'town'>, place: number, key: K): Change[K] | undefined =>
  changes(e, place).find((c) => c[key])?.[key];
/** What came home, whether it was the right one, and how that went. */
export function homeWith(e: Evening): Taken {
  const s = searchOf(e);
  if (e.home === null) return { name: s.lost, id: s.right, then: changed(e, e.lost, 'after') ?? s.after };
  return changed(e, e.home, 'taken') ?? s.taken[e.home - 1]!;
}

/* ---------- an evening ---------- */
export type Aboard = RiderId | 'seeker';
export interface Told {
  search: number;
  who: Aboard;
  place: number;
  text: string;
  /** The stop at which it was said, from 1. */
  stop: number;
}
export interface Evening {
  search: number;
  town: Town;
  /** Who sits in which gondola: the step at which each got in. */
  seats: readonly { who: Aboard; from: number }[];
  /** The step at which the wheel stands. */
  at: number;
  stops: number;
  left: number;
  /** Where the lost thing is now. */
  lost: number;
  notes: readonly Told[];
  /** What was called down at this stop. */
  now: readonly Told[];
  /** How the searches before this one ended. */
  past: Past;
  /** Somebody has gone up to look; that is the end of this search. */
  over: boolean;
  found: boolean;
  /** The wrong place at which whoever looked was let out. */
  home: number | null;
}

export const begin = (search: number, past: Past = [], town: Town = 0): Evening => {
  const s = TOWNS[town]![search]!;
  return { search, town, seats: [], at: 0, stops: 0, left: s.stops, lost: s.at, notes: [], now: [], past, over: false, found: false, home: null };
};
/** Where somebody is who got in at step `from`: 0 the platform, 3 the top. */
export const placeOf = (from: number, at: number): number => (((at - from) % STEPS) + STEPS) % STEPS;
export const atPlatform = (e: Evening): Aboard | null => e.seats.find((s) => placeOf(s.from, e.at) === 0)?.who ?? null;
export const isAboard = (e: Evening, who: Aboard): boolean => e.seats.some((s) => s.who === who);

/** Whether `who` can get in now: the gondola at the platform is empty, and in the dark only the one who looks goes up. */
export function canBoard(e: Evening, who: Aboard): boolean {
  if (e.over || atPlatform(e) || isAboard(e, who)) return false;
  return who === 'seeker' || (e.left > 0 && !isAboard(e, 'seeker') && searchOf(e).riders.includes(who));
}
export const board = (e: Evening, who: Aboard): Evening => (canBoard(e, who) ? { ...e, seats: [...e.seats, { who, from: e.at }] } : e);
/** Whoever has got in and not gone up yet may get out again. */
export const unboard = (e: Evening, who: Aboard): Evening => ({ ...e, seats: e.seats.filter((s) => s.who !== who || s.from !== e.at) });
/** The wheel turns only with somebody in it; in the dark only for the one who looks. */
export const canTurn = (e: Evening): boolean => !e.over && (isAboard(e, 'seeker') || (e.left > 0 && e.seats.length > 0));

const before = (place: number): number => (place === 1 ? 5 : place - 1);

function say(e: Evening, who: RiderId, place: number): string {
  const s = searchOf(e);
  if (s.walks && place === e.lost && s.met?.[who]) {
    if (who === 'yubin' && EYES_SHUT.includes(place)) return HEARD;
    const met = s.met[who]!;
    return met[e.notes.some((n) => n.who === who && met.includes(n.text)) ? 1 : 0];
  }
  return changes(e, place).find((c) => c.told?.[who])?.told?.[who] ?? s.told[who]![place - 1]!;
}

/** The wheel has come to stand at step `at`: what is lost walks on, everybody up there calls down, whoever is at the platform gets out. */
export function stand(e: Evening, at: number): Evening {
  if (at <= e.at) return e;
  const s = searchOf(e);
  const next: Evening = { ...e, at, stops: e.stops + 1, left: Math.max(0, e.left - 1), lost: s.walks ? before(e.lost) : e.lost };
  const now: Told[] = [];
  let { over, found, home } = next;
  const seats = e.seats.filter((x) => placeOf(x.from, at) !== 0);
  for (const seat of seats) {
    const place = placeOf(seat.from, at);
    if (seat.who === 'seeker') {
      over = true;
      found = place === next.lost;
      home = found ? null : place;
      const text = found ? (changed(e, place, 'found') ?? s.found) : (changed(e, place, 'wrong') ?? s.wrong[place - 1] ?? '');
      now.unshift({ search: e.search, who: 'seeker', place, text, stop: next.stops });
    } else now.push({ search: e.search, who: seat.who, place, text: say(next, seat.who, place), stop: next.stops });
  }
  return { ...next, seats: seats.filter((x) => x.who !== 'seeker'), over, found, home, now, notes: [...e.notes, ...now] };
}

/* ---------- the end ---------- */
/** What 部長 says, who holds the button when the visitor rides, at each place. */
export const BUCHOU: Five = [
  'タコだ。下のカメは、わたしのいとこだ。聞かれなかったので、だまっていた。',
  'とこ屋の棒だ。パン屋は、いまもチョココロネだと言いはっている。',
  'ガスのタンクだ。会議室にしては、窓がない。',
  '銭湯のえんとつだ。いちごは風船だ。さおで、もう取れた。',
  'アンテナだ。大福は、ねこだ。八百屋は、もうラジオにした。',
];
const BUCHOU_NEXT: Five = [
  'タコだ。きのうより、少しかわいた。となりのいとこは、まだ海に着かない。',
  'とこ屋だ。かごの大きいのは、ねこだ。きょうの客は、みな少し毛深くなって帰った。',
  'ガスのタンクだ。あめ玉の1つは風船だった。もう1つは、なめないほうがいい。',
  '銭湯だ。おけは8つ、パンは0だ。スズメは、つぎの1つを待っている。',
  'アンテナだ。ねこは入っていない。ねこにも、都合がある。',
];
/** What 部長 says where the evening has left its mark: something was taken home, or was never found. */
export function buchouAt(place: number, past: Past, town: Town = 0): string {
  const [boy, granny, girl, pan] = past;
  if (place === 1 && boy === 1) return 'タコがいた所だ。いまは男の子の家で、皿を洗っている。8枚ずつだ。';
  if (place === 1 && pan === 1) return 'タコだ。下にいたのは、わたしのいとこだ。いまはパン屋の棚で、いちばん人気だ。';
  if (place === 2 && (boy === 2 || girl === 2)) return 'とこ屋の棒があった所だ。客は、棒を持って帰った子の家のほうへならんだ。';
  if (place === 2 && pan === 2) return 'とこ屋の棒だ。パーマの客は、いまパン屋のガラスケースで、あと10分を待っている。';
  if (place === 5 && (boy === 5 || (town === 1 && granny === 5))) return town ? 'アンテナがあった所だ。八百屋は、空のほうを見るようになった。' : 'アンテナがあった所だ。ねこは、形だけ覚えて寝ている。';
  if (town === 1) {
    if (place === 2 && granny != null) return 'とこ屋だ。かごの大きいのが、ねこだ。おばあさんは、いま何をなでているのか。';
    if (place === 3 && pan === 3) return 'ガスのタンクだ。1つは、パン屋の前の道をふさいでいる。';
    if (place === 3 && boy != null) return 'ガスのタンクだ。あめ玉の1つは風船だ。取りに来る子は、もう帰った。';
    if (place === 4 && pan != null) return '銭湯だ。おけの山のてっぺんが、本物のパンだ。気づいたのは、スズメだけだ。';
    return BUCHOU_NEXT[place - 1]!;
  }
  if (place === 3 && pan != null) return 'ガスのタンクだ。足もとのが、本物のパンだ。気づいたのは、カモメだけだ。';
  if (place === 3 && boy === 3) return 'ガスのタンクだ。1つ足りない。坂の下へ行けば、会えるだろう。';
  if (place === 4 && boy != null) return '銭湯のえんとつだ。いちごは風船だ。取りに来る子は、もう帰った。';
  if (place === 4 && pan === 4) return '銭湯のえんとつだ。いちごは風船だ。おけは、パン屋で売り切れた。';
  if (place === 5 && granny != null) return 'アンテナだ。大福は、ねこだ。おばあさんは、いま何をなでているのか。';
  if (place === 5 && pan === 5) return 'アンテナだ。大福は、ねこだ。メロンは、パン屋がまだ切っている。';
  return BUCHOU[place - 1]!;
}
/** What is no longer in the town when the visitor rides, by the names of `data-mw-thing` in MawasuTown.astro. */
export function goneFrom(past: Past, town: Town = 0): string[] {
  const [boy, granny, girl, pan] = past;
  const gone: string[] = [];
  const first = town ? ['tako', 'bou', 'fuusen', 'noren', 'antenna'] : ['tako', 'bou', 'tank', 'fuusen', 'antenna'];
  if (boy !== undefined) gone.push(first[(boy ?? TOWNS[town]![0]!.at) - 1]!);
  if (boy) gone.push('boy');
  if (granny) gone.push('baasan', ['kutsushita', 'oshibori', 'kamome', 'kemuri', boy === 5 ? 'sao' : 'antenna'][granny - 1]!);
  if (girl) gone.push('futari', girl === 2 ? (boy === 2 ? 'tokoya' : 'bou') : ['tsuri', '', 'fune', '', 'yaoya'][girl - 1]!);
  if (pan !== undefined) gone.push(pan === null ? 'honpan' : ['kame', 'perm', 'tank', 'oke', 'melon'][pan - 1]!);
  return gone.filter(Boolean);
}
/** The most the wheel may turn while somebody looks: the last place before the platform. */
export const limitOf = (e: Evening): number | null => {
  const s = e.seats.find((x) => x.who === 'seeker');
  return s ? s.from + 5 : null;
};

/** What the visitor may guess before the ride shows it: the three places whose secret the searches need not give away. */
export interface Guess { place: number; choices: readonly [string, string, string]; right: number }
export const GUESSES: readonly Guess[] = [
  { place: 1, choices: ['干した上着', '干したタコ', '風船の束'], right: 1 },
  { place: 2, choices: ['とこ屋の棒', '回る人形', 'パン屋の看板'], right: 0 },
  { place: 3, choices: ['ならんだ気球', 'お寺の屋根', 'ガスのタンク'], right: 2 },
];
export const guessOf = (place: number): Guess | null => GUESSES.find((g) => g.place === place) ?? null;

/** Which words are about the thing itself (the socks and the angler stand at the same place as the octopus). */
const about = (n: Pick<Told, 'search' | 'who' | 'place'>): boolean =>
  n.who !== 'seeker' && !(n.who === 'yubin' && EYES_SHUT.includes(n.place)) &&
  (n.search === 0 || (n.place === 2 && n.search === 2) || (n.place === 3 && n.search === 2 && n.who !== 'tokei') || (n.place === 5 && n.search === 1) || (n.place === 4 && n.search === 2));
/** What is said there on an evening on which nothing has been taken away yet. */
const toldOn = (n: Pick<Told, 'search' | 'who' | 'place'>, town: Town): string | undefined => (n.who === 'seeker' ? undefined : TOWNS[town]![n.search]!.told[n.who]?.[n.place - 1]);
/** Nothing taken away: what is said on either day. */
export const plain = (n: Told): boolean => n.text === toldOn(n, 0) || n.text === toldOn(n, 1);
/** The same on the first evening: only those words go to a friend as a riddle, since an address names a line of that evening. */
export const toldAt = (n: Pick<Told, 'search' | 'who' | 'place'>): string | undefined => toldOn(n, 0);

/** What the visitor heard about the thing at a place: at most `max` people, each once. */
export function memory(notes: readonly Told[], place: number, max = 2): Told[] {
  const picked: Told[] = [];
  // What is said of a gap in the town is no riddle.
  for (const n of notes) if (n.place === place && about(n) && plain(n) && picked.length < max && !picked.some((p) => p.who === n.who)) picked.push(n);
  return picked;
}
/** Whether somebody has already called down what it is. */
export const known = (notes: readonly Told[], place: number): boolean =>
  notes.some((n) => n.who === 'seeker' && n.place === place && (n.search < 2 || (n.search === 2 && place === 2)));

/** The riddles the visitor can send: words really heard, about a thing that can be guessed. */
export const riddles = (notes: readonly Told[]): Told[] =>
  [3, 1, 2].flatMap((place) => memory(notes, place, 4)).filter((n) => n.text === toldAt(n)).sort((a, b) => Number(b.who === 'pan') - Number(a.who === 'pan'));
export const riddleHash = (n: Told): string => `#nazo=${n.search}-${n.who}-${n.place}`;
/** The riddle in an address, or null when there is none such. */
export function readRiddle(hash: string): Told | null {
  const m = /^#nazo=([0-2])-(pan|yubin|tokei|haha)-([1-3])$/.exec(hash);
  if (!m) return null;
  const n = { search: Number(m[1]), who: m[2] as RiderId, place: Number(m[3]), stop: 0 };
  const text = toldAt(n);
  return text && about(n) ? { ...n, text } : null;
}
