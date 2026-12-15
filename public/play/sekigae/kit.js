// 席替え: 道具（保存・毎日の記録・音・顔の絵）。画面の動きは game.js。
(function (root) {
  'use strict';
  const SLUG = 'sekigae';

  // ---------- 保存（かならず try/catch の中） ----------
  function lsGet(key) {
    try {
      return localStorage.getItem(key);
    } catch (e) {
      return null;
    }
  }
  function lsSet(key, value) {
    try {
      localStorage.setItem(key, value);
    } catch (e) {}
  }
  function readJson(key) {
    try {
      return JSON.parse(lsGet(key) || 'null');
    } catch (e) {
      return null;
    }
  }

  // ---------- 日本時間の日付と、続けた日数（src/lib/daily.ts と同じ数え方・同じ文言） ----------
  const DAILY_KEY = 'arcade:daily:' + SLUG;
  function jstYmd() {
    return new Date(Date.now() + 9 * 3600 * 1000).toISOString().slice(0, 10);
  }
  function shiftYmd(ymd, n) {
    return new Date(Date.parse(ymd + 'T00:00:00Z') + n * 86400e3).toISOString().slice(0, 10);
  }
  function loadDays() {
    const a = readJson(DAILY_KEY);
    if (!Array.isArray(a)) return [];
    const days = a.filter((x) => typeof x === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(x));
    return Array.from(new Set(days)).sort().slice(-400);
  }
  function addDay(ymd) {
    const days = Array.from(new Set(loadDays().concat(ymd))).sort().slice(-400);
    lsSet(DAILY_KEY, JSON.stringify(days));
  }
  // 1日休んでもつながる（休んだ日は数えない）。2日続けて休むと終わり
  function streakOf(days, today) {
    const set = new Set(days);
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
  function currentStreak() {
    return streakOf(loadDays(), jstYmd());
  }
  function streakLine(streak) {
    return streak >= 2 ? streak + '日続けています' : '今日が1日目。あしたも来ると2日続きます';
  }

  // ---------- 今日の問題の進みぐあい ----------
  // { date, done: [{ m: まちがい, h: 教えて, t: 秒 }], cur: { i, m, h } | null, finished }
  function loadDaily(ymd) {
    const o = readJson(SLUG + ':daily');
    if (o && o.date === ymd && Array.isArray(o.done)) {
      const done = o.done
        .filter((r) => r && typeof r === 'object')
        .slice(0, 3)
        .map((r) => ({ m: r.m | 0, h: r.h | 0, t: r.t | 0 }));
      const cur = o.cur && typeof o.cur === 'object' ? { i: o.cur.i | 0, m: o.cur.m | 0, h: o.cur.h | 0 } : null;
      return { date: ymd, done, cur, finished: done.length >= 3 };
    }
    return { date: ymd, done: [], cur: null, finished: false };
  }
  function saveDaily(d) {
    lsSet(SLUG + ':daily', JSON.stringify(d));
  }

  // ---------- 記録 ----------
  function loadBest() {
    const n = parseInt(lsGet(SLUG + ':best') || '0', 10);
    return n > 0 && n < 100000 ? n : 0;
  }
  function saveBest(level) {
    if (level > loadBest()) lsSet(SLUG + ':best', String(level));
  }
  const MARKS = ['◎', '○', '△'];
  function markOf(r) {
    const n = r.m + r.h;
    return n === 0 ? 0 : n === 1 ? 1 : 2;
  }
  /** サイトの「あなたの記録」に出す短い文（40字まで）。 */
  function publishRecord() {
    const best = loadBest();
    const today = loadDaily(jstYmd());
    let label = '';
    if (best > 0) label = 'さいこう レベル' + best + 'クリア';
    else if (today.finished) label = '今日の問題 ' + today.done.map((r) => MARKS[markOf(r)]).join('');
    else if (loadDays().length) label = '今日の問題を' + loadDays().length + '日';
    if (!label) return;
    const st = currentStreak();
    if (st >= 2) label += '・' + st + '日続けています';
    try {
      localStorage.setItem('arcade:record:' + SLUG, JSON.stringify({ label: label.slice(0, 40), updatedAt: Date.now() }));
    } catch (e) {}
  }
  /** 1回終わるごとに、ページの「いまの結果を送る」へ知らせる（200字・4行まで）。 */
  function postResult(text) {
    try {
      parent.postMessage({ type: 'arcade:result', slug: SLUG, text: text }, location.origin);
    } catch (e) {}
  }
  function fmtClock(sec) {
    const s = Math.max(0, Math.floor(sec));
    return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
  }
  function fmtJa(sec) {
    const s = Math.max(0, Math.floor(sec));
    return s >= 60 ? Math.floor(s / 60) + '分' + (s % 60) + '秒' : s + '秒';
  }

  // ---------- 音（Web Audio。最初は小さめ） ----------
  let soundOn = lsGet(SLUG + ':sound') !== '0';
  let ac = null;
  function setSound(on) {
    soundOn = !!on;
    lsSet(SLUG + ':sound', soundOn ? '1' : '0');
  }
  function tone(freq, dur, type, vol, at) {
    const t = ac.currentTime + (at || 0);
    const o = ac.createOscillator();
    const g = ac.createGain();
    o.type = type;
    o.frequency.value = freq;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g);
    g.connect(ac.destination);
    o.start(t);
    o.stop(t + dur + 0.03);
  }
  function sfx(name) {
    if (!soundOn) return;
    try {
      if (!ac) {
        const AC = root.AudioContext || root.webkitAudioContext;
        if (!AC) return;
        ac = new AC();
      }
      if (ac.state === 'suspended') ac.resume();
      if (name === 'pick') tone(660, 0.07, 'sine', 0.035);
      else if (name === 'put') {
        tone(440, 0.09, 'sine', 0.05);
        tone(660, 0.1, 'sine', 0.035, 0.05);
      } else if (name === 'off') tone(330, 0.09, 'sine', 0.04);
      else if (name === 'no') tone(180, 0.12, 'triangle', 0.05);
      else if (name === 'mark') tone(880, 0.05, 'sine', 0.025);
      else if (name === 'ng') {
        tone(196, 0.16, 'triangle', 0.06);
        tone(147, 0.24, 'triangle', 0.06, 0.13);
      } else if (name === 'win') {
        [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.22, 'triangle', 0.05, i * 0.09));
      }
    } catch (e) {}
  }

  // ---------- 顔の絵（色と形で見分ける。SVG） ----------
  const INK = '#0f1014';
  function face(st, happy) {
    const c = st.color;
    const e = st.eye ? '#ffffff' : INK;
    const round = ' fill="' + c + '" stroke="' + c + '" stroke-linejoin="round"';
    let body;
    let ey = 20;
    let ex = 6;
    if (st.shape === 'circle') body = '<circle cx="20" cy="20" r="17" fill="' + c + '"/>';
    else if (st.shape === 'square') body = '<rect x="4" y="4" width="32" height="32" rx="9" fill="' + c + '"/>';
    else if (st.shape === 'triangle') {
      body = '<path d="M20 7 34 32H6Z"' + round + ' stroke-width="6"/>';
      ey = 24.5;
      ex = 5;
    } else if (st.shape === 'diamond') body = '<path d="M20 5.5 34.5 20 20 34.5 5.5 20Z"' + round + ' stroke-width="5"/>';
    else if (st.shape === 'hexagon') body = '<path d="M20 5 33 12.5V27.5L20 35 7 27.5V12.5Z"' + round + ' stroke-width="5"/>';
    else body = '<path d="M6 34V19a14 14 0 0 1 28 0V34Z"' + round + ' stroke-width="4"/>';
    const x1 = 20 - ex;
    const x2 = 20 + ex;
    let eyes;
    if (happy) {
      const arc = (x) => '<path d="M' + (x - 3) + ' ' + (ey + 1.5) + 'q3-5 6 0" fill="none" stroke="' + e + '" stroke-width="2.4" stroke-linecap="round"/>';
      eyes = arc(x1) + arc(x2);
    } else {
      const r = st.glasses ? 2 : 2.7;
      eyes = '<circle cx="' + x1 + '" cy="' + ey + '" r="' + r + '" fill="' + e + '"/><circle cx="' + x2 + '" cy="' + ey + '" r="' + r + '" fill="' + e + '"/>';
    }
    if (st.glasses) {
      const gr = ex - 1.2;
      eyes +=
        '<g fill="none" stroke="' + e + '" stroke-width="1.7"><circle cx="' + x1 + '" cy="' + ey + '" r="' + gr + '"/><circle cx="' + x2 + '" cy="' + ey + '" r="' + gr + '"/><path d="M' + (x1 + gr) + ' ' + ey + 'H' + (x2 - gr) + '"/></g>';
    }
    return '<svg viewBox="0 0 40 40" aria-hidden="true">' + body + eyes + '</svg>';
  }
  const MARK_SVG = [
    '<svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="20"/><circle cx="24" cy="24" r="10.5"/></svg>',
    '<svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="19"/></svg>',
    '<svg viewBox="0 0 48 48"><path d="M24 6 43 40H5Z"/></svg>',
  ];
  function markHtml(i) {
    return '<div class="mark m' + i + '" aria-hidden="true">' + MARK_SVG[i] + '</div>';
  }

  root.SekigaeKit = {
    SLUG, lsGet, lsSet, jstYmd, loadDays, addDay, currentStreak, streakLine, loadDaily, saveDaily, loadBest, saveBest, MARKS, markOf, publishRecord,
    postResult, fmtClock, fmtJa, sfx, setSound, isSoundOn: () => soundOn, face, markHtml,
  };
})(typeof self !== 'undefined' ? self : this);
