import type { Idea } from './nanpun';

/**
 * What 「いま、何分ありますか」 can put in a plan. `say` tells how to enjoy the work with those
 * people, and a work is offered only to the people it has a line for. Never an answer or an ending.
 */
export const IDEAS: readonly Idea[] = [
  // ---- すぐ始まる、体で遊ぶもの
  { ref: 'game:mofu-no-toriai', min: 5, feel: 'action', say: { kodomo: '親子で1枚の毛布を取り合います。ねこが寝ている所は動きません。', futari: 'スマホ1台で、かわりばんこに引っぱります。', minna: '勝った人が残る、勝ちぬき戦で。' } },
  { ref: 'game:kotatsu-kara', min: 4, feel: 'action', say: { hitori: '父の「もぞもぞ」は、半分うそ。じいちゃんの「どっこい」は本当です。', kodomo: 'スマホをまん中に。指をはなした人が、こたつから出ていきます。', futari: '行くか、待つか。相手の顔を見ていてかまいません。', minna: '3人から5人で1台。点の低い人には、本当の用事が出ます。' } },
  { ref: 'game:poi-ichimai', min: 3, feel: 'action', say: { hitori: '紙のポイが1枚だけ。やぶれたら、おしまいです。', kodomo: 'すくえた数を、いっしょに声に出して数えます。', futari: 'ポイは1人1枚。多くすくえたほうの勝ち。', minna: 'ポイは1人1枚。やぶれたら、次の人へまわします。' } },
  { ref: 'game:takoage', min: 4, feel: 'action', say: { kodomo: '糸が赤くなったら、はなす。となりで教えてあげてください。', futari: '元日、二日、三日。1日ずつ交代であげます。', minna: '元日、二日、三日。1日ごとに、あげる人をかえます。' } },
  { ref: 'game:engawa-ohajiki', min: 3, feel: 'action', say: { hitori: 'ほかの1枚だけに当てたら、もらえます。', kodomo: 'うしろへ引っぱって、はなす。1回ずつ交代で。', futari: '1回はじいたら、相手の番。失敗させたほうの勝ち。', minna: '1回はじいたら、となりの人へ。失敗した人がお茶をいれます。' } },
  { ref: 'game:yomawari', min: 4, feel: 'action', say: { hitori: 'おじさんが打ったとおりに、打ち返します。', kodomo: 'おじさんのリズムを聞いて、手をたたいてから押すと合います。' } },
  { ref: 'game:oyasumi-danchi', min: 3, feel: 'action', say: { kodomo: 'あくびをした窓をトン。先に見つけたほうが押します。', futari: '15部屋を、右と左で半分ずつ受けもちます。' } },
  { ref: 'game:jidou-door', min: 4, feel: 'action', say: { hitori: '自動ドアになって、朝6時まで開けたり閉めたりします。' } },
  { ref: 'game:jutai-wo-kesu', min: 3, feel: 'action', say: { hitori: '早めにアクセルをはなす。それだけで、うしろの24台が動きだします。' } },
  { ref: 'game:nagadenwa', min: 5, feel: 'action', say: { hitori: '大家さんの長い電話に、「へえ！」「あらまあ」で付き合います。', futari: '1人が大家さんの役で、文を声に出して読みます。' } },
  { ref: 'game:gesokuban', min: 6, feel: 'action', say: { hitori: 'だれの靴を、どの箱に入れたか。', futari: 'お客をおぼえる人と、箱の番号をおぼえる人に分かれます。' } },
  { ref: 'game:ganjitsu-ichimai', min: 8, feel: 'action', say: { hitori: '家族の写真を、年に1枚だけ。10年ぶん撮ります。', futari: '1年ずつ交代で撮ります。最後のアルバムは、2人のものです。', minna: 'シャッターは1年ずつ交代。「こっち見て！」は全員で言います。' } },
  { ref: 'game:yoyaku-gomei', min: 6, feel: 'think', say: { hitori: '7人のうち2匹がたぬき。6人の話を聞いて、票を入れます。', futari: '1台を2人で見て、だれに入れるか、小声で決めます。', minna: '全員で1人の幹事になって、票を多数決で決めます。' } },
  { ref: 'game:muzai-no-houga', min: 15, feel: 'word', say: { minna: '1人が被告人、ほかの人が決める。スマホは、まわして使います。' } },
  // ---- 考えるもの
  { ref: 'game:yuki-no-ashiato', min: 5, feel: 'think', say: { hitori: '重なった足あとの、上にあるほうが、あと。', kodomo: 'いちばん上の足あとはどれか、いっしょにさがします。', futari: '分かっても言わずに、「せーの」で指をさします。' } },
  { ref: 'game:hinata-neko', min: 5, feel: 'think', say: { hitori: 'ひなたに、ねこを1匹ずつ。考えれば、かならず決まります。' } },
  { ref: 'game:oshiire', min: 5, feel: 'think', say: { hitori: 'ふとんも箱も、すきまなく。入れる順番がすべてです。' } },
  { ref: 'game:sekigae', min: 6, feel: 'think', say: { hitori: '全員の希望がかなう席順は、1とおりだけです。' } },
  { ref: 'game:nagashi-somen', min: 5, feel: 'think', say: { hitori: '分かれ目を切りかえて、注文どおりの本数をお椀へ。' } },
  { ref: 'game:kairanban', min: 4, feel: 'think', say: { hitori: '全部の家に1回ずつ。長話の家は、最後に。', futari: '行きづまったら、指を交代します。' } },
  { ref: 'game:otsuri', min: 4, feel: 'think', say: { hitori: '多めに出すと、小銭が減ります。あの払い方です。', futari: '1問ずつ交代。小銭をよけいに残したほうの負け。' } },
  { ref: 'game:hitori-osouji', min: 6, feel: 'think', say: { hitori: '手伝ってくれるのは、さっきの自分だけです。', futari: '1人目の動きは1人目が、2人目の動きは2人目が決めます。' } },
  { ref: 'game:mae-neko-yoko-sakana', min: 6, feel: 'think', say: { hitori: '前から見るとねこ、横から見るとさかな。けずれるだけ、けずります。' } },
  { ref: 'game:daiya', min: 10, feel: 'think', say: { hitori: '電車の時刻を1分ずつずらします。少し時間がある人へ。' } },
  { ref: 'game:kousui-kakuritsu', min: 5, feel: 'think', say: { hitori: '「50%」と言えば無難です。言い切れるかどうか。', futari: '雨か晴れかで意見が割れたら、あいだの数字にします。', minna: '全員が数字を言ってから、まん中の人の数字にします。' } },
  { ref: 'game:kotei-yukigassen', min: 12, feel: 'think', say: { hitori: '投げる前に、どこが危ないかを読む雪合戦です。', futari: '1人が作戦、1人が操作。作戦の人は、画面にさわれません。' } },
  { ref: 'game:sekken-suberi', min: 6, feel: 'think', say: { hitori: 'すべりだした石けんは、何かに当たるまで止まりません。' } },
  { ref: 'game:jubako-zume', min: 5, feel: 'think', say: { hitori: 'おせちの札を、縦と横の役がそろうようにつめます。' } },
  { ref: 'game:yofuke-oden', min: 10, feel: 'think', say: { hitori: '出した具で、常連の思い出す話が変わります。1晩で6つまで。' } },
  { ref: 'game:kaiyaku', min: 10, feel: 'think', say: { hitori: '解約ボタンをさがすゲーム。980円を取りもどします。', futari: '1人が押して、1人が横から止めます。', minna: '大きい画面で。「そこじゃない」と言う係が多いほど楽しめます。' } },
  // ---- ことばで遊ぶもの
  { ref: 'game:mannaka-no-ji', min: 4, feel: 'word', say: { hitori: 'まんなかに1字入れて、熟語を4つ作ります。', futari: '先に声に出したほうが、押せます。', minna: 'いちばん先に声に出した人に、1点。5問で勝負です。' } },
  { ref: 'game:ichijiya', min: 5, feel: 'word', say: { hitori: '「ねこ」の1字を入れかえて「たこ」に。たなの品物を作りかえます。', futari: '次の1手を、交代で決めます。', minna: '画面をまん中に置いて、次の1手を順番に言います。' } },
  { ref: 'game:tateyomi', min: 8, feel: 'word', say: { hitori: '1行の字数を変えると、手紙にかくれた本音が出てきます。' } },
  { ref: 'game:yosoku-henkan', min: 6, feel: 'word', say: { hitori: '前の持ち主の予測変換だけで、返事をします。', minna: '返事は全員で相談。送る前に、1人が声に出して読みます。' } },
  { ref: 'game:kidoku-tsukezu', min: 8, feel: 'word', say: { hitori: '既読をつけずに、集合時間を当てます。' } },
  { ref: 'game:tojinaide', min: 8, feel: 'word', say: { hitori: 'ページのほうから、話しかけてきます。' } },
  { ref: 'game:hikitsugi-memo', min: 8, feel: 'word', say: { hitori: '3時間で記憶が消えるAIになって、次の自分にメモを残します。' } },
  // ---- ミステリー
  { ref: 'uso:yukidaruma', min: 10, feel: 'solve', say: { hitori: '足あとのない雪だるま。うそは、1行だけです。', futari: '1人が人の話、もう1人が記録を読んで、つき合わせます。' } },
  { ref: 'uso:funa', min: 10, feel: 'solve', say: { hitori: '全員の話の中に、うそが1つだけあります。', futari: '分かっても言わずに、紙に書いて同時に見せます。', minna: '1人が記録を読みあげて、ほかの全員がうそをさがします。' } },
  { ref: 'uso:bucho', min: 10, feel: 'solve', say: { hitori: 'カメの甲羅を2色に塗ったのは、だれでしょう。', futari: '証言を1人ずつ分けて、本人になったつもりで読みあげます。' } },
  { ref: 'mystery:shimaiyu-no-yoru', min: 60, feel: 'solve', say: { minna: 'ちょうど3人なら、これ1本で。1人ずつ、ちがう秘密を持って話し合います。' } },
  // ---- 読むもの
  { ref: 'story:yoku-aru-goshitsumon', min: 5, feel: 'read', say: { hitori: '質問と答えを、上から順に読むだけ。急がずにどうぞ。' } },
  { ref: 'story:sanpun-dake-rainen', min: 5, feel: 'read', say: { hitori: '駅の時計だけが、3分早く来年になります。' } },
  { ref: 'story:goban-wo-tobashite', min: 6, feel: 'read', say: { hitori: '回覧板に書きこまれた、一言だけの話。' } },
  { ref: 'story:kaitai-mae-no-chouritsu', min: 7, feel: 'read', say: { hitori: '来週こわす家のピアノを、調律してほしいという依頼。' } },
  { ref: 'story:keshita-kadouka', min: 8, feel: 'read', say: { hitori: '夜の11時、もうだれも住んでいない部屋を開ける仕事。' } },
  { ref: 'story:douzo-goyukkuri', min: 9, feel: 'read', say: { hitori: 'よその家の居間で、とっさに「おかえり」と言ってしまった男の話。笑えます。', futari: '1人1役で、せりふを声に出して読みます。' } },
  { ref: 'story:jimaku-wa-jidou', min: 6, feel: 'read', say: { hitori: '機械がまちがえた字幕だけで読む、5年ぶんのお正月。', minna: '1人が、字幕のとおりに、まじめな声で読みあげます。' } },
  { ref: 'story:tonari-no-wifi', min: 12, feel: 'read', say: { hitori: '電波の名前しか出てこない小説。飲みものを用意して。' } },
  // ---- 見るもの
  { ref: 'film:lucia-berti', min: 4, feel: 'watch', say: { hitori: '85年を3分半で。電話のベルの数をおぼえていてください。', futari: 'ならんで見て、最後の電話がだれからかを話します。' } },
  { ref: 'film:aminata-diallo', min: 4, feel: 'watch', say: { hitori: 'ラジオの人になった女の子の、41年。', futari: '画面を横にして、音を出して見ます。' } },
  { ref: 'film:hayaokuri', min: 4, feel: 'watch', say: { hitori: 'みんなが同じ道を歩いて、年をとっていきます。', futari: 'いっしょに歩く1人を、それぞれえらんで見ます。' } },
  { ref: 'page:lives/futari', min: 6, feel: 'watch', say: { hitori: '同じ日を、2人の目で。10組、見くらべます。', futari: '1人1人ずつ受けもって、見えるものを言いあいます。', kodomo: '黄色いものは何かな、と言いながら絵を押します。' } },
  { ref: 'page:machi/bus', min: 7, feel: 'watch', say: { hitori: '窓の外を見ているだけで、町を1周します。', kodomo: '羊も、かかしも乗ってきます。次にだれが乗るか、当てっこします。', futari: '次の停留所で乗ってくるのがだれか、当てっこします。' } },
  { ref: 'page:machi/dekiru-made', min: 2, feel: 'watch', say: { hitori: '空き地に、町が建っていきます。', kodomo: '「いま、なにが建った？」と聞きながら見ます。' } },
  { ref: 'page:kane', min: 2, feel: 'touch', say: { hitori: '1回つくと、小さな煩悩が1つ。手ばなすか、持っておくか。', kodomo: '丸太を引いて、はなすとゴーンと鳴ります。', futari: '1人1回。出てきた煩悩を手ばなすかどうかは、相手が決めます。', minna: '1人1回ずつ。出てきた煩悩は、声に出して読みます。' } },
  { ref: 'page:radio/hako', min: 15, feel: 'watch', say: { hitori: '50通のおたよりを、新しいほうから。ながら聞きに向いています。', futari: 'クイズは、答えが先に出ます。問題を当てっこしながら聞きます。' } },
  { ref: 'page:shinbun', min: 2, feel: 'read', say: { hitori: '町の一面を読んで、つづきを投票で決めます。', minna: '1人が記事を読みあげて、投票は手をあげて決めます。' } },
  // ---- さわる絵
  { ref: 'art:kumori-garasu', min: 2, feel: 'touch', say: { hitori: 'くもった窓に、指で何か描きます。すぐにまたくもります。', kodomo: '「絵にさわる」を押して、指でおえかき。すぐにくもります。', futari: '1人が指で描いて、くもる前にもう1人が当てます。', minna: '指で描いて、くもる前に当ててもらいます。当てた人が、次に描く人。' } },
  { ref: 'art:hodoite-amu', min: 2, feel: 'touch', say: { hitori: '編み目にさわると、そこまでほどけて、別の柄になります。', kodomo: 'さわった所まで、毛糸がするするほどけます。' } },
  { ref: 'art:suna-no-niwa', min: 3, feel: 'touch', say: { hitori: '指で砂に筋を引きます。うまい・へたは、ありません。' } },
  { ref: 'art:kirikabu', min: 3, feel: 'touch', say: { hitori: '年輪をなぞると、その年のことが読めます。', futari: '自分の生まれた年くらいの輪を、交代でさがします。' } },
  { ref: 'art:ekimae-machiawase', min: 2, feel: 'touch', say: { hitori: 'すまして待つ人の、影だけが本音で動いています。', futari: '自分に似た影を、1人ずつえらびます。', minna: '自分に似た影を、1人ずつえらびます。' } },
  { ref: 'art:danchi-monohoshi', min: 3, feel: 'touch', say: { hitori: '「次の日」へ送ると、洗濯物から三十軒の暮らしが見えてきます。' } },
  // ---- 話の種になる道具
  { ref: 'tool:kiriban', min: 3, feel: 'talk', say: { hitori: '誕生日を入れると、次に来る「1万日目」のような日が出ます。', futari: '2人の誕生日を入れると、「年を足して100歳の日」が出ます。', minna: '次の「キリのいい日」がいちばん近い人を、さがします。' } },
  { ref: 'tool:nenga', min: 3, feel: 'talk', say: { hitori: '2027匹の羊の中に、1匹だけようすのちがう羊がいます。', kodomo: '1匹だけちがう羊を、いっしょにさがします。', futari: 'ちがう羊を先に見つけたほうが、初詣で甘酒をおごってもらえます。' } },
  { ref: 'tool:kagu', min: 3, feel: 'talk', say: { hitori: 'ほしいソファの大きさを入れて、廊下の角をまがれるか見ます。', futari: '1人がメジャーで廊下をはかり、1人が数字を入れます。' } },
  { ref: 'tool:otoshidama', min: 3, feel: 'talk', say: { futari: '今年いくら包むかを、いま決めてしまいます。' } },
];
