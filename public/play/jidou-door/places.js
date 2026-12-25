'use strict';
/* 勤務先。ドアがすることは「押しているあいだ開く」だけで、だれに開けるかが、場所ごとに変わる。
 *   mix(h): いまの時間帯（0〜1）に来るもの。rate: むだに開けているあいだの減る速さ。
 *   intruder: 通してはいけないもの。rules: 「遊び方」の決まり。
 *   hints: はじめて勤める日に、来た相手のそばで1回だけ言う（first.js）。waste: むだに開けたとき。 */
const pct = (label) => (temp) => label + ' ' + Math.round(((temp - 15) / 7) * 100) + '%';
const COLORS_GOODS = ['#d24a3a', '#e7b83f', '#4f8a5b', '#3e6fa3', '#f0ede5', '#a65b9b'];

const PLACES = [
  {
    id: 'mart',
    lead: 'お客さんに開ける。<br />ハトには、開けない。',
    name: 'よなかマート',
    job: '深夜のコンビニ',
    hours: '夜10時から、朝6時',
    until: '朝6時まで',
    open: 22 * 60,
    minutes: 480,
    len: 100,
    rate: 0.85,
    gauge: (temp) => (temp < 17.5 ? '凍るまで ' + (temp - 15).toFixed(1) + '℃' : '店内 ' + temp.toFixed(1) + '℃'),
    boss: '店長',
    staff: { coat: '#2f6d4e', hair: '#2b2420' },
    intruder: 'pigeon',
    count: (n) => 'ハト ' + n + '羽',
    hello: 'いらっしゃいませー',
    bye: 'ありがとうございましたー',
    low: 'さむい…',
    done: '朝6時。交代の時間です',
    cold: '店の中が冷えきった',
    words: {
      cold: 'さむい。今日はもう、手で開けます',
      bumps: 'ガラスに、おでこの跡が3つ',
      many: 'あのハト、もう常連だよ',
      waste: '今夜は暖房代がすごいことになった',
      perfect: 'センサーより気がきくね',
      clean: 'ぶつかる人がいなかった。いい夜だ',
      some: 'ハトのことは、見なかったことにする',
      plain: '朝まで、おつかれさま',
    },
    colors: { sky: '#141a30', night: true, out: '#4d6780', line: 'rgba(255,255,255,0.07)', mat: '#2c3b4a', floor: '#fdf1c6', sign: '#f3efe2', stripe: '#f2d34b', signInk: '#23263a', wall: '#343846', edge: '#8fa3b3', far: '#25303c' },
    rules: [
      { who: 'person', open: true, text: 'お店に入る人・出る人が来たら、押して開ける。' },
      { who: 'person2', open: false, text: '前を通りすぎるだけの人には、開けない。' },
      { who: 'pigeon', open: false, text: 'ハトは入れない。開けっぱなしだと、店が冷える。' },
    ],
    hints: { enter: 'ドアを見ている。入る人', pass: 'この人は、通りすぎるだけ', exit: '出る人にも、開ける', pigeon: 'ハト。開けると、入ってくる' },
    waste: '開けっぱなしは、店が冷える',
    guests: ['person', 'pigeon', 'runner', 'slow'],
  },
  {
    id: 'vet',
    lead: '犬と飼い主に開ける。<br />ねこがいたら、開けない。',
    name: 'どうぶつ病院',
    job: '町のどうぶつ病院',
    hours: '朝9時から、夕方5時',
    until: '夕方5時まで',
    open: 9 * 60,
    minutes: 480,
    len: 75,
    rate: 0.95,
    gauge: pct('静かさ'),
    boss: '院長',
    staff: { coat: '#f4f6f8', hair: '#6d6f78' },
    intruder: 'cat',
    count: (n) => 'にげたねこ ' + n + '匹',
    hello: '今日は、どうしました？',
    bye: 'お大事にー',
    low: '犬がほえています',
    done: '夕方5時。診察は終わりです',
    cold: '全員がほえだした',
    words: {
      cold: '待合室の犬が、全員うたっています',
      bumps: 'けが人は、となりの病院へ行ってください',
      many: '今日は、ねこのいないねこの日です',
      waste: '外の救急車に、犬が全員で返事をした',
      perfect: '注射より、ずっとうまい',
      clean: 'ねこが全員いる。それだけで、いい日だ',
      some: 'ねこは、ごはんの時間に帰ってきます',
      plain: 'おつかれさま。毛だらけだよ',
    },
    colors: { sky: '#8fd0ee', out: '#cfc7b6', line: 'rgba(0,0,0,0.06)', mat: '#6fae8c', floor: '#e2f1ea', sign: '#ffffff', stripe: '#3f9d78', signInk: '#1d4d3c', wall: '#5f9f86', edge: '#a69e8d', far: '#6b7076' },
    rules: [
      { who: 'dog', open: true, text: '犬がひもの長さだけ、先に来る。飼い主が通るまで開けておく。' },
      { who: 'cat', open: false, text: 'ねこが中でねらっている。ドアの前にいるときに開けると、にげる。' },
      { who: 'dogsad', open: true, text: '入りたくない犬は、ドアの前で引き返す。何度でも。' },
    ],
    hints: { dog: '飼い主も通るまで、開けておく', cat: 'ねこがドアに来たら、開けない', nodog: '入りたくない犬。もどるかも', finder: 'ねこを、つれてきた人' },
    waste: 'むだに開けると、静かさが減る',
    guests: ['dog', 'cat', 'person', 'dogsad'],
  },
  {
    id: 'obake',
    lead: 'アルバイトに開ける。<br />本物のおばけには、開けない。',
    name: 'おばけ屋敷',
    job: '遊園地のおばけ屋敷',
    hours: '朝10時から、夕方5時',
    until: '夕方5時まで',
    open: 10 * 60,
    minutes: 420,
    len: 75,
    rate: 1.05,
    gauge: pct('暗さ'),
    boss: '支配人',
    staff: { coat: '#3a2a4e', hair: '#17141d' },
    intruder: 'ghost',
    count: (n) => 'きずついたおばけ ' + n + '人',
    hello: '3名さま、どうぞ……2名さまです',
    bye: 'またのおこしを……',
    low: '明るいです……',
    done: '夕方5時。おばけも帰る時間です',
    cold: '明るくて、だれもこわがらない',
    words: {
      cold: '明るくしたら、ただの廊下でした',
      bumps: 'こわいのは、ドアでした',
      many: 'おばけが、全員やめたいと言っている',
      waste: '壁のシミまで、よく見えた',
      perfect: '足もとを、よく見ている',
      clean: 'おばけにも、お客さんにも、やさしいドアだ',
      some: 'おばけに、あやまっておいてください',
      plain: 'おつかれさま。うしろの人も',
    },
    colors: { sky: '#f2a65a', out: '#d9b98a', line: 'rgba(80,40,10,0.09)', mat: '#4a2b56', floor: '#33264a', sign: '#241a33', stripe: '#b5476b', signInk: '#f4ecff', wall: '#46325e', edge: '#7c9a4e', far: '#93b45c' },
    rules: [
      { who: 'ghost', open: false, text: '本物のおばけは、ドアを通りぬける。開けてもらうと、きずつく。' },
      { who: 'sheet', open: true, text: '赤いくつが見えたら、布をかぶったアルバイト。開けないと、ぶつかる。' },
      { who: 'runner', open: true, text: '「キャー」と聞こえたら、中からお客さんが走ってくる。' },
    ],
    hints: { ghost: '足がない。本物なので、開けない', sheet: '赤いくつ。アルバイトに、開ける', scream: '走って出てくる人に、開ける', scaredy: 'こわくて、まよっているお客さん' },
    waste: 'むだに開けると、暗さが減る',
    guests: ['ghost', 'sheet', 'runner', 'ghost'],
  },
  {
    id: 'suizoku',
    lead: 'ペンギン7羽に開ける。<br />カモメには、開けない。',
    name: 'みなと水族館',
    job: '海べの水族館',
    hours: '朝9時から、夕方4時',
    until: '夕方4時まで',
    open: 9 * 60,
    minutes: 420,
    len: 80,
    rate: 0.8,
    gauge: pct('ひんやり'),
    boss: '館長',
    staff: { coat: '#1f6fa8', hair: '#d8d4cc' },
    intruder: 'gull',
    count: (n) => 'カモメ ' + n + '羽',
    hello: 'ようこそ、水族館へ',
    bye: 'またきてねー',
    low: '氷がとけてきた',
    done: '夕方4時。閉館です',
    cold: 'ペンギンの部屋がぬるくなった',
    words: {
      cold: 'ペンギンが、うちわを使っています',
      bumps: 'ガラスの前が、いちばん混んでいた',
      many: 'カモメの展示が、大人気です',
      waste: '氷を、追加で40キロたのんだ',
      perfect: 'ペンギンが、きみに会釈していた',
      clean: '全員いる。何度も数えた',
      some: 'イワシの数が合わないのは、そういうことか',
      plain: 'おつかれさま。長ぐつは、ぬいで帰って',
    },
    colors: { sky: '#6cc4e6', out: '#d8dcdc', line: 'rgba(0,30,60,0.07)', mat: '#2f86b5', floor: '#bfe3ef', sign: '#0f4f7d', stripe: '#ffd84a', signInk: '#ffffff', wall: '#2673a3', edge: '#f1f3f2', far: '#2f8fc4' },
    rules: [
      { who: 'penguin', open: true, text: 'ペンギンの散歩は、かかりの人と7羽。全員が通るまで開けておく。' },
      { who: 'penguinaway', open: true, text: 'さいごの1羽は、よそ見をして、おくれて来る。数えよう。' },
      { who: 'gull', open: false, text: 'カモメは、魚をねらっている。入れない。' },
    ],
    hints: { keeper: '7羽が通るまで、開けておく', lost: 'もう1羽、おくれて来た', gull: 'カモメ。開けると、入ってくる' },
    waste: 'むだに開けると、氷がとける',
    guests: ['penguin', 'gull', 'person', 'penguinaway'],
  },
  // しくみと絵の一部は anoyo.js
  {
    id: 'anoyo',
    lead: '長生きした人に開ける。<br />まだ早い人には、開けない。',
    name: 'あの世・東口',
    job: '川のむこうの入口',
    hours: '1年目から、50年目',
    until: '50年目まで',
    clock: (p) => Math.min(50, Math.floor(p * 50) + 1) + '年目',
    len: 80,
    rate: 0.9,
    warm: 0.22, // もっと早くもどすと、だれにでも開ける人が、最後まで行けてしまう
    gauge: pct('のんびり'),
    boss: '受付',
    staff: { coat: '#6b5aa0', hair: '#8c8780' },
    intruder: 'early',
    count: (n) => '早く入れた人 ' + n + '人',
    hello: 'おつかれさまでした',
    bye: 'いってらっしゃい',
    low: '仕事のことを、思いだす……',
    done: '50年目。交代の時間です',
    cold: 'この世の風が、入りすぎた',
    bumpWord: 'しめ出した',
    bumpsHead: '3人をしめ出した',
    sorry: 'その人は、入れてあげて！',
    how: '線のない人を3人しめ出すか、「のんびり」がなくなると、そこで終わり。',
    words: {
      cold: 'みんな、仕事を思いだしています',
      bumps: 'ベンチの人が、まだ待っています',
      many: '早く来た人たちで、温泉がいっぱいです',
      waste: 'すきま風で、温泉がぬるくなりました',
      early: '早く来た日は、うれしくて、こまった',
      thanks: '2回も閉めてくれて、ありがとう',
    },
    colors: { sky: '#f3b9c6', out: '#e9dfc9', line: 'rgba(120,80,60,0.07)', mat: '#a77fb5', floor: '#fbeef3', sign: '#ffffff', stripe: '#f2c230', signInk: '#4a2f63', wall: '#8f74b8', edge: '#7fb069', far: '#7fb9cf' },
    rules: [
      { who: 'done', open: true, text: '長生きして、旅を終えた人が来る。押して開ける。' },
      { who: 'early', open: false, text: '線がつながった人は、まだ早い。おでこをガラスにぶつけると、目がさめて帰れる。' },
      { who: 'obon', open: true, text: 'お盆の里帰りは、きゅうりの馬で出て、なすの牛でもどる。どちらも開ける。' },
    ],
    waste: 'むだに開けると、のんびりが減る',
    hints: { done: '長生きした人。開ける', early: '線があれば、まだ早い。開けない', otto: 'ベンチの人の、だんなさん。まだ早い', called: '呼ばれて、線がつながった！', obon: 'お盆の里帰り。出る人に開ける', ottolast: 'だんなさん。もう、線はない' },
    guests: ['done', 'early', 'obon', 'early'],
  },
];

/* ---- だれが、いつ来るか ---- */
const MIXES = {
  mart: null, // いちばん古い勤務先。game.js の buildSchedule にある
  vet: {
    first: [[1.2, 'dog'], [7, 'pass'], [10, 'cat'], [13.5, 'enter'], [19, 'nodog']],
    from: 26,
    gap: [2.6, 4.4],
    mix: (h) => (h < 0.55 ? ['dog', 'dog', 'enter', 'cat', 'cat', 'nodog', 'pass'] : ['dog', 'runner', 'cat', 'cat', 'nodog', 'enter', 'dog', 'cat']),
  },
  obake: {
    first: [[1.2, 'scaredy'], [7.5, 'ghost'], [12, 'sheet'], [15.5, 'scream'], [18.5, 'ghost'], [21, 'pass']],
    from: 23.5,
    gap: [2.2, 3.8],
    mix: (h) => (h < 0.5 ? ['ghost', 'sheet', 'scaredy', 'scream', 'pass', 'ghost'] : ['ghost', 'sheet', 'ghostout', 'sheetout', 'scream', 'ghost', 'sheet', 'scaredy']),
  },
  suizoku: {
    first: [[1.2, 'enter'], [4.5, 'parade'], [18, 'gull'], [22, 'pass'], [24, 'enter'], [27.5, 'paradein'], [42, 'gull'], [45, 'parade'], [64, 'paradein'], [66, 'gull']],
    from: 30,
    gap: [3.2, 5.6],
    mix: () => ['enter', 'pass', 'gull', 'gull', 'enter', 'runner'],
    // 散歩の列が通っているあいだは、ほかの人を出さない（ドアの前が混みすぎる）
    skip: (at) => at < 41 || (at > 43 && at < 58) || (at > 62 && at < 77),
  },
  anoyo: {
    first: [[1.2, 'done'], [6.5, 'early'], [11.5, 'done'], [14, 'early'], [18.5, 'otto'], [25, 'obon'], [44, 'otto'], [70, 'ottolast']],
    from: 28,
    gap: [1.9, 3.2],
    mix: (h) => (h < 0.5 ? ['done', 'early', 'done', 'early', 'called', 'boat', 'obon'] : ['done', 'called', 'early', 'done', 'called', 'early', 'boat', 'obon']),
    // だんなさんが来るときは、ほかの人を出さない
    skip: (at) => (at > 41.5 && at < 47.5) || at > 63,
  },
};

/* ---- 建物の中（上から見た絵） ---- */
const INSIDE = {
  vet(g, L, R) {
    for (let x = Math.floor(L / 60) * 60; x < R; x += 60) for (let y = 84; y < 398; y += 60) if ((x / 60 + (y - 84) / 60) % 2) (g.fillStyle = '#d5e9df'), g.fillRect(x, y, 60, Math.min(60, 398 - y));
    for (const x of [30, 128, -110, 580]) {
      box(g, x, 112, 80, 30, 10, '#3f9d78');
      box(g, x + 4, 116, 35, 22, 7, '#66bb98');
      box(g, x + 41, 116, 35, 22, 7, '#66bb98');
    }
    // 体重計と、キャリーの棚
    box(g, 40, 230, 74, 50, 8, '#aebbc4');
    box(g, 46, 236, 62, 38, 5, '#e8edf0');
    for (let i = 0; i < 3; i++) {
      box(g, 230 + i * 44, 100, 38, 30, 6, ['#e8894a', '#5a8fd0', '#d0698f'][i]);
      for (let k = 0; k < 4; k++) (g.fillStyle = 'rgba(255,255,255,0.75)'), g.fillRect(236 + i * 44 + k * 7, 106, 3, 18);
    }
    box(g, 398, 150, 34, 150, 6, '#7fb5a0');
    box(g, 404, 186, 22, 16, 2, '#2d3a36');
  },
  obake(g, L, R) {
    g.fillStyle = '#2a1f3e';
    for (let y = 100; y < 398; y += 40) g.fillRect(L, y, R - L, 3);
    // ちょうちん、墓石、井戸、手の出るしょうじ
    for (const [x, y] of [[56, 130], [196, 116], [-60, 140], [610, 130]]) {
      disc(g, x, y, 34, 34, 'rgba(255,150,70,0.14)');
      disc(g, x, y, 15, 17, '#e8743c');
      (g.fillStyle = '#7c2f1c'), g.fillRect(x - 9, y - 18, 18, 4), g.fillRect(x - 9, y + 14, 18, 4);
    }
    for (const [x, y] of [[110, 210], [44, 250], [160, 270]]) {
      box(g, x, y, 34, 24, 8, '#8a86a0');
      box(g, x - 5, y + 20, 44, 12, 4, '#6d6985');
    }
    disc(g, 318, 134, 34, 28, '#75718c');
    disc(g, 318, 134, 23, 18, '#0d0a14');
    disc(g, 311, 132, 3, 3, '#f2f0ff');
    disc(g, 325, 132, 3, 3, '#f2f0ff');
    box(g, 398, 150, 34, 150, 6, '#5a4378');
    box(g, 403, 190, 24, 18, 2, '#e8c15a');
  },
  suizoku(g, L, R) {
    // 奥の大水槽
    g.fillStyle = '#1470a8';
    g.fillRect(L, 84, R - L, 62);
    const now = performance.now() / 1000;
    for (let i = 0; i < 9; i++) {
      const dir = i % 2 ? 1 : -1;
      const span = R - L + 60;
      const x = L - 30 + ((((i * 97 + dir * now * (14 + i * 3)) % span) + span) % span);
      const y = 96 + ((i * 29) % 40);
      const c = ['#ffd84a', '#ff8f6b', '#d9f0ff'][i % 3];
      disc(g, x, y, 9, 5, c);
      shape(g, c, `M${x - dir * 7} ${y}L${x - dir * 15} ${y - 5}V${y + 5}Z`);
    }
    g.fillStyle = '#e9f4f8';
    g.fillRect(L, 146, R - L, 6);
    // 氷の山と、魚のバケツ
    shape(g, '#ffffff', 'M24 300L44 214L84 190L118 226L150 300Z');
    shape(g, '#d5eef7', 'M84 190L118 226L150 300L96 300Z');
    disc(g, 196, 270, 22, 22, '#8fa3b0');
    disc(g, 196, 270, 17, 17, '#5f7480');
    disc(g, 190, 266, 9, 4, '#cfdde6');
    disc(g, 201, 274, 9, 4, '#e6eef3');
    box(g, 398, 160, 34, 140, 6, '#1f6fa8');
    box(g, 403, 196, 24, 18, 2, '#ffd84a');
  },
  anoyo(g, L, R) {
    const now = performance.now() / 1000;
    for (let x = Math.floor(L / 150) * 150; x < R; x += 150) cloud(g, x + 60, 366 - ((x / 150) & 1) * 210, 1);
    // 温泉。つかっている人の頭に、てぬぐい
    disc(g, 158, 170, 122, 58, '#a59a94');
    disc(g, 158, 168, 108, 47, '#8fd3d8');
    disc(g, 158, 172, 96, 38, '#aee4e4');
    for (const [x, y, hair] of [[92, 160, '#d8d4cc'], [150, 186, '#4a3a2c'], [214, 158, '#8c8780']]) {
      const by = y + Math.sin(now + x) * 2;
      disc(g, x, by, 17, 14, '#d6f1f0');
      disc(g, x, by, 11, 11, hair);
      box(g, x - 8, by - 6, 16, 11, 3, '#ffffff');
    }
    for (let i = 0; i < 3; i++) {
      const y = 150 - ((now * 12 + i * 22) % 60);
      stroke(g, 'rgba(255,255,255,0.75)', 6, `M${112 + i * 46} ${y}q8 -8 0 -16t0 -16`);
    }
    for (const x of [-70, -170, 520, 610]) flower(g, x, 280, 1.5);
    box(g, 398, 150, 34, 150, 6, '#8f74b8');
    box(g, 403, 190, 24, 18, 2, '#f2c230');
  },
};
function cloud(g, x, y, s) {
  for (const [dx, dy, r] of [[-26, 4, 18], [0, -5, 25], [28, 3, 19]]) disc(g, x + dx * s, y + dy * s, r * s, r * 0.72 * s, '#ffffff');
}
function flower(g, x, y, s) {
  for (let i = 0; i < 5; i++) disc(g, x + Math.cos(i * 1.257 - 1.57) * 7 * s, y + Math.sin(i * 1.257 - 1.57) * 7 * s, 5.4 * s, 5.4 * s, i % 5 === 0 ? '#ff9db5' : '#ffb3c6');
  disc(g, x, y, 4.4 * s, 4.4 * s, '#f2c230');
}

/* ---- 建物の前の、いちばん下（道・しばふ・海） ---- */
const FAR = {
  obake(g, L, R, top, bottom) {
    for (let x = Math.floor(L / 46) * 46; x < R; x += 46) disc(g, x + 23, top + 4, 27, 16, '#7c9a4e');
    for (let x = Math.floor(L / 90) * 90; x < R; x += 90) {
      const y = top + 40;
      if (y + 14 > bottom) continue;
      disc(g, x + 30, y, 7, 7, '#fff');
      disc(g, x + 30, y, 3, 3, '#ffd84a');
      disc(g, x + 74, y + 24, 6, 6, '#f2b5c4');
    }
  },
  suizoku(g, L, R, top, bottom) {
    const now = performance.now() / 1000;
    for (let r = 0; top + 22 + r * 26 < bottom; r++) {
      const shift = Math.sin(now * 0.8 + r) * 10 + (r % 2) * 32;
      for (let x = Math.floor(L / 64) * 64 - 64; x < R + 64; x += 64) stroke(g, r % 2 ? '#58aedb' : '#8dd0ee', 4, `M${x + shift} ${top + 22 + r * 26}q12 -9 24 0`);
    }
  },  // 花の土手と、川。わたし舟が1そう
  anoyo(g, L, R, top, bottom) {
    const now = performance.now() / 1000;
    for (let x = Math.floor(L / 54) * 54; x < R; x += 54) flower(g, x + 20, top - 6 + ((x / 54) & 1) * 9, 1.1);
    for (let r = 0; top + 30 + r * 26 < bottom; r++) {
      const shift = Math.sin(now * 0.5 + r) * 12 + (r % 2) * 36;
      for (let x = Math.floor(L / 72) * 72 - 72; x < R + 72; x += 72) stroke(g, '#b4dbe6', 4, `M${x + shift} ${top + 30 + r * 26}q14 -8 28 0`);
    }
    const bx = 410 + Math.sin(now * 0.22) * 70;
    shape(g, '#8a5a34', `M${bx - 52} ${top + 46}Q${bx} ${top + 14} ${bx + 52} ${top + 46}Q${bx} ${top + 76} ${bx - 52} ${top + 46}Z`);
    shape(g, '#b98554', `M${bx - 36} ${top + 46}Q${bx} ${top + 26} ${bx + 36} ${top + 46}Q${bx} ${top + 66} ${bx - 36} ${top + 46}Z`);
  },
};
