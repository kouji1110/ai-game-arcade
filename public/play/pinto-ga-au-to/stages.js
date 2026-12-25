/*
 * 14枚。x と h はメートル、空の物（sky）は写真の 1000×1250 の上のピクセル。絵は draw.js（look）と back.js（back）。
 * say は最初の1行、back は裏に書いてあること（14枚を続けて読むと1つの話になる。何の話かは、どのページにも書かない）。
 */
export const STAGES = [
  {
    id: 'tsuki', name: '月をつまむ', date: [98, 7, 9], back: 'yuugata', hor: 940, eye: 0.82, f: 0.12,
    goal: '月を指でつまむ', tip: '押した物にピントが合って、動きだします', hint: '月を押すと動きだします。指のあいだに来たら、シャッター。',
    note: 'つかまえた。すぐ放した。',
    things: [
      { id: 'moon', name: '月', look: 'moon', sky: true, u: 1, size: 62, go: { how: 'loop', x: [-90, 1090], y: [860, 250], sec: 8, from: 0.14 }, touch: [[0, 0, 1.7]] },
      { id: 'imouto', name: '女の子', look: 'pinch', u: 0.12, x: -0.2, touch: [[0, -1.08, 0.2], [0, -0.75, 0.25], [0.42, -1.36, 0.12]] },
    ],
    needs: [{ a: 'moon', at: [0, 0], b: 'imouto', on: [0.42, -1.375], ok: 34 }],
    miss: { moon: '月が指のあいだにいない。' },
  },
  {
    id: 'soft', name: '雲のソフトクリーム', date: [98, 8, 2], back: 'natsu', hor: 1010, eye: 1.0, f: 0.18,
    goal: '雲をコーンに乗せる', tip: 'ほかの物を押すと、いまの物は止まります', hint: 'おばあちゃんを押して、雲の通る所へ。それから雲を押して待ちます。',
    note: 'おばあちゃんは「雨の味がする」と言った。',
    things: [
      { id: 'kumo', name: '雲', look: 'soft', sky: true, u: 1, size: 100, y: 440, go: { how: 'loop', x: [-170, 1170], sec: 7.5, from: 0.2 }, touch: [[0, -0.9, 1.6]] },
      { id: 'baaba', name: 'おばあちゃん', look: 'baaba', u: 0.18, go: { how: 'pong', x: [-0.42, 0.12], sec: 3.2 }, t0: 0.2, touch: [[0, -1.22, 0.22], [0, -0.85, 0.3], [0.3, -1.55, 0.14]] },
    ],
    needs: [{ a: 'kumo', at: [0, 0], b: 'baaba', on: [0.3, -1.695], ok: 34 }],
    miss: { kumo: '雲がコーンに乗っていない。' },
  },
  {
    id: 'hige', name: 'おじさんのひげ', date: [98, 8, 15], back: 'hama', hor: 760, eye: 1.32, f: 0.08,
    goal: 'つばめをひげにする', tip: 'じゃまな人は、動かしてどけます', hint: '日がさの人を押して、どいてもらいます。つぎにつばめ。',
    note: 'ひげは「チチッ」と鳴いて飛んでいった。',
    things: [
      { id: 'tsubame', name: 'つばめ', look: 'tsubame', u: 0.25, go: { how: 'loop', x: [-0.95, 0.95], h: [1.52, 1.44], wave: [0.045, 2], sec: 4.6, from: 0.1 }, touch: [[0, 0, 0.17]] },
      { id: 'oji', name: 'おじさん', look: 'oji', u: 0.42, go: { how: 'pong', x: [-0.12, 0.2], h: [0, 0.05], sec: 2.4 }, touch: [[0, -1.6, 0.26], [0, -1.05, 0.42]] },
      { id: 'kasa', name: '日がさ', look: 'kasa', u: 0.08, go: { how: 'loop', x: [1.5, -1.5], sec: 6, from: 0.49 }, touch: [[0, -1.35, 0.42], [0, -0.8, 0.3]] },
    ],
    needs: [{ a: 'tsubame', at: [0, 0], b: 'oji', on: [0, -1.522], ok: 34 }],
    clear: [{ by: 'kasa', of: 'oji', at: [0, -1.55], mid: [0, -1.3], w: 0.4, r: 110 }],
    miss: { tsubame: 'ひげが鼻の下にない。' },
    hide: { kasa: '日がさの人が前にいる。' },
  },
  {
    id: 'tenohira', name: '手のひらのお父さん', date: [98, 9, 6], back: 'hara', hor: 640, eye: 1.0, f: 0.1,
    goal: 'お父さんを手の⁠ひらに乗せる', tip: '遠くへ行く人は、何度も押して追いかけます', hint: 'お父さんは遠くへ歩いて、ピントから出ると止まります。何度も押すか、下の目盛りを左へ動かして追いかけます。',
    note: 'お父さんは105グラム。',
    things: [
      { id: 'chichi', name: 'お父さん', look: 'chichi', u: 0.42, x: 0.806, go: { how: 'pong', u: [0.42, 0.95], soft: false, sec: 7.5 }, touch: [[0, -0.9, 0.75]] },
      { id: 'imouto', name: '女の子', look: 'palm', u: 0.1, x: -0.37, touch: [[0, -1.04, 0.2], [0, -0.65, 0.25], [0.42, -0.86, 0.14]] },
    ],
    needs: [{ a: 'chichi', at: [0, 0], b: 'imouto', on: [0.47, -0.876], ok: 30 }],
    miss: { chichi: 'お父さんが手の⁠ひらに立っていない。' },
  },
  {
    id: 'hanabi', name: '花火のわたげ', date: [98, 9, 12], back: 'yoru', hor: 1000, eye: 1.02, f: 0.16,
    goal: '花火をわたげにする', hint: '花火が開いたらお母さんを押すと、開いたまま止まります。',
    note: 'お母さんがふうっとやったら、本当に消えた。',
    things: [
      { id: 'hanabi', name: '花火', look: 'hanabi', sky: true, u: 1, size: 165, go: { how: 'boom', sec: 3, spots: [[270, 330], [640, 372], [420, 300], [800, 352]] }, touch: [[0, 0, 1.2]] },
      { id: 'haha', name: 'お母さん', look: 'haha', u: 0.16, go: { how: 'pong', x: [-0.5, 0.08], h: [-0.03, 0.04], sec: 3.4 }, t0: 0.5, touch: [[0, -1.35, 0.22], [0, -0.9, 0.3], [0.4, -1.4, 0.16]] },
    ],
    needs: [{ a: 'hanabi', at: [0, 0], b: 'haha', on: [0.45, -1.77], ok: 42, phase: [0.4, 0.78] }],
    miss: { hanabi: '花火が茎の先にない。' },
    phase: { '-1': 'まだ開いていない。', 1: 'もう散っている。' },
  },
  {
    id: 'bus', name: 'バスを背負うカメ', date: [98, 10, 4], back: 'machi', hor: 700, eye: 0.98, f: 0.3,
    goal: 'カメにバスを背負わせる', tip: 'カメだけは、見ているあいだ動きません', hint: 'カメだけは、見ているあいだ動きません。目をはなすと歩きます。',
    note: 'バスは3分おくれた。',
    things: [
      { id: 'bus', name: 'バス', look: 'bus', sky: true, u: 1, size: 100, y: 624, go: { how: 'loop', x: [1160, -160], sec: 6, from: 0.18 }, touch: [[0, -0.5, 1.4]] },
      { id: 'kame', name: 'カメ', look: 'kame', u: 0.3, h: 0.9, shy: true, go: { how: 'pong', x: [-0.42, 0.42], soft: false, sec: 9, from: 0.25 }, touch: [[0, -0.1, 0.24]] },
    ],
    needs: [{ a: 'bus', at: [0, 0], b: 'kame', on: [0, -0.188], ok: 34 }],
    miss: { bus: 'バスがこうらに乗っていない。' },
  },
  {
    id: 'dango', name: '三色だんご', date: [98, 11, 23], back: 'aki', hor: 900, eye: 0.86, f: 0.1,
    goal: '3つをくしにさす', tip: 'くしの切れた所に、1つずつ止めます', hint: '1つずつ、くしの切れた所で止めます。止めるには、つぎの物を押します。',
    note: '3つともわたしが食べた。撮る⁠人は、いつも食べられない。',
    things: [
      { id: 'moon', name: '月', look: 'moon', sky: true, u: 1, size: 62, y: 552, go: { how: 'loop', x: [1090, -90], sec: 7, from: 0.12 }, touch: [[0, 0, 1.6]] },
      { id: 'ball', name: 'ボール', look: 'ball', u: 0.72, x: 0.425, go: { how: 'toss', h: [0.7, 2.6], sec: 3 }, t0: 0.25, touch: [[0, 0, 0.36]] },
      { id: 'fuusen', name: '風船', look: 'fuusen', u: 0.42, x: -0.052, go: { how: 'pong', h: [0.62, 2.05], sec: 3.4 }, t0: 0.3, touch: [[0, 0, 0.17]] },
      { id: 'imouto', name: '女の子', look: 'dango', u: 0.1, x: -0.28, touch: [[0, -1.05, 0.2], [0, -0.7, 0.25]] },
    ],
    needs: [
      { a: 'fuusen', at: [0, 0], b: 'imouto', on: [0.247, -1.247], ok: 32 },
      { a: 'ball', at: [0, 0], b: 'imouto', on: [0.412, -1.247], ok: 32 },
      { a: 'moon', at: [0, 0], b: 'imouto', on: [0.577, -1.247], ok: 32 },
    ],
    miss: { fuusen: 'ピンクがくしにささっていない。', ball: '緑がくしにささっていない。', moon: '白がくしにささっていない。' },
  },
  {
    id: 'tenshi', name: 'おじいちゃん、天使になる', date: [99, 1, 2], back: 'yuki', hor: 760, eye: 1.18, f: 0.08,
    goal: '頭に輪、背中に羽', tip: '走る子は、はしに寄せて止めます', hint: '走る子をはしへ。おじいちゃんはまん中へ。輪が頭の上に来たら、鳥を押します。',
    note: 'おじいちゃんは「まだ早い」と言った。',
    things: [
      { id: 'sagi', name: '鳥', look: 'sagi', sky: true, u: 1, size: 270, go: { how: 'loop', x: [-300, 1300], y: [806, 778], sec: 9, from: 0.2 }, touch: [[0, -0.1, 0.8]] },
      { id: 'wa', name: '輪', look: 'wa', u: 0.72, go: { how: 'loop', x: [-2.4, 2.4], h: [1.72, 1.72], arc: 0.67, sec: 3.6, from: 0.27 }, touch: [[0, 0, 0.42]] },
      { id: 'jiji', name: 'おじいちゃん', look: 'jiji', u: 0.4, go: { how: 'pong', x: [-0.16, 0.16], sec: 3 }, t0: 0.3, touch: [[0, -1.42, 0.24], [0, -0.95, 0.4]] },
      { id: 'boushi', name: '走る子', look: 'boushi', u: 0.08, go: { how: 'pong', x: [-0.95, 0.95], soft: false, sec: 4, from: 0.45 }, touch: [[0, -0.95, 0.24], [0, -0.6, 0.25]] },
    ],
    needs: [
      { a: 'wa', at: [0, 0], b: 'jiji', on: [0, -1.74], ok: 38 },
      { a: 'sagi', at: [0, 0], b: 'jiji', on: [0, -1.13], ok: 44 },
    ],
    clear: [{ by: 'boushi', of: 'jiji', at: [0, -1.2], mid: [0, -0.9], w: 0.2, r: 130 }],
    miss: { wa: '輪が頭の上にない。', sagi: '羽が背中から出ていない。' },
    hide: { boushi: '走る子が前にいる。' },
  },
  {
    id: 'tou', name: 'カメとお父さんと月', date: [99, 2, 28], back: 'umebayashi', hor: 640, eye: 1.0, f: 0.24,
    goal: 'カメにお父さん、その手に月', tip: 'カメは、見ていないあいだに歩きます', hint: 'お父さんと月をそろえたら、下の目盛りをだれもいない距離に動かして、カメが下に来るのを待ちます。',
    note: 'お兄ちゃんはこのあと、荷物のつづきをつめた。',
    things: [
      { id: 'moon', name: '月', look: 'moon', sky: true, u: 1, size: 62, go: { how: 'loop', x: [-90, 1090], y: [480, 330], sec: 8, from: 0.2 }, touch: [[0, 0, 1.6]] },
      { id: 'chichi', name: 'お父さん', look: 'banzai', u: 0.9, x: 0.55, go: { how: 'pong', u: [0.46, 0.93], soft: false, sec: 7, from: 0.1 }, touch: [[0, -0.9, 0.75]] },
      { id: 'kame', name: 'カメ', look: 'kame', u: 0.24, h: 0.58, shy: true, go: { how: 'pong', x: [-0.42, 0.42], soft: false, sec: 9, from: 0.1 }, touch: [[0, -0.1, 0.24]] },
    ],
    needs: [
      { a: 'chichi', at: [0, 0], b: 'kame', on: [0, -0.203], ok: 34 },
      { a: 'moon', at: [0, 1], b: 'chichi', on: [0, -2.1], ok: 36 },
    ],
    miss: { chichi: 'お父さんがこうらに立っていない。', moon: '月が手の上にない。' },
  },
  {
    id: 'te', name: '手をつなぐ', date: [99, 3, 27], back: 'minato', hor: 560, eye: 1.6, f: 0.28,
    goal: '船の手に、手を重ねる', tip: '船は、もどってきません', hint: '船は遠くなるだけで、もどりません。先に見送る人をどかします。',
    note: 'この1枚だけ、わたしが撮った。',
    things: [
      { id: 'fune', name: '船', look: 'fune', u: 0.7, x: 0, go: { how: 'away', u: [0.7, 0.965], x: [-0.35, -1.2], sec: 11 }, touch: [[0.7, -2.4, 0.9], [0, -0.6, 2]] },
      { id: 'miokuri', name: '見送り', look: 'miokuri', u: 0.28, go: { how: 'pong', x: [-0.62, 0.62], sec: 3.4, from: 0.4 }, touch: [[0, -1.5, 0.3], [0, -1, 0.4]] },
      { id: 'te', name: '手', look: 'te', u: 0.03, go: { how: 'pong', x: [0.34, -0.02], h: [1.1, 1.7], sec: 3.6 }, t0: 0.3, touch: [[0.06, 0.12, 0.2]] },
    ],
    needs: [{ a: 'fune', at: [0.95, -2.62], b: 'te', on: [-0.055, -0.1], ok: 30 }],
    clear: [{ by: 'miokuri', of: 'te', at: [-0.05, -0.1], mid: [0, -1.4], w: 0.24, r: 60 }],
    miss: { fune: '手がとどいていない。' },
    hide: { miokuri: '見送る人が前にいる。' },
  },
  {
    id: 'tairyou', name: 'こいのぼりが大漁', date: [99, 5, 5], back: 'kawa', hor: 900, eye: 1.1, f: 0.12,
    goal: 'こいのぼりを2匹釣る', tip: '針は横に、こいは上下に動きます', hint: '2つの針とこいの、横と高さを合わせます。横はお父さん、高さはこいです。',
    note: '大物だったので、お兄ちゃんにも送った。',
    things: [
      { id: 'magoi', name: 'まごい', look: 'magoi', sky: true, u: 1, size: 132, x: 884, go: { how: 'pong', y: [90, 800], soft: false, sec: 5, from: 0.78 }, touch: [[0, 1.4, 1]] },
      { id: 'higoi', name: 'ひごい', look: 'higoi', sky: true, u: 0.72, size: 92, x: 564, go: { how: 'pong', y: [330, 1010], soft: false, sec: 4.4, from: 0.1 }, touch: [[0, 1.4, 1]] },
      { id: 'tsuri', name: 'お父さん', look: 'tsuri', u: 0.2, go: { how: 'pong', x: [-0.62, -0.2], sec: 3.6, from: 0.1 }, touch: [[0, -1.57, 0.2], [0, -1.05, 0.34], [0, -0.5, 0.3]] },
    ],
    needs: [
      { a: 'magoi', at: [0, 0], b: 'tsuri', on: [0.9, -1.8], ok: 34 },
      { a: 'higoi', at: [0, 0], b: 'tsuri', on: [0.5, -1.3], ok: 34 },
    ],
    miss: { magoi: 'まごいが針にかかっていない。', higoi: 'ひごいが針にかかっていない。' },
  },
  {
    id: 'medama', name: '朝の目玉焼き', date: [99, 5, 9], back: 'asa', hor: 640, eye: 1.2, f: 0.1,
    goal: '目玉焼きを作る', tip: '太陽は、見ているあいだ動きません', hint: '太陽は、ほかを見ているあいだに動きます。雲とお母さんを先にそろえて、太陽が来たら太陽を押します。',
    note: 'お母さんは「半熟がいい」と言った。',
    things: [
      { id: 'hi', name: '太陽', look: 'taiyou', sky: true, u: 1, size: 70, x: 630, shy: true, go: { how: 'pong', y: [130, 960], soft: false, sec: 8, from: 0.12 }, touch: [[0, 0, 1.6]] },
      { id: 'shiromi', name: '雲', look: 'shiromi', sky: true, u: 0.86, size: 100, y: 772, go: { how: 'loop', x: [-200, 1200], sec: 8, from: 0.14 }, touch: [[0, 0, 1.6]] },
      { id: 'haha', name: 'お母さん', look: 'pan', u: 0.15, go: { how: 'pong', x: [-0.56, -0.1], sec: 3.6, from: 0.05 }, touch: [[0, -1.36, 0.2], [0, -0.9, 0.3]] },
    ],
    needs: [
      { a: 'hi', at: [0, 0], b: 'haha', on: [0.52, -1.114], ok: 36 },
      { a: 'shiromi', at: [0, 0], b: 'haha', on: [0.52, -1.038], ok: 40 },
    ],
    miss: { hi: '黄身がフライパンにない。', shiromi: '白身がフライパンにない。' },
  },
  {
    id: 'shiofuki', name: 'おじさん、しおをふく', date: [99, 7, 20], back: 'oki', hor: 470, eye: 2.05, f: 0.1,
    goal: '頭からしおをふく', tip: 'クジラは、頭のうしろにかくします', hint: 'クジラがしおを高くふいた所で止めます。それから、おじさんを前に動かしてかくします。',
    note: 'おじさんは「今日はすずしい」と言った。',
    things: [
      { id: 'kujira', name: 'クジラ', look: 'kujira', sky: true, u: 0.93, size: 100, y: 808, go: { how: 'loop', x: [-160, 1160], sec: 9.3, from: 0.295 }, touch: [[0, 0, 1.3]] },
      { id: 'oji', name: 'おじさん', look: 'oji', u: 0.24, go: { how: 'pong', x: [-0.34, 0.42], sec: 4, from: 0.1 }, touch: [[0, -1.6, 0.26], [0, -1.05, 0.42]] },
    ],
    needs: [{ a: 'kujira', at: [0, 0], b: 'oji', on: [0, -1.6], ok: 40, beat: [3.1, 0.42, 0.72] }],
    miss: { kujira: 'クジラが頭のうしろにかくれていない。' },
    phase: { '-1': 'まだ高くふいていない。', 1: 'しおはもう止んだ。' },
  },
  {
    id: 'gum', name: '気球のふうせんガム', date: [99, 8, 13], back: 'oka', hor: 620, eye: 1.2, f: 0.12,
    goal: '気球をガムにする', tip: '気球は、近づくほど大きくなります', hint: '気球は何度も押して追いかけます。大きさが決まったら女の子を口に合わせて、最後に日がさをどかします。',
    note: 'お兄ちゃんは「腕が落ちた」と言った。',
    things: [
      { id: 'kikyu', name: '気球', look: 'kikyu', u: 0.93, x: 0.9, h: 0.57, go: { how: 'pong', u: [0.93, 0.52], soft: false, sec: 7, from: 0.08 }, touch: [[0, 0, 0.7]] },
      { id: 'kasa', name: '日がさ', look: 'kasa', u: 0.4, go: { how: 'loop', x: [-1.7, 1.7], sec: 4, from: 0.44 }, touch: [[0, -1.5, 0.42], [0, -0.7, 0.3]] },
      { id: 'imouto', name: '女の子', look: 'gum', u: 0.1, go: { how: 'pong', x: [-0.44, 0.26], sec: 3.8, from: 0.04 }, touch: [[0, -1.08, 0.2], [0, -0.7, 0.25]] },
    ],
    needs: [{ a: 'kikyu', at: [-0.7, 0], b: 'imouto', on: [0.12, -1.025], ok: 40, phase: [0.3, 0.6] }],
    clear: [{ by: 'kasa', of: 'imouto', at: [0.22, -1.02], mid: [0, -1], w: 0.3, r: 150 }],
    miss: { kikyu: 'ガムが口についていない。' },
    phase: { '-1': 'ガムがまだ小さい。', 1: 'ガムをふくらませすぎ。' },
    hide: { kasa: '日がさの人が前にいる。' },
  },
];
