/*
 * 知らない町のバス停: the hand that draws. Everything is painted in daylight; evening and night are laid
 * over the finished sheet. `L` is a second sheet for what shines by itself after dark.
 */
(() => {
  'use strict';

  const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
  const mix = (a, b, t) => {
    const p = hex(a), q = hex(b);
    return '#' + p.map((v, i) => Math.round(v + (q[i] - v) * t).toString(16).padStart(2, '0')).join('');
  };
  const dark = (c, t = 0.2) => mix(c, '#1d2233', t);
  const light = (c, t = 0.2) => mix(c, '#fff6e2', t);
  const SANS = '"Hiragino Sans", "Hiragino Kaku Gothic ProN", "Yu Gothic", "Noto Sans JP", "Noto Sans CJK JP", sans-serif';

  /** @param c where it is painted @param L where its lamps are painted @param r its own luck */
  function kit(c, L, r) {
    const K = {
      c, L, r,
      n: (a, b) => a + r() * (b - a),
      i: (a, b) => a + Math.floor(r() * (b - a + 1)),
      pick: (list) => list[Math.floor(r() * list.length)],

      box(x, y, w, h, col) { c.fillStyle = col; c.fillRect(x, y, w, h); },
      poly(col, ...p) {
        c.fillStyle = col; c.beginPath();
        for (let i = 0; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]);
        c.closePath(); c.fill();
      },
      line(col, w, ...p) {
        c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.lineJoin = 'round';
        c.beginPath();
        for (let i = 0; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]);
        c.stroke();
      },
      dot(x, y, rx, ry, col) { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, rx, ry ?? rx, 0, 0, Math.PI * 2); c.fill(); },
      round(x, y, w, h, rad, col) { c.fillStyle = col; c.beginPath(); c.roundRect(x, y, w, h, rad); c.fill(); },
      text(s, x, y, size, col, opts = {}) {
        const { weight = 700, align = 'center', max, on = c, up = false } = opts;
        on.fillStyle = col; on.textAlign = align; on.textBaseline = 'alphabetic';
        let z = size;
        on.font = `${weight} ${z}px ${SANS}`;
        if (up) { [...s].forEach((ch, i) => on.fillText(ch, x, y + i * size * 1.06)); on.textAlign = 'left'; return; }
        if (max) while (on.measureText(s).width > max && z > 6) { z -= 0.5; on.font = `${weight} ${z}px ${SANS}`; }
        on.fillText(s, x, y); on.textAlign = 'left';
      },
      /** Rubbed-in marks that keep a large face from being one flat colour. */
      wear(x, y, w, h, col, count, len = 14) {
        c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.fillStyle = col; c.globalAlpha *= 0.09;
        for (let i = 0; i < count; i++) {
          const px = x + r() * w, py = y + r() * h * 0.7, q = 2 + r() * 7, m = len * (1 + r() * 2.4);
          c.beginPath(); c.moveTo(px, py); c.lineTo(px + q, py); c.lineTo(px + q * 0.8, py + m); c.lineTo(px + q * 0.35, py + m * 0.8); c.closePath(); c.fill();
        }
        c.restore();
      },
      /** Corrugated iron, boards, tiles: lines at a steady pace. */
      ribs(x, y, w, h, step, col, flat = false) {
        c.save(); c.globalAlpha *= 0.5; c.strokeStyle = col; c.lineWidth = 1.2; c.beginPath();
        if (flat) for (let q = y + step; q < y + h; q += step) { c.moveTo(x, q); c.lineTo(x + w, q); }
        else for (let q = x + step; q < x + w; q += step) { c.moveTo(q, y); c.lineTo(q, y + h); }
        c.stroke(); c.restore();
      },
      /** A window. `on`: 0 never lit, 1 in the evening, 2 all night. */
      win(x, y, w, h, on = 1, o = {}) {
        const { frame = '#e9e6dc', glass = '#7f9aa8', cols = 2, rows = 1, warm = '#ffd98a', cloth } = o;
        K.box(x - 2.5, y - 2.5, w + 5, h + 5, frame);
        K.box(x, y, w, h, glass);
        c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip();
        K.poly('rgba(255,255,255,0.26)', x + w * 0.1, y + h, x + w * 0.52, y, x + w * 0.76, y, x + w * 0.34, y + h);
        if (cloth) { K.box(x, y, w * 0.24, h, cloth); K.box(x + w * 0.8, y, w * 0.2, h, cloth); }
        c.restore();
        for (let i = 1; i < cols; i++) K.box(x + (w / cols) * i - 1.2, y, 2.4, h, frame);
        for (let i = 1; i < rows; i++) K.box(x, y + (h / rows) * i - 1.2, w, 2.4, frame);
        if (on) K.lamp(on, (g) => {
          g.fillStyle = warm; g.fillRect(x, y, w, h);
          if (cloth) { g.fillStyle = mix(warm, cloth, 0.55); g.fillRect(x, y, w * 0.24, h); g.fillRect(x + w * 0.8, y, w * 0.2, h); }
          g.fillStyle = 'rgba(60,40,30,0.75)';
          for (let i = 1; i < cols; i++) g.fillRect(x + (w / cols) * i - 1.2, y, 2.4, h);
          for (let i = 1; i < rows; i++) g.fillRect(x, y + (h / rows) * i - 1.2, w, 2.4);
        });
      },
      /** Something that shines: painted on the sheet of the evening (1) and of the whole night (2). */
      lamp(on, fn) {
        const m = c.getTransform();
        for (const g of on === 2 ? [L[0], L[1]] : [L[0]]) { g.save(); g.setTransform(m); fn(g); g.restore(); }
      },
      glow(x, y, rad, col, on = 2, a = 0.55) {
        K.lamp(on, (g) => {
          const q = g.createRadialGradient(x, y, 0, x, y, rad);
          for (let i = 0; i <= 8; i++) q.addColorStop(i / 8, col + Math.round(255 * Math.pow(1 - i / 8, 2.6)).toString(16).padStart(2, '0'));
          g.globalAlpha = a; g.fillStyle = q; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
        });
      },
      /** A roof seen from its long side. */
      roof(x, y, w, h, over, col, tiles = true) {
        const s = Math.min(h * 0.9, w * 0.2);
        K.poly(col, x - over, y, x + s - over * 0.4, y - h, x + w - s + over * 0.4, y - h, x + w + over, y);
        if (tiles) {
          c.save(); c.beginPath(); c.moveTo(x - over, y); c.lineTo(x + s - over * 0.4, y - h); c.lineTo(x + w - s + over * 0.4, y - h); c.lineTo(x + w + over, y); c.clip();
          c.strokeStyle = dark(col, 0.35); c.globalAlpha *= 0.55; c.lineWidth = 1.3;
          for (let q = y - h + 8; q < y; q += 8) { c.beginPath(); c.moveTo(x - over, q); c.lineTo(x + w + over, q); c.stroke(); }
          for (let q = x - over; q < x + w + over; q += 9) { c.beginPath(); c.moveTo(q + (x + w / 2 - q) * 0.12, y - h); c.lineTo(q, y); c.stroke(); }
          c.restore();
        }
        K.round(x + s - over * 0.4 - 3, y - h - 5, w - 2 * s + over * 0.8 + 6, 8, 3, dark(col, 0.28));
        K.box(x - over, y - 1, w + over * 2, 5, dark(col, 0.42));
      },
      /** A roof seen from its gable. */
      gable(x, y, w, h, over, col, wall) {
        K.poly(wall, x, y, x + w / 2, y - h, x + w, y);
        K.line(col, 11, x - over, y + 4, x + w / 2, y - h - 4, x + w + over, y + 4);
        K.line(light(col, 0.18), 3, x - over, y, x + w / 2, y - h - 8, x + w + over, y);
      },
    };
    return K;
  }

  globalThis.TEIRYUJO_KIT = { kit, mix, dark, light, SANS };
})();
