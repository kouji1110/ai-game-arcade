// ダイヤ「線は、駅でしか交われない」: 画面の動き。決まりと問題さがしは rail.js、20の朝は mornings.js。
// 図の縦が駅、横が時刻。左のはしに同じ高さで本物の線路があり、線が交わる所では、電車が鼻をつきあわせている。
(function () {
  'use strict';
  const R = window.DaiyaRail;
  const K = window.DaiyaKit;
  const DAYS = window.DaiyaMornings;
  const $ = (id) => document.getElementById(id);
  const app = $('app');
  const svg = $('svg');
  const paper = $('paper');
  const sheet = $('sheet');
  const card = $('sheetCard');
  const calm = !!window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  // 上から順に。面の駅の数だけ使う
  const NAMES = ['峠', '坂の下', '学校前', '市場', '川口', '港'];
  const TRAINS = [
    { name: '赤', color: '#e8321c', pat: '' },
    { name: '青', color: '#2f7dff', pat: '7 6' },
    { name: '緑', color: '#0c8f4e', pat: 'solid' },
    { name: '紫', color: '#8a35e6', pat: '0.1 8' },
    { name: '茶', color: '#94550a', pat: '16 7' },
  ];
  // 赤と青の運転手は、すれちがうたびに1手ずつ将棋をさす。横歩取りの、はじめの18手（あいだに「待った」と返事が1日ずつ）
  const MOVES = [
    ['7六歩', '青の運転手は「えっ」と言ったまま、行ってしまいました。'],
    ['3四歩', '一晩考えたそうです。'],
    ['2六歩', '1日に1手です。すれちがうのが、1日に1回だからです。'],
    ['8四歩', '乗っていた3人が、うなずきました。'],
    ['2五歩', '駅長が、将棋の盤を買ってきました。'],
    ['8五歩', '窓ぎわの席から、うまるようになりました。'],
    ['7八金', '雨で窓が開かず、ガラスに指で書きました。'],
    ['3二金', 'きのうの字は、青から見ると、うらがえしでした。'],
    ['2四歩', 'まちがえて、車内放送で言いました。'],
    ['同歩', '「どう駅ですか」と聞いた人が、1人いました。'],
    ['同飛', '子どもに「飛車は何線？」と聞かれました。'],
    ['8六歩', '貨物の運転手が「おれも見てるよ」と言いました。'],
    ['同歩', '駅長の盤には、ねこが乗りました。もう分かりません。'],
    ['同飛', '覚えているのは、運転手の2人と、3号車の全員です。'],
    ['3四飛', '歩を1枚、ただで取りました。赤い電車の警笛が、いつもより長い朝です。'],
    ['待った', '青い電車は、もう10分、駅で待っています。'],
    ['どうぞ', '赤の運転手は、あめを1つなめて待ちました。'],
    ['3三角', '10分考えた手です。電車は12分おくれました。'],
    ['3六飛', '学校前の駅で、将棋の本が売り切れました。'],
    ['8四飛', '「つづきは、あした」と、駅の黒板に書いてあります。'],
  ];

  let day = 0; // 0〜19。-1 は、毎回ちがう朝
  let seed = 0;
  let p = null;
  let want = null;
  let hist = [];
  let sel = null; // { k, i }
  let drag = null;
  let phase = 'title'; // play → run → done
  let now = 0;
  let raf = 0;
  let plan = null;
  let asked = 0;
  let G = {}; // 図の寸法

  const clock = (m) => Math.floor((420 + m) / 60) + ':' + String(Math.round(420 + m) % 60).padStart(2, '0');
  const nameOf = (s) => NAMES[s];
  const f1 = (n) => n.toFixed(1);

  // ---------- 図の寸法 ----------
  function layout() {
    const W = window.innerWidth;
    const H = window.innerHeight;
    app.classList.toggle('wide', W / H >= 1.2 && W >= 680);
    app.classList.toggle('short', H < 520);
    if (!p || phase === 'title') return;
    const r = paper.getBoundingClientRect();
    const big = Math.min(1.5, Math.max(1, Math.min(r.width / 700, r.height / 520)));
    const n = p.two.length;
    const x0 = 100 * big;
    const span = p.end + 5;
    const top = 54;
    const foot = 30 + 18 * big;
    // 駅のあいだは、本当の距離（分）に合わせる
    const all = p.seg.reduce((a, b) => a + b, 0);
    const room = Math.min(r.height - top - foot, 900);
    const least = Math.min(54, (room / (n - 1)) * 0.8);
    const extra = room - least * (n - 1);
    const ys = [top];
    p.seg.forEach((s) => ys.push(ys[ys.length - 1] + least + (extra * s) / all));
    G = { W: r.width, H: r.height, big, x0, rail: 78 * big, ppm: (r.width - x0 - 12) / span, ys, span };
    svg.setAttribute('viewBox', '0 0 ' + r.width + ' ' + r.height);
  }
  const X = (m) => G.x0 + m * G.ppm;
  const Y = (s) => {
    const i = Math.max(0, Math.min(p.two.length - 2, Math.floor(s)));
    return G.ys[i] + (G.ys[i + 1] - G.ys[i]) * (s - i);
  };

  // ---------- 描く ----------
  /** 駅で止まっているあいだの線を、上の線路と下の線路に分ける */
  function lanes(tt) {
    const at = tt.map((x) => x.dep.map(() => 0));
    const used = p.two.map(() => []);
    const all = [];
    tt.forEach((x, k) => x.dep.forEach((d, i) => d > x.arr[i] && all.push({ k, i, s: x.st[i], a: x.arr[i], d })));
    all.sort((a, b) => a.a - b.a).forEach((h) => {
      const mine = p.trains[h.k].to > p.trains[h.k].from ? 5 : -5;
      const busy = (o) => used[h.s].some((u) => u.o === o && u.a < h.d && u.d > h.a);
      const o = !p.two[h.s] ? 0 : busy(mine) ? -mine : mine;
      used[h.s].push({ o, a: h.a, d: h.d });
      at[h.k][h.i] = o;
    });
    return at;
  }
  function pathOf(x, lane) {
    let d = '';
    x.st.forEach((s, i) => {
      const o = (lane[i] || 0) * (G.big || 1);
      const y = Y(s) + o;
      d += (d ? 'L' : 'M') + f1(X(x.arr[i])) + ' ' + f1(y);
      if (i < x.dep.length && x.dep[i] > x.arr[i]) d += 'L' + f1(X(x.dep[i])) + ' ' + f1(y);
    });
    return d;
  }
  /** 時刻 m に電車がどこにいるか。y は駅の番号、いなければ null */
  function whereAt(x, m) {
    if (m < x.arr[0] - 0.001) return null;
    for (let i = 0; i < x.dep.length; i++) {
      if (m <= x.dep[i]) return { y: x.st[i], halt: true, i };
      if (m < x.arr[i + 1]) return { y: x.st[i] + ((x.st[i + 1] - x.st[i]) * (m - x.dep[i])) / (x.arr[i + 1] - x.dep[i]), halt: false, i };
    }
    return m < x.done + 1.5 ? { y: x.st[x.st.length - 1], halt: true, i: x.dep.length } : null;
  }
  function rail(tt, lane, m, bad) {
    const x = G.rail;
    const b = G.big;
    let o = '';
    for (let y = G.ys[0]; y <= G.ys[G.ys.length - 1]; y += 9) o += '<path class="sleep" d="M' + (x - 7 * b) + ' ' + f1(y) + 'h' + 14 * b + '"/>';
    o += '<path class="rail" d="M' + x + ' ' + G.ys[0] + 'V' + G.ys[G.ys.length - 1] + '"/>';
    p.two.forEach((two, s) => {
      const y = G.ys[s];
      const h = 24 * b;
      const w = 13 * b;
      if (two) o += '<path class="rail" style="fill:var(--blue)" d="M' + x + ' ' + f1(y - h) + 'C' + (x - w) + ' ' + f1(y - h * 0.5) + ' ' + (x - w) + ' ' + f1(y + h * 0.5) + ' ' + x + ' ' + f1(y + h) + 'C' + (x + w) + ' ' + f1(y + h * 0.5) + ' ' + (x + w) + ' ' + f1(y - h * 0.5) + ' ' + x + ' ' + f1(y - h) + '"/>';
    });
    // 電車。ぶつかる所では、鼻と鼻
    const nose = bad && bad.kind === 'x' && !bad.same;
    tt.forEach((t, k) => {
      const at = whereAt(t, m);
      if (!at) return;
      const down = p.trains[k].to > p.trains[k].from;
      const siding = at.halt && p.two[at.y] ? (lane[k][at.i] ? (lane[k][at.i] > 0 ? 1 : -1) : down ? 1 : -1) : 0;
      let y = Y(at.y);
      if (nose && (k === bad.a || k === bad.b)) y += (down ? -1 : 1) * 14 * b;
      const cx = x + siding * 9.5 * b;
      o += '<g transform="translate(' + f1(cx) + ' ' + f1(y) + ') scale(' + b + ' ' + (down ? b : -b) + ')"><rect class="car" x="-7" y="-13" width="14" height="26" rx="4" style="fill:' + TRAINS[k].color + '"/><path class="win" d="M-4 5h8v4h-8zM-4 -8h8v3h-8zM-4 -2h8v3h-8z"/></g>';
    });
    return o;
  }
  function draw() {
    if (!p || phase === 'title') return;
    const tt = R.timetable(p, want);
    const bad = R.troubles(p, tt);
    const lane = lanes(tt);
    const b = G.big;
    const bottom = G.ys[G.ys.length - 1];
    const run = phase !== 'play';
    let o = '';
    // 目もり。紙のはしまで
    for (let m = -60; X(m) < G.W + 20; m += 2) if (X(m) > G.rail + 18 * b) o += '<path class="g' + (m % 10 ? '' : ' b') + '" d="M' + f1(X(m)) + ' 0V' + G.H + '"/>';
    for (let m = 0; m <= G.span - 2; m += 10) if (Math.abs(X(m) - X(p.end)) > 64) o += '<text class="tm" x="' + f1(X(m)) + '" y="17">' + clock(m) + '</text>';
    p.two.forEach((two, s) => {
      const y = G.ys[s];
      o += two ? '<path class="row yard" d="M' + (G.x0 - 8) + ' ' + f1(y) + 'H' + G.W + '"/>' : '';
      o += '<path class="row" d="M' + (G.x0 - 8) + ' ' + f1(y) + 'H' + G.W + '"/>';
      o += '<text class="sn" style="font-size:' + 15 * b + 'px" x="' + (G.rail - 18 * b) + '" y="' + f1(y + 5 * b) + '">' + nameOf(s) + '</text>';
      if (!two) o += '<text class="one" x="' + (G.rail - 14 * b) + '" y="' + f1(y + 22 * b) + '">せまい駅</text>';
    });
    // しめきり
    const ex = X(p.end);
    o += '<rect class="over" x="' + f1(ex) + '" y="0" width="' + f1(Math.max(0, G.W - ex)) + '" height="' + G.H + '"/><path class="end" d="M' + f1(ex) + ' 24V' + G.H + '"/><text class="endt" x="' + f1(Math.min(ex, G.W - 40)) + '" y="17" text-anchor="middle">' + clock(p.end) + 'まで</text>';
    p.trains.forEach((tr, k) => {
      if (!tr.by) return;
      const x = X(tr.by);
      const y = Y(tr.to);
      o += '<path class="flag" d="M' + f1(x) + ' ' + f1(y + 16) + 'v-46"/><path d="M' + f1(x) + ' ' + f1(y - 30) + 'l22 7-22 8z" fill="' + TRAINS[k].color + '" stroke="#fff" stroke-width="2"/>';
    });
    // 線。えらんだ区間は太く
    const order = tt.map((_, k) => k).sort((a, c) => (sel && a === sel.k) - (sel && c === sel.k));
    // 同じ向きで同じ時刻に走る2本は、ぴったり重なって見えないので、少しずらしてかく
    const slip = tt.map((x, k) => tt.slice(0, k).filter((w) => x.dep.some((d, i) => w.dep.some((e, j) => d === e && x.st[i] === w.st[j] && x.st[i + 1] === w.st[j + 1]))).length * 6);
    order.forEach((k) => {
      const d = pathOf(tt[k], lane[k]);
      const T = TRAINS[k];
      if (slip[k]) o += '<g transform="translate(' + slip[k] * b + ' 0)">';
      o += '<path class="lc" d="' + d + '"/><path class="ln" style="stroke:' + T.color + '" d="' + d + '"/>';
      if (T.pat) o += '<path class="lp"' + (T.pat === 'solid' ? '' : ' stroke-dasharray="' + T.pat + '"') + ' d="' + d + '"/>';
      if (sel && sel.k === k && !run) {
        const x = tt[k];
        const i = sel.i;
        const y = Y(x.st[i]) + (lane[k][i] || 0) * b;
        const y2 = Y(x.st[i + 1]) + (lane[k][i + 1] || 0) * b;
        const q = 'M' + f1(X(x.arr[i])) + ' ' + f1(y) + 'L' + f1(X(x.dep[i])) + ' ' + f1(y) + 'L' + f1(X(x.arr[i + 1])) + ' ' + f1(y2);
        o += '<path class="lc sel" d="' + q + '"/><path class="ln sel" style="stroke:' + T.color + '" d="' + q + '"/>';
      }
      if (slip[k]) o += '</g>';
    });
    // 出発のしるしは、重ならないように右へずらす
    const tagX = {};
    tt.map((x, k) => ({ k, s: x.st[0], x: X(x.arr[0]) })).sort((a, c) => a.x - c.x).forEach((q, n, all) => {
      const before = all.slice(0, n).filter((w) => w.s === q.s).map((w) => tagX[w.k] + 23 * b);
      tagX[q.k] = Math.max(q.x, ...before);
    });
    order.forEach((k) => {
      const x = tagX[k];
      const y = Y(tt[k].st[0]) + (p.trains[k].to > p.trains[k].from ? -1 : 1) * 14 * b;
      o += '<circle class="tag" style="fill:' + TRAINS[k].color + '" cx="' + f1(x) + '" cy="' + f1(y) + '" r="' + 11 * b + '"/><text class="tagt" x="' + f1(x) + '" y="' + f1(y + 5 * b) + '" style="font-size:' + 14 * b + 'px">' + TRAINS[k].name + '</text>';
    });
    if (sel && drag && !run) {
      const x = tt[sel.k];
      const w = x.dep[sel.i] - x.arr[sel.i];
      const y = Y(x.st[sel.i]);
      o += note(X((x.arr[sel.i] + x.dep[sel.i]) / 2), y + (y > G.H - 90 ? -30 : 34) * b, TRAINS[sel.k].name + 'は' + nameOf(x.st[sel.i]) + (w > 0 ? 'で' + w + '分待つ' : 'で待たない'));
    }
    // 困っている所
    const hard = bad.filter((q) => q.kind !== 'late');
    if (!run) {
      if (hard[0]) o += '<path class="lead" d="M' + (G.rail + 16 * b) + ' ' + f1(Y(hard[0].y)) + 'H' + f1(X(hard[0].t) - 14 * b) + '"/>';
      let notes = '';
      bad.forEach((q) => {
        const x = X(q.t);
        const y = Y(q.y);
        if (q.kind === 'late') notes += note(Math.min(x, G.W - 34), y + (q.y ? -24 : 26) * b, 'おくれる');
        else {
          o += '<g transform="translate(' + f1(x) + ' ' + f1(y) + ') scale(' + b + ')"><circle class="bad" r="13"/><path class="badx" d="M-4.5 -4.5l9 9M4.5 -4.5l-9 9"/></g>';
          if (q.kind === 'full') notes += note(x, y + 32 * b, p.two[q.at] ? '3本は入れない' : 'すれちがえない');
        }
      });
      o += notes;
    } else {
      meets(tt).forEach((q) => {
        if (q.t <= now) o += '<circle class="meet" cx="' + f1(X(q.t)) + '" cy="' + f1(Y(q.s)) + '" r="' + 9 * b + '"/>';
      });
      if (phase === 'run') o += '<path class="nowl" d="M' + f1(X(now)) + ' 26V' + (bottom + 20) + '"/>';
    }
    o += rail(tt, lane, run ? now : hard[0] ? hard[0].t : now, !run && hard[0]);
    if (phase === 'run' && speech) o += speechAt();
    svg.innerHTML = o;
    const nx = hard.length;
    const nl = bad.length - nx;
    const box = $('leftN');
    box.textContent = run ? '' : nx ? 'ぶつかる所 ' + nx : nl ? 'おくれる ' + nl : '';
    $('btnUndo').classList.toggle('off', !hist.length);
    $('btnReset').classList.toggle('off', !hist.length);
    return bad;
  }
  function note(x, y, text) {
    const w = text.length * 14.5 + 16;
    const cx = Math.max(w / 2 + 4, Math.min(G.W - w / 2 - 4, x));
    return '<rect class="note" x="' + f1(cx - w / 2) + '" y="' + f1(y - 13) + '" width="' + w + '" height="26" rx="3"/><text class="notet" x="' + f1(cx) + '" y="' + f1(y + 5) + '" text-anchor="middle">' + text + '</text>';
  }
  /** 駅ですれちがう所、追いぬく所（ポスターの黄色い点） */
  function meets(tt) {
    const out = [];
    for (let a = 0; a < tt.length; a++)
      for (let c = a + 1; c < tt.length; c++)
        for (let i = 0; i < tt[a].st.length; i++) {
          const s = tt[a].st[i];
          const j = tt[c].st.indexOf(s);
          if (j < 0) continue;
          const da = i < tt[a].dep.length ? tt[a].dep[i] : tt[a].arr[i];
          const dc = j < tt[c].dep.length ? tt[c].dep[j] : tt[c].arr[j];
          const t = Math.max(tt[a].arr[i], tt[c].arr[j]);
          if (t <= Math.min(da, dc)) out.push({ a, b: c, s, t });
        }
    return out;
  }

  // ---------- 待たせる ----------
  const plainOf = () => R.plain(p);
  function setWant(k, i, v) {
    const tt = R.timetable(p, want);
    const arr = tt[k].arr[i];
    // 待たせないところまで戻したら、もとの時刻に
    const next = v <= arr ? plainOf()[k][i] : v;
    if (next === want[k][i]) return false;
    want[k][i] = next;
    return true;
  }
  /** この電車をこの駅で待たせるとき、ちょうど交わらなくなる時刻 */
  function magnets(k, i) {
    const w = R.copy(want);
    const arr = R.timetable(p, w)[k].arr[i];
    const out = [];
    for (let t = arr; t <= arr + 26; t++) {
      w[k][i] = t;
      const tt = R.timetable(p, w);
      const n = R.troubles(p, tt).filter((q) => q.kind !== 'late' && (q.kind === 'full' ? q.who.indexOf(k) >= 0 : q.a === k || q.b === k)).length;
      out.push({ t, n });
    }
    return out.filter((q, m) => m && q.n < out[m - 1].n).map((q) => q.t);
  }
  function check() {
    const bad = R.troubles(p, R.timetable(p, want));
    if (!bad.length) return start();
    return false;
  }
  function begin(k, i) {
    hist.push(R.copy(want));
    if (hist.length > 200) hist.shift();
    sel = { k, i };
  }
  function nudge(d) {
    if (phase !== 'play') return;
    if (!sel) sel = { k: 0, i: 0 };
    const dep = R.timetable(p, want)[sel.k].dep[sel.i];
    begin(sel.k, sel.i);
    if (!setWant(sel.k, sel.i, dep + d)) hist.pop();
    else K.sfx('mark');
    window.FirstHand.hide();
    draw();
    say();
    clearTimeout(nudge.timer);
    nudge.timer = setTimeout(() => phase === 'play' && check(), 700);
  }
  function say() {
    if (!sel) return;
    const x = R.timetable(p, want)[sel.k];
    const n = R.troubles(p, R.timetable(p, want)).length;
    $('live').textContent = TRAINS[sel.k].name + '、' + nameOf(x.st[sel.i]) + '、' + clock(x.dep[sel.i]) + '発。' + (n ? '困っている所は、あと' + n : '全部走れます');
  }
  /** 指にいちばん近い区間。駅で待っている線をつかんだら、その駅の待ちを動かす */
  function nearest(x, y) {
    const tt = R.timetable(p, want);
    const lane = lanes(tt);
    let best = null;
    let least = 30 * G.big;
    const seg = (ax, ay, bx, by) => {
      const L2 = (bx - ax) ** 2 + (by - ay) ** 2 || 1;
      const u = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / L2));
      return Math.hypot(x - ax - u * (bx - ax), y - ay - u * (by - ay));
    };
    tt.forEach((t, k) =>
      t.dep.forEach((dep, i) => {
        const y1 = Y(t.st[i]) + lane[k][i] * G.big;
        const y2 = Y(t.st[i + 1]);
        let d = seg(X(dep), y1, X(t.arr[i + 1]), y2);
        if (dep > t.arr[i]) d = Math.min(d, seg(X(t.arr[i]), y1, X(dep), y1) - 1);
        if (sel && sel.k === k && sel.i === i) d -= 3;
        if (d < least) [best, least] = [{ k, i }, d];
      }),
    );
    return best;
  }
  svg.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (phase === 'run') return void (now = Math.max(now, 900));
    if (phase !== 'play' || drag) return;
    const r = svg.getBoundingClientRect();
    const at = nearest(e.clientX - r.left, e.clientY - r.top);
    if (!at) {
      sel = null;
      draw();
      return;
    }
    e.preventDefault();
    window.FirstHand.hide();
    begin(at.k, at.i);
    drag = { id: e.pointerId, x: e.clientX, dep: R.timetable(p, want)[at.k].dep[at.i], pull: magnets(at.k, at.i), hit: -1, moved: false };
    try {
      svg.setPointerCapture(e.pointerId);
    } catch (err) {}
    paper.classList.add('drag');
    K.sfx('pick');
    draw();
  });
  svg.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    let v = drag.dep + (e.clientX - drag.x) / G.ppm;
    // ちょうどよい所の近くでは、すいつく
    const near = drag.pull.find((t) => Math.abs(t - v) <= 0.9);
    v = near !== undefined ? near : Math.round(v);
    if (Math.abs(e.clientX - drag.x) > 5) drag.moved = true;
    if (!drag.moved || !setWant(sel.k, sel.i, v)) return;
    if (near !== undefined && drag.hit !== near) K.sfx('put');
    drag.hit = near === undefined ? -1 : near;
    draw();
  });
  function drop(e) {
    if (!drag || (e && e.pointerId !== drag.id)) return;
    drag = null;
    paper.classList.remove('drag');
    if (hist.length && hist[hist.length - 1].join('|') === want.join('|')) hist.pop();
    draw();
    say();
    if (!check() && phase === 'play' && day === 0) teach();
  }
  svg.addEventListener('pointerup', drop);
  svg.addEventListener('pointercancel', drop);

  // ---------- 手びき ----------
  function hand(k, i, till, text) {
    const at = () => {
      if (phase !== 'play') return null;
      const r = svg.getBoundingClientRect();
      const x = R.timetable(p, want)[k];
      const y = r.top + (Y(x.st[i]) + Y(x.st[i + 1])) / 2;
      const from = r.left + X((x.dep[i] + x.arr[i + 1]) / 2);
      return till === null ? [{ x: from, y }, { x: from + 26, y }] : [{ x: from, y }, { x: from + (till - x.dep[i]) * G.ppm, y }];
    };
    // 言葉は、ぶつかる所のしるしにかからない側へ
    const x = R.timetable(p, want)[k];
    const mid = (x.st[i] + x.st[i + 1]) / 2;
    const near = R.troubles(p, R.timetable(p, want))[0];
    window.FirstHand.show({ at, text, side: near && near.y < mid && day !== 0 ? 'down' : 'up' });
    $('live').textContent = TRAINS[k].name + 'を' + nameOf(R.timetable(p, want)[k].st[i]) + 'で' + (till === null ? '' : '、' + clock(till) + 'まで') + '待たせる';
  }
  function teach() {
    const tt = R.timetable(p, want);
    const bad = R.troubles(p, tt).filter((q) => q.kind === 'x')[0];
    if (!bad) return;
    const w = R.ways(p, tt, bad).sort((a, b) => a.need - b.need)[0];
    hand(w.k, w.i, w.till, '線を右へ引いて待たせる');
  }
  /** いまの待ちのままで着ける答え。前に見つけた答えにまだ合っていれば、それを使う */
  function answer() {
    if (plan) {
      const both = want.map((row, k) => row.map((v, i) => Math.max(v, plan[k][i])));
      if (!R.troubles(p, R.timetable(p, both)).length) return both;
    }
    const got = R.solve(p, want, 9000);
    plan = got || plan;
    return got;
  }
  let told = ''; // 「教えて」の1回めを言ったときの形
  function hint() {
    if (phase !== 'play') return;
    asked++;
    K.sfx('pick');
    const ok = answer();
    const tt = R.timetable(p, want);
    if (ok) {
      // いまの待ちは、全部使える。次に待たせる所を、時刻の早い順に1つ
      const t2 = R.timetable(p, ok);
      let best = null;
      ok.forEach((row, k) => row.forEach((v, i) => {
        if (v > want[k][i] && t2[k].dep[i] > t2[k].arr[i] && (!best || t2[k].dep[i] < best.v)) best = { k, i, v: t2[k].dep[i] };
      }));
      if (best) {
        // 1回めは、どの電車をどの駅で待たせるかだけ。何分までかは、同じ所でもう1回押すと言う
        const here = JSON.stringify(want);
        if (told !== here) {
          told = here;
          return hand(best.k, best.i, null, TRAINS[best.k].name + 'を' + nameOf(t2[best.k].st[best.i]) + 'で待たせる');
        }
        return hand(best.k, best.i, best.v, TRAINS[best.k].name + 'を、ここまで待たせる');
      }
    }
    // どこかの待ちがよけい。1つもどせば着けるもの
    const base = plainOf();
    for (let k = 0; k < want.length; k++)
      for (let i = 0; i < want[k].length; i++) {
        if (tt[k].dep[i] <= tt[k].arr[i]) continue;
        const w = R.copy(want);
        w[k][i] = base[k][i];
        if (R.solve(p, w, 2500)) return hand(k, i, tt[k].arr[i], 'この待ちは、もどす');
      }
    // 1つでは足りなければ、着ける形だったところまで「もどす」
    for (let n = 1; n < hist.length; n++) if (R.solve(p, hist[hist.length - n], 2500)) return window.FirstHand.show({ at: () => $('btnUndo'), text: 'あと' + n + '回もどす', side: 'up' });
    window.FirstHand.show({ at: () => $('btnReset'), text: '最初からやりなおす', side: 'up' });
  }

  // ---------- 走らせる ----------
  let speech = null;
  function start() {
    phase = 'run';
    sel = null;
    drag = null;
    speech = null;
    now = 0;
    window.FirstHand.hide();
    app.classList.add('ran');
    K.sfx('win');
    const tt = R.timetable(p, want);
    const last = Math.max(...tt.map((x) => x.done));
    const m = meets(tt).find((q) => q.a === 0 && q.b === 1);
    let before = performance.now();
    let hold = 0;
    let told = false;
    const step = (t) => {
      if (phase !== 'run') return;
      const dt = Math.min(60, t - before) / 1000;
      before = t;
      if (hold > 0 && now < 900) hold -= dt;
      else {
        speech = null;
        now += dt * Math.max(8, last / 3.4);
        if (m && day >= 0 && !told && now >= m.t && now < 900) {
          told = true;
          now = m.t;
          hold = 1.5;
          speech = { s: m.s, who: day % 2 };
          K.sfx('mark');
        }
      }
      if (now >= last + 0.6 || calm) return finish(m);
      draw();
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return true;
  }
  function speechAt() {
    const text = '「' + MOVES[day][0] + '」';
    const w = text.length * 19 + 14;
    const y = Y(speech.s) + (speech.s ? -34 : 34) * G.big;
    const x = G.rail + 18 * G.big;
    return '<g class="say"><rect x="' + x + '" y="' + f1(y - 17) + '" width="' + w + '" height="34" rx="3"/><text x="' + (x + w / 2) + '" y="' + f1(y + 7) + '" text-anchor="middle">' + text + '</text></g>';
  }
  function finish(m) {
    phase = 'done';
    now = 999;
    draw();
    const more = day + 1 < DAYS.length;
    if (day >= 0) K.saveMornings(day + 1);
    result(m);
    const who = TRAINS[day % 2];
    const back = '<button class="btn plain" data-act="title">タイトルへ</button>';
    if (day < 0) {
      return show('<h2 id="sheetTitle">' + p.trains.length + '本とも、着きました</h2><div class="btns row">' + back + '<button class="btn primary" data-act="next">次の朝へ</button></div>', { next: () => play(-1), title }, true);
    }
    const [move, line] = MOVES[day];
    show(
      '<p class="where">' + (day + 1) + '日目　' + (m ? nameOf(m.s) + 'で、すれちがうとき' : '') + '</p><h2 class="sr" id="sheetTitle">' + who.name + 'の運転手「' + move + '」</h2>' + window.DaiyaShogi.scene(day, move) + '<p>' + line + '</p>' +
        '<div class="btns row">' + back + '<button class="btn primary" data-act="next">' + (more ? day + 2 + '日目へ' : 'つぎの朝へ') + '</button></div>',
      { next: () => play(more ? day + 1 : -1), title },
      true,
    );
  }
  function result(m) {
    const n = p.trains.length;
    const text = 'ダイヤ ' + (day < 0 ? '毎回ちがう朝' : day + 1 + '日目の朝') + '\n線路は1本、電車は' + n + '本。だれもぶつからずに着きました' + (asked ? '（教えて' + asked + '回）' : '') + (m && day >= 0 ? '\n赤と青は、' + nameOf(m.s) + 'ですれちがい' : '');
    let image;
    try {
      image = picture();
    } catch (e) {}
    K.postResult(text, image);
  }
  /** 送る絵: その人が引いた時刻表。ポスターと同じ、太い白い線と黄色い点 */
  function picture() {
    const c = document.createElement('canvas');
    c.width = 1280;
    c.height = 800;
    const g = c.getContext('2d');
    g.fillStyle = '#1c46c8';
    g.fillRect(0, 0, 1280, 800);
    const tt = R.timetable(p, want);
    const last = Math.max(...tt.map((x) => x.done));
    const all = p.seg.reduce((a, b) => a + b, 0);
    const ys = [110];
    p.seg.forEach((s) => ys.push(ys[ys.length - 1] + (580 * s) / all));
    const px = (m) => 230 + (m * 960) / last;
    const line = (pts, color, w) => {
      g.strokeStyle = color;
      g.lineWidth = w;
      g.lineJoin = 'round';
      g.beginPath();
      pts.forEach((q) => g.lineTo(q[0], q[1]));
      g.stroke();
    };
    for (let m = -20; m < last + 20; m += 2) line([[px(m), 0], [px(m), 800]], '#3a60d8', m % 10 ? 1 : 4);
    g.font = "900 34px Dia, 'Hiragino Sans', 'Noto Sans JP', sans-serif";
    ys.forEach((y, s) => {
      line([[0, y], [1280, y]], '#5f80e8', 3);
      g.lineWidth = 12;
      g.strokeStyle = '#1c46c8';
      g.strokeText(nameOf(s), 34, y + 12);
      g.fillStyle = '#fff';
      g.fillText(nameOf(s), 34, y + 12);
    });
    tt.forEach((x, k) => {
      const pts = [];
      x.st.forEach((s, i) => {
        pts.push([px(x.arr[i]), ys[s]]);
        if (i < x.dep.length) pts.push([px(x.dep[i]), ys[s]]);
      });
      line(pts, '#fff', 26);
      line(pts, TRAINS[k].color, 13);
    });
    meets(tt).forEach((q) => {
      g.fillStyle = '#ffe500';
      g.beginPath();
      g.arc(px(q.t), ys[q.s], 19, 0, 7);
      g.fill();
    });
    return c.toDataURL('image/jpeg', 0.86);
  }

  // ---------- 紙 ----------
  let shownAt = 0;
  let dismiss = null;
  function show(html, acts, clear) {
    card.innerHTML = html;
    sheet.className = 'sheet' + (clear ? ' clear' : '');
    sheet.hidden = false;
    shownAt = performance.now();
    dismiss = clear ? null : close;
    $('title').inert = $('play').inert = true;
    card.querySelectorAll('[data-act]').forEach((b) =>
      b.addEventListener('click', () => {
        if (performance.now() - shownAt < 250) return;
        close();
        acts[b.dataset.act](b);
      }),
    );
    const first = card.querySelector('.primary, .new') || card.querySelector('button');
    if (first) first.focus({ preventScroll: true });
  }
  function close() {
    sheet.hidden = true;
    card.innerHTML = '';
    $('title').inert = $('play').inert = false;
  }
  function help() {
    show(
      '<h2 id="sheetTitle">遊び方</h2><ul class="words"><li>斜めの線は電車1本。縦が駅、横が時刻。</li><li>線路は1本。線が駅のあいだで交わると、ぶつかる。</li><li>線を右へ引くと、その手前の駅で待つ。左へ引くと、もどる。</li><li>駅には2本まで。「せまい駅」では、すれちがえない。</li><li>左の線路は、ぶつかるときに電車がいる所。</li><li>白い縦の線までに、全部着けばよい。旗のある電車は、旗までに。</li>' +
        '<li class="keys">キー: ↑↓ 電車と駅をえらぶ、←→ 1分、Z もどす、R 最初から、H 教えて</li></ul><div class="btns"><button class="btn primary" data-act="ok">とじる</button></div>',
      { ok: () => {} },
    );
  }
  function days() {
    const got = K.loadMornings();
    show(
      '<h2 id="sheetTitle">朝をえらぶ</h2><div class="days">' + DAYS.map((_, d) => '<button data-act="d" data-d="' + d + '"' + (d > got ? ' disabled' : d === got ? ' class="new"' : '') + ' aria-label="' + (d + 1) + '日目">' + (d + 1) + '</button>').join('') +
        '</div><div class="btns"><button class="btn" data-act="any">毎回ちがう朝</button><button class="btn" data-act="no">とじる</button></div>',
      { d: (b) => play(+b.dataset.d), any: () => play(-1), no: () => {} },
    );
  }

  // ---------- 始める ----------
  function title() {
    phase = 'title';
    cancelAnimationFrame(raf);
    window.FirstHand.hide();
    app.classList.remove('ran');
    app.dataset.screen = 'title';
    const got = K.loadMornings();
    const next = Math.min(got, DAYS.length - 1);
    $('goText').textContent = got ? 'つづける' : 'はじめる';
    $('goSub').textContent = got >= DAYS.length ? '毎回ちがう朝' : got ? next + 1 + '日目' : '';
    $('goDays').hidden = !got;
    renderSound();
  }
  function play(d) {
    close();
    cancelAnimationFrame(raf);
    day = d;
    asked = 0;
    told = '';
    if (d < 0) {
      seed = (Date.now() ^ (Math.random() * 1e9)) >>> 0;
      p = null;
      const rnd = R.mulberry32(seed);
      const SHAPES = [{ S: 5, L: 4, one: 1 }, { S: 5, L: 4 }, { S: 5, L: 4, slow: 1 }, { S: 6, L: 4, one: 1 }];
      const shape = SHAPES[Math.floor(rnd() * SHAPES.length)];
      // 1つの決めかただけで着けてしまう朝は、作りなおす
      for (let n = 0; n < 60 && !p; n++) {
        const q = R.draft(rnd, shape);
        if (q && (n > 40 || !Object.values(R.HABITS).some((h) => R.habit(q, h) < R.FAR))) p = q;
      }
      if (!p) p = DAYS[Math.floor(rnd() * 8) + 4];
    } else p = DAYS[d];
    plan = null;
    want = plainOf();
    hist = [];
    sel = null;
    drag = null;
    speech = null;
    now = 0;
    phase = 'play';
    app.classList.remove('ran');
    app.dataset.screen = 'play';
    $('dayLabel').textContent = d < 0 ? '毎回ちがう朝' : d + 1 + '日目';
    // せまい駅が、はじめて出る朝
    $('tip').hidden = d !== 4;
    layout();
    draw();
    window.FirstHand.hide();
    if (d === 0) setTimeout(() => phase === 'play' && day === 0 && !hist.length && !drag && teach(), 500);
  }
  function undo() {
    if (phase !== 'play' || !hist.length) return;
    want = hist.pop();
    K.sfx('off');
    window.FirstHand.hide();
    draw();
  }
  function reset() {
    if (phase !== 'play' || !hist.length) return;
    want = plainOf();
    hist = [];
    sel = null;
    K.sfx('off');
    window.FirstHand.hide();
    draw();
  }
  function renderSound() {
    const on = K.isSoundOn();
    $('btnSound').setAttribute('aria-pressed', String(on));
    $('btnSound').setAttribute('aria-label', on ? '音を消す' : '音を出す');
  }

  $('go').addEventListener('click', () => {
    const got = K.loadMornings();
    play(got >= DAYS.length ? -1 : got);
  });
  $('goDays').addEventListener('click', days);
  $('goHelp').addEventListener('click', help);
  // 「今日の1問」から来たときは、サイトのページがこのボタンを押す。そのときは、はじめの画面をとばして今日の問題へ
  $('goDaily').addEventListener('click', (e) => location.replace('norikae.html' + (e.isTrusted ? '' : '#kyou')));
  $('btnHome').addEventListener('click', title);
  $('btnUndo').addEventListener('click', undo);
  $('btnReset').addEventListener('click', reset);
  $('btnHint').addEventListener('click', hint);
  $('btnSound').addEventListener('click', () => {
    K.setSound(!K.isSoundOn());
    renderSound();
    K.sfx('pick');
  });
  window.addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (!sheet.hidden) {
      if (e.key === 'Escape' && dismiss) dismiss();
      return;
    }
    if (phase === 'title') return;
    const key = e.key;
    if (/^Arrow/.test(key)) e.preventDefault();
    if (key === 'Escape') return title();
    if (phase !== 'play') return;
    if (key === 'ArrowRight') nudge(1);
    else if (key === 'ArrowLeft') nudge(-1);
    else if (key === 'ArrowUp' || key === 'ArrowDown') {
      const all = want.flatMap((row, k) => row.map((_, i) => ({ k, i })));
      const at = sel ? all.findIndex((q) => q.k === sel.k && q.i === sel.i) : -1;
      sel = all[(at + (key === 'ArrowDown' ? 1 : -1) + all.length + (at < 0 && key === 'ArrowUp' ? 1 : 0)) % all.length];
      K.sfx('pick');
      draw();
      say();
    } else if (key === 'z' || key === 'Z') undo();
    else if (key === 'r' || key === 'R') reset();
    else if (key === 'h' || key === 'H') hint();
  });
  window.addEventListener('resize', () => {
    layout();
    draw();
  });
  document.addEventListener('contextmenu', (e) => e.preventDefault());
  title();
  layout();
  window.__asa = { answer, hint, get p() { return p; }, get want() { return want; }, set want(w) { want = w; draw(); }, get phase() { return phase; }, play, R, X, Y, check };
})();
