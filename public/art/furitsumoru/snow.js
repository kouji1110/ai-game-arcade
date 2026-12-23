// Snow that finds its own places. Given any drawing, every edge that looks up at the sky can hold snow:
// a wide top holds a deep cushion, a thin rail a thin line, a slope little, a place under cover almost none.
// Nothing here is drawn by hand for a certain thing, so a finger that sweeps it off finds the thing again.
(() => {
  'use strict';

  /** Tops of a drawing: [{ x: first column, y: [...], e: [...], cap: [...] }] in the pixels of the canvas. */
  function tops(canvas, rate = 1) {
    const w = canvas.width, h = canvas.height;
    const a = canvas.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, w, h).data;
    const open = []; // runs that still go on, each { x, y: [], e: [] }
    const done = [];
    let last = [];
    for (let x = 0; x < w; x++) {
      const here = [];
      let inside = false, bottom = -1;
      for (let y = 0; y < h; y++) {
        const on = a[(y * w + x) * 4 + 3] > 110;
        if (on && !inside) {
          const e = bottom < 0 ? 1 : Math.min(0.7, Math.max(0, (y - bottom - 10) / 110));
          if (e > 0.06) here.push([y, e]);
          inside = true;
        } else if (!on && inside) { inside = false; bottom = y; }
      }
      const next = [];
      for (const [y, e] of here) {
        const run = last.find((r) => !r.used && Math.abs(r.y[r.y.length - 1] - y) <= 7);
        if (run) { run.used = true; run.y.push(y); run.e.push(e); next.push(run); }
        else { const r = { x, y: [y], e: [e] }; open.push(r); next.push(r); }
      }
      for (const r of next) r.used = false;
      last = next;
    }
    for (const r of open) {
      const n = r.y.length;
      if (n < 3) continue;
      const cap = new Float32Array(n);
      for (let i = 0; i < n; i++) {
        const l = Math.max(0, i - 3), q = Math.min(n - 1, i + 3);
        const slope = Math.abs(r.y[q] - r.y[l]) / Math.max(1, q - l);
        const flat = slope < 0.35 ? 1 : slope < 1.5 ? 1 - (slope - 0.35) * 0.8 : 0.05;
        // what runs out of the picture goes on there
        const d = Math.min(r.x === 0 ? n : i, r.x + n === w ? n : n - 1 - i) + 1;
        cap[i] = 4.8 * Math.sqrt(Math.min(d, 62)) * flat * (0.4 + 0.6 * r.e[i]) * rate;
      }
      for (let pass = 0; pass < 6; pass++) for (let i = 1; i < n - 1; i++) cap[i] = (cap[i - 1] + 2 * cap[i] + cap[i + 1]) / 4;
      done.push({ x: r.x, y: r.y, e: r.e, cap, since: new Float32Array(n) });
    }
    return done;
  }

  /** How deep it lies when `fall` has come down in the open. */
  const depth = (run, i, fall) => { const t = Math.max(0, fall - run.since[i]) * run.e[i]; const c = run.cap[i]; return c < 0.3 ? 0 : c * (1 - Math.exp(-t / c)); };

  /** The upper side of a cushion: snow rounds off what it lies on, but never sinks into it. */
  function upper(r, fall) {
    const n = r.y.length, raw = new Float32Array(n), out = new Float32Array(n);
    for (let i = 0; i < n; i++) raw[i] = r.y[i] - depth(r, i, fall);
    const w = Math.min(9, Math.floor(n / 4));
    let sum = 0, count = 0;
    for (let i = 0; i < Math.min(n, w); i++) { sum += raw[i]; count++; }
    for (let i = 0; i < n; i++) {
      if (i + w < n) { sum += raw[i + w]; count++; }
      if (i - w - 1 >= 0) { sum -= raw[i - w - 1]; count--; }
      const k = Math.min(1, depth(r, i, fall) / 9);
      out[i] = Math.min(r.y[i], raw[i] + (sum / count - raw[i]) * k);
    }
    return out;
  }

  /** Adds the outline of all snow on one drawing to a path. */
  function trace(c, runs, dx, dy, k, fall, inset = 0) {
    for (const r of runs) {
      const n = r.y.length, up = upper(r, fall);
      const x0 = dx + r.x * k;
      c.moveTo(x0 - 1, dy + r.y[0] * k + 1.5);
      for (let i = 0; i < n; i += 2) c.lineTo(x0 + i * k, dy + up[i] * k + inset);
      c.lineTo(x0 + n * k + 1, dy + r.y[n - 1] * k + 1.5);
      for (let i = n - 1; i >= 0; i -= 3) c.lineTo(x0 + i * k, dy + r.y[i] * k + 2.5);
      c.closePath();
    }
  }

  /** Sweeps off what lies within `rad` of a point; returns how much came down, for the lumps that fall. */
  function sweep(runs, x, y, rad, fall) {
    let off = 0;
    for (const r of runs) {
      if (x + rad < r.x || x - rad > r.x + r.y.length) continue;
      for (let i = Math.max(0, Math.floor(x - rad - r.x)); i < Math.min(r.y.length, x + rad - r.x); i++) {
        const d = depth(r, i, fall);
        if (d > 1 && Math.hypot(r.x + i - x, r.y[i] - d / 2 - y) < rad) { off += d; r.since[i] = fall; }
      }
    }
    return off;
  }

  window.SNOW = { tops, depth, trace, sweep };
})();
