// ダイヤ: 結果・確認・遊び方を出す「紙」。game.js から呼ぶ。
window.DaiyaSheets = function (api) {
  'use strict';
  const K = window.DaiyaKit;
  const sheet = document.getElementById('sheet');
  const card = document.getElementById('sheetCard');
  const screens = [document.getElementById('title'), document.getElementById('play')];
  let open = false;
  let openedAt = 0;
  let onDismiss = null;

  function close() {
    open = false;
    onDismiss = null;
    sheet.hidden = true;
    card.innerHTML = '';
    screens.forEach((el) => {
      el.inert = false;
    });
  }
  /** html を出す。acts = { 名前: すること }。ボタンは data-act="名前"。 */
  function show(html, acts, opts) {
    const o = opts || {};
    card.innerHTML = html;
    sheet.className = 'sheet' + (o.clear ? ' clear' : '') + (o.mid ? ' mid' : '');
    sheet.hidden = false;
    card.scrollTop = 0;
    open = true;
    openedAt = performance.now();
    onDismiss = o.dismiss || null;
    screens.forEach((el) => {
      el.inert = true;
    });
    Array.prototype.forEach.call(card.querySelectorAll('[data-act]'), (b) => {
      b.addEventListener('click', () => {
        if (performance.now() - openedAt < 350) return;
        const f = acts[b.dataset.act];
        if (f) f();
      });
    });
    const first = card.querySelector('.primary') || card.querySelector('button');
    if (first) first.focus({ preventScroll: true });
  }
  function dismiss() {
    if (!open || !onDismiss) return;
    const f = onDismiss;
    close();
    f();
  }

  function statLine(r) {
    return '<p><span class="num">' + K.fmtClock(r.t) + '</span>' + (r.h ? '　教えて' + r.h + '回' : '　ヒントなし') + '</p>';
  }
  const WORDS = ['ぴったり完成', '完成', 'なんとか完成'];

  /** 1問とけたとき。 */
  function solved(result) {
    const g = api.getGame();
    const mark = K.markOf(result);
    if (g.mode === 'tutorial') {
      const label = g.then === 'daily' ? '今日の問題へ' : g.then === 'endless' ? 'どんどん遊ぶへ' : 'タイトルへ';
      return show(
        '<h2 id="sheetTitle">ダイヤ完成</h2><p>ルールはこれだけです。<br />乗りかえが全部つながる並べ方は、いつも1とおり。</p>' +
          '<div class="btns"><button class="btn primary" data-act="next">' + label + '</button></div>',
        { next: api.next },
        { clear: true },
      );
    }
    if (g.mode === 'daily') {
      if (g.results.length >= 3) return dailyDone();
      return show(
        K.markHtml(mark) + '<h2 id="sheetTitle">' + WORDS[mark] + '</h2>' + statLine(result) +
          '<div class="btns"><button class="btn primary" data-act="next">次の問題へ（' + api.sizeText(api.DAILY_TIERS[g.results.length]) + '）</button></div>',
        { next: api.next },
        { clear: true },
      );
    }
    const fresh = g.level > g.prevBest;
    if (g.keep) {
      return show(
        K.markHtml(mark) + '<h2 id="sheetTitle">レベル' + g.level + ' 完成</h2>' + statLine(result) + '<p class="strong">このレベルで ' + g.cleared + '問目</p>' +
          '<div class="btns"><button class="btn primary" data-act="next">次の問題へ（レベル' + g.level + 'のまま）</button>' +
          '<button class="btn plain" data-act="title">ここでやめる</button></div>',
        { next: api.next, title: api.goTitle },
        { clear: true },
      );
    }
    show(
      K.markHtml(mark) + '<h2 id="sheetTitle">レベル' + g.level + ' 完成</h2>' + statLine(result) + (fresh ? '<p class="strong">さいこう記録です</p>' : '') +
        '<div class="btns"><button class="btn primary" data-act="next">レベル' + (g.level + 1) + 'へ（' + api.sizeText(api.tierOfLevel(g.level + 1)) + '）</button>' +
        '<button class="btn plain" data-act="title">ここでやめる</button></div>',
      { next: api.next, title: api.goTitle },
      { clear: true },
    );
  }

  /** 今日の3問が終わったとき。 */
  function dailyDone() {
    const g = api.getGame();
    const official = K.loadDaily(g.date);
    const shown = g.results;
    const sum = (list, key) => list.reduce((a, r) => a + r[key], 0);
    const line = (list) => (sum(list, 'h') ? '教えて' + sum(list, 'h') + '回' : 'ヒントなし') + '・' + K.fmtJa(sum(list, 't'));
    const streak = K.currentStreak();
    const rec = official.finished ? official.done : shown;
    const md = parseInt(g.date.slice(5, 7), 10) + '/' + parseInt(g.date.slice(8, 10), 10);
    K.postResult(
      'ダイヤ ' + md + ' 今日の問題 ' + rec.map((r) => K.MARKS[K.markOf(r)]).join('') + '\n' + line(rec) + 'で、3問のダイヤを組みました' +
        (streak >= 2 ? '\n' + streak + '日続けています' : ''),
    );
    const tiles = shown
      .map((r, i) => '<div class="tile">' + K.markHtml(K.markOf(r)) + api.sizeText(api.DAILY_TIERS[i]) + '<b>' + K.fmtClock(r.t) + '</b></div>')
      .join('');
    show(
      '<h2 id="sheetTitle">今日の3問、ダイヤができました</h2><div class="tiles">' + tiles + '</div><p class="strong">' + line(shown) + '</p>' +
        '<p class="leg"><span>◎ ヒントなしで早い</span> <span>○ ヒントなし</span> <span>△ ヒントあり</span></p>' +
        (g.replay ? '<p>もう一度遊んだ結果です。記録は最初の1回のままです。</p>' : '') +
        '<p class="strong">' + K.streakLine(streak) + '</p><p>あしたの問題は0時にかわります</p>' +
        '<div class="btns"><button class="btn primary" data-act="endless">どんどん遊ぶ</button><button class="btn plain" data-act="title">タイトルへ</button></div>',
      { endless: api.startEndless, title: api.goTitle },
      { mid: true },
    );
  }

  function confirmHint(yes) {
    const g = api.getGame();
    const cost = g.mode === 'daily' ? 'この問題に◎はつかなくなります。' : '';
    show(
      '<h2 id="sheetTitle">1本だけ教えます</h2><p>まだ合っていない線を1本、正しい時刻に動かして固定します。<br />' + cost + '</p>' +
        '<div class="btns row"><button class="btn" data-act="no">やめる</button><button class="btn primary" data-act="yes">教えてもらう</button></div>',
      {
        no: close,
        yes: () => {
          close();
          yes();
        },
      },
      { mid: true, dismiss: () => {} },
    );
  }
  function confirmLeave(yes) {
    const g = api.getGame();
    show(
      '<h2 id="sheetTitle">ここでやめますか</h2><p>' + (g.cleared ? '完成したレベルの記録は残ります。' : '') + 'この問題のつづきは残りません。</p>' +
        '<div class="btns row"><button class="btn" data-act="yes">やめる</button><button class="btn primary" data-act="no">つづける</button></div>',
      {
        no: close,
        yes: () => {
          close();
          yes();
        },
      },
      { mid: true, dismiss: () => {} },
    );
  }
  /** はじめての人にだけ、遊ぶ前に1回出す。 */
  function firstRules(go, practice) {
    show(
      '<h2 id="sheetTitle">きまりは3つ</h2><ol class="how">' +
        '<li><b>1</b><span>線を左右に動かして、発車の時刻をずらす（7:00〜7:30 のあいだ）</span></li>' +
        '<li><b>2</b><span>乗りかえは、着いたすぐあとの「黄色い帯」の中で、次の電車が出るようにする</span></li>' +
        '<li><b>3</b><span>乗りかえが全部つながれば、ダイヤ完成</span></li>' +
        '</ol><div class="btns"><button class="btn primary" data-act="go">はじめる</button><button class="btn plain" data-act="practice">れんしゅうの1問をしてから</button></div>',
      { go: go, practice: practice },
      { mid: true, dismiss: () => {} },
    );
  }
  function help() {
    show(
      '<h2 id="sheetTitle">遊び方</h2><ul class="words">' +
        '<li>横が<b>時刻</b>（7:00〜8:00）、縦が<b>駅</b>。斜めの線が、1本の電車の走りです。</li>' +
        '<li>線を<b>左右にドラッグ</b>すると、発車の時刻が1分ずつずれます。下の「−」「＋」でも動かせます。</li>' +
        '<li>始発の駅を出る時刻は、<b>7:00〜7:30</b> のあいだだけです。それより早くも遅くも出せません。この決まりも手がかりになります。</li>' +
        '<li><b>鍵のマーク</b>の線は動かせません。ほかの線は、これに合わせます。</li>' +
        '<li><b>黄色い帯</b>は、着いた電車から乗りかえられる時刻です。次の電車がその中で出れば、乗りかえ成功。帯は、着く電車といっしょに動きます。</li>' +
        '<li>線は、色のほかに、<b>中の模様</b>と<b>駅の印の形</b>（丸・四角・三角・ひし形・横長）でも見分けられます。</li>' +
        '<li><b>○○までに</b>は、終点にそれまでに着く決まりです。灰色の部分より左に着かせます。</li>' +
        '<li>全部の乗りかえが成功したら完成。答えは、いつも1とおりです。</li>' +
        '<li>キーボード: Tab・↑↓ で線をえらぶ、←→ で1分、Shift＋←→ で5分。Z もどす、R 最初から、H 教えて、M 音。</li>' +
        '</ul><div class="btns"><button class="btn primary" data-act="ok">とじる</button></div>',
      { ok: close },
      { mid: true, dismiss: () => {} },
    );
  }

  return { close, dismiss, isOpen: () => open, solved, confirmHint, confirmLeave, firstRules, help };
};
