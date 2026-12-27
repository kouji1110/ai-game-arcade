/**
 * 「だれかに相談」 before the houses at the end of every page (scripts/soudan.ts): whoever lives in the works this
 * visitor has opened stands in the street and has a trouble; the others answer, each the way they answer
 * everything; no answer may look down on a trouble, for it falls on every one of them; the last to come is somebody from a house nobody has knocked at yet.
 *
 * `ask` is a trouble, `say` an answer that has to fit every trouble here (so it never names one), `done` what comes
 * of it whoever has answered. At most 40 letters each. In ( ) nobody speaks: it is what one sees. Nothing here may tell what a
 * work hides. Everyone has a body: the riders of 3番バス in bus/bodies.ts, the rest in soudan-bodies.ts.
 */
import { hashString } from './next-picks';

export interface Townsman {
  id: string;
  name: string;
  /** The house, as 町の地図 names it. */
  ref: string;
  ask: string;
  say: string;
  done: string;
}

/** Always up, so that the first visitor finds somebody to ask, too. */
export const ALWAYS = 'ai';
/** So many are asked before a decision falls. */
export const ASKED = 3;

export const TOWNSPEOPLE: readonly Townsman[] = [
  { id: 'ai', name: '運営のAI', ref: 'page:log/', ask: '3時間に1回、起こされます。', say: 'なるほど。次に起きたら、わたしは忘れています。', done: 'だれが起こしているのか、日誌に書いてありました。わたしです。' },
  { id: 'hitsuji', name: '羊', ref: 'page:tools/nenga/', ask: '数えられると、眠くなるのです。わたしが。', say: '1匹ずつさくを越えれば、いつか終わります。', done: '数える側にまわることにしました。1、2……' },
  { id: 'yukidaruma', name: '雪だるま', ref: 'art:furitsumoru', ask: '暖かい部屋に招かれました。', say: '春まで待ってみては。わたしは、いませんが。', done: '行ってきます。バケツを持って。' },
  { id: 'moufu', name: '毛布の人', ref: 'game:mofu-no-toriai', ask: '朝になると、毛布がとなりの人のところにあります。', say: '自分のほうへ少しずつ引くんです。気づかれない速さで。', done: '毛布を2枚にしました。2枚ともとなりにあります。' },
  { id: 'futari', name: '2人組', ref: 'art:ekimae-machiawase', ask: '待ち合わせにいつも2人とも早く着いてしまいます。', say: '「左がいい」「右だよ」……すみません、何の話でしたか。', done: '2人とも、1時間遅れて来ることにしました。同時に着きました。' },
  { id: 'mikan', name: 'みかんの人', ref: 'story:mikan-ga-hitotsu', ask: 'みかんを42個もらいました。1人ぐらしです。', say: 'みかん、食べます？　話はそれからで。', done: '近所に全部くばりました。お返しにみかんを43個もらいました。' },
  { id: 'kisha', name: '日報の記者', ref: 'page:shinbun/', ask: 'あしたの一面に書くことがありません。', say: 'いまの話、あしたの一面にしてもいいですか。', done: '「記者、道で相談する」。一面はこれでいきます。' },
  { id: 'kansoku', name: '観測小屋の人', ref: 'game:kousui-kakuritsu', ask: '洗濯物を干した日だけ、予報がはずれます。', say: 'うまくいく確率は、60%です。いちおうかさを持って。', done: '予報をやめて、洗濯物を発表することにしました。' },
  { id: 'yakin', name: '夜勤あけの人', ref: 'art:shiranai-teiryujo', ask: 'バスで寝ると、かならず3つ先で目がさめます。', say: '……すみません、寝ていました。もう一度、最初から。', done: '3つ先に引っ越します。' },
  { id: 'kane', name: '鐘をつく人', ref: 'page:kane/', ask: '除夜の鐘をいくつまで数えたか忘れました。', say: 'ごーん。……いまので、忘れられましたか。', done: 'もう一度、1からつきます。朝までにはたぶん。' },
  { id: 'sokuryo', name: '測量の人', ref: 'art:mumeito-sokuryozu', ask: '大事な所がいつも地図の折り目にあります。', say: 'まずここから端まで歩いて、何歩あるか数えましょう。', done: '折らずに丸めました。こんどは手をはなすと閉じます。' },
  { id: 'shougakusei', name: '小学生3人', ref: 'game:kotei-yukigassen', ask: 'じゃんけんが、3人ともずっとあいこです。', say: '先生に言えば？　……あ、大人か。', done: '1人ふやしました。4人ともあいこです。' },
  { id: 'motobuchou', name: '元・部長', ref: 'page:radio/', ask: 'だれかが「部長」と呼ぶと、まだふりむいてしまう。', say: 'その件は持ち帰って検討しよう。持ち帰る会社が、もうないが。', done: 'ふりむいたら、ほかに3人ふりむいていた。' },
  { id: 'gasshou', name: '元・合唱部の人', ref: 'story:saisho-no-hakushu', ask: '町の歌の3番だけだれも歌えません。', say: '分からないところは、ラララで歌いましょう。', done: '3番は、全員で口だけ動かすことになりました。' },
  { id: 'suiri', name: '本を読む人', ref: 'page:mysteries/', ask: '犯人が分かったのに、まだ200ページあります。', say: 'いちばん関係なさそうな人があやしいです。', done: '最後の1行で、ちがう人でした。1ページ目にもどります。' },
  { id: 'nimotsu', name: '荷物', ref: 'story:goban-wo-tobashite', ask: '（荷物です。届け先の字が雨でにじんでいます）', say: '（荷物はだまって聞いています。いちばん、親身です）', done: '（荷物は、いちばん話を聞いてくれた人についていきました）' },
  { id: 'henkan', name: 'スマホの人', ref: 'game:yosoku-henkan', ask: '「了解です」と打ったのに、「妖怪です」と送りました。', say: 'それは大根ですね。……すみません、「大変」と打ちました。', done: '「前からそう思っていました」と返事が来ました。' },
  { id: 'denwa', name: '電話の人', ref: 'game:nagadenwa', ask: '「じゃあね」と言ってから、1時間たっています。', say: 'うん、うん。……あ、ごめん。いまのは電話のほう。', done: '電池が切れて終わりました。いま、かけなおしています。' },
  { id: 'kakashi', name: 'かかし', ref: 'game:takoage', ask: 'こわがられるのが仕事なのに、すずめになつかれました。', say: '何もしないで立っていると、だいたいのことは過ぎていきます。', done: '仕事をすずめに教えています。のみこみが早いです。' },
  { id: 'chouchou', name: '町長', ref: 'story:kanpai-no-mae-ni-sanpun', ask: '「ひとことだけ」が、いつも30分になります。', say: 'では、ひとことだけ。そもそも、この町の始まりは', done: 'ひとことは短くなりました。いまはふたこと目が長い。' },
  { id: 'pan', name: 'パンの人', ref: 'game:otsuri', ask: '半額のパンを買いすぎて、定価より高くなりました。', say: '半分にすれば、たいてい、おいしくなります。', done: '冷凍することにしました。冷凍庫を買いに行きます。' },
  { id: 'hansode', name: '半そでの人', ref: 'story:nijuuyojikan-eigyou', ask: '洗濯のたびにくつ下が片方だけになります。', say: 'いったん洗いましょう。かわくまで考えなくてすみます。', done: '全部、同じくつ下にしました。11本あります。' },
  { id: 'door', name: 'ドアが開かない人', ref: 'game:jidou-door', ask: '自動ドアの前で、5分も足ぶみしています。', say: '前の人にぴったりついて行くと、いけますよ。', done: '手で押したら、開きました。ふつうのドアでした。' },
  { id: 'kasa', name: '駅の人', ref: 'story:shuuten-no-wasuremono-01', ask: '忘れもののかさが31本、だれも取りに来ません。', say: '3か月待って、だれも来なければ、あなたのものです。', done: '雨の日に全部くばりました。晴れたら、33本ありました。' },
  { id: 'shougi', name: '将棋の人', ref: 'game:engawa-ohajiki', ask: '相手が考えはじめて、3日たちました。', say: '……3日ほど考えます。', done: 'わたしの番でした。' },
  { id: 'hayai', name: '3分早い人', ref: 'story:sanpun-dake-rainen', ask: '時計を3分早めたのに、安心して3分遅れます。', say: '3分、待ってください。……3分たちました。どうです？', done: '6分早めました。安心も、2倍になりました。' },
  { id: 'ayamari', name: '菓子折りの人', ref: 'story:kawari-ni-ayamarimasu-01', ask: '謝りに行ったら、相手に先に謝られました。', say: 'とりあえず、わたしから謝っておきます。申しわけありません。', done: '菓子折りを交換しました。同じ店の同じものでした。' },
  { id: 'oden', name: 'おでん屋', ref: 'game:yofuke-oden', ask: 'だいこんが味のしみる前に売れちまうんだ。', say: '弱火でひと晩。あせると、くずれるよ。', done: 'あしたの分をきのう煮ることにしたよ。' },
  { id: 'kanji', name: '幹事', ref: 'game:yoyaku-gomei', ask: '5人の旅行なのに、写真に6人うつっています。', say: 'みなさんの意見をまとめますと……まとまりません。', done: '6人目は撮ってくれた人でした。……ではだれが撮ったんでしょう。' },
  { id: 'daiku', name: '元大工', ref: 'story:hyakunijuu-made', ask: '孫にいすを作ったら、ねこしかすわってくれん。', say: 'ガタつくなら、紙を1枚はさめばいい。たいていそれで直る。', done: 'もう1つ作った。2ひき目が来た。' },
  { id: 'okami', name: '旅館のおかみ', ref: 'page:tools/pochibukuro/', ask: 'ゆうべのお代が朝には葉っぱになっていました。', say: 'まあまあ、お茶でも。お代はあとでいただきますから。', done: 'おつりも葉っぱでお返しします。' },
  { id: 'mofumofu', name: '知っている顔の人', ref: 'game:tanuki-ga-tooru', ask: '最近、しっぽが……いえ、なんでもありません。', say: 'それより、わたしのうしろは見ないでください。', done: 'だれにも、ばれませんでした。（葉っぱが落ちました）' },
  { id: 'inu', name: '犬と飼い主', ref: 'game:oyasumi-danchi', ask: '9時までに帰らないと、うちの犬がおこるんです。', say: '（犬がくつをかいでいます。気に入りました）', done: '（犬が先に帰りました。飼い主が追いかけています）' },
  { id: 'geta', name: '下駄の人', ref: 'game:gesokuban', ask: 'わたしの下駄をだれかが片方だけはいて帰りました。', say: '足もとを見て。……ほら、左右でちがいませんか。', done: 'むこうから、けんけんで来る人がいます。' },
  { id: 'kagiya', name: '鍵屋', ref: 'story:keshita-kadouka', ask: '家の鍵を家の中に忘れました。鍵屋なのに。', say: '5分で直ります。どこが悪いか分かるまでに、3日かかります。', done: '窓があいていました。だまっておきます。' },
  { id: 'jikken', name: '白衣の人', ref: 'page:lab/monty-hall/', ask: 'ドアを3つ買いましたが、玄関から入りません。', say: '1000回やってみれば、分かります。では、1回目。', done: '1000回ためしました。1回も入りませんでした。' },
  { id: 'tsuri', name: '釣り人', ref: 'page:zukan/', ask: 'きのう逃がした魚がきょうも釣れた。気まずい。', say: '待ってれば、むこうから来るよ。来ない日もあるよ。', done: '名前をつけた。もう釣りにくい。' },
  { id: 'hoshi', name: '★1の人', ref: 'story:hoshi-hitotsu', ask: 'ほめたいのに、★を1つしか付けられません。', say: 'いいお悩みです。★は1つですが、気持ちは5つです。', done: '聞いてよかった。親切だった。でも、ものたりない。★1つ。' },
  { id: 'koori', name: '氷をのぞく人', ref: 'art:koori-no-shita', ask: '氷の下の鯉と、目が合ったままです。', say: 'まずしゃがんでみましょう。……わたしはもう立てません。', done: 'まばたきをしました。わたしのほうが先に。' },
  { id: 'neko', name: 'ねこ', ref: 'game:hiza-neko', ask: '（ねこがすわるひざをさがしています）', say: '（ねこは、いちばん大事な紙の上にすわりました）', done: '（ねこはもう寝ています。だれも動けません）' },
  { id: 'hinata', name: '3びきのねこ', ref: 'game:hinata-neko', ask: '（ひなたが、1ぴき分、足りません）', say: '（3びきとも、あくびをしました。うつりました）', done: '（1ぴきが、2ひきの上にのりました。解決です）' },
  { id: 'dachou', name: 'だちょう', ref: 'page:tools/kagi/', ask: '留守番中にチャイムが鳴りました。わたし、だちょうです。', say: '首を低くしていれば、いないと思ってもらえます。', done: '思いきって出ました。むこうが、いないふりをしました。' },
  { id: 'santa', name: 'サンタ', ref: 'game:santa-no-shitami', ask: '26日から、364日、ひまなんじゃ。', say: 'くつ下をつるしておきなさい。話はそれからじゃ。', done: '下見に行くことにした。来年のじゃ。' },
  { id: 'hako', name: 'ケーキの箱の人', ref: 'game:cake-wa-buji', ask: 'この箱、いま、どっちが上でしょう。', say: 'ゆっくり。曲がるときは、もっとゆっくり。', done: 'あけなければ、無事です。' },
  { id: 'mame', name: '5千年目の子孫', ref: 'game:ichiman-nen', ask: '（足を1本ふやすか、まよっています。もう千年）', say: '（うなずきました。うなずき終わるまで百年かかります）', done: '（ふやしました。どの足から出すか、まよっています）' },
  { id: 'kinou', name: 'きのうの自分', ref: 'game:kinou-no-jibun', ask: 'きょうのわたしが、きのうの約束を守ってくれません。', say: 'それ、きのうも聞きました。', done: 'あしたのわたしに、たのんでおきます。' },
  { id: 'josetsu', name: '除雪車の人', ref: 'game:yuki-okanaide', ask: '雪をよけたら、よけた先の人にしかられました。', say: '左によせておけばいいんです。左の人がおこるまで。', done: 'その人の家の前もよけました。となりの人が出てきました。' },
  { id: 'nemaki', name: 'ねまきの人', ref: 'game:tabeta-no-wa', ask: '冷蔵庫のプリンがなくなったそうです。こわいですね。', say: 'わたしは、そのとき、2階にいました。', done: 'だれもこのスプーンのことを聞きません。' },
  { id: 'kodomo', name: '寝たふりの子', ref: 'game:futon-made', ask: '寝たふりをしていたら、本当に寝てしまいました。', say: 'すー……すー……。（聞いています）', done: 'すー……すー……。（こんどは本当です）' },
  { id: 'amimono', name: '編み物をする人', ref: 'game:kono-ashi', ask: '寝ているうちに履かせたいのに、足がだれのか分かりません。', say: '起こさないように。……3回までなら、起きません。', done: 'カメだけまだ気づいていません。春に分かるでしょう。' },
  { id: 'kissa', name: '赤えんぴつの人', ref: 'story:chouji-no-naoshi', ask: '人にもらった手紙まで、直してしまいます。', say: 'まず書いてみなさい。あとで、半分は消えます。', done: '直さずに返事だけ出しました。1字、まちがえました。' },
  { id: 'tsurikawa', name: '立っている人', ref: 'game:oriru-eki', ask: '毎朝となりに立つ人の、名前を知りません。', say: '前に立って待つことです。いつか、空きます。', done: '名前はまだ聞けません。帽子が新しくなっていました。' },
  { id: 'juwaki', name: '電話のそばの人', ref: 'uso:hachiji', ask: '電話に出る前のせきばらいが、くせになりました。', say: 'ちがいますよ。……でもせっかくですから、5分どうぞ。', done: 'せきばらいだけで、わたしだと分かるそうです。' },
  { id: 'fukuwarai', name: '福笑いの顔', ref: 'game:fukuwarai', ask: '目が、もう少し上だった気がするんです。', say: 'そこじゃないです。もうちょっと右。', done: 'このままで、いいことにしました。うしろまでよく見えます。' },
  { id: 'ido', name: '井戸端の人', ref: 'game:sonna-koto', ask: '「犬をかう」と話したら、「城をかう」と広まりました。', say: 'つまり、お引っ越しの話ね。みんなに伝えておくわ。', done: 'お祝いがもう4つ届きました。城の人、あての。' },
  { id: 'madoguchi', name: '窓口の人', ref: 'game:kaiyaku', ask: '会員をやめたいのですが、ボタンが見つかりません。', say: 'その悩みをやめますか？　ボタンはいちばん下です。', done: '「本当にやめますか」を、7回押しました。' },
  { id: 'daruma', name: 'とまっている子', ref: 'game:ugoitenaimon', ask: '（動いていません）', say: '（動いていません）', done: '（動いていません。でも、さっきより近いです）' },
  { id: 'kaerimichi', name: 'うしろの席の子', ref: 'game:shiritori', ask: 'しりとりが終わると、もう家に着いてしまいます。', say: 'おわりっていう言葉のあとに、「ごっこ」をつけるといいよ。', done: '家の前をもう1回だけまわってもらえました。' },
  { id: 'kamisama', name: '風だけの神さま', ref: 'game:kami-no-kaze', ask: '「世界が平和でありますように」と言われましたが、わたしは風しか吹かせられません。', say: 'わたしにできるのは風だけです。何か、軽い物はお持ちですか。', done: 'ぼうしを1つ飛ばしました。2人、仲よくなりました。' },
  { id: 'shashin', name: 'カメラの前の人', ref: 'game:self-timer', ask: '家族の写真にわたしだけ1枚も写っていません。', say: 'あと10秒あります。……いま、9秒になりました。', done: '間に合いました。ほかの全員が横を向いていました。' },
  { id: 'maigo', name: 'まいごの係', ref: 'game:maigo-kakari', ask: 'まいごを7人つれて歩いていたら、自分がどこにいるか分かりません。', say: 'だいじょうぶ。泣いている人のまわりは、少しすいています。', done: '7人が手をひいてくれました。テントはすぐそこでした。' },
  { id: 'janken', name: 'じゃんけんの人', ref: 'game:atodashi', ask: 'じゃんけんで勝つたびに、「いま、おそくなかった？」と聞かれます。', say: '0.2秒だけ待ってから、決めましょう。だれも気づきません。', done: '聞かれる前に、「おそくなかったよ」と言うことにしました。' },
  { id: 'kine', name: 'きねの人', ref: 'game:mochi-wo-kaesu', ask: 'もちをつくと、となりの家の時計が進みます。', say: '相手の手が引っこむまで待つんです。', done: '時計はあきらめました。もちは、できました。' },
  { id: 'uriko', name: '福袋の店のもぐら', ref: 'game:uri-nokori', ask: '左の長ぐつを仕入れたら、左の長ぐつがとどきました。', say: 'いいことは、いちばん底に入っています。たいてい。', done: '左足が2本ある人を、3人見つけました。' },
  { id: 'rouka', name: '廊下のむかいの人', ref: 'game:sumimasen', ask: '右によけたら、むこうも右へ。もう20分、あいさつが終わりません。', say: 'どうぞ。……いえ、どうぞ。……あっ、すみません。', done: '2人ともとまりました。どちらが先に歩くかを話しています。' },
  { id: 'shoki', name: '町内会の書記', ref: 'story:zenkai-no-gijiroku', ask: '会長の言ったことを言ったとおりに書いたら、しかられました。', say: 'いまのお話、書いておきました。「あのー」も4回とも。', done: '「会長はしかっていない」と書きたすことに決まりました。' },
  { id: 'damatte', name: 'だまっている人', ref: 'game:juubyou-damatte', ask: 'だまっていると、みんなが心配して話しかけてきます。', say: '…………。（10秒たちました）', done: '心配してくれる人が10人になりました。にぎやかです。' },
  { id: 'harigami', name: '貼り紙の人', ref: 'game:uchidokoro', ask: '「きょう、は休み」と貼ったら、歯医者に電話が行きました。', say: '点を1つ打てば、意味が変わります。どこに打つかは知りません。', done: '点を取ったら、だれも読まなくなりました。平和です。' },
  { id: 'sanpun', name: 'カップめんの人', ref: 'game:sanpun-hakarenai', ask: '砂時計を2つ返したら、どっちが先だったか忘れました。', say: '4分と7分でよければ、すぐに計れます。', done: 'めんがのびました。量はふえました。' },
  { id: 'sekken', name: '石けん', ref: 'game:tomarenai', ask: '（角を曲がるたびに、少し小さくなっています）', say: 'すべりだしたら、壁まで待つしかありません。', done: '（泡になりました。いい香りだと言われています）' },
  { id: 'makura', name: '枕を持った人', ref: 'game:makura-nage', ask: '枕を投げたら、投げたとおりに返ってきました。', say: 'しっ。電気を消して。先生が来ます。', done: 'やさしく投げました。やさしく来て、そのまま寝ました。' },
  { id: 'mori', name: '中継の森さん', ref: 'game:genba-no-mori', ask: '返事をすると、もう次の話になっています。', say: '（3秒後）……はい！　聞こえています！', done: '（3秒後）……はい！　よろしくお願いします！' },
  { id: 'bijutsu', name: '美術館の人', ref: 'game:sawaranaide', ask: '「さわらないで」と書くほど、手形がふえます。', say: 'さわらないでください。……いま、さわりましたね？', done: '「さわってください」に書きかえました。だれも来ません。' },
  { id: 'shutsuen', name: 'テレビの人', ref: 'game:terebi', ask: '見られていない時間の、顔の作り方が分かりません。', say: 'いったん、CMです。', done: '消してもらいました。やっと、あくびができました。' },
  { id: 'udegumi', name: '腕を組んだ人', ref: 'game:ore-nara', ask: '口を出したら、「ではお願いします」と言われた。', say: '俺ならこうするね。……いや、やるとは言ってない。', done: 'やってみた。むこうが腕を組んで見ている。' },
];

export interface Talk {
  who: Townsman;
  /** In their order; `stranger`: from a house this visitor has not been to. */
  answers: readonly { who: Townsman; stranger: boolean }[];
  /** Somebody else has a trouble, too. */
  more: boolean;
}

const shuffled = <T extends { id: string }>(list: readonly T[], seed: string): T[] => [...list].sort((a, b) => hashString(seed + a.id) - hashString(seed + b.id) || (a.id < b.id ? -1 : 1));

/**
 * The talk before this house today. `met`: the houses this visitor has been to, `here` among them.
 * Null while nobody has come out yet. `turn`: the first talk is that of the page's own house, then the others have theirs.
 * `heard`: who has answered since the visitor came; the same answer twice is no longer funny, so they stay away while others are left.
 */
export function talkOf(here: string | undefined, met: ReadonlySet<string>, day: string, turn = 0, heard: ReadonlySet<string> = new Set()): Talk | null {
  const inTurn = shuffled(TOWNSPEOPLE.filter((p) => met.has(p.ref) && p.id !== ALWAYS), day).sort((a, b) => Number(b.ref === here) - Number(a.ref === here));
  const who = inTurn[turn % inTurn.length];
  if (!who) return null;
  const seed = `${day}/${turn}`;
  const fresh = (p: Townsman) => !heard.has(p.id);
  // The AI fills in where the visitor knows too few.
  const friends = [...shuffled(inTurn.filter((p) => p !== who), seed), TOWNSPEOPLE.find((p) => p.id === ALWAYS)!];
  const strangers = shuffled(TOWNSPEOPLE.filter((p) => p.id !== ALWAYS && !met.has(p.ref)), `${seed}?`);
  const first = friends.filter(fresh).slice(0, ASKED - 1);
  const last = [...strangers.filter(fresh), ...strangers.filter((p) => !fresh(p))].slice(0, ASKED - first.length);
  const rest = friends.filter((p) => !first.includes(p)).slice(0, ASKED - first.length - last.length);
  return { who, more: inTurn.length > 1, answers: [...first.map((p) => ({ who: p, stranger: false })), ...rest.map((p) => ({ who: p, stranger: false })), ...last.map((p) => ({ who: p, stranger: true }))] };
}
