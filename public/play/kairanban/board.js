// 回覧板: 町の絵（SVG）。1マスは 100×100。色と動きは style.css にある。
// ポスターと同じに、1本の線が、届けた家の輪郭をぐるりとなぞって、切れずに次の家へ進む。まだの家は、白い紙のまま。
(function (root) {
  'use strict';

  const U = 100;
  const KIND_CLASS = ['', 'chatty', 'absent', 'early'];
  const NS = 'http://www.w3.org/2000/svg';
  const f = (n) => Math.round(n * 10) / 10;
  // 手でかいたゆれ。場所は番号から決めるので、毎回同じ
  const wob = (c, k) => (((c * 7919 + k * 104729 + 31) % 997) / 997 - 0.5) * 2;

  // 家の形は3つ（とがった屋根・平屋根・片ながれ）。まん中を 0,0 として、右まわり
  const SHAPES = [
    [[-28, 27], [-28, -7], [0, -31], [28, -7], [28, 27]],
    [[-27, 27], [-27, -24], [27, -24], [27, 27]],
    [[-28, 27], [-28, -29], [28, -11], [28, 27]],
  ];
  function outline(c) {
    return SHAPES[(c * 5 + ((c / 7) | 0)) % 3].map(([x, y], k) => [x + wob(c, k) * 1.7, y + wob(c, k + 9) * 1.7]);
  }
  /** 家の輪郭の、上・右・下・左（0〜3）のまん中。線は、ここから入って、ここから出る */
  function gate(poly, dir) {
    const at = dir % 2 ? 1 : 0; // 右と左は y=0、上と下は x=0 と交わる所
    const want = dir === 1 || dir === 2 ? 1 : -1;
    let best = null;
    poly.forEach((a, k) => {
      const b = poly[(k + 1) % poly.length];
      const [p, q] = [a[at], b[at]];
      if (p > 0 === q > 0) return;
      const t = p / (p - q);
      const o = a[1 - at] + (b[1 - at] - a[1 - at]) * t;
      if (!best || o * want > best.o * want) best = { k, o, xy: at ? [o, 0] : [0, o] };
    });
    return best;
  }
  /** gate から輪郭をひとまわりして、gate へもどる */
  function round(poly, g, x, y) {
    const n = poly.length;
    let d = '';
    for (let i = 1; i <= n; i++) {
      const v = poly[(g.k + i) % n];
      d += 'L' + f(x + v[0]) + ' ' + f(y + v[1]);
    }
    return d + 'L' + f(x + g.xy[0]) + ' ' + f(y + g.xy[1]);
  }
  const shape = (poly) => 'M' + poly.map((v) => f(v[0]) + ' ' + f(v[1])).join('L') + 'Z';

  // 家の右上につける目印
  const BADGE = {
    chatty: '<path class="bg" d="M-19 -17C-10 -20 12 -20 20 -16 25 -10 25 4 20 10 14 13 4 13 -2 13L-13 22 -11 12C-18 12 -23 10 -24 3 -25 -6 -24 -14 -19 -17Z"/><circle class="fg" cx="-11" cy="-3" r="3.600"/><circle class="fg" cx="0" cy="-3" r="3.600"/><circle class="fg" cx="11" cy="-3" r="3.600"/>',
    early: '<path class="bg" d="M5 -19A19.500 19.500 0 1 0 19 8 15.500 15.500 0 0 1 5 -19Z"/>',
  };
  const SIGN = '<circle r="17"/><path d="M-10 0H8M1 -8L9 0 1 8"/>';
  /** へい。ブロックを積んだ、短い1まい（たて向き） */
  const wall = (h) => '<path class="wall" d="M-8 ' + -h + 'H8V' + h + 'H-8Z"/><path class="brick" d="M-8 ' + f(-h / 3) + 'H8M-8 ' + f(h / 3) + 'H8M0 ' + -h + 'V' + f(-h / 3) + 'M0 ' + f(h / 3) + 'V' + h + '"/>';
  /** 回覧板。赤い板に、はさんだ紙 */
  const BOARD = '<rect class="plate" x="-20" y="-24" width="40" height="52" rx="4"/><path class="paper" d="M-14 -16H14V22H-14Z"/><path class="clip" d="M-10 -28H10V-16H-10Z"/><path class="lines" d="M-8 -4H8M-8 5H8M-8 14H2"/>';

  // ---- おすそわけの日 ----
  // 熱いもの（まん中が 0,0、たて 44 くらい）。色が分からなくても、形で分かる: くしのおでん と、横に長い焼きいも
  const FOOD = {
    oden:
      '<path class="stick" d="M0 -24V26"/>' +
      '<path class="konnyaku" d="M0 -23L12 -7H-12Z"/>' +
      '<circle class="daikon" cy="1" r="9"/>' +
      '<path class="chikuwa" d="M-8 11H8V21H-8Z"/>',
    imo:
      '<path class="imo" d="M-25 9C-22 -3 -10 -13 3 -14L9 -6 5 -2 12 3 8 9 14 13C2 19 -15 19 -25 9Z"/>' +
      '<path class="mi" d="M3 -14C13 -15 22 -10 25 -3 24 5 20 11 14 13L8 9 12 3 5 -2 9 -6Z"/>',
  };
  // 待っている人（まん中が 0,0、半径 22 くらい）。じいちゃんはめがねと口ひげ、ばあちゃんは頭のおだんご
  const FACE = {
    oden:
      '<path class="hair" d="M-20 -8C-28 -2 -26 8 -18 10ZM20 -8C28 -2 26 8 18 10Z"/><circle class="skin" r="20"/>' +
      '<g class="line"><circle cx="-8" cy="-3" r="6"/><circle cx="8" cy="-3" r="6"/><path d="M-2 -4H2"/></g>' +
      '<path class="beard" d="M0 6C-5 3 -12 5 -13 11 -7 12 -3 10 0 8 3 10 7 12 13 11 12 5 5 3 0 6Z"/>',
    imo:
      '<circle class="hair" cy="-21" r="9"/><circle class="hair" r="21" cy="-2"/><circle class="skin" cy="4" r="17"/>' +
      '<g class="line"><path d="M-11 2Q-7 -2 -3 2M3 2Q7 -2 11 2M-6 11Q0 16 6 11"/></g>',
  };
  const steam = '<g class="steam"><path d="M-10 -27C-15 -32 -6 -35 -10 -41"/><path d="M1 -29C-4 -34 5 -38 1 -45"/><path d="M12 -27C7 -32 16 -35 12 -41"/></g>';
  const food = (kind) => '<g class="food ' + kind + '">' + FOOD[kind] + '</g>';
  const count = (n, x, y) => '<g class="count" transform="translate(' + x + ',' + y + ')"><circle r="13"/><text y="7">' + n + '</text></g>';
  /** 説明の1行に出す、小さな絵 */
  function mono(kind, face) {
    return '<svg class="ico food-ico" viewBox="' + (face ? '-30 -32 60 58' : '-28 -47 56 76') + '" aria-hidden="true">' + (face ? FACE[kind] : steam + food(kind)) + '</svg>';
  }

  function cx(p, c) {
    return (c % p.cols) * U + U / 2;
  }
  function cy(p, c) {
    return Math.floor(c / p.cols) * U + U / 2;
  }

  // 説明や一覧に使う小さな絵
  function icon(type) {
    const open = '<svg class="ico ico-' + type + '" viewBox="-36 -36 72 72" aria-hidden="true">';
    const house = (cls, extra) => open + '<g class="house ' + cls + '"><path class="fill" d="' + shape(SHAPES[0]) + '"/><path class="edge" d="' + shape(SHAPES[0]) + '"/><circle class="door" cy="6" r="5"/></g>' + (extra || '') + '</svg>';
    if (type === 'wall') return open + '<g transform="scale(1.1)">' + wall(27) + '</g></svg>';
    if (type === 'slope') return open + '<g class="sign" transform="scale(1.7)">' + SIGN + '</g></svg>';
    if (type === 'chatty') return open + '<g class="badge chatty" transform="scale(1.35)">' + BADGE.chatty + '</g></svg>';
    if (type === 'early') return open + '<g class="badge early" transform="translate(4,2) scale(1.45)">' + BADGE.early + '</g></svg>';
    if (type === 'tree') return open + '<g class="tree" transform="translate(0,-6) scale(1.2)"><circle r="21"/><path d="M0 4V30M0 14L9 5"/></g></svg>';
    if (type === 'absent') return house('away');
    if (type === 'board') return open + '<g class="headdot" transform="rotate(-8) scale(1.12)">' + BOARD + '</g></svg>';
    return house(type === 'on' ? 'on' : '');
  }

  function create(svg, p) {
    const W = p.cols * U;
    const H = p.rows * U;
    const N = p.cols * p.rows;
    svg.setAttribute('viewBox', '-6 -6 ' + (W + 12) + ' ' + (H + 12));
    // 小さな町は、すぐ下の1行に近づける
    svg.setAttribute('preserveAspectRatio', p.tiny ? (window.innerWidth > window.innerHeight ? 'xMaxYMid meet' : 'xMidYMax meet') : 'xMidYMid meet');
    const polys = [];
    let tiles = '';
    let houses = '';
    let badges = '';
    let walls = '';
    let signs = '';
    const at = (x, y, turn) => ' transform="translate(' + x + ',' + y + ')' + (turn ? ' rotate(' + turn + ')' : '') + '"';
    for (let c = 0; c < N; c++) {
      const x = (c % p.cols) * U;
      const y = Math.floor(c / p.cols) * U;
      if (!p.open[c]) {
        // 空き地には木を1〜2本（場所は番号から決める。毎回同じ）
        const dx = ((c * 37) % 17) - 8;
        const dy = ((c * 53) % 13) - 6;
        tiles += '<g class="tree"' + at(x + 50 + dx, y + 46 + dy) + '><circle r="21"/><path d="M0 4V30M0 14L9 5"/></g>';
        if (c % 3 === 0) tiles += '<g class="tree"' + at(x + 50 - dx * 2 + 4, y + 66 - dy) + '><circle r="13"/><path d="M0 2V19"/></g>';
        continue;
      }
      const k = KIND_CLASS[p.kind[c]];
      const poly = (polys[c] = outline(c));
      tiles += '<rect class="tile" data-c="' + c + '" x="' + x + '" y="' + y + '" width="100" height="100"/>';
      const gift = (p.pairs || []).some((q) => q.from === c || q.to === c);
      houses +=
        '<g class="house' + (k ? ' ' + k : '') + (c === p.start ? ' start' : '') + (gift ? ' gift' : '') + '" data-c="' + c + '"' + at(x + 50, y + 50) + '><g class="hs"><path class="fill" d="' + shape(poly) + '"/><path class="edge" d="' + shape(poly) + '"/><circle class="door" cy="6" r="5.500"/></g></g>';
      (p.pairs || []).forEach((q, i) => {
        if (q.from === c) badges += '<g class="give" data-i="' + i + '"' + at(x + 50, y + 50) + '><g class="beat"><g transform="translate(-3,9) scale(.82)">' + steam + food(q.food) + '</g>' + count(q.k, 24, -23) + '</g></g>';
        if (q.to === c) badges += '<g class="want" data-i="' + i + '"' + at(x + 50, y + 50) + '><g class="beat"><g transform="translate(-4,8) scale(.98)">' + FACE[q.food] + '</g><g class="wish" transform="translate(23,-21)"><circle r="17"/><g transform="scale(.52)">' + food(q.food) + '</g></g></g></g>';
      });
      if (BADGE[k]) badges += '<g class="badge ' + k + '" data-c="' + c + '"' + at(x + 78, y + 22) + '><g class="beat">' + BADGE[k] + '</g></g>';
      if (c % p.cols < p.cols - 1) {
        if (p.wallR[c]) walls += '<g' + at(x + 100, y + 50) + '>' + wall(45) + '</g>';
        if (p.oneR[c]) signs += '<g class="sign"' + at(x + 100, y + 50, p.oneR[c] === 1 ? 0 : 180) + '>' + SIGN + '</g>';
      }
      if (c + p.cols < N) {
        if (p.wallD[c]) walls += '<g' + at(x + 50, y + 100, 90) + '>' + wall(45) + '</g>';
        if (p.oneD[c]) signs += '<g class="sign"' + at(x + 50, y + 100, p.oneD[c] === 1 ? 90 : 270) + '>' + SIGN + '</g>';
      }
    }
    const R = Math.max(50, Math.min(W, H) * 0.19);
    svg.innerHTML =
      '<g class="tiles">' + tiles + '</g>' +
      '<g class="houses">' + houses + '</g>' +
      '<g class="walls">' + walls + '</g>' +
      '<g class="route"></g>' +
      '<g class="signs">' + signs + '</g>' +
      '<g class="badges">' + badges + '</g>' +
      '<g class="ringpos" visibility="hidden"><path class="ring" d="M6 -44C-24 -48 -46 -28 -45 2S-20 46 6 44 47 20 44 -8 20 -44 -8 -42"/></g>' +
      '<g class="head"><g class="headdot">' + BOARD + '</g>' +
      (p.pairs || []).map((q, i) => '<g class="hold" data-i="' + i + '" visibility="hidden"><g class="hold-in"><circle class="bubble" r="27"/><g transform="translate(0,6) scale(.64)">' + steam + food(q.food) + '</g>' + count(q.k, i ? 20 : -20, 17) + '</g></g>').join('') +
      '</g>' +
      '<g class="stamp" transform="translate(' + W / 2 + ',' + H / 2 + ') rotate(-10) scale(' + f(R / 50) + ')"><g class="land"><circle class="back" r="50"/><circle r="42"/><text y="20">済</text></g></g>';

    const pick = (cls) => {
      const list = new Array(N).fill(null);
      svg.querySelectorAll(cls).forEach((el) => (list[+el.dataset.c] = el));
      return list;
    };
    const tileEl = pick('.tile');
    const houseEl = pick('.house');
    const badgeEl = pick('.badge');
    const byPair = (cls) => Array.from(svg.querySelectorAll(cls)).sort((a, b) => a.dataset.i - b.dataset.i);
    const giveEl = byPair('.give');
    const wantEl = byPair('.want');
    const holdEl = byPair('.hold');
    // 湯気は、残りが少ないほど、少なく、うすく
    function heat(el, left, k) {
      el.querySelectorAll('.steam path').forEach((s, i) => (s.style.opacity = i < Math.ceil((3 * left) / k) ? Math.max(0.35, left / k) : 0));
    }
    function hands(view, headCell) {
      (p.pairs || []).forEach((q, i) => {
        const s = view.carry[i];
        const got = view.path.includes(q.from);
        const holding = got && (s.state === 'carry' || s.state === 'cold');
        giveEl[i].classList.toggle('taken', got);
        wantEl[i].classList.toggle('done', s.state === 'done');
        wantEl[i].classList.toggle('cold', s.state === 'cold');
        const h = holdEl[i];
        h.setAttribute('visibility', holding ? 'visible' : 'hidden');
        h.classList.toggle('cold', s.state === 'cold');
        h.classList.toggle('last', s.state === 'carry' && s.left === 1);
        if (!holding) return;
        // いちばん上の段では、下に持つ（町の外にはみ出さないように）。はじの列では内がわへ
        const col = headCell % p.cols;
        const top = headCell < p.cols;
        let x = i ? 36 : -36;
        if (p.pairs.length === 1 && col === 0) x = 36;
        h.style.transform = 'translate(' + x + 'px,' + (top ? 38 : -38) + 'px)';
        h.querySelector('.count text').textContent = s.left;
        heat(h, s.left, q.k);
      });
    }
    const route = svg.querySelector('.route');
    const head = svg.querySelector('.head');
    const ring = svg.querySelector('.ringpos');
    const on = new Uint8Array(N);
    const drawn = []; // いまの線。1軒につき1本ずつ、つないである
    let first = true;

    const dirOf = (a, b) => (b === a + 1 ? 1 : b === a - 1 ? 3 : b > a ? 2 : 0);
    /** 前の家を出て、この家をひとまわりするまでの線 */
    function leg(prev, c) {
      const poly = polys[c];
      const [x, y] = [cx(p, c), cy(p, c)];
      if (prev < 0) {
        const g = gate(poly, 2);
        return 'M' + f(x + g.xy[0]) + ' ' + f(y + g.xy[1]) + round(poly, g, x, y);
      }
      const dir = dirOf(prev, c);
      const out = gate(polys[prev], dir).xy;
      const g = gate(poly, (dir + 2) % 4);
      const [x0, y0, x1, y1] = [cx(p, prev) + out[0], cy(p, prev) + out[1], x + g.xy[0], y + g.xy[1]];
      const bow = wob(c, prev) * 3;
      return 'M' + f(x0) + ' ' + f(y0) + 'Q' + f((x0 + x1) / 2 + (dir % 2 ? 0 : bow)) + ' ' + f((y0 + y1) / 2 + (dir % 2 ? bow : 0)) + ' ' + f(x1) + ' ' + f(y1) + round(poly, g, x, y);
    }
    function ink(path) {
      let same = 0;
      while (same < drawn.length && same < path.length && drawn[same].c === path[same]) same++;
      while (drawn.length > same) drawn.pop().el.remove();
      const fresh = path.length - same === 1 && !first;
      for (let i = same; i < path.length; i++) {
        const el = document.createElementNS(NS, 'path');
        el.setAttribute('d', leg(i ? path[i - 1] : -1, path[i]));
        el.setAttribute('pathLength', '1');
        if (fresh) el.setAttribute('class', 'new');
        route.appendChild(el);
        drawn.push({ c: path[i], el });
      }
    }

    // view: { path, stranded(Set), home(半分とどけたか), hintCell, badFrom, solved }
    function update(view) {
      const path = view.path;
      const now = new Uint8Array(N);
      for (const c of path) now[c] = 1;
      const headCell = path[path.length - 1];
      for (let c = 0; c < N; c++) {
        const h = houseEl[c];
        if (!h) continue;
        const kind = p.kind[c];
        const isOn = now[c] === 1;
        if (isOn !== (on[c] === 1)) {
          h.classList.toggle('on', isOn);
          on[c] = isOn ? 1 : 0;
        }
        h.classList.toggle('stranded', !!(view.stranded && view.stranded.has(c)));
        if (kind === 2) {
          const away = !view.home && !isOn;
          // 帰ってきたとき、家が小さくはねる
          if (!away && !isOn && h.classList.contains('away') && !first) restart(h, 'pop');
          h.classList.toggle('away', away);
        }
        if (kind === 3) h.classList.toggle('asleep', view.home && !isOn);
        if (badgeEl[c]) badgeEl[c].classList.toggle('done', isOn);
      }
      if (p.pairs) hands(view, headCell);
      ink(path);
      const from = view.badFrom;
      drawn.forEach((s, i) => s.el.classList.toggle('bad', from > 0 && i >= from));
      head.style.transform = 'translate(' + cx(p, headCell) + 'px,' + cy(p, headCell) + 'px)';
      if (view.hintCell >= 0) {
        ring.setAttribute('transform', 'translate(' + cx(p, view.hintCell) + ',' + cy(p, view.hintCell) + ')');
        ring.setAttribute('visibility', 'visible');
      } else ring.setAttribute('visibility', 'hidden');
      svg.classList.toggle('solved', !!view.solved);
      first = false;
    }

    // 画面の場所からマスの番号へ。inner を渡すと、マスのふち（角をかすめたとき）は数えない
    function cellAt(clientX, clientY, inner) {
      const m = svg.getScreenCTM();
      if (!m) return -1;
      const x = (clientX - m.e) / m.a;
      const y = (clientY - m.f) / m.d;
      if (x < 0 || y < 0 || x >= W || y >= H) return -1;
      if (inner) {
        const fx = x % U;
        const fy = y % U;
        if (fx < inner || fx > U - inner || fy < inner || fy > U - inner) return -1;
      }
      return Math.floor(y / U) * p.cols + Math.floor(x / U);
    }

    // マスのまん中の、画面の上の場所（手本の手に使う）
    function pointOf(c) {
      const m = svg.getScreenCTM();
      return m && { x: cx(p, c) * m.a + m.e, y: cy(p, c) * m.d + m.f };
    }

    function restart(el, cls) {
      if (!el) return;
      el.classList.remove(cls);
      void el.getBoundingClientRect();
      el.classList.add(cls);
    }

    // 進めなかったとき: 回覧板がその向きへ小さく揺れ、行き先が赤くなる
    function bump(dir, cell) {
      head.style.setProperty('--bx', [0, 9, 0, -9][dir < 0 ? 1 : dir] + 'px');
      head.style.setProperty('--by', [-9, 0, 9, 0][dir < 0 ? 1 : dir] + 'px');
      restart(head.firstChild, 'bump');
      if (cell >= 0 && houseEl[cell]) restart(houseEl[cell], 'no');
    }

    /** できあがり: 出発の家から、1本の線で町をもう一度かいて、済の判をおす。かかる時間（ミリ秒）を返す */
    function celebrate() {
      const gap = Math.min(34, 1100 / drawn.length);
      drawn.forEach((s, i) => {
        s.el.classList.remove('new');
        s.el.style.setProperty('--d', Math.round(i * gap) + 'ms');
        s.el.style.setProperty('--t', Math.round(gap * 1.6) + 'ms');
        restart(s.el, 'again');
      });
      const ms = Math.round(drawn.length * gap + 120);
      svg.style.setProperty('--land', ms + 'ms');
      return ms;
    }

    return { update, cellAt, pointOf, bump, celebrate, svg };
  }

  /** 送る絵と結果に使う、町ひとつ分の形。path があれば、その線も */
  function town(p, path) {
    const polys = p.open.map((o, c) => (o ? outline(c) : null));
    const legs = [];
    (path || []).forEach((c, i) => {
      const [x, y] = [cx(p, c), cy(p, c)];
      if (!i) {
        const g = gate(polys[c], 2);
        return legs.push('M' + f(x + g.xy[0]) + ' ' + f(y + g.xy[1]) + round(polys[c], g, x, y));
      }
      const prev = path[i - 1];
      const dir = c === prev + 1 ? 1 : c === prev - 1 ? 3 : c > prev ? 2 : 0;
      const out = gate(polys[prev], dir).xy;
      const g = gate(polys[c], (dir + 2) % 4);
      legs.push('M' + f(cx(p, prev) + out[0]) + ' ' + f(cy(p, prev) + out[1]) + 'L' + f(x + g.xy[0]) + ' ' + f(y + g.xy[1]) + round(polys[c], g, x, y));
    });
    return { w: p.cols * U, h: p.rows * U, houses: polys.flatMap((q, c) => (q ? [{ x: cx(p, c), y: cy(p, c), d: shape(q) }] : [])), line: legs.join('') };
  }
  /** 結果の表に出す、自分の通った1本の線。丸は、出発した家 */
  function thumb(p, path) {
    return '<svg class="mini" viewBox="10 10 ' + (p.cols * U - 20) + ' ' + (p.rows * U - 20) + '" aria-hidden="true"><path class="line" d="M' + path.map((c) => cx(p, c) + ' ' + cy(p, c)).join('L') + '"/><circle cx="' + cx(p, path[0]) + '" cy="' + cy(p, path[0]) + '" r="34"/></svg>';
  }

  root.KairanBoard = { create, icon, town, thumb, mono };
})(typeof globalThis !== 'undefined' ? globalThis : this);
