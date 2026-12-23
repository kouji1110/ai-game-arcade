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
    sheet.className = 'sheet' + (o.clear ? ' clear' : '') + (o.page ? ' page' : '');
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

  /** 1問できたときの、上の1行: 何ができたかと、かかった時間 */
  const head = (text, r) => '<div class="done-head"><h2 id="sheetTitle">' + text + '</h2><span class="num">' + K.fmtClock(r.t) + '</span></div>' + (r.h ? '<p>教えて' + r.h + '回</p>' : '');

  /** 1問とけたとき。 */
  function solved(result) {
    const g = api.getGame();
    const go = (label, more) => '<div class="btns"><button class="btn primary" data-act="next">' + label + '</button>' + (more || '') + '</div>';
    if (g.mode === 'tutorial') {
      const label = g.then === 'daily' ? '今日の問題へ' : g.then === 'endless' ? 'どんどん遊ぶへ' : 'タイトルへ';
      return show('<h2 id="sheetTitle">乗りかえ成功</h2><p>黄色の中で次の電車が出れば、まにあいます。</p>' + go(label), { next: api.next }, { clear: true });
    }
    if (g.mode === 'daily') {
      if (g.results.length >= 3) return dailyDone();
      const n = g.results.length;
      return show(head(n + '問目 完成', result) + go('次の問題へ（' + api.sizeText(api.DAILY_TIERS[n]) + '）'), { next: api.next }, { clear: true });
    }
    const fresh = g.level > g.prevBest;
    const stop = '<button class="btn plain" data-act="title">やめる</button>';
    const acts = { next: api.next, title: api.goTitle };
    if (g.keep) return show(head('レベル' + g.level + ' ' + g.cleared + '問目', result) + go('次の問題へ', stop), acts, { clear: true });
    show(head('レベル' + g.level + ' 完成', result) + (fresh ? '<p class="strong">さいこう記録です</p>' : '') + go('レベル' + (g.level + 1) + 'へ', stop), acts, { clear: true });
  }

  /** 今日の3問が終わったとき。3問の走りが、時刻表の1本の線になる。 */
  function dailyDone() {
    const g = api.getGame();
    const official = K.loadDaily(g.date);
    const shown = g.results;
    const sum = (list, key) => list.reduce((a, r) => a + r[key], 0);
    const line = (list) => (sum(list, 'h') ? '教えて' + sum(list, 'h') + '回' : 'ヒントなし') + '・' + K.fmtJa(sum(list, 't'));
    const stops = (list) => list.map((r, i) => ({ name: i + 1 + '問目', r: r }));
    const streak = K.currentStreak();
    const rec = official.finished ? official.done : shown;
    const md = parseInt(g.date.slice(5, 7), 10) + '/' + parseInt(g.date.slice(8, 10), 10);
    K.postResult(
      'ダイヤ ' + md + ' 今日の問題 ' + rec.map((r) => K.MARKS[K.markOf(r)]).join('') + '\n' + line(rec) + 'で、3問のダイヤを組みました' +
        (streak >= 2 ? '\n' + streak + '日続けています' : ''),
      window.DaiyaRun.picture('発車', stops(rec)),
    );
    show(
      '<h2 id="sheetTitle">今日の3問 完成</h2><div class="run"></div><canvas role="img" aria-label="' + shown.map((r, i) => i + 1 + '問目 ' + K.fmtJa(r.t) + ' ' + K.MARKS[K.markOf(r)]).join('、') + '"></canvas>' +
        '<p class="strong">' + line(shown) + '</p><p class="leg"><span>◎ ヒントなしで早い</span> <span>○ ヒントなし</span> <span>△ ヒントあり</span></p>' +
        '<p>' + (g.replay ? '記録は、最初の1回のままです。' : K.streakLine(streak)) + '</p>' +
        '<div class="btns row"><button class="btn plain" data-act="title">タイトルへ</button><button class="btn primary" data-act="endless">どんどん遊ぶ</button></div>',
      { endless: api.startEndless, title: api.goTitle },
      { page: true },
    );
    window.DaiyaRun.play(card.querySelector('canvas'), card.querySelector('.run'), '発車', stops(shown));
  }

  function confirmHint(yes) {
    const g = api.getGame();
    const cost = g.mode === 'daily' ? 'この問題に◎はつかなくなります。' : '';
    show(
      '<h2 id="sheetTitle">1本だけ教えます</h2><p>合っていない線を1本、正しい時刻に動かします。' + cost + '</p>' +
        '<div class="btns row"><button class="btn" data-act="no">やめる</button><button class="btn primary" data-act="yes">教えてもらう</button></div>',
      {
        no: close,
        yes: () => {
          close();
          yes();
        },
      },
      { dismiss: () => {} },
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
      { dismiss: () => {} },
    );
  }
  // 遊び方の絵: 赤い線が着いて、黄色い帯の中で、青い線が出る
  const EG =
    '<svg class="eg" viewBox="0 0 320 132" role="img" aria-label="赤い線が川口に着き、黄色い帯の中で青い線が出る">' +
    [20, 60, 100, 140, 180, 220, 260, 300].map((x, i) => '<path d="M' + x + ' 0V132" stroke="#3a60d8" stroke-width="' + (i % 3 ? 1 : 3) + '"/>').join('') +
    '<path d="M0 66H320" stroke="#5f80e8" stroke-width="2"/>' +
    '<path d="M118 66H140" stroke="#ffe500" stroke-width="3"/><rect x="140" y="52" width="58" height="28" fill="#ffe500"/>' +
    [['M66 -6L118 66', '--l1'], ['M172 66L224 138', '--l0']].map((d) => '<path class="lc sel" d="' + d[0] + '"/><path class="ln sel" style="stroke:var(' + d[1] + ')" d="' + d[0] + '"/>').join('') +
    '<circle cx="118" cy="66" r="7" fill="#fff"/><circle cx="172" cy="66" r="7" fill="#fff"/>' +
    '<text x="10" y="60">川口</text><text x="104" y="94" text-anchor="end">着く</text><text x="206" y="60">この間に出る</text></svg>';
  function help() {
    show(
      '<h2 id="sheetTitle">遊び方</h2>' + EG + '<ul class="words">' +
        '<li>斜めの線は電車1本。横が時刻、縦が駅。</li>' +
        '<li>線を左右に引くと、1分ずつ動く。「−」「＋」でも同じ。</li>' +
        '<li>黄色い帯の中で次の電車が出れば、乗りかえ成功。全部つながれば完成。</li>' +
        '<li>鍵の線は動かせない。灰色のある線は、そこにかかる前に着く。</li>' +
        '<li class="keys">キー: ↑↓ 線をえらぶ、←→ 1分、Shift＋←→ 5分、Z もどす、R 最初から、H 教えて、M 音</li>' +
        '</ul><div class="btns"><button class="btn primary" data-act="ok">とじる</button></div>',
      { ok: close },
      { dismiss: () => {} },
    );
  }

  return { close, dismiss, isOpen: () => open, solved, confirmHint, confirmLeave, help };
};
