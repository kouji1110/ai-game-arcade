/*
 * もとはといえば: 巻きもどしたあと、はじめから流れる部屋に、1回だけ手を出す。
 * at = 起きた出来事の数がこの数のとき、touch の物にさわると出る手。do = ボタンの言葉。events = 手を出したあとに起きること（rooms.js と同じ形。te は、あなたの手）。
 * end = 終わりの名前、say = さいごにだれかが言うこと（loud: どなる）、note = なぜそうなったか。
 * どの部屋にも、だれもどならない終わり（loud でないもの）が1つはある。どこにあるかは、部屋の話を分かっていれば考えつく。
 * hint = はじめに添える1行（要る部屋だけ）。
 * held = 手より手前に見える物。
 * idle = さわっても話の変わらない物の、ひとこと。
 * more = 手を出したあとにだけ出てくる物（部屋の first に足す）。
 */
export const HANDS = {
  mugicha: {
    idle: { mikan: 'みかんは、見ているだけ。あなたも、さっきまでそうだった。' },
    stops: [
      { touch: ['chichi'], at: 0, do: '父の鼻をつまむ', x: 76, y: 306, hand: 'pinch', events: [
        { set: { te: { y: 306 } }, ms: 500, snd: 'put', play: 'くしゃみは、鼻の手前で止まった。' },
        { set: { te: { y: 640 }, chichi: { p: 'shut' } }, ms: 900, snd: 'step', play: '父は、がまんした。がまんは、たまった。' },
        { set: { chichi: { p: 'sneeze' }, neko: { x: 254, y: 150, p: 'startle' }, daruma: { x: 366, y: 318, r: 20, p: 'fall' }, mikan: { x: 176, y: 474 }, cup: { p: 'spill' } }, arc: 70, ms: 420, snd: 'bang', play: '3回ぶんが、いっぺんに出た。' },
      ], end: '3回ぶん', say: '母「くしゃみは、させてあげなさいよ！」', loud: true, note: 'もとを止めると、もとは大きくなって出てきました。' },
      { touch: ['neko'], at: 1, do: 'ねこの耳をふさぐ', x: 129, y: 440, hand: 'mimi2', events: [
        { set: { te: { y: 440 } }, ms: 500, snd: 'cloth', play: 'ねこの両耳を、そっと折りたたんだ。' },
        { set: { chichi: { p: '' } }, ms: 500, snd: 'put', play: 'ねこは起きなかった。くしゃみは、だれにも気づかれなかった。' },
      ], end: 'いいお昼', say: '父「……いま、だれか『おだいじに』って言った？」', note: 'くしゃみは出てもよかったのです。聞こえなければ。' },
      { touch: ['daruma'], at: 2, do: 'だるまを受けとめる', x: 330, y: 250, hand: 'catch', events: [
        { set: { te: { y: 250 }, daruma: { x: 330, y: 242, p: 'fall' } }, ms: 500, snd: 'drop', play: 'だるまは、あなたの手の上。みごと。' },
        { set: { neko: { x: 262, y: 318 } }, arc: 20, ms: 700, snd: 'boing', play: 'ねこも受けとめてもらおうと、とびおりた。手は、もういっぱい。' },
        { set: { cup: { p: 'spill' } }, snd: 'splash', play: 'ねこは、コップの上に着地した。' },
      ], end: '本当に、ねこ', say: '母「ほら、やっぱり、ねこ！」', loud: true, note: 'ねこのせいではなかったのに、ねこのせいになりました。' },
      { touch: ['cup'], at: 3, do: 'コップを持ちあげる', x: 296, y: 262, hand: 'grab', held: ['cup'], events: [
        { set: { te: { y: 262 }, cup: { y: 276 } }, ms: 500, snd: 'put', play: 'コップは、ぶじ。麦茶は、1てきもこぼれていない。' },
        { set: { neko: { x: 292, y: 238 } }, arc: 30, ms: 600, snd: 'boing', play: 'ねこは、おりる所を見つけた。あなたの手だ。' },
        { set: { cup: { x: 292, y: 318, p: 'spill' }, te: { y: 640 }, neko: { x: 146, y: 452, p: '' } }, ms: 700, snd: 'splash', play: 'ねこは、重かった。手がさがって、麦茶もさがった。' },
      ], end: '犯人は、あなた', say: '母「こぼしたの、あなた！」', loud: true, note: 'いちばん近くにいた人が、いちばんあやしく見えます。' },
    ],
  },
  noren: {
    idle: { remote: 'リモコンを横へどけた。カメも、横へ曲がった。', nabe: 'なべは、もう弱火。よけいなお世話だった。', tv: 'テレビを小さくした。すぐ下で、カメがまた大きくした。' },
    stops: [
      { touch: ['kame'], at: 0, do: 'カメを持ちあげる', x: 330, y: 420, hand: 'catch', events: [
        { set: { te: { y: 420 }, kame: { y: 410 } }, ms: 600, snd: 'put', play: 'カメは、空中で足だけ歩いている。' },
        { set: { te: { x: 292, y: 320 }, kame: { x: 292, y: 310 } }, ms: 900, snd: 'step', play: 'ふまれない所へ、おろすことにした。なべのとなり。' },
        { set: { te: { y: 640 }, kame: { y: 316 }, nabe: { p: 'boil' } }, ms: 900, snd: 'swim', play: 'カメの足が、火のつまみにとどいた。' },
      ], end: '強火', say: '父「弱火って言っただろ！」', loud: true, note: 'カメは、何かをふみたかっただけです。' },
      { touch: ['baa'], at: 2, do: 'ばあちゃんの耳をふさぐ', x: 240, y: 330, hand: 'mimi', events: [
        { set: { te: { y: 330 } }, ms: 500, snd: 'cloth', play: 'ばあちゃんは、とびあがらなかった。' },
        { set: { nabe: { p: 'boil' } }, ms: 1000, snd: 'swim', play: 'テレビが「ここで！弱火に！します！」と言っている。ばあちゃんには、聞こえない。' },
      ], end: '聞きそびれ', say: '父「テレビが大声で言ってるだろ！」', loud: true, note: 'あんなに大きな声だったのに、聞く人がいませんでした。' },
      { touch: ['shamoji', 'lamp'], at: 3, do: 'しゃもじを受けとめる', x: 166, y: 262, hand: 'grab', held: ['shamoji'], events: [
        { set: { te: { y: 262 }, shamoji: { x: 166, y: 268, r: 0 } }, arc: 60, ms: 700, snd: 'put', play: 'ひもの手前で、しゃもじをつかんだ。ごはんが2つぶ、ついている。' },
        { set: { baa: { p: 'cook' }, te: { x: 122, y: 306 }, shamoji: { x: 122, y: 312 } }, ms: 900, snd: 'step', play: 'ちょうど入ってきた父の口の前だった。父は、食べた。' },
      ], end: '味見', say: '父「うまい！」', note: 'どなり声ではありません。テレビがうるさいので、大きな声で言っただけです。' },
      { touch: ['chichi', 'noren'], at: 4, do: '父をささえる', x: 128, y: 330, hand: 'grab', events: [
        { set: { te: { y: 330 } }, ms: 700, snd: 'put', play: 'まっくらな中で、父の腕をしっかりつかんだ。' },
        { set: { chichi: { x: 100, p: 'hya2' }, noren: { x: 100, y: 278, p: 'over', r: 8 } }, arc: 20, ms: 500, snd: 'boing', play: '父は、家族全員の手を知っている。どの手でもなかった。' },
      ], end: '6人めの手', say: '父「だ、だれの手だ！」', loud: true, note: '助けたつもりが、いちばんこわい思いをさせました。' },
    ],
  },
  cake: {
    idle: { chichi: '父は歯みがき中。何か言ったが、聞きとれない。', baa: 'ばあちゃんは、お茶がさめるのを待っている。', present: 'あけるのは、歌のあと。', lamp: '電気は、熱かった。' },
    hint: '妹の願いは「もっと大きなケーキ」でした。',
    stops: [
      { touch: ['fuusen', 'imo'], at: 1, do: '風船のひもを持ってあげる', x: 128, y: 372, hand: 'pinch', events: [
        { set: { te: { y: 372 }, imo: { p: 'wish' } }, ms: 600, snd: 'put', play: '風船のひもを、かわりに持った。風船は、われなかった。' },
        { set: { te: { y: 640 }, imo: { p: 'oko' } }, ms: 900, snd: 'step', play: '何も起きなかった。妹は目をあけて、ケーキを見た。さっきと同じ大きさだ。' },
      ], end: 'かなわない願い', say: '妹「大きくなってない！」', loud: true, note: 'どこもこわれなかったかわりに、願いもかないませんでした。' },
      { touch: ['cloth', 'inu'], at: 2, do: 'クロスをおさえる', x: 300, y: 340, hand: 'grab', events: [
        { set: { te: { y: 340 } }, ms: 500, snd: 'cloth', play: 'クロスは、びくともしない。犬は、ほかのかくれ場所をさがした。' },
        { set: { inu: { x: 204, y: 470, p: 'hako' }, present: { p: 'gone' } }, arc: 20, ms: 700, snd: 'boing', play: 'プレゼントの箱が、ちょうどいい大きさだった。' },
        { set: { te: { y: 640 }, inu: { x: 268, y: 470 }, imo: { p: 'oko' } }, ms: 1500, snd: 'step', play: '箱は、歩きだした。' },
      ], end: '歩くプレゼント', say: '妹「わたしのプレゼント、にげた！」', loud: true, note: '中身は手ぶくろでした。犬は、箱のほうが気に入りました。' },
      { touch: ['cake', 'ichigo'], at: 3, do: '飛んだケーキを受けとめる', x: 176, y: 372, hand: 'catch', events: [
        { set: { te: { y: 372 }, cake: { x: 176, y: 362, p: 'near' }, ichigo: { p: 'gone' } }, arc: 120, ms: 900, snd: 'drop', play: 'ケーキをつかまえた。とまったのは、妹の顔のすぐ前だった。' },
        { set: { imo: { p: '' } }, ms: 500, snd: 'yes', play: '妹が、目をあけた。目の前が、ぜんぶケーキだった。' },
      ], end: '願いごと', say: '妹「……大きくなってる」', note: '同じケーキです。近いだけです。だれも言いませんでした。' },
      { touch: ['ichigo', 'yunomi'], at: 4, do: 'いちごを受けとめる', x: 290, y: 236, hand: 'catch', events: [
        { set: { te: { y: 236 }, ichigo: { x: 290, y: 228 } }, ms: 600, snd: 'drop', play: 'いちごは、あなたの手の上。お茶は、ただのお茶のまま。' },
        { set: { imo: { p: 'oko' } }, ms: 700, snd: 'step', play: '妹が、目をあけた。ケーキはない。いちごを持っている人がいる。' },
      ], end: 'うごかぬ証拠', say: '妹「あなたが食べたんでしょ！」', loud: true, note: '天井は、だれも見ませんでした。' },
    ],
  },
  osouji: {
    idle: { kyatatsu: 'きゃたつは、しっかり立っている。', chichi: '父は「だいじょうぶ、だいじょうぶ」と言った。', mochi: '鏡もちは、まだつめたい。', mikan: 'みかんは、ちゃんとのっている。いまのところ。', souji: 'そうじ機は、まだ動いていない。', neko: 'ねこは、寝たふりをしている。', baa: 'ばあちゃんは、めがねをふいている。声をかけても、よく見えない。' },
    stops: [
      { touch: ['mado', 'haha'], at: 0, do: '窓をおさえる', x: 70, y: 196, hand: 'grab', events: [
        { set: { te: { y: 196 } }, ms: 600, snd: 'put', play: '窓は、あかなかった。母は、うしろの戸をあけた。' },
        { set: { te: { y: 640 }, shinbun: { x: 58, y: 284, p: 'face' }, haha: { p: 'air' } }, arc: 60, ms: 700, snd: 'wind', play: '風は、反対から来た。新聞は、母の顔にはりついた。' },
      ], end: '反対の風', say: '母「前が見えないの、だれのせい！」', loud: true, note: 'いい空気は、入りたいほうから入ってきます。' },
      { touch: ['shinbun'], at: 1, do: '新聞をつかむ', x: 176, y: 262, hand: 'grab', events: [
        { set: { mado: { p: 'open' }, haha: { p: 'air' }, te: { y: 262 }, shinbun: { x: 176, y: 236, p: 'face' } }, arc: 30, ms: 600, snd: 'cloth', play: '新聞をつかまえた。ちょうど、父の手もとだった。' },
        { set: { te: { y: 640 }, shinbun: { x: 176, y: 230 } }, ms: 900, snd: 'step', play: '父は、去年の10月の記事を読みはじめた。' },
        { set: { haha: { p: 'oko' } }, ms: 900, snd: 'put', play: 'バケツの水は、ぶじ。1時間たった。' },
      ], end: '去年の10月', say: '母「いつまで読んでるの！」', loud: true, note: '大そうじで出てくる新聞は、なぜか、いつもより面白いのです。' },
      { touch: ['baketsu'], at: 2, do: 'バケツをどける', x: 262, y: 414, hand: 'grab', held: ['baketsu'], events: [
        { set: { te: { x: 286, y: 414 }, baketsu: { x: 286 } }, ms: 600, snd: 'step', play: 'バケツを、横へ1歩ぶん動かした。' },
        { set: { chichi: { x: 128, y: 420, p: '' }, shinbun: { x: 128, y: 292 }, te: { y: 640 } }, ms: 900, snd: 'put', play: '前の見えない父の1歩めは、ただの床だった。父は、手さぐりで窓まで来た。' },
        { set: { chichi: { x: 128, p: 'fuku' }, shinbun: { x: 84, y: 158 } }, ms: 900, snd: 'cloth', play: '顔からはがした新聞で、父は窓をふいた。' },
      ], end: '新聞紙のつかいみち', say: '母「あら、ぴかぴか」', note: '新聞紙で窓をふくと、本当によく落ちます。' },
      { touch: ['kame'], at: 4, do: 'カメをつまみあげる', x: 250, y: 396, hand: 'grab', held: ['kame'], events: [
        { set: { te: { y: 380 }, kame: { y: 404 } }, ms: 600, snd: 'put', play: 'カメは、スイッチをふまなかった。みかんも、ねこも、そのまま。' },
        { set: { haha: { p: 'oko' } }, ms: 900, snd: 'step', play: '母が、ふりむいた。' },
      ], end: '水は、もうある', say: '母「床を水びたしにしたの、だれ！」', loud: true, note: 'カメはたすかりました。でも、水はその前にこぼれていました。' },
    ],
  },
  toshikoshi: {
    idle: { nabe: 'なべは、ふつうに熱かった。', neko: 'ねこの口のまわりを、ふいてみた。落ちない。そういう柄だった。', haha: '母は「あぶないから、すわってて」と言った。', bin: 'しょうゆは、ちゃんとせんがしてある。', nenga: '年賀状は、まだかわいていない。指に羊がついた。', zaru: 'ざるのそばは、まだゆげが出ている。' },
    stops: [
      { touch: ['usagi', 'baa'], at: 0, do: 'うさぎを窓におさえておく', x: 78, y: 150, hand: 'grab', events: [
        { set: { te: { y: 150 }, baa: { p: 'done' } }, ms: 600, snd: 'put', play: 'うさぎは、窓のまま。ばあちゃんは「さむかろう」と、熱いお茶をかけてあげた。' },
        { set: { usagi: { x: 70, p: 'melt' }, te: { y: 640 } }, ms: 900, snd: 'splash', play: 'うさぎは、とけた。まっすぐ、下へ。' },
        { set: { kona: { p: 'dango' }, haha: { p: 'oko' } }, ms: 900, snd: 'drop', play: '下は、そば粉だった。' },
      ], end: '大きな、だんご', say: '母「だんごにしたの、だれ！」', loud: true, note: 'ばあちゃんの親切は、場所を変えてもつづきます。' },
      { touch: ['chichi', 'usagi'], at: 1, do: '父の首に手をかざす', x: 246, y: 296, hand: 'catch', events: [
        { set: { te: { y: 296 }, usagi: { p: 'melt' } }, ms: 900, snd: 'drop', play: 'とけた水は、あなたの手にたまった。父は、何も知らずにそばをのばしている。' },
        { set: { te: { x: 166, y: 340 } }, ms: 700, snd: 'step', play: 'つめたい。もう、もてない。そっと、となりへ。' },
        { set: { te: { y: 640 }, haha: { p: 'oko' }, zaru: { x: 104, y: 462, p: 'empty' }, kutsu: { p: 'soba' } }, arc: 60, ms: 700, snd: 'splash', play: 'となりは、母だった。' },
      ], end: 'となりの首', say: '母「つめたい！　おそばが！」', loud: true, note: '長ぐつは、いつも、いちばん悪い所にあります。' },
      { touch: ['kona', 'menbou'], at: 2, do: '粉の袋をどける', x: 66, y: 330, hand: 'grab', events: [
        { set: { te: { x: 40, y: 400 }, kona: { x: 40, y: 440 }, menbou: { x: 62, y: 346, r: 0 } }, ms: 700, snd: 'put', play: '麺棒は、からの台に、きちんとのった。' },
        { set: { te: { y: 640 }, haha: { p: 'zaru' }, chichi: { p: '' } }, ms: 700, snd: 'step', play: '粉は飛ばない。母の目は、あいている。長ぐつと、どんぶりを、まちがえない。' },
      ], end: '年こしそば', say: '母「できたわよ」', note: 'だれも、ありがとうとは言いません。何も起きなかったからです。' },
      { touch: ['inu', 'kutsu'], at: 4, do: 'そばのはしを、先に持つ', x: 270, y: 440, hand: 'grab', events: [
        { set: { te: { y: 440 }, soba: { p: 'long' } }, ms: 700, snd: 'put', play: 'そばのはしを、犬より先につかんだ。' },
        { set: { inu: { x: 350, y: 460, p: 'suck', flip: true } }, ms: 700, snd: 'step', play: '犬は、つなひきだと思った。' },
        { set: { kutsu: { y: 440, r: 74 }, soba: { p: 'long2' }, bin: { x: 122, y: 451, r: 90 }, haha: { p: 'oko' } }, arc: 8, ms: 700, snd: 'bang', play: '2人で引いたので、倍の速さで倒れた。' },
      ], end: 'つなひき', say: '母「長ぐつにおそば、だれが入れたの！」', loud: true, note: 'そばは、もう長ぐつの中でした。止めるなら、もっと前です。' },
    ],
  },
  senmen: {
    idle: { taijukei: '体重計をおさえた。父が、増えた。', ahiru: 'アヒルは、鳴らなかった。おふろ用なので。', haha: '母は、タオルを8枚持っている。1枚もわたしてくれない。', aka: '赤ちゃんは、あなたの指をにぎった。はなさない。', kami: '紙を、きれいに巻きなおした。赤ちゃんが見ている。', hamigaki: '歯みがき粉のふたをしめた。いつも、だれもしめない。' },
    more: { mizu: { x: 200, y: 456 } },
    stops: [
      { touch: ['chichi'], at: 0, do: 'くつしたを受けとる', x: 176, y: 300, hand: 'grab', held: ['kutsushita'], events: [
        { set: { te: { y: 300 }, chichi: { p: 'hakaru' }, kutsushita: { x: 176, y: 308, p: 'on' } }, arc: 60, ms: 700, snd: 'put', play: 'くつしたを空中でつかんだ。……あたたかい。' },
        { set: { te: { x: 60, y: 330 }, kutsushita: { x: 48, y: 330 } }, ms: 700, snd: 'cloth', play: '長くは、持っていられなかった。' },
        { set: { te: { y: 640 }, kutsushita: { x: 32, y: 396 }, baa: { p: 'eat2' } }, ms: 600, snd: 'drop', play: '下で、ばあちゃんがお茶を飲んでいた。' },
      ], end: 'こくのあるお茶', say: '母「お茶に、くつした入れたの、だれ！」', loud: true, note: 'ばあちゃんは「きょうのは、こくがあるねえ」と、おかわりしました。' },
      { touch: ['senzai', 'sentakuki'], at: 1, do: '洗剤の箱をおさえる', x: 356, y: 288, hand: 'grab', held: ['senzai', 'ahiru'], events: [
        { set: { te: { y: 288 }, sentakuki: { p: 'on' } }, ms: 700, snd: 'loud', play: '洗濯機がゆれても、箱は落ちなかった。洗濯機は、もっとゆれた。' },
        { set: { hose: { p: 'off' }, mizu: { p: 'pool' }, aka: { x: 300, y: 474 } }, ms: 1000, snd: 'splash', play: 'ホースがぬけた。粉がないので、泡にはならない。ただの水だ。' },
        { set: { te: { y: 640 }, ahiru: { x: 206, y: 452 }, haha: { p: 'oko2' } }, arc: 30, ms: 900, snd: 'swim', play: 'アヒルが、たなからおりてきて、泳いだ。はじめて、ほんものの仕事をした。' },
      ], end: 'アヒルの初仕事', say: '母「洗面所が、池！」', loud: true, note: '泡のもとは、粉だけではなかったのです。' },
      { touch: ['hose'], at: 2, do: 'ホースをおさえる', x: 296, y: 380, hand: 'grab', held: ['hose'], events: [
        { set: { te: { y: 380 } }, ms: 700, snd: 'put', play: '洗濯機がどんなにゆれても、ホースはぬけなかった。' },
        { set: { te: { y: 640 }, sentakuki: { p: '' }, senzai: { x: 356, y: 314, r: 0, p: '' } }, ms: 1000, snd: 'back', play: '洗濯が、終わった。こぼれた粉は、ほうきで1回。' },
      ], end: '片足ぶんの洗濯', say: '母「あら、だれが洗ってくれたの？」', note: '水がなければ、粉は、ただの粉です。くつしたは、ふたの上にのっていただけで、洗えていません。' },
      { touch: ['baa', 'kagami'], at: 7, do: '歯みがき粉だと教える', x: 236, y: 180, hand: 'point', events: [
        { set: { te: { y: 180 } }, ms: 700, snd: 'put', play: 'ひげではないと、ばあちゃんに教えた。' },
        { set: { baa: { x: 150, y: 406, p: 'cook' }, te: { y: 640 } }, ms: 900, snd: 'step', play: 'ばあちゃんは「なんだ」と言った。少し、がっかりしている。' },
      ], end: 'ひげではない', say: '母「洗面所を泡だらけにしたの、だれ！」', loud: true, note: '本当のことを言いました。泡は、1つもへりませんでした。' },
    ],
  },
  rusuban: {
    idle: { futon: 'こたつ。天板に、みかんの皮のしみがある。毎年、同じ所。', chichi: '父をつかまえた。父は「いま、いそがしい」とすりぬけた。', jiku: '掛け軸をはずしても、父は別の物で穴をかくすだけ。', souji: 'そうじ機のせいではない。父は、ほうきでも穴をあける。', neko: 'ねこ。寝ている。どこに置いても、寝ている。', zaru: 'ざる。みかんのほうが、父より先に気づいた。' },
    hint: 'ばあちゃんは、何を見て「うちだ」と思うでしょう。',
    stops: [
      { touch: ['denwa'], at: 0, do: '鳴る前に、電話をとる', x: 352, y: 330, hand: 'grab', events: [
        { set: { te: { y: 330 }, denwa: { p: 'toru' } }, ms: 600, snd: 'click', play: '鳴る前に、受話器をとった。だれかが「いま駅」と言っている。' },
        { set: { chichi: { p: 'shut' } }, ms: 700, snd: 'put', play: 'あなたは、返事ができない。父は寝てしまった。部屋は、そのまま。' },
      ], end: '無言電話', say: 'ばあちゃん「うちに、だまっとる人がおる！」', loud: true, note: '電話は、つながっていました。つながっただけでした。' },
      { touch: ['tokei'], at: 3, do: '時計をおさえる', x: 320, y: 214, hand: 'grab', events: [
        { set: { te: { y: 214 } }, ms: 600, snd: 'put', play: '父が引っぱっても、時計は動かない。父は、あきらめた。' },
        { set: { te: { y: 640 }, chichi: { x: 70, y: 392, p: 'jiku' } }, ms: 900, snd: 'step', play: '父がこたつに立って、せのびした。細長いあとは、手の先だけかくれた。' },
      ], end: '父、掛け軸になる', say: 'ばあちゃん「知らん人が、ばんざいしとる！」', loud: true, note: 'かくす物がなくなると、人は自分を使います。' },
      { touch: ['mikan3'], at: 5, do: 'みかんを1つ、むく', x: 104, y: 372, hand: 'pinch', events: [
        { set: { te: { y: 372 } }, ms: 600, snd: 'cloth', play: '1つむいた。いいにおいがした。父の手が、とまった。' },
        { set: { te: { y: 640 }, chichi: { x: 170, y: 446, p: 'taberu' }, mikan3: { p: 'kawa' } }, ms: 1000, snd: 'step', play: '父はこたつに入って、残りをぜんぶ食べた。皮は、いつもの所に置いた。' },
      ], end: '皮3つ', say: 'ばあちゃん「ただいま。また、皮を置きっぱなしにして」', note: '皮を見て、うちだと分かったのです。壁のざるには、まだ気づいていません。' },
      { touch: ['kame'], at: 6, do: 'カメを持ちあげる', x: 206, y: 262, hand: 'catch', events: [
        { set: { te: { y: 262 }, kame: { y: 252 } }, ms: 700, snd: 'put', play: 'カメを受けとった。父の両手が、あいた。' },
        { set: { souji: { x: 292, y: 452 }, chichi: { x: 300, y: 428, p: 'sit2' } }, ms: 900, snd: 'step', play: '父は、すまして正座した。カメのことは、忘れた。' },
      ], end: '浮くカメ', say: 'ばあちゃん「カメが、うかんどる！」', loud: true, note: '部屋は、かんぺきでした。カメのほかは。' },
    ],
  },
  video: {
    idle: { jiku: '「一日一善」。いま、しようとしているところ。', kotatsu: 'こたつは、あたたかい。出られなくなるところだった。', inu: '犬は、夢の中で走っている。', baa: 'ばあちゃんは「えびは、まだかね」と言った。', chichi: '父は「見てろよ」と言っている。' },
    stops: [
      { touch: ['rec'], at: 0, do: '録画をやめる', x: 214, y: 74, hand: 'point', events: [
        { set: { te: { y: 74 } }, ms: 700, snd: 'click', play: 'カメラを、置いた。' },
        { set: { te: { y: 640 }, chichi: { p: '' }, haha: { p: '' }, juubako: { x: 190, y: 380 } }, ms: 1000, snd: 'step', play: '父は、さかだちをしなかった。母は、重箱をこたつに置いた。' },
      ], end: '写っていない元日', say: '母「あなたも、すわったら」', note: 'この日のビデオは、ありません。みんな、よくおぼえています。' },
      { touch: ['tokei'], at: 2, do: '時計を受けとめる', x: 104, y: 256, hand: 'catch', events: [
        { set: { te: { y: 256 }, tokei: { x: 104, y: 248 } }, ms: 600, snd: 'drop', play: '時計は、鳴らなかった。犬は、寝たまま。' },
        { set: { te: { x: 116, y: 240 }, tokei: { x: 116, y: 232 } }, ms: 700, snd: 'put', play: '父は、さかだちのまま「ナイス」と言った。' },
      ], end: 'ナイス', say: '父「いまの、撮れてた？」', note: '手をのばしたので、あなたの腕しか写っていません。' },
      { touch: ['juubako', 'neko', 'haha'], at: 5, do: '重箱を持ってあげる', x: 290, y: 346, hand: 'catch', events: [
        { set: { te: { y: 346 } }, ms: 600, snd: 'put', play: '母の手から、重箱をうけとった。母は、頭のねこをおろせた。' },
        { set: { neko: { x: 224, y: 380, p: '' }, haha: { p: '' }, te: { x: 160, y: 392 }, juubako: { x: 160, y: 380 } }, arc: 20, ms: 1000, snd: 'step', play: '重箱はこたつへ。ねこも、こたつへ。' },
      ], end: 'たすかった', say: '母「ありがとう。たすかった」', note: 'この部屋の人たちが待っていたのは、これだけでした。' },
      { touch: ['juubako', 'kame'], at: 7, do: 'カメの荷物をおろす', x: 312, y: 424, hand: 'grab', held: ['juubako'], events: [
        { set: { te: { x: 196, y: 356 }, juubako: { x: 196, y: 380 } }, ms: 900, snd: 'put', play: 'カメの背中から、重箱をこたつへ。' },
        { set: { te: { y: 640 }, haha: { p: '' }, kame: { x: 226, y: 474 } }, ms: 1300, snd: 'step', play: 'カメは、軽くなった。ふりむいて、荷物をさがしている。' },
      ], end: '手があいた', say: 'ばあちゃん「えびは、だれが運んでくるんかね」', note: 'カメは、つぎの年も、同じ時間に同じ所を歩きました。' },
    ],
  },
};
