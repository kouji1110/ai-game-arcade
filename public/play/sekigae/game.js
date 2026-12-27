// 席替え: 画面の動き。問題づくりは logic.js、保存・音・顔の絵は kit.js、結果の紙は sheets.js、ドラッグとキーボードは input.js。
(function () {
  'use strict';
  const L = window.SekigaeLogic;
  const K = window.SekigaeKit;
  const $ = (id) => document.getElementById(id);
  const app = $('app');
  const seatsEl = $('seats');
  const trayEl = $('tray');
  const cluesEl = $('clues');
  const roomEl = $('room');

  const DAILY_TIERS = [2, 4, 5]; // 6席・9席・12席
  const LEVEL_TIERS = [1, 2, 3, 3, 4, 5, 5, 6, 6]; // これより上は 7
  const MAX_MISS = 3;
  const tierOfLevel = (lv) => LEVEL_TIERS[lv - 1] || L.MAX_TIER;
  const seatsOfTier = (t) => (t === 0 ? 4 : L.TIERS[t].R * L.TIERS[t].C);

  let game = null; // いまの遊び方（今日の問題・どんどん・れんしゅう）
  let cur = null; // いまの1問
  let startLevel = 1;
  let upLv = 1;
  let upLvChosen = false; // 自分で選ぶまでは、たどり着いた一番上のレベルから始める
  // 'up' = 解くたびにレベルが上がる / 'keep' = 選んだレベルのまま次々に出る
  let pace = 'up';
  try {
    if (localStorage.getItem('sekigae:pace') === 'keep') pace = 'keep';
  } catch (e) {}
  let toastTimer = 0;

  // ---------- 問題を用意する ----------
  const cache = {};
  function puzzleFor(seed, tier, roster) {
    const key = seed + ':' + tier;
    if (!cache[key]) {
      const n = seatsOfTier(tier);
      cache[key] = L.generate(seed, tier, roster.slice(0, n).map((s) => s.glasses));
    }
    return cache[key];
  }
  function dailyBase(ymd) {
    return L.hash32(parseInt(ymd.replace(/-/g, ''), 10));
  }
  function dailyPuzzle(i) {
    return puzzleFor(L.hash32(game.base + 7919 * (i + 1)), DAILY_TIERS[i], game.roster);
  }
  // 同じレベルのままでも毎回ちがう問題になるよう、何問目かも種にまぜる
  function endlessPuzzle(level, n) {
    return puzzleFor(L.hash32(game.base + 7919 * level + 15485863 * (n || 0)), tierOfLevel(level), game.roster);
  }
  // 次の問題を、手のあいている間に作っておく
  function warmNext() {
    const g = game;
    setTimeout(() => {
      if (game !== g || !g) return;
      if (g.mode === 'daily' && g.idx + 1 < 3) dailyPuzzle(g.idx + 1);
      if (g.mode === 'endless') {
        if (g.keep) endlessPuzzle(g.level, g.cleared + 1);
        else endlessPuzzle(g.level + 1);
      }
    }, 500);
  }

  // ---------- 画面の切りかえ ----------
  function setScreen(name) {
    app.dataset.screen = name;
  }
  function toast(text, kind) {
    const el = $('toast');
    el.textContent = text;
    el.className = 'toast on' + (kind ? ' ' + kind : '');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      el.className = 'toast' + (kind ? ' ' + kind : '');
    }, 2400);
  }
  function hideToast() {
    clearTimeout(toastTimer);
    $('toast').classList.remove('on');
  }
  function kick(el, cls) {
    if (!el) return;
    el.classList.remove(cls);
    void el.offsetWidth;
    el.classList.add(cls);
    setTimeout(() => el.classList.remove(cls), 600);
  }
  /** 黒板消しが、座席の図をひとふきする。 */
  function wipe() {
    const old = roomEl.querySelector('.wipe');
    if (old) old.remove();
    const d = document.createElement('i');
    d.className = 'duster wipe';
    roomEl.appendChild(d);
    setTimeout(() => d.remove(), 520);
  }
  const count = (n) => (n <= 9 ? n + 'つ' : n + 'こ');
  /** できないことをしたとき: 揺らして、短い文を出す。 */
  function nope(el, text) {
    kick(el, 'nope');
    K.sfx('no');
    if (text) toast(text);
  }

  // ---------- タイトル ----------
  function renderTitle() {
    const ymd = K.jstYmd();
    const d = K.loadDaily(ymd);
    const best = K.loadBest();
    let sub = '3問・だれでも同じ問題';
    if (d.finished) {
      const t = d.done.reduce((a, r) => a + r.t, 0);
      sub = '今日は済み ' + d.done.map((r) => K.MARKS[K.markOf(r)]).join('') + '・' + K.fmtClock(t);
    } else if (d.done.length) sub = 'つづきから（' + (d.done.length + 1) + '問目）';
    $('dailySub').textContent = sub;
    $('goDaily').classList.toggle('main', !d.finished);
    $('goEndless').classList.toggle('main', d.finished);
    // はじめるレベル（そこまでクリアしたことがあるときだけ選べる）
    const opts = [1, 3, 6, 8, 10].filter((lv) => lv === 1 || best >= lv);
    if (best > opts[opts.length - 1]) opts.push(best); // さいこう記録のレベルも選べる
    if (opts.indexOf(startLevel) < 0) startLevel = 1;
    if (!upLvChosen || opts.indexOf(upLv) < 0) upLv = opts[opts.length - 1];
    const shown = pace === 'keep' ? startLevel : upLv;
    if (pace === 'keep') $('endlessSub').textContent = 'レベル' + startLevel + 'のまま';
    else $('endlessSub').textContent = best > 0 ? 'さいこう レベル' + best : 'まちがい3回まで';
    for (const b of $('paceSeg').querySelectorAll('button')) b.setAttribute('aria-pressed', String(b.dataset.pace === pace));
    $('fromLabel').textContent = pace === 'keep' ? '遊ぶレベル' : 'はじめるレベル';
    $('fromRow').hidden = opts.length < 2;
    $('fromSeg').innerHTML = opts
      .map((lv) => '<button data-lv="' + lv + '" aria-pressed="' + (lv === shown) + '" aria-label="レベル' + lv + (pace === 'keep' ? '' : 'から') + '">' + lv + '</button>')
      .join('');
    const days = K.loadDays();
    const st = K.currentStreak();
    const line = $('streakLine');
    line.hidden = !days.length;
    if (st >= 2) line.textContent = st + '日続けています';
    else if (days.indexOf(ymd) >= 0) line.textContent = '今日が1日目';
    else line.hidden = true;
    renderSound();
  }
  function renderSound() {
    const on = K.isSoundOn();
    $('btnSound').setAttribute('aria-pressed', String(on));
    $('btnSound').setAttribute('aria-label', on ? '音を消す' : '音を出す');
    $('titleSound').setAttribute('aria-pressed', String(on));
    $('titleSound').textContent = on ? '音 入' : '音 切';
  }
  function toggleSound() {
    K.setSound(!K.isSoundOn());
    renderSound();
    K.sfx('pick');
  }
  function goTitle() {
    game = null;
    cur = null;
    S.close();
    hideToast();
    renderTitle();
    setScreen('title');
  }

  // ---------- 遊び方ごとの始め方 ----------
  function begin(mode) {
    if (!K.lsGet('sekigae:seen')) return startTutorial(mode);
    if (mode === 'daily') startDaily();
    else startEndless();
  }
  function startTutorial(then) {
    K.lsSet('sekigae:seen', '1');
    game = { mode: 'tutorial', then: then || null, roster: L.makeRoster(20261215).slice(0, 4).map((s) => Object.assign({}, s, { glasses: false })) };
    startPuzzle(L.tutorial());
  }
  function startDaily() {
    const ymd = K.jstYmd();
    const d = K.loadDaily(ymd);
    const base = dailyBase(ymd);
    game = { mode: 'daily', date: ymd, base, roster: L.makeRoster(base), replay: d.finished, results: d.finished ? [] : d.done.slice() };
    game.idx = game.results.length;
    const p = dailyPuzzle(game.idx);
    startPuzzle(p);
    if (!game.replay && d.cur && d.cur.i === game.idx) {
      cur.misses = d.cur.m;
      cur.hints = d.cur.h;
      updateBar();
    }
  }
  function startEndless() {
    const base = L.hash32((Date.now() ^ Math.floor(performance.now() * 1000)) >>> 0);
    const lv0 = pace === 'keep' ? startLevel : upLv;
    game = { mode: 'endless', keep: pace === 'keep', base, roster: L.makeRoster(base), level: lv0, misses: 0, cleared: 0, from: lv0, prevBest: K.loadBest() };
    startPuzzle(endlessPuzzle(game.level, 0));
  }

  // ---------- 1問を始める ----------
  function startPuzzle(puzzle) {
    const n = puzzle.N;
    cur = {
      puzzle,
      roster: game.roster.slice(0, n),
      pos: new Array(n).fill(-1),
      locked: new Array(n).fill(false),
      done: puzzle.clues.map(() => false),
      bad: {},
      wasbad: {},
      sel: -1,
      focus: -1,
      dragS: -1,
      misses: 0,
      hints: 0,
      elapsed: 0,
      solved: false,
      review: false,
      hist: [],
      page: 0,
      seatKey: [],
      trayKey: '',
    };
    S.close();
    hideToast();
    roomEl.classList.remove('solved');
    $('boardText').textContent = '黒板';
    seatsEl.style.setProperty('--cols', puzzle.C);
    seatsEl.innerHTML = '';
    for (let s = 0; s < n; s++) {
      const b = document.createElement('button');
      b.className = 'seat';
      b.dataset.seat = s;
      b.style.setProperty('--i', s);
      seatsEl.appendChild(b);
    }
    cluesEl.innerHTML = puzzle.clues
      .map((cl, i) => {
        const txt = L.clueParts(cl)
          .map((p) => (typeof p === 'string' ? p.replace(/廊下がわ|窓ぎわ/, '<span class="nw">$&</span>') : '<b class="n" style="--who:' + cur.roster[p.s].color + '">' + K.face(cur.roster[p.s]) + cur.roster[p.s].name + '</b>'))
          .join('');
        return '<li class="clue" data-i="' + i + '"><button class="clue-main" data-i="' + i + '"><span class="x" aria-hidden="true"></span><span class="txt">' + txt + '</span></button></li>';
      })
      .join('');
    $('clueCount').textContent = count(puzzle.clues.length);
    setScreen('play');
    layout();
    update();
    lastTick = performance.now();
    warmNext();
  }

  // ---------- 表示を今の状態に合わせる ----------
  function occupants() {
    const who = new Array(cur.puzzle.N).fill(-1);
    cur.pos.forEach((seat, s) => {
      if (seat >= 0) who[seat] = s;
    });
    return who;
  }
  function seatLabel(seat) {
    const C = cur.puzzle.C;
    return '前から' + (((seat / C) | 0) + 1) + '番目、窓から' + ((seat % C) + 1) + '番目の席';
  }
  function tokHtml(s, happy) {
    return '<span class="tok">' + K.face(cur.roster[s], happy) + '<span class="nm">' + cur.roster[s].name + '</span></span>';
  }
  function update(popSeats) {
    const p = cur.puzzle;
    const who = occupants();
    const fc = cur.focus >= 0 ? p.clues[cur.focus] : null;
    const hl = fc ? L.students(fc) : [];
    // 選んだ子と、同じヒントに出てくる子
    const kin = [];
    if (!fc && cur.sel >= 0 && !cur.solved) p.clues.forEach((cl) => {
      const who = L.students(cl);
      if (who.indexOf(cur.sel) >= 0) who.forEach((s) => s !== cur.sel && kin.indexOf(s) < 0 && kin.push(s));
    });
    const mask = fc ? L.seatMask(fc, p.R, p.C) : 0;
    // 席
    for (let seat = 0; seat < p.N; seat++) {
      const el = seatsEl.children[seat];
      const s = who[seat];
      const key = s + (cur.solved ? 'h' : '');
      if (cur.seatKey[seat] !== key) {
        cur.seatKey[seat] = key;
        el.innerHTML = s >= 0 ? tokHtml(s, cur.solved) : '';
      }
      el.className =
        'seat' + (s >= 0 ? ' has' : '') + (s >= 0 && s === cur.sel ? ' sel' : '') + (s >= 0 && hl.indexOf(s) >= 0 ? ' hl' : '') + (s >= 0 && kin.indexOf(s) >= 0 ? ' kin' : '') + ((mask >> seat) & 1 ? ' cand' : '') +
        (s >= 0 && cur.locked[s] ? ' lock' : '') + (s >= 0 && s === cur.dragS ? ' ghost' : '') + (popSeats && popSeats.indexOf(seat) >= 0 ? ' pop' : '');
      el.setAttribute('aria-label', seatLabel(seat) + '。' + (s >= 0 ? cur.roster[s].name + (cur.locked[s] ? '（決まり）' : '') : 'あいています'));
      el.setAttribute('aria-pressed', String(s >= 0 && s === cur.sel));
    }
    roomEl.classList.toggle('picking', cur.sel >= 0 && !cur.solved);
    // まだ座っていない生徒
    const out = [];
    cur.pos.forEach((seat, s) => {
      if (seat < 0) out.push(s);
    });
    const back = cur.sel >= 0 && cur.pos[cur.sel] >= 0;
    const nBad = Object.keys(cur.bad).length;
    const tkey = out.join(',') + (back ? 'b' : '') + (cur.solved || cur.review ? 'e' : '') + 'x' + nBad;
    if (cur.trayKey !== tkey) {
      const active = document.activeElement;
      const hadFocus = active && trayEl.contains(active) ? active.dataset.s : null;
      cur.trayKey = tkey;
      // 座った子の所は空けておく。列がつまると、つぎに押す子が指の下で入れかわる
      const seatAll = out.length ? cur.pos.map((_, s) => s) : [];
      let html = seatAll.map((s) => (cur.pos[s] < 0 ? '<button class="tb" data-s="' + s + '">' + tokHtml(s) + '</button>' : '<span class="tb gone" aria-hidden="true"></span>')).join('');
      if (back) html += '<button class="tb back" data-back="1">席からはずす</button>';
      if (!html && nBad) html = '<span class="empty ng">ヒント' + count(nBad) + 'に合っていません</span>';
      else if (!html) html = '<span class="empty">' + (cur.solved || cur.review ? '' : '全員、席につきました') + '</span>';
      trayEl.innerHTML = html;
      if (hadFocus !== null) {
        const again = trayEl.querySelector('[data-s="' + hadFocus + '"]') || trayEl.querySelector('button');
        if (again) again.focus();
      }
    }
    Array.prototype.forEach.call(trayEl.querySelectorAll('.tb[data-s]'), (el) => {
      const s = +el.dataset.s;
      el.className = 'tb' + (s === cur.sel ? ' sel' : '') + (hl.indexOf(s) >= 0 ? ' hl' : '') + (kin.indexOf(s) >= 0 ? ' kin' : '') + (s === cur.dragS ? ' ghost' : '');
      el.setAttribute('aria-label', cur.roster[s].name + '（まだ座っていない）');
      el.setAttribute('aria-pressed', String(s === cur.sel));
    });
    // ヒント
    p.clues.forEach((cl, i) => {
      const li = cluesEl.children[i];
      const rel = cur.sel >= 0 && L.students(cl).indexOf(cur.sel) >= 0;
      const cls = 'clue' + (cur.done[i] ? ' done' : '') + (cur.bad[i] ? ' bad' : cur.wasbad[i] ? ' wasbad' : '') + (rel ? ' rel' : '') + (i === cur.focus ? ' focus' : '');
      if (li.className !== cls) li.className = cls;
      li.firstChild.setAttribute('aria-description', cur.done[i] ? '済みの印' : '');
    });
    updateBar();
    if (game.mode === 'tutorial') renderCoach();
  }
  function updateBar() {
    const p = cur.puzzle;
    const left = cur.pos.filter((x) => x < 0).length;
    let label = 'れんしゅう';
    let miss = '';
    if (game.mode === 'daily') {
      label = '今日の問題 ' + (game.idx + 1) + '/3';
      miss = 'まちがい ' + cur.misses;
    } else if (game.mode === 'endless') {
      label = 'レベル ' + game.level + (game.keep ? '・' + (game.cleared + 1) + '問目' : '');
      miss = 'まちがい';
      for (let i = 0; i < MAX_MISS; i++) miss += '<i' + (i < game.misses ? ' class="on"' : '') + '></i>';
    }
    $('modeLabel').textContent = label;
    $('subLabel').textContent = p.N + '席' + (game.mode === 'daily' && game.replay ? '・もう一度' : '');
    $('missBox').innerHTML = miss;
    $('missBox').setAttribute('aria-label', game.mode === 'endless' ? 'まちがい ' + game.misses + (game.keep ? '回（この問題で3回でおしまい）' : '回（3回でおしまい）') : miss);
    $('timeBox').textContent = K.fmtClock(cur.elapsed / 1000);
    $('coach').hidden = game.mode !== 'tutorial';
    const dec = $('btnDecide');
    const waiting = left > 0 && !cur.review;
    if (dec.classList.contains('wait') && !waiting && !cur.review) kick(dec, 'ready');
    dec.classList.toggle('wait', waiting);
    $('decideText').textContent = cur.review ? (game.mode === 'endless' ? 'もう一度' : 'タイトルへ') : 'これで決める';
    $('decideSub').textContent = waiting ? 'あと' + left + '人' : '';
    $('btnUndo').classList.toggle('off', !cur.hist.length || cur.review || cur.solved);
    $('btnReset').classList.toggle('off', left === p.N || cur.review || cur.solved);
    $('btnHint').classList.toggle('off', cur.review || cur.solved);
    $('actions').classList.toggle('hide', cur.solved);
  }
  function renderCoach() {
    const p = cur.puzzle;
    const name = (s) => cur.roster[s].name;
    const left = cur.pos.filter((x) => x < 0).length;
    let html = '';
    if (cur.solved) html = 'できました。';
    else if (L.violations(p, cur.pos).length) html = 'ヒントに合っていない席があります。<b>生徒をえらんで、別の席をタップ</b>すると動かせます。';
    else if (cur.pos[0] < 0) html = 'ヒント「' + L.clueText(p.clues[0], cur.roster) + '」。<b>' + name(0) + 'をタップして、左上の席をタップ。</b>';
    else if (cur.pos[1] < 0) html = 'つぎは「' + L.clueText(p.clues[1], cur.roster) + '」。<b>「となり」は左右</b>のことです。';
    else if (cur.pos[2] < 0) html = '「' + L.clueText(p.clues[2], cur.roster) + '」。<b>同じ縦の列の、1つ後ろ</b>です。';
    else if (left) html = 'ヒントにいない' + name(3) + 'は、<b>あいている席</b>へ。';
    else html = '全員すわりました。<b>「これで決める」</b>を押します。';
    $('coach').innerHTML = html;
  }

  // ---------- 動かす ----------
  function pushHist() {
    cur.hist.push(cur.pos.slice());
    if (cur.hist.length > 300) cur.hist.shift();
  }
  function staleBad() {
    Object.keys(cur.bad).forEach((k) => (cur.wasbad[k] = true));
    cur.bad = {};
  }
  function seatEl(seat) {
    return seat >= 0 ? seatsEl.children[seat] : trayEl;
  }
  /** 生徒 s を席 seat（-1 は「席からはずす」）へ。先にいた人とは入れかわる。 */
  function moveStudent(s, seat) {
    if (cur.solved || cur.review) return false;
    const from = cur.pos[s];
    if (cur.locked[s]) {
      nope(seatEl(from), 'この席は「教えて」で決まった席です');
      return false;
    }
    if (from === seat) {
      cur.sel = -1;
      update();
      return false;
    }
    const other = seat >= 0 ? occupants()[seat] : -1;
    if (other >= 0 && cur.locked[other]) {
      cur.sel = -1;
      update();
      nope(seatEl(seat), 'この席は「教えて」で決まった席です');
      return false;
    }
    pushHist();
    if (other >= 0) cur.pos[other] = from;
    cur.pos[s] = seat;
    cur.sel = -1;
    staleBad();
    K.sfx(seat >= 0 ? 'put' : 'off');
    hideToast();
    update([seat, other >= 0 ? from : -1]);
    return true;
  }
  function tapSeat(seat) {
    if (cur.solved || cur.review) return;
    const s = occupants()[seat];
    if (cur.sel >= 0) {
      moveStudent(cur.sel, seat);
    } else if (s >= 0) {
      if (cur.locked[s]) return nope(seatEl(seat), 'この席は「教えて」で決まった席です');
      cur.sel = s;
      K.sfx('pick');
      update();
    } else {
      kick(trayEl, 'shake');
      nope(seatEl(seat), '先に座らせる生徒をえらびます');
    }
  }
  function tapTray(target) {
    if (cur.solved || cur.review) return;
    const b = target.closest('.tb');
    if (b && b.dataset.s !== undefined) {
      const s = +b.dataset.s;
      cur.sel = cur.sel === s ? -1 : s;
      K.sfx('pick');
      update();
    } else if (cur.sel >= 0 && cur.pos[cur.sel] >= 0) {
      moveStudent(cur.sel, -1);
    } else if (cur.sel >= 0) {
      cur.sel = -1;
      update();
    }
  }
  function undo() {
    if (cur.review || cur.solved) return;
    if (!cur.hist.length) return nope($('btnUndo'), 'もどせる手がありません');
    cur.pos = cur.hist.pop();
    enforceLocks();
    cur.sel = -1;
    staleBad();
    K.sfx('off');
    update();
  }
  function resetAll() {
    if (cur.review || cur.solved) return;
    if (!cur.pos.some((seat, s) => seat >= 0 && !cur.locked[s])) return nope($('btnReset'), 'まだ、だれも座らせていません');
    pushHist();
    cur.pos = cur.pos.map((seat, s) => (cur.locked[s] ? seat : -1));
    cur.sel = -1;
    staleBad();
    K.sfx('off');
    update();
    wipe();
    toast('全員を消しました（「もどす」で取り消せます）');
  }
  // 「教えて」で決まった生徒は、もどしても動かない
  function enforceLocks() {
    const sol = cur.puzzle.solution;
    cur.locked.forEach((lk, s) => {
      if (!lk) return;
      const o = cur.pos.indexOf(sol[s]);
      if (o >= 0 && o !== s) cur.pos[o] = -1;
      cur.pos[s] = sol[s];
    });
  }

  // ---------- 答え合わせ ----------
  function decide() {
    if (cur.review) return game.mode === 'endless' ? startEndless() : goTitle();
    if (cur.solved) return;
    const left = cur.pos.filter((x) => x < 0).length;
    if (left) {
      kick(trayEl, 'shake');
      return nope($('btnDecide'), 'まだ座っていない人がいます（あと' + left + '人）');
    }
    const bad = L.violations(cur.puzzle, cur.pos);
    if (!bad.length) return solved();
    cur.misses++;
    cur.bad = {};
    cur.wasbad = {};
    bad.forEach((i) => {
      cur.bad[i] = true;
      cur.done[i] = false;
    });
    cur.sel = -1;
    cur.focus = -1;
    K.sfx('ng');
    kick(roomEl, 'shake');
    kick($('missBox'), 'hit');
    update();
    turnClues(bad[0] >= Math.ceil(cur.puzzle.clues.length / 2));
    hideToast();
    spendMiss();
  }
  /** まちがい・「教えて」を数える。どんどん遊ぶでは、3回でおしまい。 */
  function spendMiss() {
    if (game.mode === 'daily' && !game.replay) {
      const d = K.loadDaily(game.date);
      d.cur = { i: game.idx, m: cur.misses, h: cur.hints };
      K.saveDaily(d);
    }
    if (game.mode !== 'endless') return;
    game.misses++;
    updateBar();
    if (game.misses >= MAX_MISS) {
      cur.review = true;
      updateBar();
      const g = game;
      setTimeout(() => {
        if (game === g) endlessOver();
      }, 1200);
    }
  }
  function solved() {
    cur.solved = true;
    cur.sel = -1;
    cur.focus = -1;
    cur.bad = {};
    cur.wasbad = {};
    roomEl.classList.add('solved');
    $('boardText').textContent = '決まり！';
    hideToast();
    K.sfx('win');
    update();
    const result = { m: cur.misses, h: cur.hints, t: Math.round(cur.elapsed / 1000) };
    const g = game;
    if (g.mode === 'daily') {
      g.results.push(result);
      if (!g.replay) {
        const d = K.loadDaily(g.date);
        d.date = g.date;
        d.done = g.results.slice();
        d.cur = null;
        K.saveDaily(d);
        if (g.results.length >= 3) {
          K.addDay(g.date);
          K.publishRecord();
        }
      }
    }
    if (g.mode === 'endless') {
      g.cleared++;
      if (g.level > K.loadBest()) upLvChosen = false;
      K.saveBest(g.level);
      K.publishRecord();
    }
    setTimeout(() => {
      if (game === g) S.solved(result);
    }, 950);
  }
  function hint() {
    if (cur.review || cur.solved) return;
    const sol = cur.puzzle.solution;
    const wrong = [];
    cur.pos.forEach((seat, s) => {
      if (!cur.locked[s] && seat !== sol[s]) wrong.push(s);
    });
    if (!wrong.length) return nope($('btnHint'), 'もう教えることがありません。「これで決める」を押してみて');
    if (game.mode === 'endless' && game.misses >= MAX_MISS - 1) return nope($('btnHint'), 'もう教えてもらえません（まちがいは、あと1回まで）');
    S.confirmHint(() => {
      // いちばん多くのヒントに出てくる人を教える
      const count = (s) => cur.puzzle.clues.filter((cl) => L.students(cl).indexOf(s) >= 0).length;
      wrong.sort((a, b) => count(b) - count(a) || a - b);
      const s = wrong[0];
      pushHist();
      const o = cur.pos.indexOf(sol[s]);
      if (o >= 0) cur.pos[o] = -1;
      cur.pos[s] = sol[s];
      cur.locked[s] = true;
      cur.hints++;
      cur.sel = -1;
      staleBad();
      K.sfx('put');
      update([sol[s]]);
      toast(cur.roster[s].name + 'の席はここで決まりです');
      spendMiss();
    });
  }
  const drawRun = (level, n) => (pen) => {
    pen.text(level, 80, 170, 104, pen.YELLOW);
    pen.text(n + '問', 1200, 170, 104, pen.WHITE, 'right');
    const cols = n > 12 ? 9 : n > 5 ? 6 : Math.max(1, n);
    const size = Math.min(300, 1120 / cols, 460 / Math.ceil(n / cols || 1));
    if (!n) for (let i = 0; i < 3; i++) pen.mark(3, 220 + i * 300, 320, 240, pen.WHITE);
    for (let i = 0; i < Math.min(n, 27); i++) pen.mark(0, 640 - (cols * size) / 2 + (i % cols) * size, 460 - (Math.ceil(n / cols) * size) / 2 + Math.floor(i / cols) * size, size * 0.92);
  };
  function postEndless() {
    const top = game.level - (cur.solved ? 0 : 1);
    K.publishRecord();
    if (game.keep) {
      K.postResult('席替え レベル' + game.level + '（' + cur.puzzle.N + '席）のまま\n' + game.cleared + '問つづけて、みんなの席を決めました', drawRun('レベル' + game.level + 'のまま', game.cleared));
      return top;
    }
    // 送る絵: 決めた席の数だけの花丸
    const n = game.cleared;
    K.postResult(
      top >= game.from
        ? '席替え どんどん遊ぶ レベル' + top + 'までクリア（' + seatsOfTier(tierOfLevel(top)) + '席）\n' + game.cleared + '問つづけて、みんなの席を決めました'
        : '席替え どんどん遊ぶ レベル' + game.level + '（' + cur.puzzle.N + '席）で席が決まりませんでした',
      drawRun(top >= game.from ? 'レベル' + top + 'まで' : 'レベル' + game.level, n),
    );
    return top;
  }
  function endlessOver() {
    S.over(postEndless(), K.loadBest());
  }
  /** 正解の並びを見せる（どんどん遊ぶが終わったあと）。 */
  function showAnswer() {
    cur.pos = cur.puzzle.solution.slice();
    cur.review = true;
    cur.bad = {};
    cur.wasbad = {};
    cur.sel = -1;
    update(cur.pos);
    toast('これが正解の並びです');
  }
  function leave() {
    if (game.mode === 'endless' && !cur.review && (game.cleared > 0 || cur.pos.some((x) => x >= 0))) {
      return S.confirmLeave(() => {
        if (game.cleared > 0) postEndless();
        goTitle();
      });
    }
    goTitle();
  }
  /** 解けたあとの「次へ」。 */
  function next() {
    const g = game;
    if (g.mode === 'tutorial') return g.then === 'endless' ? startEndless() : g.then === 'daily' ? startDaily() : goTitle();
    if (g.mode === 'daily') {
      g.idx++;
      return startPuzzle(dailyPuzzle(g.idx));
    }
    if (g.keep) {
      // このままのときは、まちがいを1問ごとに数え直す
      g.misses = 0;
      return startPuzzle(endlessPuzzle(g.level, g.cleared));
    }
    g.level++;
    startPuzzle(endlessPuzzle(g.level));
  }

  // ---------- 操作: タップ・クリック ----------
  const recent = () => input.justDragged();
  seatsEl.addEventListener('click', (e) => {
    const b = e.target.closest('.seat');
    if (b && !recent()) tapSeat(+b.dataset.seat);
  });
  trayEl.addEventListener('click', (e) => {
    if (!recent()) tapTray(e.target);
  });
  cluesEl.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b || !cur) return;
    if (b.dataset.more) {
      turnClues(!cur.page);
      K.sfx('pick');
      return;
    }
    const i = +b.dataset.i;
    // 1回目で光る、2回目で「済み」の印、3回目で印を消す
    if (cur.done[i]) {
      cur.done[i] = false;
      cur.focus = -1;
      K.sfx('mark');
    } else if (cur.focus === i) {
      cur.done[i] = true;
      cur.focus = -1;
      K.sfx('mark');
    } else {
      cur.focus = i;
      K.sfx('pick');
    }
    update();
  });
  $('btnUndo').addEventListener('click', undo);
  $('btnReset').addEventListener('click', resetAll);
  $('btnHint').addEventListener('click', hint);
  $('btnDecide').addEventListener('click', decide);
  $('btnHome').addEventListener('click', leave);
  $('btnHelp').addEventListener('click', () => S.help());
  $('btnSound').addEventListener('click', toggleSound);
  $('titleSound').addEventListener('click', toggleSound);
  $('goDaily').addEventListener('click', () => begin('daily'));
  $('goEndless').addEventListener('click', () => begin('endless'));
  $('goTutorial').addEventListener('click', () => startTutorial(null));
  $('goHelp').addEventListener('click', () => S.help());
  $('paceSeg').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    pace = b.dataset.pace === 'keep' ? 'keep' : 'up';
    try {
      localStorage.setItem('sekigae:pace', pace);
    } catch (err) {}
    K.sfx('pick');
    renderTitle();
    const again = $('paceSeg').querySelector('[data-pace="' + pace + '"]');
    if (again) again.focus();
  });
  $('fromSeg').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    const lv = +b.dataset.lv;
    if (pace === 'keep') startLevel = lv;
    else {
      upLv = lv;
      upLvChosen = true;
    }
    renderTitle();
    const again = $('fromSeg').querySelector('[data-lv="' + lv + '"]');
    if (again) again.focus();
  });

  // ---------- 時間 ----------
  let lastTick = performance.now();
  setInterval(() => {
    const now = performance.now();
    const dt = now - lastTick;
    lastTick = now;
    if (!cur || cur.solved || cur.review || document.hidden || S.isOpen() || app.dataset.screen !== 'play') return;
    cur.elapsed += Math.min(dt, 1000);
    $('timeBox').textContent = K.fmtClock(cur.elapsed / 1000);
  }, 250);

  // ---------- 大きさを窓に合わせる ----------
  function layout() {
    const W = window.innerWidth;
    const H = window.innerHeight;
    const wide = W >= 680 && W / H >= 1.2;
    app.classList.toggle('wide', wide);
    if (!cur) return;
    const R = cur.puzzle.R;
    const C = cur.puzzle.C;
    const big = wide ? W >= 1000 && H >= 680 : W >= 700 && H >= 900; // タブレットや PC
    app.classList.toggle('big', big);
    const gap = 8;
    const colW = wide ? (H <= 460 ? (Math.min(W, 1040) - 32) * 0.4 : (Math.min(W, 1040) - 48) / 2) : Math.min(W, big ? 720 : 560) - 24;
    const availW = colW - 56 - (C - 1) * gap - 4;
    const short = H <= (wide ? 460 : 720); // 背の低いスマホ（横にしたときも）
    app.classList.toggle('short', short);
    // 生徒の札の段は、全員がならんでいる高さを取っておく（座るたびにヒントが動かないように）
    const trayRows = Math.ceil(cur.puzzle.N / (big ? Math.max(1, Math.floor((colW + 4) / 88)) : 6)); // 電話の札はいつも1段に6人
    const trayH = trayRows * (big ? 84 : short ? 44 : 54) + (trayRows - 1) * 4;
    const st = document.documentElement.style;
    st.setProperty('--tray', trayH + 'px');
    const tall = (el) => el.offsetHeight + parseFloat(getComputedStyle(el).marginTop) + parseFloat(getComputedStyle(el).marginBottom);
    const fixed = tall($('play').querySelector('.bar')) + tall($('actions')) + tall($('play').querySelector('.clues-head'));
    const board = tall(roomEl.querySelector('.board'));
    const coach = game && game.mode === 'tutorial' ? tall($('coach')) : 0;
    const wrapTop = wide ? 0 : parseFloat(getComputedStyle(cluesEl.parentNode).marginTop);
    const rest = H - fixed - board - coach - trayH - (short ? 4 : 8) - wrapTop;
    // ヒントは、全部がいちどに見える列の数を選ぶ（1列、せまければ2列、もっと低ければ3列）
    let cluesH = 0;
    let fits = false;
    const old = cluesEl.querySelector('.more');
    if (old) old.remove();
    for (const li of cluesEl.children) li.hidden = false;
    // それでも入らないときは、顔をやめて名前を色で書き（tight 1）、文節にこだわらず折る（tight 2）
    for (const [cols, tight] of [[1, 0], [2, 0], [3, 0], [3, 1], [3, 2]]) {
      cluesEl.dataset.cols = cols;
      cluesEl.dataset.tight = tight;
      cluesH = cluesEl.offsetHeight;
      if (wide) {
        fits = cluesH <= H - fixed;
      } else fits = (rest - cluesH - (R - 1) * gap) / R >= (cols === 1 ? 58 : 44);
      if (fits) break;
    }
    const roomH = wide ? H - fixed + tall($('play').querySelector('.clues-head')) - board - coach - trayH - 8 : rest - cluesH;
    const maxW = Math.floor(Math.min(big ? (wide ? 136 : 150) : 108, availW / C));
    let sh = Math.min(Math.round(maxW * 0.8), Math.floor((roomH - (R - 1) * gap) / R));
    sh = Math.max(44, sh);
    const sw = Math.max(48, Math.min(maxW, Math.round(sh * 1.5)));
    st.setProperty('--sw', sw + 'px');
    st.setProperty('--sh', sh + 'px');
    st.setProperty('--fs', Math.round(Math.min(sh * 0.56, sw * 0.5, sh - 19)) + 'px');
    st.setProperty('--fn', Math.max(13, Math.min(20, sh * 0.22)).toFixed(1) + 'px');
    // とても小さい画面で、どうしても受けざらが押し出されるときだけ: 半分ずつ出して、ボタンでめくる
    const over = () => $('actions').getBoundingClientRect().bottom > H + 1 || cluesEl.getBoundingClientRect().bottom > $('actions').getBoundingClientRect().top + 2;
    if (over()) {
      const li = document.createElement('li');
      li.className = 'clue more';
      li.innerHTML = '<button class="clue-main" data-more="1"></button>';
      cluesEl.appendChild(li);
      turnClues(cur.page);
    }
  }
  function turnClues(page) {
    const more = cluesEl.querySelector('.more');
    if (!more) return;
    const n = cur.puzzle.clues.length;
    const half = Math.ceil(n / 2);
    cur.page = page ? 1 : 0;
    for (let i = 0; i < n; i++) cluesEl.children[i].hidden = i < half === !!cur.page;
    more.firstChild.textContent = 'ほかに ' + (cur.page ? half : n - half) + 'こ';
  }
  window.addEventListener('resize', layout);
  document.addEventListener('visibilitychange', () => {
    lastTick = performance.now();
  });
  document.addEventListener('contextmenu', (e) => e.preventDefault());

  window.SekigaeSlate.mount();

  // 結果（sheets.js）に、ここの動きを渡す
  const S = window.SekigaeSheets({
    getGame: () => game,
    getCur: () => cur,
    next,
    goTitle,
    startEndless,
    startDaily,
    showAnswer,
    seatsOfTier,
    tierOfLevel,
    DAILY_TIERS,
  });

  // ドラッグとキーボード（input.js）にも渡す
  const input = window.SekigaeInput({
    getCur: () => cur,
    sheets: S,
    occupants,
    update,
    tokHtml,
    moveStudent,
    nope,
    undo,
    resetAll,
    hint,
    decide,
    toggleSound,
  });

  renderTitle();
  layout();
  // 字の形がとどくと、ヒントの行の高さが変わる
  if (document.fonts) document.fonts.ready.then(layout);
  K.publishRecord();
})();
