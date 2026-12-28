/**
 * 立ち読み at the top of /stories/ (StoryStand.astro): one book at a time, as large as the window, with words out of its
 * first pages. The words are the story's own, letter for letter (tests/openings.test.ts finds them near its beginning),
 * short enough for eight upright lines on a phone, and stop where one wants the next sentence.
 */
import { phrasesOf } from './phrase-break';

export interface Opening {
  /** The story, or the first episode of a serial. */
  id: string;
  /** Paragraphs. A story without words says what its first picture shows. */
  lines: readonly string[];
  /** The colour of the cover's ground: the whole window takes it. */
  ground: string;
}

/** In the order in which the days take them. A new story goes at the end. */
export const OPENINGS: readonly Opening[] = [
  { id: 'otsuresama', ground: '#a51d2f', lines: ['迷子の放送では名前を言わない。', '言うのは服の色と、待っている場所だけだ。', '合っていたら渡す。最初の日にそう習った。'] },
  { id: 'douzo-goyukkuri', ground: '#17473a', lines: ['沢田には決まりが三つある。', '犬のいる家には入らない。', '子どもの靴のある家には入らない。', '一時間より長くはいない。'] },
  { id: 'sanpun-dake-rainen', ground: '#1e2a5a', lines: ['「大みそかの夜は三分だけ駅が来年になる」', '引きつぎの日に駅長がそう言った。'] },
  { id: 'mikan-ga-hitotsu', ground: '#2a1e12', lines: ['うちの寺の除夜の鐘には数える係がいる。', '正しくはいた。ばあちゃんだった。'] },
  { id: 'kawari-ni-ayamarimasu-01', ground: '#ea4e2a', lines: ['謝罪は四十五度で三秒。', 'これより浅いと軽く見え、これより長いと芝居に見える。'] },
  { id: 'matsutake-no-basho', ground: '#e8e0cf', lines: ['通夜の客が帰ると、残った七人はだれも仏の話をしなくなった。', '「鉄男さんはあれを言っていかんかったかね」'] },
  { id: 'juunikai-kara', ground: '#f6d212', lines: ['「さて」と言ったら、部屋にひびいた。', '家具のない部屋はこんなに広い。', '今夜は知らない天井の下でねむる。'] },
  { id: 'hoshi-hitotsu', ground: '#2444d4', lines: ['すずき歯科　★☆☆☆☆', '痛くないと聞いて行った。本当に痛くなかった。ちゃんとやったのか、不安になる。'] },
  { id: 'kanpai-no-mae-ni-sanpun', ground: '#72121e', lines: ['わたしの仕事は人が人前で話す三分間を前の晩に書いておくことだ。'] },
  { id: 'yomu-tabi-ni-ichigyou', ground: '#6238ad', lines: ['妻はインコに話しかける。', '息子の声で返事がくる。', '一日じゅう、話しかけている。', 'わたしには話しかけない。'] },
  { id: 'kaitai-mae-no-chouritsu', ground: '#eadec6', lines: ['「いえ、運ばないんです。家と一緒に壊してもらうことになってて」', '「その前に一度、調律をお願いできませんか」'] },
  { id: 'jimaku-wa-jidou', ground: '#121212', lines: ['この字幕は機械が音から作りました。', 'まちがいがあります。'] },
  { id: 'hyakunijuu-made', ground: '#127e7e', lines: ['これは残せますよ、と言った。', 'ただし、わたしの車に積むなら百二十センチまで。', 'どこを残すか、来週までに決めておいてください。'] },
  { id: 'shuuten-no-wasuremono-01', ground: '#121e4e', lines: ['「でもね塚越さん、忘れものには、忘れた人の一日がくっついてくるんだよ」'] },
  { id: 'tonari-no-wifi', ground: '#1e4ea2', lines: ['まわりのWi-Fiの名前と電波の強さを毎日書きとめています。', '名前が変わった日だけをならべます。'] },
  { id: 'keshita-kadouka', ground: '#15161b', lines: ['「母の部屋なんです」と電話の女は言った。', 'たぶん、と言う人は、だいたい半分しか持っていない。'] },
  { id: 'negiri-jizo', ground: '#77736c', lines: ['安いものをもっと安く買う。これもまあ分かる。', 'ところが中には、ただのものを値切る人がおりまして。'] },
  { id: 'fuzaihyou-no-ura', ground: '#f7c9d0', lines: ['十二月の荷物は、箱の大きさより重さで覚える。'] },
  { id: 'nijuuyojikan-eigyou', ground: '#96deea', lines: ['大江トシ子が店の裏口の鍵をあけるのは、毎晩二時ちょうどだった。', '二時はこの店がいちばん空く時間だった。'] },
  { id: 'teiin-9mei', ground: '#1e4e42', lines: ['文字は一つもありません。', 'エレベーターを上から見た、絵だけの話です。'] },
  { id: 'goban-wo-tobashite', ground: '#efe7da', lines: ['各家は読んだしるしにハンコを押し、余白に一言書いてもかまわないことになっています。'] },
  { id: 'yoku-aru-goshitsumon', ground: '#badeea', lines: ['はなしポットで何ができますか。', 'ポットの頭のボタンを押してから話しかけると、ポットがお返事をします。'] },
  { id: 'tantou-fujiwara', ground: '#e3e283', lines: ['この12枚は、クッキーの空きかんに入っていた。'] },
  { id: 'saisho-no-hakushu', ground: '#7a8c5b', lines: ['拍手には最初の一人がいる。', '私はそれで食べている。', '食べている、は言いすぎだった。', '一回四千円で、月に三回か四回。'] },
  { id: 'mokutekichi', ground: '#ee8468', lines: ['中古で買った軽のカーナビは', '前の持ち主の設定のままだった。'] },
  { id: 'tameshigaki', ground: '#cbbcf4', lines: ['1人で3行書いている人がいます', 'すみません。右手の練習です'] },
  { id: 'tabakoya-no-kado', ground: '#bfe0cf', lines: ['「道なら、言えますよ」と、その人は言った。', '「毎日、帰ってきた道ですから。駅からで、いいですか」'] },
  { id: 'san-jikan-oki', ground: '#e4ebee', lines: ['約束の三時間です。生きています。', '橋をわたったので、もう家は見えません。'] },
  { id: 'kikoeru-eiga', ground: '#d4501c', lines: ['夕暮れの台所。流しの前に男のさびしげな背中。', '男は水を出し、たったひとりで、まな板を洗いはじめる。'] },
  { id: 'tate-wa-otto', ground: '#c3c787', lines: ['作っているのは、ひと組の夫婦です。', 'タテのカギは夫が、ヨコのカギは妻が書きます。'] },
  { id: 'rokujou-wo-hanbun', ground: '#17594f', lines: ['台所の窓を大きく。', '道が見えるように。'] },
  { id: 'chouji-no-naoshi', ground: '#8fa3a0', lines: ['「まだ死なないだろう」', '「だから頼んでるんだ。死んでからじゃ直せない」'] },
  { id: 'maiku-haittemasu', ground: '#e23d74', lines: ['はい、おつかれさん。切った？', '切りました。……赤いランプ、ついてますけど。'] },
  { id: 'oshiire-manin', ground: '#ff7a1f', lines: ['ぼくは中に入って、ふすまをしめた。', 'すきまの明かりが一本。あとはまっ暗。広い。勝った、と思った。'] },
  { id: 'kojin-no-kansou', ground: '#dc1428', lines: ['売上ナンバーワン！', '当社のまくらのなかで、1位です。当社のまくらは、1種類です。'] },
  { id: 'yowabi-de-suenagaku', ground: '#17b0ae', lines: ['大場さんはベルモラ語が読める。ベルモラの料理の本を三十年、読んできたからだ。', 'ほかの本は読んだことがない。'] },
  { id: 'maigo-gojuunisai', ground: '#cfe3ee', lines: ['紺色の背広、しま模様のネクタイをお召しになった、ほりたけんじくん。五十二歳のお子さまが', 'おれはエスカレーターに乗らなかった。'] },
  { id: 'zenkai-no-gijiroku', ground: '#6a2348', lines: ['会長より「まんじゅうの数は議事録に要るのか」との質問。', '書記より「見たので書きました」との答え。'] },
  { id: 'reizouko-no-kokkyou', ground: '#ff8fab', lines: ['2人で使っている冷蔵庫のまん中に、', '黄色いテープが1本。'] },
  { id: 'koko-wa-watashi', ground: '#3c8f3a', lines: ['会計はかわりばんこに払う。', 'はじめは高木が払う。年上だから。', '小野寺は第2条に文句を言わない。'] },
  { id: 'nanakai-de', ground: '#9fb6f2', lines: ['エレベーターには二人しか乗っていなかった。', 'ぼくが扉の前にいて、もう一人が奥にいた。'] },
  { id: 'jaane-kara-saki', ground: '#63c7a4', lines: ['母「じゃあね。体に気をつけてね」', 'まさる「うん、じゃあね」'] },
  { id: 'ii-soubetsukai', ground: '#c8901c', lines: ['送別会でいちばん大事なのは料理ではありません。', '花束を渡す人です。'] },
  { id: 'ashi-ga-ugokanai', ground: '#74442f', lines: ['段ボールのうしろで音がしました。', '段ボールが動かないので、そこは掃除していません。'] },
  { id: 'oishikatta-desu', ground: '#ffcf9f', lines: ['室井さんは金曜の夜に来る。', '七時を少しすぎるとチャイムが鳴る。', '「作りすぎたんで」'] },
  { id: 'kido-san-no-seki', ground: '#2f4fb8', lines: ['じゃあ1人足します。営業に木戸さんという人がいます。', '仲がいいの？', 'エレベーターで会う。'] },
  { id: 'shogatsu-ni-itte', ground: '#0f3d4c', lines: ['きのうの大みそか、航が父と将棋を10番さして10番負けた。', '盤をひっくり返して泣いた。', '歩が1枚、冷蔵庫の下に入った。'] },
  { id: 'furigana-wa-boku', ground: '#b9d532', lines: ['「持参」は、持ってくることです。お餅は関係ありません。', 'ふりがながあると、人は漢字よりふりがなを信じます。'] },
  { id: 'tokuni-nashi', ground: '#4f6b86', lines: ['桜が ちりました。それも「とくになし」だそうです。', '急須が 見あたりません。'] },
  { id: 'watashimashita-yo', ground: '#40332d', lines: ['「すみません、合宿のお金って、もうもらってましたっけ」', '渡しましたよ、とおれは言った。'] },
  { id: 'haha-chigau-hito', ground: '#2b1b52', lines: ['急ぎのときは二回続けて鳴らして、と私は頼んだ。', '分かった、と母は言って、次の日に一回だけ鳴らした。'] },
  { id: 'shimarimasen', ground: '#2f7fc4', lines: ['忘年会の終わりに社長が立って、「それでは一本締めで」と言った。', '時計は八時五十五分だった。'] },
  { id: 'tokuni-nashi-2', ground: '#33594c', lines: ['ゆず湯。ゆずは2個', '3個です。1個は 夫が せなかで つぶしました。'] },
  { id: 'tonari-no-shinseki', ground: '#f3e7d0', lines: ['松のかざりはどの家にもあった。', '「よく来たねえ、寒かったでしょう。上がって上がって」'] },
  { id: 'kamisama-wa-ue-kara', ground: '#7fb8b0', lines: ['これより下の絵馬は、めくらないでください。', '神さまが、思い出します。'] },
];

/**
 * まず読むなら、この3本: they stand in front of the day's book until this browser has read them (review of 2026-12-28: 「当たりが量に
 * 埋もれている」). Chosen by what readers who knew nothing gave them, three moods, none longer than five minutes. `why` says the
 * odd situation, at most 30 letters, and never the ending.
 */
export const FIRST_READS = [
  { id: 'tokuni-nashi', why: '夫婦の血圧手帳。かくしごとをすると、数字が上がる。' },
  // 初詣の前後だけ: そのあとは「個人の感想です」（kojin-no-kansou）にもどす。
  { id: 'kamisama-wa-ue-kara', why: 'めくるなと書いてある絵馬の束。上からめくると、わけが分かる。' },
  { id: 'nanakai-de', why: 'エレベーターを降りたら、知らない人たちに拍手された。' },
] as const;
/** The books in the order they stand: the first reads still unread, then today's and the days after it. */
export function standOrder(ymd: string, read: readonly string[] = []): string[] {
  const at = openingOf(ymd);
  const first = FIRST_READS.map((f) => f.id as string).filter((id) => !read.includes(id));
  return [...first, ...[...OPENINGS.slice(at), ...OPENINGS.slice(0, at)].map((o) => o.id).filter((id) => !first.includes(id))];
}

/** 2026-12-24 opens on the first; after the last it begins again. */
const FIRST_DAY = Date.UTC(2026, 11, 24);
export function openingOf(ymd: string, n = OPENINGS.length): number {
  const days = Math.round((Date.parse(`${ymd}T00:00:00Z`) - FIRST_DAY) / 86_400_000);
  return ((days % n) + n) % n;
}

/** White or black letters: whichever stands out more on the ground (WCAG contrast). */
export function inkOn(ground: string): 'light' | 'dark' {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const v = Number.parseInt(ground.slice(i, i + 2), 16) / 255;
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  const l = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return 1.05 / (l + 0.05) >= (l + 0.05) / 0.053 ? 'light' : 'dark';
}

/** Letters that take a place of their own in a column. */
const weight = (piece: string) => piece.replace(/[\s、。，．！？!?「」『』（）…]/g, '').length;
/**
 * A line in the pieces that stay in one column. Upright columns are short, so a piece of one or two letters
 * (「いる。」「た。」) would stand alone in one: it goes with its neighbour while the two are at most eleven letters.
 */
export function columnPieces(line: string): string[] {
  const out: string[] = [];
  for (const piece of phrasesOf(line)) {
    const before = out.at(-1);
    const small = weight(piece) <= 2 || (before !== undefined && weight(before) <= 2);
    if (before !== undefined && ((small && before.length + piece.length <= 11) || /-$|[★☆]$/.test(before) && /^[\w★☆]/.test(piece))) out[out.length - 1] = before + piece;
    else out.push(piece);
  }
  return out.flatMap(halves);
}
/** A piece longer than a column (11 letters) would lose its last letter or its 」 to the next one: it turns after が, を, は or に, or before こと, nearest its middle. */
function halves(piece: string): string[] {
  if (piece.length <= 11) return [piece];
  const turns = [...piece].flatMap((c, i) => (('がをはに'.includes(c) || piece.startsWith('こと', i + 1)) && i >= 2 && i + 1 <= 11 && piece.length - i - 1 >= 3 && piece.length - i - 1 <= 11 ? [i + 1] : []));
  const at = turns.toSorted((a, b) => Math.abs(a - piece.length / 2) - Math.abs(b - piece.length / 2))[0];
  return at ? [piece.slice(0, at), piece.slice(at)] : [piece];
}
