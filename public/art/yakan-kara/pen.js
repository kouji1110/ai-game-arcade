// 1本の線。L は折れ線、S はなめらかな線、O は輪。いつも、いま居る所からつづける（とばない）
(() => {
  'use strict';
  const rng = (a) => () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const STEP = 7;
  class Pen {
    constructor(x, y) { this.xs = [x]; this.ys = [y]; this.ox = 0; this.oy = 0; this.papers = []; }
    get x() { return this.xs[this.xs.length - 1] - this.ox; }
    get y() { return this.ys[this.ys.length - 1] - this.oy; }
    from(ox, oy = 0) { this.ox = ox; this.oy = oy; return this; }
    put(x, y) { this.xs.push(x + this.ox); this.ys.push(y + this.oy); }
    L(...v) {
      for (let i = 0; i < v.length; i += 2) {
        const x0 = this.x, y0 = this.y, n = Math.max(1, Math.round(Math.hypot(v[i] - x0, v[i + 1] - y0) / STEP));
        for (let k = 1; k <= n; k++) this.put(x0 + ((v[i] - x0) * k) / n, y0 + ((v[i + 1] - y0) * k) / n);
      }
      return this;
    }
    S(...v) {
      const p = [[this.x, this.y]]; for (let i = 0; i < v.length; i += 2) p.push([v[i], v[i + 1]]);
      for (let i = 0; i < p.length - 1; i++) {
        const b = p[i], c = p[i + 1], a = p[i - 1] ?? [2 * b[0] - c[0], 2 * b[1] - c[1]], d = p[i + 2] ?? [2 * c[0] - b[0], 2 * c[1] - b[1]];
        // 点のあいだの遠さをならす（近い点のそばで、ふくらまない）
        const l1 = Math.max(1, Math.hypot(b[0] - a[0], b[1] - a[1])) ** 0.5, l2 = Math.max(1, Math.hypot(c[0] - b[0], c[1] - b[1])) ** 0.5, l3 = Math.max(1, Math.hypot(d[0] - c[0], d[1] - c[1])) ** 0.5;
        const m = [0, 1].map((k) => (c[k] - b[k]) + l2 * ((b[k] - a[k]) / l1 - (c[k] - a[k]) / (l1 + l2)));
        const w = [0, 1].map((k) => (c[k] - b[k]) + l2 * ((d[k] - c[k]) / l3 - (d[k] - b[k]) / (l2 + l3)));
        const n = Math.max(2, Math.round((l2 * l2) / STEP));
        for (let q = 1; q <= n; q++) {
          const t = q / n, t2 = t * t, t3 = t2 * t, h = [0, 1].map((k) => (2 * t3 - 3 * t2 + 1) * b[k] + (t3 - 2 * t2 + t) * m[k] + (-2 * t3 + 3 * t2) * c[k] + (t3 - t2) * w[k]);
          this.put(h[0], h[1]);
        }
      }
      return this;
    }
    /** 輪を turns 周。いま居る所にいちばん近いふちから入り、turns が整数なら同じ所で終わる */
    O(cx, cy, r, turns = 1, ry = r) {
      const a = Math.atan2((this.y - cy) / ry, (this.x - cx) / r); this.L(cx + Math.cos(a) * r, cy + Math.sin(a) * ry);
      const n = Math.max(8, Math.round((Math.abs(turns) * 6.283 * Math.max(r, ry)) / STEP));
      for (let k = 1; k <= n; k++) { const b = a + (turns * 6.28319 * k) / n; this.put(cx + Math.cos(b) * r, cy + Math.sin(b) * ry); }
      return this;
    }
    /** 線のうしろにしく、切った紙。round なら角を丸める */
    paper(color, pts, round = false, late = 0) { this.papers.push({ color, round, late, pts: pts.map((v, i) => v + (i % 2 ? this.oy : this.ox)), from: this.xs.length }); return this; }
    get here() { return this.xs.length - 1; }
    /** 線でかこんだ所に紙をしく（a から b の点まで） */
    fill(color, a, b = this.here) { const pts = []; for (let i = a; i <= b; i += 2) pts.push(this.xs[i], this.ys[i]); this.papers.push({ color, pts, from: this.xs.length }); return this; }
    disc(color, cx, cy, r, late = 0) { this.papers.push({ color, disc: [cx + this.ox, cy + this.oy, r], late, from: this.xs.length }); return this; }
  }
  globalThis.HITOFUDE = { Pen, rng };
})();
