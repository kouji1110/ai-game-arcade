/**
 * The index of the whole site, like the one at the back of a book (`/sagasu/sakuin/`).
 * Written by hand: under a word, what one does with it in each work, and other words to see.
 * Never an answer or an ending. One word a line: 「よみ|見出し|すること>場所; … |→ほかの見出し」.
 */
const TEXT = `
あくび|あくび|うつして団地を眠らせる>games/oyasumi-danchi; 合唱の人がしはじめたら、急いで振る>games/shikisha-kame
あし|足|くすぐって、だれのかを当てる>games/kono-ashi; 線を2本つけると生える>games/rakugaki-aruku; 動かないのでまわりを掃除する>stories/ashi-ga-ugokanai; かわりばんこに歩く>damashie/ashi|こたつ
あな|穴|12km下まで米つぶを落とす>zukan/ana
あめ|雨|降る確率を言いきる>games/kousui-kakuritsu; ガラスで降る>zukan/hd189733b; あがった夜の22時>gallery/ameagari-nijuniji|傘
あやまる|謝る|代わりに行く>stories/kawari-ni-ayamarimasu-01; やめさせる原稿を書く>stories/kanpai-no-mae-ni-sanpun
あり|アリ|1万歩あるかせる>lab/ari
いえ|家|柱を1本だけ持っていく>stories/hyakunijuu-made; 55年直しつづける>stories/rokujou-wo-hanbun; もう無いので道を電話で聞く>games/mou-nai-mise; 家具が入るか先に回してみる>tools/kagu; 夜中によその人が「おかえり」と言う>stories/douzo-goyukkuri
うそ|うそ|20分で行ける道順でつく>games/tabeta-no-wa; 5つの記録に1行だけまざる>mysteries/uso/bucho; 言っていないのに広まる>games/sonna-koto; となりの数字にばれる>stories/tokuni-nashi
うみ|海|計算だけで朝にする>gallery/oki-no-asa; 5年間なにも食べない虫がいる>zukan/umi/gusokumushi; 線1本でわたる>gallery/yakan-kara
えき|駅|どこで降りる人かをおぼえる>games/oriru-eki; 3分だけ先に来年になる>stories/sanpun-dake-rainen; 左の手袋がとどく>stories/shuuten-no-wasuremono-01; 影だけが本音でおどる>gallery/ekimae-machiawase|電車
えほう|恵方|まっすぐ進むと何があるか、食べながら見る>tools/ehou
えれべえたあ|エレベーター|まちがえて6階で降りる>stories/nanakai-de; 真上から見る>stories/teiin-9mei; 止まったので階段をおりる>stories/juunikai-kara; 上りと下り、先に来るのを当てる>lab/erebeta
おしいれ|押し入れ|すきまなくしまう>games/oshiire; 大人が1人ずつかくれに来る>stories/oshiire-manin
えんぴつ|鉛筆|前の持ち主がどんな人か、線から当てる>stories/hoshi-hitotsu; 線を引いて友だちに貸す>stories/nanakai-de
おおみそか|大みそか|さいごの60秒を数える>machi/saigo-no-1pun; 財布ひとつで年を越す>games/otsuri; 4日ぶんの列が倒れ終わる>gallery/domino; みかんが1つ足りない>stories/mikan-ga-hitotsu
おつり|おつり|小銭がいちばん少なくなるように払う>games/otsuri; 六地蔵の前で値切る>stories/negiri-jizo
おでん|おでん|夜中の2時まで煮る>games/yofuke-oden
おにぎり|おにぎり|鼻の前に出すと夢に出る>games/hatsuyume
かい|貝|もようが日記になっている>gallery/kaigara-no-nikki; 鉄のうろこを着る>zukan/umi/scalyfoot
かいらんばん|回覧板|ひと筆がきでとどける>games/kairanban; 1軒だけとばす>stories/goban-wo-tobashite
かがみ|鏡|中へ1枚入ると1年前になる>gallery/awase-kagami
かぎ|鍵|しめたかどうかを忘れない>tools/kagi; だれも住んでいない部屋をあける>stories/keshita-kadouka; 全員ぶんそろうと、くじがあく>tools/kuji
かげ|影|ふまれた人が鬼になる>games/kagefumi; 前からはねこ、横からはさかな>games/mae-neko-yoko-sakana; 一年でいちばん長い日>gallery/toji-no-kage; 目の前のかべで走りだす>games/ugoitenaimon
かさ|傘|相手をぬらさずに2人で入る>games/aiaigasa; 何本あればぬれないか>lab/kasa; 黒いのが17本ならぶ>stories/shuuten-no-wasuremono-02
かぜ|風|吹かせて願いをかなえる>games/kami-no-kaze; 凧で字を書く>games/takoage; 塩つぶの1辺に13,000個ならぶほうのかぜ>zukan/mikuro/kaze
かぞく|家族|年に1枚だけ写真にとる>games/ganjitsu-ichimai; 10秒でくずれる>games/self-timer; 無罪のほうがはずかしい>games/muzai-no-houga; 電話が切れない>stories/jaane-kara-saki; だれだったかを調べる>tools/shinseki; 離れていても毎日1つ顔を作る>tools/kao-hanbun
かみ|紙|折っていらない字をかくす>games/otta-dake; たたんで1回だけ切る>games/monkiri-gata; 金魚の形にやぶれる>games/poi-ichimai; ペン売り場で同じ名前を書く>stories/tameshigaki; 箱を45度回して包む>tools/tsutsumi
まえがみ|前髪|あと5ミリだけ切る>games/ato-go-miri
かめ|カメ|1歩に10年かける>games/ippo-juunen; 1拍めの手を上げたまま待たせる>games/shikisha-kame; 戻る時刻に座ぶとんに着く>tools/riseki; スマホの画面の穴から出てくる>tools/tatsu; 橋のむこうで見つかる>mysteries/uso/bucho; 消える場所がある>damashie/ana; 何を言っても1ミリも動かない>tools/stamp
かに|カニ|知らない人がむいて皿にのせてくれる>stories/tonari-no-shinseki; 飼い主が眠気とたたかう>games/nete-nai
かお|顔|目かくしで作る>games/fukuwarai; のり巻きを切ると出る>games/norimaki; 夜、毛穴から出てきて歩く>zukan/mikuro/kaodani; さかさまで2つならぶ>damashie/kao; 半分だけ押して送る>tools/kao-hanbun
かるた|かるた|ぜんぶ「か」で始まる>games/zenbu-ka
き|木|となりに人をおくと「休」になる>games/ki-no-tonari; 切り株の輪で何があったかを読む>gallery/kirikabu
きって|切手|もうない国のをあつめる>gallery/nakunatta-kuni
きんぎょ|金魚|紙1枚で何匹もすくう>games/poi-ichimai|紙
くじ|くじ|大吉が出るまで引く人ばかり>lab/omikuji; ずるができないようにする>tools/kuji; どの線をえらぶか>lab/amidakuji
くつ|靴|どの箱に入れたかをおぼえる>games/gesokuban; 編んだ靴下を本人にはかせる>games/kono-ashi
くるま|車|1台に電話して渋滞を消す>games/jutai-wo-kesu; うしろの席で寝たふりをする>games/futon-made; 前の持ち主が行った所へ行く>stories/mokutekichi; 雪をいつも左へ置いていく>games/yuki-okanaide; 渋滞の町に近道を1本つくる>lab/michi
けえき|ケーキ|切った人がさいごに取る>games/kitta-hito; 無事に持って帰る>games/cake-wa-buji; 5人で同じに切る>tools/cake; 終点に1箱とどく>stories/shuuten-no-wasuremono-03
こおり|氷|下で鯉が泳ぐ>gallery/koori-no-shita
こたつ|こたつ|だれか1人だけが出る>games/kotatsu-kara; どちらが細長いか>damashie/kotatsu; 中の足をくすぐる>games/kono-ashi
ごめん|「ごめん」|→|謝る
さいふ|財布|→|おつり
さかな|魚|いないはずのプールに1匹いる>mysteries/uso/funa; 頭がすけている>zukan/umi/demenigisu; 自分で自分を結ぶ>zukan/musubi/nuta
やまびこ|山びこ|ばあちゃんに「もちある？」と伝える>games/yamabiko-denwa
さら|皿|割れてから組み立てる>games/warete-kara
しお|塩|何回割っても四角い>zukan/mikuro/shio
しゃしん|写真|止まっている人にピントを合わせると動く>games/pinto-ga-au-to; 遠くの人を手のひらに乗せる>tools/tenohira; 画面のコップが立っているように撮る>tools/tatsu; だれの顔もかくさずにならぶ>tools/shugo-shashin
じゃんけん|じゃんけん|0.2秒までなら、おくれて出す>games/atodashi; 10人でやって1回で決まるか>lab/janken; 1年つづけて逆転は何回か>lab/gyakuten
ちょうじ|弔辞|生きているうちに直す>stories/chouji-no-naoshi
すごろく|すごろく|妹を勝たせる>games/imouto-sugoroku
すなどけい|砂時計|4分と7分で3分をはかる>games/sanpun-hakarenai
せき|席|みんなの希望をかなえる>games/sekigae; 直すたびに動く人がいる>stories/kido-san-no-seki; 1人めがまちがえてすわる>lab/seki; 窓側から町の明かりを押す>gallery/madogawa-no-seki
せっけん|石けん|止まれないまま運ぶ>games/tomarenai; はじいて銭湯の客をすべらせる>games/sekken-suberi
せんとう|銭湯|さいごの日に封筒が消える>mysteries/shimaiyu-no-yoru; 煙突がかたむいて見える>damashie/tou|石けん・靴
そば|そば|端と端を結ぶと輪がいくつできるか>lab/soba; 見本のえびに歯の跡がつく>mysteries/uso/ebi
そうじ|掃除|さっきの自分に手伝ってもらう>games/hitori-osouji; お客さんに見える所だけやる>tools/mieru-dake; 終わっているか、玄関に立って見る>damashie/genkan|足
まつたけ|松茸|場所を言わずに亡くなる>stories/matsutake-no-basho
たぬき|たぬき|通ると「た」がぬける>games/tanuki-ga-tooru; 宴会に2匹まざっている>games/yoyaku-gomei
てがみ|手紙|本音をたてにかくす>tools/tegami; かくれた本音を読む>games/tateyomi; 折って「会いたい」にする>games/otta-dake; ドアに貼ってやりとりする>stories/fuzaihyou-no-ura
てぶくろ|手袋|左だけが2つ見つかる>mysteries/uso/tebukuro; 毎週木曜にとどく>stories/shuuten-no-wasuremono-01
てれび|テレビ|切っているあいだ中の人が休む>games/terebi; 時代劇のあとの天気予報が雨雲を斬る>games/terebi; 文句を言うと監督が帰ってしまう>games/ore-kantoku; 返事が1問おくれてとどく>games/genba-no-mori
てん|点「、」|1つ打って貼り紙の意味を変える>games/uchidokoro
でんしゃ|電車|1本の線路ですれちがう>games/daiya; となりの人の本を横目で読む>games/oyayubi|駅
でんわ|電話|解約した母の番号からかかってくる>stories/haha-chigau-hito; トミさんに相づちを打つ>games/nagadenwa; 毎晩8時にまちがえる>mysteries/uso/hachiji; 住所を言えない>stories/tabakoya-no-kado
どあ|ドア|なってしまう>games/jidou-door; 替えるか、替えないか>lab/monty-hall
とけい|時計|3分進んでいたのに、ひと晩だけ合う>mysteries/uso/tokei; 百あまりがいっせいに鳴る>mysteries/saigo-no-juji; サビを0時に合わせる>tools/reiji|砂時計
どみの|ドミノ|4日かけてたおれる>gallery/domino
なまえ|名前|放送で言えない>stories/otsuresama; Wi-Fiにつけて文句を言う>stories/tonari-no-wifi; 1字入れかえて別の品物にする>games/ichijiya; スマホの光で、紙になぞって書く>tools/nazori
にゅうす|ニュース|机の下に寝まきをはいている>games/terebi
ねこ|ねこ|かべの下の戸から来る>games/kabe-don; ひざで寝ているので立てない>games/hiza-neko; 背中に町がある>gallery/neko-no-ue; ひなたに1匹ずつ寝かせる>games/hinata-neko; 砂の庭に穴をほる>gallery/suna-no-niwa; ずっとこっちを見る>damashie/neko; 起こさないでくださいと書いてある>games/sawaranaide
ねる|寝る|ふりをする>games/futon-made; 毛布を取り合う>games/mofu-no-toriai; 何人ならべるか>tools/futon; 目をつぶると棚の物が動く>gallery/me-wo-tsuburu
ばす|バス|10分おきに来るのを待つ>lab/bus; 知らない町に来る>gallery/shiranai-teiryujo
はんにん|犯人|親指の下にいる>games/oyayubi; プリンを食べた自分>games/tabeta-no-wa
ひつじ|羊|2027匹で1匹になる>tools/nenga; 歩いて年賀状をとどける>tools/aruku-nenga
ぶちょう|部長|→|カメ
ふくぶくろ|福袋|売れ残りで笑わせる>games/uri-nokori; だれもいらない物が1つ入る>tools/fukubukuro
ふとん|ふとん|→|寝る・まくら
ぷりん|プリン|食べたのは私です>games/tabeta-no-wa; 冷蔵庫から消えて裁判になる>games/muzai-no-houga; 課長が食べたことになる>games/sonna-koto
へんじ|返事|予測変換だけで書く>games/yosoku-henkan; 冷たく見えないか先に読む>tools/tsumetaku-mienai; 既読をつけずにすます>games/kidoku-tsukezu
ほし|星|1つしかつけない人>stories/hoshi-hitotsu; 1秒に716回まわる>zukan/pulsar; ラグビーボールの形になる>zukan/haumea
ぼたん|ボタン|解約だけが見つからない>games/kaiyaku
まいご|迷子|7人つれて歩く>games/maigo-kakari; 52歳>stories/maigo-gojuunisai
まくら|まくら|投げかたをまねされる>games/makura-nage; 小さい字で話が進む>stories/kojin-no-kansou
まど|窓|くもりを指でふく>gallery/kumori-garasu; 1分に1つ明かりがつく>gallery/machi-1440
みかん|みかん|1つ足りない>stories/mikan-ga-hitotsu; 光だけでかく>gallery/kotatsu-no-mikan; いちばん大きいのを取る>lab/mikan; ねこがいるのでとどかない>games/hiza-neko
みち|道|同じほうによけてしまう>games/sumimasen; 縦に3メートル切る>gallery/jimen-no-danmen|車
むし|虫|→|アリ・海
もち|もち|つく人ではなく返す人になる>games/mochi-wo-kaesu; 5人ぶんか4人ぶんかで数字が上がる>stories/tokuni-nashi-2; のびつづける上をカメが歩く>lab/nobiru-mochi
やかん|やかん|湯気が海をこえて帰ってくる>gallery/yakan-kara; 鳴ったら、だれかが出る>games/kotatsu-kara
ゆき|雪|左に置くと投げ返される>games/yuki-okanaide; 足あとの上下で順番を当てる>games/yuki-no-ashiato; 1粒もなくならない>games/kotei-yukigassen; 空のどこで育ったか>gallery/yuki-no-michi; だるまが1つふえる>mysteries/uso/yukidaruma
えま|絵馬|めくるなと書いてあるのでめくる>stories/kamisama-wa-ue-kara
りょうり|料理|→|おでん・そば・もち
れいぞうこ|冷蔵庫|まん中に国境線を引く>stories/reizouko-no-kokkyou|プリン
れしいと|レシート|12枚で人が分かる>stories/tantou-fujiwara
れつ|列|あと何分かを計る>tools/gyouretsu; 文句を言うと係にされる>games/ore-nara
ろうそく|ろうそく|すきま風で片方だけとける>gallery/rousoku
わすれもの|忘れもの|→|手袋・傘・ケーキ
まける|負ける|気づかれないように>games/wazato-maketa; 負ける遊びを2つまぜる>lab/make-make; きのうの自分に>games/kinou-no-jibun
わりかん|割り勘|もめない>tools/warikan; いちども守られない約束をする>stories/koko-wa-watashi
でんき|電気|落ちる前に、落ちると分かる>tools/breaker; 階段のがつかない>stories/kawari-ni-ayamarimasu-07
ふね|船|速さをひもではかる>zukan/musubi/fune; ほどけない輪でつなぐ>zukan/musubi/moyai
ひも|ひも|引くとほどけるように結ぶ>zukan/musubi/chou; 地球をひと回りさせる>lab/himo; しまっただけでからまる>zukan/musubi/iyahon
はくしゅ|拍手|最初の1人を仕事にする>stories/saisho-no-hakushu; だれも合図しないのにそろう>lab/hakushu
とらんぷ|トランプ|何回きれば、まざるか>lab/kiru; ルールを先に決めておく>tools/daifugo
さいころ|サイコロ|いちばん強いのをえらぶ>lab/saikoro|すごろく
たんじょうび|誕生日|同じ人が何人目で出るか>lab/tanjobi; 次のキリのいい日まで走る>tools/kiriban
たこ|凧|空に「へのへのもへじ」を書く>games/takoage; 糸の先をたどる>damashie/tako
おちる|落ちる|12分かかる>zukan/miranda; まっすぐ落ちているか見る>damashie/mari
まち|町|どこか1か所が変わりつづける>damashie/kawaru
からおけ|カラオケ|だれも歌っていないのに点が出る>lives/romel-cagas#age-4
らくだ|ラクダ|持ち主が結婚を申しこむ>lives/mulu-wolde#age-51
まどをたたく|窓をたたく|人を起こしてお金をもらう>lives/harold-clegg#age-19|窓
かね|鐘|1人1回つく>kane; 108回めの人の前で箱が空になる>stories/mikan-ga-hitotsu
にっき|日記|あしたの人と書く>nikki; ロボット掃除機がつける>stories/ashi-ga-ugokanai; 年輪で読む>gallery/kirikabu
しんぶん|新聞|1文字ずつ切り抜く>tools/yokokujou; タテのカギとヨコのカギで話す>stories/tate-wa-otto; うちの小さな出来事が一面にのる>shinbun/gougai
しょうぎ|将棋|1年に1手だけ指す>stories/shogatsu-ni-itte
おちゃ|お茶|家族の好みにつぎ分ける>games/ichihaime
のりまき|のり巻き|→|顔
ころぶ|ころぶ|何百回もころんで歩く>games/rakugaki-aruku; 床にすべってもらう>games/suberu-koto-ni|石けん
しりとり|しりとり|「ん」でも終わらない>games/shiritori
じゅうびょう|10秒|話しかけられながら数える>games/juubyou-damatte; 走って写真に入る>games/self-timer
おせち|おせち|役ができるように置く>games/jubako-zume
ひ|火|消し忘れた家を起こして回る>games/yomawari|ろうそく
おはじき|おはじき|止まった2枚のあいだに指を通す>games/engawa-ohajiki
てえぷ|テープ|はしが見つからない>games/tape-no-hashi; 冷蔵庫のまん中に貼る>stories/reizouko-no-kokkyou
かいぎ|会議|前回の確認から始まる>stories/zenkai-no-gijiroku
まいく|マイク|切り忘れて町じゅうに聞こえる>stories/maiku-haittemasu
ぴあの|ピアノ|こわす家で音を合わせる>stories/kaitai-mae-no-chouritsu; 「やめて」とWi-Fiに書く>stories/tonari-no-wifi
ぷれぜんと|プレゼント|交換で自分のがもどってくる>lab/koukan; 暗い部屋の枕もとまで運ぶ>games/santa-no-shitami
そうめん|そうめん|分かれ目で数を合わせる>games/nagashi-somen
だるま|だるま|落ちた所から巻きもどす>games/moto-wa
ねんがじょう|年賀状|羊が歩いてとどける>tools/aruku-nenga; 1回だけ出し忘れると何年つづくか>lab/nengajo; 電車の席に束で残される>stories/shuuten-no-wasuremono-04
おとしだま|お年玉|全部でいくらになるか、先に知る>tools/otoshidama; お札が舌になる袋に入れる>tools/pochibukuro
はつひので|初日の出|2回見る>tools/hatsuhinode
かきぞめ|書き初め|迷うとにじむ>tools/kakizome
はりがみ|貼り紙|何メートル先から読めるか>tools/harigami; 点を1つ打って意味を変える>games/uchidokoro
はこ|箱|あと何センチ切れば安く送れるか>tools/hako; 100人が自分の番号をさがす>lab/hako|紙
そうべつかい|送別会|渡す人からよく選ぶ>stories/ii-soubetsukai
ぼうねんかい|忘年会|一本締めがそろうまで帰れない>stories/shimarimasen; 気づかれないように1人ずつ帰る>gallery/osaki-ni
かいしゃ|会社|1人を帰すと、つられて帰る>gallery/osaki-ni; 記憶が消える前に引き継ぐ>games/hikitsugi-memo
せんたく|洗濯物|干し方から30軒の暮らしを見る>gallery/danchi-monohoshi; 二十四時間あいている店で待つ>stories/nijuuyojikan-eigyou
にもの|煮物|食べていないのに、ほめる>stories/oishikatta-desu
ふりがな|ふりがな|3年生が学校のおたよりにつける>stories/furigana-wa-boku
じまく|字幕|お雑煮が「王族に」になる>stories/jimaku-wa-jidou
えいが|映画|画面を言葉だけで伝える>stories/kikoeru-eiga; 4分おきに次の1本が始まる>eiga
ひきだし|引き出し|知らない人のを、上から取り出す>gallery/dareka-no-hikidashi
けいと|毛糸|好きな言葉を編みこむ>gallery/hodoite-amu
まんざい|漫才|相方の話に、1回だけつっこむ>games/tsukkomi
といれっとぺえぱあ|トイレットペーパー|まん中の穴だけを見る>zukan/ana
みずたまり|水たまり|もうない町がうつる>gallery/mizutamari
しま|島|放したらくがきが1万年くらす>games/ichiman-nen; 海図にないのに測る>gallery/mumeito-sokuryozu
やま|山|上のほうだけ、先に朝になる>gallery/yama-no-asa|山びこ
こっぷ|コップ|スマホの上に立たせる>tools/tatsu; 水のむこうのレモンがゆがむ>gallery/asa-no-mizu
まあじゃん|麻雀|テレビに文句を言うと、かわらされる>games/ore-nara-mahjong
かんじ|漢字|まんなかの1字を当てる>games/mannaka-no-ji; となりに人をおくと別の字になる>games/ki-no-tonari|ふりがな
わすれる|忘れる|覚えておけるのは3つだけ>games/tojinaide; 謝りに行ったら相手が覚えていない>stories/kawari-ni-ayamarimasu-02; 開くたびに1行へる>stories/yomu-tabi-ni-ichigyou
つうやく|通訳|料理の言葉だけでやりとげる>stories/yowabi-de-suenagaku
はちせんえん|八千円|渡したはずなのに足りない>stories/watashimashita-yo
かんらんしゃ|観覧車|閉まった夜にひと回りする>mysteries/uso/kanransha
じてんしゃ|自転車|川から帰ってくる>mysteries/uso/jitensha
がちゃ|ガチャ|10種類そろうまで回す>lab/gacha
だいこん|大根|干したら何キロになるか>lab/daikon; むいた帯を向かいの家までのばす>games/katsuramuki
せんきょ|選挙|同じ票のまま、数え方で勝つ人が変わる>lab/senkyo; あっちとこっちで、ちがう約束をする>games/iikao
ともだち|友だち|自分より多いかどうか>lab/tomodachi; 何て答えたか当ててもらう>tools/atete
たこやき|たこ焼き|何個あるか数える>damashie/takoyaki
かざぐるま|かざぐるま|回っているのか、たしかめる>damashie/kazaguruma
つき|月|餃子の形をしている>zukan/pan; スポンジのように穴だらけ>zukan/hyperion; 半分だけ黒い>zukan/iapetus|星
くまむし|クマムシ|8本足で大ねぼうする>zukan/mikuro/kumamushi
`;

export interface SakuinItem { do: string; at: string }
export interface SakuinWord { yomi: string; word: string; items: SakuinItem[]; see: string[] }
export interface SakuinRow { row: string; words: SakuinWord[] }

const ROWS = ['あいうえお', 'かきくけこ', 'さしすせそ', 'たちつてと', 'なにぬねの', 'はひふへほ', 'まみむめも', 'やゆよ', 'らりるれろ', 'わをん'];
/** 「ば」 → 「は」: an index does not mind the marks. */
const plain = (kana: string) => kana.normalize('NFD').replace(/[\u3099\u309a]/g, '').normalize('NFC');

const wordOf = (line: string): SakuinWord => {
  const [yomi = '', word = '', first = '', second = ''] = line.split('|');
  const items = first === '→' ? [] : first.split('; ').map((x) => {
    const cut = x.indexOf('>');
    return { do: x.slice(0, cut), at: x.slice(cut + 1) };
  });
  return { yomi, word, items, see: second ? second.split('・') : [] };
};

export const SAKUIN: readonly SakuinWord[] = TEXT.trim().split('\n').map(wordOf)
  .toSorted((a, b) => (plain(a.yomi) < plain(b.yomi) ? -1 : plain(a.yomi) > plain(b.yomi) ? 1 : 0));

/** The words by the rows of the kana table; a row without words is left out. */
export const sakuinRows = (): SakuinRow[] =>
  ROWS.map((row) => ({ row: row[0]!, words: SAKUIN.filter((w) => row.includes(plain(w.yomi)[0] ?? '')) })).filter((r) => r.words.length);
