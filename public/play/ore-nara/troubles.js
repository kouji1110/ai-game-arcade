/*
 * 2回めからの事件。1回めは stages.js の troubles（客として見たのと同じ2つ）。そのあとは、その2つとこの3つから、毎回2つを引く。
 * 同じ事件は運営にも起きる。運営は usual で答える。書き方は stages.js の troubles と同じ。
 * then は、その答えが生んだつづき（AFTER の名前）。12秒あとに起きる。運営の答え（usual）には付けない。
 */
export const MORE = {
  amazake: [
    { id: 'neko', say: 'ねこがなべのわきで寝ています', usual: 0, choices: [
      { say: 'よけてつげ', does: { slow: [{ spot: 'ama', by: 1.3, for: 10 }], calm: 2 }, back: 'つぐのは、おそくなった。寝顔を見て待てる人がふえた。' },
      { say: 'どかせ', does: { away: { from: 'ama', n: 1, for: 5 }, calm: -1 }, back: '3回どかして、3回もどってきた。' },
      { say: '抱いて会計しろ', does: { slow: [{ spot: 'kane', by: 1.5, for: 12 }], calm: 4 }, back: 'おつりは片手で数えた。それでも、会計の前ではだれも怒らない。' }] },
    { id: 'mochi', say: '近所の人がおもちを30個くれました', usual: 2, choices: [
      { say: '甘酒に入れろ', does: { slow: [{ spot: 'ama', by: 1.35, for: 12 }], calm: 4 }, back: 'もち入りになって、待つかいができた。つぐのは、おそくなった。', then: 'yaki' },
      { say: 'ならんでいる人に配れ', does: { away: { from: 'kane', n: 1, for: 8 }, calm: 3 }, back: '口がふさがって、文句が止まった。配る係が1人いった。' },
      { say: 'ありがたく、しまっておく', does: { sour: { p: 0.06, why: 'mochi' } }, back: '係のうしろに、もちが30個。みんな見ていた。' }] },
    { id: 'satsu', say: 'みんな、一万円札で払いはじめました', usual: 0, choices: [
      { say: '両替してこい', does: { away: { from: 'kane', n: 1, for: 7 } }, back: '係が1人、7秒走った。両替した店で甘酒の列を聞かれた。' },
      { say: 'おつりも甘酒で払え', does: { slow: [{ spot: 'kane', by: 0.7, for: 10 }], sour: { p: 0.1, why: 'tsuri' } }, back: '会計は速くなった。9,700円ぶんの甘酒は飲めない。' },
      { say: 'となりの人とまとめて払え', does: { slow: [{ spot: 'kane', by: 1.3, for: 6 }], calm: 1.5 }, back: '知らない人どうしで貸し借りが始まった。少し仲よくなった。' }] },
  ],
  sign: [
    { id: 'ink', say: 'サインペンのインクが切れました', usual: 0, choices: [
      { say: '買ってこい', does: { away: { from: 'uke', n: 1, for: 9 }, slow: [{ spot: 'kame', by: 1.4, for: 4 }] }, back: '係が1人走った。赤いペンしか売っていなかった。' },
      { say: 'そのまま書かせろ', does: { slow: [{ spot: 'kame', by: 0.7, for: 9 }], sour: { p: 0.24, why: 'mienai' } }, back: '速くなった。見えないサインになった。' },
      { say: '列の人に借りろ', does: { slow: [{ spot: 'kame', by: 2, for: 9 }], calm: 2.5 }, back: '全員が自分のペンを使ってほしいと言った。' }] },
    { id: 'usagi', say: 'ウサギが「先に着いたのはぼくだ」と言っています', usual: 0, choices: [
      { say: 'ならんでもらう', does: { away: { from: 'uke', n: 1, for: 6 } }, back: '係が1人、昔の話を最後まで聞いた。' },
      { say: '部長に決めさせろ', does: { slow: [{ spot: 'kame', by: 2.4, for: 9 }], calm: 3 }, back: '部長はゆっくり首を横にふった。みんなが拍手した。' },
      { say: '先に入れてやれ', does: { sour: { p: 0.14, why: 'usagi' } }, back: 'サインをもらってすぐ帰った。列の人は見ていた。' }] },
    { id: 'kanji', say: '名前の漢字が、むずかしい人が来ました', usual: 1, choices: [
      { say: 'ひらがなで書け', does: { slow: [{ spot: 'kame', by: 0.5, for: 10 }], sour: { p: 0.06, why: 'kana' } }, back: 'それからは、みんなひらがなになった。速くはなった。' },
      { say: '最後まで書いてもらう', does: { slow: [{ spot: 'kame', by: 1.8, for: 7 }], calm: 2 }, back: '24画を、1画ずつ書いた。最後の点で、声があがった。' },
      { say: '係が下書きしろ', does: { away: { from: 'hagasu', n: 1, for: 9 }, slow: [{ spot: 'kame', by: 0.5, for: 9 }] }, back: '係が1人、下書きをした。字は係のほうがうまかった。' }] },
  ],
  fes: [
    { id: 'daruma', say: '入口のまん中に雪だるまができています', usual: 1, choices: [
      { say: 'どかせ', does: { away: { from: 'iri', n: 1, for: 5 }, calm: -1 }, back: '係が1人でころがした。作った子が見ていた。' },
      { say: 'よけて通ってもらう', does: { slow: [{ spot: 'iri', by: 1.3, for: 9 }] }, back: 'よけるたびにみんな1回さわった。' },
      { say: 'もぎりをやらせろ', does: { slow: [{ spot: 'iri', by: 0.6, for: 10 }], sour: { p: 0.06, why: 'daruma' } }, back: '切符を口にさして通る。速いけれど、だれも見ていない。' }] },
    { id: 'oto', say: 'マイクの音が出なくなりました', usual: 0, choices: [
      { say: '直るまで待ってもらう', does: { calm: -2 }, back: '静かになったら、寒いことに気がついた。' },
      { say: '客に歌わせろ', does: { calm: 3, slow: [{ spot: 'wc', by: 1.5, for: 9 }] }, back: '大合唱になった。トイレの中でも歌うので、出てこない。' },
      { say: '身ぶりだけでやらせろ', does: { calm: 1.5, sour: { p: 0.07, why: 'kikoenai' } }, back: '前の人にはうけた。後ろの人は体操だと思った。' }] },
    { id: 'sauce', say: '焼きそばのソースがあと10人ぶんです', usual: 2, choices: [
      { say: 'うすめろ', does: { sour: { p: 0.1, why: 'usui' } }, back: '列は止まらなかった。味は雪に近づいた。' },
      { say: '塩にしろ', does: { slow: [{ spot: 'yaki', by: 1.3, for: 9 }], calm: 1 }, back: '塩をふるだけなのに、係が全員で味見をした。' },
      { say: '買いに行ってくれ', does: { away: { from: 'yaki', n: 1, for: 9 } }, back: '係が1人、雪の中を9秒走った。' }] },
  ],
  hanabi: [
    { id: 'geta', say: 'げたのひもが切れた人が橋で動けません', usual: 0, choices: [
      { say: '係がおぶう', does: { away: { from: 'hashi', n: 1, for: 8 } }, back: '係が1人、駅までおぶって走った。' },
      { say: '手ぬぐいで直せ', does: { slow: [{ spot: 'hashi', by: 1.6, for: 5 }], calm: 1.5 }, back: '5秒で直った。手ぬぐいは係の私物だった。' },
      { say: 'はだしで行け', does: { calm: -1.5, sour: { p: 0.04, why: 'hadashi' } }, back: '本人は平気だった。見ていた人の足が痛くなった。' }] },
    { id: 'mou', say: '「もう1発上がる」といううわさが流れています', usual: 0, choices: [
      { say: '「上がりません」と言って回る', does: { away: { from: 'kippu', n: 1, for: 7 } }, back: '係が1人、7秒言って回った。がっかりした顔がつづいた。' },
      { say: 'ほっとけ', does: { slow: [{ spot: 'hashi', by: 1.5, for: 9 }], calm: 1.5 }, back: '全員が橋の上で空を見上げて止まった。' },
      { say: '1発、上げろ', does: { calm: 5, slow: [{ spot: 'hashi', by: 1.7, for: 7 }, { spot: 'kaisatsu', by: 1.5, for: 7 }] }, back: '本当に上がった。駅員も見ていた。' }] },
    { id: 'coin', say: '券売機に五百円玉がつまりました', usual: 1, choices: [
      { say: 'たたけ', does: { slow: [{ spot: 'kippu', by: 2, for: 5 }], calm: 1 }, back: '3回めで出てきた。4枚、出てきた。' },
      { say: '窓口だけで売る', does: { slow: [{ spot: 'kippu', by: 1.3, for: 10 }] }, back: '窓口の人が急いで1枚ずつ切った。' },
      { say: '降りてから払わせろ', does: { slow: [{ spot: 'kippu', by: 0.4, for: 9 }], sour: { p: 0.08, why: 'deguchi' } }, back: 'ここの列は消えた。降りた駅に列ができた。' }] },
  ],
  ore: [
    { id: 'tsukurikata', say: 'カレーの列で「俺の作り方」が始まりました', usual: 0, choices: [
      { say: '聞いておく', does: { slow: [{ spot: 'meshi', by: 1.35, for: 8 }] }, back: 'かくし味は、3つあった。かくしていなかった。' },
      { say: 'おたまをわたせ', does: { slow: [{ spot: 'meshi', by: 0.55, for: 11 }], sour: { p: 0.11, why: 'oreaji' } }, back: '速かった。カレーはその人の家の辛さになった。' },
      { say: 'となりの人に言わせろ', does: { slow: [{ spot: 'iken', by: 0.6, for: 10 }], calm: 1 }, back: 'となりの人にも作り方があった。言いおわった人は、ご意見係ですぐすんだ。' }] },
    { id: 'kosan', say: '「俺は30年前から来ている」という人が2人います', usual: 1, choices: [
      { say: '2人とも先頭にしろ', does: { sour: { p: 0.11, why: 'kosan' } }, back: '先頭が2人になった。どちらも、ゆずらなかった。' },
      { say: '話を書きとる', does: { away: { from: 'iken', n: 1, for: 7 }, calm: 1.5 }, back: '係が1人、年表にした。1人は、29年だった。' },
      { say: '2人で話させろ', does: { calm: 3, slow: [{ spot: 'iken', by: 0.75, for: 10 }] }, back: '昔はよかったらしい。聞いているうちに、言うことを忘れた人がいた。' }] },
    { id: 'retsu', say: '列のならび方が、3通りになりました', usual: 0, choices: [
      { say: '1列にもどす', does: { away: { from: 'iri', n: 1, for: 6 } }, back: '係が1人で、頭を下げながら1列にした。' },
      { say: '3通りのままでいい', does: { slow: [{ spot: 'iri', by: 0.6, for: 10 }, { spot: 'iken', by: 2, for: 10 }] }, back: '入口は速くなった。ご意見係の前で、3通りがぶつかった。' },
      { say: '好きな列をえらばせろ', does: { calm: 2.5, sour: { p: 0.1, why: 'tonari' } }, back: 'みんな、となりの列ばかり見ていた。' }] },
  ],
};

/** 自分の答えが生んだ、つづき */
export const AFTER = {
  yaki: { id: 'yaki', say: '「もちは焼いてほしい」と言う人が出てきました', usual: 0, choices: [
    { say: 'そのまま入れろ', does: { sour: { p: 0.05, why: 'yaite' } }, back: '焼いてほしかった人は、1口で置いた。' },
    { say: 'なべの火で焼け', does: { slow: [{ spot: 'ama', by: 1.4, for: 8 }], calm: 3 }, back: 'いいにおいがして、だれも帰れなくなった。' },
    { say: '焼きたい人が焼け', does: { slow: [{ spot: 'ama', by: 0.8, for: 9 }], leave: { spot: 'ama', p: 0.12, why: 'kogashi' } }, back: 'なべのまわりに、もち係が5人できた。1つ、こげた。' }] },
  kaichou: { id: 'kaichou', say: '会長がつぎながら、あいさつを始めました', usual: 0, choices: [
    { say: '最後まで聞く', does: { slow: [{ spot: 'ama', by: 1.35, for: 8 }], calm: 2 }, back: '「最後に」が、3回あった。' },
    { say: 'マイクをわたせ', does: { calm: 3.5, slow: [{ spot: 'kane', by: 1.4, for: 8 }] }, back: '歌になった。会計の係も手拍子をした。' },
    { say: '「こぼれてます」と言え', does: { away: { from: 'ama', n: 1, for: 5 } }, back: '係が1人、ずっとふいていた。' }] },
  okita: { id: 'okita', say: '部長が起きて、はんこの色紙を見ています', usual: 0, choices: [
    { say: '1枚ずつ書きなおしてもらえ', does: { slow: [{ spot: 'kame', by: 1.6, for: 8 }], calm: 2 }, back: '部長は、はんこの横にサインを足した。' },
    { say: '見なかったことにしろ', does: { sour: { p: 0.08, why: 'hanko' } }, back: '部長はしばらくこちらを見ていた。' },
    { say: '部長のこうらにも押せ', does: { slow: [{ spot: 'kame', by: 1.8, for: 4 }], calm: 3.5 }, back: 'こうらに、はんこが1つ。写真をとる人の列ができた。' }] },
  kaien: { id: 'kaien', say: '開演の時間です。出演者はまだ焼いています', usual: 0, choices: [
    { say: 'ステージへ返せ', does: { slow: [{ spot: 'yaki', by: 1.5, for: 6 }] }, back: '最後の1枚まで焼いてから、走っていった。' },
    { say: '焼きながら歌え', does: { slow: [{ spot: 'yaki', by: 1.25, for: 10 }], calm: 4 }, back: '鉄板の前がいちばんいい席になった。' },
    { say: '係が代わりに歌え', does: { away: { from: 'iri', n: 1, for: 8 }, calm: 1.5 }, back: '係が1人、歌った。アンコールはなかった。' }] },
  shashin: { id: 'shashin', say: '係にカメラが12台あずけられました', usual: 0, choices: [
    { say: '全部とれ', does: { slow: [{ spot: 'hashi', by: 1.45, for: 8 }], calm: 3 }, back: '12台とも同じ写真がとれた。' },
    { say: '全員まとめて1枚にしろ', does: { slow: [{ spot: 'hashi', by: 2.2, for: 3 }], calm: 1.5 }, back: '知らない人どうしの、集合写真になった。' },
    { say: 'カメラを返せ', does: { away: { from: 'hashi', n: 1, for: 5 } }, back: 'どれがだれのか、もう分からなかった。' }] },
  tebiki: { id: 'tebiki', say: '手伝いの人が手引き書を書きはじめました', usual: 0, choices: [
    { say: 'そのとおりにやれ', does: { slow: [{ spot: 'iken', by: 0.75, for: 8 }, { spot: 'meshi', by: 1.3, for: 8 }] }, back: '12ページあった。3ページめまでは速くなった。' },
    { say: '読まずに受けとれ', does: { sour: { p: 0.05, why: 'yomazu' } }, back: '表紙の題は「読まない人へ」だった。' },
    { say: '次の人にわたせ', does: { away: { from: 'iken', n: 1, for: 5 }, calm: 2.5 }, back: '次の人は、1行めから書きなおした。' }] },
};

/** 帰った人の、ひとこと（stages.js の WHY のつづき） */
export const WHY_MORE = {
  mochi: ['もちをもらえなかった', 'うしろの、もちは？'], tsuri: ['おつりが甘酒だった', '9,700円ぶん？'], yaite: ['もちが焼いていなかった', '焼いてないの？'], kogashi: ['もちをこがして帰った', 'あ、こげた'],
  mienai: ['サインが見えなかった', 'これ、書いてある？'], usagi: ['ウサギに先をこされた', 'またウサギ？'], kana: ['名前がひらがなだった', '漢字なんですけど'],
  daruma: ['雪だるまに切符を返してもらえなかった', '雪だるまが切符を…'], kikoenai: ['後ろまで伝わらなかった', '体操してる？'], usui: ['焼きそばの味がしなかった', '味、した？'],
  hadashi: ['見ていて足が痛くなった', '痛い痛い'], oreaji: ['カレーがよその家の辛さだった', 'これ、だれの味？'], kosan: ['先頭が急に2人ふえた', '30年前って何？'], tonari: ['となりの列のほうが速かった', 'あっちが速い'], yomazu: ['手引き書を読んでもらえなかった', '読んでないでしょ'],
};
