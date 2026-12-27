/**
 * 号外 of となり町日報 (/shinbun/gougai/): the smallest thing that happened to the reader today, on the front page. What they
 * typed is only ever quoted in 「」, so that any words of theirs stand in a right sentence. Nothing is sent to the server: a
 * 号外 travels in the part of its link behind `#`.
 */
import { cleanWhat } from './gougai-what';

export { MAX_WHAT, cleanWhat } from './gougai-what';
export const PLACES = ['台所', 'ふとんの中', '道', '仕事場や学校', '駅や電車', 'おふろ'] as const;
export const SEEN = ['だれも見ていない', '家族', 'ねこや犬', '知らない人'] as const;
export const MOODS = ['くやしい', 'ちょっとうれしい', 'もう忘れたい', 'おなかがすいた'] as const;

export const SAMPLES = ['くつ下に穴があいていた', 'たまごに黄身が2つ', '自分の足につまずいた', '言おうとして忘れた', 'みかんが甘かった', '左右ちがうくつで出た', 'アイスを1口落とした', '目ざましの前に起きた', '知らない人に手をふった'] as const;

export interface Gougai {
  what: string;
  place: number;
  seen: number;
  mood: number;
  /** When it was printed, ms. */
  at: number;
}

export function toHash({ what, place, seen, mood, at }: Gougai): string {
  return `#${new URLSearchParams({ d: what, k: `${place}${seen}${mood}`, t: Math.floor(at / 60000).toString(36) })}`;
}
export function fromHash(hash: string): Gougai | undefined {
  const q = new URLSearchParams(hash.replace(/^#/, ''));
  const what = cleanWhat(q.get('d') ?? '');
  const k = /^([0-5])([0-3])([0-3])$/.exec(q.get('k') ?? '');
  const t = /^[0-9a-z]{5,7}$/.test(q.get('t') ?? '') ? parseInt(q.get('t')!, 36) * 60000 : NaN;
  if (!what || !k || !(t < 8e15)) return undefined;
  return { what, place: +k[1], seen: +k[2], mood: +k[3], at: t };
}

/** The clock of Japan at `at`. */
export function stamp(at: number): { month: number; date: number; week: string; hour: string } {
  const d = new Date(at + 9 * 3600e3);
  const h = d.getUTCHours();
  return { month: d.getUTCMonth() + 1, date: d.getUTCDate(), week: '日月火水木金土'[d.getUTCDay()], hour: `${h < 12 ? '午前' : '午後'}${h % 12}時${d.getUTCMinutes() < 30 ? 'すぎ' : '半ごろ'}` };
}

export interface Front {
  head: string;
  deck: string;
  body: string[];
  sky: string;
  hut: string;
  /** What the paper is sorry for, and the words themselves as small as they were. */
  sorry: string;
  fix: string;
  ads: string[];
}

/** The same 号外 reads the same on every screen. */
const seedOf = (g: Gougai) => [...`${g.what}${g.place}${g.seen}${g.mood}`].reduce((n, c) => (n * 31 + c.codePointAt(0)!) >>> 0, 7);
const IN = ['台所', 'ふとんの中', '道ばた', '仕事場や学校のような所', '駅のあたり', 'おふろ'] as const;

const DECK = ['現場の冷蔵庫、だまる', '現場は、まだあたたかい', '犬が2回、においをかぐ', '全員、電話中のふり', '電車は1分もおくれず', '本紙のカメラ、くもる'] as const;

const AT_PLACE = [
  ['現場にはなべが2つあり、どちらも「ふたをしていたので、見ていない」という。冷蔵庫は開けると明るくなり、閉めるとだまった。', '現場の換気扇は「強」になっていた。だれが「強」にしたのか、台所にいた全員がべつの全員だと言っている。'],
  ['現場はまだあたたかい。確かめるために中へ入った記者が1人、それきり連絡がとれない。写真の足がその記者である。', '毛布は「上にいただけ」、まくらは「下にいただけ」と話している。間にいたのは本人だけだった。'],
  ['現場は、警察ではなく犬が調べた。においを2回かぎ、少し考えて次の電柱へ移った。', '通りがかりの14人が足を止め、14人とも空を見上げた。空には何もなかった。1人めがなぜ見たのかは分かっていない。'],
  ['本紙が着くと、いた人は全員、電話中のふりをした。鳴っている電話は、1台もなかった。', '現場ではすぐに会議がひらかれた。30分話しあい、もう一度話しあうことが決まった。'],
  ['駅は「ただいま、小さな出来事のため、いつもどおり動いています」と放送した。電車は、1分もおくれていない。', '電車の中で7人がこの話を聞き、7人とも寝ているふりをした。3人は本当に寝てしまった。'],
  ['現場は湯気がひどく、本紙のカメラはくもった。写真はくもる前の1枚である。', '湯かげんは42度。取材の記者は「見るだけ」と言って入り、肩までつかって、100まで数えた。'],
] as const;

const BY_SEEN = [
  ['見た人はいない。だまっていれば、だれにも分からなかった。本人が自分で本紙に言った。', '見た人はいない。本紙は「ではなぜ知っているのか」と聞かれている。本人に聞いたからである。'],
  ['見ていた家族は「いつものこと」と話している。いつから「いつも」なのかは、家族のあいだでも意見が分かれた。', '見ていた家族は、その場では何も言わなかった。夕飯のときに言う、と話している。'],
  ['たった1匹の目撃者は、質問には答えず、ひざの上を求めた。取材は40分つづき、終わるまで記者は立てなかった。', '目撃者は記者の手をなめてから、横を向いた。本紙はこれを「知っているが、言わない」と見ている。'],
  ['見ていた人は、本紙に「何も見ていません。あれは、しかたないです」と答えた。', '見ていた人は、小さくうなずいて行ってしまった。本人はうなずき返すべきだったかをいまも考えている。'],
] as const;

const BY_MOOD = [
  ['本人は「くやしい」と話している。今夜、ふとんに入ってから、もう一度くやしくなる見込み。', '本人は「くやしい」と、2回言った。2回めのほうが、くやしそうだった。'],
  ['本人は「ちょっとうれしい」と話している。本紙がはかったところ、ちょっとではなかった。', '本人は「ちょっとうれしい」と話している。だれかに言いたくて、本紙に言った。'],
  ['本人は「もう忘れたい」と話している。本紙はその気持ちを大切にして、一面に大きくのせた。', '本人は「もう忘れたい」と話している。忘れないように切りぬいて冷蔵庫にはるとよい。'],
  ['本人は「おなかがすいた」と話している。出来事との関係をくわしく調べている。', '本人は、質問の半分に「おなかがすいた」と答えた。のこりの半分は聞いていなかった。'],
] as const;

const OPENING = [
  (w: string, when: string, where: string) => `${when}、${where}で「${w}」という出来事があった。本紙はただちに記者4人を送ったが、着いたときにはもう終わっていた。`,
  (w: string, when: string, where: string) => `「${w}」。${when}、${where}から本紙に電話があり、それだけ言って切れた。記者4人が、左右ちがうくつのまま走った。`,
  (w: string, when: string, where: string) => `「${w}」の知らせがとどいたのは、${when}。場所は${where}。本紙ははじめ「まさか」と書き、確かめてから「まさか」を消した。`,
  (w: string, when: string, where: string) => `${when}、${where}で「${w}」が確認された。今年に入って何件めかを町が調べたところ、だれも数えていなかった。`,
] as const;

const SORRY = ['さきほどの一面は字が大きすぎました。正しい大きさはこうです。', '写真の矢印は、出来事より大きすぎました。ほんとうの大きさはこうです。', 'さきほど「出来事」と書きましたが、「できごと」くらいでした。大きさはこうです。'] as const;

const EXPERT = [
  (w: string) => `「${w}」を30年研究している先生は「30年、これを待っていた」と話し、少し泣いた。`,
  (w: string) => `町長は「${w}」について、今夜7時から話をする。去年の話は、43分だった。`,
  (w: string) => `町では「${w}」を祝う行列ができた。先頭の人は、何の列か知らずにならんでいる。`,
  (w: string) => `となりの町は「うちでは『${w.replaceAll('『', '').replaceAll('』', '')}』は、まだ起きていない」と、くやしがっている。`,
] as const;

const SKY = [['湯気', '台所の空に鍋の雲が1つ。'], ['出たくない', 'ふとんの中は27度。外は知らないほうがいい。'], ['風', '電柱の上のカラスがまだ見ている。'], ['くもり', '窓ぎわだけ晴れ。席はもう取られている。'], ['風', 'ホームの風は、電車が来るまえのほうが強い。'], ['湯気', '湯気のち、ふろ上がり。ぬれたかみは、早めに。']] as const;

export function firstFront(g: Gougai): Front {
  const n = seedOf(g);
  const { date, hour } = stamp(g.at);
  return {
    head: g.what,
    deck: DECK[g.place],
    body: [
OPENING[(n >>> 7) % 4](g.what, `${date}日${hour}`, IN[g.place]),
      `${AT_PLACE[g.place][n % 2]}${BY_SEEN[g.seen][(n >>> 1) % 2]}`,
      `${EXPERT[(n >>> 2) % 4](g.what)}${BY_MOOD[g.mood][(n >>> 4) % 2]}`,
    ],
    sky: SKY[g.place][0],
    hut: SKY[g.place][1],
    sorry: SORRY[(n >>> 9) % 3],
    fix: g.what,
    ads: [
      ['この出来事をなかったことにしたい方へ。カメの部長が聞きます。（すぐ忘れます）', '売ります。この号外の、のこり4000枚。'],
      ['代わりに落ちこみます。1回15分。（川むこう）', '求む。もう少し大きな出来事。（本紙編集部）'],
      ['額ぶち、あります。この号外がちょうど入ります。（文具店）', 'さがしています。本紙の記者1人。最後に見たのは現場。'],
    ][(n >>> 5) % 3],
  };
}

/** 続報, an hour later: what became of it, by how they felt. */
export function secondFront(g: Gougai): Front {
  const first = firstFront(g);
  const n = seedOf(g);
  const w = g.what;
  const told = [
    {
      head: 'もう一度、くやしがる',
      deck: '予定より早く、ふとんに入る前に',
      body: [
        `「${w}」の出来事で、本人がさきほどもう一度くやしがった。本紙は「ふとんに入ってから」と予想していたが、歯をみがいている間だった。`,
        '町では、いっしょにくやしがる人が32人に。このうち29人は、自分の別のことを思い出していた。',
        '3回めは来年の同じころ、何もしていないときに来る見込み。',
      ],
    },
    {
      head: '「ちょっと」では、なかった',
      deck: '帰り道、スキップを2歩',
      body: [
        `「${w}」の出来事で「ちょっとうれしい」と話していた本人が、さきほどだれもいない道でスキップをした。2歩だった。`,
        '本紙の写真係は、3歩めを待ったが、角から人が来たので、ふつうに歩いたという。',
        '町長は、この2歩を「町の記録」とした。前の記録はおととしの1歩半。',
      ],
    },
    {
      head: '町の全員が、忘れる',
      deck: '本紙も、何のことか分からず',
      body: [
        '本人の「もう忘れたい」という願いを受けて、町の全員がさきほど忘れた。本紙も忘れたため、この記事が何のことか、書いている記者にも分からない。',
        'まだおぼえているのは、本人だけである。',
        '忘れたことは確かなので、一面にのせた。何かを忘れた方は本紙まで。何だったかはお答えできない。',
      ],
    },
    {
      head: '食べた',
      deck: '出来事との関係、なし',
      body: [
        `「${w}」の出来事で「おなかがすいた」と話していた本人がさきほど食べた。`,
        '食べているあいだ、出来事のことは一度も思い出さなかったという。くわしく調べていた関係はなかった。',
        '本紙の記者4人もいっしょに食べた。おかわりは、2人。',
      ],
    },
  ][g.mood];
  return { ...first, ...told, sorry: SORRY[((n >>> 9) + 1) % 3], sky: '晴れ', hut: 'さっきの出来事はもう見えない。', ads: ['見つかりました。本紙の記者1人。よく寝ていました。', n % 2 ? 'まちがえて4000枚刷りました。5枚までなら、まくらの下に入ります。' : '次の小さな出来事を待っています。（本紙編集部）'] };
}
