// ダイヤ: 画面の動き。問題づくりは logic.js、保存・音は kit.js、結果の紙は sheets.js、走る電車とはじめての手びきは lead.js。
(function () {
  'use strict';
  const L = window.DaiyaLogic;
  const K = window.DaiyaKit;
  const $ = (id) => document.getElementById(id);
  const app = $('app');
  const svg = $('svg');
  const dia = $('dia');
  const linesEl = $('lines');
  const trEl = $('tr');

  const DAILY_TIERS = [2, 3, 5];
  const LEVEL_TIERS = [1, 2, 2, 3, 3, 4, 4, 5, 5, 6];
  const tierOfLevel = (lv) => LEVEL_TIERS[lv - 1] || L.MAX_TIER;
  const sizeText = (t) => L.TIERS[t].L + '本・' + L.TIERS[t].S + '駅';

  let game = null;
  let cur = null;
  let startLevel = 1;
  let upLv = 1;
  let upLvChosen = false; // 自分で選ぶまでは、たどり着いた一番上のレベルから始める
  // 'up' = 解くたびにレベルが上がる / 'keep' = 選んだレベルのまま次々に出る
  let pace = 'up';
  try {
    if (localStorage.getItem('daiya:pace') === 'keep') pace = 'keep';
  } catch (e) {}
  let toastTimer = 0;
  let drag = null;
  let doneTimer = 0;

  // ---------- 図の寸法 ----------
  const VW = 360;
  const PL = 50;
  const PR = 12;
  const TOP = 44; // 上の2行は軸の名前と、時刻の数字
  let RH = 46;
  const ppm = (VW - PL - PR) / L.SPAN;
  const gx = (m) => PL + m * ppm;
  const gy = (i) => TOP + i * RH;
  const vbH = (n) => TOP + (n - 1) * RH + 32;
  const NS = 'http://www.w3.org/2000/svg';

  function dailyBase(ymd) {
    return L.hash32(parseInt(ymd.replace(/-/g, ''), 10) + 0x4d49);
  }
  const dailyPuzzle = (i) => L.generate(L.hash32(game.base + 7919 * (i + 1)) % 1000003, DAILY_TIERS[i]);
  // 同じレベルのままでも毎回ちがう問題になるよう、何問目かも種にまぜる
  const endlessPuzzle = (lv, n) => L.generate(L.hash32(game.base + 104729 * lv + 15485863 * (n || 0)) % 1000003, tierOfLevel(lv));

  // ---------- 小さな道具 ----------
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
    }, 2200);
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
  const esc = (s) => String(s).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);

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
    if (pace === 'keep') $('endlessSub').textContent = 'レベル' + startLevel + 'のまま';
    else $('endlessSub').textContent = best > 0 ? 'さいこう レベル' + best : 'レベルがどんどん上がる';
    for (const b of $('paceSeg').querySelectorAll('button')) b.setAttribute('aria-pressed', String(b.dataset.pace === pace));
    const opts = [1, 3, 6, 8, 10].filter((lv) => lv === 1 || best >= lv);
    if (best > opts[opts.length - 1]) opts.push(best); // さいこう記録のレベルも選べる
    if (opts.indexOf(startLevel) < 0) startLevel = 1;
    if (!upLvChosen || opts.indexOf(upLv) < 0) upLv = opts[opts.length - 1];
    const shown = pace === 'keep' ? startLevel : upLv;
    $('fromLabel').textContent = pace === 'keep' ? '遊ぶレベル' : 'はじめるレベル';
    $('fromRow').hidden = opts.length < 2;
    $('fromSeg').innerHTML = opts
      .map((lv) => '<button data-lv="' + lv + '" aria-pressed="' + (lv === shown) + '" aria-label="レベル' + lv + (pace === 'keep' ? '' : 'から') + '">' + lv + '</button>')
      .join('');
    const days = K.loadDays();
    const st = K.currentStreak();
    const line = $('streakLine');
    line.hidden = !days.length;
    if (days.indexOf(ymd) >= 0) line.textContent = st > 1 ? st + '日続いています' : '今日は済み';
    else if (st > 0) line.textContent = st + '日続けています';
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
    clearTimeout(doneTimer);
    game = null;
    cur = null;
    S.close();
    hideToast();
    renderTitle();
    setScreen('title');
  }

  // ---------- 遊びはじめ ----------
  /** はじめての人には、同じ画面で1つだけつなぐ小さな問題を先に。きまりは、そこで起きることで伝える。 */
  function begin(mode) {
    let seen = K.loadDays().length > 0 || K.loadBest() > 0;
    try {
      seen = seen || localStorage.getItem('daiya:rules') === '1';
      localStorage.setItem('daiya:rules', '1');
      if (!seen) localStorage.setItem('daiya:learn', 'two,late');
    } catch (err) {}
    if (!seen) return startTutorial(mode);
    if (mode === 'daily') startDaily();
    else startEndless();
  }
  /** はじめての人にだけ、それが初めて出たときに1回言う。 */
  function learn(what) {
    try {
      const left = (localStorage.getItem('daiya:learn') || '').split(',').filter(Boolean);
      if (left.indexOf(what) < 0) return false;
      const rest = left.filter((x) => x !== what);
      if (rest.length) localStorage.setItem('daiya:learn', rest.join(','));
      else localStorage.removeItem('daiya:learn');
      return true;
    } catch (err) {
      return false;
    }
  }
  function startDaily() {
    const ymd = K.jstYmd();
    const d = K.loadDaily(ymd);
    game = { mode: 'daily', date: ymd, base: dailyBase(ymd), idx: d.finished ? 0 : d.done.length, results: d.finished ? [] : d.done.slice(), replay: d.finished };
    S.close();
    startPuzzle(dailyPuzzle(game.idx));
  }
  function startEndless() {
    const lv = pace === 'keep' ? startLevel : upLv;
    game = { mode: 'endless', keep: pace === 'keep', base: L.hash32((Date.now() / 1000) | 0), level: lv, from: lv, cleared: 0, prevBest: K.loadBest() };
    S.close();
    startPuzzle(endlessPuzzle(lv, 0));
  }
  function startTutorial(then) {
    game = { mode: 'tutorial', then: then || null, base: 1 };
    S.close();
    startPuzzle(L.tutorial());
  }
  function startPuzzle(p) {
    clearTimeout(doneTimer);
    const locked = { 0: true };
    cur = { puzzle: p, starts: p.start.slice(), locked, hinted: {}, sel: 1, hist: [], hints: 0, elapsed: 0, solved: false, focus: -1, prevOk: null, moves: 0 };
    cur.prevOk = okSet(cur.starts);
    if (!game.runs) game.runs = [];
    $('timeBox').textContent = '0:00';
    renderBar();
    dia.classList.remove('solved');
    buildLines();
    layout();
    update();
    setScreen('play');
    hideToast();
    $('live').textContent = '';
    if (game.mode === 'tutorial') {
      const t = p.transfers[0];
      const a = p.lines[t.a].name;
      const b = p.lines[t.b].name;
      setTimeout(() => ($('live').textContent = a + 'を左へ動かして、' + p.stations[t.st] + 'で' + b + 'に乗りかえられるようにします。左右の矢印キーで1分ずつ動きます。'), 300);
    } else if (p.deadlines.length && learn('late')) {
      cur.focus = p.transfers.length;
      cur.say = p.transfers.length + 1 + 'は、灰色にかかる前に着く';
    } else if (learn('two')) cur.say = p.transfers.length === 2 ? '2つとも、つなぐ' : p.transfers.length + 'つともつなぐ';
    if (cur.say) {
      update(true);
      $('live').textContent = cur.say;
    }
    lead.start();
  }
  function renderBar() {
    const g = game;
    const p = cur.puzzle;
    if (g.mode === 'daily') {
      $('modeLabel').textContent = '今日の問題 ' + (g.idx + 1) + '/3';
      $('subLabel').textContent = sizeText(p.tier);
    } else if (g.mode === 'endless') {
      $('modeLabel').textContent = 'レベル' + g.level + (g.keep ? '・' + (g.cleared + 1) + '問目' : '');
      $('subLabel').textContent = sizeText(p.tier);
    } else {
      $('modeLabel').textContent = g.then ? 'まず、1つだけつなぐ' : 'れんしゅう';
      $('subLabel').textContent = g.then ? 'このあと、' + (g.then === 'daily' ? '今日の問題' : 'どんどん遊ぶ') : '1つだけつなぐ';
    }
    $('timeBox').hidden = g.mode === 'tutorial';
    $('missBox').textContent = cur.hints ? '教えて ' + cur.hints + '回' : '';
  }

  // ---------- 状態 ----------
  function okSet(starts) {
    const p = cur.puzzle;
    return p.transfers.map((t) => L.transferOk(p, t, starts)).concat(p.deadlines.map((d) => L.deadlineOk(p, d, starts)));
  }
  function canMove(k) {
    return !cur.locked[k];
  }
  function pushHist() {
    cur.hist.push(cur.starts.slice());
    if (cur.hist.length > 300) cur.hist.shift();
  }
  function setStart(k, v, quiet) {
    const nv = Math.max(0, Math.min(L.RANGE, v));
    if (nv === cur.starts[k]) return false;
    cur.starts[k] = nv;
    if (!quiet) K.sfx('mark');
    update();
    return true;
  }
  function nudge(k, d) {
    if (!cur || cur.solved) return;
    if (!canMove(k)) return nope(k);
    const before = cur.starts[k];
    const nv = Math.max(0, Math.min(L.RANGE, before + d));
    if (nv === before) {
      K.sfx('no');
      toast(d < 0 ? '7:00 より早くは出せません' : L.clock(L.RANGE) + ' より遅くは出せません');
      return;
    }
    pushHist();
    cur.moves++;
    lead.again();
    setStart(k, nv);
  }
  function nope(k) {
    K.sfx('no');
    const row = linesEl.children[k];
    kick(row, 'nope');
    toast(cur.hinted[k] ? L.LINES[k].name + 'は、教えてもらったので動かせません' : L.LINES[k].name + 'は動かせません（鍵のついた線です）');
  }
  const tag = (k) => '<i style="--c:var(--l' + k + ')">' + L.LINES[k].name.charAt(0) + '</i>';
  function select(k) {
    if (!cur || cur.sel === k) return;
    cur.sel = k;
    K.sfx('pick');
    update();
  }
  function undo() {
    if (!cur || cur.solved || !cur.hist.length) return;
    cur.starts = cur.hist.pop();
    K.sfx('off');
    update();
  }
  function resetAll() {
    if (!cur || cur.solved) return;
    const p = cur.puzzle;
    const same = cur.starts.every((s, k) => s === (cur.hinted[k] ? p.solution[k] : p.start[k]));
    if (same) return;
    pushHist();
    cur.starts = p.start.map((s, k) => (cur.hinted[k] ? p.solution[k] : s));
    K.sfx('off');
    update();
  }
  function hint() {
    if (!cur || cur.solved) return;
    const p = cur.puzzle;
    const cand = [];
    for (let k = 1; k < p.lines.length; k++) if (!cur.locked[k] && cur.starts[k] !== p.solution[k]) cand.push(k);
    if (!cand.length) return toast('あとはもう答えの位置です');
    S.confirmHint(() => {
      // いちばん乗りかえが外れている線から教える
      let best = cand[0];
      let bestN = -1;
      cand.forEach((k) => {
        const n = p.transfers.filter((t) => (t.a === k || t.b === k) && !L.transferOk(p, t, cur.starts)).length;
        if (n > bestN) {
          best = k;
          bestN = n;
        }
      });
      pushHist();
      cur.hints++;
      cur.hinted[best] = true;
      cur.locked[best] = true;
      cur.sel = best;
      cur.starts[best] = p.solution[best];
      toast(L.LINES[best].name + 'を正しい時刻に動かしました');
      K.sfx('put');
      renderBar();
      buildLines();
      update();
    });
  }

  // ---------- 色のほかの見分け方 ----------
  // 線の中の模様と、駅の印の形。色の区別がつきにくくても、線を目で追えるように
  const PAT = ['', '7 6', 'solid', '0.1 7', '16 7'];
  function pattern(k, d, sel) {
    const v = PAT[k % PAT.length];
    if (!v) return '';
    return '<path class="lp' + (sel ? ' sel' : '') + '"' + (v === 'solid' ? '' : ' stroke-dasharray="' + v + '"') + ' d="' + d + '"/>';
  }
  function mark(k, x, y, r) {
    const at = ' class="stop" style="stroke:var(--l' + k + ')"';
    const f = (n) => n.toFixed(1);
    if (k === 1) return '<rect' + at + ' x="' + f(x - r) + '" y="' + f(y - r) + '" width="' + r * 2 + '" height="' + r * 2 + '"/>';
    if (k === 2) return '<path' + at + ' d="M' + f(x) + ' ' + f(y - r * 1.4) + 'L' + f(x + r * 1.35) + ' ' + f(y + r) + 'H' + f(x - r * 1.35) + 'z"/>';
    if (k === 3) return '<path' + at + ' d="M' + f(x) + ' ' + f(y - r * 1.45) + 'l' + f(r * 1.45) + ' ' + f(r * 1.45) + 'l' + f(-r * 1.45) + ' ' + f(r * 1.45) + 'l' + f(-r * 1.45) + ' ' + f(-r * 1.45) + 'z"/>';
    if (k === 4) return '<rect' + at + ' x="' + f(x - r * 1.5) + '" y="' + f(y - r * 0.75) + '" width="' + r * 3 + '" height="' + r * 1.5 + '" rx="' + r * 0.75 + '"/>';
    return '<circle' + at + ' cx="' + f(x) + '" cy="' + f(y) + '" r="' + r + '"/>';
  }
  function sample(k) {
    return '<svg class="smp" viewBox="0 0 44 16" aria-hidden="true"><path class="lc sel" d="M2 8H42"/><path class="ln sel" style="stroke:var(--l' + k + ')" d="M4 8H40"/>' + pattern(k, 'M4 8H40', true) + mark(k, 22, 8, 4) + '</svg>';
  }

  // ---------- 線ごとの行 ----------
  function buildLines() {
    const p = cur.puzzle;
    linesEl.style.setProperty('--lc', p.lines.length >= 4 ? 2 : 1);
    linesEl.innerHTML = p.lines
      .map((ln, k) =>
        '<div class="lrow" data-k="' + k + '" style="--c:var(--l' + k + ')">' +
          '<button class="lname" data-k="' + k + '" aria-label="' + ln.name + 'をえらぶ"><i>' + ln.name.charAt(0) + '</i><span><em>' + ln.name + '<u> 発車</u></em><b data-t></b></span>' + sample(k) + '</button>' +
          '<span class="lockmark"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="2.5"/><path d="M8.5 11V8a3.5 3.5 0 0 1 7 0v3"/></svg><span>固定</span></span>' +
          '<button class="st" data-k="' + k + '" data-d="-1" aria-label="' + ln.name + 'を1分はやく"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 12h12"/></svg></button>' +
          '<button class="st" data-k="' + k + '" data-d="1" aria-label="' + ln.name + 'を1分おそく"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 12h12M12 6v12"/></svg></button>' +
        '</div>',
      )
      .join('');
  }

  // ---------- 描く ----------
  function render() {
    const p = cur.puzzle;
    const S_ = p.stations.length;
    const H = vbH(S_);
    svg.setAttribute('viewBox', '0 0 ' + VW + ' ' + H);
    svg.style.setProperty('--vh', H);
    const ok = okSet(cur.starts);
    let o = '<defs><pattern id="hatch" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="2" height="5" fill="#ffe500"/></pattern></defs>';
    let labels = '';
    // 時刻の目もり
    for (let m = 0; m <= L.SPAN; m += 5) {
      const big = m % 10 === 0;
      if (big) labels += '<text class="tm" x="' + Math.min(gx(m), VW - 17) + '" y="29">' + L.clock(m) + '</text>';
    }
    // 目もりは、図の外の、紙のはしまで
    for (let m = -100; m <= 160; m += 2) o += '<line class="gl' + (m % 10 ? ' m' : ' b') + '" x1="' + gx(m) + '" x2="' + gx(m) + '" y1="-400" y2="1400"/>';
    o += labels;
    // 軸の名前: 縦が駅、横が時刻
    if (game.mode === 'tutorial') o += '<text class="ax" x="' + (PL - 26) + '" y="29" text-anchor="end">駅</text><text class="ax" x="' + (PL - 10) + '" y="13">時刻　右へ行くほどあと</text><path class="axl" d="M' + (PL + 152) + ' 8.5H' + (VW - 22) + 'm-5 -4 5 4-5 4"/>';
    for (let i = 0; i < S_; i++) {
      o += '<line class="gl h" x1="-900" x2="1300" y1="' + gy(i) + '" y2="' + gy(i) + '"/>';
      o += '<text class="sn" x="' + (PL - 8) + '" y="' + (gy(i) + 4.8) + '">' + esc(p.stations[i]) + '</text>';
    }
    if (cur.solved && game.mode !== 'tutorial') return void (svg.innerHTML = o + finished(p));
    // 乗りかえの帯と、到着時刻の目印
    const slotN = {};
    const slotI = [];
    p.transfers.forEach((t) => {
      slotI.push(slotN[t.st] || 0);
      slotN[t.st] = (slotN[t.st] || 0) + 1;
    });
    p.deadlines.forEach((d) => {
      const last = p.lines[d.line].stops[p.lines[d.line].stops.length - 1].st;
      slotN['d' + last] = 1;
    });
    let badges = '';
    p.transfers.forEach((t, i) => {
      const good = ok[i];
      const off = (slotI[i] - (slotN[t.st] - 1) / 2) * 15;
      const yy = gy(t.st) + off;
      const arr = cur.starts[t.a] + p.lines[t.a].stops.find((s) => s.st === t.st).off;
      const x1 = gx(arr + t.min - 0.5);
      const x2 = gx(arr + t.max + 0.5);
      const foc = cur.focus === i ? ' focus' : '';
      o += '<line class="wait" x1="' + gx(arr) + '" x2="' + x1 + '" y1="' + yy + '" y2="' + yy + '"/>';
      o += '<rect class="band' + (good ? ' ok' : '') + foc + '" x="' + x1 + '" y="' + (yy - 10) + '" width="' + (x2 - x1) + '" height="20"/>';
      badges += '<circle class="bd' + (good ? ' ok' : '') + '" cx="' + gx(arr) + '" cy="' + yy + '" r="8.4"/><text class="bt" x="' + gx(arr) + '" y="' + (yy + 4.4) + '">' + (i + 1) + '</text>';
    });
    p.deadlines.forEach((d, j) => {
      const i = p.transfers.length + j;
      const good = ok[i];
      const last = p.lines[d.line].stops[p.lines[d.line].stops.length - 1].st;
      const yy = gy(last);
      const foc = cur.focus === i ? ' focus' : '';
      o += '<rect class="late" x="' + gx(d.t + 0.5) + '" y="' + (yy - 12) + '" width="' + (gx(L.SPAN) - gx(d.t + 0.5)) + '" height="24"/>';
      o += '<line class="dl' + foc + '" x1="' + gx(d.t + 0.5) + '" x2="' + gx(d.t + 0.5) + '" y1="' + (yy - 14) + '" y2="' + (yy + 14) + '"/>';
      badges += '<circle class="bd' + (good ? ' ok' : '') + '" cx="' + (gx(d.t + 0.5) + 10) + '" cy="' + (yy - 10) + '" r="8.4"/><text class="bt" x="' + (gx(d.t + 0.5) + 10) + '" y="' + (yy - 5.6) + '">' + (i + 1) + '</text>';
    });
    // 線（えらんだ線を上にする）
    const order = p.lines.map((_, k) => k).sort((a, b) => (a === cur.sel) - (b === cur.sel));
    let hits = '';
    order.forEach((k) => {
      const ln = p.lines[k];
      const pts = ln.stops.map((s) => gx(cur.starts[k] + s.off).toFixed(1) + ' ' + gy(s.st));
      const d = 'M' + pts.join(' L');
      const sel = k === cur.sel;
      o += '<path class="lc' + (sel ? ' sel' : '') + '" d="' + d + '"/><path class="ln' + (sel ? ' sel' : '') + '" style="stroke:var(--l' + k + ')" d="' + d + '"/>' + pattern(k, d, sel);
      ln.stops.forEach((s, i) => {
        if (i === 0) return;
        o += mark(k, gx(cur.starts[k] + s.off), gy(s.st), sel ? 4.2 : 3.6);
      });
      const sx = gx(cur.starts[k]);
      const sy = gy(ln.stops[0].st);
      o += '<circle class="tag" style="fill:var(--l' + k + ')" cx="' + sx + '" cy="' + sy + '" r="11"/><text class="tagt" x="' + sx + '" y="' + (sy + 4.7) + '">' + ln.name.charAt(0) + '</text>';
      if (cur.locked[k] && game.mode !== 'tutorial') {
        const lx = sx - 24;
        o += '<rect class="lk" x="' + (lx - 5) + '" y="' + (sy - 1) + '" width="10" height="8" rx="2"/><path class="lkx" d="M' + (lx - 3) + ' ' + (sy - 1) + 'v-2.2a3 3 0 0 1 6 0v2.2"/>';
      }
      if (sel) {
        // 線が上へ出るなら札は下、下へ出るなら上。いちばん上の駅では時刻の目もりと重なるので、横に出す
        const up = ln.stops[0].st > ln.stops[1].st;
        let tx = sx;
        let ty = sy + (up ? 24 : -15);
        let anchor = 'middle';
        if (!up && ty < TOP) {
          ty = sy + 4;
          const right = sx + 14 + 36 <= VW;
          tx = right ? sx + 14 : sx - 14;
          anchor = right ? 'start' : 'end';
        } else tx = Math.min(Math.max(sx, PL - 4 + 18), VW - 18);
        o += '<text class="stime" x="' + tx + '" y="' + ty + '" text-anchor="' + anchor + '">' + L.clock(cur.starts[k]) + '発</text>';
      }
      hits += '<path class="hit" data-k="' + k + '" d="' + d + '"/>';
    });
    o += badges + times(p) + hits;
    svg.innerHTML = o;
  }
  /** できあがった図。ポスターの字と同じ太い線で、待つあいだと乗りかえた所だけ黄色 */
  function finished(p) {
    let thin = '';
    let fat = '';
    let dots = '';
    p.lines.forEach((ln, k) => {
      const at = ln.stops.map((s) => [gx(cur.starts[k] + s.off), gy(s.st)]);
      const run = (a, b) => {
        const d = Math.hypot(b[0] - a[0], b[1] - a[1]);
        return '<path class="thin" d="M' + b.join(' ') + 'L' + (b[0] + ((b[0] - a[0]) / d) * 1500).toFixed(1) + ' ' + (b[1] + ((b[1] - a[1]) / d) * 1500).toFixed(1) + '"/>';
      };
      thin += run(at[1], at[0]) + run(at[at.length - 2], at[at.length - 1]);
      const d = 'M' + at.map((q) => q.map((n) => n.toFixed(1)).join(' ')).join('L');
      fat += '<path class="fat" d="' + d + '"/><path class="fat w" d="' + d + '"/>';
    });
    p.transfers.forEach((t) => {
      const [a, b] = [gx(L.timeAt(p.lines[t.a], cur.starts[t.a], t.st)), gx(L.timeAt(p.lines[t.b], cur.starts[t.b], t.st))];
      const y = gy(t.st);
      dots += '<path class="metl" d="M' + a + ' ' + y + 'H' + b + '"/><circle class="met" cx="' + a + '" cy="' + y + '" r="6"/><circle class="met" cx="' + b + '" cy="' + y + '" r="6"/>';
    });
    return thin + fat + dots;
  }
  /** れんしゅうの乗りかえと、一覧でえらんだ乗りかえに、「7:25着」「7:28発」と書く。 */
  function times(p) {
    const i = cur.focus >= 0 ? cur.focus : game.mode === 'tutorial' ? 0 : -1;
    const t = p.transfers[i];
    if (!t || cur.solved) return '';
    const arr = L.timeAt(p.lines[t.a], cur.starts[t.a], t.st);
    const dep = L.timeAt(p.lines[t.b], cur.starts[t.b], t.st);
    const y = gy(t.st) + 27;
    // となりあう2つの時刻が重ならないように、近いときは外へずらす
    const out = Math.min(9, Math.abs(gx(arr) - gx(dep)) / 2 - 3);
    const one = (m, word, left) => '<text class="stime" x="' + (gx(m) + (left ? out : -out)) + '" y="' + y + '" text-anchor="' + (left ? 'end' : 'start') + '">' + L.clock(m) + word + '</text>';
    return one(arr, '着', arr <= dep) + one(dep, '発', arr > dep);
  }

  function update(skipSolve) {
    if (!cur) return;
    const p = cur.puzzle;
    render();
    const ok = okSet(cur.starts);
    const nOk = ok.filter(Boolean).length;
    const total = ok.length;
    const left = total - nOk;
    // 新しく成り立った乗りかえで、小さく音を出す
    if (cur.prevOk && ok.some((v, i) => v && !cur.prevOk[i]) && left > 0) K.sfx('put');
    cur.prevOk = ok;
    // 線の行
    Array.prototype.forEach.call(linesEl.children, (row, k) => {
      row.classList.toggle('sel', k === cur.sel);
      row.classList.toggle('locked', !!cur.locked[k]);
      row.querySelector('[data-t]').textContent = L.clock(cur.starts[k]);
      row.querySelectorAll('.st').forEach((b) => {
        const d = Number(b.dataset.d);
        const atEdge = (d < 0 && cur.starts[k] <= 0) || (d > 0 && cur.starts[k] >= L.RANGE);
        b.disabled = !!cur.solved;
        b.classList.toggle('edge', !cur.locked[k] && atEdge);
      });
    });
    // 乗りかえの一覧
    trEl.innerHTML =
      p.transfers
        .map((t, i) => {
          const g = L.transferGap(p, t, cur.starts);
          const now = ok[i] ? 'つながった' : g < 0 ? -g + '分前に出た' : g < t.min ? (g ? 'いま' + g + '分。足りない' : '同時で乗れない') : 'いま' + g + '分。待ちすぎ';
          return '<li data-i="' + i + '" class="' + (ok[i] ? 'ok' : '') + (cur.focus === i ? ' focus' : '') + '"><span class="num">' + (i + 1) + '</span><span class="tx">' +
            esc(p.stations[t.st]) + 'で <em>' + tag(t.a) + '→' + tag(t.b) + '</em><br>待つのは' + (t.min === t.max ? 'ちょうど' + t.min + '分' : t.min + '〜' + t.max + '分') + '</span><span class="now">' + now + '</span></li>';
        })
        .join('') +
      p.deadlines
        .map((d, j) => {
          const i = p.transfers.length + j;
          const last = p.lines[d.line].stops[p.lines[d.line].stops.length - 1].st;
          const arrive = L.lineEnd(p.lines[d.line], cur.starts[d.line]);
          return '<li data-i="' + i + '" class="' + (ok[i] ? 'ok' : '') + (cur.focus === i ? ' focus' : '') + '"><span class="num">' + (i + 1) + '</span><span class="tx"><em>' + tag(d.line) + '</em> は ' +
            L.clock(d.t) + ' までに<br>' + esc(p.stations[last]) + ' へ着く</span><span class="now">' + (ok[i] ? L.clock(arrive) + ' 着' : L.clock(arrive) + ' 着では遅い') + '</span></li>';
        })
        .join('');
    const lc = $('leftCount');
    // はじめての人には、最初の一手まで、ここに1行だけ言う
    const say = left > 0 && !cur.moves && cur.say;
    lc.textContent = say || '';
    lc.className = say ? 'say' : '';
    const st = $('status');
    st.classList.toggle('done', left === 0);
    $('statusText').textContent = left === 0 ? 'ダイヤ完成' : 'あと ' + left + '件';
    $('statusSub').textContent = left === 0 ? '' : total - left + '/' + total + ' つながっている';
    $('btnUndo').classList.toggle('off', !cur.hist.length || cur.solved);
    const canHint = !cur.solved && p.lines.some((_, k) => k > 0 && !cur.locked[k] && cur.starts[k] !== p.solution[k]);
    $('btnHint').classList.toggle('off', !canHint);
    if (left === 0 && !cur.solved && !skipSolve) solve();
  }

  function solve() {
    cur.solved = true;
    cur.sel = -1;
    dia.classList.add('solved');
    K.sfx('win');
    render();
    const t = Math.round(cur.elapsed / 1000);
    const result = { m: t > 90 + 45 * cur.puzzle.lines.length ? 1 : 0, h: cur.hints, t };
    const g = game;
    if (g.mode === 'daily') {
      g.results.push(result);
      if (!g.replay) {
        const fin = g.results.length >= 3;
        K.saveDaily({ date: g.date, done: g.results.slice(), cur: null, finished: fin });
        if (fin) K.addDay(g.date);
        K.publishRecord();
      }
    } else if (g.mode === 'endless') {
      g.cleared++;
      if (g.level > K.loadBest()) upLvChosen = false;
      K.saveBest(g.level);
      K.publishRecord();
      g.runs.push({ name: g.keep ? g.cleared + '問目' : 'レベル' + g.level, r: result });
      const run = g.runs.slice(-5);
      const image = window.DaiyaRun.picture(g.runs.length > 5 ? '' : '発車', run);
      if (g.keep) K.postResult('ダイヤ レベル' + g.level + '（' + sizeText(cur.puzzle.tier) + '）のまま\n' + g.cleared + '問つづけて、ダイヤを組みました', image);
      else K.postResult('ダイヤ どんどん遊ぶ レベル' + g.level + '（' + sizeText(cur.puzzle.tier) + '）まで完成\n' + g.cleared + '問つづけて、ダイヤを組みました', image);
    }
    lead.start();
    // はじめの1問では、乗客が乗りかえるのを見とどけてから
    doneTimer = setTimeout(() => S.solved(result), g.mode === 'tutorial' && !lead.calm ? 2900 : 1100);
  }
  function next() {
    const g = game;
    if (g.mode === 'tutorial') return g.then === 'endless' ? startEndless() : g.then === 'daily' ? startDaily() : goTitle();
    S.close();
    if (g.mode === 'daily') {
      g.idx++;
      return startPuzzle(dailyPuzzle(g.idx));
    }
    if (g.keep) return startPuzzle(endlessPuzzle(g.level, g.cleared));
    g.level++;
    g.prevBest = Math.max(g.prevBest, g.level - 1);
    startPuzzle(endlessPuzzle(g.level));
  }
  function leave() {
    if (game.mode === 'endless' && !cur.solved && game.cleared > 0 && cur.hist.length) {
      return S.confirmLeave(goTitle);
    }
    goTitle();
  }

  // ---------- 操作: ドラッグ ----------
  function unitsPerPx() {
    const r = svg.getBoundingClientRect();
    const vb = svg.viewBox.baseVal;
    return 1 / Math.min(r.width / vb.width, r.height / vb.height);
  }
  /** 指にいちばん近い線。線が交わる所でも、上に描いてあるほうではなく、指の下の線をつかむ */
  function nearest(e) {
    const m = svg.getScreenCTM();
    if (!m) return -1;
    const q = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
    let best = -1;
    let least = 17;
    cur.puzzle.lines.forEach((ln, k) => {
      let d = Infinity;
      for (let i = 1; i < ln.stops.length; i++) {
        const [a, b] = [ln.stops[i - 1], ln.stops[i]];
        const [ax, ay, bx, by] = [gx(cur.starts[k] + a.off), gy(a.st), gx(cur.starts[k] + b.off), gy(b.st)];
        const t = Math.max(0, Math.min(1, ((q.x - ax) * (bx - ax) + (q.y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2 || 1)));
        d = Math.min(d, Math.hypot(q.x - ax - t * (bx - ax), q.y - ay - t * (by - ay)));
      }
      // 動かせない線は、すぐそばに動かせる線があれば、ゆずる。ほとんど同じ近さなら、えらんである線
      d += (canMove(k) ? 0 : 9) - (k === cur.sel ? 2 : 0);
      if (d < least) [best, least] = [k, d];
    });
    return best;
  }
  svg.addEventListener('pointerdown', (e) => {
    if (!cur || cur.solved || (e.pointerType === 'mouse' && e.button !== 0)) return;
    const hit = e.target.closest ? e.target.closest('.hit') : null;
    const near = nearest(e);
    const k = near >= 0 ? near : hit ? +hit.dataset.k : cur.sel;
    if (k >= 0 && k !== cur.sel) {
      cur.sel = k;
      K.sfx('pick');
      update();
    }
    if (k < 0) return;
    if (!canMove(k)) {
      nope(k);
      return;
    }
    drag = { id: e.pointerId, k, x0: e.clientX, s0: cur.starts[k], pushed: false, upp: unitsPerPx() };
    try {
      svg.setPointerCapture(e.pointerId);
    } catch (err) {}
    dia.classList.add('drag');
    e.preventDefault();
  });
  svg.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id || cur.solved) return;
    const dm = Math.round(((e.clientX - drag.x0) * drag.upp) / ppm);
    const nv = Math.max(0, Math.min(L.RANGE, drag.s0 + dm));
    if (nv === cur.starts[drag.k]) return;
    if (!drag.pushed) {
      cur.hist.push(cur.starts.slice());
      if (cur.hist.length > 300) cur.hist.shift();
      drag.pushed = true;
      cur.moves++;
    }
    setStart(drag.k, nv);
  });
  function endDrag(e) {
    if (!drag || (e && e.pointerId !== drag.id)) return;
    drag = null;
    dia.classList.remove('drag');
  }
  svg.addEventListener('pointerup', endDrag);
  svg.addEventListener('pointercancel', endDrag);

  // ---------- 操作: ボタン・一覧 ----------
  linesEl.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b || !cur) return;
    const k = +b.dataset.k;
    if (b.classList.contains('st')) {
      cur.sel = k;
      nudge(k, +b.dataset.d);
      update();
    } else select(k);
  });
  linesEl.addEventListener('focusin', (e) => {
    const b = e.target.closest ? e.target.closest('.lname') : null;
    if (b && cur && !cur.solved && cur.sel !== +b.dataset.k) {
      cur.sel = +b.dataset.k;
      update();
      const again = linesEl.querySelector('.lname[data-k="' + b.dataset.k + '"]');
      if (again) again.focus({ preventScroll: true });
    }
  });
  trEl.addEventListener('click', (e) => {
    const li = e.target.closest('li');
    if (!li || !cur) return;
    const i = +li.dataset.i;
    cur.focus = cur.focus === i ? -1 : i;
    K.sfx('pick');
    update(true);
  });
  $('btnUndo').addEventListener('click', undo);
  $('btnReset').addEventListener('click', resetAll);
  $('btnHint').addEventListener('click', hint);
  $('btnHome').addEventListener('click', leave);
  $('btnHelp').addEventListener('click', () => S.help());
  $('btnSound').addEventListener('click', toggleSound);
  $('titleSound').addEventListener('click', toggleSound);
  $('goDaily').addEventListener('click', () => begin('daily'));
  $('goEndless').addEventListener('click', () => begin('endless'));
  $('goTutorial').addEventListener('click', () => startTutorial(null));
  $('goHelp').addEventListener('click', () => S.help());
  $('goBack').addEventListener('click', () => location.replace('index.html'));
  $('paceSeg').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    pace = b.dataset.pace === 'keep' ? 'keep' : 'up';
    try {
      localStorage.setItem('daiya:pace', pace);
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

  // ---------- 操作: キーボード ----------
  window.addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const key = e.key;
    const arrows = key === 'ArrowLeft' || key === 'ArrowRight' || key === 'ArrowUp' || key === 'ArrowDown';
    if (app.dataset.screen === 'play' && (arrows || key === ' ' && !(e.target.closest && e.target.closest('button')))) e.preventDefault();
    if (S.isOpen()) {
      if (key === 'Escape') S.dismiss();
      return;
    }
    if (app.dataset.screen !== 'play' || !cur) return;
    if (key === 'ArrowLeft' || key === 'ArrowRight') {
      const d = (key === 'ArrowLeft' ? -1 : 1) * (e.shiftKey ? 5 : 1);
      if (cur.sel >= 0) nudge(cur.sel, d);
    } else if (key === 'ArrowUp' || key === 'ArrowDown') {
      if (cur.solved) return;
      const n = cur.puzzle.lines.length;
      const k = ((cur.sel < 0 ? 0 : cur.sel) + (key === 'ArrowUp' ? -1 : 1) + n) % n;
      cur.sel = k;
      K.sfx('pick');
      update();
      const b = linesEl.querySelector('.lname[data-k="' + k + '"]');
      if (b && document.activeElement && document.activeElement.closest && document.activeElement.closest('#lines')) b.focus({ preventScroll: true });
    } else if (key === 'z' || key === 'Z' || key === 'Backspace') undo();
    else if (key === 'r' || key === 'R') resetAll();
    else if (key === 'h' || key === 'H') hint();
    else if (key === 'm' || key === 'M') toggleSound();
    else if (key === 'Escape') leave();
  });

  // ---------- 時間 ----------
  let lastTick = performance.now();
  setInterval(() => {
    const now = performance.now();
    const dt = now - lastTick;
    lastTick = now;
    if (!cur || cur.solved || document.hidden || S.isOpen() || app.dataset.screen !== 'play') return;
    cur.elapsed += Math.min(dt, 1000);
    $('timeBox').textContent = K.fmtClock(cur.elapsed / 1000);
  }, 250);
  document.addEventListener('visibilitychange', () => {
    lastTick = performance.now();
  });

  // ---------- 大きさを窓に合わせる ----------
  function layout() {
    const W = window.innerWidth;
    const H = window.innerHeight;
    const wide = W >= 680 && W / H >= 1.2;
    // 横向きのスマホ: 図の下に線の行を置くと、下のボタンの下にもぐるので、右の列へ
    const short = wide && H < 520;
    app.classList.toggle('wide', wide);
    app.classList.toggle('short', short);
    if (!cur) return;
    const p = cur.puzzle;
    const rows = p.lines.length >= 4 ? Math.ceil(p.lines.length / 2) : p.lines.length;
    const linesH = rows * 50;
    const n = p.stations.length;
    const byHeight = short ? H - 48 - 24 : wide ? H - 48 - 40 : H - 48 - 66 - linesH - 20 - 190;
    // 横に広い窓では、図が左いっぱい、線と乗りかえは右の列。右の列は、発車の時刻が切れない 370 より細くしない
    const fits = (byHeight / (TOP + 32 + 50 * (n - 1))) * VW + 8;
    const sheetW = wide ? Math.round(Math.min(W, 1400, Math.max(1200, fits * 1.53 + 48))) : 0;
    const share = short ? 1.15 : Math.max(1.15, Math.min(1.9, (sheetW - 48) / 370 - 1));
    const colW = wide ? ((sheetW - 48) * share) / (share + 1) : Math.min(W, 560) - 24;
    document.documentElement.style.setProperty('--sheet-w', sheetW + 'px');
    document.documentElement.style.setProperty('--share', share.toFixed(3) + 'fr');
    const scale = (colW - 8) / VW;
    const dh = Math.max(170, Math.floor(Math.min(byHeight, wide ? 900 : 520)));
    // 縦に余裕があるときは、駅のあいだを広げて見やすくする
    RH = Math.max(42, Math.min(wide && !short ? 170 : game && game.mode === 'tutorial' ? 128 : 80, (dh / scale - TOP - 32) / (n - 1)));
    document.documentElement.style.setProperty('--dh', Math.min(Math.round(vbH(n) * scale), short ? dh : 9999) + 'px');
    if (cur) update(true);
  }
  window.addEventListener('resize', layout);
  document.addEventListener('contextmenu', (e) => e.preventDefault());

  const lead = window.DaiyaLead({
    svg, gx, gy, VW, TOP,
    state: () => ({ cur, first: !!game && game.mode === 'tutorial', playing: app.dataset.screen === 'play', paused: S.isOpen(), dragging: !!drag }),
  });
  const S = window.DaiyaSheets({
    getGame: () => game,
    getCur: () => cur,
    next,
    goTitle,
    startEndless,
    sizeText,
    tierOfLevel,
    DAILY_TIERS,
  });

  renderTitle();
  // 「今日の1問」から来た人は、はじめの画面をとばして、その日の問題へ
  if (location.hash === '#kyou') begin('daily');
  window.__daiya = { get cur() { return cur; }, get game() { return game; }, L };
})();
