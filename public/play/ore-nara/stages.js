/*
 * 現場。spots の x, y は、横 400・縦 440 の会場の中。line は列ののびる向きと折りかえし。
 * plans は、客席から聞こえる「俺なら」。does に、よいことと裏目の両方を書く（logic.js）。
 * job は、そこで係のすること。kind は絵の形（なければ、カウンターの店）。
 * troubles は、とちゅうの事件。usual が、運営のやったこと。does は answer（logic.js）が、その場で効かせる。
 * memo は、終わったあとに見せる運営のメモ。ばかにしない。どれも、本当にある理由。
 */
import { AFTER, MORE, WHY_MORE } from './troubles.js';

export const STAGES = [
  {
    id: 'amazake', name: '町内会の甘酒', seed: 11, guests: 72, wave: [[0, 48, 1], [14, 30, 0.8]], patience: [11, 20], picks: 1,
    start: '甘酒1杯、300円。係は4人です。', cry: 'なんでこんなに待つんだよ',
    spots: [
      { id: 'kane', name: '会計', job: '会計', x: 120, y: 110, time: 1.25, staff: 2, room: 14, line: 'down' },
      { id: 'ama', name: '甘酒をつぐ', job: 'つぐ人', x: 292, y: 110, time: 2.7, staff: 2, room: 14, line: 'down' },
    ],
    route: ['kane', 'ama'],
    plans: [
      { id: 'reji', say: '会計を増やせばいいだろ', note: '会計へ1人うつす', does: { staff: { kane: 1, ama: -1 } }, back: '会計は速くなった。みんな、甘酒の前で止まった。' },
      { id: 'tsugi', say: '先についでおけよ', note: 'つぐのが倍の速さに', does: { time: { ama: 0.5 }, sour: { p: 0.27, why: 'nurui' } }, back: '速い。ただし、ならべておいた甘酒はさめる。' },
      { id: 'ato', say: '金なんか、あとで集めろ', note: '先に飲んで、帰りに払う', does: { route: ['ama', 'kane'], skip: { spot: 'kane', p: 0.3, why: 'nige' } }, back: '飲んだあとの会計に、来ない人がいた。' },
      { id: 'coin', say: 'おつりを出すな。300円ちょうどだけ', note: '会計が倍の速さに', does: { time: { kane: 0.5 }, refuse: { p: 0.22, why: 'komakai' } }, back: '会計は速い。千円札の人は、入口で帰った。' },
    ],
    troubles: [
      { id: 'koge', t: 16, say: 'なべの底が、こげてきました', usual: 1, choices: [
        { say: 'かまうな、つげ', does: { sour: { p: 0.16, why: 'koge' } }, back: 'こげくさい甘酒を、何人かが飲んだ。' },
        { say: '火を弱くしてつぐ', does: { slow: [{ spot: 'ama', by: 1.35, for: 12 }] }, back: 'つぐのが、しばらくおそくなった。' },
        { say: '作りなおせ', does: { slow: [{ spot: 'ama', by: 6, for: 4 }], calm: 2.5 }, back: '4秒止めて、湯気の立つなべが来た。待つ気になった人もいる。' }] },
      { id: 'aisatsu', t: 33, say: '町内会長が、あいさつをしたいそうです', usual: 0, choices: [
        { say: 'どうぞ、どうぞ', does: { slow: [{ spot: 'kane', by: 1.8, for: 9 }] }, back: 'あいさつは長かった。会計の手が止まった。' },
        { say: 'つぐ係をやってもらえ', does: { slow: [{ spot: 'ama', by: 0.72, for: 14 }], sour: { p: 0.05, why: 'kaichou' } }, back: '会長は、つぐのが速かった。よくこぼした。', then: 'kaichou' },
        { say: 'あとにしろ', does: { away: { from: 'kane', n: 1, for: 7 } }, back: '係が1人、会長をなだめに行った。' }] },
    ],
    memo: '甘酒の前には、熱いなべがあります。人がたまるなら、会計の前のほうが安全です。',
  },
  {
    id: 'sign', name: 'カメのサイン会', seed: 23, guests: 58, wave: [[0, 12, 1.5], [12, 46, 1]], patience: [15, 27], picks: 1,
    start: 'サインを書けるのは、カメの部長だけ。係は3人です。', cry: 'まだ10人しか進んでないぞ',
    spots: [
      { id: 'uke', name: '受付', job: '受付', x: 96, y: 110, time: 1, staff: 2, room: 14, line: 'down' },
      { id: 'kame', name: 'カメの部長', x: 262, y: 100, time: 2.1, fixed: 1, room: 16, line: 'down', alone: true, kame: true },
      { id: 'hagasu', name: '次の人をよぶ係', job: 'よぶ人', x: 352, y: 176, time: 1, staff: 1, room: 0, helps: 'kame' },
    ],
    route: ['uke', 'kame'],
    plans: [
      { id: 'byou', say: '1人5秒で終わらせろ', note: 'サインが倍の速さに', does: { time: { kame: 0.5 }, sour: { p: 0.45, why: 'kao' } }, back: '列は進んだ。顔も見てもらえなかった人が、たくさん出た。' },
      { id: 'ken', say: '整理券を配れば済む話だ', note: 'ならばずに待てる', does: { patience: 2.6, refuse: { p: 0.12, why: 'modoranai' } }, back: '帰る人はへった。でも、カメの手は速くならない。' },
      { id: 'futari', say: 'カメを、もう1匹連れてこい', note: 'サインの机が2つに', does: { fixed: { kame: 1 }, sour: { p: 0.24, why: 'nise' } }, back: '倍の速さになった。もう1匹は、部長ではない。' },
      { id: 'sen', say: '先着30人って書いとけ', note: '31人めからはことわる', does: { cap: { n: 30, why: 'sen' } }, back: '30人は、気持ちよく帰った。31人めからは、来ただけ。' },
    ],
    troubles: [
      { id: 'neta', t: 18, say: '部長が、色紙の上で寝ました', usual: 0, choices: [
        { say: '起きるまで待つ', does: { slow: [{ spot: 'kame', by: 3, for: 6 }], calm: 3 }, back: 'みんなで寝顔を見た。だれも怒らなかった。' },
        { say: 'ゆすって起こせ', does: { sour: { p: 0.24, why: 'yusuru' } }, back: 'すぐ起きた。見ていた人が、かわいそうだと言った。' },
        { say: '寝顔に、はんこを押させろ', does: { slow: [{ spot: 'kame', by: 0.45, for: 7 }], sour: { p: 0.1, why: 'hanko' } }, back: '列は進んだ。サインではない。', then: 'okita' }] },
      { id: 'juumai', t: 36, say: '「10枚書いて」という人が来ました', usual: 1, choices: [
        { say: '10枚書いてやれ', does: { slow: [{ spot: 'kame', by: 2.2, for: 9 }] }, back: '1人は、とてもよろこんだ。うしろは待った。' },
        { say: '1人1枚です、と言う', does: { away: { from: 'uke', n: 1, for: 6 } }, back: '係が1人、6秒かけて説明した。' },
        { say: 'いちばん後ろにならべ', does: { calm: 1.5, sour: { p: 0.04, why: 'saigo' } }, back: '列から拍手が起きた。言われた人は、帰った。' }] },
    ],
    memo: '部長は、1人ずつ名前を聞いて書きます。それが好きで来る人の会です。',
  },
  {
    id: 'fes', name: '雪の野外フェス', seed: 37, guests: 104, wave: [[0, 16, 1.4], [16, 42, 1]], patience: [11, 21], picks: 2,
    start: '係は6人。トイレは、そうじ係が1人つくと個室が1つ開きます。列が道をふさぐと、となりが止まります。', cry: 'トイレにたどりつけないんだけど',
    spots: [
      { id: 'iri', name: '入口', job: 'もぎり', kind: 'gate', x: 70, y: 96, time: 1.05, staff: 2, room: 12, line: 'down' },
      { id: 'yaki', name: '焼きそば', job: '焼く人', x: 206, y: 96, time: 2.5, staff: 3, room: 9, blocks: 'wc', line: 'down' },
      { id: 'wc', name: 'トイレ', job: 'そうじ', kind: 'door', x: 336, y: 96, time: 2.3, fixed: 1, staff: 1, room: 12, line: 'down' },
    ],
    route: ['iri', 'yaki', 'wc'], some: { yaki: 0.8, wc: 0.68 },
    plans: [
      { id: 'hiroge', say: '入口をもっと広げろ', note: '入口が倍の速さに', does: { time: { iri: 0.45 } }, back: '入口の列は消えた。みんな、いっぺんに焼きそばへ行った。' },
      { id: 'onigiri', say: '焼きそばをやめて、おにぎりにしろ', note: '食べものが倍の速さに', does: { time: { yaki: 0.42 }, sour: { p: 0.2, why: 'soba' } }, back: '速い。でも、焼きそばのにおいで来た人がいる。',
        turns: { spot: 'yaki', name: 'おにぎり', job: 'にぎる人', goods: 'onigiri', words: [
          ['焼きそばのソースがあと', '梅干しがあと'], ['うすめろ', '1つを半分に割れ'], ['味は雪に近づいた。', '梅に会えた人は、半分だった。'], ['焼きそばの味がしなかった', 'おにぎりに梅がなかった'], ['味、した？', '梅は？'],
          ['焼きそばの列', 'おにぎりの列'], ['焼かせろ', 'にぎらせろ'], ['よく焼けた', 'よくにぎれた'], ['本人が焼いてる', '本人がにぎってる'], ['いっぺんに焼きそばへ', 'いっぺんにおにぎりへ'],
          ['まだ焼いて', 'まだにぎって'], ['1枚まで焼いて', '1個までにぎって'], ['焼きながら歌え', 'にぎりながら歌え'], ['鉄板の前', 'おひつの前'],
        ] } },
      { id: 'kari', say: 'トイレを増やすだけの話だ', note: '個室＋2。代わりに係が1人へる', does: { fixed: { wc: 2 }, staff: { yaki: -1 } }, back: 'トイレは空いた。借りたお金で、係が1人へった。' },
      { id: 'rope', say: '列にロープを張れ。常識だろ', note: '列が道をふさがない。係が1人いる', does: { room: { yaki: 14, iri: 8 }, staff: { iri: -1 } }, back: '道はふさがらない。ロープを見はる人が、1人いる。' },
      { id: 'yoyaku', say: '全部スマホで予約させろ', note: '待っても怒らない', does: { patience: 1.7, refuse: { p: 0.2, why: 'denchi' } }, back: 'のんびり待てる。電池の切れた人は、入れなかった。' },
    ],
    troubles: [
      { id: 'yuki', t: 17, say: '雪が強くなってきました', usual: 1, choices: [
        { say: '雪も演出だ', does: { calm: -2.5 }, back: '寒くて、みんなの気が短くなった。' },
        { say: 'カイロを配る', does: { away: { from: 'iri', n: 1, for: 9 }, calm: 3 }, back: '係が1人で配って歩いた。みんな、もう少し待てた。' },
        { say: '入口で足ぶみさせろ', does: { slow: [{ spot: 'iri', by: 1.5, for: 7 }], calm: 2.5 }, back: '足ぶみがそろって、少しあたたかくなった。入口はおそくなった。' }] },
      { id: 'narabi', t: 34, say: '出演者が、焼きそばの列にならんでいます', usual: 0, choices: [
        { say: 'ほっとけ', does: { slow: [{ spot: 'yaki', by: 1.3, for: 9 }] }, back: '写真をとる人で、列が進まなくなった。' },
        { say: '先に渡して、もどせ', does: { sour: { p: 0.08, why: 'zuru' } }, back: '開演には間にあった。ならんでいた人は見ていた。' },
        { say: '焼かせろ', does: { slow: [{ spot: 'yaki', by: 0.65, for: 12 }], leave: { spot: 'wc', p: 0.15, why: 'miotoshi' } }, back: 'よく焼けた。トイレの列の人が、見に走った。', then: 'kaien' }] },
    ],
    memo: '入口をせまくしているのは、中の人数を見ながら入れるためです。',
  },
  {
    id: 'hanabi', name: '花火の帰り道', seed: 41, guests: 104, wave: [[0, 10, 2.2], [10, 30, 1]], patience: [17, 30], picks: 2,
    start: '花火が終わって、全員がいっぺんに駅へ向かいます。係は6人です。', cry: '誘導が下手すぎる',
    spots: [
      { id: 'hashi', name: '橋', job: '誘導', kind: 'bridge', x: 70, y: 96, time: 1.1, staff: 2, room: 16, line: 'down' },
      { id: 'kippu', name: '切符売り場', job: '窓口', x: 206, y: 96, time: 2.6, staff: 2, room: 9, blocks: 'kaisatsu', line: 'down' },
      { id: 'kaisatsu', name: '改札', job: '駅員', kind: 'kaisatsu', x: 336, y: 96, time: 1.35, staff: 2, room: 12, line: 'down' },
    ],
    route: ['hashi', 'kippu', 'kaisatsu'], some: { kippu: 0.55 },
    plans: [
      { id: 'ongaku', say: 'もう1曲ながして、帰る人をずらせ', note: '半分の人が、あとから来る', does: { later: { share: 0.5, by: 17 } }, back: '波が2つに分かれた。後ろの波は、終電が近い。' },
      { id: 'zenbu', say: '橋を全部あけて、一気に通せ', note: '橋が3倍の速さに', does: { time: { hashi: 0.33 } }, back: '橋は空いた。そのまま全員が、駅の前で止まった。' },
      { id: 'saki', say: '帰りの切符は先に買わせろ', note: '切符売り場が3倍の速さに', does: { time: { kippu: 0.36 }, refuse: { p: 0.14, why: 'hanabi' } }, back: '売り場は空いた。花火の前に買いに行った人は、花火を見のがした。' },
      { id: 'tada', say: '改札なんか、開けっぱなしにしろ', note: '改札が3倍の速さに', does: { time: { kaisatsu: 0.33 }, sour: { p: 0.16, why: 'deguchi' } }, back: '改札は流れた。降りた駅で、入った記録がないと止められた。' },
      { id: 'dokku', say: '係をもっと走らせろ', note: '橋の係を2人、駅へ', does: { staff: { hashi: -1, kippu: 1 } }, back: '売り場は速くなった。橋に、1人しかいない。' },
    ],
    troubles: [
      { id: 'toru', t: 13, say: '橋のまん中で、写真をとる人がいます', usual: 1, choices: [
        { say: 'どかせ', does: { away: { from: 'hashi', n: 1, for: 6 } }, back: '係が1人、とり終わるまで横に立っていた。' },
        { say: '「止まらないで」と言いつづける', does: { slow: [{ spot: 'hashi', by: 1.3, for: 9 }] }, back: '声はかれた。少しずつ進んだ。' },
        { say: '係がとってやれ', does: { slow: [{ spot: 'hashi', by: 1.7, for: 5 }], calm: 2.5 }, back: '係の前に、写真の列ができた。みんな笑っていた。', then: 'shashin' }] },
      { id: 'maigo', t: 32, say: '迷子です。「お父さんが迷子」と言っています', usual: 0, choices: [
        { say: '係が1人つきそう', does: { away: { from: 'kippu', n: 1, for: 10 } }, back: '10秒で、お父さんが見つかった。' },
        { say: '放送でよべ', does: { slow: [{ spot: 'kaisatsu', by: 1.35, for: 8 }] }, back: '全員が立ち止まって、自分のことかと考えた。' },
        { say: 'みんなで名前をよべ', does: { calm: 3, slow: [{ spot: 'hashi', by: 1.4, for: 5 }] }, back: '橋じゅうで「たけしさん」とよんだ。いい夜になった。' }] },
    ],
    memo: '橋で止めるのは、駅のホームから人が落ちないためです。待つなら、広い所で。',
  },
  {
    id: 'ore', name: '俺まつり', seed: 53, guests: 100, wave: [[0, 22, 1.3], [22, 46, 1]], patience: [9, 18], picks: 2, all: true,
    start: '客は100人とも「俺ならこうする」と言う人です。みんな気が短く、帰りに意見を言います。係は6人です。', cry: '俺ならこうする',
    spots: [
      { id: 'iri', name: '入口', job: 'もぎり', kind: 'gate', x: 70, y: 96, time: 1.1, staff: 2, room: 12, line: 'down' },
      { id: 'meshi', name: 'カレー', job: 'よそう人', x: 206, y: 96, time: 2.1, staff: 2, room: 9, blocks: 'iken', line: 'down' },
      { id: 'iken', name: 'ご意見係', job: '聞く人', x: 336, y: 96, time: 3.4, staff: 2, room: 12, line: 'down' },
    ],
    route: ['iri', 'meshi', 'iken'], some: { meshi: 0.7 },
    plans: [
      { id: 'hako', say: '意見は箱に入れさせろ', note: 'ご意見が4倍の速さに', does: { time: { iken: 0.25 }, sour: { p: 0.3, why: 'hako' } }, back: '列は消えた。この人たちは、顔を見て言いたい。' },
      { id: 'wan', say: '文句のあるやつに腕章をわたせ', note: '係が5人ふえる', does: { staff: { iri: 1, meshi: 2, iken: 2 }, refuse: { p: 0.05, why: 'kaeru' } }, back: '文句を言っていた人が、いちばんよく走った。' },
      { id: 'mushi', say: 'いちいち聞くな。ほっとけ', note: 'ご意見の係をやめる', does: { route: ['iri', 'meshi'], sour: { p: 0.5, why: 'mushi' } }, back: '速かった。半分は、言えなかったことを家で言った。' },
      { id: 'amakuchi', say: 'カレーは1種類にしろ', note: 'カレーが倍の速さに', does: { time: { meshi: 0.5 }, sour: { p: 0.15, why: 'karai' } }, back: '速い。甘口がないと、帰る人がいる。' },
      { id: 'kane', say: '高くして、客をへらせ', note: '3割がことわる。残りは気が長い', does: { refuse: { p: 0.3, why: 'takai' }, patience: 1.7 }, back: '空いていて、気持ちがいい。30人は、入っていない。' },
    ],
    troubles: [
      { id: 'sashizu', t: 15, say: '客が10人、係に指図を始めました', usual: 0, choices: [
        { say: 'はい、はいと聞く', does: { away: { from: 'iken', n: 1, for: 9 } }, back: '係が1人、9秒うなずいていた。' },
        { say: '「じゃあ、お願いします」', does: { slow: [{ spot: 'meshi', by: 0.6, for: 9 }, { spot: 'iken', by: 0.6, for: 9 }], leave: { spot: 'iri', p: 0.2, why: 'kaeru' } }, back: '半分は手伝った。半分は急に用事を思い出した。', then: 'tebiki' },
        { say: '指図どうしで話しあわせろ', does: { calm: 3.5, slow: [{ spot: 'iken', by: 2.6, for: 10 }] }, back: '指図する人が、指図する人に指図した。ご意見係の前がふさがった。' }] },
      { id: 'sekinin', t: 34, say: '「責任者を出せ」と言われました', usual: 1, choices: [
        { say: '俺だ', does: { calm: 2.5, slow: [{ spot: 'iken', by: 2.6, for: 10 }] }, back: '全員が、はじめから言いなおした。' },
        { say: '確認します、と言う', does: { slow: [{ spot: 'iken', by: 1.4, for: 8 }] }, back: '確認には、8秒かかった。' },
        { say: '「あなたです」', does: { slow: [{ spot: 'iken', by: 0.55, for: 10 }], sour: { p: 0.03, why: 'sekinin' } }, back: 'その人は、腕を組むのをやめて、列をさばいた。' }] },
    ],
    memo: 'きょうの客は、去年までの係です。',
  },
].map((s) => ({ ...s, more: MORE[s.id], after: AFTER }));

/** 帰った人の、ひとこと。wait: は、どの列で待ちきれなくなったか */
export const WHY = {
  nurui: ['甘酒がぬるい', 'ぬるかった'], nige: ['払わずに帰った', 'あ、払うの忘れた'], komakai: ['細かいお金がなかった', '千円札しかないよ'],
  kao: ['顔も見てもらえなかった', 'いま、目が合った？'], modoranai: ['整理券の時間に戻れなかった', 'え、もうよんだの？'], nise: ['ちがうカメだった', 'このカメ、だれ？'], sen: ['31人めだった', '来たのに、終わり？'],
  soba: ['焼きそばが食べたかった', '焼きそばは？'], denchi: ['スマホの電池が切れた', '充電が2%しかない'],
  hanabi: ['切符を買っていて花火を見のがした', '音だけ聞こえた'], deguchi: ['降りた駅で止められた', '入った記録がない？'],
  hako: ['箱に言っても、しかたない', '箱に向かって言うの？'], kaeru: ['腕章をつけられそうになって帰った', '俺は言うだけなんで'], mushi: ['意見を言えなかった', '俺の話、聞いてる？'], karai: ['甘口がなかった', '辛いのしかないの？'], takai: ['高くてやめた', '高いよ'],
  koge: ['甘酒がこげくさかった', 'こげてない？'], kaichou: ['会長にこぼされた', '会長、こぼれてます'], yusuru: ['部長がかわいそうだった', '寝かせてあげて'], hanko: ['サインではなく、はんこだった', 'これ、はんこ？'], saigo: ['後ろにまわされて帰った', '10枚だけなのに'],
  zuru: ['先に買った人がいた', 'いま、ぬかした？'], miotoshi: ['出演者を見に行って、戻らなかった', 'え、本人が焼いてる？'], sekinin: ['責任者にされて帰った', '俺が責任者？'],
  ...WHY_MORE,
  close: ['終わってしまった', 'え、もう終わり？'],
};
