// 回覧板: 町の絵（SVG）。1マスは 100×100。色と動きは style.css にある。
(function (root) {
  'use strict';

  const U = 100;
  const KIND_CLASS = ['', 'chatty', 'absent', 'early'];

  // 家（マスのまん中を 0,0 として描く）
  const HOUSE =
    '<path class="roof" d="M-25 -3 L0 -26 L25 -3 Z"/>' +
    '<rect class="body" x="-20" y="-5" width="40" height="30" rx="5"/>' +
    '<rect class="win" x="-7" y="4" width="14" height="14" rx="3"/>';

  // 家の右上につける目印
  const BADGE = {
    chatty:
      '<path class="bg" d="M-17 -15 H17 A6 6 0 0 1 23 -9 V5 A6 6 0 0 1 17 11 H-3 L-13 20 V11 H-17 A6 6 0 0 1 -23 5 V-9 A6 6 0 0 1 -17 -15 Z"/>' +
      '<circle class="fg" cx="-10" cy="-2" r="3.4"/><circle class="fg" cx="0" cy="-2" r="3.4"/><circle class="fg" cx="10" cy="-2" r="3.4"/>',
    early: '<circle class="bg" r="18"/><path class="fg" d="M3 -11 A11 11 0 1 0 11 5 A9 9 0 0 1 3 -11 Z"/>',
  };

  const SIGN = '<rect x="-17" y="-17" width="34" height="34" rx="10"/><path d="M-5 -9 L5 0 L-5 9"/>';

  function cx(p, c) {
    return (c % p.cols) * U + U / 2;
  }
  function cy(p, c) {
    return Math.floor(c / p.cols) * U + U / 2;
  }

  // 説明や一覧に使う小さな絵
  function icon(type) {
    const open = '<svg class="ico ico-' + type + '" viewBox="-30 -30 60 60" aria-hidden="true">';
    if (type === 'wall') return open + '<rect class="wall" x="-7" y="-26" width="14" height="52" rx="7"/></svg>';
    if (type === 'slope') return open + '<g class="sign" transform="scale(1.5)">' + SIGN + '</g></svg>';
    if (type === 'chatty') return open + '<g class="badge chatty" transform="translate(0,-2) scale(1.15)">' + BADGE.chatty + '</g></svg>';
    if (type === 'early') return open + '<g class="badge early" transform="scale(1.4)">' + BADGE.early + '</g></svg>';
    if (type === 'absent') return open + '<g class="house absent"><g class="hs">' + HOUSE + '</g></g></svg>';
    if (type === 'home') return open + '<circle class="headdot" r="27"/><g class="house on"><g class="hs" transform="scale(0.8)">' + HOUSE + '</g></g></svg>';
    return open + '<g class="house"><g class="hs">' + HOUSE + '</g></g></svg>';
  }

  function create(svg, p) {
    const W = p.cols * U;
    const H = p.rows * U;
    const N = p.cols * p.rows;
    svg.setAttribute('viewBox', '-6 -6 ' + (W + 12) + ' ' + (H + 12));
    // 小さな町は、すぐ下の1行に近づける
    svg.setAttribute('preserveAspectRatio', p.tiny ? (window.innerWidth > window.innerHeight ? 'xMaxYMid meet' : 'xMidYMax meet') : 'xMidYMid meet');
    let tiles = '';
    let houses = '';
    let badges = '';
    let walls = '';
    let signs = '';
    for (let c = 0; c < N; c++) {
      const x = (c % p.cols) * U;
      const y = Math.floor(c / p.cols) * U;
      if (!p.open[c]) {
        // 空き地には木を1〜2本（場所は番号から決める。毎回同じ）
        const dx = ((c * 37) % 17) - 8;
        const dy = ((c * 53) % 13) - 6;
        tiles += '<g class="tree" transform="translate(' + (x + 50 + dx) + ',' + (y + 46 + dy) + ')"><rect x="-4" y="8" width="8" height="20" rx="3"/><circle r="19"/></g>';
        if (c % 3 === 0) {
          tiles += '<g class="tree small" transform="translate(' + (x + 50 - dx * 2 + 4) + ',' + (y + 62 - dy) + ')"><rect x="-3" y="5" width="6" height="14" rx="2"/><circle r="12"/></g>';
        }
        continue;
      }
      const k = KIND_CLASS[p.kind[c]];
      tiles += '<rect class="tile' + (k ? ' ' + k : '') + (c === p.start ? ' start' : '') + '" data-c="' + c + '" x="' + (x + 4) + '" y="' + (y + 4) + '" width="92" height="92" rx="20"/>';
      houses += '<g class="house' + (k ? ' ' + k : '') + '" data-c="' + c + '" transform="translate(' + (x + 50) + ',' + (y + 52) + ')"><g class="hs">' + HOUSE + '</g></g>';
      if (BADGE[k]) {
        badges += '<g class="badge ' + k + '" data-c="' + c + '" transform="translate(' + (x + 74) + ',' + (y + 25) + ') scale(0.86)"><g class="beat">' + BADGE[k] + '</g></g>';
      }
      if (c % p.cols < p.cols - 1) {
        if (p.wallR[c]) walls += '<rect class="wall" x="' + (x + 93) + '" y="' + (y + 7) + '" width="14" height="86" rx="7"/>';
        if (p.oneR[c]) signs += '<g class="sign" transform="translate(' + (x + 100) + ',' + (y + 50) + ') rotate(' + (p.oneR[c] === 1 ? 0 : 180) + ')">' + SIGN + '</g>';
      }
      if (c + p.cols < N) {
        if (p.wallD[c]) walls += '<rect class="wall" x="' + (x + 7) + '" y="' + (y + 93) + '" width="86" height="14" rx="7"/>';
        if (p.oneD[c]) signs += '<g class="sign" transform="translate(' + (x + 50) + ',' + (y + 100) + ') rotate(' + (p.oneD[c] === 1 ? 90 : 270) + ')">' + SIGN + '</g>';
      }
    }
    svg.innerHTML =
      '<g class="tiles">' + tiles + '</g>' +
      '<polyline class="route" points=""/>' +
      '<polyline class="route bad" points=""/>' +
      '<g class="head"><circle class="headdot" r="40"/></g>' +
      '<g class="houses">' + houses + '</g>' +
      '<g class="walls">' + walls + '</g>' +
      '<g class="signs">' + signs + '</g>' +
      '<g class="badges">' + badges + '</g>' +
      '<g class="ringpos" visibility="hidden"><g class="ring"><circle class="ring-a" r="43"/><circle class="ring-b" r="43"/></g></g>';

    const tileEl = new Array(N).fill(null);
    const houseEl = new Array(N).fill(null);
    const badgeEl = new Array(N).fill(null);
    svg.querySelectorAll('.tile').forEach((el) => (tileEl[+el.dataset.c] = el));
    svg.querySelectorAll('.house').forEach((el) => (houseEl[+el.dataset.c] = el));
    svg.querySelectorAll('.badge').forEach((el) => (badgeEl[+el.dataset.c] = el));
    const route = svg.querySelector('.route');
    const bad = svg.querySelector('.route.bad');
    const head = svg.querySelector('.head');
    const ring = svg.querySelector('.ringpos');
    const on = new Uint8Array(N);
    let first = true;

    function pts(list) {
      let s = '';
      for (const c of list) s += cx(p, c) + ',' + cy(p, c) + ' ';
      // 1軒だけのときも丸い点が見えるように、同じ点を2つ置く
      if (list.length === 1) s += cx(p, list[0]) + 0.01 + ',' + cy(p, list[0]);
      return s;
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
          tileEl[c].classList.toggle('on', isOn);
          if (isOn && !first) {
            h.classList.remove('pop');
            void h.getBoundingClientRect();
            h.classList.add('pop');
          }
          on[c] = isOn ? 1 : 0;
        }
        const str = !!(view.stranded && view.stranded.has(c));
        h.classList.toggle('stranded', str);
        tileEl[c].classList.toggle('stranded', str);
        tileEl[c].classList.toggle('here', c === headCell);
        if (kind === 2) {
          const away = !view.home && !isOn;
          // 帰ってきたとき、家が小さくはねる
          if (!away && !isOn && h.classList.contains('away') && !first) restart(h, 'pop');
          h.classList.toggle('away', away);
          tileEl[c].classList.toggle('away', away);
        }
        if (kind === 3) {
          const asleep = view.home && !isOn;
          h.classList.toggle('asleep', asleep);
          tileEl[c].classList.toggle('asleep', asleep);
          if (badgeEl[c]) badgeEl[c].classList.toggle('asleep', asleep);
        }
        if (badgeEl[c]) badgeEl[c].classList.toggle('done', isOn);
      }
      route.setAttribute('points', pts(path));
      const from = view.badFrom;
      bad.setAttribute('points', from > 0 && from < path.length ? pts(path.slice(from - 1)) : '');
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

    // 進めなかったとき: いまの場所がその向きへ小さく揺れ、行き先が赤くなる
    function bump(dir, cell) {
      head.style.setProperty('--bx', [0, 9, 0, -9][dir < 0 ? 1 : dir] + 'px');
      head.style.setProperty('--by', [-9, 0, 9, 0][dir < 0 ? 1 : dir] + 'px');
      restart(head.firstChild, 'bump');
      if (cell >= 0 && tileEl[cell]) restart(tileEl[cell], 'no');
    }

    // できあがり: 回った順に、家が1軒ずつはねる
    function celebrate(path) {
      path.forEach((c, i) => {
        const h = houseEl[c];
        if (!h) return;
        h.classList.remove('pop');
        h.style.setProperty('--d', i * 26 + 'ms');
        restart(h, 'hop');
      });
    }

    return { update, cellAt, pointOf, bump, celebrate, svg };
  }

  root.KairanBoard = { create, icon };
})(typeof globalThis !== 'undefined' ? globalThis : this);
