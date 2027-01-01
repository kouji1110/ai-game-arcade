import { FILMS } from './film';
import { clock, filmLength } from './film/engine';

/** What 「映画」 (/eiga/) says of a film: who it is, in one line that somebody who knows nobody can follow. */
const SAY: Readonly<Record<string, string>> = {
  'dorjiin-enebish': '四つに分けた車輪が、77年かけて戻ってくる。一度も切れない、一本道の映画。',
  'iwanaga-teruyo': '字のない映画。カメラは島の庭から81年動きません。布団の数を見ていてください。',
  'nguyen-thi-thu': '値段を先に言わない人の話。黙って手を動かし、向こうが言うまで待つ。母にならった。',
  'toribio-condori': '「待って」と言われたら、本当に待つ人の話。海のない国で、海を一口だけ買う。',
  'edna-piercey': '家ごと海をわたって、後ろむきに着いた人の話。言葉はほとんど出ません。',
  'wagih-nassar': '映画に顔を出したい人の話。倒れても歩いても、映るのは足か背中ばかり。',
  'sevim-arslan': 'だれとでも言い合い、勝つと帳面に丸をつける人。いちばん手ごわいのは家の中。',
  'toma-kautu': '海の高さを測る人の話。いちばん深い刻みは、わざと低く彫ってあった。',
  'gilson-amaral': 'よくしゃべる競り人の話。値段も、うそも、だんだん上がっていく。',
  'park-minjun': '何でも数える人が、数えるものをひとつずつ見送っていく。',
  'ravi-menon': '船の機関の音ばかり聞いていた人に、聞こえない音が1つできる。',
  'lucia-berti': '電話局で、だれも出ない電話を12回鳴らしつづけた人の話。',
  'aminata-diallo': '切り忘れたマイクに鼻歌が入って、ラジオの人になる。',
};

export interface Showing {
  slug: string;
  title: string;
  say: string;
  length: string;
  /** The same in seconds. */
  secs: number;
  /** The still that fills the screen, under public/. */
  still: string;
}

/** The films of single lives, the newest first. */
export const showings = (): Showing[] =>
  Object.values(FILMS)
    .toReversed()
    .map((f) => ({ slug: f.slug, title: f.title, say: SAY[f.slug] ?? '', length: clock(filmLength(f)), secs: filmLength(f), still: `/films/kao-${f.slug}.jpg` }));
