/*
 * じゃまする側の9つ。goal: max = sec 秒までに押させる、min = sec 秒より前に押させない、same = 2人いっしょに押させる、free = いくらでも。
 * wait = 1つ言ったあと、つぎを言えるまでに数える数。ans = 答えかた [前の字, 数のあとの字]。chat = 答えたあと、つい、しゃべること。
 * top = これ以上はない秒。sharp = 気づく人（gawa.js）。
 * どれも、言い方が2つ以上あること・でたらめでは通りにくいことを tests が全部ためす。
 */
/** カードの字（あなたが言うこと）と、1回聞いたあとに出る小さい字 */
export const SAYS = {
  tamago: ['たまご、何パック？'], bus: ['バスは何番？'], kumi: ['先生は何年何組？'], seito: ['生徒は何人？'],
  niboshi: ['にぼし、何びき？'], jyoya: ['鐘はあと何回？'], shichi: ['何の段が好き？'], mago: ['お孫さん、いくつ？'],
  ima: ['いま、いくつ？', 'いまの数をもう1回言う'],
  ato: ['あと、いくつ？', '10までの残りを言う'],
  hanbun: ['半分の数でいいよ', 'いま言った数の半分。9なら4'],
  saka: ['逆から言える？', 'いまの数から逆向きに数える'],
};
const COMMON = { ima: ['', 'だよ'], ato: ['あと', ''], hanbun: ['じゃあ', ''], saka: ['逆？', ''] };
export const STAGES = [
  {
    id: 'bus', who: [{ id: 'baa', says: { tamago: 2, bus: 9 }, ans: { tamago: ['', 'パック'], bus: ['', '番よ'] } }],
    chat: { bus: 'あの運転手さん、いい声なのよ', tamago: '割れてたのよ、この前' },
    cards: ['tamago', 'bus'], wait: 3, goal: 'max', sec: 5, top: 3,
    aim: '5秒までに押させる',
    intro: 'こんどは、あなたがじゃまをする番。\nわたしは、さいごに言った数の\nつづきを数えるわよ',
    win: 'あら？ もう10秒？ 早いわねえ', lose: 'はい10秒。何か言った？',
  },
  {
    id: 'tamago', who: [{ id: 'baa', says: { tamago: 2, bus: 9 }, ans: { tamago: ['', 'パック'], bus: ['', '番よ'], ima: ['', 'よ'] } }],
    chat: { bus: 'あの運転手さん、いい声なのよ', tamago: '割れてたのよ、この前', ima: 'ちゃんと聞いてた？' },
    cards: ['tamago', 'bus', 'ima'], wait: 3, goal: 'min', sec: 19, top: 20,
    aim: '19秒たつまで押させない',
    intro: 'もう1回ね。\nゆっくりで、いいんでしょ？',
    win: '10秒ってこんなに長かった？', lose: 'はい、10秒。お茶にしましょ',
  },
  {
    id: 'seito', who: [{ id: 'kouchou', sharp: 4, says: { kumi: 6, seito: 300 }, ans: { kumi: ['1年', '組！'], seito: ['', '人！'], ato: ['あと', 'だ！'] } }],
    chat: { kumi: '担任がこわくてね', seito: '顔は全員おぼえているぞ', ato: '先生は引き算もできる' },
    cards: ['kumi', 'seito', 'ato'], wait: 3, goal: 'min', sec: 18, top: 20,
    aim: '18秒たつまで押させない',
    intro: '先生はいまの数から5つ以上\nちがう数にはだまされないぞ！',
    win: 'うむ。いまのが正しい10秒だ！', lose: 'どうだ。先生は正しいだろう',
  },
  {
    id: 'niboshi', who: [{ id: 'neko', says: { niboshi: 3 }, deaf: 8, mute: true, ans: {} }],
    cards: ['niboshi', 'hanbun'], wait: 3, goal: 'min', sec: 19, top: 20,
    aim: '19秒たつまで押させない',
    intro: '（「にゃ」としか言いません。いくつかは\nあなたが数えてください。8から先は\n耳をふさいで、何も聞きません）',
    win: '（ねこは押したまま寝ました）', lose: '（ねこが押しました）',
  },
  {
    id: 'jyoya', who: [{ id: 'machi', from: 11, down: true, says: { jyoya: 8 }, ans: { jyoya: ['あと', '回！'], ato: ['', 'へった！'], hanbun: ['半分で', '！'] } }],
    chat: { jyoya: 'お坊さんがもう眠そうです', ato: '来た人はふえてます', hanbun: '年を半分にするんですか？' },
    cards: ['hanbun', 'jyoya', 'ato'], wait: 3, goal: 'min', sec: 26, top: 28,
    aim: '26秒たつまで年をこさせない',
    intro: '10、9、8とへらしていきます。\n0になったら、年が明けます！',
    win: 'なかなか明けない年でしたね', lose: '明けました！ おめでとう！',
    ask: { ato: 'いくつ、へった？' }, more: { ato: '10からへった分の数を言う' },
  },
  {
    id: 'kake', who: [{ id: 'kuku', sharp: 4, says: { shichi: 7 }, ans: { shichi: ['', 'の段！'], ato: ['あと', '！'], saka: ['逆？', '！'] } }],
    chat: { shichi: '8の段はきらい', ato: '引き算もできた', saka: 'おふろで練習した' },
    cards: ['shichi', 'saka', 'ato'], wait: 3, goal: 'min', sec: 36, top: 39,
    aim: '36秒たつまで押させない',
    intro: '5つ以上ちがう数なら気づくよ！\n逆からも言えるよ。\n0まで行ったら、もどってくるね',
    win: 'あれ、宿題の時間、おわってる', lose: 'できた！ ほめて！',
  },
  {
    id: 'mago', who: [
      { id: 'baa', from: 6, says: { mago: 4 }, ans: { mago: ['', 'つよ'], hanbun: ['じゃあ', 'ね'] } },
      { id: 'kouchou', says: { mago: 3 }, ans: { mago: ['', 'つだ！'], hanbun: ['では', '！'] } },
    ],
    chat: { mago: '「かわいいのよ」「うちのほうが」', hanbun: '「けちねえ」「倹約だ」' },
    cards: ['mago', 'hanbun'], wait: 3, goal: 'same', same: true,
    aim: '2人を同時に押させる',
    intro: 'ばあちゃんは、もう6まで数えています。\nあなたの声は、2人に聞こえます。',
    win: '「気が合うわね」「合わせたのは先生だ」', lose: '「先に行くわよ」「待ちなさい！」',
  },
  {
    id: 'osoi', who: [
      { id: 'kame', slow: 2, ans: { ato: ['あと', ''], hanbun: ['では', ''] } },
      { id: 'kushami', sneeze: 6, ans: { ato: ['あど', ''], hanbun: ['じゃあ', ''] } },
    ],
    chat: { ato: '「いそぎますね」「は…」', hanbun: '「半分なら、できます」「はっ」' },
    cards: ['hanbun', 'ato'], wait: 3, goal: 'same', same: true,
    aim: '2人を同時に押させる',
    intro: '部長はカメなので、1つに2秒。\nもう1人は、6を言うたびに\nくしゃみで1秒おくれます。',
    win: '「はやかったですね」「は…」', lose: '「お先に」「は、はやいです」',
  },
  {
    id: 'zenbu', who: [{ id: 'uso', sharp: 4, says: { mago: 3 }, ans: { mago: ['', '人もいる'], ima: ['', 'だよ'], ato: ['あと', 'だ'], hanbun: ['', 'にまけろ？'], saka: ['逆な、', ''] } }],
    chat: { mago: '3人ともおれに似てない', ima: 'おれが言うんだから本当だ', hanbun: '商売あがったりだよ', ato: 'もう勝ったようなもんだ', saka: '昔はさか立ちもできた' },
    cards: ['mago', 'ima', 'hanbun', 'ato', 'saka'], wait: 3, goal: 'free', sec: 38, top: 45,
    aim: 'いくらでも長く。38秒で合格',
    intro: 'おれも、5つ以上ちがう数には\n気づく男だ。じゃましてみな',
    win: '…おれの10秒はこれなんだよ', lose: 'な？ 10秒ぴったりだろ',
    ask: { mago: 'お孫さん、何人？' },
  },
].map((s) => ({ ...s, who: s.who.map((w) => ({ ...w, ans: { ...COMMON, ...w.ans } })) }));
