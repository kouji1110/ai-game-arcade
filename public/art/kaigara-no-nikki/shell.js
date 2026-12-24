/**
 * The shell as a solid thing: a mesh from Raup's model, drawn by our own depth buffer and lit point by point.
 * No WebGL. All heavy work is a generator that yields often, so the page can breathe between slices.
 */
(() => {
  'use strict';
  const TAU = Math.PI * 2, P = 160; // points round the mouth
  const clamp = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
  const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };

  /** The outline of the mouth, smoothed and spaced evenly along its length. */
  function mouth(form, family) {
    const pts = family.outline, m = pts.length, fine = [];
    for (let i = 0; i < m; i++) {
      const p0 = pts[(i + m - 1) % m], p1 = pts[i], p2 = pts[(i + 1) % m], p3 = pts[(i + 2) % m];
      for (let k = 0; k < 24; k++) {
        const t = k / 24, t2 = t * t, t3 = t2 * t;
        const f = (j) => 0.5 * (2 * p1[j] + (p2[j] - p0[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t2 + (3 * p1[j] - p0[j] - 3 * p2[j] + p3[j]) * t3);
        fine.push([f(0) * form.wide, f(1) * form.tall]);
      }
    }
    fine.push(fine[0]);
    const len = [0];
    for (let i = 1; i < fine.length; i++) len.push(len[i - 1] + Math.hypot(fine[i][0] - fine[i - 1][0], fine[i][1] - fine[i - 1][1]));
    const total = len[len.length - 1], out = [];
    let cr = 0, cd = 0;
    for (let j = 0, i = 0; j <= P; j++) {
      const s = (j / P) * total;
      while (i < fine.length - 2 && len[i + 1] < s) i++;
      const t = (s - len[i]) / (len[i + 1] - len[i] || 1);
      const r = fine[i][0] + (fine[i + 1][0] - fine[i][0]) * t, d = fine[i][1] + (fine[i + 1][1] - fine[i][1]) * t;
      out.push([r, d]);
      if (j < P) { cr += r / P; cd += d / P; }
    }
    return { pts: out, cr, cd };
  }

  function model(shell) {
    const { form } = shell, m = mouth(form, shell.family);
    const total = form.whorls * TAU, lnW = Math.log(form.W);
    /**
     * A point of the shell. w: angle along the spiral (0 the first moment, total the full grown lip), j: round the
     * mouth (0…P), end: the angle of the lip now, shrink: 1 outside, less for the inner wall.
     */
    function point(w, j, end, shrink, out) {
      const k = Math.exp(((w - total) / TAU) * lnW), s = j / P;
      let [r, d] = m.pts[j];
      let grow = 1;
      const plain = shrink < 1; // the inner wall is smooth
      if (form.axial && !plain) { const c = Math.cos((w / TAU) * form.axialCount * TAU); grow += form.axial * (c > 0 ? c * c * c : c * 0.12) * smooth(0, 0.14, s) * (1 - smooth(0.86, 1, s)); }
      // where the next whorl will lie against it, a whorl is left smooth (nothing may poke into the mouth)
      const under = 1 - smooth(end - TAU * 1.15, end - TAU * 0.85, w);
      if (form.cord && !plain) grow += form.cord * Math.cos(s * form.cordCount * TAU) * smooth(0.05, 0.2, s) * (1 - smooth(0.8, 0.95, s)) * (1 - under * smooth(0.3, 0.44, s));
      if (form.wave && !plain) grow += form.wave * Math.sin(s * 9 * TAU + Math.sin(w * 3) * 2) * Math.sin(w * form.axialCount * 0.5);
      for (const c of shell.scar) {
        // the mended break: a ragged step across part of the whorl
        const cw = (c.row / shell.rows) * total, x = (w - cw) * 26 - Math.sin(j * 0.21) * 1.1 - Math.sin(j * 0.73) * 0.4;
        if (x > -4 && x < 4) { const col = s * shell.cols; grow -= 0.022 * Math.exp(-x * x) * smooth(c.lo - 8, c.lo + 8, col) * (1 - smooth(c.hi - 8, c.hi + 8, col)); }
      }
      // the lip flares a little where it is being built
      grow += 0.035 * smooth(end - 0.5, end, w);
      let ex = (r - m.cr) * grow + m.cr, ey = (d - m.cd) * grow + m.cd;
      if (form.spines && !plain) {
        let ds = s - form.spineAt;
        const turn = (w / TAU) * form.spineCount, u = turn - Math.floor(turn) - 0.5;
        const bai = shell.family.id === 'bai', many = bai ? [0, 0.17, 0.33] : [0];
        // seven and more thorns to a turn have to be slim, or they stand there like thumbs
        const thick = bai ? 0.052 : 0.036, broad = bai ? 0.19 : 0.125, high = bai ? 1 : 0.8;
        for (let q = 0; q < many.length; q++) {
          const a = (ds - many[q]) / thick, b = u / broad;
          const e = Math.exp(-(a * a) - b * b * (1 + 0.5 * a * a));
          if (e < 0.002) continue;
          const h = high * form.spines * (q ? 0.5 : 0.85) * e * Math.sqrt(e) * (1 - smooth(end - 0.25, end, w) * 0.3);
          const dx = r - m.cr, dy = d - m.cd, l = Math.hypot(dx, dy) || 1;
          ex += (dx / l) * h * 1.25; ey += (dy / l) * h * 0.9 - h * 0.25;
        }
      }
      if (shrink < 1) { ex = m.cr + (ex - m.cr) * shrink; ey = m.cd + (ey - m.cd) * shrink; }
      const rad = k * ex, y = -k * (form.T + ey), th = w - end + form.yaw;
      out[0] = rad * Math.cos(th); out[1] = y; out[2] = rad * Math.sin(th);
    }
    return { point, total, mouth: m };
  }

  /** How the shell lies before the camera: turned about its axis already, then leaned towards us and laid over. */
  function turner(form) {
    const cp = Math.cos(form.pitch), sp = Math.sin(form.pitch), cr = Math.cos(form.roll), sr = Math.sin(form.roll);
    return (p) => {
      const x = p[0], y = p[1] * cp - p[2] * sp, z = p[1] * sp + p[2] * cp;
      p[0] = x * cr - y * sr; p[1] = x * sr + y * cr; p[2] = z;
    };
  }

  /** Bounds on the screen plane of the shell at a given age (w of its lip). */
  function bounds(md, turn, end) {
    const b = [1e9, 1e9, -1e9, -1e9, 1e9], p = [0, 0, 0];
    for (let w = 0; ; w += w < end - TAU * 2 ? TAU / 24 : TAU / 90) {
      const v = Math.min(end, w);
      for (let j = 0; j < P; j += 4) {
        md.point(v, j, end, 1, p); turn(p);
        if (p[0] < b[0]) b[0] = p[0]; if (p[1] < b[1]) b[1] = p[1]; if (p[0] > b[2]) b[2] = p[0]; if (p[1] > b[3]) b[3] = p[1];
      }
      if (v >= end) break;
    }
    return b;
  }

  // ---------- meshes into the depth buffer ----------

  /** Rows of vertices along the spiral, each with position, normal, pattern row and column. */
  function* sheet(B, md, turn, cam, end, from, steps, shrink, mat, rows, J) {
    const n = steps + 1, m = P / J;
    let prev = null, here = null, next = null;
    const line = (i) => {
      const w = from + ((end - from) * i) / steps, out = new Float64Array((m + 1) * 3), p = [0, 0, 0];
      for (let q = 0; q <= m; q++) { md.point(w, q * J, end, shrink, p); turn(p); out[q * 3] = p[0] * cam.s + cam.x; out[q * 3 + 1] = cam.y - p[1] * cam.s; out[q * 3 + 2] = p[2] * cam.s; }
      return out;
    };
    const vertex = (i) => {
      const w = from + ((end - from) * i) / steps, out = new Float64Array((m + 1) * 8);
      const a = prev || here, b = next || here;
      for (let q = 0; q <= m; q++) {
        const l = ((q + m - 1) % m) * 3, r = ((q + 1) % m) * 3, o = q * 3;
        const ax = b[o] - a[o], ay = b[o + 1] - a[o + 1], az = b[o + 2] - a[o + 2];
        const bx = here[r] - here[l], by = here[r + 1] - here[l + 1], bz = here[r + 2] - here[l + 2];
        // screen y points down, so it is turned back for the normal
        let nx = -ay * bz + az * by, ny = az * bx - ax * bz, nz = -ax * by + ay * bx;
        const d = Math.hypot(nx, ny, nz) || 1;
        const k = mat === 1 ? -1 : 1;
        out.set([here[o], here[o + 1], here[o + 2], (k * nx) / d, (k * ny) / d, (k * nz) / d, (w / md.total) * rows, (q * J * 200) / P], q * 8);
      }
      return out;
    };
    here = line(0); next = line(1);
    let last = vertex(0), count = 0;
    for (let i = 1; i < n; i++) {
      prev = here; here = next; next = i < steps ? line(i + 1) : null;
      const now = vertex(i);
      for (let q = 0; q < m; q++) {
        tri(B, last, q * 8, now, q * 8, now, q * 8 + 8, mat);
        tri(B, last, q * 8, now, q * 8 + 8, last, q * 8 + 8, mat);
      }
      last = now;
      if (++count % 3 === 0) yield;
    }
  }

  /** The thick edge of the lip: a rounded band from the outer wall to the inner. */
  function* lip(B, md, turn, cam, end, inner, rows, J) {
    const m = P / J, K = 6, p = [0, 0, 0], o = [0, 0, 0], u = [0, 0, 0];
    const ring = [];
    for (let k = 0; k <= K; k++) ring.push(new Float64Array((m + 1) * 8));
    for (let q = 0; q <= m; q++) {
      const j = q * J;
      md.point(end, j, end, 1, o); turn(o); md.point(end, j, end, inner, u); turn(u);
      md.point(end - 0.02, j, end, 1, p); turn(p);
      let tx = o[0] - p[0], ty = o[1] - p[1], tz = o[2] - p[2];
      const tl = Math.hypot(tx, ty, tz) || 1; tx /= tl; ty /= tl; tz /= tl;
      let rx = o[0] - u[0], ry = o[1] - u[1], rz = o[2] - u[2];
      const w = Math.hypot(rx, ry, rz) || 1; rx /= w; ry /= w; rz /= w;
      for (let k = 0; k <= K; k++) {
        const a = (k / K) * Math.PI, c = Math.cos(a), s = Math.sin(a), h = w / 2;
        const x = (o[0] + u[0]) / 2 + rx * c * h + tx * s * h * 0.8, y = (o[1] + u[1]) / 2 + ry * c * h + ty * s * h * 0.8, z = (o[2] + u[2]) / 2 + rz * c * h + tz * s * h * 0.8;
        ring[k].set([x * cam.s + cam.x, cam.y - y * cam.s, z * cam.s, rx * c + tx * s, ry * c + ty * s, rz * c + tz * s, rows - 1, (j * 200) / P], q * 8);
      }
    }
    for (let k = 1; k <= K; k++) {
      for (let q = 0; q < m; q++) {
        tri(B, ring[k - 1], q * 8, ring[k], q * 8, ring[k], q * 8 + 8, 2);
        tri(B, ring[k - 1], q * 8, ring[k], q * 8 + 8, ring[k - 1], q * 8 + 8, 2);
      }
      yield;
    }
  }

  function tri(B, A, a, C, c, D, d, mat) {
    const x0 = A[a], y0 = A[a + 1], x1 = C[c], y1 = C[c + 1], x2 = D[d], y2 = D[d + 1];
    const area = (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0);
    if (!(area > 1e-9 || area < -1e-9)) return;
    const W = B.w, H = B.h;
    let lx = Math.ceil(Math.min(x0, x1, x2) - 0.5), hx = Math.floor(Math.max(x0, x1, x2) - 0.5);
    let ly = Math.ceil(Math.min(y0, y1, y2) - 0.5), hy = Math.floor(Math.max(y0, y1, y2) - 0.5);
    if (lx < 0) lx = 0; if (ly < 0) ly = 0; if (hx >= W) hx = W - 1; if (hy >= H) hy = H - 1;
    const inv = 1 / area;
    for (let y = ly; y <= hy; y++) {
      const py = y + 0.5;
      for (let x = lx; x <= hx; x++) {
        const px = x + 0.5;
        const g = ((px - x0) * (y2 - y0) - (x2 - x0) * (py - y0)) * inv;
        const h = ((x1 - x0) * (py - y0) - (px - x0) * (y1 - y0)) * inv;
        const f = 1 - g - h;
        if (f < -1e-6 || g < -1e-6 || h < -1e-6) continue;
        const z = f * A[a + 2] + g * C[c + 2] + h * D[d + 2], i = y * W + x;
        if (z <= B.z[i]) continue;
        B.z[i] = z; B.mat[i] = mat + 1;
        B.n[i * 3] = (f * A[a + 3] + g * C[c + 3] + h * D[d + 3]) * 32000;
        B.n[i * 3 + 1] = (f * A[a + 4] + g * C[c + 4] + h * D[d + 4]) * 32000;
        B.n[i * 3 + 2] = (f * A[a + 5] + g * C[c + 5] + h * D[d + 5]) * 32000;
        B.r[i] = f * A[a + 6] + g * C[c + 6] + h * D[d + 6];
        B.c[i] = f * A[a + 7] + g * C[c + 7] + h * D[d + 7];
      }
    }
  }

  /**
   * What is seen through the opening: one smooth hollow, pearly at the edge and darker farther in. The mouth lies in
   * one plane through the axis, so everything inside its outline is painted over, except the thick lip itself.
   */
  function* mouthOf(B, md, turn, cam, end, inner, shell) {
    const way = [-Math.sin(shell.form.yaw), 0, Math.cos(shell.form.yaw)]; turn(way);
    if (way[2] <= 0.02) return; // turned from us: there is nothing to look into
    const M = 80, ring = [], p = [0, 0, 0];
    let cx = 0, cy = 0, lx = 1e9, ly = 1e9, hx = -1e9, hy = -1e9;
    for (let q = 0; q < M; q++) {
      md.point(end, q * (P / M), end, inner + 0.012, p); turn(p);
      const x = p[0] * cam.s + cam.x, y = cam.y - p[1] * cam.s;
      ring.push([x, y]); cx += x / M; cy += y / M;
      lx = Math.min(lx, x); ly = Math.min(ly, y); hx = Math.max(hx, x); hy = Math.max(hy, y);
    }
    const size = Math.max(hx - lx, hy - ly) || 1;
    // from the axis of the shell out to the lip: the tube runs back behind the pillar, so it is dark on that side
    const axis = [0, 1, 0]; turn(axis);
    const al = Math.hypot(axis[0], axis[1]) || 1, ux = axis[0] / al, uy = -axis[1] / al, along = (cx - cam.x) * ux + (cy - cam.y) * uy;
    let ox = cx - cam.x - ux * along, oy = cy - cam.y - uy * along; const ol = Math.hypot(ox, oy) || 1; ox /= ol; oy /= ol;
    // how far a point is from the edge, worked out on a coarse grid
    const G = 48, step = size / G, far = new Float32Array((G + 2) * (G + 2));
    let most = 1e-6;
    for (let j = 0; j <= G + 1; j++) {
      for (let i = 0; i <= G + 1; i++) {
        const x = lx + i * step, y = ly + j * step;
        let best = 1e18, within = false;
        for (let a = 0, b = M - 1; a < M; b = a++) {
          const [ax, ay] = ring[a], [bx, by] = ring[b], dx = bx - ax, dy = by - ay;
          const t = clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)), ex = x - ax - dx * t, ey = y - ay - dy * t;
          best = Math.min(best, ex * ex + ey * ey);
          if (ay > y !== by > y && x < ax + (dx * (y - ay)) / dy) within = !within;
        }
        const d = within ? Math.sqrt(best) : 0;
        far[j * (G + 2) + i] = d; most = Math.max(most, d);
      }
      if (j % 6 === 5) yield;
    }
    const x0 = Math.max(0, Math.floor(lx)), x1 = Math.min(B.w - 1, Math.ceil(hx));
    for (let y = Math.max(0, Math.floor(ly)); y <= Math.min(B.h - 1, Math.ceil(hy)); y++) {
      const cuts = [];
      for (let a = 0, b = M - 1; a < M; b = a++) {
        const [ax, ay] = ring[a], [bx, by] = ring[b];
        if (ay > y + 0.5 !== by > y + 0.5) cuts.push(ax + ((bx - ax) * (y + 0.5 - ay)) / (by - ay));
      }
      cuts.sort((a, b) => a - b);
      for (let c = 0; c + 1 < cuts.length; c += 2) {
        for (let x = Math.max(x0, Math.ceil(cuts[c] - 0.5)); x <= Math.min(x1, Math.floor(cuts[c + 1] - 0.5)); x++) {
          const i = y * B.w + x;
          if (B.mat[i] === 3) continue; // the lip stays in front
          const u = Math.min(G + 0.999, (x - lx) / step), v = Math.min(G + 0.999, (y - ly) / step), a = u | 0, b = v | 0, f = u - a, g = v - b, o = b * (G + 2) + a;
          const d = ((far[o] * (1 - f) + far[o + 1] * f) * (1 - g) + (far[o + G + 2] * (1 - f) + far[o + G + 3] * f) * g) / most;
          const out = Math.max(-1, Math.min(1, ((x - cx) * ox + (y - cy) * oy) / most));
          B.mat[i] = 4; B.r[i] = shell.rows - 1; B.c[i] = clamp(smooth(0, 0.75 + 0.25 * out, d) * (0.52 - 0.42 * out));
          if (B.z[i] < -1e8) B.z[i] = 0;
          // which side of the hollow: up to the left (−1) lies under the lip's shadow, down to the right (1) faces the lamp
          B.n[i * 3] = Math.max(-1, Math.min(1, (((x - cx) * 0.6 + (y - cy) * 0.8) / size) * 3)) * 32000;
          B.n[i * 3 + 1] = ((((Math.atan2(y - cy, x - cx) / TAU + 1) % 1) * 200) | 0);
          // the pillar the whole shell is wound about stands on the inner side, a little twisted:
          // 0 at the edge of the mouth, 1 where it turns away from us, more than 1 in the hollow behind it
          const down = (((x - cx) * ux + (y - cy) * uy) / size) * 2, edge = -0.4 + 0.15 * Math.sin(down * 2.6 + 0.5);
          B.n[i * 3 + 2] = shell.family.id === 'hira' ? 32000 : clamp((out + 1.05) / (edge + 1.05) / 4) * 32000;
        }
      }
      if (y % 24 === 23) yield;
    }
  }

  const buffer = (w, h) => ({ w, h, z: new Float32Array(w * h).fill(-1e9), mat: new Uint8Array(w * h), n: new Int16Array(w * h * 3), r: new Float32Array(w * h), c: new Float32Array(w * h) });

  // ---------- light ----------

  const unit = (x, y, z) => { const d = Math.hypot(x, y, z); return [x / d, y / d, z / d]; };
  const KEY = unit(-0.55, 0.66, 0.52), FILL = unit(0.85, -0.05, 0.45);
  const HALF = unit(KEY[0], KEY[1], KEY[2] + 1);

  /**
   * One picture. view: { end (lip angle), cam: { s, x, y }, W, H (size of the picture) }, fine: supersampled with
   * cast shadow and occlusion. Returns (by return value of the generator) { data, ids } for the whole picture.
   */
  function* picture(shell, md, view, fine) {
    const turn = turner(shell.form);
    const W = view.W, H = view.H, S = fine ? view.S || 2 : 1, out = new Uint8ClampedArray(W * H * 4), ids = new Float32Array(W * H).fill(-1);
    const end = view.end, b = bounds(md, turn, end), k = view.cam.s;
    // the part of the picture the shell takes
    const bx = Math.max(0, Math.floor(view.cam.x + b[0] * k - 8)), by = Math.max(0, Math.floor(view.cam.y - b[3] * k - 8));
    const bw = Math.min(W - bx, Math.ceil((b[2] - b[0]) * k + 16)), bh = Math.min(H - by, Math.ceil((b[3] - b[1]) * k + 16));
    const B = buffer(bw * S, bh * S);
    const cam = { s: k * S, x: (view.cam.x - bx) * S, y: (view.cam.y - by) * S };
    const J = fine ? 1 : 2, per = fine ? 260 : 80, inner = 0.885;
    const turns = end / TAU;
    // older whorls are small on the sheet and need fewer steps
    for (let t = 0, from = end; t < turns; t++) {
      const to = from, f = Math.max(0, from - TAU);
      const px = Math.exp(-t * Math.log(shell.form.W)) * k;
      const rough = shell.form.spines || shell.form.axial ? 1 : 0.6;
      const steps = Math.max(36, Math.round(per * rough * Math.min(1, 0.2 + px / 200) * ((to - f) / TAU)));
      yield* sheet(B, md, turn, cam, end, f, steps, 1, 0, shell.rows, px < 40 ? J * 2 : J, to);
      from = f;
      if (from <= 0) break;
    }
    yield* lip(B, md, turn, cam, end, inner, shell.rows, J);
    yield* mouthOf(B, md, turn, cam, end, inner, shell);

    // the shadow the key light casts: the same points seen from the light
    const L = KEY, ux = unit(L[2], 0, -L[0]), uy = unit(L[1] * ux[2] - L[2] * ux[1], L[2] * ux[0] - L[0] * ux[2], L[0] * ux[1] - L[1] * ux[0]);
    const SM = fine ? 640 : 0, span = Math.max(b[2] - b[0], b[3] - b[1]) * k * S * 1.5;
    let shadow = null;
    const mid = [((b[0] + b[2]) / 2) * cam.s + cam.x, cam.y - ((b[1] + b[3]) / 2) * cam.s];
    if (SM) {
      shadow = new Float32Array(SM * SM).fill(-1e9);
      const sc = SM / span;
      for (let y = 0, i = 0; y < B.h; y++) {
        for (let x = 0; x < B.w; x++, i++) {
          if (!B.mat[i]) continue;
          const X = x - mid[0], Y = mid[1] - y, Z = B.z[i];
          const u = Math.round((X * ux[0] + Y * ux[1] + Z * ux[2]) * sc + SM / 2), v = Math.round((X * uy[0] + Y * uy[1] + Z * uy[2]) * sc + SM / 2);
          const d = X * L[0] + Y * L[1] + Z * L[2];
          for (let q = 0; q < 4; q++) { const a = u + (q & 1), c = v + (q >> 1); if (a >= 0 && c >= 0 && a < SM && c < SM && shadow[c * SM + a] < d) shadow[c * SM + a] = d; }
        }
        if (y % 80 === 79) yield;
      }
    }

    // ---------- the paper, and the shadow where it rests ----------
    const paper = shell.look.paper, G = 8;
    const gw = Math.ceil(W / G), gh = Math.ceil(H / G);
    let soft = new Float32Array(gw * gh), tight = new Float32Array(gw * gh);
    for (let y = 0; y < B.h; y += 3) for (let x = 0; x < B.w; x += 3) {
      const i = y * B.w + x;
      if (!B.mat[i]) continue;
      const X = bx + x / S, Y = by + y / S, height = view.cam.y - b[1] * k - Y; // above the lowest point
      // thrown down and to the right of the thing, farther the higher it is
      const u = Math.round((X + 30 + height * 0.16) / G), v = Math.round((Y + 34 + height * 0.04) / G);
      if (u >= 0 && v >= 0 && u < gw && v < gh) soft[v * gw + u] = 1;
      const u2 = Math.round((X + 8) / G), v2 = Math.round((Y + 11) / G);
      if (u2 >= 0 && v2 >= 0 && u2 < gw && v2 < gh) tight[v2 * gw + u2] = 1;
    }
    const blur = (a, r) => {
      for (let pass = 0; pass < 3; pass++) {
        const t = new Float32Array(a.length), o = new Float32Array(a.length);
        for (let y = 0; y < gh; y++) { let s = 0; for (let x = -r; x < gw + r; x++) { if (x + r < gw) s += a[y * gw + x + r]; if (x - r - 1 >= 0) s -= a[y * gw + x - r - 1]; if (x >= 0 && x < gw) t[y * gw + x] = s / (2 * r + 1); } }
        for (let x = 0; x < gw; x++) { let s = 0; for (let y = -r; y < gh + r; y++) { if (y + r < gh) s += t[(y + r) * gw + x]; if (y - r - 1 >= 0) s -= t[(y - r - 1) * gw + x]; if (y >= 0 && y < gh) o[y * gw + x] = s / (2 * r + 1); } }
        a = o;
      }
      return a;
    };
    soft = blur(soft, 4); yield; tight = blur(tight, 1); yield;
    const grain = window.KAI.random(shell.seed + 5);
    const noise = new Float32Array(4096); for (let i = 0; i < 4096; i++) noise[i] = grain() - 0.5;
    const at = (a, x, y) => {
      const u = Math.min(gw - 1.001, x / G), v = Math.min(gh - 1.001, y / G), i = u | 0, j = v | 0, f = u - i, g = v - j, o = j * gw + i;
      return (a[o] * (1 - f) + a[o + 1] * f) * (1 - g) + (a[o + gw] * (1 - f) + a[o + gw + 1] * f) * g;
    };
    for (let y = 0, o = 0; y < H; y++) {
      for (let x = 0; x < W; x++, o += 4) {
        const dx = (x - W * 0.3) / W, dy = (y - H * 0.18) / H;
        const lamp = 1.2 - 0.46 * Math.min(1.4, Math.sqrt(dx * dx + dy * dy));
        const shade = 1 - 0.34 * at(soft, x, y) - 0.34 * at(tight, x, y) * at(tight, x, y);
        const g = noise[(x * 7 + y * 131 + ((x * y) % 97)) & 4095] * 7 + noise[((x >> 2) * 13 + (y >> 2) * 251) & 4095] * 3;
        const d = noise[(x * 3 + y * 17) & 4095];
        out[o] = paper[0] * lamp * shade + g + d; out[o + 1] = paper[1] * lamp * shade + g + d; out[o + 2] = paper[2] * lamp * shade + g + d; out[o + 3] = 255;
      }
      if (y % 90 === 89) yield;
    }

    // ---------- every point of the shell ----------
    const { grid, rows, cols, look } = shell, base = look.base, tone = look.tone, pig = look.pigment;
    const newRow = new Float32Array(rows), line = new Float32Array(rows);
    {
      const r = window.KAI.random(shell.seed + 99);
      // fine lines of growth, and the deep ones of the winters
      let a = 0;
      for (let i = 0; i < rows; i++) { a = a * 0.55 + (r() - 0.5) * 0.9; line[i] = a; }
      for (const p of shell.seasons) {
        if (p.season === 3) { const deep = p.event === 'cold' ? 1 : 0.4; for (let i = p.row; i < p.end; i++) { const u = (i - p.row) / Math.max(1, p.end - p.row); line[i] += deep * Math.sin(u * Math.PI) * (i % 4 < 2 ? -1.1 : 0.2); } }
        if (p.event === 'hungry') for (let i = p.row; i < p.end; i++) newRow[i] = 1;
      }
    }
    const soft2 = new Float32Array(rows * cols), tmp = new Float32Array(rows * cols);
    for (let pass = 0; pass < 2; pass++) {
      const src = pass ? soft2 : grid;
      for (let y = 0; y < rows; y++) {
        for (let x = 0, o = y * cols; x < cols; x++) tmp[o + x] = (src[o + (x ? x - 1 : cols - 1)] + 2 * src[o + x] + src[o + (x < cols - 1 ? x + 1 : 0)]) / 4;
        if (y % 160 === 159) yield;
      }
      for (let y = 0; y < rows; y++) {
        const o = y * cols, up = y ? o - cols : o, down = y < rows - 1 ? o + cols : o;
        for (let x = 0; x < cols; x++) soft2[o + x] = (tmp[up + x] + 2 * tmp[o + x] + tmp[down + x]) / 4;
        if (y % 160 === 159) yield;
      }
    }
    const sample = (r, c) => {
      const i = Math.max(0, Math.min(rows - 1.001, r)), j = ((c % cols) + cols) % cols;
      const a = i | 0, b2 = j | 0, f = i - a, g = j - b2, q = (b2 + 1) % cols;
      return (soft2[a * cols + b2] * (1 - g) + soft2[a * cols + q] * g) * (1 - f) + (soft2[(a + 1) * cols + b2] * (1 - g) + soft2[(a + 1) * cols + q] * g) * f;
    };
    const Z = B.z, BW = B.w, BH = B.h, rad = 13 * S * Math.max(0.6, W / 1200);
    const AO = [];
    for (let i = 0; i < 12; i++) { const a = i * 2.39996, r = rad * (0.22 + (0.78 * (i + 1)) / 12) * (i % 3 === 0 ? 2.2 : 1); AO.push([Math.round(Math.cos(a) * r), Math.round(Math.sin(a) * r), r]); }
    const col = [0, 0, 0];
    function shade(i, x, y) {
      const mat = B.mat[i] - 1;
      if (mat === 3) {
        const rimness = 1 - B.c[i], side = B.n[i * 3] / 32000; // 1 at the rim, 0 farthest in
        const deep = smooth(0, 1, B.c[i]), lamp = Math.max(0, side), under = Math.max(0, -side);
        const shadow = 1 - under * 0.38 * smooth(0.45, 0.95, rimness) - deep * 0.1;
        const pearl = Math.sin(deep * 6 + side * 2.5);
        col[0] = (232 - 142 * deep + lamp * 16 + pearl * 3) * shadow; col[1] = (207 - 150 * deep + lamp * 17 + pearl * 6) * shadow; col[2] = (186 - 140 * deep + lamp * 20 + pearl * 11) * shadow;
        // the marks outside shine faintly through the thin edge
        const through = sample(rows - 8, B.n[i * 3 + 1]) * smooth(0.78, 0.98, rimness) * 0.3;
        col[0] += (look.pigment[0] - col[0]) * through; col[1] += (look.pigment[1] - col[1]) * through; col[2] += (look.pigment[2] - col[2]) * through;
        // the glaze: a curved gleam on the side that faces the lamp
        const g = B.c[i] - 0.34 + side * 0.04, gleam = (Math.exp(-g * g * 260) * 58 + Math.exp(-g * g * 25) * 16) * lamp;
        col[0] += gleam; col[1] += gleam; col[2] += gleam;
        const q = (B.n[i * 3 + 2] / 32000) * 4;
        // behind the pillar the tube winds away into the dark
        const gone = smooth(2.3, 1, q) * smooth(0.05, 0.3, B.c[i] + 0.12);
        if (q > 1) { const k = 1 - 0.42 * gone; col[0] *= k; col[1] *= k * 0.97; col[2] *= k * 0.97; }
        const on = 1 - smooth(0.93, 1.05, q);
        if (on > 0) {
          // round, lit from the left like everything else, with a wet gleam down its length
          const lit = 0.99 - 0.36 * smooth(0.35, 1, q) - 0.1 * smooth(0.4, 0, q), shine = Math.exp(-(q - 0.42) * (q - 0.42) * 70) * 20;
          const k = on * smooth(0.02, 0.12, B.c[i]);
          col[0] += (238 * lit + shine - col[0]) * k; col[1] += (212 * lit + shine - col[1]) * k; col[2] += (190 * lit + shine - col[2]) * k;
        }
        return col;
      }
      let nx = B.n[i * 3], ny = B.n[i * 3 + 1], nz = B.n[i * 3 + 2];
      const d = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1; nx /= d; ny /= d; nz /= d;
      // a wall seen from its other side is the inside of the shell
      let inside = mat === 1;
      if (nz < 0) { nx = -nx; ny = -ny; nz = -nz; if (mat === 0 && rows - B.r[i] < rows / shell.form.whorls / 4) inside = true; } // only at the lip: the back of a thorn is no hollow
      const row = B.r[i], cc = B.c[i];
      let R, G2, Bl, gloss = 0.5;
      // second colour in broad soft clouds, so the ground is never one flat tint
      const cloud = clamp(0.5 + 0.42 * Math.sin(row * 0.021 + Math.sin(cc * 0.05 + shell.seed) * 2) + 0.3 * Math.sin(cc * 0.094 + row * 0.006));
      R = base[0] + (tone[0] - base[0]) * cloud * 0.8; G2 = base[1] + (tone[1] - base[1]) * cloud * 0.8; Bl = base[2] + (tone[2] - base[2]) * cloud * 0.8;
      if (shell.under) {
        const a = Math.max(0, Math.min(rows - 1.001, row)) | 0, b = ((cc % cols) + cols) % cols | 0, f = Math.max(0, row - a), g = (((cc % cols) + cols) % cols) - b, q = (b + 1) % cols, U = shell.under;
        const v = smooth(0.2, 0.75, (U[a * cols + b] * (1 - g) + U[a * cols + q] * g) * (1 - f) + (U[(a + 1) * cols + b] * (1 - g) + U[(a + 1) * cols + q] * g) * f) * 0.9;
        R += (look.second[0] - R) * v; G2 += (look.second[1] - G2) * v; Bl += (look.second[2] - Bl) * v;
      }
      let p = smooth(0.13, 0.56, sample(row, cc));
      const speck = noise[((row * 2.3) | 0) * 61 + ((cc * 2.1) | 0) * 7 & 4095] || 0;
      p = clamp(p * (0.95 + speck * 0.16));
      R += (pig[0] - R) * p; G2 += (pig[1] - G2) * p; Bl += (pig[2] - Bl) * p;
      const ln = line[Math.max(0, Math.min(rows - 1, row | 0))] * (1 - (row % 1)) + line[Math.max(0, Math.min(rows - 1, (row | 0) + 1))] * (row % 1);
      const groove = 1 + ln * 0.055 + speck * 0.035;
      R *= groove; G2 *= groove; Bl *= groove;
      // the first whorls are worn pale
      const young = 1 - smooth(0, rows * 0.3, row);
      const worn = young * (shell.coat === 'dark' ? 0.22 : 0.45);
      R += (232 - R) * worn; G2 += (214 - G2) * worn; Bl += (196 - Bl) * worn;
      let deep = 1;
      if (inside) {
        // pearly and warm at the lip, falling into shade farther in
        const far = smooth(0, rows * 0.07, rows - row), tint = clamp(0.5 + nx * 0.7 + ny * 0.3);
        R = 244 - tint * 14 - far * 30; G2 = 212 - far * 76 + tint * 12; Bl = 190 - far * 90 + tint * 36;
        R += (pig[0] - R) * p * 0.09; G2 += (pig[1] - G2) * p * 0.09; Bl += (pig[2] - Bl) * p * 0.09;
        deep = 0.96 - far * 0.55; gloss = 0.55;
      } else if (mat === 2) {
        const t = 0.45;
        R += (250 - R) * t; G2 += (228 - G2) * t; Bl += (206 - Bl) * t; gloss = 0.8;
      }
      // hollows: how much stands in front of this point all round it
      let occ = 0;
      const z0 = Z[i];
      for (let q = fine ? 11 : 5; q >= 0; q--) {
        const a = x + AO[q][0], c = y + AO[q][1];
        if (a < 0 || c < 0 || a >= BW || c >= BH) continue;
        const dz = Z[c * BW + a] - z0;
        const r = AO[q][2];
        // a flat slope is not a hollow: take the surface's own lean away
        const lean = (nx * AO[q][0] - ny * AO[q][1]) / Math.max(0.25, nz);
        const over = (dz + lean) / r;
        if (over > 0.12 && dz < r * 7) occ += Math.min(1, over - 0.12);
      }
      const open = 1 - Math.min(0.66, (occ / (fine ? 12 : 6)) * 1.35);
      let lit = 1;
      if (shadow) {
        const X = x - mid[0], Y = mid[1] - y, sc = SM / span;
        const u = (X * ux[0] + Y * ux[1] + z0 * ux[2]) * sc + SM / 2, v = (X * uy[0] + Y * uy[1] + z0 * uy[2]) * sc + SM / 2;
        const dist = X * L[0] + Y * L[1] + z0 * L[2] + (span / SM) * (2.4 + 3 * (1 - clamp(nx * L[0] + ny * L[1] + nz * L[2])));
        let n = 0;
        for (let q = -1; q <= 1; q++) for (let w = -1; w <= 1; w++) {
          const a = (u + q * 2.6) | 0, c = (v + w * 2.6) | 0;
          if (a < 0 || c < 0 || a >= SM || c >= SM || shadow[c * SM + a] <= dist) n++;
        }
        lit = n / 9;
        if (inside) lit = 0.55 + 0.45 * lit;
      }
      const nl = nx * KEY[0] + ny * KEY[1] + nz * KEY[2];
      // a soft edge between light and dark
      const key = Math.pow(clamp((nl + 0.28) / 1.28), 1.5) * (0.22 + 0.78 * lit);
      const fill = clamp(nx * FILL[0] + ny * FILL[1] + nz * FILL[2]);
      const sky = 0.5 + 0.5 * ny, ground = 0.5 - 0.5 * ny;
      const rim = (1 - nz) * (1 - nz) * (1 - nz);
      const lr = (key * 1.02 + (sky * 0.3 + 0.12) * 0.96 + fill * 0.13 + (ground * paper[0]) / 620) * open * deep;
      const lg = (key * 0.97 + (sky * 0.3 + 0.12) * 0.98 + fill * 0.14 + (ground * paper[1]) / 620) * open * deep;
      const lb = (key * 0.91 + (sky * 0.3 + 0.12) * 1.06 + fill * 0.17 + (ground * paper[2]) / 620) * open * deep;
      // gloss: a window above and to the left, seen mirrored
      const rx = 2 * nz * nx, ry = 2 * nz * ny, rz = 2 * nz * nz - 1;
      const wx = rx * 0.77 + rz * 0.64, wy = ry;
      const window_ = smooth(0.17, 0.1, Math.abs(rx + 0.56)) * smooth(0.27, 0.17, Math.abs(ry - 0.54)) * (rz > 0 ? 1 : 0);
      let h = clamp(nx * HALF[0] + ny * HALF[1] + nz * HALF[2]);
      h *= h; h *= h; h *= h; const broad = h * h; const sharp = broad * broad * broad * broad;
      const spec = ((broad * 0.13 + sharp * 0.5 + window_ * 0.2) * (0.15 + 0.85 * lit) + smooth(0.1, 0.9, wy) * rim * 0.5 + (wx > 0.7 ? rim * 0.18 : 0)) * gloss * open * 255 * (1 - young * 0.5);
      col[0] = R * lr + spec + rim * paper[0] * 0.25; col[1] = G2 * lg + spec * 0.98 + rim * paper[1] * 0.25; col[2] = Bl * lb + spec * 0.95 + rim * paper[2] * 0.25;
      // the light parts roll off instead of burning out
      for (let q = 0; q < 3; q++) if (col[q] > 200) col[q] = 200 + 55 * (1 - Math.exp(-(col[q] - 200) / 60));
      return col;
    }
    for (let y = 0; y < bh; y++) {
      for (let x = 0; x < bw; x++) {
        let r = 0, g = 0, bl = 0, n = 0, id = -1;
        for (let sy = 0; sy < S; sy++) for (let sx = 0; sx < S; sx++) {
          const X = x * S + sx, Y = y * S + sy, i = Y * BW + X;
          if (!B.mat[i]) continue;
          const c = shade(i, X, Y); r += c[0]; g += c[1]; bl += c[2]; n++; id = B.r[i];
        }
        if (!n) continue;
        const o = ((y + by) * W + x + bx) * 4, rest = S * S - n;
        out[o] = (r + out[o] * rest) / (S * S); out[o + 1] = (g + out[o + 1] * rest) / (S * S); out[o + 2] = (bl + out[o + 2] * rest) / (S * S);
        ids[(y + by) * W + x + bx] = id;
      }
      if (y % (fine ? 3 : 16) === 0) yield;
    }
    if (fine && S === 1) {
      const was = out.slice();
      for (let y = Math.max(1, by); y < Math.min(H - 1, by + bh); y++) {
        for (let x = Math.max(1, bx); x < Math.min(W - 1, bx + bw); x++) {
          const i = y * W + x, on = ids[i] >= 0;
          if (on === ids[i - 1] >= 0 && on === ids[i + 1] >= 0 && on === ids[i - W] >= 0 && on === ids[i + W] >= 0) continue;
          for (let q = 0, o = i * 4; q < 3; q++, o++) out[o] = (was[o] * 4 + was[o - 4] + was[o + 4] + was[o - W * 4] + was[o + W * 4]) / 8;
        }
        if (y % 60 === 59) yield;
      }
    }
    return { data: out, ids, W, H };
  }

  window.SHELL = { model, turner, bounds, picture, TAU };
})();
