/**
 * 1編だけ読むなら (/lives/tanpen/): twelve scenes of いくつもの一生 that stand by themselves, chosen by an AI
 * in the part of an editor. The order matters: 「先にふんだほう」 comes before 「電卓」 because a
 * mark in the first one changes how the end of the second reads. Do not tell that on any page.
 */
export interface Tanpen {
  /** The person, and how old they are in the scene: src/content/lives/<slug>/<age>.md. */
  slug: string;
  age: number;
  /** One line for the list: what pulls the reader in, never how it ends (42 letters at most). */
  hook: string;
  /** What somebody who has not read the life needs to know first (90 letters at most). May be empty. */
  before: string;
}

export const TANPEN: readonly Tanpen[] = [
  { slug: 'olafur-bjarnason', age: 33, hook: 'いつも三倍に話す男がもぐりのラジオで、うっかり三十倍に話してしまう。', before: 'アイスランドの小さな島のパン屋オーラヴルは、何でも三倍に話す。島の人はいつも三で割って聞く。1984年の秋、国のラジオがストライキで止まった。' },
  { slug: 'nguyen-thi-thu', age: 27, hook: '市場の店番を娘にまかせたら、朝7時に売り切れた。母はまったく喜ばない。', before: 'トゥーは日本で溶接の仕事をしている。夏に三週間、ベトナムの村へ帰り、腰の悪い母のかわりに市場で魚を売った。語るのはその母。' },
  { slug: 'edna-piercey', age: 61, hook: '嵐で道が切れて、向こうへ行けない。図書館の車が、本の期限をのばしに来る。', before: '2010年、カナダの東のはしの島。ドロシーは28年、同じ本を2週間ごとに借りつづけている。海で亡くなった息子が、途中まで読んだ本だった。' },
  { slug: 'ketevan-maisuradze', age: 10, hook: '停電で止まったエレベーターの母と娘は、外に人がいるのを忘れて話しはじめた。', before: '1998年、ジョージアのトビリシ。ケティの父が作ったエレベーターは硬貨を入れると動く。母はきょう、外国へ働きに出る。語るのは番の人。' },
  { slug: 'sevim-arslan', age: 21, hook: '役所の結婚式。誓いの言葉のあいだ、机の下では花嫁と花むこがもう戦っている。', before: 'トルコには、式で先に相手の足をふんだほうが家で強くなる、という言い伝えがある。花嫁のセヴィムは、言い合いに勝つと帳面の名前に丸をつける。相手は時計屋。' },
  { slug: 'toribio-condori', age: 23, hook: '海をなくした国から来た男に競り人が、両手をひろげた幅の海を売りつける。', before: '2003年のブラジル。競り人のジルソンは日曜に白いバンを出し、縫い子たちを海へ運ぶ。みんな、海のない国ボリビアから来て、朝から夜中まで働いている。語るのはジルソン。' },
  { slug: 'gilson-amaral', age: 19, hook: 'でまかせで作った「前の持ち主」に会わせろと言われ、車の売り子は祖母を借りに行く。', before: '1996年、ブラジルのサンパウロ。ジルソンは19歳で、中古車の店の売り子をしている。' },
  { slug: 'iwanaga-teruyo', age: 40, hook: '別れる夫婦の家のものを、14歳の娘がノートに分けていく。6時のテレビまでに。', before: '1995年の大阪。照代は電話で注文を受ける仕事、夫の勝は自分のトラックで夜の道を走り、無線で仲間としゃべる。照代は夫の借金の保証人になっている。' },
  { slug: 'fausto-pozzi', age: 7, hook: 'オペラが途中で止まった。金で拍手をする男は、たたいていいのか迷う。', before: '1926年、ミラノの大きい劇場。客のふりをして上の席から拍手をはじめるのが、拍手屋の仕事。見習いの父が、7歳のファウストをつれてきた。語るのは親方。' },
  { slug: 'hanna-kowalska', age: 46, hook: '言葉がひとつも通じない店で革の上着を値切る。使えるのは顔と数字だけ。', before: '1991年。ポーランドの絵描きハンナは、隣のバシャさんに誘われて、バスでイスタンブールへ来た。革の上着を買って帰り、市で売るつもりでいる。' },
  { slug: 'wagih-nassar', age: 15, hook: '初めて映画に出た兄を近所の19人で見に行く。前の席にも同じことを言う一家がいた。', before: '1959年のカイロ。アイロン屋の息子ワギーフは15歳。届けに行った警官の衣装を自分で着て、映画に出た。見ているのは妹のナワール。' },
  { slug: 'lucia-berti', age: 77, hook: '34年前の夜につないだ一本の電話のことを、元交換手が初めて人に話しに行く。', before: 'アルゼンチンでは1970年代の後半、軍が国を動かし、大勢の人が急に姿を消した。ルシアはそのころ、外国への電話をつなぐ交換手だった。' },
];

export const tanpenId = (t: Pick<Tanpen, 'slug' | 'age'>) => `${t.slug}-${t.age}`;
/** The scene's id in the `chapters` collection. */
export const tanpenChapter = (t: Pick<Tanpen, 'slug' | 'age'>) => `${t.slug}/${String(t.age).padStart(2, '0')}`;

/** Which of them have been read to the end, in this browser only. */
export { TANPEN_KEY } from './storage-keys.ts';
export function parseRead(raw: string | null): string[] {
  try {
    const list: unknown = JSON.parse(raw ?? '[]');
    return Array.isArray(list) ? TANPEN.map(tanpenId).filter((id) => list.includes(id)) : [];
  } catch {
    return [];
  }
}
