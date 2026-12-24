import type { UsoCase } from '../../lib/uso';

/**
 * Set in the town of となり町ラジオ, December. The short one: four records, fifteen lines, three minutes.
 *
 * What happened. In November トモ, who is learning to be a carpenter, puts a rail on 片岡さん's stairs. She says that on some days
 * she speaks to nobody, and that her voice then does not come out in the morning. From 1 December he rings her every evening at
 * eight and says that he has the wrong number, so that she has to say 「ちがいますよ」.
 * The only lie: that he meant to order his own supper from the soba shop. The shop has nothing but soba, and he must not eat any.
 */
export const HACHIJI: UsoCase = {
  slug: 'hachiji',
  nick: '電話',
  title: '毎晩8時のまちがい電話',
  summary: '12月に入ってから、片岡さんの家に、毎晩8時、まちがい電話がかかってくる。かけた人は、もう分かっている。',
  publishedAt: '2026-12-25',
  draft: false,
  aiTools: ['Claude Opus 5.6'],
  minutes: 3,
  intro: [
    '1人ぐらしの片岡さん（82さい）の家に、12月に入ってから、毎晩8時に、まちがい電話がかかってきます。',
    'かけた人は、あっさり名のり出ました。町の番号は、どれもよく似ています。押しまちがいなら、しかたありません。',
    'でも、毎晩です。あなたは交番の人。だれかが1つだけ、うそをついています。',
  ],
  quirks: [
    '町の電話は、どれも「22-」で始まる。まちがい電話は、めずらしくない。',
    'まちがい電話をかけるだけなら、だれもしからない。',
  ],
  docs: [
    {
      kind: 'denwa',
      tab: '電話',
      title: '夜8時の電話',
      from: '片岡さんの、電話の横のメモ・12月',
      lines: [
        { id: 'm-1', at: '1日', text: '「まちがえました」と、すぐ切れる。きょう、声を出したのは、これがはじめて。' },
        { id: 'm-8', at: '8日', text: '「ちがいますよ。今夜は、ひえますね」と言ってみた。「ひえますね」と言って、切れた。' },
        { id: 'm-20', at: '20日', text: '5分、話した。まちがい電話なのに。' },
      ],
    },
    {
      kind: 'kikitori',
      tab: '話',
      title: '関係のある人の話',
      from: '交番の聞きとり・12月24日',
      lines: [
        { id: 't-kataoka', who: '片岡さん', text: 'こまってなんか、いませんよ。8時になると、せきばらいをして、待っています。' },
        { id: 't-hon', who: '本屋の主人', text: '9日の昼の1回は、わたしです。図書館にかけるつもりで、本の題だけ言って切りました。' },
        { id: 't-tomo-me', who: '見習い大工のトモさん', text: '夜8時のは、ぼくです。仕事から帰って、ひと息つくのが、8時なので。' },
        { id: 't-tomo-soba', who: '見習い大工のトモさん', text: '自分の晩ごはんを、そば屋にたのもうとして、番号を押しまちがえるんです。毎晩、すみません。' },
        { id: 't-tomo-rail', who: '見習い大工のトモさん', text: '片岡さんの家には、11月に1回行きました。階段の手すりを付けたとき、お茶をごちそうになって。' },
        { id: 't-soba', who: 'そば屋の主人', text: '出前は、夜9時まで、電話で受けるよ。うちは、そばだけ。うどんも、ごはん物も、やってない。' },
      ],
    },
    {
      kind: 'bihin',
      tab: '番号',
      title: '町の電話番号',
      from: '交番のファイル',
      lines: [
        { id: 'n-kataoka', at: '22-0817', text: '片岡さん' },
        { id: 'n-tosho', at: '22-0816', text: '図書館。5時まで' },
        { id: 'n-soba', at: '22-0871', text: 'そば屋。休みなし' },
      ],
    },
    {
      kind: 'kenshin',
      tab: '健診',
      title: '秋の健康診断',
      from: '駅前の医院・気をつけること',
      lines: [
        { id: 'k-hon', at: '本屋', text: '近くの字が、見えにくい。めがねを、頭にのせたまま、さがさないこと。' },
        { id: 'k-tomo', at: 'トモ', text: '目も耳も、とてもよい。指のばんそうこう、4まい。そばは、ひと口でも、のどがはれる。これからも、食べないこと。' },
        { id: 'k-kataoka', at: '片岡', text: 'どこも、わるくない。ただ、だれとも話さない日のあとは、朝、声が出ない。毎日、声を出すこと。' },
      ],
    },
  ],
  answer: {
    lie: 't-tomo-soba',
    proofs: ['k-tomo'],
    notes: {
      'm-1': '本当です。夜の8時になって、その日はじめての声でした。',
      'm-8': '本当です。この日から、返事が長くなりました。',
      'm-20': '本当です。どちらも、切るのを忘れていました。',
      't-kataoka': '本当です。こまっていません。',
      't-hon': '本当です。図書館とは、番号が1つちがいです。',
      't-tomo-me': '本当です。8時にかけているのは、この人です。',
      't-tomo-rail': '本当です。お茶は、3ばい飲みました。',
      't-soba': '本当です。そばだけで、40年です。',
      'n-kataoka': 'ファイルのとおりです。',
      'n-tosho': 'ファイルのとおりです。片岡さんの家と、1つちがいです。',
      'n-soba': 'ファイルのとおりです。片岡さんの家と、おしりの2つが逆です。',
      'k-hon': '本当です。めがねは、いまも頭の上です。',
      'k-kataoka': '本当です。先生に言われたことは、お茶のときに、だれかに話しました。',
    },
    pairs: {
      't-soba+t-tomo-soba': 'いいところを見ています。そば屋には、そばしかありません。では、それを晩ごはんにする人は……。',
      'n-soba+t-tomo-soba': '食いちがいません。番号は、おしりの2つが逆なだけ。押しまちがえても、おかしくありません。',
      'n-kataoka+t-tomo-soba': '番号は、本当によく似ています。押しまちがいだけなら、うそとは言えません。',
      'n-kataoka+n-soba': '番号は、本当によく似ています。押しまちがいは、あるかもしれません。',
      'm-1+t-tomo-soba': '食いちがいません。電話の相手には、そば屋の話をしていないだけです。',
      'm-8+t-tomo-soba': '食いちがいません。でも、おなかのすいた人の電話には、聞こえませんね。',
      'm-20+t-tomo-soba': 'いいところを見ています。でも、5分話しても、まちがい電話は、まちがい電話です。',
      't-tomo-me+t-tomo-soba': '食いちがいません。帰ってひと息つけば、おなかもすきます。何を食べるつもりだったのでしょう。',
      't-tomo-rail+t-tomo-soba': '食いちがいません。知っている人の家に、まちがえてかけることもあります。',
      'k-kataoka+t-tomo-soba': 'わけのほうに、先に気がつきましたね。あとは、その人の話の、どこがおかしいかです。',
      'k-tomo+t-soba': 'そう、この2つはつながります。そばだけの店に、この人が食べられる物はありません。あとは、だれの言葉がおかしくなるかです。',
      'k-tomo+t-tomo-me': '食いちがいません。8時に電話をかけているのは、本当です。',
      'k-kataoka+m-1': 'そう、この2つはつながります。毎晩8時に、かならず声を出すようになりました。',
      'n-tosho+t-hon': '食いちがいません。1つちがいの、本当のまちがい電話です。',
      'k-hon+t-hon': '食いちがいません。めがねが頭の上なら、番号も押しまちがえます。',
    },
    hints: [
      '夜8時にかけていた人は、もう名のり出ています。それは本当です。うそは、かけたわけのほうにあります。',
      'その人が電話をかけたかった店には、何があって、何がないでしょう。それから、健康診断を読んでください。',
      '見習い大工のトモさんは、そばをひと口も食べられません。それなのに、「自分の晩ごはんを、そば屋にたのもうとして」と言っています。',
    ],
  },
};
