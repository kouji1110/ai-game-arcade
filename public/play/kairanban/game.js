// 回覧板: 画面と操作。町づくりは logic.js、町の絵は board.js。
(function () {
  'use strict';

  const G = globalThis.KairanLogic;
  const B = globalThis.KairanBoard;
  const SND = globalThis.KairanSound;
  const F = globalThis.KairanFirst;
  const HAND = globalThis.FirstHand;
  const root = globalThis;
  const SLUG = 'kairanban';
  const $ = (id) => document.getElementById(id);

  // ---- 保存（キーは kairanban: で始める） ----
  function load(key, fallback) {
    try {
      const v = JSON.parse(localStorage.getItem(SLUG + ':' + key));
      return v === null || v === undefined ? fallback : v;
    } catch (e) {
      return fallback;
    }
  }
  function save(key, value) {
    try {
      localStorage.setItem(SLUG + ':' + key, JSON.stringify(value));
    } catch (e) {}
  }
  function int(v, min, fallback) {
    return Number.isInteger(v) && v >= min ? v : fallback;
  }

  let best = int(load('best', 0), 0, 0); // 回りきった、いちばん上のレベル
  let dailyLog = load('daily', {}); // { 'YYYY-MM-DD': { ms, hints, t: [ms, ms, ms] } }
  if (!dailyLog || typeof dailyLog !== 'object' || Array.isArray(dailyLog)) dailyLog = {};
  // 遊んでいいレベル。今日の3町内を回った人に、3×3の何もない町は退屈なので、4から始められる
  const reach = () => Math.max(best + 1, Object.keys(dailyLog).length ? 4 : 1);
  let level = Math.min(int(load('level', 1), 1, 1), reach()); // つぎに遊ぶレベル
  let pace = load('pace', 'up') === 'keep' ? 'keep' : 'up'; // up = レベルを上げていく / keep = このまま
  let levelChosen = false; // 上げていくとき、自分で選ぶまでは、いちばん上のレベルから始める
  let keepN = 0; // このままのとき、同じレベルの何問目か（0から）
  let seen = load('seen', []);
  if (!Array.isArray(seen)) seen = [];
  // おすそわけの日は、レベルを別に数える
  let osuBest = int(load('osu-best', 0), 0, 0);
  let osuLevel = Math.min(int(load('osu-level', 1), 1, 1), osuBest + 1); // つぎに遊ぶ町
  let osuNow = 1; // いま遊んでいる町

  // ---- 日付と、続けた日数（数え方と文言は src/lib/daily.ts と同じ） ----
  function todayJST() {
    return new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
  }
  function shiftYmd(ymd, n) {
    return new Date(Date.parse(ymd + 'T00:00:00Z') + n * 86400e3).toISOString().slice(0, 10);
  }
  const DAYS_KEY = 'arcade:daily:' + SLUG;
  function loadDays() {
    try {
      const v = JSON.parse(localStorage.getItem(DAYS_KEY) || '[]');
      return Array.isArray(v) ? v.filter((d) => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d)) : [];
    } catch (e) {
      return [];
    }
  }
  function markDay(ymd) {
    const days = [...new Set([...loadDays(), ymd])].sort().slice(-400);
    try {
      localStorage.setItem(DAYS_KEY, JSON.stringify(days));
    } catch (e) {}
  }
  // 1日休んでもつながる（休んだ日は数えない）。2日続けて休むと終わり
  function streak() {
    const set = new Set(loadDays());
    const today = todayJST();
    let d = today;
    if (!set.has(d)) d = shiftYmd(today, -1);
    if (!set.has(d)) d = shiftYmd(today, -2);
    let n = 0;
    while (set.has(d)) {
      n++;
      const prev = shiftYmd(d, -1);
      d = set.has(prev) ? prev : shiftYmd(d, -2);
    }
    return n;
  }
  function streakLine(n) {
    return n >= 2 ? n + '日続けています' : '今日が1日目。あしたも来ると2日続きます';
  }

  function fmtTime(ms) {
    const s = Math.floor(ms / 1000);
    const m = Math.floor(s / 60);
    return m > 0 ? m + '分' + String(s % 60).padStart(2, '0') + '秒' : s + '秒';
  }
  function fmtClock(ms) {
    const s = Math.floor(ms / 1000);
    return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
  }

  function publishRecord() {
    const parts = [];
    if (best > 0) parts.push('Lv.' + best + 'まで回った');
    if (osuBest > 0) parts.push('おすそわけ Lv.' + osuBest);
    const t = dailyLog[todayJST()];
    if (t) parts.push('今日 ' + fmtTime(t.ms));
    const st = streak();
    if (st >= 2) parts.push(st + '日続けています');
    if (!parts.length) return;
    try {
      localStorage.setItem('arcade:record:' + SLUG, JSON.stringify({ label: parts.join('・').slice(0, 40), updatedAt: Date.now() }));
    } catch (e) {}
  }
  function postResult(text, draw, day) {
    let image;
    try {
      image = draw && draw();
    } catch (e) {} // 絵がなくても文は送れる
    try {
      parent.postMessage({ type: 'arcade:result', slug: SLUG, text, ...(image ? { image } : {}), ...(day ? { day } : {}) }, location.origin);
    } catch (e) {}
  }

  // ---- 音（sound.js） ----
  function renderSound() {
    const on = SND.isOn();
    $('btnSound').textContent = on ? '音 入' : '音 切';
    $('btnSound').setAttribute('aria-pressed', String(on));
    $('btnMute').innerHTML = SND.icon();
    $('btnMute').setAttribute('aria-label', on ? '音を消す（いまはオン）' : '音を出す（いまはオフ）');
  }
  function toggleSound() {
    SND.toggle();
    renderSound();
  }

  // ---- 決まりの説明 ----
  const RULES = {
    tree: { name: '木', chip: '家はない', text: '木の所は空き地。家がないので通れません。' },
    wall: { name: 'へい', chip: '通れない', text: 'へいのある所は通れません。' },
    chatty: { name: '長話の家', chip: 'さいごに', text: '話が長くて帰れなくなります。いちばんさいごに届けます。' },
    slope: { name: '坂', chip: '矢印だけ', text: '矢印の向きにしか通れません。' },
    absent: { name: '留守の家', chip: '半分から', text: 'いまは留守。町の半分に届けると帰ってきます。' },
    early: { name: '早寝の家', chip: '半分まで', text: '町の半分に届けるころ、寝てしまいます。その前に行きます。' },
  };
  const ORDER = ['wall', 'chatty', 'slope', 'absent', 'early'];
  // おすそわけの日の、熱いものと、待っている人
  const DISH = {
    oden: { name: 'おでん', who: 'じいちゃん', got: 'おでんを受けとりました。あつあつ！', thanks: 'じいちゃん「あつっ。うまい」', yet: 'じいちゃん「おでんはまだ？」', cold: 'じいちゃん「ぬるい」。おでんが冷めました' },
    imo: { name: '焼きいも', who: 'ばあちゃん', got: '焼きいもを受けとりました。ほっかほか！', thanks: 'ばあちゃん「まあ、ほくほく」', yet: 'ばあちゃん「焼きいもはまだ？」', cold: 'ばあちゃん「ただのいもだね」。焼きいもが冷めました' },
  };
  const WHY = {
    far: 'となりの家へ、1軒ずつ進みます',
    edge: 'そっちは町の外です',
    hole: 'そこは空き地。家はありません',
    wall: 'へいがあって通れません',
    slope: '坂は矢印の向きにしか通れません',
    visited: 'その家にはもう届けました',
    chatty: '長話の家はいちばんさいごに',
    absent: 'まだ留守です。半分と\u2060どけると帰ってきます',
    early: 'もう寝てしまいました。半分までに行く家です',
    cold: '冷めたままでは行けません。「1手もどす」を押す',
    yet: '',
  };

  // ---- 町の用意（同じ番号なら同じ町。先に作っておくと待たせない） ----
  const cache = new Map();
  function cached(key, make) {
    if (!cache.has(key)) {
      if (cache.size > 10) cache.clear();
      cache.set(key, make());
    }
    return cache.get(key);
  }
  function levelPuzzle(lv, n) {
    return cached('L' + lv + '-' + (n || 0), () => G.levelPuzzle(lv, n || 0));
  }
  function dailyPuzzle(ymd, i) {
    return cached(ymd + '#' + i, () => G.generate(G.dailySpecs(ymd)[i], G.hashSeed('kairanban-daily-' + ymd + '-' + i)));
  }
  function warm(fn) {
    setTimeout(() => {
      try {
        fn();
      } catch (e) {}
    }, 400);
  }

  // ---- いまの状態 ----
  let screen = 'title';
  let mode = 'endless'; // 'endless' | 'daily' | 'osu'
  let run = null; // 今日の3町内: { ymd, index, times: [], hints }
  let puzzle = null;
  let board = null;
  let path = [];
  let stuck = new Set();
  let solved = false;
  let hints = 0;
  let hintCell = -1;
  let badFrom = 0;
  let restore = null; // 「最初から」や、道の途中をタップして戻した直前の道（取り消せる）
  let clock = { ms: 0, since: 0, running: false };
  let flashTimer = 0;
  let queue = []; // 本物の町の前に出す、小さな町の名前（first.js）
  let then = null; // 小さな町が終わったら始めるもの
  let tinyTimer = 0;
  let backArmed = 0;

  function startClock() {
    if (clock.running || solved || puzzle.tiny) return;
    clock.running = true;
    clock.since = performance.now();
  }
  function stopClock() {
    if (!clock.running) return;
    clock.ms += performance.now() - clock.since;
    clock.running = false;
  }
  function elapsed() {
    return clock.ms + (clock.running ? performance.now() - clock.since : 0);
  }
  setInterval(() => {
    if (screen !== 'play') return;
    $('time').textContent = fmtClock(elapsed());
    showHints();
  }, 250);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      if (clock.running) {
        stopClock();
        clock.paused = true;
      }
    } else if (clock.paused) {
      clock.paused = false;
      startClock();
    }
  });

  // ---- 初めての人に、手で見せる ----
  const FIRST_LINE = HAND.touch ? 'となりの家へ指でなぞる' : 'となりの家へ。クリックか矢印キー';
  let newWall = false; // この町で初めてへいを見る
  function novice() {
    return !load('rules', 0) && best < 1 && !seen.length && !loadDays().length && !Object.keys(dailyLog).length;
  }
  function teach() {
    const showing = screen === 'play' && !solved && $('sheet').hidden && (puzzle.tiny || (mode === 'endless' && level === 1 && novice()));
    if (showing && stuck.size && path.length > 1) {
      return HAND.show({ key: 'undo', at: () => $('btnUndo') });
    }
    if (showing && path.length === 1 && (!puzzle.tiny || puzzle.tiny === 'home' || puzzle.tiny === 'osusowake')) {
      const way = puzzle.solution.slice(0, 3);
      return HAND.show({ key: 'go', at: HAND.touch ? () => way.map(board.pointOf) : () => board.svg.querySelector('.tile[data-c="' + way[1] + '"]') });
    }
    HAND.hide();
  }

  // ---- 文の表示 ----
  /** 持ちもの。町の上に、ひと組ずつ大きく */
  function renderHands() {
    const el = $('hands');
    const pairs = puzzle.pairs || [];
    el.hidden = !pairs.length;
    if (el.childElementCount !== pairs.length || el.dataset.town !== String(townNo)) {
      el.dataset.town = String(townNo);
      el.innerHTML = '';
      pairs.forEach((q) => {
        const d = DISH[q.food];
        const li = document.createElement('li');
        const b = document.createElement('button');
        b.type = 'button';
        b.innerHTML = '<span class="hand-art">' + B.mono(q.food) + '</span><span class="hand-words"><span class="hand-to">' + d.who + 'へ</span><span class="hand-state"></span></span>';
        b.addEventListener('click', () => flash(d.name + 'は、受けとってから' + q.k + '軒のうちに' + d.who + 'の家へ', ''));
        li.appendChild(b);
        el.appendChild(li);
      });
    }
    G.carry(puzzle, path).forEach((s, i) => {
      const q = pairs[i];
      const li = el.children[i];
      li.className = s.state + (s.state === 'carry' && s.left === 1 ? ' last' : '');
      const html = s.state === 'wait' ? q.k + '軒以内' : s.state === 'carry' ? 'あと<b>' + s.left + '</b>軒' : s.state === 'done' ? 'とどいた' : '冷めた';
      li.querySelector('.hand-state').innerHTML = html;
      li.querySelector('button').setAttribute('aria-label', DISH[q.food].name + 'を' + DISH[q.food].who + 'へ。' + li.querySelector('.hand-state').textContent);
      li.querySelectorAll('.steam path').forEach((p, n) => (p.style.opacity = s.state === 'cold' || s.state === 'done' ? 0 : n < Math.ceil((3 * s.left) / q.k) ? 1 : 0));
    });
  }
  const coldDish = () => (puzzle.pairs ? G.carry(puzzle, path).findIndex((c) => c.state === 'cold') : -1);
  function osuMsg() {
    const s = G.carry(puzzle, path);
    const cold = coldDish();
    if (cold >= 0 && badFrom <= 0 && hintCell < 0) return [DISH[puzzle.pairs[cold].food].cold, 'warn'];
    if (badFrom > 0 || hintCell >= 0 || stuck.size) return null;
    const i = s.findIndex((c) => c.state === 'carry' && c.left === 1);
    if (i >= 0) return ['つぎが' + DISH[puzzle.pairs[i].food].who + 'の家でないと、冷めます', 'warn'];
    if (s.length > 1 && s.every((c) => c.state === 'carry')) return ['2つ持ちました。どちらも冷めるまえに', ''];
    const held = s.findIndex((c) => c.state === 'carry');
    if (held >= 0) return [DISH[puzzle.pairs[held].food].name + 'が冷める前に' + DISH[puzzle.pairs[held].food].who + 'の家へ', puzzle.tiny ? 'teach' : ''];
    if (path.length === 1) {
      if (puzzle.pairs.length > 1) return ['ふたりにあついまま届けます', ''];
      const d = DISH[puzzle.pairs[0].food];
      return [d.name + 'を受けとって、' + d.who + 'の家へ', puzzle.tiny ? 'teach' : ''];
    }
    return null;
  }
  function baseMsg() {
    const left = puzzle.n - path.length;
    if (puzzle.pairs && !solved) {
      const own = osuMsg();
      if (own) return own;
    }
    if (puzzle.tiny) {
      if (solved) return [puzzle.pairs ? '熱いうちに届いた！' : '全部の家にとどけた！', 'good'];
      if (stuck.size) return ['ふるえている家にもう行けない', 'warn'];
      if (puzzle.tiny === 'home' && path.length === 1) return [FIRST_LINE, 'teach'];
      if (puzzle.tiny === 'absent' && path.length - 1 >= puzzle.half) return ['半分とどけたら、帰ってきた', 'teach'];
      return [puzzle.line, 'teach'];
    }
    if (solved) {
      return [fmtTime(clock.ms) + (hints ? '・ヒント' + hints + '回' : '・ヒントなし'), 'good'];
    }
    if (badFrom > 0) return ['赤い線からは、全部は回れません。赤丸の家をタップして戻します', 'warn'];
    if (hintCell >= 0) return ['赤丸の家がつぎの1軒です', ''];
    if (stuck.size) return ['ふるえている家にもう行けません。少し戻します', 'warn'];
    if (mode === 'endless' && level === 1) {
      if (novice()) return [path.length === 1 ? FIRST_LINE : '全部の家に、1回ずつ（あと' + left + '軒）', 'teach'];
      return [path.length === 1 ? 'となりの家へ指でなぞります' : '全部の家に1回ずつ（あと' + left + '軒）', ''];
    }
    if (path.length === 1 && newWall) return ['へいのある所は通れません', ''];
    if (path.length === 1) return ['全部の家に1回ずつとどけます', ''];
    return ['あと' + left + '軒', ''];
  }
  function showMsg(text, cls) {
    const el = $('msg');
    if (el.textContent !== text) el.textContent = text;
    el.className = 'msg' + (cls ? ' ' + cls : '');
  }
  function flash(text, cls) {
    clearTimeout(flashTimer);
    showMsg(text, cls);
    const el = $('msg');
    el.classList.remove('pulse');
    void el.offsetWidth;
    el.classList.add('pulse');
    flashTimer = setTimeout(() => {
      flashTimer = 0;
      if (screen === 'play') showMsg.apply(null, baseMsg());
    }, 2600);
  }

  function refresh() {
    const p = puzzle;
    const d = path.length - 1;
    const m = p.n - 1;
    const timed = p.rules.includes('absent') || p.rules.includes('early');
    board.update({ path, stranded: stuck, home: d >= p.half, hintCell, badFrom, solved, carry: G.carry(p, path) });
    $('ptext').innerHTML = 'とどけた <b>' + d + '</b>/' + m + '軒';
    $('phalf').textContent = !timed ? '' : d >= p.half ? '半分とどけた' : '半分まで あと' + (p.half - d) + '軒';
    $('pfill').style.width = (d / m) * 100 + '%';
    $('ptick').hidden = !timed;
    $('ptick').style.left = (p.half / m) * 100 + '%';
    if (!flashTimer) showMsg.apply(null, baseMsg());
    renderHands();
    showHints();
    $('btnUndo').textContent = restore ? '取り消す' : '1手もどす';
    $('btnUndo').classList.toggle('nudge', stuck.size > 0 && !restore);
    $('time').textContent = fmtClock(elapsed());
    teach();
  }

  function setBar() {
    const tiny = !!puzzle.tiny;
    $('btnUndo').hidden = solved && !tiny;
    for (const id of ['btnHint', 'btnReset']) $(id).hidden = solved || tiny;
    $('btnSkip').hidden = !tiny;
    if (tiny) {
      $('btnNext').hidden = $('btnAgain').hidden = true;
      return;
    }
    $('btnNext').hidden = !solved;
    $('btnAgain').hidden = !solved || mode === 'daily';
    if (!solved) return;
    if (mode !== 'daily') $('btnNext').textContent = 'つぎの町へ';
    else $('btnNext').textContent = run.index < 2 ? run.index + 2 + '丁目へ' : '結果を見る';
  }

  function renderLegend() {
    const el = $('legend');
    el.innerHTML = '';
    for (const type of ['tree', ...ORDER]) {
      if (puzzle.tiny || !(type === 'tree' ? puzzle.open.some((o) => !o) : puzzle.rules.includes(type))) continue;
      const li = document.createElement('li');
      const b = document.createElement('button');
      b.type = 'button';
      b.innerHTML = B.icon(type) + '<span>' + RULES[type].chip + '</span>';
      b.setAttribute('aria-label', RULES[type].name + '。' + RULES[type].text);
      b.addEventListener('click', () => flash(RULES[type].name + '：' + RULES[type].text, ''));
      li.appendChild(b);
      el.appendChild(li);
    }
  }

  // ---- 町を始める ----
  /** この町で初めて出てくる決まりがあれば、先に、その決まりだけの小さな町を1つずつ。 */
  function startPuzzle(p) {
    const fresh = ORDER.filter((t) => p.rules.includes(t) && !seen.includes(t));
    const label = $('label').textContent;
    const sub = $('sublabel').textContent;
    queue = (mode !== 'endless' && novice() ? ['home'] : [])
      .concat(mode === 'osu' && !seen.includes('osusowake') ? ['osusowake'] : [])
      .concat(fresh.filter((t) => F.types.includes(t)));
    then = () => {
      then = null;
      $('label').textContent = label;
      $('sublabel').textContent = sub;
      newWall = fresh.includes('wall');
      learned(fresh);
      layPuzzle(p);
    };
    if (queue.length) nextTiny();
    else then();
  }
  function learned(types) {
    const add = types.filter((t) => !seen.includes(t));
    if (!add.length) return;
    seen = seen.concat(add);
    save('seen', seen);
  }
  function nextTiny() {
    clearTimeout(tinyTimer);
    if (!then || screen !== 'play') return;
    if (puzzle && puzzle.tiny && solved) {
      if (puzzle.tiny === 'home') save('rules', 1);
      else learned([puzzle.tiny]);
    }
    if (!queue.length) {
      if (mode === 'daily') save('rules', 1);
      return then();
    }
    const p = F.town(queue.shift());
    $('label').textContent = p.label;
    $('sublabel').textContent = '';
    layPuzzle(p);
  }
  function skipTiny() {
    queue = [];
    save('rules', 1);
    nextTiny();
  }
  let townNo = 0;
  function layPuzzle(p) {
    const slide = !!p.tiny || !!(puzzle && puzzle.tiny);
    puzzle = p;
    townNo++;
    path = [p.start];
    stuck = new Set();
    solved = false;
    hints = 0;
    hintCell = -1;
    badFrom = 0;
    restore = null;
    clock = { ms: 0, since: 0, running: false };
    clearTimeout(flashTimer);
    flashTimer = 0;
    backArmed = 0;
    clearTimeout(tinyTimer);
    $('play').classList.toggle('tiny', !!p.tiny);
    board = B.create($('board'), p);
    $('board').classList.remove('enter');
    if (slide) {
      void $('board').getBoundingClientRect();
      $('board').classList.add('enter');
    }
    $('board').setAttribute('aria-label', '町の地図。たて' + p.rows + '軒、よこ' + p.cols + '軒');
    renderLegend();
    $('play').classList.toggle('osu', !!p.pairs);
    setBar();
    refresh();
  }
  function osuPuzzle(lv) {
    return cached('O' + lv, () => G.osuPuzzle(lv));
  }
  function startOsu(lv) {
    mode = 'osu';
    run = null;
    osuNow = lv;
    showPlay();
    $('label').textContent = 'Lv.' + lv;
    $('sublabel').textContent = 'おすそわけ';
    startPuzzle(osuPuzzle(lv));
    warm(() => osuPuzzle(lv + 1));
  }
  function showPlay() {
    screen = 'play';
    $('app').dataset.screen = 'play';
    $('title').hidden = true;
    $('play').hidden = false;
  }
  function startEndless(lv, n) {
    mode = 'endless';
    run = null;
    level = lv;
    keepN = pace === 'keep' ? n || 0 : 0;
    save('level', level);
    showPlay();
    const p = levelPuzzle(lv, keepN);
    $('label').textContent = 'Lv.' + lv + (pace === 'keep' ? '・' + (keepN + 1) + '問目' : '');
    $('sublabel').textContent = p.cols + '×' + p.rows + 'の町';
    startPuzzle(p);
    warm(() => (pace === 'keep' ? levelPuzzle(lv, keepN + 1) : levelPuzzle(lv + 1)));
  }
  function startDaily() {
    mode = 'daily';
    run = { ymd: todayJST(), index: 0, times: [], towns: [], hints: 0 };
    showPlay();
    startDailyTown();
  }
  function startDailyTown() {
    const p = dailyPuzzle(run.ymd, run.index);
    $('label').textContent = run.index + 1 + '丁目';
    $('sublabel').textContent = '今日の3町内 ' + (run.index + 1) + '/3';
    startPuzzle(p);
    if (run.index < 2) warm(() => dailyPuzzle(run.ymd, run.index + 1));
  }

  // ---- 道をのばす・戻す ----
  function neighbor(cell, dir) {
    const r = Math.floor(cell / puzzle.cols) + [-1, 0, 1, 0][dir];
    const c = (cell % puzzle.cols) + [0, 1, 0, -1][dir];
    if (r < 0 || c < 0 || r >= puzzle.rows || c >= puzzle.cols) return -1;
    return r * puzzle.cols + c;
  }
  function reject(why, cell, dir) {
    board.bump(dir, cell);
    const waiting = why === 'yet' && puzzle.pairs.find((q) => q.to === cell);
    flash(waiting ? DISH[waiting.food].yet : WHY[why], 'warn');
    SND.no();
  }
  function changed(kind) {
    const before = stuck.size;
    stuck = new Set(G.stranded(puzzle, path));
    hintCell = -1;
    badFrom = 0;
    if (kind !== 'step') {
      clearTimeout(flashTimer);
      flashTimer = 0;
    }
    if (G.solved(puzzle, path)) return win();
    const d = path.length - 1;
    const news = kind === 'step' && puzzle.pairs ? dishNews() : null;
    if (news) {
      clearTimeout(flashTimer);
      flashTimer = 0;
      news.sound();
      refresh();
      if (news.text) flash(news.text, news.cls);
      return;
    }
    if (kind === 'step') {
      const timed = puzzle.rules.includes('absent') || puzzle.rules.includes('early');
      if (timed && d === puzzle.half && puzzle.tiny) {
        clearTimeout(flashTimer);
        flashTimer = 0;
        SND.half();
      } else if (timed && d === puzzle.half) {
        flash(puzzle.rules.includes('absent') ? '半分とどけました。留守の家に人が帰ってきました' : '半分とどけました', '');
        SND.half();
      } else {
        SND.step(d, puzzle.n - 1);
        if (stuck.size && !before) {
          clearTimeout(flashTimer);
          flashTimer = 0;
        }
      }
    } else SND.undo();
    refresh();
  }
  /** いまの1歩で、受けとった・届けた・冷めた */
  function dishNews() {
    const now = G.carry(puzzle, path);
    const was = G.carry(puzzle, path.slice(0, -1));
    for (let i = 0; i < now.length; i++) {
      if (now[i].state === was[i].state) continue;
      const d = DISH[puzzle.pairs[i].food];
      if (now[i].state === 'cold') return { text: '', sound: SND.no };
      // あと1軒のときや、小さな町では、下の1行をそのまま出す
      const quiet = puzzle.tiny || now.some((c) => c.state === 'cold' || (c.state === 'carry' && c.left === 1));
      if (now[i].state === 'carry') return { text: quiet || now.every((c) => c.state === 'carry') && now.length > 1 ? '' : d.got, cls: '', sound: SND.hint };
      if (now[i].state === 'done') return { text: quiet ? '' : d.thanks, cls: 'good-line', sound: SND.half };
    }
    return null;
  }
  function step(to) {
    const res = G.tryMove(puzzle, path, to);
    if (!res.ok) return res;
    startClock();
    path.push(to);
    restore = null;
    changed('step');
    return res;
  }
  function popOne() {
    path.pop();
    restore = null;
    changed('undo');
  }
  // cell のほうへ、まっすぐ進めるだけ進む（1つ前の家へ戻る向きなら、戻る）
  function goToward(cell, quietFar) {
    const head = path[path.length - 1];
    if (cell === head) return;
    const cols = puzzle.cols;
    const dr = Math.floor(cell / cols) - Math.floor(head / cols);
    const dc = (cell % cols) - (head % cols);
    if (dr !== 0 && dc !== 0) {
      if (!quietFar) reject('far', cell, Math.abs(dc) >= Math.abs(dr) ? (dc > 0 ? 1 : 3) : dr > 0 ? 2 : 0);
      return;
    }
    const dir = dr === 0 ? (dc > 0 ? 1 : 3) : dr > 0 ? 2 : 0;
    while (!solved && path[path.length - 1] !== cell) {
      const next = neighbor(path[path.length - 1], dir);
      if (path.length >= 2 && next === path[path.length - 2]) {
        popOne();
        continue;
      }
      const res = step(next);
      if (!res.ok) {
        reject(res.why, next, dir);
        break;
      }
    }
  }
  function moveDir(dir) {
    if (solved) return;
    const head = path[path.length - 1];
    const next = neighbor(head, dir);
    if (next < 0) return reject('edge', -1, dir);
    if (path.length >= 2 && next === path[path.length - 2]) return popOne();
    const res = step(next);
    if (!res.ok) reject(res.why, next, dir);
  }
  function undo() {
    if (solved) return;
    if (restore) {
      path = restore;
      restore = null;
      return changed('restore');
    }
    if (path.length <= 1) return flash('ここが出発の家です。これより前には戻れません', '');
    popOne();
  }
  function rewindTo(len) {
    if (len >= path.length) return;
    restore = path.slice();
    path.length = len;
    changed('rewind');
  }
  function reset() {
    if (solved) return;
    if (path.length <= 1) return flash('まだ出発の家にいます', '');
    rewindTo(1);
    flash('最初からにしました（「取り消す」で、元の道に戻せます）', '');
  }
  // 1つの町に3回。1分たつごとに1回ふえる（前は何回でも出て、ヒントだけで町が終わった）
  const hintsLeft = () => Math.max(0, 3 + Math.floor(elapsed() / 60000) - hints);
  function showHints() {
    $('btnHint').textContent = 'ヒント ' + hintsLeft();
    $('btnHint').classList.toggle('empty', !hintsLeft());
  }
  function hint() {
    if (solved || puzzle.tiny) return;
    if (hintCell >= 0) return; // もう出ている
    if (!hintsLeft()) return flash('ヒントは、1分たつごとに1回ふえます', 'warn');
    const h = G.hint(puzzle, path);
    hints++;
    if (run) run.hints++;
    clearTimeout(flashTimer);
    flashTimer = 0;
    if (h.type === 'next') {
      hintCell = h.cell;
      badFrom = 0;
    } else {
      badFrom = h.keep;
      hintCell = path[h.keep - 1];
    }
    SND.hint();
    refresh();
  }

  // ---- できあがり ----
  function win() {
    solved = true;
    stopClock();
    restore = null;
    clearTimeout(flashTimer);
    flashTimer = 0;
    refresh();
    const drawing = board.celebrate(path);
    SND.win();
    if (puzzle.tiny) {
      setBar();
      tinyTimer = setTimeout(nextTiny, 1150);
      return;
    }
    save('rules', 1);
    if (mode === 'osu') {
      osuBest = Math.max(osuBest, osuNow);
      osuLevel = osuNow + 1;
      save('osu-best', osuBest);
      save('osu-level', osuLevel);
      publishRecord();
      const what = puzzle.pairs.map((q) => DISH[q.food].name).join('と');
      postResult(
        '回覧板 おすそわけの日 Lv.' + osuNow + '（' + puzzle.cols + '×' + puzzle.rows + 'の町）\n' +
          what + 'を冷まさずに届けた\n' + fmtTime(clock.ms) + '・' + (hints ? 'ヒント' + hints + '回' : 'ヒントなし'),
        () => root.KairanPhoto.ofTown(puzzle, path, ['おすそわけ Lv.' + osuNow, what + 'も熱いまま', fmtTime(clock.ms)]),
      );
      return setBar();
    }
    if (mode === 'endless') {
      const first = level > best;
      if (first) levelChosen = false;
      best = Math.max(best, level);
      save('best', best);
      if (pace === 'keep') {
        publishRecord();
        postResult(
          '回覧板 Lv.' + level + '（' + puzzle.cols + '×' + puzzle.rows + 'の町）のまま\n' +
            (keepN + 1) + '町つづけて全部の家に届けた',
          () => root.KairanPhoto.ofTown(puzzle, path, ['Lv.' + level, keepN + 1 + '町め', fmtTime(clock.ms)]),
        );
        return setBar();
      }
      save('level', level + 1);
      publishRecord();
      postResult(
        '回覧板 Lv.' + level + '（' + puzzle.cols + '×' + puzzle.rows + 'の町・' + puzzle.n + '軒）\n' +
          fmtTime(clock.ms) + 'で全部の家に届けた・' + (hints ? 'ヒント' + hints + '回' : 'ヒントなし') +
          (first && level > 1 ? '\nさいこう記録 Lv.' + best : ''),
        () => root.KairanPhoto.ofTown(puzzle, path, ['Lv.' + level, puzzle.n + '軒を1本の線', fmtTime(clock.ms)]),
      );
    } else {
      run.times.push(clock.ms);
      run.towns.push({ p: puzzle, path: path.slice() });
      if (run.index === 2) finishDaily(drawing);
    }
    setBar();
  }
  function finishDaily(drawing) {
    // 紙に書いてある3つの秒を足した数と、合うように
    const total = run.times.reduce((a, b) => a + Math.floor(b / 1000) * 1000, 0);
    const prev = dailyLog[run.ymd];
    if (!prev) {
      // 記録は、その日の最初の1回
      dailyLog[run.ymd] = { ms: Math.round(total), hints: run.hints, t: run.times.map(Math.round) };
      const keys = Object.keys(dailyLog).sort();
      while (keys.length > 60) delete dailyLog[keys.shift()];
      save('daily', dailyLog);
    }
    markDay(run.ymd);
    publishRecord();
    const st = streak();
    const y = dailyLog[shiftYmd(run.ymd, -1)];
    let cmp = '';
    if (!prev && y) {
      const d = Math.round((y.ms - total) / 1000);
      cmp = d > 0 ? 'きのうより' + fmtTime(d * 1000) + 'はやい' : d < 0 ? 'きのうより' + fmtTime(-d * 1000) + 'おそい' : 'きのうと同じ時間';
    }
    run.result = { total, prev, st, cmp };
    const md = run.ymd.slice(5).replace('-', '/').replace(/^0/, '');
    postResult(
      '回覧板 今日の3町内（' + md + '）\n' +
        fmtTime(total) + '・' + (run.hints ? 'ヒント' + run.hints + '回' : 'ヒントなし') + '\n' +
        run.times.map((t, i) => i + 1 + '丁目 ' + fmtTime(t)).join('／') + '\n' +
        (st >= 2 ? st + '日続けています' : '同じ町、あなたは何分で回れる？'),
      () => root.KairanPhoto.ofDay(run.towns.map((t) => t.p), run.times.map(fmtClock), fmtTime(total)),
      // きのうの自分とくらべる: その日の最初の記録
      { date: run.ymd, value: Math.floor(dailyLog[run.ymd].ms / 1000), unit: '秒', hints: dailyLog[run.ymd].hints },
    );
    setTimeout(() => {
      if (screen === 'play' && mode === 'daily' && run && run.result && $('sheet').hidden) resultSheet();
    }, drawing + 1300);
  }
  function next() {
    if (!solved) return;
    if (puzzle.tiny) return nextTiny();
    if (mode === 'osu') return startOsu(osuNow + 1);
    if (mode === 'endless') return pace === 'keep' ? startEndless(level, keepN + 1) : startEndless(level + 1);
    if (run.index < 2) {
      run.index++;
      startDailyTown();
    } else resultSheet();
  }

  // ---- 重ねて出すカード ----
  let sheetClose = null;
  function openSheet(html, onClose, cls) {
    sheetClose = onClose || null;
    HAND.hide();
    $('card').innerHTML = html;
    $('card').className = 'card' + (cls ? ' ' + cls : '');
    $('sheet').hidden = false;
    $('sheet').scrollTop = 0;
    const main = $('card').querySelector('.btn.primary');
    if (main) {
      try {
        main.focus({ preventScroll: true });
      } catch (e) {}
    }
  }
  function closeSheet() {
    if ($('sheet').hidden) return;
    $('sheet').hidden = true;
    $('card').innerHTML = '';
    const fn = sheetClose;
    sheetClose = null;
    if (fn) fn();
  }
  function ruleRows(types) {
    return types.map((t) => '<li>' + B.icon(t) + '<div><b>' + RULES[t].name + '</b><span>' + RULES[t].text + '</span></div></li>').join('');
  }
  function helpSheet() {
    openSheet(
      '<h2>遊び方</h2><ul class="rules">' +
        '<li>' + B.icon('board') + '<div><b>となりの家へなぞる</b><span>回覧板のある家から線がのびます。</span></div></li>' +
        '<li>' + B.icon('on') + '<div><b>全部の家に1回ずつ</b><span>同じ家は2回通れません。</span></div></li>' +
        '<li>' + B.mono('oden') + '<div><b>おすそわけの日</b><span>熱いものを受けとったら、書いてある軒数のうちに待っている家へ。</span></div></li>' +
        '</ul><details class="more"><summary style="padding:12px 0;font-weight:700;cursor:pointer">くわしく</summary><ul class="rules"><li class="plain"><div><b>戻るとき</b><span>線を逆になぞるか、線の上の家をタップ。もう行けない家ができると、ふるえて知らせます。</span></div></li>' +
        '<li class="plain"><div><b>ヒント</b><span>1つの町に3回。1分たつごとに1回ふえます。</span></div></li>' +
        '</ul><h3>町内の決まり</h3><ul class="rules two">' + ruleRows(ORDER) + '</ul>' +
        '<p class="keys">キーボード：矢印 進む・戻る／Z 1手もどす／R 最初から／H ヒント／Enter つぎへ／M 音／Esc タイトルへ</p></details>' +
        '<div class="actions"><button class="btn primary" type="button" data-act="close">とじる</button></div>',
    );
  }
  /** 今日の結果: 町内を回ってもどってきた回覧板。判をおす欄に、1丁目ずつ済の判がならぶ。 */
  function resultSheet() {
    const r = run.result;
    const md = Number(run.ymd.slice(5, 7)) + '月' + Number(run.ymd.slice(8)) + '日';
    openSheet(
      '<div class="kairan"><i class="kclip" aria-hidden="true"></i><p class="kdate">' + md + '</p><h2>回覧</h2><ol>' +
        run.times.map((t, i) => '<li>' + B.thumb(run.towns[i].p, run.towns[i].path) + '<b>' + (i + 1) + '丁目</b><span class="ktime">' + fmtClock(t) + '</span><i class="hanko" style="--k:' + i + '" aria-label="済">済</i></li>').join('') +
        '</ol><p class="ktotal"><span>ぜんぶで</span><b>' + fmtTime(r.total) + '</b></p></div>' +
        '<p>' + (run.hints ? 'ヒント' + run.hints + '回' : 'ヒントなし') + (r.cmp ? '。' + r.cmp : '') + '。' + (r.prev ? '今日の記録は最初の1回（' + fmtTime(r.prev.ms) + '）のままです。' : streakLine(r.st) + '。') + '<br>あしたの町は0時にかわります。</p>' +
        '<div class="actions"><button class="btn" type="button" data-act="title">タイトルへ</button>' +
        '<button class="btn primary" type="button" data-act="endless">どんどん遊ぶ</button></div>',
      null,
      'result',
    );
  }
  $('sheet').addEventListener('click', (e) => {
    const b = e.target.closest('[data-act]');
    if (!b) return;
    const act = b.dataset.act;
    closeSheet();
    if (act === 'title') showTitle();
    else if (act === 'endless') startEndless(pace === 'up' && !levelChosen ? reach() : level);
  });

  // ---- タイトル ----
  function showTitle() {
    screen = 'title';
    $('app').dataset.screen = 'title';
    clearTimeout(tinyTimer);
    HAND.hide();
    stopClock();
    closeSheet();
    $('play').hidden = true;
    $('title').hidden = false;
    const today = todayJST();
    const days = loadDays();
    const done = days.includes(today);
    const st = streak();
    const rec = dailyLog[today];
    let sub = 'だれでも同じ問題';
    if (done) sub = '今日は済み' + (rec ? ' ' + fmtTime(rec.ms) : '');
    else if (st >= 2) sub = st + '日続けています';
    else if (st === 1) sub = '今日で2日続きます';
    $('dailySub').textContent = sub;
    $('btnDaily').classList.toggle('main', !done);
    $('btnEndless').classList.toggle('main', done);
    const week = $('week');
    week.innerHTML = '';
    if (days.length) {
      for (let i = 6; i >= 0; i--) {
        const dot = document.createElement('i');
        if (days.includes(shiftYmd(today, -i))) dot.className = 'done';
        if (i === 0) dot.classList.add('today');
        week.appendChild(dot);
      }
      week.setAttribute('aria-label', 'この7日のうち、' + [0, 1, 2, 3, 4, 5, 6].filter((i) => days.includes(shiftYmd(today, -i))).length + '日遊びました');
    }
    week.hidden = !days.length;
    level = Math.max(1, Math.min(level, reach()));
    if (pace === 'up' && !levelChosen) level = reach();
    $('osuSub').textContent = osuBest > 0 ? 'つぎは\u00a0Lv.' + osuLevel : 'おでんが冷める前に';
    renderLevel();
    renderSound();
    warm(() => {
      dailyPuzzle(today, 0);
      levelPuzzle(level);
    });
  }
  function renderLevel() {
    if (pace === 'keep') $('endlessSub').textContent = 'Lv.' + level + 'のまま';
    else $('endlessSub').textContent = best > 0 ? 'さいこう Lv.' + best : 'だんだんむずかしく';
    for (const b of $('paceSeg').querySelectorAll('button')) b.setAttribute('aria-pressed', String(b.dataset.pace === pace));
    $('stepLabel').textContent = pace === 'keep' ? '遊ぶ町' : 'はじめる町';
    $('stepper').hidden = reach() < 2;
    $('lvNow').textContent = 'Lv.' + level;
    $('lvDown').disabled = level <= 1;
    $('lvUp').disabled = level >= reach();
  }
  function goBack() {
    if (screen !== 'play') return;
    const losing = mode === 'daily' && run && !run.result && (run.index > 0 || (path.length > 1 && !puzzle.tiny));
    if (losing && Date.now() - backArmed > 3000) {
      backArmed = Date.now();
      return flash('もう一度押すと、今日の3町内を途中でやめます', 'warn');
    }
    showTitle();
  }

  // ---- ボタン ----
  $('btnDaily').addEventListener('click', startDaily);
  $('btnOsu').addEventListener('click', () => startOsu(osuLevel));
  $('osuArt').innerHTML = B.mono('oden');
  $('btnEndless').addEventListener('click', () => startEndless(level));
  $('lvDown').addEventListener('click', () => {
    if (level > 1) level--;
    levelChosen = true;
    renderLevel();
  });
  $('lvUp').addEventListener('click', () => {
    if (level < reach()) level++;
    levelChosen = true;
    renderLevel();
  });
  $('btnHelp').addEventListener('click', helpSheet);
  $('btnSound').addEventListener('click', toggleSound);
  $('btnMute').addEventListener('click', toggleSound);
  $('btnBack').addEventListener('click', goBack);
  $('btnUndo').addEventListener('click', undo);
  $('btnHint').addEventListener('click', hint);
  $('btnReset').addEventListener('click', reset);
  $('btnNext').addEventListener('click', next);
  $('btnSkip').addEventListener('click', skipTiny);
  $('btnAgain').addEventListener('click', () => (mode === 'osu' ? startOsu(osuNow) : startEndless(level, keepN)));
  $('paceSeg').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    pace = b.dataset.pace === 'keep' ? 'keep' : 'up';
    save('pace', pace);
    if (pace === 'up' && !levelChosen) level = reach();
    renderLevel();
  });

  // ---- 指・マウス ----
  const svg = $('board');
  let drag = null;
  svg.addEventListener('pointerdown', (e) => {
    if (e.button > 0 || !puzzle) return;
    e.preventDefault();
    if (solved) return;
    const cell = board.cellAt(e.clientX, e.clientY, 0);
    if (cell < 0) return;
    if (!puzzle.open[cell]) return reject('hole', -1, -1);
    try {
      svg.setPointerCapture(e.pointerId);
    } catch (err) {}
    drag = { id: e.pointerId, last: cell };
    const idx = path.indexOf(cell);
    if (idx === path.length - 1) return;
    if (idx >= 0) rewindTo(idx + 1);
    else goToward(cell, false);
  });
  svg.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    e.preventDefault();
    let list = e.getCoalescedEvents ? e.getCoalescedEvents() : null;
    if (!list || !list.length) list = [e];
    for (const ev of list) {
      if (solved) break;
      const cell = board.cellAt(ev.clientX, ev.clientY, 13);
      if (cell < 0 || cell === drag.last) continue;
      drag.last = cell;
      if (!puzzle.open[cell]) {
        flash(WHY.hole, 'warn');
        continue;
      }
      goToward(cell, true);
    }
  });
  const endDrag = (e) => {
    if (drag && e.pointerId === drag.id) drag = null;
  };
  svg.addEventListener('pointerup', endDrag);
  svg.addEventListener('pointercancel', endDrag);
  svg.addEventListener('contextmenu', (e) => e.preventDefault());
  // なぞっている間にページが動かないように
  svg.addEventListener('touchstart', (e) => e.preventDefault(), { passive: false });
  svg.addEventListener('touchmove', (e) => e.preventDefault(), { passive: false });

  // ---- キーボード ----
  const DIRS = { ArrowUp: 0, ArrowRight: 1, ArrowDown: 2, ArrowLeft: 3, w: 0, d: 1, s: 2, a: 3 };
  window.addEventListener('keydown', (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    const onButton = e.target && e.target.tagName === 'BUTTON';
    const press = key === 'Enter' || key === ' ';
    // 矢印キーとスペースでページが動かないように（ボタンの上の Enter・スペースは、そのボタンを押す）
    if (key.startsWith('Arrow') || (key === ' ' && !onButton)) e.preventDefault();
    if (press && onButton) return;
    if (!$('sheet').hidden) {
      if (press || key === 'Escape') {
        const main = $('card').querySelector('.btn.primary');
        if (key === 'Escape' || !main) closeSheet();
        else main.click();
      }
      return;
    }
    if (screen === 'title') {
      if (press) {
        e.preventDefault();
        startDaily();
      }
      return;
    }
    if (key in DIRS) return moveDir(DIRS[key]);
    if (key === 'z' || key === 'u' || key === 'Backspace') {
      e.preventDefault();
      return undo();
    }
    if (key === 'r') return reset();
    if (key === 'h') return hint();
    if (key === 'm') return toggleSound();
    if (key === 'Escape') return goBack();
    if (press || key === 'n') next();
  });

  showTitle();
})();
