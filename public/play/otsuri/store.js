// おつりぴったり: 記録（このブラウザの中だけ）。キーは otsuri: で始める。
// サイトと分けあう2つだけ arcade: で始まる（arcade:daily:otsuri と arcade:record:otsuri）。
(function (root) {
  'use strict';
  const SLUG = 'otsuri';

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
  function remove(key) {
    try {
      localStorage.removeItem(SLUG + ':' + key);
    } catch (e) {}
  }

  // 日本時間の日付
  function todayJST(offsetDays) {
    return new Date(Date.now() + 9 * 3600e3 + (offsetDays || 0) * 86400e3).toISOString().slice(0, 10);
  }
  function shiftYmd(ymd, n) {
    return new Date(Date.parse(ymd + 'T00:00:00Z') + n * 86400e3).toISOString().slice(0, 10);
  }

  // 今日の5問を終えた日。サイトのトップも読む（src/lib/daily.ts と同じ形）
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
  // 続けた日数。1日休んでもつながる（休んだ日は数えない）。2日続けて休むと終わり。src/lib/daily.ts と同じ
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

  // 今日の5問の記録: { 'YYYY-MM-DD': { g: [0,1,0,2,0], ms, hints } }（新しい60日ぶん）
  function dailyRecords() {
    const v = load('daily', {});
    return v && typeof v === 'object' && !Array.isArray(v) ? v : {};
  }
  function dailyRecord(ymd) {
    const r = dailyRecords()[ymd];
    return r && Array.isArray(r.g) && r.g.length === 5 ? r : null;
  }
  function saveDailyRecord(ymd, rec) {
    const all = dailyRecords();
    if (all[ymd]) return false; // 記録は最初の1回
    all[ymd] = rec;
    const keep = {};
    for (const k of Object.keys(all).sort().slice(-60)) keep[k] = all[k];
    save('daily', keep);
    return true;
  }

  function best() {
    const b = load('best', null);
    return b && typeof b.score === 'number' ? b : null;
  }

  // サイトの「あなたの記録」に出す1行（40字まで）
  function publishRecord() {
    const parts = [];
    const b = best();
    if (b && b.score > 0) parts.push('どんどん 最高' + b.score + '問');
    const t = dailyRecord(todayJST());
    if (t) parts.push('今日 ぴったり' + t.g.filter((g) => g === 0).length + '/5');
    const st = streak();
    const y = (load('saki', null) || {}).best;
    if (Array.isArray(y) && y.length) parts.push('年越し ' + y.filter((n) => typeof n === 'number').length + '/15日');
    if (st >= 2) parts.push(st + '日続けています');
    if (!parts.length) return;
    try {
      localStorage.setItem('arcade:record:' + SLUG, JSON.stringify({ label: parts.join('・').slice(0, 40), updatedAt: Date.now() }));
    } catch (e) {}
  }
  // 1回終わるごとに、サイトの「いまの結果を送る」ボタンへ（200字・4行まで）
  /** hash: 友だちが開いたとき、その日から始まるように */
  function postResult(text, picture, hash) {
    let image;
    try {
      image = root.OtsuriPhoto.draw(picture);
    } catch (e) {} // 絵がなくても文は送れる
    try {
      parent.postMessage({ type: 'arcade:result', slug: SLUG, text, ...(image ? { image } : {}), ...(hash ? { hash } : {}) }, location.origin);
    } catch (e) {}
  }

  root.OtsuriStore = { SLUG, load, save, remove, todayJST, shiftYmd, loadDays, markDay, streak, streakLine, dailyRecord, saveDailyRecord, best, publishRecord, postResult };
})(window);
