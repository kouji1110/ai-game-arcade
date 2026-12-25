/**
 * 「この返事、冷たく見えない？」の判定。
 * 送る前の文を、読む相手（だれが・どんな気分で読むか）ごとに見て、
 * きつく読まれやすい言い方に印を付ける。言い方の決まりを並べただけの、目安の道具。
 * 見つからなかったときも「大丈夫」とは言わない（できないことを言う）。
 */

export type Reader = 'friend' | 'coworker' | 'boss' | 'busy' | 'down';

export const READERS: Record<Reader, { label: string; hint: string }> = {
  friend: { label: '友だち・家族', hint: 'ふだんの相手' },
  coworker: { label: '同僚・後輩', hint: '職場の近い人' },
  boss: { label: '職場の目上の人', hint: '上司・取引先' },
  busy: { label: 'いそがしい人', hint: '手がはなせない' },
  down: { label: '落ちこんでいる人', hint: '元気がない' },
};

/** 職場の相手には、かわりの言い方をていねいな言葉で出す。 */
const POLITE: Record<Reader, boolean> = { friend: false, coworker: true, boss: true, busy: true, down: false };

/** 0: 気にならない 1: 少し気になる 2: 気になる 3: かなり気になる */
type Level = 0 | 1 | 2 | 3;
type Weights = [friend: Level, coworker: Level, boss: Level, busy: Level, down: Level];
const ORDER: Reader[] = ['friend', 'coworker', 'boss', 'busy', 'down'];

interface Rule {
  id: string;
  re: RegExp;
  /** なぜきつく読めるか（ふつうの言葉で一文）。 */
  note: string;
  /** かわりの言い方（友だち・家族・落ちこんでいる人あて）。 */
  fix: string;
  /** かわりの言い方（職場の相手あて。ていねいな言葉）。 */
  fixPolite: string;
  /** 読んだ人の心の声。 */
  voice: string;
  /** 職場の目上の人が読んだときの心の声（ないときは voice）。 */
  voiceUp?: string;
  w: Weights;
  /** 同じ行にこれがあれば、気になる度合いを1つ下げる（理由やかわりの案）。 */
  soften?: RegExp;
}

const RULES: Rule[] = [
  {
    id: 'short-maru',
    re: /^[^\n。！？!?]{0,6}[^\n。！？!?ねよ]。(?=[ \t　]*$)/gm,
    note: '短い返事の終わりに「。」があると、怒っているように読まれることがあります。',
    fix: '「。」をとるか、「わかった、ありがとう」のように一言足す',
    fixPolite: '「承知しました。ありがとうございます」のように一言足す',
    voice: '……怒ってる？',
    w: [2, 1, 0, 0, 3],
  },
  {
    id: 'nande',
    re: /(?:なんで|なぜ|何で)(?=[^。\n]{0,30}[？?])/g,
    note: '「なんで」で始まる質問は、理由を聞くより、責めているように読まれがちです。',
    fix: '「何かあった？」「〜だったのは、どうしてか聞いてもいい？」',
    fixPolite: '「〜となった事情を教えていただけますか」',
    voice: '責められてる……',
    voiceUp: '問いつめられているな',
    w: [2, 2, 3, 2, 3],
  },
  {
    id: 'futsu',
    re: /普通は|ふつうは|(?:普通|ふつう)(?=[^。、！？\n]{0,10}(?:言う|言わない|する|しない|やる|やらない|わかる|分かる|聞く|返す|来ない|考える)(?:よね|でしょ|だろ))|常識的に|常識で|当たり前|あたりまえ/g,
    note: '「ふつう」「常識」は、相手がふつうでないと言っているように聞こえます。',
    fix: '「わたしは〜だと思っていた」と、自分の考えとして言う',
    fixPolite: '「私は〜と理解していました」と、自分の考えとして書く',
    voice: 'わたしがおかしいってこと？',
    voiceUp: 'こちらが非常識だと言いたいのか',
    w: [2, 3, 3, 2, 3],
  },
  {
    id: 'maenimo',
    re: /前にも言っ|前にも言いました|前も言っ|何度も言|なんども言|言ったよね|言いましたよね|さっき(?:書き|言い|送り|伝え)|(?:書いて|言って|送って)(?:あります|ある)(?:よね|けど|でしょ)/g,
    note: '前に言ったことを持ち出すと、話の中身より「怒られている」が先に届きます。',
    fix: '「念のため、もう一度書いておくね」',
    fixPolite: '「念のため、あらためてお送りします」',
    voice: 'また怒られた……',
    voiceUp: '……こちらの落ち度を言いたいのか',
    w: [2, 3, 3, 3, 3],
  },
  {
    id: 'demo',
    re: /^(?:でも|だけど|けど|いや)(?=[、,，\s]|[^\n]{2})/gm,
    note: '文の頭が「でも」「いや」だと、まず打ち消されたように感じます。',
    fix: '「なるほど。そのうえで〜」「たしかに。ひとつだけ〜」',
    fixPolite: '「ありがとうございます。そのうえで一点〜」',
    voice: 'まず否定か……',
    w: [1, 2, 2, 1, 3],
  },
  {
    id: 'betsuni',
    re: /別に|べつに/g,
    note: '「別に」は、気にしていないつもりでも、そっけなく読まれます。',
    fix: '「大丈夫だよ」「気にしないで」',
    fixPolite: '「問題ありません」「お気になさらないでください」',
    voice: '冷たい……',
    w: [2, 1, 1, 1, 3],
  },
  {
    id: 'toriaezu',
    re: /とりあえず|取りあえず|取り敢えず/g,
    note: '「とりあえず」は、間に合わせ・投げやりに聞こえることがあります。',
    fix: '「とりあえず」を消すか、「先に〜だけやったよ」と順番で言う',
    fixPolite: '「とりあえず」を消し、「〜までを作りました。残りは〜」と、どこまで済んだかを書く',
    voice: 'てきとうだなあ',
    voiceUp: '間に合わせで出してきたのか',
    w: [0, 1, 2, 1, 1],
  },
  {
    id: 'ichiou',
    re: /一応/g,
    note: '「一応」は、自信がない・気が進まないように聞こえることがあります。',
    fix: '「一応」を消す',
    fixPolite: '「一応」を消し、「〜しました。気になる所があればお知らせください」',
    voice: '一応って何……？',
    voiceUp: '本当に大丈夫なのか？',
    w: [0, 1, 1, 0, 1],
  },
  {
    id: 'hayaku',
    re: /早く(?:して|しろ|出し|返し|連絡|言っ|来て|送っ|お願い|くださ)|はやく(?:して|しろ|出し|返し|連絡|言っ|来て|送っ)|至急|大至急|今すぐ|いますぐ|すぐに(?:して|くださ|お願い|対応|送|返|連絡)|早めに(?:お願い|くださ|して|出し|送|返)/g,
    note: '急がせる言葉は、相手の都合を考えていないように読まれます。',
    fix: '「○時までにもらえると助かる」と、いつまでかを書く',
    fixPolite: '「お手数ですが、○日の○時までにいただけると助かります」と、いつまでかを書く',
    voice: 'こっちにも都合が……',
    voiceUp: '期限くらい先に言ってほしい',
    w: [1, 2, 2, 3, 2],
  },
  {
    id: 'saisoku',
    re: /まだ[^。？?\n]{0,8}[？?]|(?:お返事|ご返信|返事|返信|連絡)(?:が|は)?まだ|どうなって(?:いますか|ますか|いるでしょうか|る[？?]|るの)|いつ(?:に|頃に|ごろに)?なりますか|いつになる[？?の]|進捗(?:は|どう|いかが)/g,
    note: '「まだですか」「どうなっていますか」は、待っている事実より「遅い」が先に届きます。',
    fix: '「急ぎじゃないけど、○日までに分かるとうれしい」',
    fixPolite: '「お忙しいところすみません。○日までに〜が必要なため、見通しだけでも教えていただけますか」',
    voice: '責められてる……',
    voiceUp: '催促か。こっちも手一杯なんだが',
    w: [1, 2, 2, 3, 2],
  },
  {
    id: 'hitsuyou',
    re: /必要です|必須です|してもらわないと|ないと困り|困ります|困るんだ|困るんで|困る。|(?:今日中|本日中|明日中)に(?:お願い|くださ|ほしい|欲しい)/g,
    note: '自分の都合だけを言い切ると、相手の事情を気にしていないように読まれます。',
    fix: '「〜があると助かる。むずかしかったら言ってね」',
    fixPolite: '「〜があると助かります。難しい場合はご相談させてください」',
    voice: 'そっちの都合だけ……',
    voiceUp: 'ずいぶん一方的だな',
    w: [1, 2, 2, 2, 2],
  },
  {
    id: 'muri',
    re: /無理(?:です|でした|だ|。|、|$)|(?:でき|行け|手伝え|参加でき|出られ|間に合わ|受けられ)(?:ません|ない)(?:です)?|(?:でき|し|いたし)かね(?:ます|る)|お断り|お受けでき/gm,
    note: '断るだけだと、突き放されたように感じます。理由か、かわりの案を一言足すと、やわらかくなります。',
    fix: '「ごめん、今日はむずかしい。○日ならどう？」と、かわりの案を足す',
    fixPolite: '「申し訳ありません、本日は難しいのですが、○日でしたら対応できます」と、かわりの案を足す',
    voice: '……そっか、断られた',
    voiceUp: '理由もかわりの案もないのか',
    w: [1, 2, 2, 1, 2],
    soften: /なら|でしたら|であれば|かわりに|代わりに|ほかの日|別の日|来週|明日|あした/,
  },
  {
    id: 'iidesu',
    re: /いいです(?=[。]?$)|結構です|けっこうです|いらない|いりません/gm,
    note: '「いいです」「結構です」は、断りにも受け入れにも読めて、冷たく聞こえることがあります。',
    fix: '「ありがとう、でも今回は大丈夫」',
    fixPolite: '「ありがとうございます。今回は見送らせてください」',
    voice: 'いらないってこと……？',
    w: [1, 1, 1, 1, 2],
  },
  {
    id: 'kiitenai',
    re: /聞いていません|聞いてません|聞いてない|聞いておりません|伺っていません|伺っておりません|知らされていません|知りません|知らない(?=です|よ|けど|。|$)/gm,
    note: '「聞いていません」「知りません」は、相手のせいにしているように読まれがちです。',
    fix: '「ごめん、見落としてたかも。もう一回教えてくれる？」',
    fixPolite: '「私のほうで見落としていたかもしれません。〜について、あらためて教えていただけますか」',
    voice: 'わたしのせい……？',
    voiceUp: 'こちらの伝え漏れだと言いたいのか',
    w: [2, 2, 2, 1, 2],
  },
  {
    id: 'naoshite',
    re: /直してほしい|直してくださ|修正してくださ|修正してほしい|間違って(?:います|いる|る|た)|間違い(?:です|がある|があります)|違います|ちがいます|違う(?=よ|って|じゃん|でしょ|。|$)|ちがう(?=よ|って|。|$)|ダメ(?:です|だ|。)|だめ(?:です|だ|。)/gm,
    note: '直してほしい所だけを先に言うと、全部だめだったように受け取られることがあります。',
    fix: '「ここ、いいね。そのうえで、ここだけ〜にしてみない？」と、よかった所を一言そえる',
    fixPolite: '「ありがとうございます。〜はとても分かりやすかったです。そのうえで、○点だけご相談させてください」',
    voice: '全部だめだったのかな……',
    voiceUp: '指摘から入るのか',
    w: [1, 1, 2, 1, 3],
  },
  {
    id: 'meirei',
    re: /(?:し|やっ|送っ|出し|言っ|返し|見|来|決め|教え|調べ|待っ|貸し|持っ|書い|読ん|選ん|呼ん|電話し|連絡し|確認し|修正し|直し)て(?=。|$)|(?:とい|ておい|でおい|っとい)て[。！!]?$|(?:しろ|やれ|せよ|来い|しなさい)[。！!]?$/gm,
    note: '「〜して。」で止めると、たのみごとが命令に聞こえます。',
    fix: '「〜してもらえる？」「〜してくれると助かる」',
    fixPolite: '「〜していただけますか」「〜していただけると助かります」',
    voice: '命令されてる……',
    voiceUp: '……誰に向かって言っているんだ',
    w: [1, 2, 3, 2, 2],
  },
  {
    id: 'kudasai',
    re: /してください。[^\n]*してください。/g,
    note: '「〜してください。」が続くと、たのみごとが命令の列に見えます。',
    fix: '「〜してもらえる？」「〜してもらえると助かる」をまぜる',
    fixPolite: '「〜していただけますか」「〜していただけると助かります」をまぜる',
    voice: '命令されてる……',
    voiceUp: '指示を出されているみたいだ',
    w: [2, 2, 2, 2, 2],
  },
  {
    id: 'chanto',
    re: /ちゃんと|しっかり(?:して|やっ|確認)|いい加減|いいかげん|まともに/g,
    note: '「ちゃんと」「しっかり」は、これまでちゃんとしていなかった、という意味をふくみます。',
    fix: '「ちゃんと」を消して、何をしてほしいかだけを書く',
    fixPolite: '「ちゃんと」を消し、「〜の点をご確認いただけますか」と、何をしてほしいかだけを書く',
    voice: 'ちゃんとやってるのに……',
    voiceUp: '……失礼だな',
    w: [1, 2, 3, 2, 3],
  },
  {
    id: 'soreguraii',
    re: /それくらい|そのくらい|それぐらい|そのぐらい|そんなこと(?:で|も)|自分で(?:調べ|考え|やっ)/g,
    note: '「それくらい」「そんなことで」は、相手の困りごとを小さく見ているように聞こえます。',
    fix: '「〜に書いてあるかも。見つからなかったら一緒に探そう」',
    fixPolite: '「〜に記載があるかと思います。見つからなければお知らせください」',
    voice: 'ばかにされた……',
    voiceUp: '……見下されているのか',
    w: [2, 2, 3, 2, 3],
  },
  {
    id: 'douiu',
    re: /どういうこと|意味(?:が)?(?:わから|分から|わかりません|分かりません|不明)/g,
    note: '「どういうこと？」「意味が分からない」は、問いつめているように読まれます。',
    fix: '「ごめん、〜のところがよく分からなかった。もう少し教えて？」',
    fixPolite: '「〜の点が理解できておらず、恐れ入りますが補足いただけますか」',
    voice: 'こわい……',
    voiceUp: '詰められているな',
    w: [2, 2, 3, 2, 3],
  },
  {
    id: 'doudemo',
    re: /どうでもいい|興味ない|めんどくさい|面倒くさい|めんどい|だるい/g,
    note: '「どうでもいい」「めんどくさい」は、相手のことまで投げ出しているように聞こえます。',
    fix: '「今日はちょっと疲れてて、また今度考えさせて」',
    fixPolite: '「いまは手が回らないため、後日あらためてご相談させてください」',
    voice: 'わたしのこともどうでもいいのかな',
    voiceUp: 'やる気がないのか',
    w: [2, 2, 3, 1, 3],
  },
  {
    id: 'dakara',
    re: /だから言った|ですから申し上げ|^だから[、,]|^ですから[、,]/gm,
    note: '「だから言ったのに」「ですから」は、相手が分かっていないと言っているように聞こえます。',
    fix: '「そっか、大変だったね。次はこうしてみない？」',
    fixPolite: '「念のため、あらためてご説明します」',
    voice: '責められてる……',
    voiceUp: '……説教か',
    w: [2, 2, 3, 2, 3],
  },
  {
    id: 'beki',
    re: /べき(?:です|だ|では|でしょう|。)/g,
    note: '「〜すべき」は、正解を押しつけているように聞こえます。',
    fix: '「〜してみるのはどう？」',
    fixPolite: '「〜してはいかがでしょうか」',
    voice: '押しつけないで',
    voiceUp: '指図されるとはな',
    w: [1, 2, 3, 1, 3],
  },
  {
    id: 'youha',
    re: /要するに|要は|ようするに/g,
    note: '「要するに」は、相手の話を自分の言葉で決めつけているように聞こえることがあります。',
    fix: '「〜ってことで合ってる？」',
    fixPolite: '「〜という理解で合っていますでしょうか」',
    voice: 'まとめられちゃった',
    voiceUp: '勝手にまとめられたな',
    w: [1, 1, 2, 1, 1],
  },
  {
    id: 'osoi',
    re: /(?:返事|返信|連絡|対応|仕事|作業)が?(?:遅い|おそい)|遅すぎ|おそすぎ|遅れないで/g,
    note: '「遅い」と言われると、事情を聞かれる前に責められたと感じます。',
    fix: '「何かあった？　○時までにもらえると助かる」',
    fixPolite: '「○時までにいただけると助かります。難しければご相談ください」',
    voice: 'こっちにも事情が……',
    voiceUp: '責められているな',
    w: [2, 2, 3, 2, 3],
  },
  {
    id: 'kimetsuke',
    re: /でしょ[。？?！!]?$|じゃん[。？?！!]?$|でしょ。|じゃん。/gm,
    note: '「〜でしょ」「〜じゃん」は、決めつけているように聞こえます。',
    fix: '「〜だよね？」「〜かな」',
    fixPolite: '「〜でしょうか」',
    voice: '決めつけないでよ',
    voiceUp: 'ずいぶんな言い方だ',
    w: [1, 2, 3, 1, 2],
  },
  {
    id: 'ryokai',
    re: /了解(?:です|しました)?|りょ(?:う)?(?=[。！!\s]|$)/gm,
    note: '「了解です」は、目上の人には軽く聞こえると感じる人がいます。',
    fix: '「わかった！」',
    fixPolite: '「承知しました」「かしこまりました」',
    voice: '軽いな……',
    w: [0, 0, 2, 0, 0],
  },
  {
    id: 'naruhodo',
    re: /なるほど(?:です|ですね)?/g,
    note: '「なるほど」は、目上の人には「評価している」ように聞こえることがあります。',
    fix: '「そうなんだ」',
    fixPolite: '「よく分かりました」「勉強になります」',
    voice: 'ほんとに聞いてる？',
    voiceUp: '……評価されている？',
    w: [0, 0, 2, 0, 1],
  },
  {
    id: 'gokuro',
    re: /ご苦労(?:さま|様)/g,
    note: '「ご苦労さま」は、目上の人から下の人に言う言葉だと受け取る人が多いです。',
    fix: '「おつかれさま」',
    fixPolite: '「お疲れさまです」',
    voice: '……上から？',
    voiceUp: '……部下に言う言葉だろう',
    w: [0, 1, 3, 1, 0],
  },
  {
    id: 'ganbatte',
    re: /頑張って|がんばって|頑張れ|がんばれ/g,
    note: '元気がないときの「がんばって」は、「もっとやれ」に聞こえることがあります。',
    fix: '「無理しないでね」「いつでも話きくよ」',
    fixPolite: '「どうかご無理なさらないでください」',
    voice: 'もう頑張ってるのに',
    w: [0, 0, 0, 1, 3],
  },
  {
    id: 'minna',
    re: /みんな(?:同じ|そう|一緒|いっしょ)|気にしすぎ|考えすぎ|元気(?:出し|だし|出せ|だせ)|もっと(?:大変|つらい|辛い|苦しい)な?人|前向きに/g,
    note: '元気がない人には、「みんな同じ」「気にしすぎ」は、気持ちを小さく扱われたように聞こえます。',
    fix: '「それはしんどかったね」と、まず気持ちを受けとめる',
    fixPolite: '「それは大変でしたね」と、まず気持ちを受けとめる',
    voice: 'わかってもらえない……',
    w: [1, 1, 1, 0, 3],
  },
  {
    id: 'aloof',
    re: /^(?:ふーん|ふうん|へー|へえ|あっそ|そうですか)[。.！!]?$/gm,
    note: '「ふーん」「そうですか」だけの返事は、興味がないように読まれます。',
    fix: '「そうなんだ！それでどうなったの？」と、一言たずねる',
    fixPolite: '「そうでしたか。教えていただきありがとうございます」',
    voice: '興味ないんだ……',
    voiceUp: '話を切られたな',
    w: [2, 1, 2, 0, 3],
  },
  {
    id: 'ha',
    re: /(?:^|[\s。、])(?:は[？?]+|はぁ[？?]*|は？)/gm,
    note: '「は？」は、文字だけだとかなり強く読まれます。',
    fix: '「え、どういうこと？」',
    fixPolite: '「恐れ入ります、もう少し詳しく伺えますか」',
    voice: 'こわい',
    w: [2, 3, 3, 2, 3],
  },
  {
    id: 'kigou',
    re: /[？?]{2,}|[!！]{3,}/g,
    note: '「？？」や「！！！」が重なると、問いつめている・どなっているように読まれます。',
    fix: '記号を1つにする',
    fixPolite: '記号を使わず、「〜でしょうか」で終える',
    voice: 'こわい……',
    w: [1, 2, 3, 2, 2],
  },
  {
    // 「もういい」は、話を打ち切る言葉。「いいけど」の直し方（承知しました）では、意味が逆になる
    id: 'mouii',
    re: /もういい(?!ね|よね|よ[、！!]|かな|か(?=[?？]))/g,
    note: '「もういい」は、怒って話を打ち切ったように聞こえます。',
    fix: '「ちょっと落ち着いてから、また話すね」',
    fixPolite: '「少し時間をください。あらためてご相談します」',
    voice: '怒らせちゃった……',
    voiceUp: '話を打ち切られたな',
    w: [3, 3, 3, 2, 3],
  },
  {
    id: 'iikedo',
    re: /いいけど|いいですけど|まあいいや/g,
    note: '「いいけど」は、しぶしぶ・あきらめに聞こえます。',
    fix: '「いいよ！」「大丈夫、そうしよう」',
    fixPolite: '「承知しました。それで進めましょう」',
    voice: '本当はいやなんだ……',
    voiceUp: '不満がありそうだな',
    w: [2, 2, 2, 1, 3],
  },
];

/** 表にある言い方の組の数（ページの説明に使う）。 */
export const RULE_COUNT = RULES.length;

/** 頼みごと・断り・催促のたぐい（前置きがないかを見る）。 */
const ASKING = new Set(['muri', 'saisoku', 'hitsuyou', 'meirei', 'naoshite', 'kudasai', 'hayaku']);
const CUSHION =
  /すみません|すいません|申し訳|恐れ入|恐縮|お手数|ごめん|悪いけど|わるいけど|お忙しい|いそがしいところ|よければ|よろしければ|可能でしたら|できれば|ありがとう|助かり|助かる|お願いでき/;

export interface Hit {
  id: string;
  start: number;
  end: number;
  text: string;
  note: string;
  fix: string;
  voice: string;
  /** 1〜3。読む相手で変わる。 */
  level: 1 | 2 | 3;
}

export interface WholeNote {
  id: string;
  note: string;
  fix: string;
  voice: string;
  level: 1 | 2 | 3;
}

export interface Reading {
  hits: Hit[];
  whole: WholeNote[];
  /** 0: 印を付ける言い方なし 1: 少し気になる 2: 気になる 3: かなり気になる */
  overall: 0 | 1 | 2 | 3;
  label: string;
}

const LABELS = [
  '気になる言い方は見つかりませんでした',
  '少し気になる所があります',
  'きつく受け取られそうな所があります',
  'きつく受け取られそうです',
] as const;

/** 見つからなかったときに、この道具が見分けられないことを伝える一文。 */
export const LIMITS =
  '「送って大丈夫」という意味ではありません。この道具が見分けられるのは表にある言い方だけで、皮肉や、話の流れ・相手との関係から来るきつさは見分けられません。';

function lineAt(text: string, index: number): string {
  const s = text.lastIndexOf('\n', index - 1) + 1;
  const e = text.indexOf('\n', index);
  return text.slice(s, e === -1 ? undefined : e);
}

/** 文全体を見る決まり（長さ・質問の数・前置きのない頼みごと・短すぎる返事）。 */
function wholeNotes(text: string, reader: Reader, hitIds: Set<string>): WholeNote[] {
  const out: WholeNote[] = [];
  const polite = POLITE[reader];
  const len = [...text.replace(/\s/g, '')].length;
  const questions = (text.match(/[？?]/g) ?? []).length;
  if (reader === 'busy' && len > 160) {
    out.push({
      id: 'long',
      note: `${len}字あります。いそがしい人は、最初の2行で用件が分からないと、あとで読むことにしがちです。`,
      fix: '用件を1行目に書き、くわしいことはその下へ',
      voice: 'あとで読もう……',
      level: len > 300 ? 3 : 2,
    });
  }
  if ((reader === 'busy' || reader === 'boss') && questions >= 3) {
    out.push({
      id: 'questions',
      note: `質問が${questions}つあります。全部に答えるのは手間なので、返事がおそくなりがちです。`,
      fix: '「はい／いいえ」で答えられる形にまとめる、または番号をふる',
      voice: 'どれから答えれば……',
      level: questions >= 5 ? 3 : 2,
    });
  }
  if (reader !== 'friend' && [...hitIds].some((id) => ASKING.has(id)) && !CUSHION.test(text)) {
    out.push({
      id: 'nocushion',
      note: '頼みごとや断りの前に、ひとことの前置きがありません。',
      fix: polite ? '頭に「お手数ですが」「申し訳ありませんが」を足す' : '頭に「ごめんね」「悪いんだけど」を足す',
      voice: polite ? 'いきなり本題か' : 'いきなりだな……',
      level: reader === 'boss' ? 2 : 1,
    });
  }
  if (reader === 'down' && len > 0 && len <= 4 && !/[！!♪〜]/.test(text)) {
    out.push({
      id: 'tooshort',
      note: '元気がない人には、とても短い返事は「話を切られた」ように感じられます。',
      fix: '一言でいいので、気持ちを足す（「そっか、教えてくれてありがとう」）',
      voice: 'それだけ……？',
      level: 2,
    });
  }
  return out;
}

/** text を reader が読んだときに気になりそうな所を返す。 */
export function readAs(text: string, reader: Reader): Reading {
  const found: Hit[] = [];
  const ri = ORDER.indexOf(reader);
  const polite = POLITE[reader];
  for (const r of RULES) {
    const base = r.w[ri];
    if (base === 0) continue;
    r.re.lastIndex = 0;
    for (const m of text.matchAll(r.re)) {
      if (!m[0]) continue;
      // 先頭の区切り（空白や「。」）は印に含めない
      const lead = m[0].match(/^[\s。、]+/)?.[0].length ?? 0;
      const start = (m.index ?? 0) + lead;
      const level = r.soften && r.soften.test(lineAt(text, start)) ? base - 1 : base;
      if (level <= 0) continue;
      found.push({
        id: r.id,
        start,
        end: (m.index ?? 0) + m[0].length,
        text: m[0].slice(lead),
        note: r.note,
        fix: polite ? r.fixPolite : r.fix,
        voice: reader === 'boss' && r.voiceUp ? r.voiceUp : r.voice,
        level: level as 1 | 2 | 3,
      });
    }
  }
  // 重なったら、気になる度合いの高いほう（同じなら先のもの・長いもの）を残す
  found.sort((a, b) => b.level - a.level || a.start - b.start || b.end - b.start - (a.end - a.start));
  const hits: Hit[] = [];
  for (const h of found) {
    if (hits.some((k) => h.start < k.end && k.start < h.end)) continue;
    hits.push(h);
  }
  hits.sort((a, b) => a.start - b.start);
  const whole = wholeNotes(text, reader, new Set(found.map((h) => h.id)));
  const levels = [...hits.map((h) => h.level), ...whole.map((w) => w.level)];
  const score = levels.reduce((s, l) => s + l, 0);
  const max = levels.length ? Math.max(...levels) : 0;
  let overall: Reading['overall'];
  if (levels.length === 0) overall = 0;
  else if (max >= 3 || score >= 6) overall = 3;
  else if (max >= 2 || score >= 3) overall = 2;
  else overall = 1;
  return { hits, whole, overall, label: LABELS[overall] };
}

/** 読み手それぞれの全体の印象（くらべる表に使う）。 */
export function readAll(text: string): Record<Reader, Reading> {
  return Object.fromEntries(ORDER.map((r) => [r, readAs(text, r)])) as Record<Reader, Reading>;
}

/** 見本の文でたしかめた結果（ページの「しくみ」に出す）。 */
export function corpusScore(samples: readonly { text: string; reader: Reader; harsh: boolean }[]) {
  const harsh = samples.filter((s) => s.harsh);
  const gentle = samples.filter((s) => !s.harsh);
  const marked = (s: { text: string; reader: Reader }) => readAs(s.text, s.reader).overall > 0;
  return {
    total: samples.length,
    harsh: harsh.length,
    caught: harsh.filter(marked).length,
    gentle: gentle.length,
    falseMarks: gentle.filter(marked).length,
  };
}
