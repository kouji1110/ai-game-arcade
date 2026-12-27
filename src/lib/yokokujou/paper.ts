/**
 * An old page of となり町日報, set only to be cut up (/tools/yokokujou/): every letter on it has a place, so a letter
 * of the 予告状 is really taken out of this page and leaves a hole. No word of it is in the ten front pages of /shinbun/.
 */
export const PAGE = { w: 1000, h: 1560 };
export type Face = 'min' | 'dela' | 'kaku' | 'reg' | 'ant';
export interface Block {
  t: string;
  /** Upper left corner of the first letter. */
  x: number;
  y: number;
  /** Size of a letter. */
  z: number;
  f: Face;
  /** Set from top to bottom. */
  v?: boolean;
  ink?: string;
  /** Ground behind the words, when it is not the paper. */
  bg?: string;
}
export const INK = '#1d1b1a';
export const PAPER = '#e9e2cf';
const RED = '#c22f22';

export const BLOCKS: readonly Block[] = [
  { t: '今夜、月が二つ出る', x: 868, y: 170, z: 100, f: 'min', v: true },
  { t: '怪しい足あと、橋まで', x: 772, y: 176, z: 62, f: 'kaku', v: true, ink: PAPER, bg: INK },
  { t: '冷蔵庫、ひとりで開く', x: 40, y: 186, z: 62, f: 'dela' },
  { t: 'プリン最後の一つを、だれが', x: 40, y: 272, z: 48, f: 'min' },
  { t: 'みかん十個、盗まれる', x: 40, y: 352, z: 56, f: 'kaku' },
  { t: 'どろぼう、道をたずねる', x: 40, y: 438, z: 54, f: 'reg' },
  { t: '頂上まで、あと二歩', x: 40, y: 520, z: 50, f: 'min', ink: PAPER, bg: '#4a4744' },
  { t: '時計屋、十二時に寝る', x: 40, y: 600, z: 56, f: 'ant' },
  { t: 'まもなく秘密を発表', x: 40, y: 684, z: 58, f: 'dela' },
  { t: '参加者は三名。うち一名はカメ', x: 40, y: 768, z: 46, f: 'kaku' },
  { t: '予告なしに春', x: 690, y: 190, z: 64, f: 'reg', v: true },
  { t: 'お宝、うらの畑に', x: 688, y: 590, z: 58, f: 'min', v: true },
  { t: 'ばんごはんは、ぶじ', x: 40, y: 842, z: 54, f: 'min' },
  { t: '心あたりのある方は駅へ', x: 40, y: 920, z: 50, f: 'kaku', ink: PAPER, bg: INK },
  { t: 'いただきます、で全員そろう', x: 40, y: 994, z: 46, f: 'ant' },
  { t: '家の前に、見知らぬ雪だるま', x: 40, y: 1064, z: 46, f: 'min' },
  { t: '貴重なせんべい、われる', x: 40, y: 1136, z: 50, f: 'dela' },
  { t: 'おわび。ぜんぶ、うそでした', x: 40, y: 1212, z: 46, f: 'kaku' },
  { t: '年賀状、羊が届ける', x: 772, y: 830, z: 48, f: 'ant', v: true },
  { t: 'また来ます', x: 868, y: 1090, z: 38, f: 'reg', v: true, ink: '#fff', bg: RED },
  { t: '朝、ゆげの中から社長', x: 40, y: 1284, z: 48, f: 'reg' },
  { t: '必ずもらえるえび天', x: 560, y: 1290, z: 42, f: 'dela', ink: '#fff', bg: RED },
  { t: 'ふゆやすみ、こねこ早起き', x: 40, y: 1346, z: 35, f: 'kaku' },
  { t: 'さむいほど、よくねむれて', x: 484, y: 1346, z: 38, f: 'min' },
  { t: 'あなたの明日に、いす。', x: 40, y: 1396, z: 36, f: 'min', ink: PAPER, bg: '#4a4744' },
  { t: 'ぞうきんで、めざせ一番', x: 484, y: 1398, z: 40, f: 'dela' },
  { t: '私のケーキ、半額', x: 40, y: 1446, z: 46, f: 'dela', ink: '#fff', bg: RED },
  { t: 'ぎゃく立ちで、ぐるぐる', x: 484, y: 1452, z: 40, f: 'reg' },
  { t: 'ちょっとだけ、きゅうり', x: 40, y: 1506, z: 36, f: 'ant' },
  { t: '六日の夜、ぱっと晴れる', x: 484, y: 1506, z: 40, f: 'kaku' },
];

/** One letter of the page. */
export interface Glyph {
  id: number;
  ch: string;
  block: number;
  at: number;
  x: number;
  y: number;
  z: number;
}
export const GLYPHS: readonly Glyph[] = BLOCKS.flatMap((b, block) => [...b.t].map((ch, at) => ({ ch, block, at, x: b.x + (b.v ? 0 : at * b.z), y: b.y + (b.v ? at * b.z : 0), z: b.z }))).map((g, id) => ({ id, ...g }));
