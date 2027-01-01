/**
 * 恵方の先には、何がある: the direction of the year followed once round the earth, one bite at a time.
 * Pure: where a great circle is after so many kilometres, and who lives beside it.
 */

const RAD = Math.PI / 180;
export const EARTH = 6371;
/** Once round, in km (the mean radius; the map does not know better than this). */
export const ROUND = 2 * Math.PI * EARTH;
export const BITES = 12;

export interface Spot {
  name: string;
  land: string;
  lat: number;
  lon: number;
  /** None where nobody lives. */
  tz?: string;
  /** One line, a fact one is sure of. It must be true at any hour in winter or early February. */
  say: string;
}
export interface Point {
  lat: number;
  lon: number;
}

/** The lucky direction goes by the last figure of the year; degrees are those of the 24 directions, from true north. */
const WAYS = [
  { digits: [4, 9], name: '東北東', deg: 75 },
  { digits: [0, 5], name: '西南西', deg: 255 },
  { digits: [1, 3, 6, 8], name: '南南東', deg: 165 },
  { digits: [2, 7], name: '北北西', deg: 345 },
] as const;
export const ehouOf = (year: number) => WAYS.find((w) => (w.digits as readonly number[]).includes(year % 10))!;

/** The day of setsubun in February (Japan): it was the 2nd in 2025 and will be in 2029; otherwise the 3rd, until 2032. */
export const setsubunOf = (year: number) => `${year}-02-0${year % 4 === 1 ? 2 : 3}`;

/** Where one stands after `km` along the great circle that leaves `from` at `deg`. */
export function along(from: Point, deg: number, km: number): Point {
  const a = from.lat * RAD;
  const z = deg * RAD;
  const s = km / EARTH;
  const sin = Math.sin(a) * Math.cos(s) + Math.cos(a) * Math.sin(s) * Math.cos(z);
  const turn = Math.atan2(Math.sin(z) * Math.sin(s) * Math.cos(a), Math.cos(s) - Math.sin(a) * sin);
  return { lat: Math.asin(Math.max(-1, Math.min(1, sin))) / RAD, lon: ((from.lon + turn / RAD + 540) % 360) - 180 };
}

export function distance(a: Point, b: Point): number {
  const h = Math.sin(((b.lat - a.lat) * RAD) / 2) ** 2 + Math.cos(a.lat * RAD) * Math.cos(b.lat * RAD) * Math.sin(((b.lon - a.lon) * RAD) / 2) ** 2;
  return 2 * EARTH * Math.asin(Math.min(1, Math.sqrt(h)));
}

const bearing = (a: Point, b: Point) => {
  const d = (b.lon - a.lon) * RAD;
  return Math.atan2(Math.sin(d) * Math.cos(b.lat * RAD), Math.cos(a.lat * RAD) * Math.sin(b.lat * RAD) - Math.sin(a.lat * RAD) * Math.cos(b.lat * RAD) * Math.cos(d)) / RAD;
};

/** Which hand the spot is at for somebody who stands at `here` and goes on to `next`. */
export const sideOf = (here: Point, next: Point, spot: Point): '右' | '左' => (Math.sin((bearing(here, spot) - bearing(here, next)) * RAD) >= 0 ? '右' : '左');

const s = (name: string, land: string, lat: number, lon: number, tz: string, say: string): Spot => ({ name, land, lat, lon, tz, say });

/** Beside the way to the north-north-west from anywhere in Japan, in the order in which one comes by. */
export const SPOTS: readonly Spot[] = [
  s('バイカル湖', 'ロシア', 53.3, 107.7, 'Asia/Irkutsk', '世界でいちばん深い湖。冬は氷の上を車が走る。'),
  s('ミールヌイ', 'ロシア', 62.54, 113.96, 'Asia/Yakutsk', '町のはしに、深さ500メートルをこえるダイヤモンドの穴。'),
  s('ヤクーツク', 'ロシア', 62.03, 129.73, 'Asia/Yakutsk', '冬は氷点下40度。市場では、凍った魚を立てて売っている。'),
  s('ノヴァヤ・ゼムリャ', 'ロシア', 74.5, 57, 'Europe/Moscow', '2019年、ホッキョクグマが50頭あまり村に来て、みんな困った。'),
  s('ロングイェールビーン', 'ノルウェー', 78.22, 15.65, 'Arctic/Longyearbyen', '北極の町。節分のころは、まだ太陽がのぼらない。'),
  s('レイキャビク', 'アイスランド', 64.15, -21.94, 'Atlantic/Reykjavik', '雪の日も、外の温水プールに人がいる。'),
  s('コーク', 'アイルランド', 51.9, -8.47, 'Europe/Dublin', '港町。冬は2日に1日、雨がふる。'),
  s('ポンタ・デルガダ', 'ポルトガル', 37.74, -25.67, 'Atlantic/Azores', '大西洋のまんなかの島。お茶の畑がある。'),
  s('プライア', 'カーボベルデ', 14.92, -23.51, 'Atlantic/Cape_Verde', 'アフリカの沖の島にある首都。冬でも半そで。'),
  s('レシフェ', 'ブラジル', -8.05, -34.88, 'America/Recife', 'いまは真夏。2月のカーニバルの太鼓を練習している。'),
  s('ベレン', 'ブラジル', -1.46, -48.5, 'America/Belem', '毎日のように夕立が来るので、約束を「雨のあと」と言う町。'),
  s('モンテビデオ', 'ウルグアイ', -34.9, -56.19, 'America/Montevideo', 'マテ茶の水筒をわきにかかえて歩く人が多い。'),
  s('ウシュアイア', 'アルゼンチン', -54.8, -68.3, 'America/Argentina/Ushuaia', '自分で「世界の果て」と名のっている町。'),
  s('エスペランサ基地', '南極', -63.4, -57, 'America/Argentina/Buenos_Aires', '1978年、南極ではじめて赤ちゃんが生まれた所。'),
  { name: 'マリーバードランド', land: '南極', lat: -77, lon: -130, say: '南極の中で、どの国も自分のものだと言っていない土地。' },
  s('マッコーリー島', 'オーストラリア', -54.6, 158.9, 'Antarctica/Macquarie', '人は数十人、ペンギンは百万羽より多い。'),
  s('ブリスベン', 'オーストラリア', -27.47, 153.03, 'Australia/Brisbane', 'いまは夏。1月の終わりまで夏休み。'),
  s('ヤップ島', 'ミクロネシア', 9.51, 138.13, 'Pacific/Chuuk', '大きな石のお金は置いたまま、持ち主だけが変わる。'),
  s('チューク', 'ミクロネシア', 7.45, 151.84, 'Pacific/Chuuk', '海の底に、80年まえの日本の船が何十もしずんでいる。'),
];

/** How far west of true north a compass points in Japan, in degrees: a plane through the values of the Geospatial Information Authority (2020), good to a degree. */
export const westOf = (p: Point): number => 8.26 + 0.308 * (p.lat - 37) - 0.129 * (p.lon - 138);

/** From a compass reading (magnetic), how far to turn to face `deg` (true north): -180 to 180, to the right above 0. */
export const turnTo = (deg: number, reading: number, p: Point): number => ((((deg - (reading - westOf(p))) % 360) + 540) % 360) - 180;

export interface Home extends Point {
  name: string;
}
const h = (name: string, lat: number, lon: number): Home => ({ name, lat, lon });
/** The seats of the prefectures. */
export const HOMES: readonly Home[] = [
  h('北海道', 43.06, 141.35), h('青森', 40.82, 140.74), h('岩手', 39.7, 141.15), h('宮城', 38.27, 140.87), h('秋田', 39.72, 140.1), h('山形', 38.24, 140.36), h('福島', 37.75, 140.47),
  h('茨城', 36.34, 140.45), h('栃木', 36.57, 139.88), h('群馬', 36.39, 139.06), h('埼玉', 35.86, 139.65), h('千葉', 35.61, 140.12), h('東京', 35.69, 139.69), h('神奈川', 35.45, 139.64),
  h('新潟', 37.9, 139.02), h('富山', 36.7, 137.21), h('石川', 36.59, 136.63), h('福井', 36.07, 136.22), h('山梨', 35.66, 138.57), h('長野', 36.65, 138.18), h('岐阜', 35.39, 136.72), h('静岡', 34.98, 138.38), h('愛知', 35.18, 136.91),
  h('三重', 34.73, 136.51), h('滋賀', 35, 135.87), h('京都', 35.02, 135.76), h('大阪', 34.69, 135.52), h('兵庫', 34.69, 135.18), h('奈良', 34.69, 135.83), h('和歌山', 34.23, 135.17),
  h('鳥取', 35.5, 134.24), h('島根', 35.47, 133.05), h('岡山', 34.66, 133.93), h('広島', 34.4, 132.46), h('山口', 34.19, 131.47), h('徳島', 34.07, 134.56), h('香川', 34.34, 134.04), h('愛媛', 33.84, 132.77), h('高知', 33.56, 133.53),
  h('福岡', 33.61, 130.42), h('佐賀', 33.25, 130.3), h('長崎', 32.74, 129.87), h('熊本', 32.79, 130.74), h('大分', 33.24, 131.61), h('宮崎', 31.91, 131.42), h('鹿児島', 31.56, 130.56), h('沖縄', 26.21, 127.68),
];

export interface Stop extends Point {
  /** km from home, along the way. */
  km: number;
  /** The nearest place with people (or bears); none at home, and none where the next is too far to be called near. */
  spot?: Spot;
  /** To the nearest ten km. */
  away?: number;
  side?: '右' | '左';
}

/** Farther than this nobody is beside the way. */
export const NEAR = 2600;

/** The twelve places where somebody is who takes twelve bites and looks straight on. No spot comes twice; the last is home again. */
export function courseOf(home: Point, deg: number): Stop[] {
  const used = new Set<Spot>();
  return Array.from({ length: BITES }, (_, i) => {
    const km = (ROUND * (i + 1)) / BITES;
    if (i === BITES - 1) return { lat: home.lat, lon: home.lon, km };
    const here = along(home, deg, km);
    const near = SPOTS.filter((x) => !used.has(x)).map((spot) => ({ spot, away: distance(here, spot) })).toSorted((a, b) => a.away - b.away)[0];
    if (!near || near.away > NEAR) return { ...here, km };
    used.add(near.spot);
    return { ...here, km, spot: near.spot, away: Math.round(near.away / 10) * 10, side: sideOf(here, along(home, deg, km + 50), near.spot) };
  });
}
