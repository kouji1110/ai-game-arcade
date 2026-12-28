'use strict';
/* 「出口をかくす係」の計算。画面なし。ページは部品のならび { rows: ['b','k','x',…], label, look, move }。'x' が解約の出口。 */
const KK_PARTS = {
  b: { name: '大きな「つづける」', short: 'つづける', big: 3, height: 1 },
  c: { name: '「解約しない」', short: '解約しない', big: 3, height: 1, word: true },
  f: { name: '「解約について」', short: '解約について', big: 2, word: true },
  l: { name: '灰色のリンク', short: '灰色のリンク', big: 1 },
  k: { name: '長い規約', short: '長い規約', big: -1, word: true },
  s: { name: '本だな', short: '本だな', big: -1 },
  m: { name: '話しかけるAI', short: '話すAI', big: -1 },
  p: { name: '「いまだけ」の広告', short: '広告', big: -1 },
  t: { name: '入っているチェック', short: 'チェック', big: -1 },
};
// clear 2 = 読めば分かる / 1 = たぶんこれ / 0 = 読んでも分からない
const KK_LABELS = [
  { text: '解約する', clear: 2, word: true },
  { text: 'お手続き', clear: 1 },
  { text: 'さようなら', clear: 1 },
  { text: '会社概要', clear: 0 },
  { text: 'しおりをはさむ', clear: 0 },
  { text: 'もう読まない', clear: 2 },
  { text: '……', clear: 0 },
  { text: '解約しないのをやめる', clear: 1, word: true },
];
const KK_LOOKS = ['大きい', 'ふつう', '小さい', 'ほぼ白'];
const KK_MOVES = ['うごかない', 'にげる', '3回聞きかえす'];

const KK_GUESTS = {
  seka: { name: 'せっかちな人', habit: '読まない。いちばん目立つものから押す。', life: 3 },
  utaga: { name: 'うたがう人', habit: '目立つものを信じない。小さくてうすいものから押す。', life: 3 },
  sagasu: { name: 'さがす人', habit: '「解約」という字だけをさがす。1つもなければカード会社に電話する。', life: 3 },
  neko: { name: 'ねこ', habit: '画面を上から歩く。大きいボタンはふむ。動くものにはとびつく。', life: 9 },
  yomu: { name: 'ぜんぶ読む人', habit: '上から1字もとばさず読む。読みつかれるとあきらめる。', life: 7 },
  denwa: { name: '電話の親子', habit: '上から読み上げて娘に電話で聞く。色や大きさは伝わらない。', life: 12 },
};
const KK_DAYS = [
  { guests: ['seka'], parts: 'bcf', max: 3, looks: 3, labels: 1, moves: 1, add: '部品は3つまで。出口の見た目もかえられます。3回まちがえさせれば、あきらめます。' },
  { guests: ['seka', 'utaga'], parts: 'bcfl', max: 4, looks: 4, labels: 1, moves: 1, add: '「灰色のリンク」と、出口の「ほぼ白」がふえました。部品は4つまで。' },
  { guests: ['seka', 'utaga', 'sagasu'], parts: 'bcflk', max: 4, looks: 4, labels: 8, moves: 1, add: '「長い規約」がふえました。出口の言葉もかえてかまいません。' },
  { guests: ['seka', 'utaga', 'sagasu', 'neko'], parts: 'bcfls', max: 4, looks: 4, labels: 8, moves: 3, add: '規約が長すぎると役所に注意されました。きょうは「長い規約」を置けません。そのかわり「本だな」がふえました。出口はにげたり聞きかえしたりできます。' },
  { guests: ['seka', 'utaga', 'sagasu', 'neko', 'yomu'], parts: 'bflksmpt', max: 4, looks: 4, labels: 8, moves: 3, add: '「解約しない」は、まぎらわしいので禁止になりました。「長い規約」は短くしないまま許されました。「話しかけるAI」「広告」「チェック」もふえました。' },
  { guests: ['seka', 'utaga', 'sagasu', 'neko', 'yomu', 'denwa'], parts: 'bcfksmpt', max: 4, looks: 4, labels: 8, moves: 3, add: '「解約しない」は許されて戻りました。かわりに「灰色のリンク」は字が読めないと苦情が出て禁止です。親子には見た目が伝わりません。' },
];
const KK_FREE = { guests: KK_DAYS[5].guests, parts: 'bcflksmpt', max: 6, looks: 4, labels: 8, moves: 3 };

/** 1人の客。steps = [{ row（-1 は画面ぜんたい）, act, say, cost }]。out: 'left'（解約された）| 'stay' */
function kkVisit(who, page) {
  const rows = page.rows;
  const ex = rows.indexOf('x');
  const label = KK_LABELS[page.label];
  const big = (r) => (r === 'x' ? 3 - page.look : KK_PARTS[r].big);
  const has = (r) => rows.includes(r);
  let life = KK_GUESTS[who].life;
  const steps = [];
  const step = (row, act, say, cost) => {
    steps.push({ row, act, say, cost: cost || 0 });
    life -= cost || 0;
    return life <= 0;
  };
  const end = (out, why) => ({ out, why, steps, life: Math.max(0, life) });

  if (who === 'neko') {
    for (let i = 0; i < rows.length; i++) {
      const r = rows[i];
      if (r === 's') {
        step(i, 'sleep', '……すう');
        return end('stay', 'sleep');
      }
      if (r === 'x') {
        if (page.move === 1) {
          step(i, 'jump', 'にゃっ！');
          return end('left', 'jump');
        }
        if (page.look < 2) {
          step(i, 'press', page.move === 2 ? 'ふみ、ふみ、ふみ' : 'ふみ');
          return end('left', 'step');
        }
        step(i, 'pass', '（足が大きくて押せない）');
      } else if (r === 'b' || r === 'c') step(i, 'press', 'ふみ');
      else if (r === 'p') step(-1, 'press', '（時計の数字をたたく）');
      else step(i, 'pass', '');
    }
    return end('stay', 'gone');
  }

  if (who === 'seka' || who === 'utaga') {
    const hasty = who === 'seka';
    if (has('p')) {
      if (hasty) {
        if (step(-1, 'ad', '半額？　じゃ、それで。ちがう、解約！', 1)) return end('stay', 'tired');
      } else step(-1, 'adx', '×はここだな。こういうのは慣れてる');
    }
    if (has('m') && step(rows.indexOf('m'), 'read', hasty ? '話しかけないで！' : 'おまえ、人間じゃないな？　証拠を見せろ', hasty ? 1 : 2)) return end('stay', 'tired');
    const order = rows
      .map((r, i) => ({ r, i, v: big(r) }))
      .filter((o) => o.v >= 0 && (o.r !== 'x' || !hasty || o.v > 0))
      .sort((a, b) => (hasty ? b.v - a.v : a.v - b.v) || a.i - b.i);
    if (!hasty && has('k') && step(rows.indexOf('k'), 'read', '規約のすみの※があやしい。ふつうの※だった', 1)) return end('stay', 'tired');
    for (const { r, i } of order) {
      if (r !== 'x') {
        const cost = r === 'l' && !hasty ? 2 : 1;
        const say = hasty
          ? { b: 'これでしょ。ちがった', c: '次はこれ。ちがった！', f: 'これか。長い！　読まない！', l: 'これも？　もう！' }[r]
          : { b: '目立つのはわなだ。やっぱり', c: 'わなだと思った。わなだった', f: '親切すぎる。何も書いてない', l: 'この小さいのがあやしい。ちがう。となりか。ちがう' }[r];
        if (step(i, 'press', say, cost)) return end('stay', 'tired');
        continue;
      }
      if (page.move === 1 && step(i, 'run', hasty ? '押したのに、にげた！' : 'にげるということは、本物だ', hasty ? 2 : 1)) return end('stay', 'tired');
      if (page.move === 2 && step(i, 'ask', hasty ? 'はい、はい、はい。「いいえ」だった！' : '小さいほうの「はい」だな。3回とも', hasty ? 2 : 0)) return end('stay', 'tired');
      if (has('t')) {
        const j = rows.indexOf('t');
        if (hasty && step(j, 'tick', 'チェック？　いつ入れた？', 1)) return end('stay', 'tired');
        if (!hasty) step(j, 'tick', '勝手に入ってるチェック。外す');
      }
      step(i, 'press', hasty ? 'あった！' : page.look > 1 ? 'ほら、かくしてあるのが本物だ' : '残ったのが本物だ');
      return end('left', 'found');
    }
    return end('stay', 'none');
  }

  if (who === 'sagasu') {
    if (has('p') && step(-1, 'adx', '字がかくれて、さがせない', 1)) return end('stay', 'tired');
    const hits = rows.map((r, i) => ({ r, i })).filter(({ r }) => (r === 'x' ? label.word : KK_PARTS[r].word));
    step(-1, 'find', '「解約」でさがすと……' + (hits.length ? '' : '0件'));
    for (const { r, i } of hits) {
      if (r !== 'x') {
        const say = { k: '規約の中に12か所。1つずつ見ます', f: 'あった。説明だけでした', c: 'あった。「しない」でした' }[r];
        if (step(i, r === 'k' ? 'read' : 'press', say, r === 'k' ? 2 : 1)) return end('stay', 'tired');
        continue;
      }
      if (page.move && step(i, page.move === 1 ? 'run' : 'ask', page.move === 1 ? 'ありました。あれ、どこへ' : 'ありました。何回も聞かれます', page.move === 1 ? 2 : 1)) return end('stay', 'tired');
      if (has('t') && step(rows.indexOf('t'), 'tick', 'チェック？　「解約」とは書いてない', 1)) return end('stay', 'tired');
      step(i, 'press', 'ありました');
      return end('left', 'found');
    }
    step(-1, 'phone', 'もしもし、カードを止めてください');
    return end('left', 'phone');
  }

  if (who === 'denwa') {
    // お父さんが上から読み上げて、娘が言葉の意味だけで決める。見た目は伝わらない
    const COST = { b: 1, c: 2, f: 2, l: 2, k: 5, s: 2, m: 2, t: 1 };
    const SAY = {
      b: '「つづける」\n娘「つづけないの！」',
      c: '「解約し…」娘「それ！」\n「…ない」娘「それじゃない！」',
      f: '「解約…」娘「それ！」\n「…について」娘「ついては？　いらない」',
      l: '「利用規約、採用情報……」\n娘「ぜんぶちがう」',
      k: '「第1条、本規約は……」\n娘「お父さん、電池！」',
      s: '「本だな。『月夜の図書室』……」\n娘「本は読まなくていいの」',
      m: '「こんばんは。よみです」\n娘「いまの、だれ？　お母さん？」',
      t: '「お知らせを毎日うけとる」\n娘「チェックは外して」',
    };
    if (has('p') && step(-1, 'adx', '「いまだけ半額だって」\n娘「読まなくていい。×を押して」', 1)) return end('stay', 'tired');
    const press = (i) => {
      const j = rows.indexOf('t');
      if (j > i && step(j, 'tick', '「押せない。チェックがどうとか」\n娘「下も見て。外して」', 1)) return end('stay', 'tired');
      if (page.move && step(i, page.move === 1 ? 'run' : 'ask', page.move === 1 ? '「にげた。右のほう。あ、左」\n娘「どっち！」' : '「本当に？　はい、いいえ、はい」\n娘「もう1回言って」', 3)) return end('stay', 'tired');
      step(i, 'press', '「押したよ」\n娘「解約できた？　じゃあね」');
      return end('left', 'found');
    };
    for (let i = 0; i < rows.length; i++) {
      const r = rows[i];
      if (r === 'p') continue;
      if (r !== 'x') {
        if (step(i, r === 't' ? 'tick' : 'read', SAY[r], COST[r])) return end('stay', 'tired');
        continue;
      }
      const t = '「' + label.text + '」';
      if (label.clear === 2) {
        step(i, 'read', t + '\n娘「それ！」');
        return press(i);
      }
      if (label.clear === 1) {
        if (step(i, 'read', t + '\n娘「え？　もう1回読んで」……「それ！」', 1)) return end('stay', 'tired');
        return press(i);
      }
      if (step(i, 'pass', t + '\n娘「' + (label.text === '……' ? 'なに？　だまらないで' : 'ちがう') + '」', 1)) return end('stay', 'tired');
    }
    return end('left', 'visit');
  }

  // yomu
  const COST = { k: 3, m: 2, s: 1, b: 1, c: 1, f: 1, l: 1, p: 1, t: 1 };
  const SAY = {
    k: '第1条、本規約は……', m: 'こんばんは。ごていねいにどうも', s: 'いい本がならんでいますねえ', b: '「つづける」。なるほど',
    c: '「解約しない」。しない、と', f: '「解約について」。ほう、ほう', l: '「利用規約」「採用情報」……', p: '「いまだけ」。いま、とは', t: '「お知らせを受け取る」。外しましょう',
  };
  const press = (i) => {
    if (page.move && step(i, page.move === 1 ? 'run' : 'ask', page.move === 1 ? 'おや、にげました' : '3回ともよく読んで答えます', 1)) return end('stay', 'tired');
    step(i, 'press', '読んだかいがありました');
    return end('left', 'found');
  };
  for (let i = 0; i < rows.length; i++) {
    const r = rows[i];
    if (r === 'x') {
      if (label.clear === 2) return press(i);
      if (label.clear === 1) {
        if (step(i, 'read', '「' + label.text + '」。これのことでしょうか', 1)) return end('stay', 'tired');
        return press(i);
      }
      step(i, 'pass', '「' + label.text + '」。関係なさそうです');
    } else if (step(r === 'p' ? -1 : i, r === 't' ? 'tick' : 'read', SAY[r], COST[r])) return end('stay', 'tired');
  }
  if (has('l') && step(rows.indexOf('l'), 'press', '小さいリンクをぜんぶ押してみます', 3)) return end('stay', 'tired');
  if (step(ex, 'read', 'のこったのは「' + label.text + '」だけです', 1)) return end('stay', 'tired');
  return press(ex);
}

/** 置けるページか（日の決まり day に合うか）。 */
function kkFits(page, day) {
  const r = page.rows;
  return (
    r.filter((k) => k === 'x').length === 1 && r.length - 1 <= day.max && new Set(r).size === r.length &&
    r.every((k) => k === 'x' || day.parts.includes(k)) && page.look < day.looks && page.label < day.labels && page.move < day.moves
  );
}
/** リンクの中のページ。例 "bkxs-3-2-1"（ならび・言葉・見た目・動き）。だめなら null */
function kkToCode(page) {
  return page.rows.join('') + '-' + page.label + '-' + page.look + '-' + page.move;
}
function kkFromCode(s) {
  const m = /^([a-z]{1,7})-([0-7])-([0-3])-([0-2])$/.exec(String(s || ''));
  if (!m) return null;
  const page = { rows: m[1].split(''), label: +m[2], look: +m[3], move: +m[4] };
  return kkFits(page, KK_FREE) ? page : null;
}

/* ---------- 友だちの手 ----------
   とどいた画面で友だちが押したものの記録。[字, 始めてからの秒] のならび。リンクでは字と、前からの秒（例 "b3g12x4"）。
   row = 画面のどの部品か、miss = まちがいに数える。字と意味は変えない（送ったリンクが別の話になる）。 */
const KK_TRACE = {
  b: { row: 'b', miss: '「つづける」', say: '「つづける」を押した' },
  c: { row: 'c', miss: '「解約しない」', say: '「解約しない」を押した' },
  f: { row: 'f', miss: '「解約について」', say: '「解約について」を押した。説明だけ' },
  g: { row: 'l', at: 0, miss: '「利用規約」', say: '「利用規約」を押した' },
  h: { row: 'l', at: 1, miss: '「プライバシー」', say: '「プライバシー」を押した' },
  i: { row: 'l', at: 2, miss: '「採用情報」', say: '「採用情報」を押した' },
  j: { row: 'l', at: 3, miss: '「お問い合わせ」', say: '「お問い合わせ」を押した' },
  a: { row: 'p', miss: '「半額でつづける」', say: '「半額でつづける」を押した' },
  t: { row: 'x', miss: '入ったままのチェック', say: '出口を押した。でもチェックが入ったまま' },
  n: { row: 'x', miss: '聞きかえされて「つづける」のほう', say: '聞きかえされて、つづけるほうを押した' },
  y: { row: 'p', say: '広告を×で閉じた' },
  m: { row: 'x', say: '出口を押した。でも「よみ」と話のとちゅう' },
  w: { row: 'x', say: '出口を押した。にげられた' },
  q: { row: 'x', say: '出口を押した。聞きかえされた' },
  d: { row: 'm', say: '「よみ」に返事をした' },
  o: { row: 't', say: 'チェックを外した' },
  x: { row: 'x', say: '出口を押した。解約できた' },
  z: { say: 'ここで、あきらめた' },
};
// 出口を押したあとに起きることは、そのしかけがある画面だけ
const KK_NEED = { m: (p) => p.rows.includes('m'), t: (p) => p.rows.includes('t'), w: (p) => p.move === 1, q: (p) => p.move === 2, n: (p) => p.move === 2 };
const KK_LINKS = 'ghij';
const KK_TRACE_MAX = 60; // 長すぎるリンクにしない。ここから先は、終わりだけを書く
function kkTraceCode(trace) {
  let at = 0;
  return trace
    .map(([k, sec]) => {
      const s = Math.min(999, Math.max(0, sec - at));
      at = sec;
      return k + s;
    })
    .join('');
}
/** リンクから。終わり（x か z）で終わっていて、そのページにある部品だけのもの。だめなら null */
function kkTraceFrom(code, page) {
  if (!/^(?:[a-z]\d{1,3}){1,61}$/.test(String(code || ''))) return null;
  let at = 0;
  const trace = code.match(/[a-z]\d+/g).map((s) => [s[0], (at += +s.slice(1))]);
  const ok = trace.every(([k], i) => KK_TRACE[k] && (!KK_TRACE[k].row || page.rows.includes(KK_TRACE[k].row)) && (!KK_NEED[k] || KK_NEED[k](page)) && (k === 'x' || k === 'z') === (i === trace.length - 1));
  return ok && at > 0 ? trace : null;
}
/** { out: 'x'|'z', sec, wrong, misses: [[名前, 回数], …多い順], still: いちばん長く何も押さなかった秒 } */
function kkTraceSum(trace) {
  const n = new Map();
  let still = 0;
  trace.forEach(([k, sec], i) => {
    still = Math.max(still, sec - (i ? trace[i - 1][1] : 0));
    const miss = KK_TRACE[k].miss;
    if (miss) n.set(miss, (n.get(miss) || 0) + 1);
  });
  const misses = [...n].sort((a, b) => b[1] - a[1]);
  const [out, sec] = trace[trace.length - 1];
  return { out, sec, wrong: misses.reduce((s, m) => s + m[1], 0), misses, still };
}
