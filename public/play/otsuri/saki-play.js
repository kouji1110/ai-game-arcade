// 財布ひとつで年を越す: 画面。決まりは saki.js、15日ぶんのメモは saki-days.js。
(function (root) {
  'use strict';
  const L = root.OtsuriLogic;
  const S = root.OtsuriSaki;
  const V = root.OtsuriView;
  const Snd = root.OtsuriSound;
  const Store = root.OtsuriStore;
  const DAYS = root.OtsuriDays;
  const T = root.OtsuriTomo;
  const D = L.DENOMS;
  const N = D.length;
  const FC = L.FIRST_COIN;
  const $ = (id) => document.getElementById(id);
  const yen = V.yen;

  // 記録: best = 日ごとの、帰ったときの小銭の枚数。stuck = 所の名前ごとの、止まった回数
  const rec = Object.assign({ best: [], stuck: {} }, Store.load('saki', {}));
  if (!Array.isArray(rec.best)) rec.best = [];
  const solved = (d) => typeof rec.best[d] === 'number';
  const save = () => Store.save('saki', { best: rec.best, stuck: rec.stuck });

  const piles = [];
  const st = { day: 0, at: 0, cur: 0, done: [], wallet: [], past: [], order: [], phase: 'pick', hint: 0, token: 0, halts: [], friends: [] };
  let toastTimer = 0;

  const day = () => DAYS[st.day];
  /** 12月31日 → 1231。送ったリンクに入っているので、変えない */
  const dayCode = (d) => d.date.match(/\d+/g).map((n) => n.padStart(2, '0')).join('');
  // 順番が自由な日（free）は、cur が -1 なら、まだ行く所をえらんでいない
  const here = () => day().stops[st.cur];
  const canGo = () => S.goable(day().stops, st.done.map(Boolean));
  const FREE = DAYS.findIndex((d) => d.free);
  const out = () => {
    const o = new Array(N).fill(0);
    st.order.forEach((i) => o[i]++);
    return o;
  };
  const left = () => {
    const o = out();
    return st.wallet.map((c, i) => c - o[i]);
  };

  function say(text) {
    $('live').textContent = '';
    setTimeout(() => ($('live').textContent = text), 30);
  }
  function toast(text, ms) {
    const t = $('toast');
    t.textContent = text;
    t.className = 'toast on ng';
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => (t.className = 'toast'), ms || 2400);
    say(text);
  }
  function nope(node, text) {
    V.restart(node, 'shake');
    Snd.nope();
    toast(text);
  }
  function hush() {
    clearTimeout(toastTimer);
    $('toast').className = 'toast';
  }

  // ---- メモ ----
  function tagOf(p) {
    const t = V.el('span', 'tag');
    if (p.only) {
      t.append(V.piece(p.only[0]), V.el('span', '', 'ちょうど' + p.only[1] + '枚'));
      t.setAttribute('aria-label', V.name(p.only[0]) + p.only[1] + '枚ちょうど');
    } else if (p.tag) t.textContent = p.tag;
    return t;
  }
  function renderMemo(halted) {
    const d = day();
    $('b-days').textContent = d.date;
    $('b-days').setAttribute('aria-label', d.date + '。日をえらぶ');
    $('m-title').textContent = d.title;
    $('m-list').replaceChildren(
      ...d.stops.map((p, k) => {
        const li = V.el('li', st.done[k] ? 'past' : k === st.cur ? (halted ? 'now stop' : 'now') : '');
        if (k === st.cur && !st.done[k]) li.setAttribute('aria-current', 'step');
        // 自由な日の、まだの所は、行がそのままボタン。すんだ所には、何番めに行ったか
        const open = d.free && !st.done[k];
        const row = open ? V.el('button', 'go') : li;
        if (open) {
          row.type = 'button';
          row.addEventListener('click', () => goTo(k));
          li.append(row);
        }
        if (d.free && st.done[k]) row.append(V.el('i', '', st.done[k]));
        const tag = tagOf(p);
        if (p.last) tag.textContent = 'おつりなし・さいごに';
        row.append(V.el('b', '', p.name));
        // 友だちが止まった回数だけ、赤えんぴつの×。そのまた友だちは、青えんぴつ
        const two = st.friends.length > 1;
        st.friends.forEach((f, who) => {
          const n = f.halts[k];
          if (!n) return;
          const x = V.el('em', who ? 'blue' : '', n > (two ? 1 : 3) ? '×' + n : '×'.repeat(n));
          x.setAttribute('aria-label', (who ? 'その友だちは' : two ? '送ってくれた人は' : '友だちは') + n + '回止まった');
          row.append(x);
        });
        row.append(tag, V.el('span', '', p.price ? yen(p.price) + '円' : ''));
        return li;
      })
    );
    $('m-list').classList.toggle('free', !!d.free);
    const note = st.at >= d.stops.length ? [d.done] : st.cur < 0 ? [V.el('b', '', st.at ? 'つぎは、どこへ？' : 'どこから回ってもいい日'), document.createTextNode('　行く所を押す。用事をぜんぶすませて、小銭を少なくして帰る。')] : [V.el('b', '', here().item), document.createTextNode('　' + here().note)];
    $('m-note').replaceChildren(...note);
  }

  // ---- 財布とトレー ----
  function renderWallet() {
    const w = left();
    for (let i = 0; i < N; i++) V.fillPile(piles[i], w[i]);
    $('coin-count').textContent = String(L.coinCount(w));
  }
  function coins(counts) {
    const box = V.el('span', 'cset');
    let n = 0;
    counts.forEach((c, i) => {
      if (!c) return;
      n += c;
      box.append(V.piece(i));
      if (c > 1) box.append(V.el('b', 'xn', '×' + c));
    });
    return n ? box : null;
  }
  function renderRead() {
    const p = here();
    const line = $('readline');
    line.textContent = '';
    line.className = 'readline';
    // 場所はとっておく（消すと、財布の高さがかわって押しまちがえる）
    $('b-pay').style.visibility = $('b-clear').style.visibility = st.cur < 0 || st.closed ? 'hidden' : '';
    $('app').classList.toggle('many', !!day().free && day().stops.length > 3);
    if (st.cur < 0 || st.closed) return;
    const r = S.pay(p, st.wallet, out());
    const sum = L.total(out());
    const b = V.el('b', '', yen(sum) + '円');
    line.append(V.el('span', '', '出した'), b);
    const ret = V.el('span', 'ret');
    line.append(ret);
    $('b-pay').textContent = p.swap ? (st.order.length ? '両替する' : '使わない') : '払う';
    $('b-pay').classList.toggle('primary', r.ok);
    if (r.ok) {
      const c = r.skipped ? null : coins(r.change);
      if (r.skipped) ret.textContent = '';
      else if (c) ret.append(V.el('span', '', '返ってくる'), c);
      else ret.append(V.el('span', '', 'おつりなし'));
      return;
    }
    line.classList.add('bad');
    ret.textContent = whyNot(p, r);
  }
  function whyNot(p, r) {
    if (r.reason === 'none' || r.reason === 'short') return 'あと' + yen(r.reason === 'none' ? p.price : r.short) + '円';
    if (r.reason === 'exact') return yen(r.over) + '円多い（おつりなし）';
    if (r.reason === 'nochange') return 'おつりが10円玉では出せない';
    if (r.reason === 'one') return '入れるのは1枚だけ';
    return 'ここでは使えないお金';
  }
  function slot(idx) {
    const i = st.order[idx];
    const b = V.el('button', 'slot');
    b.type = 'button';
    b.setAttribute('aria-label', 'トレーの' + V.name(i) + '。押すと財布に戻す');
    b.appendChild(V.piece(i));
    b.addEventListener('click', () => remove(idx));
    return b;
  }
  function friendWord() {
    const [a, b] = st.friends.map((f) => T.total(f.halts));
    if (st.friends.length < 2) return a ? '赤い×は、友だちが止まった所' : '友だちは1回も止まらずに帰った';
    if (!a && !b) return '友だちは2人とも、1回も止まらずに帰った';
    return [a && '赤い×は送ってくれた人', b && '青い×はその友だち'].filter(Boolean).join('、') + 'が止まった所';
  }
  function renderTray() {
    const t = $('tray');
    t.textContent = '';
    for (let k = 0; k < S.PIECES; k++) t.appendChild(k < st.order.length ? slot(k) : V.el('span', 'slot empty'));
    if (st.cur < 0 || st.closed) {
      // えらぶ前と、いまの財布では払えない所。トレーの場所に、そう書く
      const box = V.el('p', 'trayword', st.closed || (st.at ? '' : 'メモの行を押して、行く所をえらぶ'));
      t.replaceChildren(box);
      return;
    }
    const first = st.day === 0 && !solved(0);
    if (!st.order.length && st.at === 0 && (first || st.friends.length)) {
      const tip = V.el('span', 'tip');
      tip.appendChild(V.el('span', '', first ? '財布のお金を押して、ここにのせる' : friendWord()));
      t.appendChild(tip);
    }
  }
  function add(i) {
    if (st.phase !== 'pick') return;
    if (st.cur < 0) return nope($('m-list'), '先に、行く所をメモからえらんでください');
    if (st.closed) return nope($('traybox'), st.closed);
    const p = here();
    if (p.only && st.order.length >= p.only[1]) return nope($('traybox'), 'ちょうど' + p.only[1] + '枚、のっています');
    if (left()[i] <= 0) return nope(piles[i], V.name(i) + 'は、もうありません');
    if (!S.takes(p).includes(i)) return nope(piles[i], p.name + 'では、' + V.name(i) + 'は使えません');
    if (p.swap && st.order.length) return nope($('traybox'), '入れるのは1枚だけです');
    if (st.order.length >= S.PIECES) return nope($('traybox'), '1回に出せるのは' + S.PIECES + '枚までです');
    const from = V.front(piles[i]).getBoundingClientRect();
    // 「100円玉をちょうど3枚」の所は、1回押せば3枚のる
    const n = p.only ? p.only[1] - st.order.length : 1;
    for (let k = 0; k < n; k++) st.order.push(i);
    hush();
    Snd.put(D[i]);
    renderWallet();
    renderTray();
    renderRead();
    for (let k = st.order.length - n; k < st.order.length; k++) V.fly(i, from, $('tray').querySelectorAll('.slot')[k].firstChild, { duration: 200 });
    say(V.name(i) + (n > 1 ? 'を' + n + '枚' : 'を') + 'のせた。' + $('readline').textContent);
  }
  function remove(idx) {
    if (st.phase !== 'pick') return;
    st.order.splice(idx, 1);
    Snd.back();
    renderWallet();
    renderTray();
    renderRead();
    say($('readline').textContent);
  }
  function clear() {
    if (st.phase !== 'pick') return;
    if (!st.order.length) return nope($('b-clear'), 'トレーはからです');
    st.order = [];
    Snd.back();
    renderWallet();
    renderTray();
    renderRead();
  }

  // ---- 払う ----
  async function pay() {
    if (st.phase !== 'pick' || st.cur < 0) return;
    if (st.closed) return nope($('b-pay'), st.closed);
    const p = here();
    const r = S.pay(p, st.wallet, out());
    if (!r.ok) return nope($('b-pay'), r.reason === 'none' ? '財布のお金をトレーにのせてください' : whyNot(p, r));
    const token = ++st.token;
    st.phase = 'busy';
    hush();
    if (!r.skipped) {
      Snd.pay();
      const to = $('m-list').children[st.cur].getBoundingClientRect();
      await Promise.all([...$('tray').querySelectorAll('.slot .pc')].map((n, k) => V.flyAway(n, to, { delay: k * 25 })));
      if (token !== st.token) return;
      const shown = left();
      st.order = [];
      renderTray();
      $('readline').textContent = '';
      const list = [];
      r.change.forEach((c, i) => {
        for (let k = 0; k < c; k++) list.push(i);
      });
      const flights = [];
      for (const i of list) {
        const mark = V.front(piles[i]) || piles[i].querySelector('.slotmark');
        flights.push(
          V.fly(i, to, mark.getBoundingClientRect(), { duration: 320, fromScale: 0.4, fadeIn: true }).then(() => {
            if (token !== st.token) return;
            V.fillPile(piles[i], ++shown[i]);
            Snd.change(D[i]);
            if (i >= FC) $('coin-count').textContent = String(L.coinCount(shown));
          })
        );
        await V.wait(Math.min(130, 900 / list.length));
        if (token !== st.token) return;
      }
      await Promise.all(flights);
      if (token !== st.token) return;
    }
    st.past.push({ wallet: st.wallet, done: st.done.slice(), cur: st.cur });
    st.wallet = r.after;
    st.at++;
    st.done[st.cur] = st.at;
    arrive();
  }

  /** 自由な日に、行く所をえらぶ。払うまでは何度でもえらびなおせる */
  function goTo(k) {
    if (st.phase !== 'pick' || k === st.cur) return;
    const p = day().stops[k];
    hush();
    if (!canGo().includes(k)) return nope($('m-list').children[k], p.name + 'は、ほかが全部すんでから');
    st.cur = k;
    st.order = [];
    st.hint = 0;
    st.closed = S.stuck(p, st.wallet) ? 'いまの財布では、ここは払えない' : '';
    Snd.back();
    renderMemo();
    renderWallet();
    renderTray();
    renderRead();
    $('m-list').children[k].firstChild.focus({ preventScroll: true });
    say(p.name + '。' + p.item + (p.price ? '。' + yen(p.price) + '円' : '') + '。' + p.note + (st.closed ? '。' + st.closed : ''));
  }

  /** 次の所に着く。払えるお金がなければ、そこで止まる */
  function arrive() {
    st.order = [];
    st.hint = 0;
    $('halt').hidden = true;
    $('traybox').hidden = false;
    $('actions').hidden = false;
    $('after').hidden = true;
    st.closed = '';
    const d = day();
    // 残りが1つなら、えらばせない
    const rest = d.free ? canGo() : [st.at];
    st.cur = d.free && rest.length > 1 ? -1 : (rest[0] ?? st.at);
    if (st.at >= d.stops.length) return home();
    const p = here();
    const halted = d.free ? rest.every((k) => S.stuck(d.stops[k], st.wallet)) : S.stuck(p, st.wallet);
    st.phase = halted ? 'halt' : 'pick';
    renderMemo(halted);
    renderWallet();
    if (halted) return halt(p);
    renderTray();
    renderRead();
    $('b-back').hidden = st.at === 0;
    if (!p) return say($('m-note').textContent);
    say(p.name + '。' + p.item + (p.price ? '。' + yen(p.price) + '円' : '') + '。' + p.note);
  }
  function panel(head, lines, a, b) {
    const box = $('halt');
    box.replaceChildren(V.el('strong', '', head), ...lines.map((t) => V.el('p', '', t)));
    box.hidden = false;
    $('traybox').hidden = true;
    $('actions').hidden = true;
    $('after').hidden = false;
    for (const [id, [label, go]] of [['b-left', a], ['b-right', b]]) {
      $(id).textContent = label;
      $(id).onclick = go;
    }
    say(head + '。' + lines.join(''));
  }
  function halt(p) {
    if (!p) {
      const names = canGo().map((k) => day().stops[k].name);
      names.forEach((n) => (rec.stuck[n] = (rec.stuck[n] || 0) + 1));
      canGo().forEach((k) => st.halts[k]++);
      save();
      Snd.miss();
      return panel('どこへ行っても払えない', ['残りは、' + names.join('と') + '。回る順番か、払い方をかえると？', ...(st.friends.length ? [T.total(st.friends[0].halts) ? '友だちが止まったのは' + T.total(st.friends[0].halts) + '回。' : '友だちは1回も止まっていません。'] : [])], ['朝から', () => start(st.day, true)], ['1つ前へ', back]);
    }
    rec.stuck[p.name] = (rec.stuck[p.name] || 0) + 1;
    st.halts[st.cur]++;
    save();
    Snd.miss();
    const have = p.only ? st.wallet[p.only[0]] : 0;
    const head = p.only ? V.name(p.only[0]) + 'が' + (have ? 'あと' + (p.only[1] - have) + '枚' : 'ない') : L.total(st.wallet) < p.price ? 'お金が足りない' : 'ぴったり払えない';
    const why = p.only || L.total(st.wallet) < p.price ? '' : 'おつりが出ないので、いまの財布では' + yen(p.price) + '円ちょうどにならない。';
    panel(head, [why + p.name + 'の前で止まりました。前の店でちがう払い方をすると？', ...(st.friends.length ? [T.here(st.friends.map((f) => f.halts[st.cur]))] : [])], ['朝から', () => start(st.day, true)], ['1つ前へ', back]);
  }
  function back() {
    if (st.phase === 'busy' || !st.past.length) return;
    st.token++;
    const was = st.past.pop();
    st.wallet = was.wallet;
    st.done = was.done;
    st.at--;
    Snd.back();
    arrive();
  }

  // ---- 1日のおわり ----
  function home() {
    st.phase = 'done';
    const d = day();
    const n = L.coinCount(st.wallet);
    const best = d.free ? d.best : S.solve(d.stops, d.wallet).best;
    const old = rec.best[st.day];
    if (old === undefined || old === null || n < old) rec.best[st.day] = n;
    save();
    renderMemo();
    renderWallet();
    const top = n <= best;
    if (top) Snd.perfect();
    else Snd.near();
    const last = st.day === DAYS.length - 1;
    panel(
      n ? '小銭' + n + '枚で帰ってきた' : '小銭が1枚もない！',
      [top ? 'この日はこれがいちばん少ない。' : '1日分の用事がぜんぶすんだ。うまくすれば、小銭は' + best + '枚まで減る。', ...(st.friends.length ? [T.both(st.halts, n, st.friends)] : [])],
      ['もう一度', () => start(st.day, false, st.friends)],
      last ? ['来年へのメモ', lastMemo] : ['次の日', () => start(st.day + 1)]
    );
    Store.publishRecord();
    const names = d.stops.map((p) => p.name);
    const [friend] = st.friends;
    const how = T.story(st.halts, names) + '、小銭' + n + '枚で帰ってきた' + (top ? '（いちばん少ない）' : '');
    const text = ['「財布ひとつで年を越す」' + d.date, how, ...(friend ? ['あなたが止まったのは' + T.total(friend.halts) + '回、小銭' + friend.coins + '枚でした。'] : []), friend ? 'もう一度、同じ朝から出かけますか？' : d.free ? '朝の財布は同じです。あなたなら、どこから回りますか？' : '朝の財布は同じです。あなたは帰ってこられますか？'].join('\n');
    Store.postResult(text, { memo: { date: d.date, stops: names, n, halts: st.halts } }, '#saifu-hitotsu-de=' + [dayCode(d), T.encode(st.halts, n), ...(friend ? [T.encode(friend.halts, friend.coins)] : [])].join('-'));
  }

  function hintFree(dones) {
    const { stops } = day();
    if (st.cur >= 0 && !st.closed)
      for (const w of S.ways(stops[st.cur], st.wallet)) {
        const rest = S.solveFree(stops, w.after, dones.map((x, i) => x || i === st.cur));
        if (rest) return { path: [{ at: st.cur, out: w.out || new Array(N).fill(0) }, ...rest] };
      }
    const path = S.solveFree(stops, st.wallet, dones);
    return path && { path };
  }

  // ---- ヒント: まず、まだ行けるか。次に、ここでの払い方を1つ ----
  function hint() {
    if (st.phase !== 'pick') return;
    const free = day().free;
    // 自由な日は、えらんだ所があれば、そこへ行く道を先にさがす
    const dones = st.done.map(Boolean);
    const r = free ? hintFree(dones) : S.solve(day().stops, st.wallet, st.at);
    if (!r) return toast(st.at ? 'この財布だと、先で止まります。1つ前へもどって' : 'この払い方では、先で止まります', 4200);
    if (free && st.hint && r.path[0].at !== st.cur) return toast('いま行くなら、' + day().stops[r.path[0].at].name, 4200);
    st.hint++;
    if (st.hint === 1) return toast('まだ終わりまで行けます。もう一度押すと、払い方', 4200);
    const names = (free ? r.path[0].out : r.path[0]).map((c, i) => (c ? V.name(i) + (c > 1 ? c + '枚' : '') : '')).filter(Boolean);
    toast(names.length ? names.join('と') : 'ここは使わない', 6000);
  }

  // ---- 日をえらぶ・来年へのメモ ----
  function sheet(title, body) {
    $('sheet-title').textContent = title;
    $('sheet-body').replaceChildren(...body);
    $('sheet').hidden = false;
    $('sheet-ok').focus({ preventScroll: true });
  }
  const closeSheet = () => ($('sheet').hidden = true);
  function pickDay() {
    const box = V.el('div', 'dayset');
    DAYS.forEach((d, k) => {
      // 次にやる日の、1つ先まで開けておく（1日で止まっても、終わりにならない）。順番が自由になる1月7日からは、いつでも
      const from = k < FREE ? 0 : FREE;
      if (k === FREE) box.append(V.el('p', 'chapter', 'ここからは、回る順番も自分で決める'));
      let last = from - 1;
      for (let j = from; j < (k < FREE ? FREE : DAYS.length); j++) if (solved(j)) last = j;
      const open = k <= last + 2;
      const b = V.el('button', 'btn');
      b.type = 'button';
      b.append(V.el('span', '', d.date), V.el('span', '', solved(k) ? '小銭' + rec.best[k] + '枚' : open ? '' : 'まだ'));
      b.setAttribute('aria-current', String(k === st.day));
      b.setAttribute('aria-disabled', String(!open));
      b.addEventListener('click', () => {
        if (!open) return V.restart(b, 'shake');
        closeSheet();
        start(k);
      });
      box.appendChild(b);
    });
    sheet('何日に出かける？', [box]);
  }
  function lastMemo() {
    const top = Object.entries(rec.stuck).sort((a, b) => b[1] - a[1]).slice(0, 4);
    const box = V.el('div', 'lastmemo');
    const lines = top.length
      ? top.map(([name, n]) => name + 'の前で、' + n + '回止まった。' + (n > 2 ? 'ここだけは前の日から用意すること。' : '次は止まらない。'))
      : ['一度も止まらなかった。', 'このメモはいらないかもしれない。'];
    box.append(V.el('p', '', '来年のわたしへ'), ...lines.map((t) => V.el('p', '', t)), V.el('p', '', '洗剤はもう買わなくていい。'));
    sheet('来年へのメモ', [box]);
  }

  /** again: 止まって、朝からやりなおすとき（止まった回数は消えない）。friends: 送ってくれた人と、その友だちの回数 */
  function start(k, again, friends) {
    st.day = k;
    if (!again) {
      st.halts = DAYS[k].stops.map(() => 0);
      st.friends = friends || [];
    }
    st.at = 0;
    st.done = DAYS[k].stops.map(() => 0);
    st.wallet = DAYS[k].wallet.slice();
    st.past = [];
    st.token++;
    hush();
    arrive();
  }

  // ---- はじめる ----
  function soundIcon() {
    const on = Snd.isOn();
    $('b-sound').innerHTML =
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z" fill="currentColor"/>' +
      (on ? '<path d="M15.5 9a4.2 4.2 0 010 6M18 6.5a7.8 7.8 0 010 11"/>' : '<path d="M16 9.5l5 5M21 9.5l-5 5"/>') + '</svg>';
    $('b-sound').setAttribute('aria-label', on ? '音を消す' : '音を出す');
  }
  function sound() {
    Snd.toggle();
    soundIcon();
  }
  const quit = () => root.location.replace('index.html#home');

  for (let i = 0; i < N; i++) {
    const b = V.pile(i);
    b.addEventListener('click', () => add(i));
    (i < FC ? $('bills') : $('coins')).appendChild(b);
    piles.push(b);
  }
  $('b-pay').addEventListener('click', pay);
  $('b-clear').addEventListener('click', clear);
  $('b-back').addEventListener('click', back);
  $('b-hint').addEventListener('click', hint);
  $('b-days').addEventListener('click', pickDay);
  $('b-sound').addEventListener('click', sound);
  $('b-quit').addEventListener('click', quit);
  $('sheet-ok').addEventListener('click', closeSheet);
  // Tab で山をえらび、Space・Enter でのせる。P 払う、Backspace 1つ戻す。自由な日の行く所は 1〜5
  document.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === 'Escape') return $('sheet').hidden ? quit() : closeSheet();
    if (!$('sheet').hidden) return;
    const row = [...document.querySelectorAll('.pile')];
    const at = row.indexOf(document.activeElement);
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault();
      row[at < 0 ? FC : (at + (e.key === 'ArrowRight' ? 1 : N - 1)) % N].focus();
    } else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      e.preventDefault();
      row[at < 0 || at < FC ? FC : 2].focus();
    } else if (e.key === 'Backspace') {
      e.preventDefault();
      if (st.order.length) remove(st.order.length - 1);
    } else if (e.key === 'Enter' && at >= 0) {
      e.preventDefault();
      pay();
    } else if (e.key === 'p' || e.key === 'P') pay();
    else if (e.key === 'h' || e.key === 'H') hint();
    else if (day().free && /^[1-9]$/.test(e.key) && e.key <= day().stops.length) {
      if (!st.done[e.key - 1]) goTo(e.key - 1);
    } else if (e.key === 'm' || e.key === 'M') sound();
    else if ((e.key === ' ' || e.key === 'Enter') && document.activeElement === document.body) {
      e.preventDefault();
      if (!$('after').hidden) $('b-right').click();
      else pay();
    }
  });
  soundIcon();
  // 友だちが送ってきた日があれば、そこから
  const [code, ...marks] = root.location.hash.slice(1).split('-');
  const sent = DAYS.findIndex((d) => dayCode(d) === code);
  const next = DAYS.findIndex((_, k) => !solved(k));
  if (sent < 0) start(next < 0 ? 0 : next);
  else {
    start(sent, false, T.friends(marks, DAYS[sent].stops.length));
    if (st.friends.length) say(friendWord());
  }
})(window);
