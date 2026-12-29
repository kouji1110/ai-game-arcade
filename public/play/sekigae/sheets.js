// 席替え: 結果・確認・ことばの意味。紙は出さず、黒板をふいて、そこにチョークで書く。game.js から呼ぶ。
window.SekigaeSheets = function (api) {
  'use strict';
  const K = window.SekigaeKit;
  const S = window.SekigaeSlate;
  const sheet = document.getElementById('sheet');
  const card = document.getElementById('sheetCard');
  const app = document.getElementById('app');
  const screens = [document.getElementById('title'), document.getElementById('play')];
  let open = false;
  let openedAt = 0;
  let onDismiss = null;

  function close() {
    open = false;
    onDismiss = null;
    sheet.hidden = true;
    delete app.dataset.sheet;
    card.innerHTML = '';
    screens.forEach((el) => {
      el.inert = false;
    });
  }
  /** 1問とけたときは、座席の図を残して、その下（横長の画面では右）だけをふく。 */
  function place() {
    if (app.dataset.sheet !== 'under') return (sheet.style.inset = '');
    const wide = app.classList.contains('wide');
    const at = document.querySelector(wide ? '.clues-wrap' : '#room').getBoundingClientRect();
    sheet.style.inset = wide ? at.top + 'px ' + (window.innerWidth - at.right) + 'px 0 ' + at.left + 'px' : at.bottom + 'px 0 0 0';
  }
  window.addEventListener('resize', () => open && place());

  /** html を出す。acts = { 名前: すること }。ボタンは data-act="名前"。 */
  function show(html, acts, opts) {
    const o = opts || {};
    card.innerHTML = html;
    // 言うことは黒板に、ボタン（チョーク）は下の受けざらに
    const say = document.createElement('div');
    const sill = document.createElement('div');
    say.className = 'say';
    sill.className = 'sill';
    [...card.children].forEach((el) => (el.classList.contains('btns') ? sill : say).appendChild(el));
    card.append(say, sill);
    app.dataset.sheet = o.clear ? 'under' : 'full';
    sheet.className = 'sheet' + (o.cls ? ' ' + o.cls : '');
    sheet.hidden = false;
    place();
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
    return '<p class="stat"><span class="num">' + K.fmtClock(r.t) + '</span>まちがい' + r.m + '回' + (r.h ? '・教えて' + r.h + '回' : '') + '</p>';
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
          '<div class="btns two"><button class="btn plain" data-act="title">やめる</button><button class="btn primary" data-act="next">次の問題へ</button></div>',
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
      (pen) => {
        pen.down(S.dateLine(g.date), 1200, 78, 50);
        pen.text('今日の3問', 70, 150, 92);
        rec.forEach((r, i) => {
          const x = 70 + i * 350;
          pen.mark(K.markOf(r), x, 220, 290);
          pen.text(api.seatsOfTier(api.DAILY_TIERS[i]) + '席', x + 145, 590, 52, pen.YELLOW, 'center');
          pen.text(K.fmtClock(r.t), x + 145, 680, 84, pen.WHITE, 'center');
        });
      },
    );
    const rows = shown
      .map((r, i) => '<li>' + K.markHtml(K.markOf(r)) + '<b>' + api.seatsOfTier(api.DAILY_TIERS[i]) + '席</b><span class="num">' + K.fmtClock(r.t) + '</span></li>')
      .join('');
    // 右のはしに、日付と日直。どこの教室の黒板とも同じ
    show(
      '<h2 id="sheetTitle">3問とも決まり</h2><p class="day" aria-hidden="true"><b>' + S.dateLine(g.date) + '</b><span>日直　' + g.roster[0].name + '</span></p><ol class="rows">' + rows + '</ol><p class="strong">' + line(shown).replace(/[^・]+$/, '<span style="white-space:nowrap">$&</span>') + '</p>' +
        '<p>' + (g.replay ? 'もう一度遊んだ結果です。記録は最初の1回のままです。' : K.streakLine(streak) + '。') + '<br>あしたの問題は0時にかわります。</p>' +
        '<div class="btns two"><button class="btn plain" data-act="title">タイトルへ</button><button class="btn primary" data-act="endless">どんどん遊ぶ</button></div>',
      { endless: api.startEndless, title: api.goTitle },
      { cls: 'nikki' },
    );
  }

  /** どんどん遊ぶが終わったとき。top = クリアしたいちばん上のレベル。 */
  function over(top, best) {
    const g = api.getGame();
    const n = Math.min(g.cleared, 9);
    const tally = '<ol class="tally" aria-hidden="true">' + ('<li>' + K.markHtml(0) + '</li>').repeat(n) + ('<li>' + K.markHtml(3) + '</li>').repeat(3) + '</ol>';
    const line = g.keep ? 'レベル' + g.level + 'で' + g.cleared + '問決めて、まちがい3回' : g.cleared ? 'レベル' + top + 'までクリア' : 'レベル' + g.level + 'でまちがい3回';
    const note = g.keep ? '' : top >= g.from && top > g.prevBest ? 'さいこう記録です' : best > 0 ? 'さいこう レベル' + best + 'クリア' : '';
    show(
      '<h2 id="sheetTitle">ここまで</h2>' + tally + '<p class="strong">' + line + '</p>' + (note ? '<p>' + note + '</p>' : '') +
        '<div class="btns three"><button class="btn" data-act="title">タイトルへ</button><button class="btn" data-act="answer">正解を見る</button><button class="btn primary" data-act="again">もう一度</button></div>',
      {
        again: api.startEndless,
        title: api.goTitle,
        answer: () => {
          close();
          api.showAnswer();
        },
      },
    );
  }

  function confirmHint(yes) {
    const g = api.getGame();
    const cost = g.mode === 'daily' ? 'この問題に花丸はつかなくなります。' : g.mode === 'endless' ? 'まちがい1回ぶんになります。' : '';
    show(
      '<h2 id="sheetTitle">ひとりだけ教えます</h2><p>だれか1人を正しい席に座らせます。<br>' + cost + '</p>' +
        '<div class="btns two"><button class="btn" data-act="no">やめる</button><button class="btn primary" data-act="yes">教えてもらう</button></div>',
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
      '<h2 id="sheetTitle">ここでやめますか</h2><p>' + (g.cleared ? 'クリアしたレベルの記録は残ります。' : '') + 'この回のつづきは残りません。</p>' +
        '<div class="btns two"><button class="btn" data-act="yes">やめる</button><button class="btn primary" data-act="no">つづける</button></div>',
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
  /** 席のことばは、図の中に書いて見せる。 */
  function chart() {
    const seat = (c, r, t, color) => '<g transform="translate(' + (44 + c * 74) + ' ' + (34 + r * 46) + ')"><path d="M1 2L63 0 65 37 0 39Z"' + (color ? ' stroke="' + color + '"' : '') + '/>' + (t ? '<text x="32" y="25"' + (color ? ' fill="' + color + '"' : '') + '>' + t + '</text>' : '') + '</g>';
    const [P, Y] = ['#ff9db3', '#ffdf70'];
    return (
      '<svg class="chart" viewBox="0 0 380 176" role="img" aria-label="座席の図。上が黒板で前、左が窓、右が廊下"><path d="M90 3L292 2 293 22 90 23Z"/><text x="191" y="19">黒板（前）</text>' +
      '<text x="16" y="90">窓</text><text x="361" y="80">廊</text><text x="361" y="104">下</text>' +
      seat(0, 0, 'かど') + seat(1, 0, 'すぐ前', Y) + seat(2, 0) + seat(3, 0, 'かど') + seat(0, 1, 'となり', P) + seat(1, 1, 'ユイ') + seat(2, 1, 'となり', P) + seat(3, 1) + seat(0, 2, 'かど') + seat(1, 2, 'すぐ後', Y) + seat(2, 2) + seat(3, 2, 'かど') +
      '</svg>'
    );
  }
  function help() {
    const word = (t, d) => '<li><b>' + t + '</b>' + d + '</li>';
    show(
      '<h2 id="sheetTitle">遊び方</h2><p class="lead">生徒をえらんで席に座らせます。<br>ヒントを全部まもれたら「これで決める」。</p>' + chart() + '<ul class="words">' +
        word('となり', '左右にくっついた席だけ') +
        word('より前の列', '黒板に近いほうが前。窓がわか廊下がわかは問いません') +
        word('より窓がわ', '左右だけをくらべます。前か後ろかは問いません') +
        word('あいだ', '左右にならんだ3人のまん中') +
        word('〜か〜', '少なくとも片方が当てはまる') +
        word('ヒントを押す', '関係する生徒と席が光ります。もう一度で「済み」の印、3回目で消えます') +
        '<li class="keys"><b>キーボード</b>矢印 移動、Enter えらぶ・置く、Backspace はずす、Z もどす、R 最初から、H 教えて、D 決める、M 音</li>' +
        '</ul><div class="btns"><button class="btn primary" data-act="ok">とじる</button></div>',
      { ok: close },
      { dismiss: () => {}, cls: 'long' },
    );
  }

  return { close, dismiss, isOpen: () => open, solved, over, confirmHint, confirmLeave, help };
};
