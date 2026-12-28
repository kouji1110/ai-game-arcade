/*
 * となりの人の言葉。ノックの数だけでできている。
 *   はじめの数 = 物（1 音、2 大根、3 ねこ、4 みかん、5 なべ、6 あなた）
 *   おわりの数 = 1「いる」、2「いらない・いない」、3「いる？」
 * 「いる」は、ほしい（要る）と、ここにいる（居る）の両方。1つだけなら、聞かれたことへの返事。
 * 画面も時計も知らない。hear と push と nudge は、起きることを順にならべて返す（acts）。画面はそれを1つずつ見せる。
 */
export const THINGS = ['', '音', '大根', 'ねこ', 'みかん', 'なべ', 'あなた'];
export const VERBS = ['', 'いる', 'いらない・いない', 'いる？'];
export const MOST = 8; // 1晩に、となりが続けてくれる大根
/** 通じる言葉のぜんぶ（6×3）。集めたぶんが「通じた言葉」 */
export const ALL = THINGS.slice(1).flatMap((_, i) => [1, 2, 3].map((v) => `${i + 1}-${v}`));

/** 夜ごとの始まり。goals の字は、答えを言わない */
export const NIGHTS = [
  {
    day: 25,
    clock: '1:10',
    when: '12月25日　夜中の1時',
    open: 'となりのテレビがうるさくて眠れない。\nかべをたたいてやる。',
    goals: ['テレビを静かにさせる'],
    set: { tv: 1 },
    hints: ['かべの、好きな所をたたく。何回でもいい。', '聞かれているらしい。1回か、2回で返してみる。', '1回だと、音は大きくなった。では2回なら。'],
  },
  {
    day: 26,
    clock: '18:30',
    when: '12月26日　夕方',
    open: 'テレビは静かだ。\nでも、かべが鳴っている。わたしに聞いているらしい。',
    goals: ['返事をして、終わらせる'],
    set: { tv: 0, asked: 2 },
    hints: ['ゆうべと同じで、1回か、2回で返す。', '1回だと、大根がふえる。もう要らないなら2回。'],
  },
  {
    day: 27,
    clock: '19:05',
    when: '12月27日　夜',
    open: 'またテレビがうるさい。おでんの大根も、あと1本足りない。\n（1秒ほど間をあけると、音は2つに分かれる）',
    goals: ['テレビを静かにさせる', '大根を1本もらう'],
    set: { tv: 1 },
    hints: ['今夜は、聞いてくれない。こちらから言う。', 'となりは、わたしの返事のあと、いつも長く言いなおす。それをまねする。', 'テレビは「●　●●」で止まった。大根のときの音は「●●　●●●」。大根の数をはじめに、「うん」の数をあとに。'],
  },
  {
    day: 28,
    clock: '20:40',
    when: '12月28日　夜',
    open: '知らないねこが、下の戸から入ってきた。\nとなりが、あわててかべをたたいている。',
    goals: ['ねこを返す', '寒いので、ねこを借りる'],
    set: { tv: 0, asked: 3, cat: 'here' },
    hints: ['ねこのことを聞かれている。こちらに、いるのか、いないのか。', 'ねこを押すと、戸へ行く。', '借りるときも、となりが言いなおした音をそのまま使える。「いる」には、意味が2つある。'],
  },
  {
    day: 29,
    clock: '15:20',
    when: '12月29日　昼すぎ',
    open: 'かぜをひいた。せきが止まらない。\nとなりのテレビが、自分から消えた。',
    goals: ['あたたかいものをもらう', 'すっぱいものをもらう'],
    set: { tv: 0, asked: 6 },
    hints: ['はじめて聞く音だ。返事をすれば、つぎを聞いてくれる。', 'さっき聞かれた音は、帳面にある。うしろの数だけ変えれば、頼む音になる。', '大根を頼んだときは「●●　●」。はじめの数を、みかんの数に変える。'],
  },
  {
    day: 30,
    clock: '17:00',
    when: '12月30日　夕方',
    open: 'わたしは、なおった。\nきょうは、となりから何の音もしない。せきだけ、2回聞こえた。',
    goals: ['だいじょうぶか、聞く', 'ほしいものを2つ、わたす'],
    set: { tv: 0, sick: true, cat: 'here' },
    hints: ['きのう、わたしが寝ていたとき、となりは何と聞いてくれたか。帳面にある。', 'うちにあるものを、1つずつ「いる？」と聞く。あとの数を3つにする。', '「●」と返ってきたものを、押してわたす。まちがえても、返ってくるだけ。'],
  },
  {
    day: 31,
    clock: '23:40',
    when: '12月31日　夜',
    open: '外で鐘が鳴りはじめた。\nとなりが、かべをたたいている。',
    goals: ['返事をする', '年をこす'],
    set: { tv: 0, asked: 5, pot: 'there', cat: 'there' },
    hints: ['知っている音だ。返事をする。', 'おわりの数を見る。聞かれているのか、頼まれているのか。部屋の物は、押すととどく。', 'ねこは、こちらにいるか、いないか。', 'テレビは5から数えている。5のつぎを、たたく。'],
  },
];

export const fresh = () => ({ night: 0, tv: 0, asked: 0, sick: false, cat: 'there', pot: 'there', daikon: 0, mikan: 0, done: [], step: 0, all: { daikon: 0, cat: 0, lie: 0, slam: 0 }, yes: 0, mind: '' });

/** その夜のはじめ。持ち物は前の夜から続く */
export function begin(carry, night) {
  const n = NIGHTS[night];
  const s = { ...fresh(), ...pickCarry(carry), night, ...n?.set };
  if (night === 5) s.mikan = Math.max(1, s.mikan);
  if (night === 5) s.want = [3, 4];
  if (night === 6) s.daikon = Math.max(1, s.daikon);
  if (night < 0) Object.assign(s, { free: true, tv: 0, cat: 'there', pot: 'there', asked: 0 });
  return s;
}
const pickCarry = (c) => (c ? { daikon: c.daikon, mikan: c.mikan, cat: c.cat, pot: c.pot, all: { ...fresh().all, ...c.all } } : {});

const K = (...g) => ({ t: 'knock', g });
const SAY = (text) => ({ t: 'say', text });
const W = (ms) => ({ t: 'wait', ms });
const IN = (what, n = 1) => ({ t: 'in', what, n });
const OUT = (what) => ({ t: 'out', what });
const NOTE = (g, text) => ({ t: 'note', g, text });

function finish(s, a, i) {
  if (s.free || s.done.includes(i)) return;
  s.done = [...s.done, i];
  a.push({ t: 'goal', i });
  if (s.done.length === NIGHTS[s.night].goals.length) a.push(W(900), { t: 'end' });
}
/** 何かが起きたあとで、その夜のめあてを見る */
function check(s, a) {
  if (s.free) return;
  const n = s.night;
  if ((n === 0 || n === 2) && s.tv === 0) finish(s, a, 0);
  if (n === 2 && s.yes > 0) finish(s, a, 1);
  if (n === 3) {
    if (s.cat === 'there') finish(s, a, 0);
    else if (s.done.includes(0)) finish(s, a, 1);
  }
  if (n === 4) {
    if (s.mikan > 0 && s.gotMikan) finish(s, a, 1);
    if (s.pot === 'here') finish(s, a, 0);
    // みかんは1度だけ見せて、もう聞いてこない。はじめて聞いた数を、自分で頼む形にする
    if (s.pot === 'here' && !s.gotMikan && !s.cough) {
      s.cough = true;
      s.asked = 0;
      a.push(W(1100), K(4, 3), { t: 'peek', what: 4 }, NOTE([4, 3], 'こう聞かれたとき、みかんが見えた'), SAY('せきが出て、返事ができなかった。\nみかんは引っこんだ。もう聞いてこない。'));
    }
  }
  if (n === 5 && s.want.length === 0) finish(s, a, 1);
}

/** 物がこちらへ来る */
function give(s, a, t, n = 1) {
  if (t === 1) {
    s.tv = Math.min(2, s.tv + 1);
    a.push({ t: 'tv', v: s.tv });
    return;
  }
  if (t === 2) {
    s.daikon += n;
    s.yes += n;
    s.all.daikon += n;
    a.push(IN('daikon', n));
  }
  if (t === 3) {
    s.cat = 'here';
    s.all.cat += 1;
    a.push(IN('cat'));
  }
  if (t === 4) {
    s.mikan += 3;
    s.gotMikan = true;
    a.push(IN('mikan', 3));
  }
  if (t === 5) {
    s.pot = 'here';
    a.push(IN('pot'));
  }
  if (t === 6) a.push({ t: 'hand' });
}
const CAME = ['', 'テレビの音が、大きくなった。', '下の戸から、大根が1本きた。', '下の戸から、ねこがきた。', '下の戸から、みかんが3つきた。', '下の戸から、あたたかいなべがきた。', '戸から、手だけ出てきた。ふっている。'];
const CAME_OF = ['', 'テレビが大きくなった', '大根がきた', 'となりの戸があいた', 'みかんがきた', 'なべがきた', 'つぎの話になった'];
const GONE_OF = ['', 'テレビが消えた', '大根は引っこんだ', 'ねこをさがしに行った', 'みかんは引っこんだ', 'なべは引っこんだ', 'もう一度聞かれた'];
const has = (s, t) => (t === 1 ? s.tv > 0 : t === 2 ? s.daikon > 0 : t === 3 ? s.cat === 'here' : t === 4 ? s.mikan > 0 : t === 5 ? s.pot === 'here' : true);

/** 「いる」「いらない」を言われたとおりにする。echo = 聞いたあとの、となりの言いなおし */
function carryOut(s, a, t, v, asked, n = 1) {
  const reply = (g) => a.push(K(...g), W(500));
  if (v === 1) {
    if (t === 3 && s.cat === 'here') {
      // 「ねこ、いる？」に「いる」。戸をあけて待っている
      if (asked) a.push(K(3, 1), NOTE([3, 1], 'ねこがいると返したら、となりがこう言いなおした'), { t: 'open' }, SAY('となりの戸があいた。ねこを待っているらしい。'));
      else a.push(K(2), SAY('となりには、ねこがいないらしい。'));
      return;
    }
    if ((t === 5 && s.pot === 'here')) return void a.push(K(2), SAY('なべは、もうこちらにある。'));
    reply(asked ? [t, 1] : [1]);
    give(s, a, t, n);
    a.push(SAY(t === 2 && n > 1 ? `下の戸から、大根が${n}本きた。` : CAME[t]), NOTE([t, 1], `${asked ? 'となりの言いなおし。' : ''}${CAME[t].replace(/。$/, '')}`));
  }
  if (v === 2) {
    if (t === 1) {
      const was = s.tv;
      s.tv = 0;
      if (asked) reply([1, 2]);
      else reply([1]);
      a.push({ t: 'tv', v: 0 }, SAY(was ? 'テレビの音が消えた。' : 'テレビは、もう消えている。'));
      if (was) a.push(NOTE([1, 2], `${asked ? 'となりの言いなおし。' : ''}テレビの音が消えた`));
      return;
    }
    if (t === 6) {
      s.all.slam += 1;
      if (asked) reply([6, 2]);
      a.push({ t: 'slam' }, SAY('戸が、ぴしゃりとしまった。'), NOTE([6, 2], '戸がしまった'), W(2400), { t: 'open' }, K(6, 3), SAY('戸が、少しだけあいた。'));
      s.asked = 6;
      return;
    }
    if (asked) {
      reply([t, 2]);
      a.push(NOTE([t, 2], t === 3 ? 'いないと返したら、となりがこう言いなおした' : `「●●」と返したら、${THINGS[t]}は引っこんだ`));
      if (t !== 3) a.push({ t: 'peek', what: t }, SAY(`${THINGS[t]}が見えて、引っこんだ。`));
      return;
    }
    if (!has(s, t)) return void (reply([1]), a.push(SAY('となりは「うん」とだけ返した。')));
    reply([1]);
    if (t === 2) s.daikon -= 1;
    if (t === 3) s.cat = 'there';
    if (t === 4) s.mikan = Math.max(0, s.mikan - 3);
    if (t === 5) s.pot = 'there';
    const what = ['', '', 'daikon', 'cat', 'mikan', 'pot'][t];
    a.push({ t: 'take', what }, SAY(t === 3 ? '戸のむこうで、皿の鳴る音。ねこが帰っていった。' : `手が出てきて、${THINGS[t]}を持って帰った。`), NOTE([t, 2], t === 3 ? 'ねこが帰っていった' : `手が、${THINGS[t]}を持って帰った`));
  }
}

/** こちらから「いる？」と聞いたとき */
function ask(s, a, t) {
  if (s.sick) {
    if (t === 6) {
      a.push(W(900), K(1), SAY('ずいぶんたってから、1回だけ返ってきた。'), NOTE([6, 3], 'わたしが聞いたら「●」と返ってきた'));
      return finish(s, a, 0);
    }
    const yes = s.want.includes(t);
    a.push(W(500), K(yes ? 1 : 2), SAY((s.asks = (s.asks ?? 0) + 1) > 1 ? `${s.asks}つめの返事。こんどは${yes ? 1 : 2}回。` : `弱い音で、${yes ? 1 : 2}回。`), NOTE([t, 3], `わたしが聞いたら「${yes ? '●' : '●●'}」と返ってきた`));
    return;
  }
  const yes = t === 1 ? s.tv > 0 : t === 3 ? s.cat === 'there' : t === 5 ? s.pot === 'there' : true;
  a.push(K(yes ? 1 : 2), W(300));
  if (yes && t > 1 && t < 6) a.push({ t: 'peek', what: t });
  a.push(SAY(yes ? '1回、返ってきた。' : '2回、返ってきた。'), NOTE([t, 3], `わたしが聞いたら「${yes ? '●' : '●●'}」と返ってきた`));
}

/** 聞かれたことに「うん」「ちがう」と返した */
function answer(s, a, v) {
  const t = s.asked;
  s.asked = 0;
  if (s.night === 6) return lastNight(s, a, t, v);
  if (s.night === 3 && t === 3 && v === 2 && s.cat === 'here') {
    s.all.lie += 1;
    carryOut(s, a, 3, 2, true);
    a.push(W(500), SAY(s.all.lie === 1 ? 'となりの人が外へ出ていった。雪の中で、ねこをよんでいる。\nねこは、わたしの足もとにいる。' : 'また外でよんでいる。ねこは、あくびをした。'), W(3600), K(3, 3));
    s.asked = 3;
    return;
  }
  if (t === 6 && s.night === 4) {
    if (v === 2) {
      s.asked = 6;
      a.push(K(6, 2), NOTE([6, 2], 'こう言いなおして、少しだまった'), W(2200), SAY('となりは、考えているらしい。\n返事をした人が、いないと言ったから。'), W(1800), K(6, 3));
      return;
    }
    a.push(K(6, 1), NOTE([6, 1], '「●」と返したら、となりがこう言いなおした'), W(1000), K(5, 3), SAY('また聞かれた。こんどは、ちがう音だ。'));
    s.asked = 5;
    return;
  }
  carryOut(s, a, t, v, true);
  if (s.night === 0 && v === 1) {
    a.push(W(1200), K(1, 3), SAY('大きくなってしまった。また聞かれている。'));
    s.asked = 1;
  }
  if (s.night === 1) {
    if (v === 2) return finish(s, a, 0);
    if (s.yes >= MOST) {
      a.push(W(700), SAY('となりの大根が、なくなったらしい。'));
      return finish(s, a, 0);
    }
    a.push(W(1100), K(2, 3), SAY(s.yes > 2 ? `また聞かれている。大根は、もう${s.daikon}本ある。` : '大根が来た。そして、また聞かれている。'));
    s.asked = 2;
  }
  if (s.night === 4 && s.pot !== 'here') {
    const to = t === 5 ? 2 : 5;
    a.push(W(900), K(to, 3));
    s.asked = to;
  }
}

function lastNight(s, a, t, v) {
  if (t === 5) {
    if (v === 2) {
      s.asked = 5;
      a.push(K(5, 2), W(1500), SAY('いいにおいがしてきた。もう一度、聞いている。'), K(5, 3));
      return;
    }
    // こんどは「いる？」ではなく「いる」。聞かれたのではなく、頼まれている
    s.begs = true;
    a.push(K(5, 1), W(900), K(2, 1), { t: 'open' }, SAY('なべの話のつづきらしい。\n戸があいて、待っている。'));
    return;
  }
  if (t === 3) {
    if (v === 1) {
      s.asked = 3;
      a.push(K(3, 1), { t: 'open' }, SAY('戸があいた。ねこを待っているらしい。\nでも、こちらにねこはいない。'), W(2200), K(3, 3));
      return;
    }
    s.asked = 6;
    a.push(K(3, 2), W(900), SAY('となりの押し入れから、ねこの声がした。'), W(1600), K(6, 3));
    return;
  }
  if (t === 6) {
    if (v === 2) {
      s.asked = 6;
      a.push(K(6, 2), W(1800), SAY('戸のむこうで、なべのふたが鳴った。また聞いている。'), K(6, 3));
      return;
    }
    s.pot = 'middle';
    a.push(K(6, 1), W(500), IN('middle'), SAY('下の戸が、いっぱいにあいた。\nなべは、うちととなりのまん中に置かれた。'), { t: 'goal', i: 0 }, W(2600), SAY('むこうのテレビが、何か数えはじめた。'), W(1300), K(5));
    s.done = [0];
    s.step = 4;
  }
}
/** かわりばんこに数える。5（となり）4（わたし）3 2 1 */
function count(s, a, g) {
  if (g.length !== 1 || g[0] !== s.step) {
    s.step = 4;
    a.push(W(600), SAY('となりは、はじめから数えなおした。'), K(5));
    return;
  }
  if (s.step === 4) {
    s.step = 2;
    a.push(W(250), K(3));
  } else if (s.step === 2) {
    s.step = 7;
    a.push(W(250), K(1), W(1100), { t: 'gong' }, SAY('1月1日'), W(3200), K(6, 1), SAY('となりが、かべをたたいた。\n聞いているのではないらしい。'), { t: 'new' });
  }
}
const LAST = {
  '6-1': 'おなじ音を返した。\n戸のむこうで、だれかが笑った。',
  '6-3': '「●」が、すぐに返ってきた。',
  1: 'となりは、もう1回だけたたいた。',
  2: 'しばらくして、大根が1本、戸から出てきた。',
  '6-2': '戸がしまって、すぐあいた。',
  '5-1': 'なべに、おかわりが入った。',
  '3-1': 'ねこがきて、なべのよこにすわった。',
};

/** わたしがたたいた。g = 数のならび */
export function hear(state, g) {
  const s = structuredClone(state);
  const a = [];
  if (!g.length) return { s, a };
  if (s.night === 6 && s.step === 7) {
    const key = g.join('-');
    if (key === '6-3') a.push(K(1));
    if (key === '1') a.push(K(1));
    if (key === '2') s.all.daikon += 1;
    a.push(SAY(LAST[key] ?? '意味は通じなかったと思う。\nでも、返事はあった。'), W(2600));
    s.last = key;
    s.step = 8;
    s.done = [0, 1];
    a.push({ t: 'goal', i: 1 }, { t: 'end' });
    return { s, a };
  }
  if (s.night === 6 && s.step > 0) {
    count(s, a, g);
    return { s, a };
  }
  if (s.begs) {
    a.push(W(500), SAY('戸は、あいたままだ。返事を待っているのではないらしい。'), K(2, 1));
    return { s, a };
  }
  // はじめての夜。何をたたいても、となりは聞きかえす
  const valid = g.length === 2 && g[0] <= 6 && g[1] <= 3;
  if (s.night === 0 && !s.met) {
    s.met = true;
    s.asked = 1;
    a.push({ t: 'tv', v: 0 }, W(1300), SAY('テレビが、ぴたりと止まった。'), W(900), K(1, 3), NOTE([1, 3], 'はじめての返事。テレビのことらしい'), W(500), { t: 'tv', v: 1 }, SAY('また鳴りだした。\nいまのは、何か聞かれたのだろうか。'));
    return { s, a };
  }
  if (g.length === 1 && g[0] <= 2 && s.asked) {
    a.push(NOTE([g[0]], `返事にしたら、${(g[0] === 1 ? CAME_OF : GONE_OF)[s.asked]}`));
    answer(s, a, g[0]);
    check(s, a);
    return { s, a, word: null };
  }
  const many = g.length === 3 && g[0] === 2 && g[1] <= 6 && g[2] === 1;
  if ((valid || many) && !(s.night === 6)) {
    const [t, v] = [g[0], g.at(-1)];
    const word = `${t}-${v}`;
    // 聞かれているときに、長い形で返した
    if (s.asked === t && v !== 3 && !many) {
      answer(s, a, v);
      check(s, a);
      return { s, a, word };
    }
    if (v === 3) ask(s, a, t);
    else if (s.sick) a.push(W(600), K(2), SAY('弱い音で、2回。いまは、うごけないらしい。'));
    else {
      if (s.asked === t) s.asked = 0;
      carryOut(s, a, t, v, false, many ? g[1] : 1);
    }
    check(s, a);
    return { s, a, word };
  }
  if (s.night === 6 && valid && g[0] === s.asked && g[1] !== 3) {
    lastNight(s, a, s.asked, g[1]);
    return { s, a, word: g.join('-') };
  }
  if (s.asked) a.push(W(700), SAY('通じなかったらしい。となりは、もう一度聞いた。'), K(s.asked, 3));
  else a.push(W(700), SAY(g.length === 1 && g[0] <= 2 ? '返事がない。何も聞かれていないのに、返事をしたらしい。' : '返事がない。通じなかったらしい。'));
  return { s, a };
}

/** 部屋にあるものを押して、戸のむこうへ */
export function push(state, what) {
  const s = structuredClone(state);
  const a = [];
  const t = { daikon: 2, cat: 3, mikan: 4, pot: 5 }[what];
  if (!has(s, t) || s.pot === 'middle') return { s, a };
  a.push(OUT(what));
  if (s.begs) {
    if (t !== 2) return (a.push(W(500), K(t, 2), { t: 'back', what }, SAY(`${THINGS[t]}は、返ってきた。`), K(2, 1)), { s, a });
    s.begs = false;
    s.daikon -= 1;
    s.asked = 3;
    a.push(W(500), K(1), SAY('包丁の音がしはじめた。'), W(2200), K(3, 3), SAY('包丁が止まって、また聞かれた。'));
    return { s, a };
  }
  if (s.sick) {
    if (s.want.includes(t)) {
      s.want = s.want.filter((x) => x !== t);
      if (t === 3) s.cat = 'there';
      if (t === 4) s.mikan = Math.max(0, s.mikan - 3);
      a.push(W(700), K(1), SAY(t === 3 ? 'ねこが行った。もどってこない。となりが、1回たたいた。' : 'みかんが行った。もどってこない。となりが、1回たたいた。'));
    } else a.push(W(900), K(t, 2), { t: 'back', what }, SAY(`${THINGS[t]}は、そのまま返ってきた。`));
    check(s, a);
    return { s, a };
  }
  if (t === 2) s.daikon -= 1;
  if (t === 3) s.cat = 'there';
  if (t === 4) s.mikan = Math.max(0, s.mikan - 3);
  if (t === 5) s.pot = 'there';
  if (s.asked === t && t === 3) s.asked = 0;
  a.push(W(500), K(1), SAY(t === 3 ? 'ねこが、戸のむこうへ帰った。' : t === 2 ? '大根を返した。' : t === 4 ? 'みかんをわたした。' : 'なべを返した。'));
  check(s, a);
  if (s.night === 3 && t === 3 && s.done.length === 1) a.push(W(900), SAY('ねこがいなくなったら、足もとが寒い。\nもう一度、来てほしい。'));
  return { s, a };
}
/** だまっていると、もう一度聞かれる */
export function nudge(s) {
  if (s.night === 6 && s.step === 7) return [K(6, 1)];
  if (s.night === 6 && s.step > 0) return s.step === 4 ? [K(5)] : [K(3)];
  if (s.begs) return [K(2, 1)];
  return s.asked ? [K(s.asked, 3)] : [];
}

/** 友だちに送るノック。数字2〜3つと、たしかめの1字 */
const SUM = 'kabedontuy';
export const toCode = (g) => `ton${g.join('')}${SUM[g.reduce((n, x, i) => n + x * (i + 3), 0) % 10]}`;
export function fromCode(hash) {
  const m = /^#tonton=ton([1-9]{1,3})([a-z])$/.exec(hash || '');
  if (!m) return null;
  const g = [...m[1]].map(Number);
  return toCode(g) === `ton${m[1]}${m[2]}` ? g : null;
}
/** 「●●　●」 */
export const dots = (g) => g.map((n) => '●'.repeat(n)).join('　');
/** ほんとうの意味 */
export const meaning = (g) => (g.length === 1 ? (g[0] === 1 ? 'うん' : g[0] === 2 ? 'ううん' : '') : THINGS[g[0]] && VERBS[g.at(-1)] ? `${THINGS[g[0]]}${g.length === 3 ? `${g[1]}本` : ''}、${g[0] === 3 || g[0] === 6 ? ['', 'いる', 'いない', 'いる？'][g.at(-1)] : ['', 'いる', 'いらない', 'いる？'][g.at(-1)]}` : '');
