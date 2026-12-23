// おつりぴったり: お金の部品と、飛ぶ動き。
(function (root) {
  'use strict';
  const L = root.OtsuriLogic;
  const D = L.DENOMS;
  const FC = L.FIRST_COIN;
  // 山を積むときの、1枚ぶんの高さ（rem）。style.css の大きさと合わせる
  const HEIGHT = { 10000: 4.1, 5000: 3.8, 1000: 3.5, 500: 4.7, 100: 4.2, 50: 3.8, 10: 4.2, 5: 3.8, 1: 3.4 };
  const reduce = root.matchMedia ? root.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };

  function yen(n) {
    return n.toLocaleString('ja-JP');
  }
  function name(i) {
    return i < FC ? yen(D[i]) + '円札' : D[i] + '円玉';
  }
  function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  }

  // お金1枚
  function piece(i) {
    const d = D[i];
    const e = el('span', i < FC ? 'pc bill b' + d : 'pc coin c' + d + (d === 5 || d === 50 ? ' hole' : ''));
    e.appendChild(el('b', '', i < FC ? yen(d) : String(d)));
    e.dataset.i = String(i);
    return e;
  }

  /**
   * くぼみに1字ずつ、硬貨の字を置く（ポスターの題と同じ）。
   * fit = 0 なら、くぼみにぴったり。1 は少し小さく、2 はずっと小さいので、くぼみの中でずれている。
   */
  const METAL = ['ag', 'cu', 'ag', 'au', 'cu'];
  function stamped(text, fit) {
    const box = el('span', 'stamped f' + (fit || 0));
    [...text].forEach((ch, k) => {
      const w = el('span', 'well');
      w.style.setProperty('--k', String(k));
      const c = el('span', 'medal ' + METAL[k % 5]);
      c.appendChild(el('b', '', ch));
      w.appendChild(c);
      box.appendChild(w);
    });
    return box;
  }

  // 財布の山（ボタン）を作る。中身は fillPile で入れる
  function pile(i) {
    const b = el('button', 'pile');
    b.type = 'button';
    b.dataset.i = String(i);
    const stack = el('span', 'stack');
    stack.style.setProperty('--s0', HEIGHT[D[i]] + 'rem');
    b.appendChild(stack);
    b.appendChild(el('span', 'n'));
    return b;
  }
  function fillPile(b, count) {
    const i = Number(b.dataset.i);
    const stack = b.firstChild;
    stack.textContent = '';
    stack.style.setProperty('--n', String(Math.max(count, 1)));
    if (count <= 0) {
      stack.appendChild(el('span', 'slotmark', i < FC ? yen(D[i]) : String(D[i])));
    }
    for (let k = 0; k < count; k++) {
      const p = piece(i);
      p.style.setProperty('--k', String(k));
      stack.appendChild(p);
    }
    b.lastChild.textContent = '×' + count;
    b.classList.toggle('empty', count <= 0);
    b.setAttribute('aria-disabled', count <= 0 ? 'true' : 'false');
    b.setAttribute('aria-label', count > 0 ? name(i) + ' ' + count + '枚。押すとトレーにのせる' : name(i) + ' なし');
  }
  // 山のいちばん手前の1枚
  function front(b) {
    return b.querySelector('.stack .pc');
  }

  // from（画面上の四角）から to へ、1枚飛ばす。
  // to が要素なら、もう置いてあるその要素へ（着くまで要素は見えない）。to が四角なら、そこへ飛んで消える。
  function fly(i, from, to, opt) {
    const o = opt || {};
    const isEl = to && to.nodeType === 1;
    if (reduce.matches || !from || !to || (isEl && !to.isConnected)) return Promise.resolve();
    const g = piece(i);
    g.classList.add('ghost');
    document.body.appendChild(g);
    let r = to;
    if (isEl) {
      r = to.getBoundingClientRect();
      g.style.setProperty(i < FC ? '--w' : '--s', r.width + 'px');
      to.style.visibility = 'hidden';
    }
    const own = g.getBoundingClientRect();
    const cx = r.left + r.width / 2;
    const cy = r.top + r.height / 2;
    g.style.left = cx - own.width / 2 + 'px';
    g.style.top = cy - own.height / 2 + 'px';
    const dx = from.left + from.width / 2 - cx;
    const dy = from.top + from.height / 2 - cy;
    const sc = o.fromScale || Math.max(0.3, Math.min(2, from.width / (own.width || 1)));
    const frames = [
      { transform: 'translate(' + dx + 'px,' + dy + 'px) scale(' + sc + ')', opacity: o.fadeIn ? 0 : 1 },
      { opacity: 1, offset: 0.3 },
      { transform: 'translate(0,0) scale(1)', opacity: 1 },
    ];
    let done;
    try {
      done = g.animate(frames, { duration: o.duration || 220, delay: o.delay || 0, easing: 'cubic-bezier(.2,.75,.25,1)', fill: 'backwards' }).finished;
    } catch (e) {
      done = Promise.resolve();
    }
    return done
      .catch(() => {})
      .then(() => {
        g.remove();
        if (isEl) to.style.visibility = '';
      });
  }

  // 要素を to（四角）へ飛ばして消す（トレーのお金がレジへ行くとき）
  function flyAway(node, to, opt) {
    const o = opt || {};
    if (reduce.matches || !node || !node.isConnected) return Promise.resolve();
    const r = node.getBoundingClientRect();
    const dx = to.left + to.width / 2 - (r.left + r.width / 2);
    const dy = to.top + to.height / 2 - (r.top + r.height / 2);
    try {
      const a = node.animate(
        [
          { transform: 'translate(0,0) scale(1)', opacity: 1 },
          { opacity: 1, offset: 0.7 },
          { transform: 'translate(' + dx + 'px,' + dy + 'px) scale(.5)', opacity: 0 },
        ],
        { duration: o.duration || 260, delay: o.delay || 0, easing: 'cubic-bezier(.5,0,.8,.4)', fill: 'forwards' }
      );
      return a.finished.catch(() => {});
    } catch (e) {
      return Promise.resolve();
    }
  }

  // CSS の動き（shake / pop / bump / rise）をもう一度かける
  function restart(node, cls) {
    if (!node) return;
    node.classList.remove(cls);
    void node.offsetWidth;
    node.classList.add(cls);
  }

  function wait(ms) {
    return new Promise((res) => setTimeout(res, reduce.matches ? Math.min(ms, 60) : ms));
  }

  root.OtsuriView = { yen, name, el, piece, stamped, pile, fillPile, front, fly, flyAway, restart, wait, reduced: () => reduce.matches };
})(window);
