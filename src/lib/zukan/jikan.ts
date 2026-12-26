/**
 * マニアック図鑑 第5巻「時間」 (/zukan/jikan/): one garden, looked at with fifteen different seconds.
 * `rate` is how much time passes in the garden during one second of the visitor's. Everything that moves in the
 * picture moves by the numbers here (jikan-scene.ts), so change a number only together with its source.
 */
export const JIKAN_PUBLISHED = '2026-12-26T17:30:00+09:00';
export const jikanPath = (base: string): string => `${base}zukan/jikan/`;

export const YEAR = 31_556_952;
export const DAY = 86_400;

export interface Level {
  id: string;
  rate: number;
  /** One second here is … */
  time: string;
  /** What is seen, in one short sentence. */
  see: string;
  more: string;
  source?: readonly [name: string, url: string];
  /** The moment (visitor's seconds) shown when nothing may move. */
  still: number;
}

export const LEVELS: readonly Level[] = [
  { id: 'hikari', rate: 1e-8, time: '1億分の1秒', see: '光が、走って出てきます。', more: '部屋の電気をつけたところです。光はふだん1秒に30万km。この速さで見ると、1秒に3mです。', still: 1.6 },
  { id: 'inazuma', rate: 1e-5, time: '10万分の1秒', see: 'いなずまが、下からのぼります。', more: 'まぶしい光は、地面に道がつながった所から雲へかけ上がります。光のおよそ3分の1の速さです。', source: ['雷撃の数字（英語）', 'https://electrical-engineering-portal.com/characteristics-of-lightning-strokes'], still: 2.2 },
  { id: 'oto', rate: 1e-3, time: '1000分の1秒', see: '「ぽちゃん」が、まだねこに届きません。', more: '音は、この速さだと1秒に34cm。ミツバチは1秒に230回はばたくので、1回に4秒かかります。', source: ['Altshuler ほか 2005', 'https://authors.library.caltech.edu/2061'], still: 5 },
  { id: 'shizuku', rate: 1e-2, time: '100分の1秒', see: 'しずく1つで、冠ができます。', more: 'できて、くずれて、まん中から水の柱が立ちます。本当は0.1秒ほどの出来事で、1回まばたきするあいだに終わっています。', still: 2.3 },
  { id: 'kaki', rate: 0.1, time: '10分の1秒', see: '柿が、よけられる速さで落ちます。', more: '高さ2mから落ちて、地面まで0.64秒。ここでは6秒と少しかかります。', still: 4.5 },
  { id: 'ima', rate: 1, time: '1秒', see: 'これが、いまのあなたの速さ。', more: '湯気がのぼって、ねこがしっぽを動かします。ほかには、何も起きていないように見えます。', still: 1 },
  { id: 'katatsumuri', rate: 60, time: '1分', see: 'かたつむりが、出かけていきます。', more: '1分に5cmとして動かしています。さっきの庭にも、ずっといました。', still: 6 },
  { id: 'hinata', rate: 3600, time: '1時間', see: 'ねこは、ひなたを追いかけています。', more: '太陽が動くと、縁側の日の当たる所も動きます。ねこも動きます。1日は24秒です。', still: 4 },
  { id: 'takenoko', rate: DAY, time: '1日', see: 'たけのこが、飛び出してきます。', more: '1日に121cmのびた竹の記録があります。昼と夜は混ざり、太陽は白い帯になり、少ししか縁側にいない人は透けて見えます。', source: ['竹の記録の紹介', 'https://blogs.itmedia.co.jp/akinori/2010/04/121cm-4f15.html'], still: 3 },
  { id: 'kisetsu', rate: YEAR / 12, time: '1か月', see: '12秒で、1年です。', more: '月は1秒に1回みちて、欠けます。あなたのつめは、1秒に3mmのびています。', source: ['つめの速さ（Yaemsiri ほか 2010）', 'https://pubmed.ncbi.nlm.nih.gov/19744178/'], still: 7.4 },
  { id: 'isshou', rate: YEAR * 10, time: '10年', see: '人の一生が、8秒です。', more: '縁側にすわっている人を、だれか1人だけ見ていてください。ねこは、1秒半しかいません。', still: 6.4 },
  { id: 'mori', rate: YEAR * 100, time: '100年', see: '庭が、2秒で森になります。', more: '住む人がいなくなると、草、松、どんぐりの木の順に入れかわっていきます。かかる年数は、場所で大きくちがいます。1300年前の法隆寺は、直す人がずっといたので、13秒たっても立っています。', source: ['文化庁・法隆寺の修理の歴史', 'https://online.bunka.go.jp/suisensyo/horyuji/MAINTEXT/4c1-j.html'], still: 4 },
  { id: 'hokkyokusei', rate: YEAR * 1000, time: '1000年', see: '北極星が、代わります。', more: '家はもうありません。黄色い丸は、星空が回るまん中。2万6000年でひと回りして、12秒後にはベガが北極星です。', source: ['NASA（英語）', 'https://science.nasa.gov/apod/?date=150508'], still: 5 },
  { id: 'yama', rate: YEAR * 1e5, time: '10万年', see: '海の底が、10秒でアルプスになります。', more: '南アルプスは、100万年ほど前には海の底でした。山が白くなるたびに、氷河期が1回すぎています。', source: ['国土交通省', 'https://www.mlit.go.jp/tagengo-db/common/001927666.pdf'], still: 8 },
  { id: 'umi', rate: YEAR * 1e8, time: '1億年', see: '海は、あと10秒ほどです。', more: '太陽は1億年に1%ずつ明るくなり、10億年から15億年で海が干上がると考えられています。宇宙ができてから今日までは、この速さで2分18秒です。', source: ['地球の未来（英語）', 'https://en.wikipedia.org/wiki/Future_of_Earth'], still: 7 },
];

const clamp = (v: number) => Math.min(1, Math.max(0, v));
const near = (n: number): string => {
  if (n >= 100) { const p = 10 ** (Math.floor(Math.log10(n)) - 1); return String(Math.round(n / p) * p); }
  return n >= 9.5 ? String(Math.round(n)) : String(Math.round(n * 10) / 10);
};

/** A length of time in the words one would say it in, two figures at most: the counter while the garden changes speed. */
export function sayTime(s: number): string {
  if (s < 0.95) {
    const n = 1 / s;
    if (n >= 0.95e8) return `${near(n / 1e8)}億分の1秒`;
    if (n >= 0.95e4) return `${near(n / 1e4)}万分の1秒`;
    return `${near(n)}分の1秒`;
  }
  const steps: readonly [number, number, string][] = [
    [59.5, 1, '秒'], [3570, 60, '分'], [DAY * 0.98, 3600, '時間'], [DAY * 29.5, DAY, '日'], [YEAR * 0.98, YEAR / 12, 'か月'],
    [YEAR * 9500, YEAR, '年'], [YEAR * 0.95e8, YEAR * 1e4, '万年'],
  ];
  for (const [below, one, unit] of steps) if (s < below) return `${near(s / one)}${unit}`;
  return `${near(s / (YEAR * 1e8))}億年`;
}

/** The level that belongs to a place of the page, in stretches from its top. */
export const levelAt = (way: number): number => Math.min(LEVELS.length - 1, Math.max(0, Math.floor(way + 0.3)));

/** The garden follows the page: `p` goes to the level `to` by itself and stops on it, so that nobody is left with a picture between two levels under the words of one. */
export function follow(p: number, to: number, seconds: number): number {
  const step = Math.max(1.1, Math.abs(to - p) * 2.4) * seconds;
  return Math.abs(to - p) <= step ? to : p + Math.sign(to - p) * step;
}

/** The two levels of a picture on its way, and how far it has gone over into the second. */
export function whereAt(p: number): { i: number; mix: number; rate: number } {
  const i = Math.min(LEVELS.length - 2, Math.max(0, Math.floor(p)));
  const k = clamp(p - i);
  const mix = k * k * (3 - 2 * k);
  const [a, b] = [LEVELS[i]!.rate, LEVELS[i + 1]!.rate];
  return { i, mix, rate: Math.exp(Math.log(a) + (Math.log(b) - Math.log(a)) * mix) };
}

/** What went on while the visitor was on the page, in `s` real seconds. */
export function meanwhile(s: number): { light: number; snail: number; nail: number; hawaii: number } {
  return {
    /** 10,000 km */
    light: (s * 299_792.458) / 1e4,
    /** cm */
    snail: (s * 5) / 60,
    /** ten-thousandths of a millimetre, the size of a virus: 3.47 mm a month */
    nail: (s * 34_700) / (YEAR / 12),
    /** the same: 6 cm a year */
    hawaii: (s * 600_000) / YEAR,
  };
}
