/**
 * お正月、何人で遊びますか: on the home page while families are together (Nannin.astro). For every number of people two games that
 * take that many round one phone and leave nobody sitting about; the first is the one to begin with.
 */
export const NANNIN_FROM = '12-28';
export const NANNIN_TO = '01-03';
/** `day` is a day in Japan, YYYY-MM-DD. */
export const isNannin = (day: string): boolean => day.slice(5) >= NANNIN_FROM || day.slice(5) <= NANNIN_TO;

export interface Party {
  /** A game of the site, or the page うちの番付. */
  slug: string;
  /** What happens round the table: at most 30 letters. */
  how: string;
  /** About how many minutes a round takes. */
  min: number;
  from: number;
  to: number;
}
export const PARTY = {
  muzai: { slug: 'muzai-no-houga', how: '1人が被告人で、のこりは全員裁判官。', min: 15, from: 3, to: 8 },
  kotatsu: { slug: 'kotatsu-kara', how: '1台に全員の指。先にぬけるか、待つか。', min: 4, from: 2, to: 5 },
  banzuke: { slug: 'banzuke', how: 'まわして勝負。最後に番付表が出ます。', min: 15, from: 2, to: 8 },
  fukuwarai: { slug: 'fukuwarai', how: '1人が目をつぶり、まわりが声で教えます。', min: 3, from: 2, to: 8 },
  kitta: { slug: 'kitta-hito', how: 'ほしい1切れは、ないしょ。切った人はさいごに取る。', min: 10, from: 2, to: 6 },
  mofu: { slug: 'mofu-no-toriai', how: '1枚の毛布を朝の5時まで引っぱりあう。', min: 5, from: 2, to: 2 },
  karuta: { slug: 'zenbu-ka', how: 'ぜんぶ「か」で始まるかるたを取りあう。', min: 3, from: 2, to: 2 },
} as const satisfies Record<string, Party>;

export const BY_NUMBER: Readonly<Record<number, readonly [keyof typeof PARTY, keyof typeof PARTY]>> = {
  2: ['mofu', 'karuta'],
  3: ['kotatsu', 'muzai'],
  4: ['kotatsu', 'banzuke'],
  5: ['muzai', 'kitta'],
  6: ['muzai', 'banzuke'],
  7: ['muzai', 'fukuwarai'],
  8: ['fukuwarai', 'muzai'],
};
/**
 * One person (review of 2026-12-29: the red wall began at two). Nothing new is made for them: these are things that happen in the
 * town whether anybody comes or not, by the clock where they have one, and two that wait. `at` is minutes after midnight in Japan,
 * `len` how long one can still come in.
 */
export interface Alone {
  /** What stands large on the left: the hour, or when it suits. */
  when: string;
  at?: number;
  len?: number;
  title: string;
  say: string;
  href: string;
  /** Only on this day of the year (MM-DD); without it on every other day of the section. */
  day?: string;
  /** After the holidays one of these a day. */
  film?: true;
  /** Off after this day of January. */
  until?: string;
}
const EVE_DAY = '12-31';
const NEW_YEAR = '01-01';
const hm = (h: number, m = 0) => h * 60 + m;
export const ALONE: readonly Alone[] = [
  { when: 'いま', title: '照代の81年', say: '字のない映画、3分半。布団の数で、家にいる人が分かります。', href: 'lives/iwanaga-teruyo/movie/' },
  { when: '20:00', at: hm(20), len: 7, title: '町の音楽会', say: '公民館の幕があきます。客席から拍手もできます。', href: 'radio/ongakukai/' },
  { when: 'ねる前', title: 'とくになし、2冊め', say: '夫婦の血圧手帳。ふたりの下に、あなたも1行書けます。', href: 'stories/tokuni-nashi-2/', until: '01-31' },
  { when: 'いま', at: 0, len: hm(23), title: 'とくになし、2冊め', say: '夫婦の血圧手帳。ふたりの下に、今年さいごの1行を。', href: 'stories/tokuni-nashi-2/', day: EVE_DAY },
  { when: '19:00', at: hm(19), len: 50, title: '世界でいちばん早い新年', say: '海のむこうの島から、順に年が明けていきます。', href: 'tools/shinnen/', day: EVE_DAY },
  { when: '20:00', at: hm(20), len: 7, title: '町の音楽会', say: '公民館の幕があきます。客席から拍手もできます。', href: 'radio/ongakukai/', day: EVE_DAY },
  { when: '21:00', at: hm(21), len: 150, title: '照代の81年', say: '字のない映画、3分半。布団の数で、家にいる人が分かります。', href: 'lives/iwanaga-teruyo/movie/', day: EVE_DAY },
  { when: '23:45', at: hm(23, 45), len: 15, title: 'みんなでつく除夜の鐘', say: 'つくと、だれかの煩悩が1つ消えます。1回からどうぞ。', href: 'kane/', day: EVE_DAY },
  { when: '23:52', at: hm(23, 52), len: 8, title: '今年さいごの音楽会', say: 'さいごの1音が、0時ちょうどに鳴る予定です。', href: 'radio/ongakukai/', day: EVE_DAY },
  { when: '23:59', at: hm(23, 59), len: 1, title: '町ごと跳ぶ', say: '0時に空中にいれば、その瞬間は地球にいません。', href: '#daily', day: EVE_DAY },
  { when: 'いま', at: 0, len: hm(7, 40), title: '初日の出を2回見る', say: '寝ころんで見て、立ちあがって、もう1回。', href: 'tools/hatsuhinode/', day: NEW_YEAR },
  { when: 'いま', title: '元日に1枚だけ', say: 'お正月の3日のあいだに、家族の写真が1枚だけ撮れます。', href: 'games/ganjitsu-ichimai/', day: NEW_YEAR },
  { when: '20:00', at: hm(20), len: 7, title: '町の音楽会', say: 'お正月だけの曲です。楽器は、おもちです。', href: 'radio/ongakukai/', day: NEW_YEAR },
  { when: 'ねる前', title: 'とくになし、2冊め', say: '夫婦の血圧手帳。ふたりの下に、今年はじめての1行を。', href: 'stories/tokuni-nashi-2/', day: NEW_YEAR },
  // After 3 January, for whoever had pressed 「1人」: the film of the day takes the place of the first row.
  { when: 'いま', title: '照代の81年', say: '字のない映画、3分半。布団の数で、家にいる人が分かります。', href: 'lives/iwanaga-teruyo/movie/', film: true },
  { when: 'いま', title: 'トゥーの81年', say: '映画、3分半。値段を先に言わない人の話。', href: 'lives/nguyen-thi-thu/movie/', film: true },
  { when: 'いま', title: 'トリビオの78年', say: '映画、3分半。海のない国で、海を一口だけ買う人の話。', href: 'lives/toribio-condori/movie/', film: true },
  { when: 'いま', title: 'エドナの88年', say: '映画、3分。家ごと海をわたって、後ろむきに着いた人の話。', href: 'lives/edna-piercey/movie/', film: true },
  { when: 'いま', title: 'ワギーフの79年', say: '映画、3分半。映画に出たいのに、足か背中しか映らない人の話。', href: 'lives/wagih-nassar/movie/', film: true },
  { when: 'いま', title: 'セヴィムの71年', say: '映画、3分半。だれとでも言い合い、勝つと丸をつける人の話。', href: 'lives/sevim-arslan/movie/', film: true },
  { when: 'いま', title: 'トマの67年', say: '映画、3分半。海の高さを測る人の話。', href: 'lives/toma-kautu/movie/', film: true },
  { when: 'いま', title: 'ジルソンの61年', say: '映画、3分半。値段も、うそも、だんだん上がっていく。', href: 'lives/gilson-amaral/movie/', film: true },
  { when: 'いま', title: 'ミンジュンの71年', say: '映画、3分半。何でも数える人が、数えるものを見送っていく。', href: 'lives/park-minjun/movie/', film: true },
  { when: 'いま', title: 'ラヴィの58年', say: '映画、3分半。船の機関士に、聞こえない音が1つできる。', href: 'lives/ravi-menon/movie/', film: true },
  { when: 'いま', title: 'ルシアの85年', say: '映画、3分半。だれも出ない電話を12回鳴らした人の話。', href: 'lives/lucia-berti/movie/', film: true },
  { when: 'いま', title: 'アミナタの41年', say: '映画、3分。切り忘れたマイクに鼻歌が入って、ラジオの人になる。', href: 'lives/aminata-diallo/movie/', film: true },
];
const SHOWN = 3;
/** Who sees the wall on this day: everybody in the holidays; afterwards only whoever pressed 「1人」 (`kept`), as their evening. */
export const nanninFor = (day: string, kept: string): 'all' | 'one' | null => (isNannin(day) ? 'all' : kept === '1' ? 'one' : null);
/** The rows for one person at a moment in Japan (`day` YYYY-MM-DD, `min` after midnight), as places in ALONE: what is over is gone. */
export function aloneAt(day: string, min: number): number[] {
  const md = day.slice(5);
  const all = ALONE.map((a, i) => ({ a, i }));
  const usual = all.filter(({ a }) => !a.day && !a.film);
  let todays = usual;
  if (!isNannin(day)) {
    const films = all.filter(({ a }) => a.film);
    todays = [films[Math.floor(Date.parse(day) / 86_400_000) % films.length]!, ...usual.slice(1).filter(({ a }) => !a.until || md <= a.until)];
  } else if (ALONE.some((a) => a.day === md)) todays = all.filter(({ a }) => a.day === md);
  const open = todays.filter(({ a }) => a.at === undefined || min < a.at + (a.len ?? 0));
  return open.slice(0, SHOWN).map(({ i }) => i);
}
export const isOn = (a: Alone, min: number): boolean => a.at !== undefined && min >= a.at && min < a.at + (a.len ?? 0);

/** What the section shows before anybody has pressed a number. */
export const USUAL = 4;
