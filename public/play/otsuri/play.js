// おつりぴったり: 1問を遊ぶところ（のせる・戻す・払う・おつりが返る・採点を見せる）。
// どの問題を出すか、記録をどう残すかは main.js が決める（hooks で呼び合う）。
(function (root) {
  'use strict';
  const L = root.OtsuriLogic;
  const V = root.OtsuriView;
  const Snd = root.OtsuriSound;
  const First = root.OtsuriFirst; // はじめての1問（2回払って見くらべる）
  const D = L.DENOMS;
  const N = D.length;
  const FC = L.FIRST_COIN;
  const $ = (id) => document.getElementById(id);
  const yen = V.yen;
  const MARK = ['◎', '○', '△'];

  const st = {
    puzzle: null,
    pay: new Array(N).fill(0),
    order: [], // トレーにのせた順（DENOMS の番号）
    shown: new Array(N).fill(0), // 財布に見えている枚数
    phase: 'idle', // pick | reveal | verdict
    retry: false,
    lesson: false,
    hintStep: 0,
    token: 0,
    cursor: -1,
    result: null,
  };
  const piles = [];
  let hooks = {};
  let toastTimer = 0;

  function init(h) {
    hooks = h;
    for (let i = 0; i < N; i++) {
      const b = V.pile(i);
      b.addEventListener('click', () => add(i));
      (i < FC ? $('bills') : $('coins')).appendChild(b);
      piles.push(b);
    }
    $('b-undo').addEventListener('click', undo);
    $('b-clear').addEventListener('click', clear);
    $('b-pay').addEventListener('click', pay);
    $('b-hint').addEventListener('click', hint);
    $('b-retry').addEventListener('click', retry);
    $('b-answer').addEventListener('click', showAnswer);
    $('b-next').addEventListener('click', next);
  }

  // はじめての1問では、いま手で指していることも言う
  function say(words) {
    const text = words + (st.lesson && First.line() ? '。' + First.line() : '');
    const live = $('live');
    live.textContent = '';
    setTimeout(() => (live.textContent = text), 30);
  }
  function toast(text, kind, ms) {
    const t = $('toast');
    t.textContent = text;
    t.className = 'toast on' + (kind ? ' ' + kind : '');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => (t.className = 'toast'), ms || 1900);
  }
  function hideToast() {
    clearTimeout(toastTimer);
    $('toast').className = 'toast';
  }
  // できないことをしたとき: 揺らす・音・短い文
  function nope(node, text) {
    V.restart(node, 'shake');
    Snd.nope();
    toast(text, 'ng');
    say(text);
  }

  // ---- 問題を出す ----
  function load(puzzle, opt) {
    const o = opt || {};
    st.puzzle = puzzle;
    st.retry = !!o.retry;
    st.lesson = !!o.lesson;
    st.pay.fill(0);
    st.order = [];
    st.shown = puzzle.wallet.slice();
    st.phase = 'pick';
    if (!o.retry) st.hintStep = 0;
    st.token++;
    st.result = null;
    st.cursor = -1;
    $('s-play').classList.remove('busy');
    $('s-play').classList.toggle('lesson', st.lesson);
    hideToast();
    $('s-play').classList.remove('missed');
    $('price').innerHTML = yen(puzzle.price) + '<i>円</i>';
    $('reg').classList.toggle('wide', puzzle.price >= 1000);
    $('tray-max').textContent = String(puzzle.tray);
    $('verdict').hidden = true;
    $('compare').hidden = true;
    $('b-retry').classList.remove('primary');
    $('b-retry').classList.add('quiet');
    $('b-next').hidden = false;
    $('traybox').hidden = false;
    $('actions').hidden = false;
    $('after').hidden = true;
    $('count').classList.remove('done');
    for (let i = 0; i < N; i++) V.fillPile(piles[i], st.shown[i]);
    renderTray();
    renderRead();
    renderCount();
    renderHint();
    hooks.bar();
    if (o.tip) toast(o.tip, '', 3200);
    point();
    say('お会計 ' + yen(puzzle.price) + '円。トレーにのるのは' + puzzle.tray + '枚まで。財布の小銭は' + L.coinCount(puzzle.wallet) + '枚');
  }

  function point() {
    if (st.lesson) First.step(st);
    else First.hide();
  }

  function slotButton(idx) {
    const i = st.order[idx];
    const b = V.el('button', 'slot');
    b.type = 'button';
    b.setAttribute('aria-label', 'トレーの' + V.name(i) + '。押すと財布に戻す');
    b.appendChild(V.piece(i));
    b.addEventListener('click', () => removeAt(Array.prototype.indexOf.call($('tray').querySelectorAll('.slot'), b)));
    return b;
  }
  let laid = false; // 1度のせた人には、のせ方をもう言わない
  function renderTray() {
    const tray = $('tray');
    const k = st.puzzle.tray;
    tray.textContent = '';
    const cols = k <= 5 ? k : Math.ceil(k / 2);
    tray.style.maxWidth = cols * 5.6 + 'rem';
    tray.style.margin = '0 auto';
    tray.style.width = '100%';
    for (let n = 0; n < k; n++) {
      tray.appendChild(n < st.order.length ? slotButton(n) : V.el('span', 'slot empty'));
    }
    if (!st.order.length && st.phase === 'pick' && !laid) {
      const tip = V.el('span', 'tip');
      tip.appendChild(V.el('span', '', '財布のお金を押して、ここにのせる'));
      tray.appendChild(tip);
    }
    $('tray-used').textContent = String(st.order.length);
  }
  function renderRead() {
    const p = st.puzzle;
    const sum = L.total(st.pay);
    $('r-sum').innerHTML = yen(sum) + '<i>円</i>';
    const row = $('r-row');
    if (sum < p.price) {
      row.className = 'short';
      $('r-lab').textContent = 'たりない';
      $('r-val').innerHTML = yen(p.price - sum) + '<i>円</i>';
    } else {
      row.className = '';
      $('r-lab').textContent = 'おつり';
      $('r-val').innerHTML = sum === p.price ? 'なし' : yen(sum - p.price) + '<i>円</i>';
    }
    const off = sum < p.price;
    $('b-pay').classList.toggle('off', off);
    $('b-pay').classList.toggle('primary', !off);
  }
  function renderCount(bump) {
    $('coin-count').textContent = String(L.coinCount(st.shown));
    if (bump) V.restart($('coin-count'), 'bump');
  }
  function renderHint() {
    const line = $('hintline');
    const p = st.puzzle;
    if (st.hintStep <= 0) {
      line.hidden = true;
      return;
    }
    const change = L.evaluate(p, p.answer).change;
    line.hidden = false;
    line.textContent = 'めざせ 小銭' + p.best + '枚' + (st.hintStep >= 2 ? '・おつり' + (change ? yen(change) + '円' : 'なし') : '');
  }

  // ---- のせる・戻す ----
  function add(i) {
    if (st.phase !== 'pick') return;
    const pileEl = piles[i];
    if (st.shown[i] <= 0) return nope(pileEl, V.name(i) + 'は、もうありません');
    if (st.order.length >= st.puzzle.tray) return nope($('traybox'), 'トレーにのるのは ' + st.puzzle.tray + '枚まで');
    const from = V.front(pileEl).getBoundingClientRect();
    laid = true;
    st.pay[i]++;
    st.shown[i]--;
    st.order.push(i);
    V.fillPile(pileEl, st.shown[i]);
    // トレーは、のせた1か所だけ入れかえる（飛んでいる途中のほかのお金に触らない）
    const tray = $('tray');
    const tip = tray.querySelector('.tip');
    if (tip) tip.remove();
    const slots = tray.querySelectorAll('.slot');
    const b = slotButton(st.order.length - 1);
    tray.replaceChild(b, slots[st.order.length - 1]);
    $('tray-used').textContent = String(st.order.length);
    V.fly(i, from, b.firstChild, { duration: 200 });
    hideToast();
    Snd.put(D[i]);
    renderRead();
    renderCount();
    point();
    const sum = L.total(st.pay);
    say(V.name(i) + 'をのせた。出したお金 ' + yen(sum) + '円。' + (sum < st.puzzle.price ? 'あと' + yen(st.puzzle.price - sum) + '円' : 'おつり ' + yen(sum - st.puzzle.price) + '円'));
  }
  function removeAt(idx) {
    if (st.phase !== 'pick' || idx < 0 || idx >= st.order.length) return;
    const i = st.order[idx];
    const node = $('tray').querySelectorAll('.slot')[idx];
    const from = node.firstChild.getBoundingClientRect();
    st.order.splice(idx, 1);
    st.pay[i]--;
    st.shown[i]++;
    V.fillPile(piles[i], st.shown[i]);
    renderTray();
    V.fly(i, from, V.front(piles[i]), { duration: 200 });
    hideToast();
    Snd.back();
    renderRead();
    renderCount();
    point();
    say(V.name(i) + 'を財布に戻した。出したお金 ' + yen(L.total(st.pay)) + '円');
  }
  function undo() {
    if (st.phase !== 'pick') return;
    if (!st.order.length) return nope($('b-undo'), 'トレーはからです');
    removeAt(st.order.length - 1);
  }
  function clear() {
    if (st.phase !== 'pick') return;
    if (!st.order.length) return nope($('b-clear'), 'トレーはからです');
    const slots = $('tray').querySelectorAll('.slot');
    const from = {};
    st.order.forEach((i, idx) => {
      if (!from[i]) from[i] = slots[idx].firstChild.getBoundingClientRect();
    });
    st.order = [];
    st.pay.fill(0);
    st.shown = st.puzzle.wallet.slice();
    for (let i = 0; i < N; i++) V.fillPile(piles[i], st.shown[i]);
    renderTray();
    Object.keys(from).forEach((key) => V.fly(Number(key), from[key], V.front(piles[key]), { duration: 220 }));
    hideToast();
    Snd.back();
    renderRead();
    renderCount();
    point();
    say('ぜんぶ財布に戻した');
  }

  // ---- 払う ----
  function pay() {
    if (st.phase !== 'pick') return;
    if (!st.order.length) return nope($('b-pay'), '財布のお金をトレーにのせてください');
    const e = L.evaluate(st.puzzle, st.pay);
    if (!e.valid) {
      V.restart($('r-row'), 'shake');
      $('r-row').classList.add('flash');
      setTimeout(() => $('r-row').classList.remove('flash'), 900);
      return nope($('b-pay'), 'あと ' + yen(e.short) + '円 たりません');
    }
    reveal(e);
  }

  async function reveal(e) {
    const token = ++st.token;
    st.phase = 'reveal';
    point();
    $('s-play').classList.add('busy');
    hideToast();
    hooks.paid();
    Snd.pay();
    // 1. トレーのお金がレジへ
    const reg = $('price').getBoundingClientRect();
    const nodes = Array.prototype.map.call($('tray').querySelectorAll('.slot .pc'), (n) => n);
    await Promise.all(nodes.map((n, k) => V.flyAway(n, reg, { delay: k * 30 })));
    if (token !== st.token) return;
    st.order = [];
    renderTray();
    // 2. おつりの額
    $('r-row').className = 'got';
    V.restart($('r-val'), 'bump');
    await V.wait(e.change ? 320 : 420);
    if (token !== st.token) return;
    // 3. おつりが1枚ずつ財布へ飛んでくる（大きいお金から）
    const list = [];
    e.changeCounts.forEach((c, i) => {
      for (let k = 0; k < c; k++) list.push(i);
    });
    const from = $('r-val').getBoundingClientRect();
    const gap = Math.min(170, 1100 / Math.max(list.length, 1));
    const flights = [];
    for (const i of list) {
      const pileEl = piles[i];
      const mark = V.front(pileEl) || pileEl.querySelector('.slotmark');
      flights.push(
        V.fly(i, from, mark.getBoundingClientRect(), { duration: 360, fromScale: 0.4, fadeIn: true }).then(() => {
          if (token !== st.token) return;
          st.shown[i]++;
          V.fillPile(pileEl, st.shown[i]);
          V.restart(V.front(pileEl), 'pop');
          Snd.change(D[i]);
          if (i >= FC) renderCount(true);
        })
      );
      await V.wait(gap);
      if (token !== st.token) return;
    }
    await Promise.all(flights);
    if (token !== st.token) return;
    await V.wait(260);
    if (token !== st.token) return;
    verdict(e);
  }

  // ---- 採点を見せる ----
  function verdict(e) {
    if (st.lesson) return compared(e);
    const p = st.puzzle;
    const g = L.grade(e.coinsLeft, p.best);
    st.phase = 'verdict';
    $('s-play').classList.remove('busy');
    st.result = { e, g };
    const before = L.coinCount(p.wallet);
    const info = hooks.graded(g, e, st.retry) || {};
    const box = $('verdict');
    box.className = 'verdict g' + g;
    $('s-play').classList.toggle('missed', g > 0); // 財布のお札をしまって、わけを見せる場所をあける
    const moved = '小銭 <b>' + before + '</b>枚 → <b>' + e.coinsLeft + '</b>枚。';
    let title;
    let sub;
    if (g === 0) {
      title = st.retry ? 'できた！' : 'ぴったり！';
      sub = moved + 'いちばん少ない払い方です';
    } else if (g === 1) {
      title = 'おしい！';
      sub = moved + 'あと<b>1</b>枚 減らせます';
    } else {
      title = 'まだ減らせる';
      sub = moved + '最少は<b>' + p.best + '</b>枚';
    }
    $('v-title').textContent = title;
    $('v-stamp').replaceChildren(V.stamped(g === 0 ? (st.retry ? 'できた' : 'ぴったり') : g === 1 ? 'おしい' : 'まだへる', g));
    $('v-sub').innerHTML = sub;
    $('v-sub').hidden = false;
    $('v-answer').hidden = true;
    const why = g ? explain(e) : '';
    const note = $('v-note');
    note.hidden = !info.note;
    note.textContent = info.note || '';
    note.className = 'vnote' + (info.noteKind ? ' ' + info.noteKind : '');
    $('traybox').hidden = true;
    box.hidden = false;
    V.restart(box, 'pop');
    $('count').classList.add('done');
    $('actions').hidden = true;
    $('after').hidden = false;
    $('b-retry').hidden = g === 0;
    $('b-retry').textContent = 'もう一度';
    $('b-answer').hidden = g === 0;
    $('b-answer').disabled = false;
    $('b-next').textContent = info.nextLabel || '次の問題';
    if (g === 0) Snd.perfect();
    else if (g === 1) Snd.near();
    else Snd.miss();
    hooks.bar();
    say(title + ' 小銭' + before + '枚が' + e.coinsLeft + '枚になりました。' + (g ? 'いちばん少ない払い方では' + p.best + '枚。' : '') + why + (info.note || ''));
  }

  // ---- なぜ減らせるのか ----
  function coins(counts, cls) {
    const box = V.el('span', 'cset' + (cls ? ' ' + cls : ''));
    counts.forEach((c, i) => {
      // お札は重ねると読めないので、1枚と枚数で
      const bill = i < L.FIRST_COIN;
      for (let k = 0; k < (bill ? Math.min(c, 1) : c); k++) box.appendChild(V.piece(i));
      if (bill && c > 1) box.appendChild(V.el('b', 'xn', '×' + c));
    });
    return box;
  }
  function names(counts) {
    return counts.map((c, i) => (c ? V.name(i) + (c > 1 ? c + '枚' : '') : '')).filter(Boolean).join('と');
  }
  /** 直し方を1つだけ、おつりの硬貨を並べて見せる。答えは言わない。返すのは読みあげる文 */
  function explain(e) {
    const box = $('v-why');
    const tip = L.improve(st.puzzle, st.pay);
    box.textContent = '';
    box.hidden = !tip;
    if (!tip) return '';
    const add = names(tip.add);
    const drop = names(tip.drop);
    const how = add && drop ? drop + 'のかわりに、' + add + 'を出すと' : add ? add + 'も出すと' : drop + 'を出さないと';
    const row = (r, good) => {
      const line = V.el('div', 'wrow' + (good ? ' good' : ''));
      line.append(V.el('span', 'wl', 'おつり'), V.el('b', 'wy', r.change ? yen(r.change) + '円' : 'なし'), coins(r.changeCounts), V.el('b', 'wn', '小銭' + r.coinsLeft + '枚'));
      return line;
    };
    const more = tip.e.coinsLeft - st.puzzle.best;
    box.append(row(e, false), V.el('p', 'whow', how + '…'), row(tip.e, true));
    if (more > 0) box.append(V.el('p', 'whow', 'ここから、あと' + more + '枚へらせます。'));
    return how + '、おつりは' + (tip.e.change ? yen(tip.e.change) + '円' : 'なし') + '。小銭は' + tip.e.coinsLeft + '枚になります。';
  }
  // はじめての1問: ふえた・へったを、残った小銭を並べて見せる
  function compared(e) {
    st.phase = 'verdict';
    $('s-play').classList.remove('busy');
    const r = First.result(e, $('compare'));
    $('traybox').hidden = true;
    $('compare').hidden = false;
    V.restart($('compare'), 'pop');
    $('count').classList.add('done');
    $('actions').hidden = true;
    $('after').hidden = false;
    $('b-answer').hidden = true;
    $('b-retry').hidden = r.good;
    // 1回目は、言われたとおりに払っただけ。失敗ではないので「もう一度」とは言わない
    $('b-retry').textContent = r.good ? 'もう一度' : 'こんどは、10円玉も出す';
    $('b-retry').classList.toggle('primary', !r.good);
    $('b-retry').classList.toggle('quiet', r.good);
    $('b-next').hidden = !r.good;
    $('b-next').textContent = hooks.onward();
    if (r.good) Snd.perfect();
    else Snd.near();
    hooks.bar();
    say(r.say);
  }
  function showAnswer() {
    if (st.phase !== 'verdict') return;
    const p = st.puzzle;
    const e = L.evaluate(p, p.answer);
    // 自分の払い方と、いちばん少ない払い方を、上下に並べる
    const row = (label, pay, r, good) => {
      const line = V.el('div', 'arow' + (good ? ' good' : ''));
      const back = V.el('span', 'aback');
      back.append(V.el('i', '', 'おつり'), r.change ? coins(r.changeCounts) : V.el('b', '', 'なし'));
      line.append(V.el('span', 'al', label), coins(pay, 'apay'), V.el('b', 'an', r.coinsLeft + '枚'), back);
      return line;
    };
    $('v-answer').replaceChildren(row('あなた', st.pay, st.result.e, false), row('いちばん', p.answer, e, true));
    $('v-sub').hidden = true;
    $('v-why').hidden = true;
    $('v-answer').hidden = false;
    V.restart($('v-answer'), 'rise');
    $('b-answer').hidden = true;
    const text = p.answer.map((c, i) => (c ? V.name(i) + c + '枚' : '')).filter(Boolean).join('、');
    say('いちばん少ない払い方は、' + text + '。おつりは' + (e.change ? yen(e.change) + '円' : 'なし'));
  }
  function retry() {
    if (st.phase !== 'verdict') return;
    load(st.puzzle, st.lesson ? { lesson: true } : { retry: true });
  }
  function next() {
    if (st.phase !== 'verdict') return;
    hooks.next();
  }

  // ---- ヒント ----
  function hint() {
    if (st.lesson) return hooks.skip();
    if (st.phase !== 'pick') return;
    if (st.hintStep >= 2) return toast($('hintline').textContent, '', 2200);
    if (!st.retry) {
      const ok = hooks.useHint();
      if (!ok) return nope($('b-hint'), 'ヒントはもうありません');
    }
    st.hintStep++;
    hideToast();
    renderHint();
    V.restart($('hintline'), 'pop');
    hooks.bar();
    say($('hintline').textContent);
  }

  // ---- キーボードで山をえらぶ ----
  function moveCursor(dx, dy) {
    if (st.phase !== 'pick') return;
    const has = (i) => st.shown[i] > 0;
    let c = st.cursor;
    if (c < 0 || !has(c)) {
      c = -1;
      for (let i = N - 1; i >= 0; i--) if (has(i)) c = i;
      for (let i = FC; i < N; i++) {
        if (has(i)) {
          c = i;
          break;
        }
      }
    } else if (dx) {
      for (let step = 1; step <= N; step++) {
        const j = (c + dx * step + N * 2) % N;
        if (has(j)) {
          c = j;
          break;
        }
      }
    } else if (dy) {
      // 上の段（お札）と下の段（硬貨）を行き来する
      const toBills = c >= FC;
      const range = toBills ? [0, 1, 2] : [3, 4, 5, 6, 7, 8];
      const near = range.filter(has).sort((a, b) => Math.abs(a - c) - Math.abs(b - c))[0];
      if (near !== undefined) c = near;
    }
    if (c < 0) return;
    st.cursor = c;
    piles[c].focus();
  }
  function addAtCursor() {
    const a = document.activeElement;
    const i = a && a.classList && a.classList.contains('pile') ? Number(a.dataset.i) : st.cursor;
    if (i < 0) return moveCursor(0, 0);
    add(i);
  }

  root.OtsuriPlay = { init, load, state: st, add, removeAt, undo, clear, pay, hint, next, retry, showAnswer, moveCursor, addAtCursor, toast, nope, say, MARK };
})(window);
