// 財布ひとつで年を越す: 送る人が、どこで何回止まったか（globalThis.OtsuriTomo）。
// リンクは #saifu-hitotsu-de=1231 か、うしろに -<所ごとの回数><小銭2けた> が付いたもの。
// 友だちから来た日を帰った人が送ると、その友だちのぶんがもう1つ続く（多くて2人ぶん）。運ぶのは数字だけ。
// 所の順は、その日のメモの順。1231 だけの古いリンクも、そのまま開く。
(function (root) {
  'use strict';
  const MOST = 9; // 1つの所の回数は1けた

  const encode = (halts, coins) => halts.map((n) => Math.min(MOST, n)).join('') + String(Math.min(99, coins)).padStart(2, '0');
  /** stops: その日の所の数。読めなければ null */
  function decode(text, stops) {
    if (!new RegExp('^\\d{' + (stops + 2) + '}$').test(text || '')) return null;
    return { halts: [...text.slice(0, stops)].map(Number), coins: Number(text.slice(stops)) };
  }
  const total = (halts) => halts.reduce((a, b) => a + b, 0);

  /** 「神社の前で3回、バスの前で1回止まって」。多い順に2つまで */
  function story(halts, names) {
    const top = halts.map((n, k) => [n, k]).filter(([n]) => n).sort((a, b) => b[0] - a[0] || a[1] - b[1]);
    if (!top.length) return '1回も止まらずに';
    return top.slice(0, 2).map(([n, k]) => names[k] + 'の前で' + n + '回').join('、') + '止まって';
  }
  /** いちばん多くて2人。はじめが送ってくれた人、つぎがその友だち。1人めが読めなければ、だれもいない */
  function friends(marks, stops) {
    const all = marks.slice(0, 2).map((m) => decode(m, stops));
    const gap = all.indexOf(null);
    return gap < 0 ? all : all.slice(0, gap);
  }
  /** 止まった所で、友だちのことをひとこと。ns は1人か2人の回数 */
  function here(ns) {
    const [n, m] = ns;
    if (ns.length < 2) return n ? '友だちもここで' + n + '回止まりました。' : '友だちはここでは止まっていません。';
    if (!n && !m) return '友だちは2人とも、ここでは止まっていません。';
    if (n && m) return '友だちもここで、' + n + '回と' + m + '回止まりました。';
    return (n ? '送ってくれた人' : 'その友だち') + 'もここで' + (n || m) + '回止まりました。';
  }
  /** 帰ってきたあとの1行。them は1人か2人 */
  function both(mine, coins, them) {
    const names = them.length > 1 ? ['あなた', '送ってくれた人', 'その友だち'] : ['あなた', '友だち'];
    const list = (all, unit) => all.map((n, k) => names[k] + n + unit).join('、');
    return '止まったのは、' + list([total(mine), ...them.map((f) => total(f.halts))], '回') + '。小銭は、' + list([coins, ...them.map((f) => f.coins)], '枚') + '。';
  }

  root.OtsuriTomo = { encode, decode, friends, total, story, here, both };
})(typeof window !== 'undefined' ? window : globalThis);
