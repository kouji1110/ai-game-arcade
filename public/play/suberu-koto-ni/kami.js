/*
 * 貼り紙の1週間: 「この◯◯は△△ことにします」。紙に書いたことが本当になる店の、月曜から日曜まで。
 * 画面のことは何も知らない。言葉は1つにつき1枚しかなく、貼った紙は次の日ものこる。
 */
/** 言葉。line は紙に出る形 */
export const TRUE = {
  inai: { t: 'いない', line: 'いないことにします' },
  tencho: { t: '店長', line: '店長ということにします' },
  wazato: { t: 'わざと', line: 'わざとということにします' },
  urimono: { t: '売り物', line: '売り物ということにします' },
  okyaku: { t: 'お客', line: 'お客ということにします' },
};
/** 言葉のカードの下に出る、短い名前 */
export const SHORT = { A: '穴', M: '取引先', P: 'テレビ', S: 'お金持ち', H: '本部', B: '八百屋', N: '閉店', O: '奥さん' };
/** 人でないものは「いない」ではなく「ない」 */
export const called = (w, k) => (w === 'inai' && 'AWN'.includes(k) ? 'ない' : TRUE[w].t);
export const ORDER = Object.keys(TRUE);
/** 貼れるもの。T 店長, K 金魚, A 穴, D 田所さん, W 雨もり, N 閉店の紙。ほかは、その日に来る人 */
export const NAME = {
  T: '店長', K: '金魚', A: '床の穴', D: '田所さん', W: '雨もり', N: '閉店の紙', C: '男の子',
  M: '取引先の人', P: 'テレビの人', S: 'お金持ちの人', H: '本部の人', B: '八百屋さん', O: '店長の奥さん', Z: '土曜の人ごみ',
};
export const DAYS = [
  { t: '月曜日', papers: 1, words: 1, guests: ['D'], things: ['T', 'K', 'A'] },
  { t: '火曜日', papers: 1, words: 2, guests: ['D', 'M'], things: ['T', 'K', 'A'] },
  { t: '水曜日', papers: 2, words: 3, guests: ['D', 'P'], things: ['T', 'K', 'A', 'W'] },
  { t: '木曜日', papers: 2, words: 4, guests: ['D', 'S', 'C'], things: ['T', 'K', 'A', 'W'] },
  { t: '金曜日', papers: 2, words: 5, guests: ['D', 'C', 'H'], things: ['T', 'K', 'A', 'W'] },
  { t: '土曜日', papers: 2, words: 5, guests: ['N', 'D', 'Z', 'B'], things: ['T', 'K', 'A', 'N'] },
  { t: '日曜日', papers: 0, words: 5, guests: ['N', 'O', 'D'], things: ['T', 'K', 'A', 'N'] },
];
export const begin = () => ({ day: 0, put: {}, gone: [], week: [], sold: {} });
/** その日、店の中にあるもの（来る人もふくむ） */
export const present = (s) => {
  const d = DAYS[s.day];
  return [...new Set([...d.things, ...d.guests])].filter((k) => stays(s, k));
};
/** 売れたものは、もうない。田所さんだけは、日曜にかならず来る */
const stays = (s, k) => !s.gone.includes(k) || (k === 'D' && s.day === 6);
/** 紙を貼れるもの。人ごみには貼れない */
export const targets = (s) => present(s).filter((k) => k !== 'Z');
export const guests = (s) => DAYS[s.day].guests.filter((k) => stays(s, k));
export const has = (s, w, k) => s.put[w] === k;
export const wordsOf = (s, k) => ORDER.filter((w) => s.put[w] === k);
const seen = (s, k) => present(s).includes(k) && !has(s, 'inai', k);
/** いまの店長。紙があれば紙のとおり。だれもいなければ null */
export function boss(s) {
  const k = s.put.tencho;
  if (k) return seen(s, k) ? k : null;
  return seen(s, 'T') ? 'T' : null;
}
/** 朝（was）からきょう使った紙の枚数。はがすのは、ただ */
export const used = (was, put) => ORDER.filter((w) => put[w] && put[w] !== was[w]).length;

/** 田所さんを、どうやって帰したか。店長の名前か、いない・わざと・売り物 */
export function trick(s) {
  if (!present(s).includes('D')) return null;
  return has(s, 'wazato', 'D') ? 'wazato' : has(s, 'urimono', 'D') ? 'urimono' : (boss(s) ?? 'inai');
}
const before = (s) => s.week.at(-1)?.trick ?? null;
const ok = (...lines) => ({ ok: true, lines });
const no = (...lines) => ({ ok: false, lines });
const TALKS = ['A', 'W', 'D', 'C', 'M', 'P', 'S', 'H', 'B', 'T'];
/** 金曜に、本部の人がかぞえるお客 */
export function counted(s) {
  const c = s.put.okyaku;
  const list = ['D', 'C'].filter((k) => seen(s, k) && boss(s) !== k && !has(s, 'wazato', k) && !has(s, 'urimono', k));
  if (s.sold.S === 'D') list.push('D', 'S');
  if (c && seen(s, c) && !list.includes(c)) list.push(c);
  return list;
}
const RULE = {
  D(s) {
    if (s.day === 6) return sunday(s);
    const b = boss(s);
    if (has(s, 'inai', 'D')) return no('田所「おーい」', 'だれも返事をしない。田所さんは夜まで「おーい」と言っていた。', 'こわがって、ほかのお客が入れない。');
    if (trick(s) === before(s)) return no(...({
      inai: ['田所「店長は」', '「いないことになっています」', '田所「きのうも聞いた。来るまで待つ」'],
      wazato: ['田所「店長を出せ！」', '「きのうと同じだ」と、お客があくびをした。', '田所「……店長が来るまで待つ」'],
      D: ['田所「店長はおれか。おれとはきのう話した」', '田所「ほかの店長が来るまで待つ」'],
    }[trick(s)] ?? [`田所「${NAME[trick(s)]}にはきのう話した」`, '田所「ほかの店長が来るまで待つ」']), '入口のまん中にすわって、夜まで動かなかった。だれも入れない。');
    if (has(s, 'urimono', 'D')) {
      if (s.day === 3 && b && b !== 'D' && wordsOf(s, 'D').length === 1) return ok('田所さんは棚にすわって、売れるのを待っている。', '田所「急須の話、つきだぞ」');
      return no('田所さんは値札をつけて棚にすわった。', '田所「おれは急須の話をしに来たんだ」', '夕方、売れのこって、おこりだした。');
    }
    if (has(s, 'wazato', 'D')) return ok('田所「店長を出せ！」', 'お客が拍手した。「いい声だ」「本物みたい」', '田所さんは3回おじぎして帰った。');
    if (!b) return ok('田所「店長は」', '「いないことになっています」', ['田所「そうか。いないのか。……あした、また来る」', '', '田所「また、いないのか。体でもわるいのか」', '田所「急須を見せたかったんだが」', '田所「待つのはなれてる」', '田所「あしたは、いるといいな」'][s.day]);
    if (b === 'T') {
      if (has(s, 'okyaku', 'T')) return ok('田所「店長を……なんだ、あんたも客か」', '2人ならんで、お茶をのんだ。');
      return no('田所「この急須だがな」', '店長「申しわけございません！」', '田所「まだ何も言っとらん」', '店長が3時間あやまりつづけて、店をあけられなかった。');
    }
    const at = {
      K: ['田所さんは金魚の前にすわって、急須の話を2時間した。', '田所「聞き上手だ。続きはあした話す」'],
      A: ['田所「30年だぞ！」', '穴「……ねんだぞ……」', '田所「そっちもか。気が合うな」'],
      W: ['田所「この急須はな」', '雨もり「ぽた」', '田所「そうなんだよ」'],
      D: ['田所「店長を出せ……おれか」', '田所さんは鏡の前で自分に急須の話をした。', '田所「よく分かってるな、おれ」'],
      C: ['田所「きみが店長か」', '男の子「いらっしゃいませー！」', '田所さんは急須の話をわすれて、ガムを買った。'],
      N: ['田所「閉店が店長？」', '田所さんはかける言葉がなくて帰った。'],
    }[b];
    const other = {
      M: ['取引先の人「急須は、うちの品ではないので」', '田所「きみに言ってない」'],
      P: ['テレビの人は急須を3分映した。', '田所「おれも映ったか」'],
      S: ['お金持ちの人「あら、いい急須。おいくら？」', '田所「売らん」'],
      H: ['本部の人は急須の話を表にまとめた。', '田所「そういう話じゃない」と言いながら、1枚もらって帰った。'],
      B: ['八百屋さんは、急須の話のかわりに腰の話をした。', '田所さんのほうが聞き役になった。'],
    }[b];
    return ok(...(at ?? other ?? [`田所さんは${NAME[b]}に急須の話をした。`, `${NAME[b]}「……はあ」`, '田所「あんた、ここの人じゃないだろう」']));
  },
  M(s) {
    if (has(s, 'inai', 'M')) return no('取引先の人は、だれにも気づかれずに立っていた。', '夕方、契約書だけがぬれていた。');
    if (has(s, 'inai', 'A')) return falls('取引先の人');
    const b = boss(s);
    if (!b) return no('取引先「店長のはんこを」', '「いないことになっています」', '取引先「では、契約もなかったことに」');
    if (b === 'K') return ok('取引先「店長のはんこを」', '鉢にはんこを入れると、金魚が鼻で押した。', '取引先「たしかに。少しぬれてますね」');
    if (b === 'A') return no('取引先「店長のはんこを」', '契約書を店長に出したら、落ちていった。', '取引先「……いつ返ってきますか」');
    if (b === 'D') return ok('取引先「店長のはんこを」', '田所「おう」', '田所さんは中も見ないで3か所に押した。');
    if (b === 'M') return ok('取引先「店長のはんこを……わたしですか」', '取引先の人は自分で押して、自分にわたした。', '取引先「いい取引でした」');
    return ok('取引先「店長のはんこを」', '店長が押した。');
  },
  P(s) {
    if (has(s, 'inai', 'P')) return no('カメラが回っているのに、だれも見ない。', 'テレビの人「この店、むずかしいです」', 'べつの店へ行ってしまった。');
    if (has(s, 'inai', 'A')) return falls('テレビの人');
    if (has(s, 'wazato', 'P')) return ok('テレビの人「穴です。雨もりです」', 'わざと映しているので、文句はない。', '番組の題は「それでもやっている店」になった。');
    const b = boss(s);
    const hole = b === 'A' || has(s, 'wazato', 'A');
    const rain = b === 'W' || has(s, 'wazato', 'W') || has(s, 'inai', 'W');
    if (!hole) return no('テレビの人「すてきなお店で……床に穴が」', 'カメラが止まった。');
    if (!rain) return no('テレビの人「すてきなお店で……雨もりが」', 'マイクがぬれて、撮影は終わった。');
    const a = b === 'A' ? ['テレビの人「店長さん、ひとことお願いします」', '穴「……ねがいします……」', 'テレビの人「深いかたですね」'] : ['テレビの人「これは」', '「『穴』です」', 'テレビの人「……見ていると、すいこまれそうです」'];
    const r = b === 'W' ? ['雨もり「ぽた」', 'テレビの人「店長さんは言葉をえらぶかたでした」'] : has(s, 'inai', 'W') ? ['テレビの人「なぜか、ぬれましたが、いいお店でした」'] : ['テレビの人「こちらの『ぽたり』もすばらしい」'];
    return ok(...(b === 'P' ? ['テレビの人は店長として、自分に質問して自分で答えた。'] : []), ...a, ...r);
  },
  S(s) {
    if (has(s, 'inai', 'S')) return no('お金持ちの人が財布を出しても、だれもレジを打たない。', '財布をしまって帰った。');
    if (has(s, 'inai', 'A')) return falls('お金持ちの人');
    if (has(s, 'wazato', 'S')) return no('「わざとお金持ちのふりをしているそうですよ」', 'お金持ちの人はおこって帰った。');
    const b = boss(s);
    const x = s.put.urimono;
    if (!x) return no('お金持ち「おすすめは」', '売り物が、1つもない。');
    if (!b) return no('お金持ち「店長のおすすめは」', '「店長はいないことになっています」', 'お金持ち「では、買うものもありませんね」');
    if (!TALKS.includes(b)) return no('お金持ち「店長のおすすめは」', `${NAME[b]}は何もすすめない。`, 'お金持ち「商売っ気のない店ね」');
    if (x === 'T') return no('お金持ち「この人、いただくわ」', '店長「家内に聞いてみませんと」', '店長は電話をかけに行って、もどってこなかった。');
    if (wordsOf(s, x).length > 1) return no(has(s, 'inai', x) ? 'お金持ち「何もない所に値札がありますね」' : 'お金持ち「紙が2枚。だれかがもう使っていますね」', 'お金持ちの人は何も買わずに帰った。');
    const buy = {
      A: ['お金持ち「この穴、いただくわ」', '穴を四つに折って、かばんに入れた。床は元どおりになった。', 'お金持ち「庭に置きます」'],
      W: ['お金持ち「この雨もり、いただくわ」', 'バケツごと車にのせた。', 'お金持ち「うちは屋根がりっぱすぎて」'],
      D: ['お金持ち「この人、いただくわ」', '田所「話、長いぞ」', 'お金持ち「うちには急須だけたくさんあるの」', '2人は話しながら帰っていった。'],
      K: ['お金持ち「この金魚、いただくわ」', '金魚は車で帰った。'],
      S: ['お金持ち「わたくし、この値段なの？」', '自分を買って、レシートをもらった。', 'お金持ち「お得でした」'],
    }[x];
    return { ...ok(...buy), sold: x };
  },
  C(s) {
    if (has(s, 'inai', 'C')) return no('男の子「ねえ」', 'だれも気づかない。男の子は泣いてしまった。');
    if (has(s, 'inai', 'K')) return no('男の子「金魚、どこ？」', '「いないことになってるんだ」', '鉢の中で金魚がこっちを見ている。男の子は泣いてしまった。');
    if (s.day === 3 && has(s, 'urimono', 'K')) return no(boss(s) === 'C' ? '男の子「店長が見てないうちに、金魚が売れてる」' : '男の子「金魚、どこ？」', boss(s) === 'C' ? '「店長のおすすめということで」' : '「さっき売れたよ」', '男の子は泣いてしまった。');
    if (has(s, 'inai', 'A')) return falls('男の子');
    const w = wordsOf(s, 'K')[0];
    const b = boss(s);
    if (b === 'C') return ok('男の子「店長だから、毎日見ていいんだよね」', '男の子は金魚に「きみはクビじゃないよ」と言った。');
    return ok('男の子「金魚、見せて」', { tencho: '男の子「えらくなってる！」', okyaku: '男の子「金魚、お茶のんでない」', wazato: '男の子「わざとだまってるんだ。すごい」', urimono: '男の子「買えないけど、見るね」' }[w] ?? '男の子は30分見て、「またね」と言った。');
  },
  H(s) {
    if (has(s, 'inai', 'H')) return no('本部の人は、だれにも気づかれずに紙を書いた。', '「あいさつなし。閉店」');
    if (has(s, 'inai', 'A')) return falls('本部の人');
    if (has(s, 'wazato', 'H')) return ok('本部「閉店です」', '「わざとですよね」', '本部「……はい。言ってみただけです。でも紙はもう印刷しました」');
    const b = boss(s);
    if (!b) return no('本部「店長は」', '「いないことになっています」', '本部「では、店もそうしましょう」');
    if (!TALKS.includes(b)) return no('本部「店長、この売上ですが」', `${NAME[b]}は、だまっている。`, '本部「話になりませんね」');
    const list = counted(s);
    const n = list.length;
    const t = { A: '穴「……ですが……」', W: '雨もり「ぽた」', D: '田所「この急須を見てくれ」', C: '男の子「はい、店長です！」', H: '本部「わたしですか。わたしが店長なら、閉店にはしませんね」', T: '店長「きょうは客でもあります」' }[b] ?? `${NAME[b]}「はい、なぜか店長です」`;
    if (n < 3) return no('本部「店長、この売上ですが」', b === 'H' ? '本部「店長は、わたしでしたね」' : t, `本部「お客は${n ? list.map((k) => NAME[k]).join('、') : '0'}${n ? `で${n}人` : '人'}ですね。閉店です」`);
    return ok('本部「店長、この売上ですが」', t, ...(s.sold.S === 'D' ? ['田所さんとお金持ちの人が、2人で急須を見に来た。'] : []), `本部「お客は${list.map((k) => NAME[k]).join('、')}。……${n}人いますね」`, '本部「分かりました。でも紙はもう印刷しました」');
  },
  N(s) {
    const w = wordsOf(s, 'N');
    if (w.includes('tencho')) return no('閉店が店長になった。', '店長としての最初の仕事は閉店だった。');
    if (w.includes('inai')) return s.day === 6 ? ok('閉店の紙はいないまま。だれも読んでいない。') : ok('閉店の紙をだれも読まない。', '貼った本部の人も「何か忘れてるな」と言って帰った。');
    if (w.includes('wazato')) return s.day === 6 ? ok('閉店セールはきょうもやっている。来週もやるらしい。') : ok('「わざと閉店って言ってるんだって」', '閉店セールになった。まだ何も安くしていない。');
    if (w.includes('okyaku')) return s.day === 6 ? ok('閉店はきょうもお客として来て、いすで寝ている。') : ok('閉店「どうも」', '閉店はお茶をのんで、6時に「では」と帰った。');
    if (w.includes('urimono')) return s.day === 6 ? ok('閉店はまだ棚にある。だれのものでもない。') : ok('閉店に値札がついて、棚にならんだ。', 'まだ、だれも買っていない。');
    return no(s.day === 6 ? '紙に書いてあるとおり、店は閉店ということになった。' : '「閉店なんだって」', s.day === 6 ? 'シャッターが下りた。' : '入口まで来た人がみんな帰っていく。');
  },
  Z(s) {
    if (has(s, 'inai', 'A')) return no('穴はないことになっている。', '14人がないはずの穴に落ちた。');
    if (!boss(s)) return no('大ぜい来たのに、レジに店長がいない。', '列は外まで続いて、あきらめて帰った。');
    if (s.gone.includes('A')) return ok('床に穴がないので、みんな走って入ってきた。');
    if (has(s, 'wazato', 'A')) return ok('人ごみは『穴』のまわりをしずかに1周した。');
    if (boss(s) === 'A') return ok('みんな店長に頭を下げて、ふちを通った。');
    if (has(s, 'okyaku', 'A')) return ok('穴の座ぶとんをみんながよけて通った。');
    if (has(s, 'urimono', 'A')) return ok('「穴、いくら？」と、ふちに列ができた。だれも落ちない。');
    return no('おされてコーンがたおれた。', '3人、穴に落ちた。');
  },
  B(s) {
    if (has(s, 'inai', 'B')) return no('八百屋さん「ねえ、ちょっと」', 'だれも気づかない。大根が1本、レジに置いてあった。');
    if (has(s, 'urimono', 'N') && wordsOf(s, 'N').length === 1) return { ...ok('八百屋さん「あら、閉店。これ、ほしかったのよ」', '八百屋さんは閉店を買って帰った。', '隣の八百屋に「ながいあいだ、ありがとう」と紙が出た。'), sold: 'N' };
    if (boss(s) === 'B') return ok('八百屋さん「ここなら、もう少しやれるかね」', 'レジのとなりに、ねぎがならんだ。');
    return ok('八百屋さん「うちも、もう少しやろうかね」', '八百屋さんは電池を買って帰った。');
  },
  O(s) {
    if (has(s, 'inai', 'T')) return no('奥さん「うちの人は」', '「いないことになっています」', '店長はすぐ横に立っている。奥さんにも見えていない。');
    const b = boss(s);
    const out = absent(s);
    const at = out >= 3 ? ['奥さん「うちの人、家でも『おれはいないから』と言って、ごはんに出てこないんです」'] : ['奥さん「うちの人、店長じゃなくなったと言って、名刺を裏返しに持ってるんです」'];
    if (b !== 'T') return no(...at, `奥さん「店長は……${b ? NAME[b] : 'いない'}？」`, '店長は名刺をポケットにしまった。');
    if (wordsOf(s, 'T').some((w) => w !== 'tencho')) return no(...at, '奥さん「この紙は」', '店長「いや、これは」', '奥さんは紙のことを聞いて帰った。');
    return ok(...at, '店長「……います」', '奥さん「お弁当。きょうは、2つ」');
  },
};
function falls(who) {
  return no('穴はないことになっているので、だれも教えない。', `${who}がないはずの穴に落ちた。`);
}
function sunday(s) {
  if (has(s, 'inai', 'D')) return no('田所「おーい」', 'だれも返事をしない。', '田所さんは急須を持ったまま帰った。');
  if (has(s, 'wazato', 'D')) return no('田所「きょうは礼を言いに来た」', 'お客が拍手した。「うまい」', 'わざと言っていることになっているので、だれも本気にしない。');
  return ok(...(s.sold.S === 'D' ? ['お金持ちの人の車から、田所さんが下りてきた。'] : []), '田所「いたのか」', '店長「申しわけ……」', '田所「まだ何も言っとらん。これはな、30年前にあんたがえらんでくれた急須だ」', '田所「毎日つかって、とうとう口がとれた。同じのをくれ」', '田所「礼を言いに来るのに、1週間かかった」');
}
/** 店長が、いないことになっていた日の数 */
export const absent = (s) => s.week.filter((d) => d.away).length;
/** 店をあける。{ ok, scenes: [{ k, ok, lines }], next } だめだった人で止まる */
export function open(s) {
  const scenes = [];
  const now = { ...s, gone: [...s.gone], sold: { ...s.sold } };
  for (const k of guests(s)) {
    if (!stays(now, k)) continue;
    const r = RULE[k](now);
    scenes.push({ k, ok: r.ok, lines: r.lines, sold: r.sold });
    if (!r.ok) return { ok: false, scenes, next: null };
    if (r.sold) {
      now.sold[k] = r.sold;
      // 自分を買った人は、そのまま帰る
      if (r.sold !== k) now.gone.push(r.sold);
    }
  }
  const b = boss(s);
  const week = [...s.week, { boss: b, away: has(s, 'inai', 'T'), trick: trick(s), put: { ...s.put } }];
  const next = { day: s.day + 1, put: {}, gone: now.gone, week, sold: now.sold };
  if (next.day < DAYS.length) for (const w of ORDER) if (s.put[w] && present(next).includes(s.put[w]) && !(DAYS[s.day].guests.includes(s.put[w]) && !['D', 'C', 'N'].includes(s.put[w]))) next.put[w] = s.put[w];
  return { ok: true, scenes, next };
}
/** その日の終わり、店をしめたあと */
export function night(s) {
  const away = has(s, 'inai', 'T');
  const who = boss(s) === 'T' ? '店長' : '店長だった人';
  return [
    ['店長は「おつかれさま」と言って帰った。だれも返事をしなかった。'],
    ['新人が店長の弁当を食べた。だれのでもないと思って。', `${who}は、することがなくて新聞を2回読んだ。`],
    ['だれかが穴のまわりをふいていた。写真には、ぞうきんだけが写っている。', `${who}が穴のまわりをふいていた。`],
    ['タイムカードの店長の列に、小さく「います」と書いてある。', `${who}はタイムカードを押して帰った。店長の列に押した。`],
    ['レジのお金は1円もちがわない。だれが数えているのか、だれも知らない。', `${who}がレジを数えた。1円もちがわなかった。`],
    ['かぎをしめたのは、いない店長だった。今週ずっとそうだったらしい。', `${who}がかぎをしめた。ほかにしめ方を知っている人がいない。`],
    ['店長がかぎをしめた。'],
  ][s.day][away ? 0 : 1] ?? '店長がかぎをしめた。';
}
/** 来る人の用事。店をあける前に読める */
export const WANT = {
  D: ['店長を出してくれ。この急須のことだ', '', '', '', '', '', '急須を持って来た。店長は'],
  M: '契約に店長のはんこをください',
  P: '取材です。穴や雨もりは映せません',
  S: '店長のおすすめを。紙が2枚の物はいや',
  C: '金魚、見せて',
  H: '店長と話します。お客3人未満なら閉店',
  Z: '大ぜい来ます。レジに店長を。足もとは見ません',
  B: '店をやめたいけど、きっかけがなくて',
  N: '日曜で閉店ということにします　本部',
  O: 'うちの人をむかえに来ました',
};
const AGAIN = { inai: '「いない」はきのう聞いた。店長は', wazato: 'きょうは拍手はいらない。店長は', urimono: 'もう棚にはすわらん。店長は', D: '自分とはきのう話した。ほかの店長は', A: '穴にはきのう話した。ほかの店長は' };
export const wantOf = (s, k) => (k === 'D' && s.day < 6 && before(s) ? (AGAIN[before(s)] ?? `${NAME[before(s)]}にはきのう話した。ほかの店長は`) : k === 'D' ? WANT.D[s.day] : k === 'N' && s.day === 6 ? 'きょうで閉店ということにします　本部' : WANT[k]);
/** 貼ったときに、すぐ起きること */
export const SAY = {
  inai: {
    T: '店長はいないことになった。本人もだまってうなずいた。', K: '金魚はいないことになった。えさの時間をだれも思い出さない。', A: '穴はないことになった。コーンも片づけられた。',
    D: '田所さんが話しかけても、だれも返事をしない。', W: '雨もりはないことになった。バケツも片づけられた。', N: '閉店の紙をだれも読まない。', C: '男の子がそこにいるのに、だれも気づかない。',
    M: '取引先の人にだれもお茶を出さない。', P: 'カメラが来たのに、だれも髪を直さない。', S: 'お金持ちの人がはじめて列にならんでいる。', H: '本部の人が来たのに、だれも背すじをのばさない。', B: '八百屋さんのあいさつが宙にういた。',
  },
  tencho: {
    T: '店長はもう店長です。紙が1枚むだになった。', K: '金魚が店長になった。社員証の写真は横むき。', A: '穴が店長になった。みんな、のぞいてあいさつする。', D: '田所さんが店長になった。腕ぐみがよくにあう。',
    W: '雨もりが店長になった。ぽつりぽつりと話す。', N: '閉店が店長になった。目つきが本気だ。', C: '男の子が店長になった。「いらっしゃいませー！」', M: '取引先の人が店長になった。よその会社の人なのに。',
    P: 'テレビの人が店長になった。マイクをレジに向けている。', S: 'お金持ちの人が店長になった。すわる所をさがしている。', H: '本部の人が店長になった。急に店の心配をはじめた。', B: '八百屋さんが店長になった。もう大根をならべている。',
  },
  wazato: {
    T: '店長はわざとやっていることになった。何をかはだれも聞けない。', K: '金魚はわざとだまっていることになった。', A: '穴はわざとあけたことになった。作品『穴』。', D: '田所さんはわざとどなっていることになった。もう拍手の用意がある。',
    W: '雨もりはわざとになった。作品『ぽたり』。', N: '閉店はわざと言っていることになった。それは閉店セールだ。', C: '男の子はわざと子どもをしていることになった。', P: 'テレビの人は、何でもわざと映していることになった。',
    S: 'わざとお金持ちのふりをしていることになった。', H: 'わざときびしくしていることになった。本当はやさしいらしい。', B: '八百屋さんはわざとまよっていることになった。',
  },
  urimono: {
    T: '店長に値札がついた。本人がいちばんおどろいている。', K: '金魚に値札がついた。「えさ代は別」', A: '穴に値札がついた。「お持ち帰りできます」', D: '田所さんに値札がついた。「話、長め」', W: '雨もりに値札がついた。産地は屋根。',
    N: '閉店に値札がついた。「1つかぎり」', S: '自分の値段をじっと見ている。', H: '本部の人はすぐ自分を値下げした。', B: '八百屋さん「ねぎよりは高いね」',
  },
  okyaku: {
    T: '店長はお客になった。座ぶとんに、そっとすわった。', K: '金魚はお客になった。お茶が出た。のまない。', A: '穴はお客になった。お茶を出したら、落ちた。', D: '田所さんはもともとお客だ。座ぶとんが2枚になった。',
    W: '雨もりはお客になった。ぽたぽたと店を見てまわっている。', N: '閉店はお客になった。入口でくつをそろえている。', C: '男の子はもともとお客だ。むねをはった。', H: '本部の人「わたしもですか」', B: '八百屋さんはもともとお客だ。もう1回あいさつした。',
  },
};
export const KINDS = ORDER.flatMap((w) => Object.keys(SAY[w]).map((k) => `${w}:${k}`));
/** 子どもに値札はつけない */
export const allowed = (w, k) => !(w === 'urimono' && k === 'C');
/** 記録から。おかしなものは、はじめから */
export function restore(raw) {
  const s = raw;
  if (!s || typeof s !== 'object' || !Number.isInteger(s.day) || s.day < 0 || s.day >= DAYS.length || !Array.isArray(s.gone) || !Array.isArray(s.week) || s.week.length !== s.day || !s.put || typeof s.put !== 'object' || !s.sold || typeof s.sold !== 'object') return null;
  if (s.week.some((d) => !d || typeof d !== 'object' || (d.boss !== null && !NAME[d.boss])) || s.week.some((d) => typeof d.trick === 'undefined') || Object.entries(s.put).some(([w, k]) => !TRUE[w] || !targets(s).includes(k))) return null;
  return s;
}
/** きょうの貼りかたを、ぜんぶためす（紙の枚数の中で） */
export function tryAll(s) {
  const words = ORDER.slice(0, DAYS[s.day].words);
  const out = [];
  let all = 0;
  const go = (i, put) => {
    if (used(s.put, put) > DAYS[s.day].papers) return;
    if (i === words.length) {
      all += 1;
      const r = open({ ...s, put });
      if (r.ok) out.push({ put, next: r.next });
      return;
    }
    go(i + 1, put);
    for (const k of targets(s)) if (allowed(words[i], k)) go(i + 1, { ...put, [words[i]]: k });
  };
  go(0, {});
  return { all, wins: out };
}
