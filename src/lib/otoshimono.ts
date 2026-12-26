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
    front: '片方だけ。だれかがはいた跡はありません。',
    back: 'クレヨンの字で「ここに入れてね」。',
    thanks: '「それ、まくらもとに置くやつ！　床のブロック、ふまないように入ってきてね」',
    letter: 'くつ下はまくらもとにもどりました。床はまだ散らかっています。',
  },
  {
    id: 'teruteru', name: 'てるてるぼうず', owner: 'art:danchi-monohoshi',
    front: 'ぬれています。頭にせんたくばさみのあとが2つ。',
    back: '背中に、えんぴつで「あした 70%」。天気予報を聞いて、あわてて書いた字です。',
    thanks: '「それがないと、シーツが干せないんです。きのうから、4階じゅうでさがしてました」',
    letter: 'てるてるぼうずをさおの右はしにもどしました。となりにシーツが1枚はためいています。',
    near: {
      'game:kousui-kakuritsu': '「70%と言ったのは、うちです。でも、つるした人は、うちにはいませんよ。せんたくばさみなんて、使わないので」',
      'page:radio/': '「天気を言う人なら、山の小屋です。つるした人は……ベランダのある所じゃないかなあ」',
    },
  },
  {
    id: 'poi', name: '金魚すくいの、やぶれた紙', owner: 'art:koori-no-shita',
    front: 'うすい紙のまん中に穴。わくのふちに氷がついています。',
    back: 'すかして見ると、穴は尾びれのある形です。金魚にしては、ひげがあります。',
    thanks: '「ああ、ゆうべ、これで鯉をすくおうとした人がいたよ。氷をわって、まじめな顔でね」',
    letter: 'やぶれた紙は池のそばの木にかけました。鯉はまだだれにも、すくわれていません。',
    near: { 'game:poi-ichimai': '「うちで売ったやつだね。でも、使ったのはうちの水そうじゃない。うちの水はこおってないよ」' },
  },
  {
    id: 'mokuhen', name: '木のかたまり', owner: 'game:hinata-neko',
    front: 'こちらから見ると、耳が2つ。片がわだけ日に焼けています。',
    back: '横へまわすと、尾びれ。小さな歯のあとがたくさん付いています。',
    thanks: 'だれも起きません。1ぴきが目をつぶったまま、木を前足でひきよせて、その上にあごをのせました。',
    letter: '木のかたまりは、あさ9時にはまん中のねこが、おひるには右はしのねこが使っています。',
    near: { 'game:mae-neko-yoko-sakana': '「けずったのは、うちだよ。でも、もう売れたんだ。お代は魚で3びき。昼間は、あたたかい所で寝ているお客さんだよ」' },
  },
  {
    id: 'hari', name: '人の背たけほどある、時計の針', owner: 'art:ekimae-machiawase',
    front: '鉄でできた、長いほうの針。雪がついています。',
    back: '紙がむすんであります。「3分すすめて付けること」。',
    thanks: '待ち合わせの人たちが、みんなで持ちあげてくれました。その影だけがバンザイをしています。',
    letter: '針はもとの所にもどりました。もちろん、3分すすめて。',
    near: {
      'uso:tokei': '「うちで直すには大きすぎるね。外に立っている時計の針だよ」',
      'story:sanpun-dake-rainen': '「うちのホームが三分早いのは、その針のせいです。持ち主は、駅を出てすぐの所に立っています」',
    },
  },
  {
    id: 'keito', name: '毛糸の玉', owner: 'art:hodoite-amu',
    front: '黄色い毛糸。糸のはしがどこまでも道にのびています。',
    back: '糸をたどったら、あなたのセーターのそででした。',
    thanks: '「あらあら。そでがひじまでなくなってる。ほどいたぶんは、ちがう柄で編みなおしますね」',
    letter: 'セーターのそでが編みあがりました。たのんでいない、さかなの柄です。',
  },
  {
    id: 'geta', name: '木の平たいかぎ', owner: 'game:gesokuban',
    front: '「七」と焼き印。だれかの靴が箱から出られません。',
    back: '石けんのにおいがします。湯気で少しふくらんでいます。',
    thanks: '「七番！　はだしで待ってるお客さんがいるんです。すぐ返してきます」',
    letter: '七番のお客さんは、はだしのまま、牛乳を2本飲んで待っていました。',
    near: { 'game:sekken-suberi': '「ここは、はだかの人しかいないよ。靴のことなら、入口の人に」' },
  },
  {
    id: 'coaster', name: 'コーヒーの輪がついた、まるい紙', owner: 'art:madogawa-no-seki',
    front: '小さく「窓側・12A」。',
    back: '「当店はもう飛びません。ベルトはお好みで」。',
    thanks: '「おそれいります。12Aのお客さまは、町の明かりを見たまま、朝までいらっしゃいました」',
    letter: '12Aの席に、あなたの名前のない予約席のカードを立てました。いつでもどうぞ。',
    near: { 'art:asa-no-mizu': '「うちも喫茶店だけど、窓の外は海だよ。それは坂の下の、つばさのある店のだね」' },
  },
  {
    id: 'hyoshigi', name: '四角い、かたい木の棒', owner: 'page:kodomo/',
    front: '片方だけ。ひもがちょう結びです。',
    back: '欠けた角にばんそうこう。小さい手で何回もにぎったあとがあります。',
    thanks: '「あった！　これ、かりてたんだ。カチカチっておひるねのじかんに、ならすの」',
    letter: '拍子木がそろいました。おひるねの時間にだれも、ねむれなくなりました。',
    near: { 'game:yomawari': '「うちのだけどいまは貸してあるんだ。まねして回りたいっていう、背の低い人たちにね」' },
  },
  {
    id: 'nasu', name: 'スーパーのレシート', owner: 'story:tantou-fujiwara',
    front: '「なす 33本」。',
    back: '買った人の字で「41点」。',
    thanks: '「……33本。おあずかりします。すぐに確認いたします」',
    letter: 'きのうのお客さまへ。なすは、3本でした。',
    near: { 'game:otsuri': '「うちはパン屋です。なすのパンも、33本は焼きません」' },
  },
  {
    id: 'fusen', name: '3行だけのメモ', owner: 'game:hikitsugi-memo',
    front: '「3時に電話。相手は知っている人。わたしは忘れている」',
    back: '「これを書いたのは、あなたです。覚えていないと思うけど」',
    thanks: '「これを書いたのは、わたしです。覚えていませんけど、字がわたしです。ありがとう」',
    letter: '3時の電話に間に合いました。きのう、だれがメモをとどけてくれたかは、書きわすれました。',
    near: {
      'page:log/': '「となりの部屋です。いま起きた人がそれをさがしています」',
      'game:tojinaide': '「わたしが覚えていられるのは、3つだけ。3行も書けるなら、川の小屋の人です」',
    },
  },
  {
    id: 'ohajiki', name: '平たいガラスの玉', owner: 'game:engawa-ohajiki',
    front: 'まん中に青いすじ。日なたの板のにおいがします。',
    back: 'すかして見ると、カメがさかさまに見えます。',
    thanks: '「それ、おばあちゃんに取られたやつ！　もう1回、線を引くところからやろう」',
    letter: 'ガラスの玉はまたおばあちゃんに取られました。',
  },
  {
    id: 'shippo', name: '長い紙のしっぽ', owner: 'game:takoage',
    front: '細い竹と、糸が少し。空から落ちてきました。',
    back: '墨で「もへじ」。前の字はちぎれています。',
    thanks: '「『へのへの』は、まだ飛んでるんだ。つなげたら、やっと顔になる」',
    letter: '顔がそろいました。いま、田んぼの上でこちらを見ています。',
    near: { 'game:fukuwarai': '「顔を作る家だけど、うちは紙を飛ばさないよ」' },
  },
  {
    id: 'gohyakuen', name: '五百円玉', owner: 'story:negiri-jizo',
    front: 'にぎっていた手のあたたかさが、まだ少し残っています。',
    back: '紙がはってあります。「お礼なんだから、ぜんぶわたすこと」。',
    thanks: 'だれも返事をしません。六人ともだまって前を見ています。いちばん右の人の手のひらが上を向いていました。',
    letter: '六地蔵の前に五百円玉が置いてありました。となりにおつりも置いてありました。',
    near: { 'game:otsuri': '「うちのおつりは、ぴったりのはずです。お礼なら、峠のほうに受けとる人が六人いますよ」' },
  },
  {
    id: 'jishaku', name: '方位磁石', owner: 'art:mumeito-sokuryozu',
    front: 'ガラスにしおがついています。針がずっと回っています。',
    back: '「海図にない島で使うこと。帰ってきたら、合わせなおすこと」。',
    thanks: '「これで帰れます。いや、島へです。家へは磁石がなくても帰れるので」',
    letter: '隊はまた島へ出ました。地図には、あなたの知らない岬が1つふえています。',
    near: { 'game:ichiman-nen': '「うちの船はいつも同じ島へ行くから、磁石はいらないんだ。測っている船の人のだよ」' },
  },
  {
    id: 'kutsu', name: '小さい子の右のくつ', owner: 'game:futon-made',
    front: '赤い、面ファスナーのくつ。ぬいだときのまま、口があいています。',
    back: '底がまっさらです。雪の道に落ちていたのに、歩いたあとがありません。',
    thanks: '「あ、それ、だっこで帰った子の。車からふとんまで、1歩も歩いてないんです」',
    letter: '右のくつは玄関にもどりました。左はもう片方の手に、にぎったまま寝ていました。',
    near: { 'game:gesokuban': '「うちであずかるのは、歩いて来た人のくつだけです。それは、だれかに運ばれて帰った子のですね」' },
  },
  {
    id: 'katsuji', name: '小さな鉛の四角', owner: 'game:ki-no-tonari',
    front: 'さきに「人」という字がうらがえしに彫ってあります。',
    back: '横に若葉が1枚はさまっています。鉛から芽が出ているようにも見えます。',
    thanks: '「おかえり。木のそばにあなたの場所をあけてあります。ゆっくり休んでいきなさい」',
    letter: '「人」は、木によりかかりました。いまは、「休」と読みます。',
    near: {
      'game:ichijiya': '「うちの品はひらがなだけだよ。漢字なら、木のはえた所へ行きな」',
      'game:mannaka-no-ji': '「まんなかに入る字をさがしている所ですが、うちの字からは、葉っぱは出ません」',
    },
  },
  {
    id: 'spoon', name: '小さなスプーン', owner: 'game:tabeta-no-wa',
    front: '先に黄色くてやわらかい物がほんの少し。',
    back: '柄に紙がまいてあります。「これは、だれのでもありません」。',
    thanks: '「知りません。見たこともないです。……どこにありました？　だれか、見てました？」',
    letter: 'スプーンはいつのまにか、引き出しの中にもどっていました。だれが入れたのかは、だれも言いません。',
    near: { 'game:kitta-hito': '「うちはケーキだから、フォークです。それに、うちの人は食べたら食べたと言いますよ」' },
  },
  {
    id: 'saikoro', name: '木のサイコロ', owner: 'game:imouto-sugoroku',
    front: '角がまるくなっています。何年も同じ家で転がされたようです。',
    back: '6の目にばんそうこうがはってあります。大人のしわざです。',
    thanks: '「しーっ。まだ寝てるから。それで勝たせようとしたんだけど、もっといい方法にしたんだ」',
    letter: '元日の朝いちばんに妹がばんそうこうを見つけました。いまは妹のひざにはってあります。',
  },
  {
    id: 'kaisuuken', name: 'バスの回数券', owner: 'art:shiranai-teiryujo',
    front: '11枚つづりのさいごの1枚。日付の所はまだ白いままです。',
    back: '「つぎの便まであと4時間10分。おかけになって、お待ちください」。',
    thanks: '「まだ、4時間あります。その1枚があると分かれば、待つのは平気です」',
    letter: 'バスは時刻どおりに来ました。乗ったのは、ひとりと、ねこ1ぴきです。',
  },
  {
    id: 'kame-kutsu', name: '小さな毛糸の靴下', owner: 'game:kono-ashi',
    front: '手で編んだ靴下が片方だけ。つま先にかれた葉っぱと土が付いています。',
    back: 'うらに、しつけ糸で「春まで」。足首につめのあとが3すじ。とても、のんびりした引っかきかたです。',
    thanks: '「あら、それ、カメの。冬のあいだ、ずっと履いていたの。ぬげたってことは、起きたのね」',
    letter: 'カメは起きていませんでした。もう片方はまだ履いて寝ています。',
    near: {
      'game:santa-no-shitami': '「つるす靴下にしては小さすぎるのう。中に土も入っとる」',
      'game:futon-made': '「うちの子は寝るとき、はだしです。それに、つめはきのう切りました」',
      'game:hiza-neko': '「うちのねこに履かせようとしたら、引っかかれました。それはもっとのんびりした足です」',
    },
  },
  {
    id: 'enpitsu', name: '短いえんぴつ', owner: 'story:tate-wa-otto',
    front: '両はしがけずってあります。片方は細く、片方はまるい。2人で使っているようです。',
    back: '横に小さな傷がならんでいます。白、黒、白、白、黒。さいごの傷だけ新しい。',
    thanks: '「両方からけずるから、いつもまん中で手がぶつかるんです。……ああ、よかった」',
    letter: 'えんぴつは机のまん中にもどりました。どちらの手からも同じだけ遠い所です。',
    near: {
      'story:tameshigaki': '「うちのは新しいのばかりです。こんなに短くなるまで使う人の物でしょう」',
      'game:kairanban': '「うちの線は消さずに1本でひきます。白と黒を数えるのは別の家ですね」',
    },
  },
  {
    id: 'rimokon', name: 'テレビのリモコン', owner: 'game:hiza-neko',
    front: '長い糸が結んであります。だれかが遠くから引っぱったようです。音を小さくするボタンだけ、字が消えています。',
    back: '電池のふたに黒い毛がいっぱいはさまっています。長い毛と、短い毛。どちらも、やわらかい。',
    thanks: '「しーっ。……助かりました。動けないので、ひざの横に置いてください。そっと」',
    letter: 'リモコンは手のとどく所にもどりました。いまはねこの下にあります。',
    near: {
      'game:kotatsu-kara': '「うちは糸なんか使わないよ。だれかが取りに行くまで、みんなで待つんだ」',
      'game:hinata-neko': '「うちのねこはテレビを見ません。毛も黒いのは1ぴきだけです」',
    },
  },
  {
    id: 'teiki', name: '定期券', owner: 'game:oriru-eki',
    front: 'ビニールの入れ物に入った、うすい券。名前の所は指でこすれて、もう読めません。',
    back: '「となり町から中央まで」。まるめた手の形に曲がっています。毎朝、輪っかといっしょに、にぎっていたようです。',
    thanks: '「あ、中央まで行く人の。わたしが渡しておきます。名前？　知りません。顔は分かります」',
    letter: 'つぎの朝、定期券は持ち主の手にもどりました。渡した人も名前は聞かれませんでした。',
    near: {
      'art:shiranai-teiryujo': '「バスの券では、ありませんね。バスは中央まで行きません」',
      'game:daiya': '「うちは線を引いて時刻を決めるだけです。乗っている人の顔までは分かりません」',
    },
  },
  {
    id: 'gunte', name: '白い手ぶくろ', owner: 'game:mochi-wo-kaesu',
    front: '布の手ぶくろ。白い粉がついています。指先だけまだしめっていて、あたたかい。',
    back: '手の甲に大きなまるいあと。まにあわなかったようです。',
    thanks: '「ああ、それ、うちの。……大じょうぶ、手は、はいってなかったから」',
    letter: '手ぶくろはうすの横でかわいています。まるいあとは、2つにふえました。',
    near: { 'game:kitta-hito': '「うちの粉は小麦粉。これはもち米のにおいがするよ。それに、うちには、そんなに大きなものは落ちてきません」' },
  },
  {
    id: 'kamibukuro', name: '油のしみた紙ぶくろ', owner: 'story:maiku-haittemasu',
    front: '中はからっぽ。コロッケのにおいだけ、のこっています。',
    back: 'えんぴつで「2こ。お代はいりません。ぜんぶ、聞こえたので」。',
    thanks: '「あっ。……あの、これ、どこまで聞こえてました？」',
    letter: '紙ぶくろは、机のひきだしにしまわれました。それから、だれも机のそばで食べものの話をしません。',
    near: { 'game:tabeta-no-wa': '「食べたものの話は、うちでは、しないことになっています。……コロッケは本当にわたしじゃないです」' },
  },
  {
    id: 'nefuda', name: '値段の紙がついた、かぎ', owner: 'game:uri-nokori',
    front: '金色のかぎ。糸で小さな紙がむすんであります。「40円」。',
    back: '紙のうらに線で消した字。「300円」「150円」「80円」。いちばん下に「だれか、開くものを知りませんか」。',
    thanks: '「おかえり。10年、売れてないんです。ためしに持って帰った人がまた落としたんですね」',
    letter: 'かぎは棚にもどりました。紙には「30円」と書いてあります。',
    near: { 'page:tools/kagi/': '「しめたかどうかなら、うちで思い出せます。でも、開くものがないかぎは、しめたこともないんじゃないかな」' },
  },
  {
    id: 'kitte', name: 'はがれた切手', owner: 'art:nakunatta-kuni',
    front: '赤い切手が1枚。もとの数字を線で消して、上に「200」と、大きく押してあります。',
    back: 'のりのあとと、えんぴつの字。「使えません。国がないので」。',
    thanks: '「ああ、これこれ。200といってもパンは買えませんよ。その国でも買えなかったんですから」',
    letter: '切手は、12枚の列にもどりました。となりの切手には「20000」と押してあります。',
    near: {
      'page:tools/tsumetaku-mienai/': '「うちは郵便局ですが、これでは出せません。その国、もうどの地図にもないんです」',
      'page:tools/aruku-nenga/': '「うちのは歩いて行くから、切手は、はらないの。足はいるけどね」',
    },
  },
  {
    id: 'shashin', name: '半分のない写真', owner: 'game:self-timer',
    front: 'おじいさんと男の子が笑っています。右がわに赤い服のひじだけ写っています。',
    back: '「31枚め。じいちゃんは起きていた。あと1歩だった」。',
    thanks: '「見つかった！　ひじだけでも、写ったのはこれが初めてなんです。引きのばします」',
    letter: 'ひじの写真は額に入れました。32枚めはわたしの背中です。',
    near: {
      'game:ganjitsu-ichimai': '「うちは年に1枚しか撮りません。31枚も撮る人は、10秒で走っている人ですよ」',
      'page:tools/shugo-shashin/': '「うちの並べ方なら、ひじは切れません。これは並ぶ前の人です。まだ走っていますね」',
    },
  },
  {
    id: 'shikibou', name: '先のかじられた白い棒', owner: 'game:shikisha-kame',
    front: '細い白い棒。先に小さな歯のあと。にぎる所だけこけがついています。',
    back: 'にぎる所にくもの糸がひと巻き。棒の先からも、ひとすじ。長いあいだ動いていません。',
    thanks: '18人がいっせいに息をすいました。カメはまだ手を上げたままです。棒だけがなくなっていました。',
    letter: '棒はカメの手にもどしました。にぎるまでにひと晩かかりました。',
    near: {
      'game:kitta-hito': '「わりばしなら2本でひと組だよ。それは1本きり。くもまで住んでる。よほど動かない人のだね」',
      'page:tools/kakizome/': '「筆のじくにしては毛がありません。ふる人の棒じゃないですか。ふっていないようですが」',
    },
  },
  {
    id: 'teihen', name: '紙でできた「ごっこ」', owner: 'game:shiritori',
    front: 'クレヨンで「ごっこ」と書いた紙。うらのテープに毛糸がついています。',
    back: 'テープのあとが何重にもなっています。「ん」という字がうつって残っています。',
    thanks: '「それがないと終わっちゃうんだよ。みかん、で止まったまま、家のまわりを4周してる」',
    letter: '「みかんごっこ」で続きました。きょうも家に着いていません。',
    near: {
      'game:ichijiya': '「1字ずつなら、うちで売っているがね。3字つながったのは子どもの手作りだよ」',
      'game:tanuki-ga-tooru': '「うちは字を取るほうでね。くっつける子は、いつも車のうしろの席だよ」',
    },
  },
  {
    id: 'hankachi', name: '重なった2枚のハンカチ', owner: 'game:sumimasen',
    front: '青いのと赤いの。柄はちがうのに、同じ向きに重なって落ちています。',
    back: '折りめは、青が右のポケット、赤が左のポケットの形。2人ともゆずりあって、拾わずに帰ったようです。',
    thanks: '「どうぞ」「いえ、どうぞ」。どちらの手も、まだハンカチにさわっていません。',
    letter: 'ハンカチは2枚とも、まん中に置いたままです。2人とも、まだいます。',
    near: {
      'game:jidou-door': '「通る人ならたくさん見ます。むかいあって動かない2人は、うちの奥の、細い所ですね」',
      'game:atodashi': '「同時に出すのは、うちの客だがね。ゆずる人は1人もいないよ」',
    },
  },
  {
    id: 'manju', name: '半分のまんじゅう', owner: 'story:zenkai-no-gijiroku',
    front: '紙に包んだまんじゅう。きっちり半分です。歯のあとは、ありません。',
    back: '包み紙に赤えんぴつで「2」。線で消して、「1と2分の1」。日付と、はんこもあります。',
    thanks: '「助かります。それがないと、次の会が始まりません。……いま、においをかぎましたか？　書いておきます」',
    letter: 'まんじゅうがだれの分かを、2時間話しあいました。まだ決まっていません。',
    near: {
      'game:tabeta-no-wa': '「うちでなくなるのはプリンです。それに、半分残す人はうちにはいません」',
      'page:tools/cake/': '「半分に切るなら、うちです。でも、数を書いて直す人は切るほうじゃなくて、記録するほうですね」',
    },
  },
  {
    id: 'narubako', name: 'ひゅうと鳴る小箱', owner: 'game:kami-no-kaze',
    front: 'からっぽの木の箱。ふたをずらすと、ひゅうと鳴って、前がみがなびきます。',
    back: '底に五円玉のまるいあとが3つ。「お返しは、ぼうしに気をつけて」。',
    thanks: 'だれもいません。箱を置いたら、ぼうしが飛びました。お礼のようです。',
    letter: '坂の下で、ぼうしが見つかりました。知らない人が、かぶせてくれたそうです。',
    near: {
      'game:takoage': '「中身は、うちにほしいくらいだ。でも、うちは五円なんてもらってないよ」',
      'story:negiri-jizo': '「お賽銭を値切った人ならいたがね。ここのは、お返しなんてしないよ。石だから」',
    },
  },
  {
    id: 'so-no-ji', name: '電球のついた、赤い「そ」', owner: 'page:gallery/kanban/',
    front: 'ひざまである、赤い「そ」の1文字。電球が7つ。全部切れています。',
    back: 'ねじ穴が2つと、紙が1枚。「昼はつけておくこと。夜は消えてよし」。',
    thanks: '「助かった。それがないと、おそば屋さんが昼からおばさんなんだ」',
    letter: '昼はおそば屋さんにもどりました。夜はやっぱりおばさんです。',
    near: {
      'game:ichijiya': '「1字は1字だが、うちの字は光らないよ。切れたまま納める店なら、海のほうにあるね」',
      'story:hoshi-hitotsu': '「うちは中華だよ。そばの『そ』なら、看板を作った人に返してやって」',
    },
  },
  {
    id: 'gakufu', name: '楽譜の1枚', owner: 'page:radio/ongakukai/',
    front: '3ページめです。五線のまん中に、つぶれた黒い点が1つ。羽があります。',
    back: 'えんぴつで「めくるのが早い」「めくるのが早い」「こんどはおそい」。',
    thanks: '「3ページめ！　きのうは2ページめのつぎに4ページめをひいて、大きな拍手をもらいました」',
    letter: 'はじめて3ページめもひきました。長いと言われました。',
    near: {
      'game:shikisha-kame': '「うちの指揮者は、まだ1ページめです。去年から」',
      'story:kaitai-mae-no-chouritsu': '「うちのピアノは1人でひくので、めくる人はいません。その係とけんかしているのは、幕のある所ですよ」',
    },
  },
  {
    id: 'gomuban', name: 'カメの形にほったゴムの板', owner: 'page:tools/stamp/',
    front: '赤いインクのついたゴムの板。カメがこちらを見ているような、いないような。',
    back: '持つところに、小さな紙。「急ぎの返事はこれ」。急いで押したあとは、ありません。',
    thanks: '「これがないと、返事ができませんでね。……はい、返事はしばらくお待ちください」',
    letter: '「検討します」が1枚、とどきました。お礼かどうかは、検討中だそうです。',
    near: {
      'game:muzai-no-houga': '「判決の判にカメはありません。返事をのばすほうの判ですね、これは」',
      'game:ippo-juunen': '「このカメは返事が早いよ。10年に1回はする」',
    },
  },
  {
    id: 'heapin', name: '黒いヘアピン', owner: 'game:ato-go-miri',
    front: '厚紙に11本。1本だけ使って、もどしたようです。',
    back: 'えんぴつで「のびるまで」。その下に、正の字が6つ。',
    thanks: '「それ！　それがないと、外に出られないんです。あと2か月だけ、見なかったことにしてください」',
    letter: 'ヘアピンは毎日1本ずつ使われています。正の字が7つになりました。',
    near: { 'game:self-timer': '「写真の日に、前髪をとめてた子？　うちの子じゃないな。うちのは切ったあと、ずっとぼうしをかぶってる」' },
  },
  {
    id: 'garasufuki', name: 'ガラスをふく布', owner: 'game:jidou-door',
    front: '白い布。油のあとが、まるく3つ付いています。',
    back: 'タグに「夜勤用」。油のあとは、どれも大人のおでこの大きさです。',
    thanks: '「いらっしゃいませ。……3人とも、開けるのがすこしおくれました。みなさん、買いものはして帰られました」',
    letter: 'ガラスはきれいになりました。きれいすぎて、4人めのあとが付きました。',
    near: { 'art:kumori-garasu': '「うちのまどは、指で字をかくところ。おでこは、だれもぶつけないよ。動かないまどだもの」' },
  },
  {
    id: 'shinbun-megahon', name: '新聞紙のメガホン', owner: 'game:yamabiko-denwa',
    front: 'まるめて、テープでとめてあります。口のところが、しめっています。',
    back: '内がわに字が5つ。「ん・ゃ・ち・あ・ば」。なぜか、うしろから書いてあります。',
    thanks: '「それで、よんでたんだ。逆に言うとちゃんと届くんだよ。ばあちゃんの返事？　まだ山にある」',
    letter: 'メガホンのお礼を、谷のむこうからもさけんでくれています。いま、3つめの字まで届きました。',
    near: { 'game:nagadenwa': '「うちは線がつながってるから、大きな声はいらないの。それより、聞いて。……もう切るの？」' },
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
  if (have) return { about: 'lost', kind: '持っている落とし物', line: `${have.name}の持ち主をさがしています`, more: have.front, item: have.id };
  return undefined;
}
