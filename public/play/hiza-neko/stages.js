/**
 * One afternoon with a cat on the lap. `want` is what has to come to the hand; `say` is said at the start, `got` when it is there.
 * New ones go before the last: the last one moves the cat itself. `hint` is shown after two tries that did not work.
 */
export const STAGES = [
  {
    id: 'mikan', time: '1時', name: 'みかん', want: 'mikan', sky: 0,
    say: 'みかんが、とおい。', got: 'あまかった。',
    hint: '新聞のはしを、指で引く。',
    things: [{ k: 'shinbun', x: 186, y: 300, a: 0.12 }, { k: 'mikan', x: 190, y: 254 }],
    fixed: [{ k: 'pot', x: 56, y: 70 }, { k: 'stove', x: 306, y: 74 }],
  },
  {
    id: 'remote', time: '1時40分', name: 'リモコン', want: 'remote', sky: 0.1,
    say: '手だけでは、とどかない。', got: 'やっていたのは、ねこの番組。',
    hint: 'まごのてを押すと、手に持つ。リモコンの手前の空きかんは、鳴る。',
    things: [{ k: 'zabuton', x: 74, y: 410, a: 0.2 }, { k: 'mago', x: 76, y: 408, a: -0.5 }, { k: 'remote', x: 258, y: 214, a: 0.5 }, { k: 'can', x: 232, y: 278 }],
    fixed: [{ k: 'pot', x: 56, y: 70 }, { k: 'stove', x: 306, y: 74 }],
  },
  {
    id: 'phone', time: '2時20分', name: 'スマホ', want: 'phone', sky: 0.2,
    say: '母から、電話。', got: '「いま、なにしてるの」「ねこ」',
    hint: '先に、まごのてで鈴をどける。それから、充電のコードを引く。',
    things: [{ k: 'suzu', x: 148, y: 186 }, { k: 'mago', x: 66, y: 420, a: -0.4 }, { k: 'phone', x: 78, y: 84, a: 0.3 }],
    fixed: [{ k: 'stove', x: 306, y: 74 }, { k: 'pot', x: 176, y: 236 }, { k: 'daruma', x: 256, y: 150 }],
    cords: [{ to: 'phone', path: [[262, 392], [306, 352], [262, 300], [236, 236], [196, 176], [132, 130], [78, 84]] }],
  },
  {
    id: 'shinbun', time: '3時', name: '新聞', want: 'shinbun', sky: 0.35,
    say: '今夜のテレビは、なんだっけ。', got: '6時から、ねこの番組。',
    hint: 'さっと引きぬくと、花びんは、ついてこない。',
    things: [{ k: 'shinbun', x: 180, y: 264, a: 0 }, { k: 'kabin', x: 180, y: 246 }],
    fixed: [{ k: 'pot', x: 142, y: 326 }, { k: 'daruma', x: 212, y: 326 }, { k: 'hibachi', x: 306, y: 74 }],
  },
  {
    id: 'tea', time: '3時30分', name: 'お茶', want: 'tea', sky: 0.5,
    say: '入れたのは、2時間前。', got: 'ぬるい。でも、うまい。',
    hint: '本を1さつずつどけて、ふろしきを、ゆっくり引く。',
    things: [
      { k: 'furoshiki', x: 126, y: 300, a: 0.06 }, { k: 'tea', x: 100, y: 256 },
      { k: 'hon', x: 98, y: 318, a: 0.2 }, { k: 'hon', id: 'hon2', x: 138, y: 332, a: -0.3 }, { k: 'hon', id: 'hon3', x: 154, y: 294, a: 0.5 },
    ],
    fixed: [{ k: 'pot', x: 56, y: 70 }, { k: 'stove', x: 306, y: 74 }],
  },
  {
    id: 'robo', time: '4時10分', name: '読みかけの本', want: 'hon', sky: 0.65,
    say: 'そうじ機が、本をのせて走っていった。', got: '犯人は、ねこだった。',
    hint: '右のかべの箱をどけると、手前まで来る。ぶつかる前に、リモコンで止める。',
    things: [{ k: 'robo', x: 62, y: 96, way: 0 }, { k: 'hon', x: 62, y: 96, a: 0.2 }, { k: 'switch', x: 112, y: 392 }, { k: 'mago', x: 62, y: 446, a: -0.4 }, { k: 'hako', x: 318, y: 236 }],
    fixed: [],
  },
  {
    id: 'kan', time: '4時50分', name: 'クッキーのかん', want: 'kan', sky: 0.82,
    say: 'いちばん上のたなから、落ちていた。', got: '中は、ぬいばりと糸。',
    hint: 'まごのてで、ほうきを。ほうきで、じゅうたんを。',
    things: [
      { k: 'rag', x: 250, y: 96, a: 0.04 }, { k: 'kan', x: 256, y: 54 }, { k: 'houki', x: 60, y: 152, a: -0.2 },
      { k: 'mago', x: 306, y: 440, a: 0.5 }, { k: 'suzu', x: 236, y: 268 }, { k: 'can', x: 196, y: 316 },
    ],
    fixed: [{ k: 'pot', x: 56, y: 70 }, { k: 'daruma', x: 316, y: 316 }],
  },
  {
    id: 'neko', time: '5時30分', name: 'トイレ', want: 'neko', sky: 1, cat: true, spot: { x: 264, y: 374, r: 26 },
    say: 'もう、限界。', got: 'もどったら、ねこは、わたしのざぶとんに移っていた。',
    hint: 'ひざかけのはしを、ゆっくり、ゆっくり。通り道の鈴は、先にどける。',
    things: [{ k: 'hizakake', x: 180, y: 446, a: 0 }, { k: 'neko', x: 180, y: 446 }, { k: 'suzu', x: 246, y: 402 }, { k: 'can', x: 204, y: 352 }],
    fixed: [{ k: 'stove', x: 318, y: 268 }],
  },
];
