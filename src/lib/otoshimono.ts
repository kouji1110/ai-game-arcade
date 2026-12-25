/**
 * 落とし物: once a day something lies before the houses at the end of every page (TownEdge.astro). Whoever picks it up
 * looks at both its sides, works out which house of the town it belongs to, goes to the page of that work, and hands it
 * over at the end of it. A wrong house knows a little about where it belongs. The next morning a line of thanks is on the
 * home page (rusu.ts). Everything stays in this browser.
 *
 * Nothing here may tell what a work hides: a thing says only what can be read on the work's own card.
 * The numbers people have saved are the ids: add new things at the end, never take one out.
 */
import type { PlaceKind } from './machi';
import type { Row } from './rusu';

export { OTOSHI_KEY } from './storage-keys';

export interface Lost {
  id: string;
  /** What it is, as somebody would say who finds it. */
  name: string;
  /** What one sees on this side and on the other. */
  front: string;
  back: string;
  /** The house it belongs to (a `ref` of machi.ts). */
  owner: string;
  /** What is said at the door, and the letter of the next morning. */
  thanks: string;
  letter: string;
  /** Houses that come close have an answer of their own. */
  near?: Readonly<Record<string, string>>;
}

export const LOST: readonly Lost[] = [
  {
    id: 'kutsushita', name: '大きな赤いくつ下', owner: 'game:santa-no-shitami',
    front: '片方だけ。だれかがはいた跡は、ありません。',
    back: 'クレヨンの字で「ここに入れてね」。',
    thanks: '「それ、まくらもとに置くやつ！　床のブロック、ふまないように入ってきてね」',
    letter: 'くつ下は、まくらもとにもどりました。床は、まだ散らかっています。',
  },
  {
    id: 'teruteru', name: 'てるてるぼうず', owner: 'art:danchi-monohoshi',
    front: 'ぬれています。頭に、せんたくばさみのあとが2つ。',
    back: '背中に、えんぴつで「あした 70%」。天気予報を聞いて、あわてて書いた字です。',
    thanks: '「それがないと、シーツが干せないんです。きのうから、4階じゅうでさがしてました」',
    letter: 'てるてるぼうずを、さおの右はしにもどしました。となりに、シーツが1枚はためいています。',
    near: {
      'game:kousui-kakuritsu': '「70%と言ったのは、うちです。でも、つるした人は、うちにはいませんよ。せんたくばさみなんて、使わないので」',
      'page:radio/': '「天気を言う人なら、山の小屋です。つるした人は……ベランダのある所じゃないかなあ」',
    },
  },
  {
    id: 'poi', name: '紙をはった、まるいわく', owner: 'art:koori-no-shita',
    front: 'うすい紙のまん中に、穴。わくのふちに、氷がついています。',
    back: 'すかして見ると、穴は、尾びれのある形です。金魚にしては、ひげがあります。',
    thanks: '「ああ、ゆうべ、これで鯉をすくおうとした人がいたよ。氷をわって、まじめな顔でね」',
    letter: 'やぶれた紙は、池のそばの木にかけました。鯉は、まだだれにも、すくわれていません。',
    near: { 'game:poi-ichimai': '「うちで売ったやつだね。でも、使ったのは、うちの水そうじゃない。うちの水は、こおってないよ」' },
  },
  {
    id: 'mokuhen', name: '木のかたまり', owner: 'game:hinata-neko',
    front: 'こちらから見ると、耳が2つ。片がわだけ、日に焼けています。',
    back: '横へまわすと、尾びれ。小さな歯のあとが、たくさん付いています。',
    thanks: 'だれも、起きません。1ぴきが、目をつぶったまま、木を前足でひきよせて、その上にあごをのせました。',
    letter: '木のかたまりは、あさ9時には、まん中のねこが、おひるには、右はしのねこが使っています。',
    near: { 'game:mae-neko-yoko-sakana': '「けずったのは、うちだよ。でも、もう売れたんだ。お代は、魚で3びき。昼間は、あたたかい所で寝ているお客さんだよ」' },
  },
  {
    id: 'hari', name: '人の背たけほどある、時計の針', owner: 'art:ekimae-machiawase',
    front: '鉄でできた、長いほうの針。雪がついています。',
    back: '紙がむすんであります。「3分すすめて付けること」。',
    thanks: '待ち合わせの人たちが、みんなで持ちあげてくれました。その影だけが、バンザイをしています。',
    letter: '針は、もとの所にもどりました。もちろん、3分すすめて。',
    near: {
      'uso:tokei': '「うちで直すには、大きすぎるね。外に立っている時計の針だよ」',
      'story:sanpun-dake-rainen': '「うちのホームが三分早いのは、その針のせいです。持ち主は、駅を出てすぐの所に立っています」',
    },
  },
  {
    id: 'keito', name: '毛糸の玉', owner: 'art:hodoite-amu',
    front: '黄色い毛糸。糸のはしが、どこまでも道にのびています。',
    back: '糸をたどったら、あなたのセーターのそででした。',
    thanks: '「あらあら。そでが、ひじまでなくなってる。ほどいたぶんは、ちがう柄で編みなおしますね」',
    letter: 'セーターのそでが、編みあがりました。たのんでいない、さかなの柄です。',
  },
  {
    id: 'geta', name: '木の、平たいかぎ', owner: 'game:gesokuban',
    front: '「七」と焼き印。だれかの靴が、箱から出られません。',
    back: '石けんのにおいがします。湯気で、少しふくらんでいます。',
    thanks: '「七番！　はだしで待ってるお客さんがいるんです。すぐ返してきます」',
    letter: '七番のお客さんは、はだしのまま、牛乳を2本飲んで待っていました。',
    near: { 'game:sekken-suberi': '「ここは、はだかの人しかいないよ。靴のことなら、入口の人に」' },
  },
  {
    id: 'coaster', name: 'コーヒーの輪がついた、まるい紙', owner: 'art:madogawa-no-seki',
    front: '小さく「窓側・12A」。',
    back: '「当店は、もう飛びません。ベルトは、お好みで」。',
    thanks: '「おそれいります。12Aのお客さまは、町の明かりを見たまま、朝までいらっしゃいました」',
    letter: '12Aの席に、あなたの名前のない予約席のカードを立てました。いつでもどうぞ。',
    near: { 'art:asa-no-mizu': '「うちも喫茶店だけど、窓の外は海だよ。それは、坂の下の、つばさのある店のだね」' },
  },
  {
    id: 'hyoshigi', name: '四角い、かたい木の棒', owner: 'page:kodomo/',
    front: '片方だけ。ひもが、ちょう結びです。',
    back: '欠けた角に、ばんそうこう。小さい手で、何回もにぎったあとがあります。',
    thanks: '「あった！　これ、かりてたんだ。カチカチって、おひるねのじかんに、ならすの」',
    letter: '拍子木がそろいました。おひるねの時間に、だれも、ねむれなくなりました。',
    near: { 'game:yomawari': '「うちのだけど、いまは貸してあるんだ。まねして回りたいっていう、背の低い人たちにね」' },
  },
  {
    id: 'nasu', name: 'スーパーのレシート', owner: 'story:tantou-fujiwara',
    front: '「なす 33本」。',
    back: '買った人の字で「41点」。',
    thanks: '「……33本。おあずかりします。すぐに、確認いたします」',
    letter: 'きのうのお客さまへ。なすは、3本でした。',
    near: { 'game:otsuri': '「うちはパン屋です。なすのパンも、33本は焼きません」' },
  },
  {
    id: 'fusen', name: '3行だけのメモ', owner: 'game:hikitsugi-memo',
    front: '「3時に電話。相手は、知っている人。わたしは、忘れている」',
    back: '「これを書いたのは、あなたです。覚えていないと思うけど」',
    thanks: '「これを書いたのは、わたしです。覚えていませんけど、字がわたしです。ありがとう」',
    letter: '3時の電話に、間に合いました。きのう、だれがメモをとどけてくれたかは、書きわすれました。',
    near: {
      'page:log/': '「となりの部屋です。いま起きた人が、それをさがしています」',
      'game:tojinaide': '「わたしが覚えていられるのは、3つだけ。3行も書けるなら、川の小屋の人です」',
    },
  },
  {
    id: 'ohajiki', name: '平たいガラスの玉', owner: 'game:engawa-ohajiki',
    front: 'まん中に、青いすじ。日なたの板のにおいがします。',
    back: 'すかして見ると、カメがさかさまに見えます。',
    thanks: '「それ、おばあちゃんに取られたやつ！　もう1回、線を引くところからやろう」',
    letter: 'ガラスの玉は、また、おばあちゃんに取られました。',
  },
  {
    id: 'shippo', name: '長い紙のしっぽ', owner: 'game:takoage',
    front: '細い竹と、糸が少し。空から落ちてきました。',
    back: '墨で「もへじ」。前の字は、ちぎれています。',
    thanks: '「『へのへの』は、まだ飛んでるんだ。つなげたら、やっと顔になる」',
    letter: '顔がそろいました。いま、田んぼの上で、こちらを見ています。',
    near: { 'game:fukuwarai': '「顔を作る家だけど、うちは、紙を飛ばさないよ」' },
  },
  {
    id: 'gohyakuen', name: '五百円玉', owner: 'story:negiri-jizo',
    front: 'にぎっていた手のあたたかさが、まだ少し残っています。',
    back: '紙がはってあります。「お礼なんだから、ぜんぶわたすこと」。',
    thanks: 'だれも、返事をしません。六人とも、だまって前を見ています。いちばん右の人の手のひらが、上を向いていました。',
    letter: '六地蔵の前に、五百円玉が置いてありました。となりに、おつりも置いてありました。',
    near: { 'game:otsuri': '「うちのおつりは、ぴったりのはずです。お礼なら、峠のほうに、受けとる人が六人いますよ」' },
  },
  {
    id: 'jishaku', name: '方位磁石', owner: 'art:mumeito-sokuryozu',
    front: 'ガラスに、しおがついています。針が、ずっと回っています。',
    back: '「海図にない島で使うこと。帰ってきたら、合わせなおすこと」。',
    thanks: '「これで帰れます。いや、島へです。家へは、磁石がなくても帰れるので」',
    letter: '隊は、また島へ出ました。地図には、あなたの知らない岬が1つふえています。',
    near: { 'game:ichiman-nen': '「うちの船は、いつも同じ島へ行くから、磁石はいらないんだ。測っている船の人のだよ」' },
  },
  {
    id: 'kutsu', name: '小さい子の、右のくつ', owner: 'game:futon-made',
    front: '赤い、面ファスナーのくつ。ぬいだときのまま、口があいています。',
    back: '底が、まっさらです。雪の道に落ちていたのに、歩いたあとがありません。',
    thanks: '「あ、それ、だっこで帰った子の。車からふとんまで、1歩も歩いてないんです」',
    letter: '右のくつは、玄関にもどりました。左は、もう片方の手に、にぎったまま寝ていました。',
    near: { 'game:gesokuban': '「うちであずかるのは、歩いて来た人のくつだけです。それは、だれかに運ばれて帰った子のですね」' },
  },
  {
    id: 'katsuji', name: '小さな鉛の四角', owner: 'game:ki-no-tonari',
    front: 'さきに「人」という字が、うらがえしに彫ってあります。',
    back: '横に、若葉が1枚はさまっています。鉛から、芽が出ているようにも見えます。',
    thanks: '「おかえり。木のそばに、あなたの場所をあけてあります。ゆっくり、休んでいきなさい」',
    letter: '「人」は、木によりかかりました。いまは、「休」と読みます。',
    near: {
      'game:ichijiya': '「うちの品は、ひらがなだけだよ。漢字なら、木のはえた所へ行きな」',
      'game:mannaka-no-ji': '「まんなかに入る字を、さがしている所ですが、うちの字からは、葉っぱは出ません」',
    },
  },
  {
    id: 'spoon', name: '小さなスプーン', owner: 'game:tabeta-no-wa',
    front: '先に、黄色くてやわらかい物が、ほんの少し。',
    back: '柄に、紙がまいてあります。「これは、だれのでもありません」。',
    thanks: '「知りません。見たこともないです。……どこにありました？　だれか、見てました？」',
    letter: 'スプーンは、いつのまにか、引き出しの中にもどっていました。だれが入れたのかは、だれも言いません。',
    near: { 'game:kitta-hito': '「うちはケーキだから、フォークです。それに、うちの人は、食べたら食べたと言いますよ」' },
  },
  {
    id: 'saikoro', name: '木のサイコロ', owner: 'game:imouto-sugoroku',
    front: '角が、まるくなっています。何年も、同じ家で転がされたようです。',
    back: '6の目に、ばんそうこうがはってあります。大人のしわざです。',
    thanks: '「しーっ。まだ寝てるから。それで勝たせようとしたんだけど、もっといい方法にしたんだ」',
    letter: '元日の朝いちばんに、妹が、ばんそうこうを見つけました。いまは、妹のひざにはってあります。',
  },
  {
    id: 'kaisuuken', name: 'バスの回数券', owner: 'art:shiranai-teiryujo',
    front: '11枚つづりの、さいごの1枚。日付の所は、まだ白いままです。',
    back: '「つぎの便まで、あと4時間10分。おかけになって、お待ちください」。',
    thanks: '「まだ、4時間あります。その1枚があると分かれば、待つのは平気です」',
    letter: 'バスは、時刻どおりに来ました。乗ったのは、ひとりと、ねこ1ぴきです。',
  },
  {
    id: 'kame-kutsu', name: '小さな毛糸の靴下', owner: 'game:kono-ashi',
    front: '手で編んだ靴下が、片方だけ。つま先に、かれた葉っぱと土が付いています。',
    back: 'うらに、しつけ糸で「春まで」。足首に、つめのあとが3すじ。とても、のんびりした引っかきかたです。',
    thanks: '「あら、それ、カメの。冬のあいだ、ずっと履いていたの。ぬげたってことは、起きたのね」',
    letter: 'カメは、起きていませんでした。もう片方は、まだ履いて寝ています。',
    near: {
      'game:santa-no-shitami': '「つるす靴下にしては、小さすぎるのう。中に、土も入っとる」',
      'game:futon-made': '「うちの子は、寝るとき、はだしです。それに、つめは、きのう切りました」',
      'game:hiza-neko': '「うちのねこに履かせようとしたら、引っかかれました。それは、もっと、のんびりした足です」',
    },
  },
  {
    id: 'enpitsu', name: '短いえんぴつ', owner: 'story:tate-wa-otto',
    front: '両はしが、けずってあります。片方は細く、片方はまるい。2人で使っているようです。',
    back: '横に、小さな傷がならんでいます。白、黒、白、白、黒。さいごの傷だけ、新しい。',
    thanks: '「両方からけずるから、いつも、まん中で手がぶつかるんです。……ああ、よかった」',
    letter: 'えんぴつは、机のまん中にもどりました。どちらの手からも、同じだけ遠い所です。',
    near: {
      'story:tameshigaki': '「うちのは、新しいのばかりです。こんなに短くなるまで使う人の物でしょう」',
      'game:kairanban': '「うちの線は、消さずに1本でひきます。白と黒を数えるのは、別の家ですね」',
    },
  },
  {
    id: 'rimokon', name: 'テレビのリモコン', owner: 'game:hiza-neko',
    front: '長い糸が、結んであります。だれかが、遠くから引っぱったようです。音を小さくするボタンだけ、字が消えています。',
    back: '電池のふたに、黒い毛が、いっぱいはさまっています。長い毛と、短い毛。どちらも、やわらかい。',
    thanks: '「しーっ。……助かりました。動けないので、ひざの横に置いてください。そっと」',
    letter: 'リモコンは、手のとどく所にもどりました。いまは、ねこの下にあります。',
    near: {
      'game:kotatsu-kara': '「うちは、糸なんか使わないよ。だれかが取りに行くまで、みんなで待つんだ」',
      'game:hinata-neko': '「うちのねこは、テレビを見ません。毛も、黒いのは1ぴきだけです」',
    },
  },
  {
    id: 'teiki', name: '定期券', owner: 'game:oriru-eki',
    front: 'ビニールの入れ物に入った、うすい券。名前の所は、指でこすれて、もう読めません。',
    back: '「となり町から中央まで」。まるめた手の形に、曲がっています。毎朝、輪っかといっしょに、にぎっていたようです。',
    thanks: '「あ、中央まで行く人の。わたしが渡しておきます。名前？　知りません。顔は、分かります」',
    letter: 'つぎの朝、定期券は、持ち主の手にもどりました。渡した人も、名前は聞かれませんでした。',
    near: {
      'art:shiranai-teiryujo': '「バスの券では、ありませんね。バスは、中央まで行きません」',
      'game:daiya': '「うちは、線を引いて時刻を決めるだけです。乗っている人の顔までは、分かりません」',
    },
  },
  {
    id: 'gunte', name: '白い手ぶくろ', owner: 'game:mochi-wo-kaesu',
    front: '布の手ぶくろ。白い粉がついています。指先だけ、まだしめっていて、あたたかい。',
    back: '手の甲に、大きなまるいあと。まにあわなかったようです。',
    thanks: '「ああ、それ、うちの。……大じょうぶ、手は、はいってなかったから」',
    letter: '手ぶくろは、うすの横で、かわいています。まるいあとは、2つにふえました。',
    near: { 'game:kitta-hito': '「うちの粉は、小麦粉。これは、もち米のにおいがするよ。それに、うちには、そんなに大きなものは、落ちてきません」' },
  },
  {
    id: 'kamibukuro', name: '油のしみた紙ぶくろ', owner: 'story:maiku-haittemasu',
    front: '中は、からっぽ。コロッケのにおいだけ、のこっています。',
    back: 'えんぴつで「2こ。お代は、いりません。ぜんぶ、聞こえたので」。',
    thanks: '「あっ。……あの、これ、どこまで聞こえてました？」',
    letter: '紙ぶくろは、机のひきだしにしまわれました。それから、だれも、机のそばで食べものの話をしません。',
    near: { 'game:tabeta-no-wa': '「食べたものの話は、うちでは、しないことになっています。……コロッケは、本当に、わたしじゃないです」' },
  },
  {
    id: 'nefuda', name: '値段の紙がついた、かぎ', owner: 'game:uri-nokori',
    front: '金色のかぎ。糸で、小さな紙がむすんであります。「40円」。',
    back: '紙のうらに、線で消した字。「300円」「150円」「80円」。いちばん下に「だれか、開くものを知りませんか」。',
    thanks: '「おかえり。10年、売れてないんです。ためしに持って帰った人が、また落としたんですね」',
    letter: 'かぎは、棚にもどりました。紙には「30円」と書いてあります。',
    near: { 'page:tools/kagi/': '「しめたかどうかなら、うちで思い出せます。でも、開くものがないかぎは、しめたこともないんじゃないかな」' },
  },
  {
    id: 'kitte', name: 'はがれた切手', owner: 'art:nakunatta-kuni',
    front: '赤い切手が1枚。もとの数字を線で消して、上に「200」と、大きく押してあります。',
    back: 'のりのあとと、えんぴつの字。「使えません。国がないので」。',
    thanks: '「ああ、これこれ。200といっても、パンは買えませんよ。その国でも、買えなかったんですから」',
    letter: '切手は、12枚の列にもどりました。となりの切手には「20000」と押してあります。',
    near: {
      'page:tools/tsumetaku-mienai/': '「うちは郵便局ですが、これでは出せません。その国、もう、どの地図にもないんです」',
      'page:tools/aruku-nenga/': '「うちのは歩いて行くから、切手は、はらないの。足は、いるけどね」',
    },
  },
];

/* ---------- what the browser keeps ---------- */

export interface Pocket {
  /** The thing being carried. */
  have?: string;
  /** The houses asked about it. */
  tried: string[];
  /** What was said at the last wrong door: one looks at the map with it. */
  said?: string;
  /** Things handed over, and the day (Japan) on which it was. */
  done: Record<string, string>;
}
export const lostOf = (id: string | undefined): Lost | undefined => LOST.find((l) => l.id === id);

export function parsePocket(raw: string | null | undefined): Pocket {
  try {
    const p = JSON.parse(raw ?? '') as Partial<Record<keyof Pocket, unknown>> | null;
    if (!p || typeof p !== 'object') return { tried: [], done: {} };
    const have = typeof p.have === 'string' && lostOf(p.have) ? p.have : undefined;
    const tried = have && Array.isArray(p.tried) ? p.tried.filter((t): t is string => typeof t === 'string') : [];
    const done = Object.fromEntries(Object.entries(p.done ?? {}).filter(([id, day]) => lostOf(id) && typeof day === 'string'));
    const said = have && typeof p.said === 'string' ? p.said.slice(0, 120) : undefined;
    return { ...(have && { have }), tried, ...(said && { said }), done: done as Record<string, string> };
  } catch {
    return { tried: [], done: {} };
  }
}

const DAY = 86_400_000;
/** Whole days of Japan since 1970. */
const dayNumber = (ms: number) => Math.floor((ms + 9 * 3600_000) / DAY);
export const dayOf = (ms: number): string => new Date(dayNumber(ms) * DAY).toISOString().slice(0, 10);
const FIRST = Date.parse('2026-12-24') / DAY;

/** What lies on the street today: nothing while something is carried, one a day, and never a thing already handed over. */
export function lyingToday(pocket: Pocket, now: number): Lost | undefined {
  if (pocket.have || Object.values(pocket.done).includes(dayOf(now))) return undefined;
  const n = LOST.length;
  const from = (((dayNumber(now) - FIRST) % n) + n) % n;
  return [...LOST.slice(from), ...LOST.slice(0, from)].find((l) => !pocket.done[l.id]);
}

export interface House {
  ref: string;
  spot: string;
  district: string;
  kind: PlaceKind;
}
const WORD: Record<PlaceKind, string> = { 遊ぶ: '遊べる家', 読む: '読むものがある家', 見る: '見るものがある家', 使う: '道具のある家' };
/**
 * What a house says that is not the owner's. Each one knows more than the last: the street, then what sort of house,
 * then which one it is.
 */
export function wrongDoor(item: Lost, owner: House, tried: number): string {
  const own = item.name;
  if (tried <= 1) return `「${own}？　うちのじゃないなあ。${owner.district}で、さがしている人を見ましたよ」`;
  if (tried === 2) return `「うちのではないです。${owner.district}の、${WORD[owner.kind]}だと思いますよ」`;
  return `「ああ、それなら知っています。${owner.district}の『${owner.spot}』ですよ」`;
}

export interface Answer {
  pocket: Pocket;
  words: string;
  right: boolean;
}
/** Knocks at the house `here` with what is carried. */
export function handOver(pocket: Pocket, here: Pick<House, 'ref'>, owner: House, now: number): Answer | undefined {
  const item = lostOf(pocket.have);
  if (!item) return undefined;
  if (here.ref === item.owner) return { pocket: { tried: [], done: { ...pocket.done, [item.id]: dayOf(now) } }, words: item.thanks, right: true };
  const tried = pocket.tried.includes(here.ref) ? pocket.tried : [...pocket.tried, here.ref];
  const words = item.near?.[here.ref] ?? wrongDoor(item, owner, tried.length);
  return { pocket: { ...pocket, tried, said: words }, words, right: false };
}

/** What sort of house stands there, for places that do not say it themselves. */
export const kindOfRef = (ref: string, kind?: PlaceKind): PlaceKind => kind ?? (ref.startsWith('game:') ? '遊ぶ' : ref.startsWith('art:') ? '見る' : '読む');

/* ---------- 「おかえりなさい」 ---------- */

/** A line of thanks on the morning after, once; or else the thing still in the pocket. */
export function lostRow(raw: string | null | undefined, now: number, told: readonly string[]): (Row & { item: string; ref?: string }) | undefined {
  const pocket = parsePocket(raw);
  const today = dayOf(now);
  const given = LOST.find((l) => (pocket.done[l.id] ?? today) < today && !told.includes(`lost:${l.id}`));
  if (given) return { about: 'lost', kind: '落とし物の持ち主から', line: given.letter, more: `あなたがとどけた、${given.name}`, told: `lost:${given.id}`, item: given.id, ref: given.owner };
  const have = lostOf(pocket.have);
  if (have) return { about: 'lost', kind: '持っている落とし物', line: `${have.name}の持ち主を、さがしています`, more: have.front, item: have.id };
  return undefined;
}
