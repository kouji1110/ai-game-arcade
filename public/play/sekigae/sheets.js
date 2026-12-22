// 席替え: 結果・確認・ことばの意味を出す「紙」。game.js から呼ぶ。
window.SekigaeSheets = function (api) {
  'use strict';
  const K = window.SekigaeKit;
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
        // 開いた直後の押しっぱなし（Enter の連打）では動かさない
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
    return '<p><span class="num">' + K.fmtClock(r.t) + '</span>　まちがい' + r.m + '回' + (r.h ? '・教えて' + r.h + '回' : '') + '</p>';
  }
  const WORDS = ['一発で決まり', '決まり', 'なんとか決まり'];

  /** 1問とけたとき。 */
  function solved(result) {
    const g = api.getGame();
    const mark = K.markOf(result);
    if (g.mode === 'tutorial') {
      const label = g.then === 'daily' ? '今日の問題へ' : g.then === 'endless' ? 'どんどん遊ぶへ' : 'タイトルへ';
      return show(
        '<h2 id="sheetTitle">これで決まり</h2><p>ルールはこれだけです。<br>ヒントを全部まもる並べ方は、いつも1とおり。</p>' +
          '<div class="btns"><button class="btn primary" data-act="next">' + label + '</button></div>',
        { next: api.next },
        { clear: true },
      );
    }
    if (g.mode === 'daily') {
      if (g.results.length >= 3) return dailyDone();
      const seats = api.seatsOfTier(api.DAILY_TIERS[g.results.length]);
      return show(
        K.markHtml(mark) + '<h2 id="sheetTitle">' + WORDS[mark] + '</h2>' + statLine(result) +
          '<div class="btns"><button class="btn primary" data-act="next">次の問題へ（' + seats + '席）</button></div>',
        { next: api.next },
        { clear: true },
      );
    }
    if (g.keep) {
      return show(
        K.markHtml(mark) + '<h2 id="sheetTitle">レベル' + g.level + ' クリア</h2>' + statLine(result) + '<p class="strong">このレベルで ' + g.cleared + '問目</p>' +
          '<div class="btns"><button class="btn primary" data-act="next">次の問題へ（レベル' + g.level + 'のまま）</button>' +
          '<button class="btn plain" data-act="title">ここでやめる</button></div>',
        { next: api.next, title: api.goTitle },
        { clear: true },
      );
    }
    const seats = api.seatsOfTier(api.tierOfLevel(g.level + 1));
    const fresh = g.level > g.prevBest;
    show(
      K.markHtml(mark) + '<h2 id="sheetTitle">レベル' + g.level + ' クリア</h2>' + statLine(result) + (fresh ? '<p class="strong">さいこう記録です</p>' : '') +
        '<div class="btns"><button class="btn primary" data-act="next">レベル' + (g.level + 1) + 'へ（' + seats + '席）</button></div>',
      { next: api.next },
      { clear: true },
    );
  }

  /** 今日の3問が終わったとき。 */
  function dailyDone() {
    const g = api.getGame();
    const official = K.loadDaily(g.date);
    const shown = g.results;
    const sum = (list, key) => list.reduce((a, r) => a + r[key], 0);
    const line = (list) => 'まちがい' + sum(list, 'm') + '回' + (sum(list, 'h') ? '・教えて' + sum(list, 'h') + '回' : '') + '・' + K.fmtJa(sum(list, 't'));
    const streak = K.currentStreak();
    // ページの「いまの結果を送る」には、最初の1回の記録を知らせる
    const rec = official.finished ? official.done : shown;
    const md = parseInt(g.date.slice(5, 7), 10) + '/' + parseInt(g.date.slice(8, 10), 10);
    K.postResult(
      '席替え ' + md + ' 今日の問題 ' + rec.map((r) => K.MARKS[K.markOf(r)]).join('') + '\n' + line(rec) + 'で、3問の席を決めました' +
        (streak >= 2 ? '\n' + streak + '日続けています' : ''),
    );
    const tiles = shown
      .map((r, i) => '<div class="tile">' + K.markHtml(K.markOf(r)) + api.seatsOfTier(api.DAILY_TIERS[i]) + '席<b>' + K.fmtClock(r.t) + '</b></div>')
      .join('');
    show(
      '<h2 id="sheetTitle">今日の3問、席が決まりました</h2><div class="tiles">' + tiles + '</div><p class="strong">' + line(shown) + '</p>' +
        (g.replay ? '<p>もう一度遊んだ結果です。記録は最初の1回のままです。</p>' : '') +
        '<p class="strong">' + K.streakLine(streak) + '</p><p>あしたの問題は0時にかわります</p>' +
        '<div class="btns"><button class="btn primary" data-act="endless">どんどん遊ぶ</button><button class="btn plain" data-act="title">タイトルへ</button></div>',
      { endless: api.startEndless, title: api.goTitle },
      { mid: true },
    );
  }

  /** どんどん遊ぶが終わったとき。top = クリアしたいちばん上のレベル。 */
  function over(top, best) {
    const g = api.getGame();
    const cleared = top >= g.from;
    if (g.keep) {
      show(
        '<h2 id="sheetTitle">ここまで</h2><p class="strong">レベル' + g.level + 'の' + (g.cleared + 1) + '問目で、まちがい3回</p>' +
          '<p>このレベルのまま ' + g.cleared + '問 解きました</p>' +
          '<div class="btns"><button class="btn primary" data-act="again">もう一度（レベル' + g.level + 'のまま）</button></div>' +
          '<div class="btns row"><button class="btn" data-act="answer">正解を見る</button><button class="btn" data-act="title">タイトルへ</button></div>',
        {
          again: api.startEndless,
          title: api.goTitle,
          answer: () => {
            close();
            api.showAnswer();
          },
        },
        { mid: true },
      );
      return;
    }
    show(
      '<h2 id="sheetTitle">ここまで</h2><p class="strong">' + (cleared ? 'レベル' + top + 'までクリア' : 'レベル' + g.level + 'で、まちがい3回') + '</p>' +
        (cleared && top > g.prevBest ? '<p class="strong">さいこう記録です</p>' : best > 0 ? '<p>さいこう レベル' + best + 'クリア</p>' : '') +
        '<div class="btns"><button class="btn primary" data-act="again">もう一度</button></div>' +
        '<div class="btns row"><button class="btn" data-act="answer">正解を見る</button><button class="btn" data-act="title">タイトルへ</button></div>',
      {
        again: api.startEndless,
        title: api.goTitle,
        answer: () => {
          close();
          api.showAnswer();
        },
      },
      { mid: true },
    );
  }

  function confirmHint(yes) {
    const g = api.getGame();
    const cost = g.mode === 'daily' ? 'この問題に◎はつかなくなります。' : g.mode === 'endless' ? 'まちがい1回ぶんになります。' : '';
    show(
      '<h2 id="sheetTitle">ひとりだけ教えます</h2><p>だれか1人を、正しい席に座らせます。<br>' + cost + '</p>' +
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
      '<h2 id="sheetTitle">ここでやめますか</h2><p>' + (g.cleared ? 'クリアしたレベルの記録は残ります。' : '') + 'この回のつづきは残りません。</p>' +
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
  function help() {
    show(
      '<h2 id="sheetTitle">遊び方</h2><ul class="words">' +
        '<li>生徒をえらんで席に座らせます。ヒントを全部まもれたら「これで決める」。</li>' +
        '<li>上が<b>黒板（前）</b>、左が<b>窓</b>、右が<b>廊下</b>。</li>' +
        '<li><b>となり</b>は、左右にくっついた席。前後やななめは、となりではありません。</li>' +
        '<li><b>すぐ前・すぐ後ろ</b>は、同じ縦の列で1つ前・1つ後ろ。</li>' +
        '<li><b>より前の列・より後ろの列</b>は、黒板に近いほうが前。縦の列はどこでもかまいません。</li>' +
        '<li><b>より窓がわ・より廊下がわ</b>は、左右だけをくらべます。横の列はどこでもかまいません。</li>' +
        '<li><b>AはBとCのあいだ</b>は、左右にならんだ3人のまん中。</li>' +
        '<li><b>どちらか・〜か〜</b>は、少なくとも片方が当てはまります。</li>' +
        '<li><b>かどの席</b>は、四すみの4つ。</li>' +
        '<li>ヒントを押すと、関係する生徒と席が光ります。右の丸は、使い終わったヒントにつける「済み」の印です。</li>' +
        '<li>キーボード: 矢印で移動、Enter でえらぶ・置く、Backspace ではずす、Z もどす、R 最初から、H 教えて、D 決める、M 音。</li>' +
        '</ul><div class="btns"><button class="btn primary" data-act="ok">とじる</button></div>',
      { ok: close },
      { mid: true, dismiss: () => {} },
    );
  }

  return { close, dismiss, isOpen: () => open, solved, over, confirmHint, confirmLeave, help };
};
