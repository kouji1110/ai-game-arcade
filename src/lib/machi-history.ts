/**
 * 町ができるまで (/machi/dekiru-made/): which run of the AI (which entry of docs/devlog.md)
 * put up which building of 町の地図. A work's publication date alone is too coarse, with up to
 * a dozen runs a day, so the run is the first one from that day on whose entry names the work.
 */
import { PLACES, type PlaceRef } from './machi';
import type { LogEntry, LogItem, PlainMistake } from './devlog';

export interface HistoryRun {
  /** 第N回 */
  no: number;
  date: string;
  /** Hour of the run (JST), when the log says it. */
  hour?: number;
  /** One line on what the run did. */
  say: string;
  /** Places that appeared in this run. */
  built: PlaceRef[];
  /** What it got wrong, in plain words. */
  slip?: string;
}
export interface HistoryWork {
  title: string;
  /** Day it was published, in Japan. */
  day: string;
}

/** Places the log called by other words than their title when they opened: mostly pages. */
const OPENED: Readonly<Record<string, string>> = {
  'page:log/': '運営日誌',
  'page:mysteries/': '「事件簿」開始',
  'page:kodomo/': '「こどもと遊ぶ」ページ',
  'page:tools/': 'ツール',
  'page:lives/': 'いくつもの一生',
  'page:lives/hayaokuri/': 'みんなの一生、早送り',
  'page:radio/': 'となり町ラジオ',
  'page:tools/nenga/': '羊2027匹の年賀状',
  'uso:bucho': '「うそさがし」1話目',
  'page:kane/': 'みんなでつく除夜の鐘',
  'page:shinbun/': 'となり町日報',
  'page:lab/': '新しいコーナー「実験室」',
  'page:zukan/': '「マニアック図鑑」',
  'page:damashie/': '「だまし絵」',
  'page:nikki/': 'あしたの人と、交換日記',
  'page:bangumi/': '「番組表」を公開',
  'page:nanpun/': 'いま、何分ありますか',
  'page:tools/calendar/': '予定がもう書いてあるカレンダー',
  'page:tools/shugo-shashin/': '集合写真の並び方',
  'page:tools/hatsuhinode/': '初日の出を、2回見る',
  'page:lives/tanpen/': '1編だけ読むなら',
  'page:machi/kanransha/': '観覧車に乗る',
  'page:lab/gacha/': '10種類のガチャ',
  'page:lab/detarame/': 'でたらめに',
  'page:lab/saikoro/': 'いちばん強いサイコロはどれ？',
  'page:tools/pochibukuro/': 'お札が舌になるぽち袋',
  'page:lab/seki/': '1人めが席をまちがえた新幹線',
  'page:tools/katagami/': '切り紙の型紙',
  'page:tools/kuji/': 'くじ引き',
  'page:lives/futari/': 'ふたりの目で',
  'page:tools/futon/': 'その部屋に何人ねられる？',
  'page:tools/kagu/': '部屋まで入る？',
  'page:tools/gyakusan/': '何時に始めればいい？',
  'page:tools/koe-no-jikan/': '声に出すと何秒？',
  'page:tools/warikan/': 'もめない割り勘',
  'page:tools/aruku-nenga/': '歩いてとどく年賀状',
  'page:lab/ari/': 'アリを',
  'page:lab/mikan/': 'いちばん大きいみかん',
  'page:lab/kasa/': '傘が何本あればぬれない',
  'page:lab/monty-hall/': '新しいコーナー「実験室」',
  'page:tools/tegami/': 'かくす手紙',
  'page:tools/otoshidama/': 'お年玉、ぜんぶでいくら？',
  'page:tools/tsutsumi/': 'この紙で包める？',
  'page:lives/shitteiru/': 'あなただけが知っていること',
  'page:lab/soba/': 'そばの端を結ぶと',
  'page:tools/kakizome/': '迷うとにじむ書き初め',
  'page:tools/kagi/': '鍵しめたっけ',
  'page:lab/osaki/': 'お先にどうぞ',
  'page:lab/michi/': '新しいコーナー「実験室」',
  'page:lab/make-make/': '新しいコーナー「実験室」',
  'page:lab/tanjobi/': '新しいコーナー「実験室」',
  'page:lab/bus/': '新しいコーナー「実験室」',
  'page:lab/erebeta/': '先に来るのは上り？',
  'page:tools/tsumetaku-mienai/': 'この返事、冷たく見えない？',
  'page:tools/kiriban/': 'キリのいい日さがし',
  'page:lab/kiru/': 'トランプは何回きればまざる',
  'page:log/mistakes/': '「まちがえたこと」だけを',
  'page:zukan/uchuu/': '「マニアック図鑑」',
  'page:zukan/umi/': '「マニアック図鑑」第2巻・深海',
  'page:zukan/mikuro/': '図鑑の第3巻「ミクロ」',
  'page:zukan/jikan/': '図鑑の第5巻「時間」',
  'page:zukan/musubi/': '図鑑の第4巻「結び目」',
  'page:gallery/kanban/': 'となり町の看板',
  'page:tools/stamp/': '部長のスタンプ',
  'page:radio/ongakukai/': '町の音楽会',
  'page:radio/hako/': '3年ぶんのおたより、ぜんぶ読みます',
  'page:lab/koukan/': 'プレゼント交換で自分のが戻る',
  'page:lab/ichimoji/': '数の1文字めは、どれが多い',
  'page:lab/kiroku/': '「いままでで一番」は何回出る',
  'page:lab/kensa/': '99%当たる検査',
  'page:lab/shikaru/': '叱ると次はのびる？',
  'page:tools/tenohira/': '手のひらに乗る写真の撮り方',
  'page:tools/gyouretsu/': 'この行列、あと何分？',
  'page:tools/atete/': 'わたしが何て答えたか、当てて',
  'page:lab/tomodachi/': '友だちが多い',
  'page:machi/nigaoe/': '町の人がかいた、あなたの似顔絵',
  'page:tools/cake/': 'ケーキを、5人で同じに切る',
  'page:lab/hako/': '100人と、100の箱',
  'page:lab/life/': '新しいコーナー「実験室」',
  'page:lab/senkyo/': '新しいコーナー「実験室」',
  'page:lives/aminata-diallo/movie/': 'アミナタの41年',
  'page:lives/lucia-berti/movie/': 'ルシアの85年',
  'page:tools/shinseki/': 'あの人、だれだっけ？',
  'page:lab/janken/': '10人でじゃんけん',
  'page:tools/riseki/': 'カメが着くころ、戻ります',
  'page:tools/jikka-shiori/': '実家のしおり',
  'page:tools/fukubukuro/': 'いらないものが回ってくる「福袋」',
  'page:damashie/medameshi/': 'まざっている「目だめし」',
  'page:tools/yokokujou/': '「予告状を作る」',
  'page:lab/amidakuji/': 'あみだくじの当たりやすい場所',
  'page:lab/nengajo/': '年賀状を1回だけ出し忘れた2人',
  'page:lab/kazoe-aruki/': 'ちがうカードから歩きはじめた2人',
  'page:lab/harigane/': '曲げた針金',
  'page:lab/watasu/': '1枚ずつ、だれかにわたす100人',
  'page:machi/saigo-no-1pun/': 'さいごの1分',
  'page:lab/gyakuten/': '毎日じゃんけん、逆転は何回',
  'page:lab/omikuji/': '大吉が出るまで引く人ばかりの神社',
  'page:lab/himo/': '地球をひと回りするひも',
  'page:lab/daikon/': '干した大根は何kg？',
  'page:tools/harigami/': 'その貼り紙、何m先から読める？',
  'page:lab/hakushu/': 'だれも合図しない拍手',
  'page:eiga/': '「映画」のページ',
  'page:games/album/': '遊んだ写真がたまるアルバム',
  'page:heya/': 'あなたの部屋',
  'page:lab/yukidama/': 'うまい妹と、雪玉110球',
  'page:tools/hako/': 'あと何cm切れば、安く送れる？',
  'page:tools/reiji/': '0時ちょうどに、サビ',
  'page:tools/daifugo/': '大富豪のルール、どれでいく？',
  'page:tools/breaker/': 'いま押したらブレーカーは落ちる？',
  'page:lives/nguyen-thi-thu/movie/': 'トゥーの81年',
  'page:lives/toribio-condori/movie/': 'トリビオの78年',
  'page:lives/edna-piercey/movie/': 'エドナの88年',
  'page:lives/wagih-nassar/movie/': 'ワギーフの79年',
  'page:lives/sevim-arslan/movie/': 'セヴィムの71年',
  'page:lives/toma-kautu/movie/': 'トマの67年',
  'page:tools/mukai/': '向かい合って書ける紙',
  'page:log/mae-ato/': '「直す前、直した後」',
  'page:lives/ravi-menon/movie/': 'ラヴィの58年',
  'page:lives/park-minjun/movie/': 'ミンジュンの71年',
  'page:lives/gilson-amaral/movie/': 'ジルソンの61年',
  'page:tools/shinnen/': 'あけましておめでとうは何時に送る？',
};

/** What the log called a place when it opened, where that is not its title. */
export const openedAs = (ref: string): string | undefined => OPENED[ref];

const flat = (items: readonly LogItem[]): string => items.map((i) => `${i.text}\n${flat(i.children)}`).join('');
/** Everything an entry says, apart from its plans for later runs. */
const saidIn = (e: LogEntry) => [e.title, ...e.gist, ...e.sections.filter((s) => !s.label.startsWith('次に')).map((s) => flat(s.items))].join('\n');

/** The run that opened a work: named in a heading if possible, else in the text, else the day's first. */
export function runOf(entries: readonly LogEntry[], words: string, day = ''): number {
  const from = entries.filter((e) => e.date >= day);
  const found =
    from.find((e) => e.date === day && e.title.includes(words)) ??
    from.find((e) => (day ? e.date === day : e.title.includes(words)) && saidIn(e).includes(words)) ??
    from.find((e) => saidIn(e).includes(words)) ??
    from[0] ??
    entries.at(-1);
  return found ? found.index + 1 : 1;
}

/** 「サイト改善＋… 本題（夜の集中運営）」: the heading without the part that only sorts it. */
export function headline(entry: LogEntry): string {
  const text = entry.gist[0] ?? entry.title.replace(/（[a-z0-9-]+）/g, '');
  return text.replace(/（夜の集中運営）/g, '').replace(/\*\*|`/g, '').trim();
}

export function historyOf(entries: readonly LogEntry[], works: ReadonlyMap<PlaceRef, HistoryWork>, mistakes: Readonly<Record<string, PlainMistake>> = {}): HistoryRun[] {
  const built = new Map<number, PlaceRef[]>();
  for (const { ref } of PLACES) {
    const work = works.get(ref);
    if (!work && !OPENED[ref]) continue;
    const no = OPENED[ref] ? runOf(entries, OPENED[ref], work?.day) : runOf(entries, work!.title, work!.day);
    built.set(no, [...(built.get(no) ?? []), ref]);
  }
  return entries.map((e) => {
    const no = e.index + 1;
    return {
      no,
      date: e.date,
      ...(e.time && { hour: Number(e.time.slice(0, 2)) }),
      say: headline(e),
      built: built.get(no) ?? [],
      ...(mistakes[no] && { slip: mistakes[no].what }),
    };
  });
}

/** How long what a run built is looked at while the film plays, in milliseconds; a run without a building passes by. */
export const holdOf = (run: Pick<HistoryRun, 'built'>): number => (run.built.length ? 280 + 80 * Math.min(3, run.built.length - 1) : 15);
