/*
 * はじめの一手を見せる手（マウスの画面では矢印）と、そばの短い1行。このファイルは templates/hand.js の写し。
 * 直すときは templates/hand.js を直して、使っているゲームに写す（tests/first-hand.test.ts が同じかを見る）。
 *
 * ゲームの上に重ねるだけで、指はすりぬける。読み上げの1行は、ゲームの側の aria-live で言うこと。
 *   FirstHand.show({ at: () => 要素 または [{x, y}, …], text: '1行', side: 'up' })
 *     at が要素なら「押す」、点が2つ以上なら「なぞる」。side: 'down' なら、言葉は下へ。
 *     marker: 太さ なら、下の字が読める蛍光ペンの線でなぞる。
 *     label: () => ({x, y}) があれば、言葉のまん中をそこに置く
 *   FirstHand.hide()
 */
(function (root) {
  'use strict';
  const NS = 'http://www.w3.org/2000/svg';
  const is = (q) => !!root.matchMedia && root.matchMedia(q).matches;
  const touch = is('(pointer: coarse)');
  const still = is('(prefers-reduced-motion: reduce)');
  // 先が (0,0)。指と、マウスの矢印
  const HAND =
    'M-6.5 7a6.5 6.5 0 0 1 13 0v15a5.4 5.4 0 0 1 10.6 1a5.2 5.2 0 0 1 10 2.4a4.8 4.8 0 0 1 8.9 3.2V42c0 11-7.5 17.5-18.5 17.5H9c-8.5 0-13-4-17-10.5L-17.6 35c-3-5.4 3.4-9.8 7.3-5.6l3.8 4z';
  const ARROW = 'M0 0v33l8-7.5 5.5 13 6-2.6-5.5-12.7h11z';
  const TALL = touch ? 62 : 40;

  let box = null;
  let svg, edge, trail, ring, hand, label;
  let now = null;
  let raf = 0;
  let since = 0;

  function make() {
    box = document.createElement('div');
    box.setAttribute('aria-hidden', 'true');
    box.style.cssText = 'position:fixed;inset:0;z-index:15;pointer-events:none;overflow:hidden';
    svg = document.createElementNS(NS, 'svg');
    svg.style.cssText = 'position:absolute;inset:0;width:100%;height:100%';
    const add = (name, attrs) => {
      const e = document.createElementNS(NS, name);
      for (const k in attrs) e.setAttribute(k, attrs[k]);
      svg.appendChild(e);
      return e;
    };
    const line = { fill: 'none', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' };
    edge = add('polyline', { ...line, stroke: '#0f1014', 'stroke-width': 14 });
    trail = add('polyline', { ...line, stroke: '#ffe500', 'stroke-width': 8 });
    ring = add('circle', { fill: 'none', stroke: '#0f1014', 'stroke-width': 3 });
    hand = add('path', { d: touch ? HAND : ARROW, fill: '#ffffff', stroke: '#0f1014', 'stroke-width': 3, 'stroke-linejoin': 'round' });
    label = document.createElement('b');
    label.style.cssText =
      'position:absolute;left:0;top:0;padding:5px 12px 6px;border-radius:10px;background:#ffe500;color:#0f1014;font-weight:800;line-height:1.35;white-space:nowrap;--ph:0;' +
      "font-family:-apple-system,BlinkMacSystemFont,'Hiragino Sans','Hiragino Kaku Gothic ProN','Noto Sans JP','Yu Gothic UI',Meiryo,sans-serif";
    box.append(svg, label);
    document.body.appendChild(box);
  }

  function way(points) {
    edge.setAttribute('points', points);
    trail.setAttribute('points', points);
  }
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(Math.max(lo, hi), v));
  const ease = (k) => k * k * (3 - 2 * k);

  function draw(t) {
    raf = root.requestAnimationFrame(draw);
    if (!now) return;
    let at = null;
    try {
      at = now.at();
    } catch (e) {}
    const el = at && at.getBoundingClientRect ? at : null;
    if (!at || (el && !el.isConnected)) {
      box.style.visibility = 'hidden';
      return;
    }
    box.style.visibility = '';
    const s = (t - since) / 1000;
    const big = clamp(Math.min(root.innerWidth, root.innerHeight) / 420, 0.8, 1.45);
    let r; // 言葉をよける四角
    let x;
    let y;
    let show = 1;
    let low = false; // 画面の下のはしでは、上から指す
    if (el) {
      // 押す: 近づいて、トン
      r = el.getBoundingClientRect();
      const u = still ? 0.5 : (s / 1.5) % 1;
      const down = u > 0.42 && u < 0.62;
      const off = still ? 0 : u < 0.42 ? 13 * (1 - ease(u / 0.42)) : u < 0.62 ? 0 : 13 * ease((u - 0.62) / 0.38);
      x = r.left + r.width * (now.x === undefined ? 0.5 : now.x);
      y = r.top + r.height * (now.y === undefined ? 0.55 : now.y);
      ring.setAttribute('cx', x);
      ring.setAttribute('cy', y);
      ring.setAttribute('r', still ? 15 : 9 + 15 * clamp((u - 0.42) / 0.3, 0, 1));
      ring.setAttribute('opacity', still ? 0.6 : down || u >= 0.62 ? clamp(1 - (u - 0.42) / 0.3, 0, 1) : 0);
      way('');
      low = touch && y + TALL * big * 0.7 > root.innerHeight;
      x += off * 0.5;
      y += low ? -off : off;
    } else {
      // なぞる: 点から点へ。字の上をなぞるときは、下の字が読める太い線
      const p = at;
      edge.style.display = now.marker ? 'none' : '';
      trail.setAttribute('stroke-width', now.marker || 8);
      let len = 0;
      const upto = [0];
      for (let i = 1; i < p.length; i++) upto.push((len += Math.hypot(p[i].x - p[i - 1].x, p[i].y - p[i - 1].y)));
      const go = 0.45 + len / 260;
      const u = still ? 1 : clamp(((s % (go + 1.1)) - 0.35) / go, 0, 1);
      const rest = s % (go + 1.1);
      show = still ? 1 : clamp(rest / 0.2, 0, 1) * clamp((go + 1.1 - rest) / 0.25, 0, 1);
      const d = ease(u) * len;
      let i = 1;
      while (i < p.length - 1 && upto[i] < d) i++;
      const k = clamp((d - upto[i - 1]) / (upto[i] - upto[i - 1] || 1), 0, 1);
      x = p[i - 1].x + (p[i].x - p[i - 1].x) * k;
      y = p[i - 1].y + (p[i].y - p[i - 1].y) * k;
      way(p.slice(0, i).concat({ x, y }).map((q) => q.x + ',' + q.y).join(' '));
      ring.setAttribute('opacity', 0);
      const xs = p.map((q) => q.x);
      const ys = p.map((q) => q.y);
      const left = Math.min(...xs);
      r = { left, top: Math.min(...ys), width: Math.max(...xs) - left, bottom: Math.max(...ys) };
    }
    const turn = touch ? (low ? 171 : -9) : 0;
    hand.setAttribute('transform', 'translate(' + x + ' ' + y + ') rotate(' + turn + ') scale(' + big + ')');
    hand.setAttribute('opacity', show);
    edge.setAttribute('opacity', show);
    trail.setAttribute('opacity', now.marker ? show * 0.5 : show);
    // 言葉
    label.style.display = now.text ? '' : 'none';
    if (!now.text) return;
    label.style.fontSize = Math.round((now.size || 18) * clamp(big, 0.85, 1.4)) + 'px';
    const w = label.offsetWidth;
    const h = label.offsetHeight;
    const tall = TALL * big;
    let lx = r.left + r.width / 2 - w / 2;
    let ly = r.top - (low ? tall * 0.55 : 0) - h - 10;
    if (now.side === 'down' || ly < 6) ly = Math.max(r.bottom, (el ? r.top + r.height * 0.55 : at[at.length - 1].y) + tall) + 8;
    if (now.label) {
      const c = now.label();
      lx = c.x - w / 2;
      ly = c.y - h / 2;
    }
    label.style.transform = 'translate(' + Math.round(clamp(lx, 8, root.innerWidth - w - 8)) + 'px,' + Math.round(clamp(ly, 6, root.innerHeight - h - 6)) + 'px)';
  }

  root.FirstHand = {
    touch,
    show(o) {
      if (!box) make();
      const same = now && now.text === o.text && now.key === o.key;
      now = o;
      if (label.textContent !== (o.text || '')) label.textContent = o.text || '';
      box.style.display = '';
      if (!raf) box.style.visibility = 'hidden'; // 場所が決まるまで
      if (!same) since = root.performance.now();
      if (!raf) raf = root.requestAnimationFrame(draw);
    },
    hide() {
      now = null;
      if (box) box.style.display = 'none';
      if (raf) root.cancelAnimationFrame(raf);
      raf = 0;
    },
  };
})(window);
