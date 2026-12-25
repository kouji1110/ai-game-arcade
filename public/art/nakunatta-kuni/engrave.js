/* 銅版の切手の線。絵は、まず白から黒までのこさ（tone）と、線の向き（dir）で描き、
   ここで、こさを線の太さに変える。暗い所は、もう1本ななめの線がまじわる。線は、形のふくらみにそって曲がる。 */
(() => {
  'use strict';
  const sheet = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

  /** 絵の道具。t はこさ、d は線の向き、l はくっきりした輪かく。fill(形, こさ0〜1, 向き) は、下になった輪かくを消す */
  class Plate {
    constructor(w, h, k) {
      this.w = w; this.h = h; this.k = k;
      this.tone = sheet(Math.ceil(w * k), Math.ceil(h * k));
      this.dir = sheet(this.tone.width, this.tone.height);
      this.t = this.tone.getContext('2d', { willReadFrequently: true });
      this.d = this.dir.getContext('2d', { willReadFrequently: true });
      this.edge = sheet(this.tone.width, this.tone.height); this.l = this.edge.getContext('2d', { willReadFrequently: true });
      this.all = [this.t, this.d, this.l];
      for (const c of this.all) { c.scale(k, k); c.lineJoin = c.lineCap = 'round'; }
      this.t.fillStyle = '#fff'; this.t.fillRect(0, 0, w, h);
      this.d.fillStyle = '#000'; this.d.fillRect(0, 0, w, h);
    }
    ink(v) { const g = Math.round(255 * (1 - Math.max(0, Math.min(1, v)))); return `rgb(${g},${g},${g})`; }
    way(a) { const g = Math.round(((((a % 180) + 180) % 180) / 180) * 255); return `rgb(${g},${g},${g})`; }
    /** 上から下、または左から右へ、こさが変わる */
    grad(x0, y0, x1, y1, ...stops) { const g = this.t.createLinearGradient(x0, y0, x1, y1); stops.forEach((v, i) => g.addColorStop(i / (stops.length - 1), this.ink(v))); return g; }
    ball(x, y, r, ...stops) { const g = this.t.createRadialGradient(x - r * 0.35, y - r * 0.35, r * 0.05, x, y, r); stops.forEach((v, i) => g.addColorStop(i / (stops.length - 1), this.ink(v))); return g; }
    fill(path, v, angle) {
      this.t.fillStyle = typeof v === 'number' ? this.ink(v) : v; this.t.fill(path);
      this.l.globalCompositeOperation = 'destination-out'; this.l.fillStyle = '#000'; this.l.fill(path); this.l.globalCompositeOperation = 'source-over';
      if (angle !== undefined) { this.d.fillStyle = this.way(angle); this.d.fill(path); }
    }
    line(path, width, v = 1) {
      const { t, l } = this;
      t.strokeStyle = this.ink(v); t.lineWidth = l.lineWidth = width; t.stroke(path);
      l.globalCompositeOperation = v < 0.3 ? 'destination-out' : 'source-over'; l.strokeStyle = '#000'; l.lineWidth = v < 0.3 ? width : width * (0.55 + 0.45 * v); l.stroke(path); l.globalCompositeOperation = 'source-over';
    }
    text(s, x, y, font, v = 1) { for (const c of [this.t, this.l]) { c.save(); c.fillStyle = c === this.t ? this.ink(v) : '#000'; if (c === this.l && v < 0.3) c.globalCompositeOperation = 'destination-out'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = font; c.fillText(s, x, y); c.restore(); } }
    /** 形の中だけに描く */
    inside(path, draw) { for (const c of this.all) { c.save(); c.clip(path); } draw(); for (const c of this.all) c.restore(); }
    at(x, y, s, turn, draw) { for (const c of this.all) { c.save(); c.translate(x, y); c.rotate(turn); c.scale(s, Math.abs(s)); } draw(); for (const c of this.all) c.restore(); }
    soft(path, v, blur) { this.t.save(); this.t.filter = `blur(${blur * this.k}px)`; this.t.fillStyle = this.ink(v); this.t.fill(path); this.t.restore(); }
  }

  /** なめらかに点をつなぐ。点の3つめが 1 なら、そこは角 */
  function through(points, closed = true) {
    const p = new Path2D(), n = points.length, at = (i) => (closed ? points[(i + n) % n] : points[Math.max(0, Math.min(n - 1, i))]);
    p.moveTo(points[0][0], points[0][1]);
    for (let i = 0; i < (closed ? n : n - 1); i++) {
      const a = at(i - 1), b = at(i), c = at(i + 1), e = at(i + 2), f = 1 / 6;
      const u = b[2] ? [0, 0] : [(c[0] - a[0]) * f, (c[1] - a[1]) * f], v = c[2] ? [0, 0] : [(e[0] - b[0]) * f, (e[1] - b[1]) * f];
      p.bezierCurveTo(b[0] + u[0], b[1] + u[1], c[0] - v[0], c[1] - v[1], c[0], c[1]);
    }
    if (closed) p.closePath();
    return p;
  }
  const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

  /** こさの絵を、1色の線にする */
  function engrave(plate, ink, pitch = 4) {
    const { tone, dir, t, d, k } = plate, W = tone.width, H = tone.height;
    const a = t.getImageData(0, 0, W, H).data, b = d.getImageData(0, 0, W, H).data;
    const small = sheet(Math.max(2, Math.round(W / k / 14)), Math.max(2, Math.round(H / k / 14))), sc = small.getContext('2d');
    sc.imageSmoothingQuality = 'high'; sc.drawImage(tone, 0, 0, small.width, small.height);
    const big = sheet(W, H), bc = big.getContext('2d', { willReadFrequently: true });
    bc.imageSmoothingQuality = 'high'; bc.drawImage(small, 0, 0, W, H);
    const s = bc.getImageData(0, 0, W, H).data, edge = plate.l.getImageData(0, 0, W, H).data;
    const out = new ImageData(W, H), o = out.data, [R, G, B] = rgb(ink), P = pitch * k, aa = 1.1 / P, bend = pitch * 3.4 * k;
    const COS = [], SIN = [];
    for (let i = 0; i < 256; i++) { const r = (i / 255) * Math.PI; COS.push(Math.cos(r)); SIN.push(Math.sin(r)); }
    for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i += 4) {
      const c = 1 - a[i] / 255;
      const e = edge[i + 3] / 255;
      if (c < 0.03 && !e) continue;
      const g = b[i], push = (s[i] / 255) * bend;
      let u = (y * COS[g] - x * SIN[g] + push) / P; u = Math.abs(u - Math.floor(u) - 0.5) * 2;
      const wide = Math.min(1.1, c * 1.02);
      let v = Math.max(e, c < 0.03 ? 0 : Math.min(1, (wide - u) / (2 * aa) + 0.5));
      if (c > 0.42) {
        let q = ((x + y) * 0.7071 + push * 0.6) / (P * 1.05); q = Math.abs(q - Math.floor(q) - 0.5) * 2;
        v = Math.max(v, Math.max(0, Math.min(1, ((c - 0.42) * 1.35 - q) / (2 * aa) + 0.5)));
      }
      o[i] = R; o[i + 1] = G; o[i + 2] = B; o[i + 3] = 255 * v;
    }
    const done = sheet(W, H);
    done.getContext('2d').putImageData(out, 0, 0);
    return done;
  }
  globalThis.HORI = { Plate, through, engrave, sheet };
})();
