// おつりぴったり: 説明を読むかわりに、同じ買い物を2回して、財布の小銭が増える払い方と減る払い方を見くらべる。
// 60円を 100円玉だけで払うと、おつりは10円玉4枚。10円玉も出すと、おつりは50円玉1枚。
// 時間・点数・記録には数えない。1回だけ（otsuri:rules）。
(function (root) {
  'use strict';
  const L = root.OtsuriLogic;
  const V = root.OtsuriView;
  const Hand = root.FirstHand;
  const $ = (id) => document.getElementById(id);
  const D = L.DENOMS;
  const C100 = D.indexOf(100);
  const C10 = D.indexOf(10);

  const wallet = D.map((d) => (d === 100 || d === 10 ? 1 : 0));
  const PUZZLE = { price: 60, wallet, tray: 3, best: 1, answer: wallet.slice() };
  // 見くらべる2つの払い方
  const PLAIN = D.map((d) => (d === 100 ? 1 : 0));

  let tries = 0;
  let line = '';

  function start() {
    tries = 0;
    line = '';
  }

  /** 払う前: いま要る1つだけを、手で指す。 */
  function step(st) {
    if (st.phase !== 'pick') return Hand.hide();
    const sum = L.total(st.pay);
    const pile = (i) => document.querySelector('.pile[data-i="' + i + '"] .stack .pc');
    const at = (i, text) => {
      line = text;
      Hand.show({ key: i, text, at: () => pile(i) });
    };
    if (tries > 0 && st.shown[C10] > 0) return at(C10, 'こんどは、10円玉も出す');
    if (st.shown[C100] > 0) return at(C100, st.pay[C10] ? '100円玉も出す' : '100円玉で払ってみる');
    const change = sum - PUZZLE.price;
    line = 'おつりは ' + change + '円';
    Hand.show({ key: 'pay', text: line, x: 0.74, at: () => $('b-pay') });
  }

  function coins(counts, cls) {
    const box = V.el('span', 'cset' + (cls ? ' ' + cls : ''));
    counts.forEach((c, i) => {
      for (let k = 0; k < c; k++) box.appendChild(V.piece(i));
    });
    return box;
  }
  // 1列: 出したお金 → 財布に残った小銭
  function row(pay, good) {
    const e = L.evaluate(PUZZLE, pay);
    const r = V.el('div', 'crow' + (good ? ' good' : ''));
    r.appendChild(coins(pay, 'out'));
    r.appendChild(V.el('span', 'arr', '→'));
    r.appendChild(coins(e.after));
    const n = V.el('b', 'cn', String(e.coinsLeft));
    n.appendChild(V.el('i', '', '枚'));
    r.appendChild(n);
    return r;
  }
  function caption() {
    const cap = V.el('div', 'crow cap');
    cap.appendChild(V.el('span', 'cset out', '出した'));
    cap.appendChild(V.el('span', 'arr'));
    cap.appendChild(V.el('span', 'cset', '財布の小銭'));
    return cap;
  }
  /** 遊び方の中の、60円の見本。 */
  function example(box) {
    box.textContent = '';
    box.append(V.el('p', '', '60円を払うとき'), caption(), row(PLAIN, false), row(PUZZLE.answer, true));
  }
  /** 払ったあと: 出したお金と、財布に残った小銭を、並べて見せる。返すのは { good, say } */
  function result(e, box) {
    tries++;
    line = '';
    Hand.hide();
    const good = e.coinsLeft <= PUZZLE.best;
    const before = L.coinCount(PUZZLE.wallet);
    box.textContent = '';
    box.className = 'verdict compare ' + (good ? 'g0' : 'calm');
    const head = V.el('div', 'vhead');
    head.appendChild(V.el('strong', '', good ? '小銭がへった！' : '小銭がふえた'));
    head.appendChild(V.el('span', 'cmove', before + '枚 → ' + e.coinsLeft + '枚'));
    box.appendChild(head);
    box.appendChild(caption());
    box.appendChild(row(PLAIN, false));
    if (good) {
      box.appendChild(row(PUZZLE.answer, true));
      box.appendChild(V.el('p', 'goal', '小銭がいちばん減る払い方をさがす'));
    }
    return {
      good,
      say: good
        ? '小銭がへった。2枚が1枚に。100円玉だけだと、10円玉ばかり5枚になる。このように、財布の小銭がいちばん少なくなる払い方をさがします'
        : '小銭がふえた。2枚が5枚に。おつりは10円玉4枚だった。もう一度、こんどは10円玉も出してみる',
    };
  }

  root.OtsuriFirst = { PUZZLE, example, start, step, result, line: () => line, hide: () => Hand.hide() };
})(window);
