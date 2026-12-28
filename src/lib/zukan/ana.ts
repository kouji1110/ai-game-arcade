/**
 * マニアック図鑑 第6巻「穴」 (/zukan/ana/): one black circle that never moves and never changes its size,
 * while what it is a hole in changes around it. `mm` is the real width of the hole; the grain of rice that can be
 * dropped into each is drawn at its true size beside it, so a wrong number shows at once (ana-art.ts, ana.css).
 */
export const ANA_PUBLISHED = '2026-12-28T15:30:00+09:00';
export const anaPath = (base: string): string => `${base}zukan/ana/`;

/** The grain, in millimetres. */
export const KOME = { long: 5, wide: 2.8 };
/** How fast brown rice falls through air once it no longer gets faster: measured, 6.8 m a second (Okayama University). */
export const KOME_FALLS = 6.8;
/** Through water it is worked out, not measured: a ball of the same weight, 1.45 times as heavy as water. */
export const KOME_SINKS = 0.17;

/** What the grain does: too big for the hole; stands up to get through; goes through; falls for a time; never arrives. */
export type Fate = 'stuck' | 'stand' | 'through' | 'fall' | 'never' | 'none';

export interface Hole {
  id: string;
  name: string;
  mm: number;
  size: string;
  see: string;
  more: string;
  fate: Fate;
  /** What is said when the grain has been dropped. */
  after: string;
  /** Seconds until the bottom, where that is worth waiting for, and how deep it is in metres. */
  secs?: number;
  deep?: number;
  source?: readonly [name: string, url: string];
  /** The ground the words stand on, and the words. */
  ground: string;
  ink: string;
}

const M = 1000;
export const HOLES: readonly Hole[] = [
  { id: 'mado', name: '飛行機の窓', mm: 1.5, size: '1〜2ミリ', see: '窓に穴があいていても、だいじょうぶ。', more: '3枚重ねの、まん中の1枚の下のほうにあります。空気の圧力をいちばん外の窓だけに受けもたせ、くもりも防ぎます。', fate: 'stuck', after: '通りません。米のほうが、3倍も長い。', source: ['Mental Floss（英語）', 'https://www.mentalfloss.com/transportation/planes-airports/why-airplane-windows-have-tiny-holes'], ground: '#17406b', ink: '#ffffff' },
  { id: 'cap', name: 'ペンのキャップ', mm: 2, size: '約2ミリ', see: 'のどにつまっても、息ができる。', more: '小さい子がのみこんだときのための穴です。国際規格では、1分に8リットルの空気が通ること、と決まっています。', fate: 'stuck', after: '通りません。米は止まり、息は通ります。', source: ['Make Tech Easier（英語）', 'https://maketecheasier.com/bic-cristal-cap-hole-iso-11540/'], ground: '#f2c9a1', ink: '#221611' },
  { id: 'goen', name: '五円玉', mm: 5, size: '5ミリ', see: '米つぶ1つぶんの、穴。', more: '1949年から穴あきになりました。ほかのお金と見分けやすく、材料も少なくてすみます。まわりのぎざぎざは、歯車です。', fate: 'stand', after: '横のままだと、ふちに乗ります。立てたら、通りました。', source: ['5 yen coin（英語）', 'https://en.wikipedia.org/wiki/5_yen_coin'], ground: '#8e2a22', ink: '#ffffff' },
  { id: 'punch', name: '書類の穴', mm: 6, size: '6ミリ', see: '何時か、分からなくなりました。', more: '2つの穴のあいだは8cm。どこの会社のパンチでも、だいたい同じです。そこに何が書いてあるかは、気にしてくれません。', fate: 'through', after: '通りました。紙の厚さは0.1ミリなので、0.1ミリ落ちました。', source: ['プラスのパンチの寸法', 'https://www.askul.co.jp/p/007852/'], ground: '#2d5a52', ink: '#ffffff' },
  { id: 'renkon', name: 'れんこん', mm: 10, size: '約1センチ', see: 'まん中に1つ、まわりに9つ。', more: '葉から来た空気を、泥の中まで通す管です。穴の数は品種や1本ごとに少しちがいます。', fate: 'through', after: '通りました。もち米をつめて煮ると、中国の料理になります。', source: ['日本食糧新聞', 'https://news.nissyoku.co.jp/?p=1093083'], ground: '#5d4030', ink: '#ffffff' },
  { id: 'cd', name: 'CD', mm: 15, size: '15ミリ', see: '穴の大きさは、10セント玉で決まった。', more: '作ったのはオランダの会社。机に置いた自分の国の10セント玉と同じ大きさにした、と伝わっています。', fate: 'through', after: '通りました。曲は、1つも傷ついていません。', source: ['Omroep Brabant（オランダ語）', 'https://www.omroepbrabant.nl/nieuws/6000946/Dit-is-wat-een-dubbeltje-en-een-cd-met-elkaar-te-maken-hebben'], ground: '#1b1b24', ink: '#ffffff' },
  { id: 'roll', name: 'トイレットペーパーの芯', mm: 38, size: '約4センチ', see: 'なくなるまで、だれも見ていない。', more: '芯の穴は、38ミリや41ミリ。まわりの紙は、巻いた直径が12センチまでと規格で決まっています。見えたら、つぎの人のために取りかえます。', fate: 'through', after: '通りました。ふだんは棒が入っているので、通れません。', source: ['カウネット', 'https://www.kaunet.com/kaunet/column/000274.html'], ground: '#2f6f8f', ink: '#ffffff' },
  { id: 'golf', name: 'ゴルフのカップ', mm: 108, size: '10.8センチ', see: '世界中で同じ大きさ。もとは排水管。', more: 'スコットランドのゴルフ場で、落ちていた排水管を使って穴をあけたのが始まり、と言われています。1891年からこの大きさです。', fate: 'through', after: 'ことん。1回で入りました。', source: ['Golf Monthly（英語）', 'https://www.golfmonthly.com/features/what-size-is-the-golf-hole-and-why'], ground: '#1f4a2a', ink: '#ffffff' },
  { id: 'kora', name: 'コラ半島の穴', mm: 230, size: '23センチ', see: 'フライパンの幅で、深さ12,262m。', more: '人が掘った、世界一深い穴。ロシアの北のはしにあり、いまは鉄のふたでふさがれています。絵では、ふたを横にどけました。', fate: 'fall', deep: 12262, secs: Math.round(12262 / KOME_FALLS), after: '落ちています。', source: ['ZME Science（英語）', 'https://www.zmescience.com/science/geology/worlds-deepest-hole-lies-beneath-rusty-metal-cap-kola-superdeep-borehole'], ground: '#38352f', ink: '#ffffff' },
  { id: 'manhole', name: 'マンホール', mm: 600, size: '60センチ', see: '四角いふたは、落ちる。', more: '四角は、ななめにすると穴を通ってしまいます。丸は、どう回しても通りません。だから、ふたは丸い。', fate: 'through', after: 'ぽちゃん。深さ2mなら、0.6秒です。', source: ['乗りものニュース', 'https://trafficnews.jp/post/80449'], ground: '#ffd21e', ink: '#141414' },
  { id: 'koori', name: '南極の氷の穴', mm: 600, size: '60センチ', see: 'お湯で掘って、いまはもうない穴。', more: '深さ2,500mの穴を86本。宇宙から来る小さなつぶをさがす機械を入れたあと、2〜3週間で凍ってふさがりました。', fate: 'stuck', after: '氷の上に、のりました。絵では穴でも、いまは氷です。', source: ['IceCube の論文（英語）', 'https://arxiv.org/pdf/1911.02016'], ground: '#cfe6ee', ink: '#10212b' },
  { id: 'darvaza', name: '地獄の門', mm: 70 * M, size: '70メートル', see: '50年以上、火が消えなかった。', more: 'トルクメニスタンの砂ばくの、ガスの穴。1971年に地面が抜けたとされています。近ごろ、火はずっと小さくなりました。', fate: 'fall', deep: 30, secs: 5, after: '落ちています。', source: ['Darvaza gas crater（英語）', 'https://en.wikipedia.org/wiki/Darvaza_gas_crater'], ground: '#2a120c', ink: '#ffffff' },
  { id: 'umi', name: 'ブルーホール', mm: 318 * M, size: '318メートル', see: 'むかしは、陸のほら穴。', more: '中米のベリーズにある、グレート・ブルーホール。天井が落ちたほら穴に、あとから海が上がってきました。深さは124m。', fate: 'fall', deep: 124, secs: Math.round(124 / KOME_SINKS), after: 'しずんでいます。', source: ['Great Blue Hole（英語）', 'https://en.wikipedia.org/wiki/Great_Blue_Hole'], ground: '#075a68', ink: '#ffffff' },
  { id: 'mir', name: 'ミール鉱山', mm: 1200 * M, size: '1.2キロ', see: 'となりは、ふつうの町です。', more: 'シベリアで、ダイヤモンドを掘った跡。深さは525m。町は、穴のすぐ横まで広がっています。', fate: 'fall', deep: 525, secs: Math.round(525 / KOME_FALLS), after: '落ちています。', source: ['Mir mine（英語）', 'https://en.wikipedia.org/wiki/Mir_mine'], ground: '#40372a', ink: '#ffffff' },
  { id: 'm87', name: 'ブラックホール', mm: 1e17, size: '約1000億キロ', see: '名前は穴なのに、穴があいていない。', more: 'M87という銀河のまん中にある、黒い影の幅です。地球から太陽までの約670倍。中には、太陽65億個ぶんの重さがつまっています。', fate: 'never', after: 'いつまでも落ちきりません。遠くからは、赤く暗くなって消えるように見えます。', source: ['EHT の論文（英語）', 'https://arxiv.org/abs/1906.11243'], ground: '#0c0503', ink: '#ffffff' },
  { id: 'hitomi', name: 'あなたの瞳', mm: 3, size: '3ミリくらい', see: '黒目のまん中は、本当に穴です。', more: 'ここまでの穴は、宇宙でいちばん大きいのも、全部この穴から入ってきました。', fate: 'none', after: 'いま、はじめて穴がふさがりました。', source: ['All About Vision', 'https://www.allaboutvision.com/ja-jp/shoujou/doukou-kakudai/'], ground: '#f0c3a4', ink: '#2a1610' },
];

/** Units of a scene: the hole is 200 across in every one. */
export const unitsOf = (hole: Pick<Hole, 'mm'>, mm: number): number => (200 * mm) / hole.mm;

/** The hole that belongs to a place of the page; 0 is the empty beginning, 1 the first hole. */
export const stopAt = (way: number): number => Math.min(HOLES.length, Math.max(0, Math.floor(way + 0.3)));

export const sayLeft = (secs: number): string => {
  const s = Math.max(0, Math.ceil(secs));
  return s < 60 ? `${s}秒` : `${Math.floor(s / 60)}分${String(s % 60).padStart(2, '0')}秒`;
};

/** When the last grain went into each deep hole: { kora: ms }. */
export type Dropped = Record<string, number>;
export function parseDropped(raw: string | null | undefined): Dropped {
  try {
    const book: unknown = JSON.parse(raw ?? 'null');
    if (!book || typeof book !== 'object') return {};
    return Object.fromEntries(Object.entries(book).filter((e): e is [string, number] => typeof e[1] === 'number' && HOLES.some((h) => h.secs && h.id === e[0])));
  } catch {
    return {};
  }
}
/** Where a grain is `now`: how far down, and how long it still has. */
export function whereIs(hole: Hole, since: number, now: number): { m: number; left: number; there: boolean } {
  const s = Math.max(0, (now - since) / 1000);
  const all = hole.secs ?? 0;
  return { m: Math.min(hole.deep ?? 0, Math.floor(((hole.deep ?? 0) * s) / all)), left: Math.max(0, all - s), there: s >= all };
}
const END: Readonly<Record<string, string>> = {
  kora: '底に着きました。12,262m下の、180℃の所です。',
  darvaza: '底に着くまえに、こげました。',
  umi: '底に着きました。124m下は、光がほとんどない海の底です。',
  mir: '底に着きました。のぼって帰るほうが、ずっとたいへんです。',
};
export function sayGrain(hole: Hole, since: number, now: number): string {
  const at = whereIs(hole, since, now);
  if (at.there) return END[hole.id]!;
  return `${hole.after}いま${at.m.toLocaleString('ja-JP')}m。底まで、あと${sayLeft(at.left)}。`;
}
/** 「おかえりなさい」 on the home page: the grain that needed half an hour is there. */
export function grainRow(raw: string | null, now: number, told: readonly string[]): { about: 'kome'; kind: string; line: string; more: string; told: string } | undefined {
  const since = parseDropped(raw).kora;
  const key = `kome:${since}`;
  if (!since || told.includes(key) || !whereIs(HOLES.find((h) => h.id === 'kora')!, since, now).there) return undefined;
  return { about: 'kome', kind: '図鑑「穴」', line: 'あなたの落とした米つぶが、底に着きました', more: '12,262m。30分かかりました', told: key };
}
