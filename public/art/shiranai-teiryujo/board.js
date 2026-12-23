/*
 * 知らない町のバス停: the calendar, which bus really runs on which day, and the timetable to be read (and pressed).
 */
(() => {
  'use strict';
  const { mix, dark, SANS } = globalThis.TEIRYUJO_KIT;
  const { mulberry32 } = globalThis.TEIRYUJO;
  const W = 900, H = 1200, MIN = 60000, DAY = 86400000, JST = 9 * 3600000;
  const DAYS = [['weekday', '平日'], ['sat', '土曜'], ['holiday', '日曜・祝日']];

  const date = (ms) => new Date(ms + JST), dayOf = (ms) => Math.floor((ms + JST) / DAY);
  /** Japan's holidays, by the rules that hold since 2022. */
  function holidays(y) {
    const monday = (m, n) => { const w = new Date(Date.UTC(y, m - 1, 1)).getUTCDay(); return `${m}-${1 + ((8 - w) % 7) + (n - 1) * 7}`; };
    const spring = Math.floor(20.8431 + 0.242194 * (y - 1980) - Math.floor((y - 1980) / 4)), autumn = Math.floor(23.2488 + 0.242194 * (y - 1980) - Math.floor((y - 1980) / 4));
    const set = new Set(['1-1', monday(1, 2), '2-11', '2-23', `3-${spring}`, '4-29', '5-3', '5-4', '5-5', monday(7, 3), '8-11', monday(9, 3), `9-${autumn}`, monday(10, 2), '11-3', '11-23']);
    for (const h of [...set]) { let d = new Date(Date.UTC(y, h.split('-')[0] - 1, h.split('-')[1])); if (d.getUTCDay() !== 0) continue; do d = new Date(d.getTime() + DAY); while (set.has(`${d.getUTCMonth() + 1}-${d.getUTCDate()}`)); set.add(`${d.getUTCMonth() + 1}-${d.getUTCDate()}`); }
    return set;
  }
  const years = new Map();
  const calendar = {
    date, dayOf,
    season(ms) { const m = date(ms).getUTCMonth() + 1; return m === 12 || m <= 2 ? 'winter' : m <= 5 ? 'spring' : m <= 9 ? 'summer' : 'autumn'; },
    /** Which column of the timetable holds on this day (its number since 1970, Japan). */
    kind(day) {
      const d = new Date(day * DAY), y = d.getUTCFullYear(), m = d.getUTCMonth() + 1, q = d.getUTCDate(); if (!years.has(y)) years.set(y, holidays(y));
      if (d.getUTCDay() === 0 || years.get(y).has(`${m}-${q}`) || (m === 12 && q >= 30) || (m === 1 && q <= 3)) return 'holiday';
      return d.getUTCDay() === 6 ? 'sat' : 'weekday';
    },
    school(day) { const d = new Date(day * DAY), n = (d.getUTCMonth() + 1) * 100 + d.getUTCDate(); return !(n >= 1225 || n <= 107 || (n >= 325 && n <= 407) || (n >= 721 && n <= 831)); },
  };

  /** The buses that really come to a stop. */
  function plan(stop) {
    const list = Object.fromEntries(DAYS.map(([d]) => [d, stop.arrivals(d)])), end = Date.UTC(2027, 2, 31) / DAY;
    const ofDay = (day) => {
      const kind = calendar.kind(day), m = new Date(day * DAY).getUTCMonth() + 1;
      if (stop.line.ending && day > end) return [];
      if (stop.line.winterCut > 0 && stop.at >= stop.line.winterCut && (m === 12 || m <= 3)) return [];
      return list[kind].filter((b) => b.mark !== 'school' || calendar.school(day)).map((b) => ({ ...b, day: kind, at: day * DAY - JST + b.t * MIN })).sort((a, b) => a.at - b.at);
    };
    const find = (ms, ok) => { const d0 = dayOf(ms); for (let d = d0 - 1; d < d0 + 380; d++) for (const b of ofDay(d)) if (b.at >= ms && ok(b)) return b; return null; };
    let memo = { day: -1, list: [] }, ahead = null;
    return {
      ofDay,
      around(ms) { const d = dayOf(ms); if (memo.day !== d) memo = { day: d, list: [...ofDay(d - 1), ...ofDay(d), ...ofDay(d + 1)] }; return memo.list.filter((b) => b.at > ms - 45000 && b.at < ms + 10 * MIN); },
      next(ms) { if (ahead && ahead.from <= ms && (!ahead.bus || ahead.bus.at >= ms)) return ahead.bus; ahead = { from: ms, bus: find(ms, () => true) }; return ahead.bus; },
      nextOf(ms, kind, trip) { return find(ms + 12000, (b) => b.day === kind && b.trip === trip); },
    };
  }

  // ---- the timetable as a sheet of 900 × 1200 ----
  const TOP = 262, X = 24, HOUR = 68;
  function layout(stop) {
    if (stop.layout) return stop.layout;
    const cols = DAYS.map(([id, name]) => ({ id, name, list: stop.here(id) })), hours = [...new Set(cols.flatMap((d) => d.list.map((b) => Math.floor(b.t / 60))))].sort((a, b) => a - b);
    const legend = [];
    if (cols.some((d) => d.list.some((b) => b.mark === 'short'))) legend.push(`○印は ${stop.line.stops[stop.line.shortTurn]} 止まりです。`);
    if (cols.some((d) => d.list.some((b) => b.mark === 'school'))) legend.push('※印は、学校がある日だけ走ります。');
    if (stop.line.winterCut > 0 && stop.at >= stop.line.winterCut) legend.push('12月〜3月は、すべて運休します。');
    legend.push('12月30日〜1月3日は、日曜・祝日と同じです。');
    const foot = 50 + legend.length * 38, most = cols.map((d) => Math.max(2.2, ...hours.map((h) => d.list.filter((b) => Math.floor(b.t / 60) === h).length))), sum = most.reduce((a, b) => a + b, 0);
    const width = W - X * 2 - HOUR, rowH = Math.min(92, (H - TOP - 56 - foot) / Math.max(1, hours.length)); let x = X + HOUR; const cells = [];
    cols.forEach((d, i) => { d.x = x; d.w = (width * most[i]) / sum; x += d.w; d.size = Math.min(38, rowH * 0.72, (d.w - 10) / Math.ceil(most[i]) / 1.42); hours.forEach((h, row) => { d.list.filter((b) => Math.floor(b.t / 60) === h).forEach((b, k, all) => { const step = Math.min(d.size * 1.95, (d.w - 8) / all.length); cells.push({ key: `${d.id}-${b.trip}`, day: d.id, name: d.name, trip: b.trip, t: b.t, mark: b.mark, x: d.x + 8 + step * (k + 0.42), y: TOP + 56 + rowH * (row + 0.5), size: d.size, last: b === d.list.at(-1) }); }); }); });
    return (stop.layout = { cols, hours, legend, foot, rowH, cells });
  }
  function hitBoard(stop, x, y) {
    if (y < TOP + 40) return null;
    // Anywhere in a box of the table means the time in it that is nearest.
    const { cols, rowH } = layout(stop), row = Math.floor((y - TOP - 56) / rowH), col = cols.find((d) => x >= d.x && x < d.x + d.w);
    const box = col ? layout(stop).cells.filter((c) => c.day === col.id && Math.floor((c.y - TOP - 56) / rowH) === row) : [];
    if (box.length) return box.reduce((a, b) => (Math.abs(b.x - x) < Math.abs(a.x - x) ? b : a));
    let best = null, near = 90; for (const c of layout(stop).cells) { const d = Math.hypot((c.x - x) * 1.1, c.y - y); if (d < near) { near = d; best = c; } } return best;
  }
  function drawBoard(c, stop, state, ms, timetable) {
    const { cols, hours, legend, foot, rowH, cells } = layout(stop), age = Math.min(1, (2026 - stop.line.revised) / 28), col = stop.line.city.color, paper = `rgb(${244 - age * 10}, ${241 - age * 14}, ${230 - age * 20})`, ink = '#2b2925', red = '#c43c22';
    const text = (s, x, y, size, color, weight = 700, align = 'left', max = 0) => { let z = size; c.font = `${weight} ${z}px ${SANS}`; while (max && c.measureText(s).width > max && z > 10) c.font = `${weight} ${(z -= 1)}px ${SANS}`; c.fillStyle = color; c.textAlign = align; c.textBaseline = 'alphabetic'; c.fillText(s, x, y); c.textAlign = 'left'; };
    c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; c.fillStyle = paper; c.fillRect(0, 0, W, H); c.fillStyle = col; c.fillRect(0, 0, W, 162);
    const f = c.createLinearGradient(0, 0, W, 162); f.addColorStop(0, `rgba(255,250,235,${0.08 + age * 0.22})`); f.addColorStop(1, 'rgba(255,250,235,0)'); c.fillStyle = f; c.fillRect(0, 0, W, 162);
    text(stop.name, 30, 76, 54, '#fff', 800, 'left', 590); c.fillStyle = '#fff'; c.fillRect(30, 100, 62, 40); text(String(stop.line.no), 61, 131, 30, col, 800, 'center'); text(stop.line.kind === 'city' ? `${stop.line.city.town}循環` : `${stop.line.terminus} 行`, 108, 132, 32, '#fff', 700, 'left', 510);
    // what the finger is on
    const p = state.pick; c.fillStyle = p ? '#ffe500' : mix('#f1eee2', '#d8d2c0', 0.5); c.beginPath(); c.roundRect(X, 176, W - X * 2, 72, 36); c.fill();
    text(p ? `${p.name}の ${Math.floor(p.t / 60) % 24}:${String(p.t % 60).padStart(2, '0')} のバスを見る` : '時刻を押すと、そのバスが来ます', W / 2, 224, 34, '#14161a', 800, 'center', W - 110);
    const today = calendar.kind(dayOf(ms)); c.fillStyle = ink; c.fillRect(X, TOP, W - X * 2, 48); text('時', X + HOUR / 2, TOP + 34, 26, paper, 700, 'center');
    for (const d of cols) { if (d.id === today) { c.fillStyle = '#ffe500'; c.fillRect(d.x, TOP, d.w, 48); } text(d.id === today ? `${d.name}（今日）` : d.name, d.x + d.w / 2, TOP + 34, 25, d.id === today ? '#14161a' : paper, 700, 'center', d.w - 8); }
    hours.forEach((h, row) => { const y = TOP + 56 + row * rowH; if (row % 2) { c.fillStyle = 'rgba(40,36,28,0.07)'; c.fillRect(X, y, W - X * 2, rowH); } text(String(h % 24), X + HOUR / 2, y + rowH / 2 + Math.min(34, rowH * 0.6) * 0.36, Math.min(34, rowH * 0.62), ink, 800, 'center'); });
    const bottom = TOP + 56 + Math.max(1, hours.length) * rowH; c.strokeStyle = 'rgba(43,41,37,0.5)'; c.lineWidth = 2; for (const d of cols) { c.beginPath(); c.moveTo(d.x, TOP); c.lineTo(d.x, bottom); c.stroke(); if (!d.list.length) text('運休', d.x + d.w / 2, TOP + 56 + Math.min(rowH, 60) * 0.7, 28, '#7a746a', 700, 'center'); } c.beginPath(); c.moveTo(X, bottom); c.lineTo(W - X, bottom); c.stroke();
    const next = timetable.next(ms);
    for (const q of cells) {
      const on = p?.key === q.key, coming = next && dayOf(next.at) === dayOf(ms) && next.day === q.day && next.trip === q.trip;
      if (on || coming) { c.fillStyle = on ? '#ffe500' : 'rgba(0,0,0,0)'; c.strokeStyle = on ? '#14161a' : red; c.lineWidth = 3; c.beginPath(); c.arc(q.x, q.y, q.size * 0.86, 0, 7); c.fill(); c.stroke(); }
      text(String(q.t % 60).padStart(2, '0'), q.x, q.y + q.size * 0.36, q.size, q.last ? red : ink, q.last ? 800 : 600, 'center'); if (q.mark) text(q.mark === 'short' ? '○' : '※', q.x + q.size * 0.58, q.y - q.size * 0.08, q.size * 0.62, ink, 700);
    }
    legend.concat(`赤い字は最終。${stop.line.revised}年4月1日 改正`).slice(-4).forEach((t, i) => text(t, X + 4, H - foot + 38 + i * 38, 30, '#4a463e', 500, 'left', W - X * 2));
  }

  /** The papers taped to the plate, large enough to be read. */
  function drawPapers(c, stop) {
    const r = mulberry32(stop.number * 31), n = Math.min(stop.notes.length, 3);
    c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; c.fillStyle = stop.line.city.color; c.fillRect(0, 0, W, H); c.fillStyle = '#e4dfd0'; c.fillRect(24, 156, W - 48, H - 180); c.fillStyle = 'rgba(40,36,28,0.06)'; for (let i = 0; i < 9; i++) c.fillRect(24, 200 + i * 108, W - 48, 54);
    c.fillStyle = '#fff'; c.font = `800 46px ${SANS}`; c.textAlign = 'left'; c.textBaseline = 'alphabetic'; c.fillText(stop.name, 34, 98, 580);
    stop.notes.slice(0, n).forEach((q, i) => {
      const size = 27, w = Math.min(420, Math.max(...q.lines.map((l) => [...l].length)) * size + 44), h = 40 + (q.title ? 46 : 0) + q.lines.length * 39; c.save(); const k = Math.min(2, 780 / w, (900 / n) / h); c.translate(W / 2 + (n > 1 ? (i % 2 ? 24 : -24) : 0), 156 + (H - 180) * ((i + 0.5) / n)); c.rotate((i % 2 ? 1 : -1) * (0.012 + r() * 0.03)); c.scale(k, k); c.translate(-w / 2, -h / 2);
      c.fillStyle = 'rgba(20,18,12,0.16)'; c.fillRect(4, 6, w, h); c.fillStyle = q.color ?? '#fdfaf1'; c.fillRect(0, 0, w, h); c.fillStyle = q.ink ?? '#26231e'; c.textAlign = 'left'; let y = 46; if (q.title) { c.font = `800 30px ${SANS}`; c.textAlign = 'center'; c.fillText(q.title, w / 2, y); c.textAlign = 'left'; y += 44; }
      for (const l of q.lines) { if (q.handwritten) { let x = 22; for (const ch of l) { c.save(); c.translate(x, y + (r() - 0.5) * 4); c.rotate((r() - 0.5) * 0.14); c.font = `600 ${size * (0.94 + r() * 0.12)}px "Hiragino Mincho ProN", "Yu Mincho", "Noto Serif JP", serif`; c.fillText(ch, 0, 0); x += c.measureText(ch).width; c.restore(); } } else { c.font = `500 ${size}px ${SANS}`; c.fillText(l, 22, y, w - 40); } y += 39; }
      c.fillStyle = 'rgba(222,212,176,0.8)'; for (const [x, a] of [[6, -0.7], [w - 6, 0.7]]) { c.save(); c.translate(x, 6); c.rotate(a); c.fillRect(-28, -10, 56, 20); c.restore(); } c.restore();
    });
  }

  globalThis.TEIRYUJO_BOARD = { calendar, plan, drawBoard, drawPapers, hitBoard, layout };
})();
