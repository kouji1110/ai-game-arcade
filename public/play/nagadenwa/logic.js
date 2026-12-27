/*
 * 相づち長電話: 電話そのもの。画面のことは書かない（絵と音は index.html）。
 * トミさんは1文ずつ話す。「。」「！」「？」で止まったら、間があく。そこで、話に合う相づちを1つ返す。
 * 返事がないと、いちど聞きなおして待つ。それでもだまっていると、話は先へ行く。
 * 話す速さは夜がふけるほど上がるけれど、返事がおそい人には、トミさんのほうが合わせる（slack）。
 */
// A line ending in "、" runs straight on (no reply wanted).
// Otherwise "|u" = うん (plain talk, 〜よね, questions), "|h" = へえ！ (surprise, boasts),
// "|a" = あらまあ (trouble, bad luck).
export const OPENING = [
  'もしもし、トミですけどね、夜おそくにごめんなさいね。|u',
  'ちょっと聞いてほしいことがあって、',
  'うちの裏の柿の木、ことしは百個もなったのよ！|h',
  'でも、ほとんどカラスに食べられちゃって。|a',
  'まあ、毎年そうなんだけどね。|u',
];
// はじめての電話だけ: トミさんが、話しながら1つずつ教える。返事があるまで待ってくれる（点も機嫌も動かない）。
// show = このとき出てくるボタン（1つずつ増える）、tip = 黄色い札。
export const LESSON = [
  { text: 'もしもし、トミです。聞こえる？', kind: 'u', show: 1, tip: '「うん」と返す' },
  { text: '夜おそくに、ごめんなさいね、', kind: null, tip: '「、」は、まだ続く' },
  { text: 'ちょっと、聞いてほしいことがあるの。', kind: 'u', tip: '「。」で止まったら、返す' },
  { text: 'うちの柿の木、ことしは百個もなったのよ！', kind: 'h', show: 2, tip: 'おどろく話は「へえ！」' },
  { text: 'でも、ほとんどカラスに食べられちゃって。', kind: 'a', show: 3, tip: '困った話は「あらまあ」' },
  { text: 'わたし、せっかちなの。返事は早めにね。', kind: 'u', tip: '線がなくなる前に、返す', timed: true },
];
export const TOPICS = [
  [
    'それでね、きのう二階の窓を開けたら、',
    '屋根の上に、うちのタマがいたのよ！|h',
    'あの子、ふだんは縁側から動かないでしょ。|u',
    'おりられなくなって、ひと晩じゅう鳴いてたの。|a',
    'で、けさ見たら、',
    '自分でちゃんとおりてきてたのよ！|h',
    '猫って、そういうものよね。|u',
  ],
  [
    'そうそう、孫のピアノの発表会に行ってきたの、',
    'あの子、いちばん最後に弾いたのよ！|h',
    'ところが途中で、楽譜が床に落ちちゃって。|a',
    '会場がしーんとなってね、',
    'そしたら楽譜なしで、最後まで弾いたの！|h',
    'うちの家系は、本番に強いのよね。|u',
  ],
  [
    'それと駅前のスーパーね、',
    '火曜日は卵が安いでしょ。|u',
    'けさ、開店前に並んだら、',
    'わたしが一番乗りだったのよ！|h',
    'なのに、お財布を家に忘れてたの！|a',
    '取りに帰ったら、もう売り切れよ！|a',
    '早起きは三文の得って、うそよね。|u',
  ],
  [
    'このごろ膝が痛くてね、',
    '階段をおりるのが、ひと苦労なの。|a',
    'お医者さんに行ったら、',
    '年のせいですねって、それだけ。|a',
    'そんなの、言われなくても分かるわよね。|u',
    'でもその先生、わたしより十も上なんですって。|h',
  ],
  [
    '町内会の旅行、ことしは温泉でしょ。|u',
    'バスの席を決めるくじでね、',
    '会長さんのとなりを引いちゃったの。|a',
    'あの人、ずっと演歌を歌うのよ！|a',
    'ところが帰りのバスで、',
    '会長さん、声がぴたっと出なくなったの！|h',
    '行きで歌いすぎたのね。|u',
  ],
  [
    'ほら、月曜の夜のドラマ、見てる？|u',
    'あれの犯人、ずっと奥さんだと思ってたのよ、',
    'そしたら、まさかの飼い犬だったの！|h',
    '犬にどうやってできるのって思うでしょ。|u',
    'それなのに最終回、録画しそこねちゃって。|a',
    '気になって、夜も眠れないのよ！|a',
  ],
  [
    '年末の宝くじ、ことしも買ったの、',
    '十枚買ったらね、',
    '一万円、当たってたの。|h',
    'お祝いに、帰りにおすしを食べたの。|u',
    'そしたら、一万円がぜんぶ消えちゃったのよ！|a',
    'まあ、おいしかったからいいのよね。|u',
  ],
  [
    'おとなりの田中さん、車を買いかえたのよ、',
    'まっ赤なスポーツカー！|h',
    'でも、おうちの車庫が狭くてね、',
    '入れるたびに、こすってるのよ！|a',
    'ああいうのは、買う前に測るものよね。|u',
  ],
  [
    'そうそう、台所の電球が切れちゃって。|a',
    'いすに乗って替えようとしたら、',
    'いすがぐらっとしてね、',
    'あぶなく落ちるところだったのよ！|a',
    'でも見て、ちゃんとついたのよ。|u',
    'あら、電話じゃ見えないわね。|u',
  ],
  [
    'わたし、俳句の教室に通ってるでしょ。|u',
    'こないだ出した句がね、',
    '先生に、いちばんいいって言われたの！|h',
    'ところが名前を書きまちがえられて、',
    'トミが、トミーになってたのよ。|a',
    '外国の人みたいよね。|u',
  ],
  [
    'きょう、知らない人から手紙が来たのよ、',
    '開けてみたら、',
    '五十年前の、同級生からだったの。|h',
    'でも、名前を見ても思い出せなくて。|a',
    'ところが手紙の最後に、',
    '「給食のプリン、まだ返してもらってません」って！|h',
    'それで、すっかり思い出したわよ。|u',
  ],
  [
    'このあいだ、駅で道を聞かれたの、',
    '若い男の人でね、',
    'ていねいに教えてあげたのよ。|u',
    'そしたら、その人が行きたかったのは、',
    'わたしの家だったの！|h',
    '甥っ子だったのよ、十年ぶりで分からなかったの。|u',
  ],
  [
    'きのう、歯医者さんに行ったの、',
    '口を開けてるときに、話しかけてくるのよ。|a',
    '「あがが」って答えたらね、',
    'それで、話が通じちゃったの。|h',
    'あの先生、慣れてるのよね。|u',
  ],
  [
    '町内の、ラジオ体操があるでしょ。|u',
    'けさは、わたしと会長さんの二人だけでね、',
    'ラジオを持ってくる人が、お休みだったの。|a',
    'そしたら会長さん、曲をぜんぶ口で歌ったのよ！|h',
    'わたし、第二までやらされたのよ！|a',
  ],
  [
    'このあいだ、スマホを買ったの。|u',
    '孫に電話をかけたらね、',
    'わたしの顔が、画面いっぱいに映ったのよ！|h',
    '切りかたが分からなくて、',
    '一時間、天井を映してたらしいの。|a',
  ],
  [
    '商店街の福引き、やってるでしょ。|u',
    'わたし、一等を当てたのよ！|h',
    'お米が、三十キロ。|h',
    '歩いて来てたから、',
    '休み休み、二時間かけて帰ったの。|a',
  ],
];
/** その日のころだけの話。from〜to は月日（年をまたいでもよい）。 */
export const SEASON = [
  { from: 1220, to: 1231, lines: ['大そうじ、もう終わった？|u', 'わたし、きょう畳をあげたらね、', '昭和の新聞が出てきたのよ！|h', '読みはじめたら、日が暮れちゃったわよ！|a', '畳は、まだ立ててあるの。|a'] },
  { from: 1226, to: 1231, lines: ['年賀状、もう書いたでしょ。|u', 'わたしはね、', '自分あてに一枚書いちゃったのよ。|a', 'もったいないから、そのまま出したわ。|u'] },
  { from: 1231, to: 1231, lines: ['いま、除夜の鐘が聞こえるでしょ。|u', 'わたし、毎年かぞえてるのよ。|u', 'それがね、', 'いま話してるあいだに、忘れちゃったの。|a', 'だから、二十からはじめるわね！|h'] },
  { from: 1231, to: 1231, lines: ['年越しそば、もう食べた？|u', 'わたし、天ぷらを三つ揚げたらね、', 'ねこが、一つくわえて行ったの！|a', 'しかも、エビのだけよ！|h', 'わたしは、しいたけのを食べたわ。|a'] },
  { from: 101, to: 107, lines: ['お正月に、孫が来たでしょ、', 'お年玉を渡そうとしたらね、', '逆に、わたしがもらっちゃったの！|h', 'もう、働いてるんですって。|h', 'わたし、年を数えまちがえてたのよ。|a'] },
  { from: 101, to: 115, lines: ['お餅、まだ残ってるでしょ。|u', 'うちは、のしたら畳くらいになってね、', '切るのに、三日かかったの。|a', 'でも、まだ半分よ。|a'] },
];
/** 今日（月日の数、12月26日なら 1226）に話せる、その日のころの話。 */
export const seasonal = (day) => SEASON.map((s, i) => ({ ...s, no: 100 + i })).filter((s) => day >= s.from && day <= s.to);
export const CLOSING = 'あら、もうこんな時間。長々とごめんなさいね。おやすみなさい。';
/** 大みそかと三が日は、おわりのあいさつが ちがう。 */
export const closingOn = (day) => (day === 1231 ? 'あら、もうこんな時間。ことしも、長々とごめんなさいね。よいお年を。おやすみなさい。' : day >= 101 && day <= 103 ? 'あら、もうこんな時間。ことしも、長々と話すと思うわ。よろしくね。おやすみなさい。' : CLOSING);
export const ANGRY = 'もういいわ。おやすみ。';
export const TOPICS_PER_CALL = 6;

export const KINDS = ['u', 'h', 'a'];
export const LABEL = { u: 'うん', h: 'へえ！', a: 'あらまあ' };
export const FOR = { u: 'ふつうの話', h: 'おどろく話', a: '困った話' };
export const WRONG = {
  'u>h': 'そんなに驚くこと？',
  'u>a': 'べつに困ってないわよ。',
  'h>u': 'もうちょっと驚いてよ。',
  'h>a': 'なんで残念がるのよ。',
  'a>u': '「うん」じゃないのよ。',
  'a>h': 'へえって、ひとごとねえ。',
};
export const SILENT = ['もしもし？ 聞いてる？', 'ちょっと、寝てるの？', 'あら、聞こえてる？'];

export const KINDS_OF_MISS = ['early', 'late', 'word'];
/** 話しはじめの1分は、機嫌がここより下がらない。電話が切れるのは、そのあと。 */
export const GRACE = 60;
const FLOOR = 20;
/** 聞きなおしたあと、待ってくれる秒数。 */
export const AGAIN = 2.6;

function parseLine(raw) {
  const bar = raw.lastIndexOf('|');
  return bar < 0 ? { text: raw, kind: null } : { text: raw.slice(0, bar), kind: raw.slice(bar + 1) };
}

/** 返事で変わる話が入る場所（何番めの話のあとか）。 */
export const TALE_AFTER = 3;
/** どの相づちでもいい所では、考える時間を長く。 */
const THINK = 2.2;

/**
 * o: first（はじめての人の電話）, rnd, on(音や合図の名前, 値)
 * tale: 返事で変わる話（tales.js）, before: 前の電話の話の続き（行のならび）, recent: このごろ聞いた話の番号, day: 月日の数
 */
export function createCall({ first = false, rnd = Math.random, on = () => {}, tale = null, before = null, recent = [], day = 0 } = {}) {
  const topics = TOPICS.map((lines, no) => ({ lines, no }));
  for (let i = topics.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [topics[i], topics[j]] = [topics[j], topics[i]];
  }
  // このごろ聞いた話は、後ろへ。その日のころの話は、1つだけ前へ
  topics.sort((a, b) => recent.lastIndexOf(a.no) - recent.lastIndexOf(b.no));
  const now = seasonal(day).filter((s) => !recent.includes(s.no));
  if (now.length) topics.splice(1, 0, now[Math.floor(rnd() * now.length)]);
  const talk = topics.slice(0, TOPICS_PER_CALL);
  const opening = before ? [OPENING[0], ...before] : OPENING;
  const script = first ? LESSON.map((l) => ({ ...l, topic: 0, lesson: true, no: 0, asked: 0 })) : opening.map((raw) => ({ ...parseLine(raw), topic: 0 }));
  if (before && !first) script.at(-1).heard = true;
  talk.forEach((topic, i) => {
    topic.lines.forEach((raw) => script.push({ ...parseLine(raw), topic: i + 1 }));
    if (tale && i + 1 === TALE_AFTER) tale.ask.forEach((raw) => script.push({ ...parseLine(raw), topic: i + 1 }));
  });

  const c = {
    script, topics: talk.map((t) => t.no), chose: null, // chose: 返事で変わる話で、言った相づち
    index: 0, phase: 'typing', time: 0, // time: この局面になってからの秒数
    shown: 0, transcript: [], mood: 60, score: 0, combo: 0, maxCombo: 0, good: 0, replies: 0,
    now: 0, talk: 0, // talk: 教えおわってからの通話の秒数
    slack: 0.6, asked: false, hold: 0, lastCut: -9,
    /** いまのまちがい { type, due, said, text, at }。画面が、そのときその場所に出す。 */
    miss: null, misses: [], asks: 0, // asks: 聞きなおされた回数
    flash: null, ended: null, lessonEnd: first ? 1e9 : -9, onStage: first ? 1 : 3,
    line: () => script[c.index],
    lesson: () => (c.phase !== 'closing' && script[c.index]?.lesson ? script[c.index] : null),
    pace, step, reply, begin,
  };

  /** 夜がふけるほど速く、間は短く。おそい人には、ゆっくり、長く待つ。「ばっちり」の秒数は、だれでも同じ。 */
  function pace() {
    const line = script[c.index];
    if (line?.lesson) return { cps: 9, window: 4, prompt: 2, breath: 2 };
    const d = line ? line.topic : TOPICS_PER_CALL;
    const window = Math.max(0.95, 1.75 - d * 0.16);
    if (line?.kind === '*') return { cps: 9, window: window * (1 + 1.2 * c.slack) * THINK, prompt: window * THINK, breath: 0.5 };
    return { cps: (9 + d * 1.6) * (1 - 0.28 * c.slack), window: window * (1 + 1.2 * c.slack), prompt: window * 0.5, breath: Math.max(0.28, 0.5 - d * 0.04) };
  }
  const go = (phase) => {
    c.phase = phase;
    c.time = 0;
  };
  const put = (row) => {
    c.transcript.push(row);
    if (c.transcript.length > 9) c.transcript.splice(0, c.transcript.length - 9);
  };
  /** 話のとちゅうの小言。いつも1つだけで、次の話が始まると消える。 */
  const quiet = () => (c.transcript = c.transcript.filter((r) => r.who !== 'aside'));
  const aside = (text) => {
    quiet();
    put({ text, who: 'aside' });
  };
  const loosen = (by) => (c.slack = Math.max(0, Math.min(1, c.slack + by)));
  function feel(by) {
    c.mood = Math.max(c.talk < GRACE ? FLOOR : 0, Math.min(100, c.mood + by));
    if (by < 0) on('worse');
    if (c.mood > 0 || c.ended) return;
    c.ended = 'angry';
    quiet();
    put({ text: ANGRY, full: ANGRY, who: 'her' });
    on('end');
  }
  function wrong(type, due, said) {
    c.combo = 0;
    c.miss = { type, due, said, text: script[c.index].text, upto: c.shown, at: c.now };
    c.misses.push(c.miss);
    on('bad');
  }

  function begin() {
    go('typing');
    c.shown = 0;
    c.asked = false;
    quiet();
    put({ text: '', full: script[c.index].text, who: 'her' });
  }
  function next() {
    const taught = script[c.index].lesson;
    if (script[c.index].heard) on('heard');
    c.index++;
    if (taught && !script[c.index].lesson) {
      c.lessonEnd = c.now;
      c.miss = null;
      on('learned');
    }
    if (c.index < script.length) return begin();
    go('closing');
    c.shown = 0;
    quiet();
    put({ text: '', full: closingOn(day), who: 'her', closing: true });
  }

  /** はじめての電話の返事。ちがっても、点も機嫌も動かない。2回ちがったら、話を先へ進める。 */
  function learn(line, kind) {
    if (c.phase !== 'window') {
      if (c.index > 0) cut(kind); // 「もしもし」の途中の「うん」は、とがめない
      return;
    }
    put({ text: LABEL[kind], who: 'me', bad: kind !== line.kind });
    if (kind === line.kind) {
      on('good');
      if (line.timed && c.time < line.window / 2) c.flash = { text: 'ばっちり', t: c.now };
    } else {
      on('bad');
      aside(WRONG[line.kind + '>' + kind]);
      if (++line.no < 2) return void (c.time = 0);
    }
    go('after');
  }
  /** 話の途中で口をはさんだ。トミさんは、そこで止まる。 */
  function cut(kind) {
    if (c.now - c.lastCut < 0.9) return false;
    c.lastCut = c.now;
    c.hold = 1;
    const line = script[c.index];
    if (line.lesson) {
      c.miss = { type: 'early', due: null, said: kind, text: line.text, upto: c.shown, at: c.now };
      on('bad');
    } else wrong('early', null, kind);
    return true;
  }

  /** どの相づちでもいい所: 言ったとおりに、トミさんが動く。 */
  function choose(kind) {
    c.chose = kind;
    const { topic } = script[c.index];
    script.splice(c.index + 1, 0, ...tale[kind].go.map((raw) => ({ ...parseLine(raw), topic })));
    on('chose', kind);
  }

  function reply(kind) {
    if (KINDS.indexOf(kind) >= c.onStage || c.ended || c.phase === 'closing' || c.phase === 'after') return;
    const line = script[c.index];
    if (line.lesson) return learn(line, kind);
    if (c.phase !== 'window') {
      if (cut(kind)) feel(-7);
      return;
    }
    c.replies++;
    const right = line.kind === '*' || kind === line.kind;
    const p = pace();
    put({ text: LABEL[kind], who: 'me', bad: !right });
    if (right) {
      c.miss = null;
      quiet();
      c.combo++;
      c.maxCombo = Math.max(c.maxCombo, c.combo);
      const bonus = Math.min(c.combo, 20) * 5;
      if (c.asked) {
        c.combo = 0;
        c.score += 20;
        c.flash = { text: 'やっと返事', t: c.now };
        on('ok');
      } else if (c.time < p.prompt) {
        c.good++;
        c.score += 100 + bonus;
        loosen(-0.1);
        feel(6);
        c.flash = { text: c.combo >= 3 ? 'ばっちり ×' + c.combo : 'ばっちり', t: c.now };
        on('good');
      } else {
        c.score += 50 + Math.floor(bonus / 2);
        if (c.time > p.window * 0.7) loosen(0.06);
        feel(3);
        c.flash = { text: 'すこし遅い', t: c.now };
        on('ok');
      }
      if (line.kind === '*') choose(kind);
    } else {
      wrong('word', line.kind, kind);
      aside(WRONG[line.kind + '>' + kind]);
      loosen(0.06);
      feel(-12);
    }
    go('after');
  }

  /** 話が止まった。はじめての電話では、ここで新しいボタンと札が出る。 */
  function pause() {
    const line = script[c.index];
    go(line.kind ? 'window' : 'breath');
    if (line.lesson) {
      line.window = pace().window;
      if (line.show) c.onStage = line.show;
      on('taught', line);
    }
  }
  /** 返事がないまま、間が終わった。 */
  function silence(line) {
    if (line.lesson) {
      c.time = 0;
      if (++line.asked > 3) return go('after');
      on('ask');
      return aside(SILENT[(line.asked - 1) % SILENT.length]);
    }
    loosen(0.25);
    if (!c.asked) {
      // いちどは聞きなおして、待つ
      c.asked = true;
      c.asks++;
      c.time = 0;
      c.combo = 0;
      aside(SILENT[Math.floor(rnd() * SILENT.length)]);
      on('ask');
      return feel(-4);
    }
    c.replies++;
    quiet();
    if (line.kind === '*') {
      // だまっていれば、「うん」と受けとられる
      choose('u');
      feel(-11);
      return go('after');
    }
    wrong('late', line.kind, null);
    feel(-11);
    go('after');
  }

  function step(dt) {
    if (c.ended) return;
    c.now += dt;
    if (c.now > c.lessonEnd || !first) c.talk += dt;
    if (c.hold > 0) return void (c.hold -= dt);
    c.time += dt;
    const p = pace();
    if (c.phase === 'typing' || c.phase === 'closing') {
      const text = c.phase === 'closing' ? closingOn(day) : script[c.index].text;
      const upto = Math.min(text.length, Math.floor(c.time * p.cps));
      if (upto > c.shown) {
        on('babble', upto - c.shown);
        c.shown = upto;
      }
      const row = c.transcript.findLast((l) => l.who === 'her');
      if (row) row.text = text.slice(0, c.shown);
      if (c.shown < text.length) return;
      if (c.phase === 'typing') return pause();
      if (c.time > text.length / p.cps + 1.2) {
        c.ended = 'happy';
        c.score += c.mood * 10;
        on('end');
      }
    } else if (c.phase === 'breath') {
      if (c.time >= p.breath) next();
    } else if (c.phase === 'window') {
      const line = script[c.index];
      if (c.time >= (line.lesson && !line.timed ? 7 : c.asked ? AGAIN : p.window)) silence(line);
    } else if (c.time >= (c.miss && c.now - c.miss.at < 3 ? (c.misses.length > 8 ? 0.9 : 1.6) : 0.45)) {
      c.miss = null;
      next();
    }
  }
  return c;
}

/** 終わりの1文。どれも、この電話で本当にあったこと。 */
export function lastWord(c) {
  const n = (type) => c.misses.filter((m) => m.type === type).length;
  const [early, late, word] = KINDS_OF_MISS.map(n);
  if (c.asks > c.misses.length) return `返事がおそくて、${c.asks}回 聞きなおされた。`;
  if (!c.misses.length) return c.good === c.replies ? 'ぜんぶ、ちょうどいい間で返した。' : 'いちども、まちがえなかった。';
  if (late >= early && late >= word) return `返事を待っているのに、${late}回 だまっていた。`;
  if (early >= word) return `話の途中で、${early}回 口をはさんだ。`;
  const pairs = {};
  for (const m of c.misses) if (m.type === 'word') pairs[m.due + m.said] = (pairs[m.due + m.said] ?? 0) + 1;
  const [pair, times] = Object.entries(pairs).sort((a, b) => b[1] - a[1])[0];
  return `${FOR[pair[0]]}に「${LABEL[pair[1]]}」と返したのが、${times}回。`;
}
