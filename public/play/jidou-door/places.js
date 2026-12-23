'use strict';
/* 勤務先。ドアがすることは「押しているあいだ開く」だけで、だれに開けるかが、場所ごとに変わる。
 *   mix(h): いまの時間帯（0〜1）に来るもの。rate: むだに開けているあいだの減る速さ。
 *   intruder: 通してはいけないもの。rules: はじめて勤める日に見せる決まり。 */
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
    gauge: (temp) => '店内 ' + temp.toFixed(1) + '℃',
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
    colors: { sky: '#141a30', night: true, out: '#2a2d33', line: 'rgba(255,255,255,0.04)', mat: '#3d3a36', floor: '#efe8d6', sign: '#f3efe2', stripe: '#f2d34b', signInk: '#23263a', wall: '#343846', edge: '#3a3d44', far: '#17191d' },
    rules: [
      { who: 'person', open: true, text: 'お店に入る人・出る人が来たら、押して開ける。' },
      { who: 'person2', open: false, text: '前を通りすぎるだけの人には、開けない。' },
      { who: 'pigeon', open: false, text: 'ハトは入れない。開けっぱなしだと、店が冷える。' },
    ],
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
    hints: { dog: '犬と飼い主、2人とも通るまで開ける', cat: 'ねこがドアの前にいたら、開けない', nodog: '入りたくない犬。引き返すかも', finder: 'つかまえて、連れてきてくれた人' },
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
    hints: { ghost: '足がない。本物なので、開けない', sheet: '赤いくつ。アルバイトなので、開ける', scream: '走って出てくる人に、開ける', scaredy: 'こわくて、ためらっているお客さん' },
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
    hints: { keeper: 'ペンギンは7羽。さいごの1羽は、おくれて来る', gull: 'カモメは入れない（人が近づくと逃げる）' },
    guests: ['penguin', 'gull', 'person', 'penguinaway'],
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
};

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
  },
};
