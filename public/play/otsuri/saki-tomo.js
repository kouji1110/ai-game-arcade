// 財布ひとつで年を越す: 送る人が、どこで何回止まったか（globalThis.OtsuriTomo）。
// リンクは #saifu-hitotsu-de=1231 か、うしろに -<所ごとの回数><小銭2けた> が付いたもの。運ぶのは数字だけ。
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
  /** 止まった所で、友だちのことをひとこと */
  const here = (n) => (n ? '友だちもここで' + n + '回止まりました。' : '友だちはここでは止まっていません。');
  /** 帰ってきたあとの、2人の1行 */
  const both = (mine, coins, friend) => '止まったのは、あなた' + total(mine) + '回、友だち' + total(friend.halts) + '回。小銭は、あなた' + coins + '枚、友だち' + friend.coins + '枚。';

  root.OtsuriTomo = { encode, decode, total, story, here, both };
})(typeof window !== 'undefined' ? window : globalThis);
