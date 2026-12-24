/**
 * The crystal as something seen: a height field made from what the sum recorded (when each cell froze, how much water it
 * holds, where the edge came slowly), lit from one side. Everything is done in small turns so that no frame waits.
 */
(() => {
  'use strict';
  const BINS = 600;
  const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
  const ramp = (a, b, v) => { const u = clamp((v - a) / (b - a)); return u * u * (3 - 2 * u); };

  /** Mean over the frozen neighbours, again and again: what is broad in a field of cells. */
  function soften(L, froze, src, times) {
    let a = Float32Array.from(src), b = new Float32Array(src.length);
    for (let t = 0; t < times; t++) {
      for (let i = 0, o = 0; i < L.n; i++, o += 6) {
        if (froze[i] < 0) continue;
        let v = a[i] * 2, c = 2;
        for (let k = 0; k < 6; k++) { const j = L.next[o + k]; if (froze[j] >= 0) { v += a[j]; c++; } }
        b[i] = v / c;
      }
      [a, b] = [b, a];
    }
    return a;
  }
  /** The fine part of a field, about -1…1. */
  function fine(L, froze, src, times) {
    const broad = soften(L, froze, src, times), out = new Float32Array(src.length);
    let sum = 0, c = 0;
    for (let i = 0; i < L.n; i++) if (froze[i] >= 0) { out[i] = src[i] - broad[i]; sum += out[i] * out[i]; c++; }
    const k = 1 / (2 * Math.sqrt(sum / Math.max(1, c)) + 1e-9);
    for (let i = 0; i < L.n; i++) out[i] = clamp(out[i] * k, -1, 1);
    return out;
  }

  function* box(src, tmp, W, H, r) {
    const d = 2 * r + 1;
    for (let y = 0; y < H; y++) {
      const o = y * W; let v = 0;
      for (let x = 0; x <= r; x++) v += src[o + x];
      for (let x = 0; x < W; x++) { tmp[o + x] = v / d; if (x + r + 1 < W) v += src[o + x + r + 1]; if (x >= r) v -= src[o + x - r]; }
      if (y % 40 === 39) yield;
    }
    const col = new Float32Array(W);
    for (let y = 0; y <= r; y++) for (let x = 0; x < W; x++) col[x] += tmp[y * W + x];
    for (let y = 0; y < H; y++) {
      const add = y + r + 1 < H ? (y + r + 1) * W : -1, sub = y >= r ? (y - r) * W : -1;
      for (let x = 0; x < W; x++) { src[y * W + x] = col[x] / d; if (add >= 0) col[x] += tmp[add + x]; if (sub >= 0) col[x] -= tmp[sub + x]; }
      if (y % 40 === 39) yield;
    }
  }

  /**
   * G: a finished crystal. W×H pixels, its middle at (W/2, H/2), `scale` pixels from cell to cell, two arms upright.
   * bg(x, y) is the colour behind. Returns pixels (RGBA), when each appeared (0…1) and the pixels sorted by that.
   */
  function* develop(G, L, W, H, scale, bg, seed, ringAt) {
    const R = G.R, froze = G.froze, when = G.when;
    const relief = new Float32Array(L.n);
    {
      const ridge = fine(L, froze, G.water, 14), grain = fine(L, froze, G.first, 5); yield;
      const slow = soften(L, froze, G.slow, 1), lines = fine(L, froze, slow, 8); yield;
      for (let i = 0; i < L.n; i++) if (froze[i] >= 0) relief[i] = 0.62 * Math.max(-0.35, ridge[i]) + 0.55 * Math.max(-0.5, lines[i]) + 0.08 * grain[i] + 0.16 * clamp(slow[i] / 2);
      // two passes of softening: the grain of the lattice is not the grain of ice
      relief.set(soften(L, froze, relief, 1));
      yield;
    }
    const span = 2 * R + 7, at = new Int32Array(span * span).fill(-1);
    for (let q = -R - 3; q <= R + 3; q++) for (let r = -R - 3; r <= R + 3; r++) { const i = L.index(q, r, -q - r); if (i >= 0) at[(r + R + 3) * span + q + R + 3] = i; }
    yield;

    const N = W * H, m = new Float32Array(N), tm = new Float32Array(N), h = new Float32Array(N), tmp = new Float32Array(N);
    const ROOT = Math.sqrt(3);
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const px = (y + 0.5 - H / 2) / scale, py = (x + 0.5 - W / 2) / scale, q = px - py / ROOT, r = (2 * py) / ROOT;
        let i = Math.floor(q), j = Math.floor(r), u = q - i, v = r - j, ax, ay, bx, by, cx, cy, wa, wb, wc;
        if (u + v < 1) { ax = i; ay = j; wa = 1 - u - v; bx = i + 1; by = j; wb = u; cx = i; cy = j + 1; wc = v; }
        else { ax = i + 1; ay = j + 1; wa = u + v - 1; bx = i; by = j + 1; wb = 1 - u; cx = i + 1; cy = j; wc = 1 - v; }
        if (Math.abs(ax) > R + 2 || Math.abs(ay) > R + 2 || Math.abs(bx) > R + 2 || Math.abs(cy) > R + 2) continue;
        const p = y * W + x;
        for (let k = 0; k < 3; k++) {
          const c = at[((k === 0 ? ay : k === 1 ? by : cy) + R + 3) * span + (k === 0 ? ax : k === 1 ? bx : cx) + R + 3], w = k === 0 ? wa : k === 1 ? wb : wc;
          if (c < 0 || froze[c] < 0) continue;
          m[p] += w; tm[p] += w * when[c]; h[p] += w * relief[c];
        }
      }
      if (y % 40 === 39) yield;
    }
    // soft edges instead of the corners of cells; when and how high go with the same softening
    const soft = Math.max(1, Math.round(scale * 0.5));
    for (const f of [m, tm, h]) { yield* box(f, tmp, W, H, soft); yield* box(f, tmp, W, H, 1); }
    const alpha = new Float32Array(N), time = new Float32Array(N).fill(2);
    for (let p = 0; p < N; p++) { if (m[p] > 0.02) { alpha[p] = ramp(0.3, 0.58, m[p]); time[p] = tm[p] / m[p]; h[p] /= m[p]; } if (p % 200000 === 199999) yield; }
    yield;
    // a rounded rim: how deep inside the ice a pixel lies
    const deep = Float32Array.from(alpha);
    yield* box(deep, tmp, W, H, 5); yield* box(deep, tmp, W, H, 4);
    // in the middle of a broad plate the surface is calm, and what shows there are the rings of the vapour passed through
    const wide = Float32Array.from(alpha);
    yield* box(wide, tmp, W, H, 14); yield* box(wide, tmp, W, H, 8);
    for (let p = 0; p < N; p++) {
      if (!alpha[p]) continue;
      const flat = ramp(0.6, 0.96, wide[p]), t = time[p] > 1 ? 1 : time[p], v = ringAt(t);
      h[p] = alpha[p] * (1.5 * ramp(0.42, 1, deep[p]) + h[p] * (1 - 0.42 * flat) + flat * 0.5 * v * v * v);
      if (p % 100000 === 0) yield;
    }
    yield;
    yield* box(h, tmp, W, H, 1);

    // what stands above its surroundings, for the crisp lines a lens finds
    const low = Float32Array.from(h);
    yield* box(low, tmp, W, H, 3); yield* box(low, tmp, W, H, 2);
    const rgba = new Uint8ClampedArray(N * 4), lx = -0.56, ly = -0.83;
    for (let y = 3; y < H - 3; y++) {
      for (let x = 3; x < W - 3; x++) {
        const p = y * W + x, a = alpha[p];
        if (a <= 0.004) continue;
        // gentler in the middle of a plate: clear ice, not hammered tin
        const soft = 1 - 0.36 * ramp(0.6, 0.96, wide[p]);
        const gx = soft * ((h[p + 2] - h[p - 2]) * 1.45 + (h[p + 1] - h[p - 1]) * 0.9), gy = soft * ((h[p + 2 * W] - h[p - 2 * W]) * 1.45 + (h[p + W] - h[p - W]) * 0.9);
        const len = Math.sqrt(1 + gx * gx + gy * gy), nx = -gx / len, ny = -gy / len;
        const facing = nx * lx + ny * ly, slope = Math.sqrt(nx * nx + ny * ny), thick = clamp(h[p] / 2);
        // clear ice: what is behind comes through, bent by the slope, so a tilted face shows another part of the night
        const b = bg(x, y), far = bg(x + nx * 700, y + ny * 700);
        const haze = 0.24 + 0.2 * thick * thick;
        let r = b[0] + (far[0] - b[0]) * 1.6, g = b[1] + (far[1] - b[1]) * 1.6, bl = b[2] + (far[2] - b[2]) * 1.6;
        r += (186 - r) * haze; g += (222 - g) * haze; bl += (246 - bl) * haze;
        const crest = clamp((h[p] - low[p]) * 5.5, -1, 1);
        if (crest > 0) { r += 62 * crest; g += 74 * crest; bl += 86 * crest; } else { r += 36 * crest; g += 38 * crest; bl += 34 * crest; }
        // only what turns well towards the lamp shines; what turns away goes dark, as a thin line round a glass
        if (facing > 0) {
          const k = Math.min(1, facing * 1.55) ** 1.75;
          r += (252 - r) * k; g += (253 - g) * k; bl += (255 - bl) * k;
        } else {
          const k = Math.min(0.6, (-facing * 1.05) ** 1.3);
          r += (b[0] * 0.42 - r) * k; g += (b[1] * 0.58 - g) * k; bl += (b[2] * 0.86 - bl) * k;
        }
        // a second, warm light from below right, and the glint of the lamp
        const back = Math.max(0, -(nx * 0.95 + ny * -0.3)) * Math.max(0, -facing * 0.4 + slope * 0.6);
        r += 100 * back; g += 54 * back; bl += 18 * back;
        const glint = Math.max(0, facing * 1.3 + 0.03) ** 9;
        r += 140 * glint; g += 140 * glint; bl += 140 * glint;
        const speck = (((Math.imul(p + seed, 2654435761) >>> 24) - 128) / 128) * 3.2;
        // the very edge: a fine dark line, and just inside it the light gathered by the curve
        const edge = ramp(0.16, 0.34, deep[p]) * (1 - ramp(0.34, 0.54, deep[p])), inner = ramp(0.5, 0.66, deep[p]) * (1 - ramp(0.66, 0.86, deep[p]));
        const shade = 1 - 0.42 * edge;
        r = r * shade + speck + 30 * inner; g = g * shade + speck + 36 * inner; bl = bl * shade + speck + 42 * inner;
        const solid = clamp(0.8 + slope * 0.5 + glint);
        const o = p * 4; rgba[o] = r; rgba[o + 1] = g; rgba[o + 2] = bl; rgba[o + 3] = 255 * a * solid;
      }
      if (y % 16 === 15) yield;
    }
    // all pixels in the order in which they froze
    const start = new Uint32Array(BINS + 1), bin = (t) => Math.min(BINS - 1, Math.floor(t * BINS));
    let count = 0;
    yield;
    for (let p = 0; p < N; p++) if (rgba[p * 4 + 3]) { start[bin(time[p]) + 1]++; count++; }
    yield;
    for (let i = 0; i < BINS; i++) start[i + 1] += start[i];
    const order = new Uint32Array(count), put = start.slice();
    for (let p = 0; p < N; p++) if (rgba[p * 4 + 3]) order[put[bin(time[p])]++] = p;
    return { rgba, time, order, start, bin, BINS, relief };
  }

  (typeof window !== 'undefined' ? window : globalThis).ICE = { develop };
})();
