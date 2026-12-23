// ダイヤ: 図の上を走って見せる電車と乗客、はじめての人への手びき。
// どれも図に重ねるだけで、線や時刻には手を出さない。
window.DaiyaLead = function (api) {
  'use strict';
  const L = window.DaiyaLogic;
  const K = window.DaiyaKit;
  const NS = 'http://www.w3.org/2000/svg';
  const { svg, gx, gy, VW, TOP } = api;
  const calm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const f1 = (n) => n.toFixed(1);
  let looping = false;
  let since = 0; // 手びきを見せはじめた時刻
  let runAt = 0; // 走りはじめの時刻（0 はまだ）
  let keys = false; // さいごにさわったのがキーボードか
  let mouse = false;
  window.addEventListener('keydown', () => (keys = true), true);
  window.addEventListener('pointerdown', (e) => ((keys = false), (mouse = e.pointerType === 'mouse')), true);

  // ---------- 電車と乗客 ----------
  /** 線 k の電車が、時刻 m にいる所。まだ出ていない・もう着いたときは null */
  function train(cur, k, m) {
    const w = L.whereAt(cur.puzzle.lines[k], cur.starts[k], m);
    return w.out ? [gx(m), gy(w.at)] : null;
  }
  /** 乗りかえ i の乗客が、時刻 m にいる所。aboard は電車の中、say は乗れなかったわけ */
  function rider(cur, t, m) {
    const p = cur.puzzle;
    const arr = L.timeAt(p.lines[t.a], cur.starts[t.a], t.st);
    const dep = L.timeAt(p.lines[t.b], cur.starts[t.b], t.st);
    const g = dep - arr;
    if (m < cur.starts[t.a]) return null;
    if (m < arr) return { at: L.whereAt(p.lines[t.a], cur.starts[t.a], m).at, aboard: true };
    if (g >= t.min && g <= t.max && m >= dep) {
      const w = L.whereAt(p.lines[t.b], cur.starts[t.b], m);
      return { at: w.at, aboard: w.out, say: cur.solved ? 'まにあった' : '' };
    }
    const say = g < 0 ? 'もう出た' : g < t.min && m >= dep ? 'まにあわない' : g > t.max && m > arr + t.max + 0.5 ? '待ちすぎ' : '';
    return { at: t.st, aboard: false, say };
  }
  /** 赤い電車。線の向きにかたむく */
  const car = (cur, k, m) => {
    const at = train(cur, k, m);
    if (!at) return '';
    const near = train(cur, k, m - 0.3) || train(cur, k, m + 0.3) || [at[0], at[1] + 1];
    const s = near[0] > at[0] ? -1 : 1;
    const deg = (Math.atan2((at[1] - near[1]) * s, (at[0] - near[0]) * s) * 180) / Math.PI;
    return '<g transform="translate(' + f1(at[0]) + ' ' + f1(at[1]) + ') rotate(' + f1(deg) + ')"><rect class="car" x="-15" y="-7" width="30" height="14" rx="3.5"/><path class="carw" d="M-11 -3.5h5v5h-5zM-3.5 -3.5h5v5h-5zM4 -3.5h5l2 5h-7z"/></g>';
  };
  function person(x, y, no, say, big) {
    return '<g transform="translate(' + f1(x) + ' ' + f1(y) + ')' + (big ? ' scale(1.35)' : '') + '"><path class="pb" d="M-5.5 0V-6a5.5 5.5 0 0 1 11 0V0z"/><circle class="ph" cy="-15" r="7"/><text class="pn" y="-11.7">' + no + '</text>' +
      (say ? '<text class="ps" x="12" y="-10">' + say + '</text>' : '') + '</g>';
  }
  function scene(cur, m, big) {
    const p = cur.puzzle;
    const x = gx(m);
    const tx = Math.min(x, VW - 20);
    const line = '<path class="nowl" d="M' + f1(x) + ' ' + (TOP - 8) + 'V' + (gy(p.stations.length - 1) + 12) + '"/>';
    const badge = '<rect class="nowb" x="' + f1(tx - 21) + '" y="15" width="42" height="20" rx="3"/><text class="nowt" x="' + f1(tx) + '" y="30">' + L.clock(Math.floor(m)) + '</text>';
    const cars = p.lines.map((_, k) => car(cur, k, m)).join('');
    if (cur.solved && !big) return cars;
    const people = p.transfers.map((t) => rider(cur, t, m));
    // 同じ所に立つ人は、横にずらす
    const stood = {};
    const put = people.map((w, i) => {
      if (!w) return '';
      const key = Math.round(w.at * 20);
      const n = (stood[key] = (stood[key] || 0) + 1) - 1;
      return person(x + n * 13, gy(w.at) - (w.aboard ? 1 : 0), i + 1, w.say, big);
    });
    const at = (aboard) => people.map((w, i) => (w && w.aboard === aboard ? put[i] : '')).join('');
    return line + at(true) + cars + at(false) + badge;
  }
  /** いま、図の上を走らせる時刻。走らせないときは -1 */
  function clockOf(now, cur, first) {
    const p = cur.puzzle;
    if (!runAt) runAt = now + 450;
    const u = Math.max(0, now - runAt) / 1000;
    if (first) {
      // 見せたいのは乗りかえだけなので、その前後だけを走らせて、終わりで止めて見せる
      const t = p.transfers[0];
      const arr = L.timeAt(p.lines[t.a], cur.starts[t.a], t.st);
      const dep = L.timeAt(p.lines[t.b], cur.starts[t.b], t.st);
      const from = cur.solved ? arr - 5 : Math.min(cur.starts[t.a], dep) - 1;
      const to = cur.solved ? L.lineEnd(p.lines[t.b], cur.starts[t.b]) : Math.max(arr, Math.min(dep, arr + t.max)) + 5;
      if (calm) return to; // 動きを減らす設定では、終わりの一こまを置く
      const all = (to - from) / 7 + 1.6;
      return Math.min(to, from + (cur.solved ? u * 8 : (u % all) * 7));
    }
    const last = Math.max(...p.lines.map((ln, k) => L.lineEnd(ln, cur.starts[k]))) + 3;
    const m = (u * 7) % (last + 9);
    return m > last ? -1 : m;
  }

  // ---------- 手びき ----------
  const HAND = '<rect x="-3.4" y="0" width="6.8" height="17" rx="3.4"/><rect x="-8" y="11" width="16" height="14" rx="5"/>';
  /** 指。先が (x, y)。 */
  function hand(x, y, down) {
    return '<g transform="translate(' + f1(x) + ' ' + f1(y + (down ? 0 : 6)) + ') scale(1.5)">' + (down ? '<circle class="tap" r="9"/>' : '') + '<g class="hand back">' + HAND + '</g><g class="hand">' + HAND + '</g></g>';
  }
  function word(x, y, text) {
    const w = text.length * 16.5 + 20;
    const cx = Math.max(w / 2 + 4, Math.min(VW - w / 2 - 4, x));
    return '<rect class="wb" x="' + f1(cx - w / 2) + '" y="' + f1(y - 16) + '" width="' + f1(w) + '" height="32" rx="3"/><text class="wt" x="' + f1(cx) + '" y="' + f1(y + 5.4) + '">' + text + '</text>';
  }
  function arrow(x, y, d) {
    const s = 'M' + f1(x) + ' ' + y + 'H' + f1(x + d) + 'm' + (d < 0 ? 9 : -9) + ' -7l' + (d < 0 ? -9 : 9) + ' 7 ' + (d < 0 ? 9 : -9) + ' 7';
    return '<path class="gab" d="' + s + '"/><path class="ga" d="' + s + '"/>';
  }
  /** はじめの1問: いま何をするかを、線のそばに1行で */
  function lesson(now, cur) {
    const p = cur.puzzle;
    const t = p.transfers[0];
    const gap = L.transferGap(p, t, cur.starts);
    const arr = L.timeAt(p.lines[t.a], cur.starts[t.a], t.st);
    const y = (gy(0) + gy(1)) / 2;
    const x = gx(cur.starts[t.a] + p.lines[t.a].stops[1].off / 2);
    if (!cur.moves) {
      if (!since) since = now;
      const u = calm ? 0.19 : ((now - since) / 1700) % 1;
      const k = Math.max(0, Math.min(1, (u - 0.2) / 0.45));
      const down = u > 0.12 && u < 0.74;
      return arrow(x - 16, y, -48) + word(x + 84, y - 14, (keys ? '← で' : p.lines[t.a].name + 'を') + '早く出す') + (keys ? '' : hand(x - 60 * k * k * (3 - 2 * k), y, down));
    }
    const left = gap < t.min;
    return word(Math.max(gx(arr) + 60, 236), y - 14, left ? (gap < t.min - 4 ? '← もっと早く' : '← あと少し早く') : '早すぎ。少し右へ →');
  }

  // ---------- 毎こま ----------
  function layer(id, html) {
    let g = svg.querySelector('#' + id);
    if (!html) return void (g && g.remove());
    if (!g) {
      g = document.createElementNS(NS, 'g');
      g.id = id;
      svg.appendChild(g);
    }
    g.innerHTML = html;
  }
  function frame(now) {
    const s = api.state();
    const { cur } = s;
    const first = s.first && !!cur;
    // 1問も解いていない人には、さわるまで走らせる。はじめの1問では、動かしたあとも、そのたびに走らせる
    const on = cur && s.playing && (first || cur.solved || (!cur.moves && !K.loadBest() && !K.loadDays().length));
    if (!on) {
      layer('run', '');
      layer('guide', '');
      looping = false;
      runAt = 0;
      return;
    }
    requestAnimationFrame(frame);
    if (s.paused && !cur.solved) return;
    if (s.dragging) runAt = 0;
    const m = (calm && !first) || s.dragging ? -1 : clockOf(now, cur, first);
    layer('run', m < 0 ? '' : scene(cur, m, first));
    layer('guide', first && !cur.solved ? lesson(now, cur) : '');
  }
  function start() {
    runAt = 0;
    since = 0;
    if (!looping) {
      looping = true;
      requestAnimationFrame(frame);
    }
  }
  return { start, again: () => (runAt = 0), calm, how: () => (keys ? 'keys' : mouse ? 'mouse' : 'touch') };
};
