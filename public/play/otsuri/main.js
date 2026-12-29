// おつりぴったり: 画面の切りかえ・「今日の5問」と「どんどん遊ぶ」の進み方・記録・キーボード。
(function (root) {
  'use strict';
  const L = root.OtsuriLogic;
  const V = root.OtsuriView;
  const Store = root.OtsuriStore;
  const Snd = root.OtsuriSound;
  const Play = root.OtsuriPlay;
  const First = root.OtsuriFirst;
  const $ = (id) => document.getElementById(id);
  const MARK = Play.MARK;
  const ABOUT = '財布の小銭をいちばん減らす払い方をさがすパズル';
  const LIVES = 3;
  const HINTS = 3;
  const PER_LEVEL = 2; // 何問ぴったりでレベルが上がるか
  // レベルが変わったときに出す、ひとこと
  const LEVEL_TIPS = [
    '',
    'ちょうど払えば、小銭が減る',
    '多めに出すと、大きい硬貨で返ってくる',
    '1円と5円も同じ考えかたで',
    '5・50・500円でもらえる出し方をさがす',
    'トレーがせまい。むだな1枚をのせない',
    '代金が4けたに',
    '全部は減らせない。得なところから',
    'いちばん少ない払い方は1とおりだけ',
    '財布が重くなる',
    '1万円札も入る',
    'トレーが足りない',
    'いちばん重い財布',
  ];

  let screen = 'title';
  let run = null;
  let t0 = 0; // 考えはじめた時刻（今日の5問の時間をはかる）
  let clock = 0;
  let quitArmed = 0;
  // 'up' = 解くたびにレベルが上がる / 'keep' = 選んだレベルのまま次々に出る
  let pace = Store.load('pace', 'up') === 'keep' ? 'keep' : 'up';
  let startLevel = 1;
  let upLv = 1;
  let upLvChosen = false; // 自分で選ぶまでは、たどり着いた一番上のレベルから始める

  function show(name) {
    screen = name;
    $('app').dataset.screen = name;
    $('title').hidden = name !== 'title';
    $('s-play').hidden = name !== 'play';
    $('s-final').hidden = name !== 'final';
  }
  function marks(g) {
    return g.map((x) => MARK[x]).join('');
  }
  function fmtTime(ms) {
    const s = Math.floor(ms / 1000);
    const m = Math.floor(s / 60);
    return m > 0 ? m + '分' + String(s % 60).padStart(2, '0') + '秒' : (s % 60) + '秒';
  }
  function fmtClock(ms) {
    const s = Math.floor(ms / 1000);
    return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
  }
  function dateLabel(ymd) {
    return Number(ymd.slice(5, 7)) + '月' + Number(ymd.slice(8, 10)) + '日';
  }

  // ---- 音のボタン ----
  const SPEAKER = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z" fill="currentColor"/>';
  function renderSound() {
    const on = Snd.isOn();
    $('b-sound').innerHTML = SPEAKER + (on ? '<path d="M15.5 9a4.2 4.2 0 010 6M18 6.5a7.8 7.8 0 010 11"/>' : '<path d="M16 9.5l5 5M21 9.5l-5 5"/>') + '</svg>';
    $('b-sound').setAttribute('aria-label', on ? '音を消す' : '音を出す');
    $('b-sound-title').textContent = on ? '音 入' : '音 切';
    $('b-sound-title').setAttribute('aria-pressed', on ? 'true' : 'false');
  }
  function toggleSound() {
    Snd.toggle();
    renderSound();
  }

  // ---- タイトル ----
  function partial(ymd) {
    const p = Store.load('run', null);
    if (!p || p.ymd !== ymd || !Array.isArray(p.g) || p.g.length < 1 || p.g.length > 4) return null;
    if (!p.g.every((x) => x === 0 || x === 1 || x === 2)) return null;
    return { g: p.g.slice(), ms: Number(p.ms) || 0, hints: Number(p.hints) || 0 };
  }
  function renderTitle() {
    const today = Store.todayJST();
    const rec = Store.dailyRecord(today);
    const part = partial(today);
    const streak = Store.streak();
    const days = Store.loadDays();
    let d;
    if (rec) d = '今日は済み ' + marks(rec.g);
    else if (part) d = 'つづきから（' + (part.g.length + 1) + '問目）';
    else if (streak === 1) d = '今日で2日続きます';
    else if (streak > 1) d = days.includes(Store.shiftYmd(today, -1)) ? '今日はまだ' : '今日やればつながる';
    else d = 'だれでも同じ問題';
    $('streak-line').hidden = streak < 2;
    $('streak-line').textContent = streak + '日続けています';
    $('daily-status').textContent = d;
    const b = Store.best();
    // 遊ぶレベル（そこまで進んだことがあるときだけ選べる）
    const reached = b ? b.level : 1;
    const opts = [1, 3, 6, 9, 12].filter((lv) => lv === 1 || reached >= lv);
    if (reached > opts[opts.length - 1]) opts.push(reached); // さいこう記録のレベルも選べる
    if (opts.indexOf(startLevel) < 0) startLevel = 1;
    if (!upLvChosen || opts.indexOf(upLv) < 0) upLv = opts[opts.length - 1];
    const shown = pace === 'keep' ? startLevel : upLv;
    if (pace === 'keep') $('endless-status').textContent = 'レベル' + startLevel + 'のまま';
    else $('endless-status').textContent = b && b.score > 0 ? '最高 ' + b.score + '問・レベル' + b.level : 'まちがいは' + LIVES + '回まで';
    for (const x of $('paceSeg').querySelectorAll('button')) x.setAttribute('aria-pressed', String(x.dataset.pace === pace));
    $('fromLabel').textContent = pace === 'keep' ? '遊ぶレベル' : 'はじめるレベル';
    $('fromRow').hidden = opts.length < 2;
    $('fromSeg').innerHTML = opts
      .map((lv) => '<button type="button" data-lv="' + lv + '" aria-pressed="' + (lv === shown) + '" aria-label="レベル' + lv + (pace === 'keep' ? '' : 'から') + '">' + lv + '</button>')
      .join('');
    const SAKI_DAYS = 15; // saki-days.js の日数（tests/otsuri-saki.test.ts が見る）
    const saki = (Store.load('saki', null) || {}).best;
    const past = Array.isArray(saki) ? saki.filter((n) => typeof n === 'number').length : 0;
    $('saki-status').textContent = past ? past + '/' + SAKI_DAYS + '日' : '先を読んで払う';
    // 年末年始は、まだ終わっていない人に「年を越す」を。終わった人と、松の内のあとは、今日の5問を
    const now = past < SAKI_DAYS && today <= '2027-01-15' ? 'b-saki' : rec ? 'b-endless' : 'b-daily';
    for (const id of ['b-saki', 'b-daily', 'b-endless']) $(id).classList.toggle('main', id === now);
    renderSound();
  }
  // ---- 遊び方の紙 ----
  function openSheet() {
    First.example($('sheet-eg'));
    $('sheet').hidden = false;
    $('sheet-ok').focus({ preventScroll: true });
  }
  function closeSheet() {
    $('sheet').hidden = true;
  }
  // はじめての人には、紙を読ませずに、60円の買い物を2回（first.js）。終わったら、選んだほうへ進む
  function begin(go, name) {
    const seen = Store.load('rules', 0) || Store.loadDays().length > 0 || Store.best() || Store.load('runs', 0) || Store.load('run', null) || Store.load('daily', null);
    if (seen) return go();
    First.start();
    run = { mode: 'lesson', go, name };
    show('play');
    Play.load(First.PUZZLE, { lesson: true });
  }
  function endLesson() {
    if (!run || run.mode !== 'lesson') return;
    const go = run.go;
    First.hide();
    Store.save('rules', 1);
    go();
  }
  function goTitle() {
    First.hide();
    stopClock();
    run = null;
    Play.state.token++;
    Play.state.phase = 'idle';
    renderTitle();
    show('title');
  }

  // ---- 時間（今日の5問だけ。考えている間だけ進む） ----
  function startClock() {
    stopClock();
    t0 = performance.now();
    clock = setInterval(renderBar, 500);
  }
  function stopClock() {
    if (clock) clearInterval(clock);
    clock = 0;
    if (t0 && run && run.mode === 'daily' && !Play.state.retry) run.ms += performance.now() - t0;
    t0 = 0;
  }

  // ---- 上の帯 ----
  function renderBar() {
    if (!run) return;
    const prog = $('prog');
    let html;
    if (run.mode === 'lesson') {
      html = '<span>はじめの買い物</span>';
      $('b-hint').textContent = 'とばす';
    } else if (run.mode === 'daily') {
      const now = Play.state.phase === 'verdict' ? -1 : run.index;
      const dots = [0, 1, 2, 3, 4]
        .map((k) => {
          const g = run.grades[k];
          return '<span class="dot' + (g !== undefined ? ' g' + g : k === now ? ' now' : '') + '">' + (g !== undefined ? MARK[g] : '') + '</span>';
        })
        .join('');
      const ms = run.ms + (t0 && !Play.state.retry ? performance.now() - t0 : 0);
      html = '<span class="dots" role="img" aria-label="5問中 ' + (run.index + 1) + '問目">' + dots + '</span><span class="time">' + fmtClock(ms) + '</span>';
      $('b-hint').textContent = 'ヒント';
    } else {
      let lives = '';
      for (let k = 0; k < LIVES; k++) lives += '<span class="life' + (k < run.lives ? '' : ' lost') + '"></span>';
      const head = 'レベル' + run.level + (run.keep ? '・' + (run.index + 1) + '問目' : '');
      const dotsHtml = '<span class="dots" role="img" aria-label="' + (run.keep ? '続けてまちがえてよいのは あと' : 'まちがえてよいのは あと') + run.lives + '回">' + lives + '</span>';
      html = run.keep
        ? '<span class="kp-row"><span>どんどん遊ぶ</span> ' + dotsHtml + '</span><span class="kp-row"><span>' + head + '</span> <span class="time">' + run.score + '問</span></span>'
        : '<span>' + head + '</span>' + dotsHtml + '<span class="time">' + run.score + '問</span>';
      $('b-hint').textContent = 'ヒント ' + run.hints;
    }
    prog.classList.toggle('keep', run.mode === 'endless' && !!run.keep);
    // innerHTML は読みくらべない（phrase.js が <wbr> を足すので、毎回ちがって見える）
    if (prog.shownHtml !== html) prog.innerHTML = prog.shownHtml = html;
  }

  /**
   * おわりの硬貨。ポスターのように、大きな1枚に数をきざみ、まわりに小さいのを置く。
   * marks があれば、5つのくぼみに1問ずつ。ぴったりの問だけ、硬貨がすきまなくはまる。
   */
  function layCoins(n, marks, side) {
    const box = $('f-coins');
    box.textContent = '';
    const big = V.el('span', 'medal ag giant');
    big.append(V.el('i', '', 'ぴったり'), V.el('b', n > 99 ? 'long' : '', String(n)), V.el('i', '', '問'));
    box.appendChild(big);
    if (marks) {
      marks.forEach((g, k) => {
        const w = V.stamped(String(k + 1), g);
        w.classList.add('at' + k);
        w.querySelector('.medal').className = 'medal ' + ['cu', 'ag', 'cu', 'au', 'ag'][k];
        box.appendChild(w);
      });
      return;
    }
    const lv = V.el('span', 'medal cu level');
    lv.append(V.el('i', '', 'レベル'), V.el('b', '', String(side)));
    const last = V.stamped('　', 0);
    last.classList.add('spare');
    last.querySelector('.medal').className = 'medal au';
    box.append(lv, last);
  }

  // ---- 今日の5問 ----
  function startDaily() {
    const ymd = Store.todayJST();
    const rec = Store.dailyRecord(ymd);
    const part = rec ? null : partial(ymd);
    run = { mode: 'daily', ymd, index: part ? part.g.length : 0, grades: part ? part.g : [], ms: part ? part.ms : 0, hints: part ? part.hints : 0, practice: !!rec };
    show('play');
    Play.load(L.dailyPuzzle(ymd, run.index), { tip: rec ? 'もう一度。記録は1回目のままです' : '' });
    startClock();
  }
  function finishDaily() {
    stopClock();
    if (!run.practice) {
      Store.saveDailyRecord(run.ymd, { g: run.grades.slice(0, 5), ms: Math.round(run.ms), hints: run.hints });
      Store.markDay(run.ymd);
      Store.remove('run');
    }
    Store.publishRecord();
    const rec = Store.dailyRecord(run.ymd) || { g: run.grades, ms: run.ms, hints: run.hints };
    const streak = Store.streak();
    const perfect = rec.g.filter((g) => g === 0).length;
    Store.postResult(
      ['おつりぴったり ' + dateLabel(run.ymd) + 'の5問', marks(rec.g) + ' ぴったり' + perfect + '問・' + fmtTime(rec.ms), streak >= 2 ? streak + '日続けています' : ABOUT].join('\n'),
      { n: perfect, marks: rec.g }
    );
    // 画面
    const mine = run.grades;
    const minePerfect = mine.filter((g) => g === 0).length;
    $('f-head').textContent = '今日の5問・' + dateLabel(run.ymd);
    const card = $('f-card');
    card.textContent = '';
    layCoins(minePerfect, mine);
    card.appendChild(V.el('p', 'sr', '5問中 ぴったり' + minePerfect + '問。' + mine.map((g, k) => k + 1 + '問目 ' + ['ぴったり', 'おしい', 'まだ減らせた'][g]).join('、')));
    if (minePerfect < mine.length) card.appendChild(V.el('p', '', 'はまっていない硬貨は、まだ小銭を減らせた問題です。'));
    card.appendChild(V.el('p', '', 'かかった時間 ' + fmtTime(run.ms) + (run.hints ? '・ヒント' + run.hints + '回' : '')));
    if (run.practice) card.appendChild(V.el('p', 'mutel', '記録は1回目のまま（' + marks(rec.g) + '・' + fmtTime(rec.ms) + '）'));
    card.appendChild(V.el('p', '', Store.streakLine(streak) + '。'));
    card.appendChild(V.el('p', '', 'あしたの問題は0時にかわります。'));
    $('f-main').textContent = 'どんどん遊ぶ';
    $('f-main').onclick = startEndless;
    $('f-sub').textContent = 'もう一度';
    $('f-sub').onclick = startDaily;
    show('final');
    if (minePerfect === 5) Snd.levelUp();
  }

  // ---- どんどん遊ぶ ----
  function startEndless() {
    const count = (Store.load('runs', 0) || 0) + 1;
    Store.save('runs', count);
    const keep = pace === 'keep';
    const lv = keep ? startLevel : upLv;
    run = { mode: 'endless', keep, seed: Date.now().toString(36) + '-' + count, index: 0, level: lv, up: 0, score: 0, lives: LIVES, hints: HINTS, tipFor: lv };
    show('play');
    Play.load(L.generate(run.level, run.seed + '#0'), { tip: 'レベル' + lv + (LEVEL_TIPS[lv] ? '　' + LEVEL_TIPS[lv] : '') });
  }
  function saveBest() {
    const b = Store.best();
    if (run.keep) return { isNew: false, before: b }; // このままの結果は、上げていく記録に混ぜない
    const isNew = run.score > 0 && (!b || run.score > b.score);
    if (isNew) {
      Store.save('best', { score: run.score, level: run.level });
      upLvChosen = false;
    }
    return { isNew, before: b };
  }
  function finishEndless() {
    const { isNew, before } = saveBest();
    Store.publishRecord();
    $('f-head').textContent = 'どんどん遊ぶ';
    layCoins(run.score, null, run.level);
    const card = $('f-card');
    card.textContent = '';
    if (run.keep) {
      Store.postResult(['おつりぴったり レベル' + run.level + 'のまま', run.score + '問ぴったり', ABOUT].join('\n'), { n: run.score, small: ['レベル', String(run.level)] });
      card.appendChild(V.el('p', '', 'レベル' + run.level + 'の' + (run.index + 1) + '問目で、' + LIVES + '回つづけてまちがい。ぴったりは' + run.score + '問でした。'));
      $('f-main').textContent = 'もう一度（レベル' + run.level + 'のまま）';
      $('f-main').onclick = startEndless;
      $('f-sub').textContent = '今日の5問';
      $('f-sub').onclick = startDaily;
      show('final');
      return;
    }
    Store.postResult(['おつりぴったり どんどん遊ぶ', 'ぴったり' + run.score + '問・レベル' + run.level + 'まで', ABOUT].join('\n'), { n: run.score, small: ['レベル', String(run.level)] });
    card.appendChild(V.el('p', '', 'ぴったり' + run.score + '問、レベル' + run.level + 'まで進みました。'));
    if (isNew) {
      const p = V.el('p');
      p.appendChild(V.el('span', 'newbest', before ? '新記録（これまでは' + before.score + '問）' : 'はじめての記録'));
      card.appendChild(p);
    } else if (before) {
      card.appendChild(V.el('p', 'mutel', '最高は' + before.score + '問、レベル' + before.level + '。'));
    }
    $('f-main').textContent = 'もう一度';
    $('f-main').onclick = startEndless;
    $('f-sub').textContent = '今日の5問';
    $('f-sub').onclick = startDaily;
    show('final');
    if (isNew) Snd.levelUp();
  }

  // ---- 1問の中から呼ばれる ----
  const hooks = {
    bar: renderBar,
    paid: stopClock,
    skip: endLesson,
    onward: () => run.name + 'へ',
    useHint() {
      if (run.mode === 'endless') {
        if (run.hints <= 0) return false;
        run.hints--;
      } else {
        run.hints++;
      }
      return true;
    },
    // 採点が出た。次のボタンの文を返す
    graded(g, e, retry) {
      if (retry) return { nextLabel: nextLabel() };
      if (run.mode === 'daily') {
        run.grades[run.index] = g;
        if (!run.practice) Store.save('run', { ymd: run.ymd, g: run.grades, ms: Math.round(run.ms), hints: run.hints });
        return { nextLabel: nextLabel() };
      }
      const info = {};
      if (g === 0) {
        run.score++;
        run.up++;
        if (run.keep) {
          run.lives = LIVES; // このままのときは、続けてまちがえたときだけ数える
        } else if (run.up >= PER_LEVEL) {
          run.level++;
          run.up = 0;
          info.note = 'レベル' + run.level + 'へ';
          info.noteKind = 'up';
          setTimeout(() => Snd.levelUp(), 520);
        }
      } else {
        run.lives--;
        info.note = (run.keep ? 'つづけてまちがい ' : 'まちがい ') + (LIVES - run.lives) + '/' + LIVES;
      }
      info.nextLabel = nextLabel();
      return info;
    },
    next() {
      if (run.mode === 'lesson') return endLesson();
      if (run.mode === 'daily') {
        if (run.grades.length >= 5) return finishDaily();
        run.index = run.grades.length;
        Play.load(L.dailyPuzzle(run.ymd, run.index));
        startClock();
        return;
      }
      if (run.lives <= 0) return finishEndless();
      run.index++;
      let tip = '';
      if (run.tipFor !== run.level) {
        run.tipFor = run.level;
        tip = 'レベル' + run.level + (LEVEL_TIPS[run.level] ? '　' + LEVEL_TIPS[run.level] : '');
      }
      Play.load(L.generate(run.level, run.seed + '#' + run.index), { tip });
    },
  };
  function nextLabel() {
    if (run.mode === 'daily') return run.grades.length >= 5 ? '結果を見る' : '次の問題';
    if (run.lives <= 0) return '結果を見る';
    return run.keep ? '次の問題へ（レベル' + run.level + 'のまま）' : '次の問題';
  }

  // やめる: 2回押すと動く（うっかり押しても消えない）
  function quit() {
    if (run && run.mode === 'lesson') return goTitle();
    const now = Date.now();
    if (now - quitArmed > 2600) {
      quitArmed = now;
      Play.toast('もう一度押すと、やめてタイトルへ', '', 2600);
      Play.say('もう一度押すと、やめてタイトルへもどります');
      return;
    }
    quitArmed = 0;
    if (run && run.mode === 'endless') {
      saveBest();
      Store.publishRecord();
    }
    stopClock();
    goTitle();
  }

  // ---- キーボード ----
  // Space / Enter は、キーボードで選んだボタンがあればそのボタンを押す。なければ「のせる」「払う」。
  function chosenButton() {
    const a = document.activeElement;
    if (!a || a.tagName !== 'BUTTON' || a.classList.contains('pile')) return null;
    try {
      return a.matches(':focus-visible') ? a : null;
    } catch (e) {
      return null;
    }
  }
  function onKey(e) {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const k = e.key;
    const arrows = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
    if (arrows[k]) e.preventDefault(); // ページが動かないように
    const isGo = k === ' ' || k === 'Enter';
    if (isGo && chosenButton()) return; // ブラウザがそのボタンを押す
    if (k === ' ') e.preventDefault();
    if (e.repeat && isGo) return;
    if (!$('sheet').hidden) {
      if (arrows[k]) return;
      if (k === 'Escape' || isGo) {
        e.preventDefault();
        closeSheet();
      }
      return;
    }
    if (k === 'm' || k === 'M') return toggleSound();
    if (screen === 'title') {
      if (arrows[k]) (document.activeElement === $('b-daily') ? $('b-endless') : document.activeElement === $('b-endless') ? $('b-saki') : $('b-daily')).focus();
      else if (isGo) {
        e.preventDefault();
        begin(startDaily, '今日の5問');
      }
      return;
    }
    if (screen === 'final') {
      if (isGo) {
        e.preventDefault();
        $('f-main').click();
      }
      return;
    }
    const phase = Play.state.phase;
    if (phase === 'verdict') {
      if (isGo || k === 'n' || k === 'N') {
        e.preventDefault();
        if ($('b-next').hidden) Play.retry();
        else Play.next();
      } else if (k === 'r' || k === 'R') {
        if (!$('b-retry').hidden) Play.retry();
      } else if (k === 'a' || k === 'A') {
        if (!$('b-answer').hidden) Play.showAnswer();
      }
      return;
    }
    if (phase !== 'pick') return;
    if (arrows[k]) Play.moveCursor(arrows[k][0], arrows[k][1]);
    else if (k === ' ') Play.addAtCursor();
    else if (k === 'Enter') {
      e.preventDefault();
      Play.pay();
    } else if (k === 'z' || k === 'Z' || k === 'Backspace') {
      e.preventDefault();
      Play.undo();
    } else if (k === 'r' || k === 'R' || k === 'Delete') Play.clear();
    else if ((k === 'h' || k === 'H') && run.mode !== 'lesson') Play.hint();
  }
  function onKeyUp(e) {
    // Space を自分で処理したとき、ブラウザがもう一度ボタンを押さないように
    if (e.key === ' ' && !chosenButton()) e.preventDefault();
  }

  // 友だちから「財布ひとつ」の1日がとどいたら、その日へ（#home は、そこから帰ってきたとき）
  try {
    const sent = root.location.hash === '#home' ? null : /^#saifu-hitotsu-de=(\d{4}(?:-\d+){0,2})$/.exec(root.location.hash || root.parent.location.hash);
    if (sent) return root.location.replace('saki.html#' + sent[1]);
  } catch (e) {}

  // ---- はじめる ----
  Play.init(hooks);
  $('b-daily').addEventListener('click', () => begin(startDaily, '今日の5問'));
  $('b-saki').addEventListener('click', () => root.location.replace('saki.html'));
  $('b-endless').addEventListener('click', () => begin(startEndless, 'レベル1'));
  $('b-help').addEventListener('click', openSheet);
  $('sheet-ok').addEventListener('click', closeSheet);
  $('paceSeg').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    pace = b.dataset.pace === 'keep' ? 'keep' : 'up';
    Store.save('pace', pace);
    renderTitle();
    const again = $('paceSeg').querySelector('[data-pace="' + pace + '"]');
    if (again) again.focus();
  });
  $('fromSeg').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    const lv = Number(b.dataset.lv) || 1;
    if (pace === 'keep') startLevel = lv;
    else {
      upLv = lv;
      upLvChosen = true;
    }
    renderTitle();
    const again = $('fromSeg').querySelector('[data-lv="' + lv + '"]');
    if (again) again.focus();
  });
  $('b-sound').addEventListener('click', toggleSound);
  $('b-sound-title').addEventListener('click', toggleSound);
  $('b-quit').addEventListener('click', quit);
  $('f-title').addEventListener('click', goTitle);
  window.addEventListener('keydown', onKey);
  window.addEventListener('keyup', onKeyUp);
  document.addEventListener('visibilitychange', () => {
    if (!run || run.mode !== 'daily' || screen !== 'play' || Play.state.phase !== 'pick') return;
    if (document.hidden) stopClock();
    else startClock();
  });
  Store.publishRecord();
  goTitle();
})(window);
