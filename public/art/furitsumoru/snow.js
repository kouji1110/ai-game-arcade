// Snow that finds its own places. Given any drawing, every edge that looks up at the sky can hold snow:
// a wide top holds a deep cushion, a thin rail a thin line, a slope little, a place under cover almost none.
// Nothing here is drawn by hand for a certain thing, so a finger that sweeps it off finds the thing again.
(() => {
  'use strict';

  /**
   * Tops of a drawing: [{ x: first column, y: [...], e: [...], cap: [...] }] in the pixels of the canvas.
   * `rate` (a number, or one for every height) makes it lie thinner on what is narrow from front to back, like a rail;
   * `open` (0…1) says that what is drawn above is no roof, only farther away, like the next step of a stair: so much falls there.
   */
  function tops(canvas, rate = 1, open = 0) {
    const w = canvas.width, h = canvas.height;
    const a = canvas.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, w, h).data;
    // walked through row by row, as the picture lies in memory: where something begins, and where the last thing above it ended
    const inside = new Uint8Array(w), bottom = new Int32Array(w).fill(-1), starts = Array.from({ length: w }, () => []);
    for (let y = 0, p = 3; y < h; y++) for (let x = 0; x < w; x++, p += 4) {
      const on = a[p] > 110 ? 1 : 0;
      if (on === inside[x]) continue;
      inside[x] = on;
      if (on) { const e = bottom[x] < 0 ? 1 : open || Math.min(0.7, Math.max(0, (y - bottom[x] - 10) / 110)); if (e > 0.06) starts[x].push(y, e); } else bottom[x] = y;
    }
    const runs = []; // each { x, y: [], e: [] }
    let last = [];
    for (let x = 0; x < w; x++) {
      const here = starts[x], next = [];
      for (let i = 0, k = 0; i < here.length; i += 2) {
        const y = here[i];
        while (k < last.length && last[k].y[last[k].y.length - 1] < y - 7) k++;
        let run = last[k];
        if (run && run.y[run.y.length - 1] <= y + 7) k++; else { run = { x, y: [], e: [] }; runs.push(run); }
        run.y.push(y); run.e.push(here[i + 1]); next.push(run);
      }
      last = next;
    }
    const done = [];
    for (const r of runs) {
      const n = r.y.length;
      if (n < 3) continue;
      const cap = new Float32Array(n);
      let most = 0;
      for (let i = 0; i < n; i++) {
        const l = Math.max(0, i - 3), q = Math.min(n - 1, i + 3);
        const slope = Math.abs(r.y[q] - r.y[l]) / Math.max(1, q - l);
        const flat = slope < 0.35 ? 1 : slope < 1.5 ? 1 - (slope - 0.35) * 0.8 : 0.05;
        // what runs out of the picture goes on there
        const d = Math.min(r.x === 0 ? n : i, r.x + n === w ? n : n - 1 - i) + 1;
        cap[i] = 4.8 * Math.sqrt(Math.min(d, 62)) * flat * (0.4 + 0.6 * r.e[i]) * (typeof rate === 'number' ? rate : rate(r.y[i]));
        most = Math.max(most, cap[i]);
      }
      if (most < 0.4) continue;
      for (let pass = 0; pass < 6; pass++) for (let i = 1; i < n - 1; i++) cap[i] = (cap[i - 1] + 2 * cap[i] + cap[i + 1]) / 4;
      done.push({ x: r.x, y: r.y, e: r.e, cap, since: new Float32Array(n), deep: new Float32Array(n), up: new Float32Array(n) });
    }
    return done;
  }

  /** How deep it lies when `fall` has come down in the open. */
  const depth = (run, i, fall) => { const t = Math.max(0, fall - run.since[i]) * run.e[i]; const c = run.cap[i]; return c < 0.3 ? 0 : c * (1 - Math.exp(-t / c)); };

  /** The upper side of a cushion: snow rounds off what it lies on, but never sinks into it. */
  function upper(r, fall) {
    const n = r.y.length, { deep, up, y } = r;
    for (let i = 0; i < n; i++) deep[i] = depth(r, i, fall);
    const w = Math.min(9, Math.floor(n / 4));
    let sum = 0, count = 0;
    for (let i = 0; i < Math.min(n, w); i++) { sum += y[i] - deep[i]; count++; }
    for (let i = 0; i < n; i++) {
      if (i + w < n) { sum += y[i + w] - deep[i + w]; count++; }
      if (i - w - 1 >= 0) { sum -= y[i - w - 1] - deep[i - w - 1]; count--; }
      const raw = y[i] - deep[i], k = Math.min(1, deep[i] / 9);
      up[i] = Math.min(y[i], raw + (sum / count - raw) * k);
    }
    return up;
  }

  /** Adds the outline of all snow on one drawing to a path, and to `light` the part of it that lies in the light. */
  function trace(c, runs, dx, dy, fall, light = null, shade = 3.4) {
    for (const r of runs) {
      const n = r.y.length, up = upper(r, fall), x0 = dx + r.x;
      c.moveTo(x0 - 1, dy + r.y[0] + 1.5);
      for (let i = 0; i < n; i += 2) c.lineTo(x0 + i, dy + up[i]);
      c.lineTo(x0 + n + 1, dy + r.y[n - 1] + 1.5);
      for (let i = n - 1; i >= 0; i -= 3) c.lineTo(x0 + i, dy + r.y[i] + 2.5);
      c.closePath();
      if (!light) continue;
      let any = false;
      for (let i = 0; i < n; i += 2) if (any) light.lineTo(x0 + i, dy + up[i]); else { light.moveTo(x0 + i, dy + up[i]); any = true; }
      for (let i = n - 1; i >= 0; i -= 3) light.lineTo(x0 + i, dy + Math.max(up[i], r.y[i] + 2 - shade));
      light.closePath();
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
