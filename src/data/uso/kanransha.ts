import type { UsoCase } from '../../lib/uso';

/**
 * Set at 海べの遊園地 of 町の地図, December. Six minutes: five records, twenty-one lines.
 *
 * What happened. The button of the wheel works only while a bare hand is on it, so whoever presses can never ride. 久保さん has
 * pressed it for 31 years and leaves at the end of the month; people get out and say 「きれいでした」, he says 「そうでしょう」, and has never
 * seen it. The director, who made the rule that the staff do not ride, comes back at eleven at night and holds the button for twelve
 * minutes at three below zero (hence her right hand the next morning).
 * The only lie: that nobody else was there. Every line that shows that somebody has to stay at the button settles it.
 */
export const KANRANSHA: UsoCase = {
  slug: 'kanransha',
  nick: '観覧車',
  title: 'まっくらな観覧車が回った',
  summary: '海べの遊園地が閉まったあと、夜の11時。明かりの消えた観覧車がひと回りして止まった。',
  publishedAt: '2026-12-28',
  draft: false,
  aiTools: ['Claude Opus 5.6'],
  minutes: 6,
  intro: [
    '海べの遊園地は夜の8時に閉まります。ところが12月26日の夜11時、明かりの消えた観覧車が、ひと回りして止まりました。',
    'ひとりでに回ったのなら、こわれています。大みそかの夜は動かせません。人が回したのなら、だいじょうぶです。',
    'あなたは役場の係です。つぎの日に話を聞くと、だれかが1つだけうそをついていました。',
  ],
  quirks: [
    '「言えません」は、うそではない。',
    '観覧車のボタンは人の手にだけきく。物をのせても、テープではっても、きかない。',
    '時間がくると動くしかけも、はなれた所から動かす道具もない。',
    '観測小屋はまちがえない。うそもつかない。ただし、人の顔までは見えない。',
  ],
  docs: [
    {
      kind: 'kisoku',
      tab: '決まり',
      title: '観覧車の決まり',
      from: '乗り場の板',
      lines: [
        { id: 'r-lap', text: 'ひと回り12分。とちゅうでおりないこと。' },
        { id: 'r-button', text: '動かすボタンは素手で押すこと。動いているあいだは赤く光ります。' },
        { id: 'r-stop', text: 'あぶないときは、ボタンから手をはなして止めること。' },
        { id: 'r-staff', text: '係の人は乗らないこと。' },
      ],
    },
    {
      kind: 'kikitori',
      tab: '話',
      title: '関係のある人の話',
      from: '役場の聞きとり・12月27日',
      lines: [
        { id: 't-kubo-31', who: '係の久保さん', text: '31年、下でボタンを押してきました。今月でやめます。乗ったのは、ゆうべがはじめてです。' },
        { id: 't-kubo-alone', who: '係の久保さん', text: 'ゆうべは1人で来て、1人で乗りました。見まわしましたが、遊園地にはだれもいませんでした。' },
        { id: 't-kubo-view', who: '係の久保さん', text: '上からの景色ですか。それがよく見ていないんです。ずっと下を見ていました。' },
        { id: 't-encho-rule', who: '園長', text: '係は乗らない、と決めたのはわたしです。わたしも乗ったことはありません。' },
        { id: 't-encho-say', who: '園長', text: 'ゆうべのことは言えません。' },
        { id: 't-haru', who: '新しい係のハルさん', text: '1月からの係です。きのう、はじめて回しました。とちゅうで鼻がかゆくなって、3回も止めてしまいました。' },
        { id: 't-haru-night', who: '新しい係のハルさん', text: 'ゆうべは9時に寝ました。門のかぎは園長に返してあります。' },
        { id: 't-baiten-wind', who: '売店の主人', text: '風で回ったんだよ。むかし、台風の夜に回ったのを見たもの。' },
        { id: 't-baiten-cocoa', who: '売店の主人', text: 'けさ、園長がココアを買いに来たよ。右の手だけ、しもやけでまっ赤だった。' },
      ],
    },
    {
      kind: 'daichou',
      tab: '日誌',
      title: '運転日誌',
      from: '観覧車・12月26日から27日',
      lines: [
        { id: 'd-haru', at: '26日 夕方', text: 'ハルさんの練習。1回。いつもは12分のところ、14分かかる。' },
        { id: 'd-clean', at: '26日 夜8時', text: '終わり。かごを12こ、そうじ。忘れ物なし。' },
        { id: 'd-case', at: '27日 朝8時', text: '12番のかごにめがねのケース。久保さんの名前あり。' },
      ],
    },
    {
      kind: 'genkou',
      tab: '日記',
      title: 'よるのかんらんしゃ',
      from: '1年生のミオさん・12月26日の夜のこと',
      lines: [
        { id: 's-woke', text: 'よるの11じ、トイレにおきたら、まっくらなかんらんしゃがうごいていました。' },
        { id: 's-red', text: '下に赤いひかりが1つ、ずっとついていました。' },
        { id: 's-santa', text: 'サンタさんが、わすれものをとりにきたのだとおもいます。' },
      ],
    },
    {
      kind: 'kansoku',
      tab: '観測',
      title: '観測小屋の記録',
      from: '山のふもと・12月26日',
      lines: [
        { id: 'o-cold', at: '22:50', text: '晴れ。風なし。マイナス3度。' },
        { id: 'o-start', at: '23:00', text: '観覧車、回りはじめる。' },
        { id: 'o-stop', at: '23:12', text: '観覧車、止まる。それまで、1度も止まらず。' },
      ],
    },
  ],
  answer: {
    lie: 't-kubo-alone',
    proofs: ['r-button', 'r-stop', 't-haru', 's-red', 'o-stop'],
    notes: {
      'r-lap': '板のとおりです。',
      'r-staff': '板のとおりです。31年、だれもやぶりませんでした。26日の夜までは。',
      't-kubo-31': '本当です。31年で、はじめて乗りました。',
      't-kubo-view': '本当です。12分、ずっと下を見ていました。',
      't-encho-rule': '本当です。乗ったことは、まだありません。',
      't-encho-say': '言えないだけです。うそは言っていません。',
      't-haru-night': '本当です。よく寝ていました。',
      't-baiten-wind': '本気でそう思っています。でも、この夜は風がありませんでした。知らずに言ったまちがいは、うそではありません。',
      't-baiten-cocoa': '本当です。ココアは左の手で受けとりました。',
      'd-haru': '日誌のとおりです。3回止まったぶん、長くかかりました。',
      'd-clean': '日誌のとおりです。8時にはかごに何もありませんでした。',
      'd-case': '日誌のとおりです。久保さんは、たしかに12番のかごに乗っていました。',
      's-woke': '本当です。トイレはちゃんとまにあいました。',
      's-santa': '本気でそう思っています。知らずに言ったまちがいは、うそではありません。',
      'o-cold': '見えたとおりです。',
      'o-start': '見えたとおりです。',
    },
    pairs: {
      'r-lap+t-kubo-alone': 'おしい。久保さんは12分、かごの中にいました。では、そのあいだ、下はどうなっていたでしょう。',
      'o-start+t-kubo-alone': 'おしい。観覧車はどうすると回りはじめるのか、板を読んでみてください。',
      'd-haru+t-kubo-alone': 'おしい。どうして14分もかかったのか、ハルさんが話しています。',
      'd-case+t-kubo-alone': '食いちがいません。久保さんがかごに乗っていたのは、たしかです。あやしいのは、そのほかのところです。',
      'd-clean+t-kubo-alone': '食いちがいません。8時から11時までのあいだに、だれかが来ただけです。',
      't-kubo-alone+t-kubo-view': 'いいところを見ています。はじめて乗った人が、どうして景色ではなく下を見ていたのでしょう。',
      't-kubo-31+t-kubo-alone': '食いちがいません。31年、乗らずに押してきました。では、ゆうべは？',
      't-baiten-cocoa+t-kubo-alone': 'いいところを見ています。でも、手が赤いだけでは、ゆうべそこにいたとは言えません。だれかがいないとこまる、と分かる行をさがしてください。',
      't-encho-say+t-kubo-alone': 'あやしいですね。でも、「言えません」だけでは、だれのうそも決まりません。',
      't-haru-night+t-kubo-alone': 'いいところを見ています。門のかぎは園長が持っていました。でも、久保さんが借りたのかもしれません。',
      'r-staff+t-kubo-alone': '久保さんは決まりをやぶりました。それは自分で言っています。うそはべつのところにあります。',
      't-encho-rule+t-kubo-alone': '久保さんは決まりをやぶりました。それは自分で言っています。うそはべつのところにあります。',
      's-woke+t-kubo-alone': '食いちがいません。ミオさんは、もう1つ大事なものを見ています。',
      'r-button+s-red': 'そう、この2つはつながります。赤く光っていたのなら、ボタンには手がありました。では、だれの言葉がおかしくなるでしょう。',
      'r-stop+t-haru': 'そう、この2つはつながります。鼻をかくには手がいります。では、だれの言葉がおかしくなるでしょう。',
      'o-stop+r-stop': 'そう、この2つはつながります。1度も止まらなかった12分、ボタンはどうなっていたでしょう。あとはだれの言葉がおかしくなるかです。',
      'o-stop+r-button': 'そう、この2つはつながります。1度も止まらなかった12分、ボタンはどうなっていたでしょう。あとはだれの言葉がおかしくなるかです。',
      'o-cold+t-baiten-cocoa': 'そう、この2つはつながりそうです。だれの手がどうして赤くなったのか。でも、うそはべつの人が言っています。',
      'r-button+t-baiten-cocoa': 'そう、この2つはつながりそうです。素手で、しかも寒い夜に。でも、うそはべつの人が言っています。',
      'o-cold+t-baiten-wind': '食いちがいます。でも、売店の主人は本気で風だと思っています。知らずに言ったまちがいは、うそではありません。',
      'r-staff+t-kubo-31': '久保さんは決まりをやぶりました。でも、それをかくしてはいません。',
    },
    hints: [
      '売店の主人とミオさんは、まちがえているだけです。乗っていたのは本当に久保さんです。でも、観覧車は、乗っただけでは回りません。',
      'ボタンから手をはなすと、観覧車はどうなるでしょう。ハルさんの鼻がかゆくなった話をもう1度読んでください。',
      '観覧車が回っているあいだ、だれかの手がずっとボタンの上になければなりません。その12分、かごの中にいたのに、「遊園地にはだれもいませんでした」と言っている人がいます。',
    ],
  },
};
