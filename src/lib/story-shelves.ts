/**
 * The shelves of /stories/ (StoryShelves.astro): the short ones by what somebody feels like, one book large in front of each,
 * and one line for every book. The moods are what a reader who did not write them said each had given (第351回).
 */
import { OPENINGS } from './openings';

export interface ShelfBook {
  id: string;
  /** The odd situation, not praise and never the ending: at most 26 letters. */
  hook: string;
}
export interface StoryShelf {
  id: string;
  name: string;
  /** The first stands in front, and the band takes its colour. Three of the others make a row: 4, 7 or 10 books fill one. */
  books: readonly ShelfBook[];
}

export const SHELVES: readonly StoryShelf[] = [
  {
    id: 'katachi',
    name: '変わった読みかたで',
    books: [
      { id: 'tate-wa-otto', hook: '夫婦が作ったクロスワードを解いて読む' },
      { id: 'rokujou-wo-hanbun', hook: '55年ぶんの、間取り図で読む' },
      { id: 'juunikai-kara', hook: '下まで読んだら、同じ文を上へ' },
      { id: 'teiin-9mei', hook: '文字なし。真上から見た絵だけ' },
      { id: 'yomu-tabi-ni-ichigyou', hook: '読むたびに、1行へって別の話に' },
      { id: 'hyakunijuu-made', hook: '柱の線を高いほうから読む' },
      { id: 'tameshigaki', hook: 'ペン売り場の、試し書きの紙で読む' },
      { id: 'kikoeru-eiga', hook: '見えない映画を、4回書きなおす' },
      { id: 'nijuuyojikan-eigyou', hook: 'いまの時刻のところだけ読める' },
      { id: 'san-jikan-oki', hook: '歩く人から、3時間おきに1行届く' },
      { id: 'shogatsu-ni-itte', hook: '年に1手だけ指す、父と子の将棋' },
    ],
  },
  {
    id: 'warau',
    name: '笑いたい',
    books: [
      { id: 'douzo-goyukkuri', hook: '空き巣の家で、帰ってきた男に「おかえり」' },
      { id: 'maiku-haittemasu', hook: '役場の雑談が町じゅうに流れている' },
      { id: 'furigana-wa-boku', hook: '宿題に「おやつ」とふりがなをふる' },
      { id: 'negiri-jizo', hook: 'お地蔵さんを相手にお賽銭を値切る' },
      { id: 'oshiire-manin', hook: 'かくれんぼの押し入れに大人が次々と' },
      { id: 'kojin-no-kansou', hook: 'チラシの小さい字だけで、話が進む' },
      { id: 'maigo-gojuunisai', hook: 'はぐれたのは八十一歳の母のほうだと思っていた' },
      { id: 'yowabi-de-suenagaku', hook: '料理本で言葉を覚えた、代理の通訳' },
      { id: 'koko-wa-watashi', hook: 'レジの前で押しあう2人が条約をむすぶ' },
      { id: 'zenkai-no-gijiroku', hook: '電球1つのために会議が10回つづく' },
      { id: 'reizouko-no-kokkyou', hook: '冷蔵庫の中のメモだけで国境争い' },
      { id: 'kamisama-wa-ue-kara', hook: 'めくるなと書いてある絵馬の束' },
      { id: 'shimarimasen', hook: '一本締めがそろわず会が終わらない' },
      { id: 'jaane-kara-saki', hook: '「じゃあね」から、電話が切れない' },
    ],
  },
  {
    id: 'jin',
    name: 'じんとしたい',
    books: [
      { id: 'nanakai-de', hook: '一度降りただけの階で、拍手をされた' },
      { id: 'chouji-no-naoshi', hook: '生きているうちに自分の弔辞を直す' },
      { id: 'tabakoya-no-kado', hook: '119番の道案内がもうない店ばかり' },
      { id: 'tantou-fujiwara', hook: '覆面調査員が残した、12枚のレシート' },
      { id: 'jimaku-wa-jidou', hook: '正月の動画の字幕が、お雑煮を「王族に」' },
      { id: 'sanpun-dake-rainen', hook: '大みそか、駅だけ三分早く来年になる' },
      { id: 'yoku-aru-goshitsumon', hook: '見守りスピーカーに妙な質問が増える' },
      { id: 'kido-san-no-seki', hook: '結婚式の席の図。直すたびに動く人がいる' },
      { id: 'kaitai-mae-no-chouritsu', hook: '来週こわす家の、ピアノを調律する' },
    ],
  },
  {
    id: 'zoku',
    name: 'あとをひく話がいい',
    books: [
      { id: 'otsuresama', hook: '迷子の放送では子どもの名前を言わない' },
      { id: 'goban-wo-tobashite', hook: '回覧板に名前のない紙がはさまる' },
      { id: 'matsutake-no-basho', hook: '通夜の席で松茸の場所をさぐりあう' },
      { id: 'kanpai-no-mae-ni-sanpun', hook: '送別会で十年前のことを謝りたい' },
      { id: 'ii-soubetsukai', hook: '店は二か月前におさえる、と幹事は言う' },
      { id: 'ashi-ga-ugokanai', hook: '掃除機の地図に、壁の向こうがうつる' },
      { id: 'oishikatta-desu', hook: '食べていない煮物を毎週ほめている' },
      { id: 'watashimashita-yo', hook: '足りない八千円。うちは、たしかに渡した' },
      { id: 'tonari-no-shinseki', hook: '一人で行った妻の実家で、カニが出た' },
    ],
  },
  {
    id: 'atatamaru',
    name: 'あたたまりたい',
    books: [
      { id: 'tonari-no-wifi', hook: '会ったことのない住人が、Wi-Fiの名前で話す' },
      { id: 'haha-chigau-hito', hook: '解約した母の番号から、夜中に着信' },
      { id: 'mokutekichi', hook: '中古車のナビに前の人の行き先が百件' },
      { id: 'tokuni-nashi', hook: 'かくしごとの日は、血圧の数字が上がる' },
      { id: 'tokuni-nashi-2', hook: '夫婦の血圧手帳が毎日1日ぶんふえる' },
      { id: 'saisho-no-hakushu', hook: '演奏会で最初に拍手をする仕事' },
      { id: 'hoshi-hitotsu', hook: '★1をつけた店に行列ができる' },
      { id: 'mikan-ga-hitotsu', hook: '除夜の鐘の最後の一人にみかんがない' },
      { id: 'fuzaihyou-no-ura', hook: '寝ている人と、ドアの貼り紙でやりとり' },
      { id: 'keshita-kadouka', hook: 'だれも住まない部屋を夜中に開けてほしい' },
    ],
  },
];

/**
 * まずこの10本: what lies in front on /stories/, in this order; the shelves with all the others are one press away (weekly review of
 * 2027-01-01, as src/lib/ten.ts for the games). By hand: what readers who knew nothing named by themselves, moods and lengths mixed.
 * It stays ten: one comes in only when one goes out.
 */
export const TEN_STORIES = ['shogatsu-ni-itte', 'chouji-no-naoshi', 'tate-wa-otto', 'douzo-goyukkuri', 'kido-san-no-seki', 'kamisama-wa-ue-kara', 'matsutake-no-basho', 'watashimashita-yo', 'yoku-aru-goshitsumon', 'keshita-kadouka'] as const;

export const groundOf = (id: string): string => OPENINGS.find((o) => o.id === id)?.ground ?? '#14161b';

/** Published short stories nobody has put on a shelf yet: they stand together as 「届いたばかり」. */
export const unshelved = (ids: readonly string[]): string[] => {
  const placed = new Set(SHELVES.flatMap((s) => s.books.map((b) => b.id)));
  return ids.filter((id) => !placed.has(id));
};

/** What stands under the title on a story's own page: its line on the shelf, or else the first sentence of what it is about. */
export const hookOf = (id: string, description = ''): string =>
  SHELVES.flatMap((s) => s.books).find((b) => b.id === id)?.hook ?? description.match(/^[^。]{1,48}。/)?.[0] ?? '';
