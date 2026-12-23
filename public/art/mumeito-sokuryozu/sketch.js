/*
 * 無名島測量図: what the island looks like from any spot of its map, drawn like a page of the surveyors' sketchbook.
 * Nothing is invented for the view: every column of the drawing walks out over the same field of heights the
 * contours were taken from (1 px of the map is 6.25 m) and keeps what the ground in front does not hide.
 */
(() => {
  'use strict';
  const M = 6.25, FOV = 1.62, FAR = 9500;
  const INK = '#2f2a26', PAPER = [244, 238, 222];
  const HAND = '"Klee", "Klee One", "YuKyokasho Yoko", "Yu Kyokasho N-R", "Hiragino Mincho ProN", "Yu Mincho", "Noto Serif JP", "Noto Serif CJK JP", serif';
  const hash = (i, j, k = 0) => { let t = Math.imul(i * 374761393 + j * 668265263 + k * 1274126177, 1274126177); t = Math.imul(t ^ (t >>> 13), 1103515245); return ((t ^ (t >>> 16)) >>> 0) / 4294967296; };
  const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

  /**
   * @param land { height(x, y) in metres (below 0 = sea), noise(x, y), w, h, spots: [{x, y, m, top}], things: [{kind, x, y}], seed }
   */
  function sketcher(land) {
    // A little roughness the contour lines are too coarse for.
    const ground = (x, y) => { const h = land.height(x, y); return h <= 0 ? 0 : h + Math.min(1, h / 14) * (land.noise(x * 0.11 + 9, y * 0.11) * 7 + land.noise(x * 0.31, y * 0.31 + 5) * 3); };
    const wooded = (x, y, h) => h > 7 && h < land.top * 0.74 && land.noise(x * 0.021 + 31, y * 0.021 + 7) + (0.32 - h / land.top) * 0.5 > -0.02;

    /** @param eye map position @param dir radians, 0 = east, clockwise as on the map */
    function draw(c, box, eye, dir, fine = true) {
      const { x: X, y: Y, w, h } = box, step = fine ? 2 : 4, cols = Math.ceil(w / step) + 1, F = w / FOV; let horizon = Y + h * (box.horizon ?? 0.52), tallest = 0, lowest = 0;
      const base = ground(eye.x, eye.y), sea = land.height(eye.x, eye.y) <= 0, up = base + (sea ? 5 : 4.2);
      const ks = []; for (let s = 9; s < FAR; s *= fine ? 1.022 : 1.036) ks.push(s);
      const n = ks.length, high = new Float32Array(cols * n), seen = [];
      // ---- walk out ----
      for (let i = 0; i < cols; i++) {
        const a = dir + ((i * step) / w - 0.5) * FOV, ca = Math.cos(a) / M, sa = Math.sin(a) / M; let max = -9; const list = [];
        for (let k = 0; k < n; k++) {
          const s = ks[k], x = eye.x + ca * s, y = eye.y + sa * s, inside = x > 0 && y > 0 && x < land.w && y < land.h, g = inside ? ground(x, y) : 0, t = (g - up - (s * s) / 14600000) / s;
          if (t > max) { if (g > 0) list.push(k, t, max < -8 ? -9 : max, x, y); max = t; }
          high[i * n + k] = max;
        }
        seen.push(list); if (i % 4 === 0) tallest = Math.max(tallest, max);
        for (let v = 0; v < list.length; v += 5) if (ks[list[v]] > 230) { lowest += list[v + 1]; break; }
      }
      // Under a steep slope one looks up, from a summit down on what lies below.
      const down = (-lowest / cols) * F; if (down > Y + h - horizon) horizon = Math.max(Y + h * 0.24, Y + h * 0.94 - down);
      horizon = Math.max(horizon, Math.min(Y + h * 0.93, Y + tallest * F + h * 0.2));
      c.save(); c.beginPath(); c.rect(X, Y, w, h); c.clip();
      c.fillStyle = `rgb(${PAPER})`; c.fillRect(X, Y, w, h);
      const put = (t) => horizon - t * F;

      // ---- washes: thin colour, bluer the farther ----
      const q = 3, iw = Math.ceil(w / q), ih = Math.ceil(h / q), img = new ImageData(iw, ih), d = img.data;
      for (let px = 0; px < iw; px++) {
        const list = seen[Math.min(cols - 1, Math.round((px * q) / step))]; let v = 0;
        for (let py = ih - 1; py >= 0; py--) {
          const yy = Y + py * q, t = (horizon - yy) / F; while (v < list.length && list[v + 1] < t) v += 5;
          const o = (py * iw + px) * 4; let col = null, a = 0;
          if (v < list.length && list[v + 2] <= t + 0.0001) {
            // Between two steps of the walk: where exactly this point of the slope lies.
            const lo = list[v + 2], q2 = Math.min(1, Math.max(0, (t - lo) / Math.max(1e-6, list[v + 1] - lo))), back = list[v] > 0 && v > 0 && list[v - 5] === list[v] - 1 ? (1 - q2) * (ks[list[v]] - ks[list[v] - 1]) : 0, s = ks[list[v]] - back, x = eye.x + ((list[v + 3] - eye.x) * s) / ks[list[v]], y = eye.y + ((list[v + 4] - eye.y) * s) / ks[list[v]], g = ground(x, y), e = 5, gx = (ground(x + e, y) - ground(x - e, y)) / (2 * e * M), gy = (ground(x, y + e) - ground(x, y - e)) / (2 * e * M);
            const haze = 1 - Math.exp(-s / 2600), shade = Math.min(1, Math.max(0, 0.42 + (gx * Math.cos(dir + 2.3) + gy * Math.sin(dir + 2.3)) * 1.5)), wood = wooded(x, y, g);
            const near = g < 5 ? [214, 196, 152] : wood ? [122, 134, 92] : g > land.top * 0.72 ? [168, 152, 124] : [176, 168, 112], far = [136, 156, 172];
            col = near.map((p, i) => p + (far[i] - p) * haze); a = (0.34 + shade * 0.5) * (1 - haze * 0.42) * (0.94 + land.noise(x * 0.34 + 3, y * 0.34) * 0.2 + land.noise(x * 1.7, y * 1.7) * 0.12);
          } else if (yy > horizon) { const deep = (yy - horizon) / (Y + h - horizon); col = [126, 158, 170]; a = 0.24 + 0.24 * deep; }
          else { const lift = (horizon - yy) / h; col = [150, 178, 196]; a = 0.26 * smooth(0.02, 0.5, lift) * (0.6 + 0.4 * land.noise(px * 0.02 + land.seed, py * 0.03)); }
          a *= 0.93 + hash(px, py) * 0.1; for (let i = 0; i < 3; i++) d[o + i] = PAPER[i] + (col[i] - PAPER[i]) * a; d[o + 3] = 255;
        }
      }
      const wash = document.createElement('canvas'); wash.width = iw; wash.height = ih; wash.getContext('2d').putImageData(img, 0, 0); c.imageSmoothingEnabled = true; c.drawImage(wash, X, Y, iw * q, ih * q);

      const line = (x0, y0, x1, y1, wd, a = 1, col = INK) => { c.globalAlpha = a; c.strokeStyle = col; c.lineWidth = wd; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); c.globalAlpha = 1; };
      c.lineCap = 'round'; c.lineJoin = 'round';
      // ---- the sea: short level strokes, closer towards the horizon ----
      for (let i = 1; i < cols; i++) if (high[i * n + n - 1] < 0.0012) line(X + (i - 1) * step, horizon, X + i * step, horizon, 1, 0.6);
      for (let i = 0; i < (fine ? 260 : 90); i++) { const u = hash(i, 3, land.seed), t = Math.pow(u, 2.1), y = horizon + 3 + t * (Y + h - horizon), x = X + hash(i, 5, land.seed) * w, col = Math.min(cols - 1, Math.round((x - X) / step)), s = (up * F) / (y - horizon); if (s > FAR || !isSea(col, s)) continue; line(x, y, x + 8 + t * 60, y + (hash(i, 7) - 0.5) * 2, 0.7 + t * 0.9, 0.34 + t * 0.2); }
      function isSea(col, s) { const a = dir + ((col * step) / w - 0.5) * FOV, x = eye.x + (Math.cos(a) / M) * s, y = eye.y + (Math.sin(a) / M) * s; if (x > 0 && y > 0 && x < land.w && y < land.h && land.height(x, y) > 0) return false; const k = Math.min(n - 1, Math.max(0, Math.round(Math.log(s / 9) / Math.log(fine ? 1.022 : 1.036)))); return high[col * n + k] <= -up / s + 0.004; }

      // ---- pen: hatching down the slopes ----
      if (fine) for (let i = 1; i < cols; i += 2) {
        const list = seen[i];
        for (let v = 0; v < list.length; v += 5) {
          const s = ks[list[v]], x = list[v + 3], y = list[v + 4]; if (hash(i, list[v], 11) > 0.16 + 90 / (s + 260) * 0.35 || list[v + 1] - list[v + 2] < 0.0006) continue;
          const g = ground(x, y), e = 4, gx = (ground(x + e, y) - ground(x - e, y)) / (2 * e * M), gy = (ground(x, y + e) - ground(x, y - e)) / (2 * e * M), steep = Math.hypot(gx, gy); if (steep < 0.12 || g < 4) continue;
          const shade = 0.4 + (gx * Math.cos(dir + 2.3) + gy * Math.sin(dir + 2.3)) * 1.7; if (hash(i, list[v], 13) > shade * 1.25) continue;
          const len = s * 0.028 + 3, x2 = x - (gx / steep) * (len / M), y2 = y - (gy / steep) * (len / M), p = project(x2, y2, ground(x2, y2)), px = X + i * step, py = put(list[v + 1]); if (!p || Math.hypot(p[0] - px, p[1] - py) > 60) continue;
          line(px, py, px + (p[0] - px) * 0.9, py + (p[1] - py) * 0.9, 1.15 - smooth(300, 3500, s) * 0.55, 0.62 - smooth(300, 4500, s) * 0.36);
        }
      }
      function project(x, y, g) { const dx = (x - eye.x) * M, dy = (y - eye.y) * M, s = Math.hypot(dx, dy); let a = Math.atan2(dy, dx) - dir; a = Math.atan2(Math.sin(a), Math.cos(a)); if (Math.abs(a) > FOV * 0.56 || s < 6) return null; return [X + (a / FOV + 0.5) * w, put((g - up - (s * s) / 14600000) / s), s]; }
      const shown = (p, t) => { const i = Math.min(cols - 1, Math.max(0, Math.round((p[0] - X) / step))), k = Math.min(n - 1, Math.floor(Math.log((p[2] * 0.97) / 9) / Math.log(fine ? 1.022 : 1.036))); return k < 1 || high[i * n + k] <= t; };

      // ---- the edges: where near ground stops and something farther begins ----
      let last = [];
      for (let i = 0; i < cols; i++) {
        const list = seen[i], edges = [];
        for (let v = 0; v < list.length; v += 5) { const s = ks[list[v]], next = v + 5 < list.length ? ks[list[v + 5]] : Infinity; if (next / s > 1.16) edges.push([X + i * step, put(list[v + 1]), s]); }
        for (const e of edges) { let best = null, near = 1e9; for (const p of last) { const gap = Math.abs(p[1] - e[1]) * (fine ? 0.34 : 0.2) + Math.abs(Math.log(p[2] / e[2])) * 42; if (gap < near) { near = gap; best = p; } } if (best && near < 12) { const far = smooth(150, 5200, e[2]); line(best[0], best[1], e[0], e[1], 2.5 - far * 1.5, 0.95 - far * 0.35); } }
        last = edges;
      }

      // ---- trees, stones and grass: each stands on its own spot of the island ----
      const cell = 2.6, reach = fine ? 118 : 60, trees = [], ci = Math.floor(eye.x / cell), cj = Math.floor(eye.y / cell), rr = Math.ceil(reach / cell);
      for (let i = ci - rr; i <= ci + rr; i++) for (let j = cj - rr; j <= cj + rr; j++) {
        const x = (i + hash(i, j, 1)) * cell, y = (j + hash(i, j, 2)) * cell, dx = x - eye.x, dy = y - eye.y; if (dx * Math.cos(dir) + dy * Math.sin(dir) < 0.6 || dx * dx + dy * dy > reach * reach) continue;
        const g = ground(x, y); if (g <= 1) continue; const wood = wooded(x, y, g), dist = Math.hypot(dx, dy) * M; if (wood ? hash(i, j, 3) > (dist < 60 ? 0.24 : 0.66) : hash(i, j, 3) > 0.16 || dist > 330) continue;
        const p = project(x, y, g); if (!p) continue; const tall = wood ? 6 + hash(i, j, 4) * 7 : 0.8 + hash(i, j, 4) * 1.6; if (!shown(p, (g + tall * 0.6 - up) / p[2])) continue; trees.push([p, (tall / p[2]) * F, wood, hash(i, j, 5), g]);
      }
      // Grass and pebbles at one's feet, on a finer net.
      if (fine) for (const [net, out] of [[0.42, 9], [1.25, 30]]) { const r2 = Math.ceil(out / net), bi = Math.floor(eye.x / net), bj = Math.floor(eye.y / net); for (let i = bi - r2; i <= bi + r2; i++) for (let j = bj - r2; j <= bj + r2; j++) {
        if (hash(i, j, 21) > 0.4) continue; const x = (i + hash(i, j, 22)) * net, y = (j + hash(i, j, 23)) * net, dx = x - eye.x, dy = y - eye.y; if (dx * Math.cos(dir) + dy * Math.sin(dir) < 0.35 || dx * dx + dy * dy > out * out || (net > 1 && dx * dx + dy * dy < 70)) continue;
        const g = ground(x, y); if (g <= 0.5) continue; const p = project(x, y, g); if (!p || !shown(p, (g + 0.5 - up) / p[2])) continue; trees.push([p, ((g < 6 ? 0.34 : 0.5 + hash(i, j, 24) * 0.5) / p[2]) * F, false, hash(i, j, 25), g]);
      } }
      trees.sort((a, b) => b[0][2] - a[0][2]);
      for (const [p, size, wood, q2, g] of trees) wood ? tree(p, Math.min(size, h * 0.8), q2) : g < 6 ? stone(p, Math.min(size * 0.7, 46), q2) : tuft(p, Math.min(size, 60), q2);
      function tree([x, y, s], z, r) {
        const far = smooth(80, 700, s), col = `rgb(${[96, 110, 74].map((v, i) => Math.round(v + ([140, 158, 164][i] - v) * far * 0.8))})`, a = 0.92 - far * 0.35, wd = Math.max(0.6, 1.7 - far * 1.1);
        if (z < 5) { c.globalAlpha = 0.7; c.fillStyle = col; c.beginPath(); c.ellipse(x, y - z * 0.5, z * 0.42, z * 0.55, 0, 0, 7); c.fill(); c.globalAlpha = 1; line(x - z * 0.4, y, x + z * 0.3, y, 0.6, 0.4); return; }
        const pine = r < 0.45, lean = (r - 0.5) * z * 0.18; c.globalAlpha = 0.8; c.fillStyle = col;
        if (pine) { c.beginPath(); c.moveTo(x + lean, y - z); c.lineTo(x + z * 0.26, y - z * 0.16); c.lineTo(x - z * 0.26, y - z * 0.16); c.fill(); c.globalAlpha = 1; line(x, y, x + lean, y - z, wd, a); const m = z > 40 ? 9 : z > 16 ? 6 : 3; for (let i = 1; i <= m; i++) { const t = i / (m + 0.6), hw = z * 0.29 * t, yy = y - z + z * 0.86 * t, cx = x + lean * (1 - t); line(cx, yy - hw * 0.34, cx - hw, yy + hw * 0.1, wd, a); line(cx, yy - hw * 0.34, cx + hw, yy + hw * 0.16, wd * 1.2, a); } }
        else { const blobs = [[0, 0.7, 0.3], [-0.2, 0.56, 0.22], [0.21, 0.58, 0.23], [0.02, 0.48, 0.24]]; for (const [bx, by, br] of blobs) { c.beginPath(); c.ellipse(x + lean + bx * z, y - by * z, br * z, br * z * 0.82, 0, 0, 7); c.fill(); } c.globalAlpha = 1; line(x, y, x + lean * 0.6, y - z * 0.46, wd * 1.3, a); if (z > 22) line(x + lean * 0.3, y - z * 0.26, x + z * 0.16, y - z * 0.5, wd, a); c.strokeStyle = INK; c.lineWidth = wd; c.globalAlpha = a; for (const [bx, by, br] of blobs.slice(0, 3)) for (let i = 0; i < (z > 26 ? 5 : 3); i++) { const an = -2.9 + i * (z > 26 ? 0.62 : 1.1) + r, rx = br * z; c.beginPath(); c.arc(x + lean + bx * z + Math.cos(an) * rx * 0.8, y - by * z + Math.sin(an) * rx * 0.66, rx * 0.3, an - 1.5, an + 1.3); c.stroke(); } c.globalAlpha = 1; }
      }
      function tuft([x, y], z, r) { for (let i = -2; i <= 2; i++) line(x + i * z * 0.08, y, x + i * z * 0.26 + (r - 0.5) * z * 0.2, y - z * (0.9 - Math.abs(i) * 0.16), Math.min(1.5, 0.6 + z * 0.03), 0.72, '#4d4a34'); }
      function stone([x, y], z, r) { c.fillStyle = 'rgba(236,228,208,0.9)'; c.beginPath(); c.ellipse(x, y - z * 0.2, z * 0.5, z * 0.3, r - 0.5, 0, 7); c.fill(); c.strokeStyle = INK; c.lineWidth = Math.min(1.5, 0.5 + z * 0.04); c.globalAlpha = 0.75; c.stroke(); c.globalAlpha = 1; if (z > 9) for (let i = 0; i < 3; i++) line(x + z * (0.06 + i * 0.11), y - z * 0.06, x + z * (0.16 + i * 0.11), y - z * 0.24, 0.8, 0.6); }

      // ---- what the surveyors put there, and the heights they wrote on the map ----
      const marks = [];
      for (const t of land.things) { const g = t.kind === 'boat' ? 0 : ground(t.x, t.y), p = project(t.x, t.y, g); if (!p || !shown(p, (g + 7 - up) / p[2])) continue; thing(t.kind, p, Math.max(p[2] > 1500 ? 9 : 14, ({ tower: 9, tent: 2.6, pine: 13, boat: 7 }[t.kind] / p[2]) * F)); }
      for (const o of land.spots) { const p = project(o.x, o.y, ground(o.x, o.y)); if (p && p[2] > 160 && shown(p, (ground(o.x, o.y) + 8 - up) / p[2])) marks.push([p, `${o.m}`, o.top]); }
      /** The nearest thing of all, at the edge of the page: a bough of the pine, the flap of the tent, a leg of the tower. */
      function beside(by) {
        const k = h / 340; c.strokeStyle = INK;
        if (by === 'pine') { c.lineWidth = 9 * k; c.beginPath(); c.moveTo(X - 6, Y + 34 * k); c.quadraticCurveTo(X + 130 * k, Y + 40 * k, X + 250 * k, Y + 92 * k); c.stroke(); c.lineWidth = 4 * k; c.beginPath(); c.moveTo(X + 120 * k, Y + 44 * k); c.quadraticCurveTo(X + 190 * k, Y + 26 * k, X + 262 * k, Y + 34 * k); c.stroke();
          for (const [bx, by2] of [[60, 48], [128, 62], [196, 84], [254, 100], [212, 36], [268, 42]]) { c.fillStyle = 'rgba(84,100,66,0.85)'; c.beginPath(); c.ellipse(X + bx * k, Y + by2 * k, 46 * k, 17 * k, 0.12, 0, 7); c.fill(); for (let i = 0; i < 17; i++) { const a = -3.3 + i * 0.22; line(X + (bx + (i - 8) * 3.6) * k, Y + (by2 + 3) * k, X + (bx + (i - 8) * 5 + Math.cos(a) * 6) * k, Y + (by2 - 17 + Math.abs(i - 8)) * k, 1.4 * k, 0.9); } } }
        if (by === 'tent') { c.fillStyle = '#e9dcb8'; c.lineWidth = 2.6 * k; c.beginPath(); c.moveTo(X + w - 210 * k, Y - 8); c.quadraticCurveTo(X + w - 120 * k, Y + 150 * k, X + w - 96 * k, Y + h + 8); c.lineTo(X + w + 8, Y + h + 8); c.lineTo(X + w + 8, Y - 8); c.closePath(); c.fill(); c.stroke(); line(X + w - 150 * k, Y - 4, X + w - 60 * k, Y + h, 1.5 * k, 0.6); line(X + w - 90 * k, Y - 4, X + w - 26 * k, Y + h, 1.5 * k, 0.5); line(X + w - 210 * k, Y - 4, X + w - 330 * k, Y + h, 2.2 * k, 0.85); }
        if (by === 'tower') { for (const [x0, x1] of [[96, 24], [w / k - 96, w / k - 24]]) { c.fillStyle = '#a98a62'; c.lineWidth = 2.2 * k; c.beginPath(); c.moveTo(X + x0 * k, Y - 6); c.lineTo(X + (x0 + 19) * k, Y - 6); c.lineTo(X + (x1 + 22) * k, Y + h + 6); c.lineTo(X + x1 * k, Y + h + 6); c.closePath(); c.fill(); c.stroke(); } c.fillStyle = '#a98a62'; c.beginPath(); c.rect(X - 6, Y + 20 * k, w + 12, 13 * k); c.fill(); c.stroke(); }
      }
      function thing(kind, [x, y], z) {
        z = Math.min(z, h * 0.62); const wd = Math.min(2.4, 0.9 + z * 0.014);
        if (kind === 'tower') { for (const k of [-0.3, 0.3]) line(x + k * z, y, x, y - z, wd); line(x + 0.05 * z, y - z * 0.02, x, y - z, wd * 0.8); line(x - 0.17 * z, y - z * 0.44, x + 0.17 * z, y - z * 0.44, wd); line(x, y - z, x, y - z * 1.42, wd); c.fillStyle = '#b8402f'; c.beginPath(); c.moveTo(x, y - z * 1.42); c.lineTo(x + z * 0.36, y - z * 1.31); c.lineTo(x, y - z * 1.2); c.fill(); }
        else if (kind === 'tent') { c.fillStyle = '#efe3c2'; c.strokeStyle = INK; c.lineWidth = wd; c.beginPath(); c.moveTo(x - z * 0.9, y); c.lineTo(x - z * 0.2, y - z); c.lineTo(x + z * 0.7, y - z * 0.94); c.lineTo(x + z * 1.1, y); c.closePath(); c.fill(); c.stroke(); line(x - z * 0.2, y - z, x + z * 0.24, y, wd); c.fillStyle = 'rgba(47,42,38,0.6)'; c.beginPath(); c.moveTo(x - z * 0.2, y - z); c.lineTo(x - z * 0.34, y); c.lineTo(x + z * 0.05, y); c.fill(); for (let i = 0; i < 5; i++) { c.globalAlpha = 0.4 - i * 0.06; c.strokeStyle = INK; c.lineWidth = 1; c.beginPath(); c.arc(x + z * (1.5 + i * 0.16), y - z * (0.7 + i * 0.5), z * (0.14 + i * 0.07), 0.6, 4.6); c.stroke(); c.globalAlpha = 1; } }
        else if (kind === 'pine') { c.strokeStyle = INK; c.lineWidth = wd * 1.7; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + z * 0.16, y - z * 0.4, x + z * 0.04, y - z * 0.66); c.stroke(); for (const [bx, by, br] of [[0.3, 0.62, 0.28], [-0.2, 0.74, 0.27], [0.12, 0.92, 0.3]]) { c.fillStyle = 'rgba(82,98,66,0.9)'; c.beginPath(); c.ellipse(x + bx * z, y - by * z, br * z, br * z * 0.36, 0, 0, 7); c.fill(); c.lineWidth = wd; c.stroke(); } }
        else { c.fillStyle = '#7d5c42'; c.strokeStyle = INK; c.lineWidth = wd; c.beginPath(); c.moveTo(x - z * 0.7, y - z * 0.16); c.lineTo(x + z * 0.8, y - z * 0.2); c.lineTo(x + z * 0.52, y + z * 0.04); c.lineTo(x - z * 0.52, y + z * 0.04); c.closePath(); c.fill(); c.stroke(); line(x, y - z * 0.16, x, y - z * 1.2, wd); c.fillStyle = '#efe6cf'; c.beginPath(); c.moveTo(x + z * 0.05, y - z * 1.15); c.quadraticCurveTo(x + z * 0.66, y - z * 0.6, x + z * 0.6, y - z * 0.28); c.lineTo(x + z * 0.05, y - z * 0.26); c.closePath(); c.fill(); c.stroke(); }
      }
      const size = box.text; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; const taken = [], names = [];
      marks.sort((a, b) => b[2] - a[2]).forEach(([p, s, top]) => { const y = Math.max(Y + size + 40, p[1] - (top ? Math.max(20, (13 / p[2]) * F) : 8)); if (p[0] < X + 50 || p[0] > X + w - 50 || taken.some((q3) => Math.abs(q3 - p[0]) < size * 3)) return; taken.push(p[0]); names.push(s); const tx = box.keep && y - 30 < Y + 170 ? Math.min(p[0], X + w - box.keep) : p[0]; line(p[0], y, tx, y - 22, 1.2, 0.8); /* keep: room for a button at the top right */ c.font = `600 ${size}px ${HAND}`; c.lineWidth = 5; c.strokeStyle = 'rgba(244,238,222,0.8)'; c.strokeText(s, tx, y - 30); c.fillStyle = INK; c.fillText(s, tx, y - 30); });

      // ---- birds, the bow of the boat ----
      for (let i = 0; i < 5; i++) { const x = X + w * (0.12 + hash(i, 1, land.seed + Math.round(eye.x)) * 0.76), y = Y + h * (0.09 + hash(i, 2, land.seed) * 0.2), z = 7 + hash(i, 3) * 7; c.strokeStyle = INK; c.lineWidth = 1.4; c.globalAlpha = 0.7; c.beginPath(); c.moveTo(x - z, y - z * 0.3); c.quadraticCurveTo(x - z * 0.4, y - z * 0.6, x, y); c.quadraticCurveTo(x + z * 0.4, y - z * 0.6, x + z, y - z * 0.2); c.stroke(); c.globalAlpha = 1; }
      if (sea) { const m = X + w / 2, b = Y + h; c.fillStyle = '#a5845f'; c.strokeStyle = INK; c.lineWidth = 2.6; c.beginPath(); c.moveTo(m - w * 0.24, b + 4); c.quadraticCurveTo(m - w * 0.1, b - h * 0.16, m, b - h * 0.21); c.quadraticCurveTo(m + w * 0.1, b - h * 0.16, m + w * 0.24, b + 4); c.closePath(); c.fill(); c.stroke(); c.fillStyle = '#cfb184'; c.beginPath(); c.moveTo(m - w * 0.19, b + 4); c.quadraticCurveTo(m - w * 0.08, b - h * 0.12, m, b - h * 0.165); c.quadraticCurveTo(m + w * 0.08, b - h * 0.12, m + w * 0.19, b + 4); c.closePath(); c.fill(); c.stroke(); line(m, b - h * 0.165, m, b, 1.6, 0.8); for (const k of [-1, 1]) line(m + k * w * 0.07, b - h * 0.075, m + k * w * 0.05, b, 1.4, 0.6); }
      beside(box.by);
      c.restore();
      return { sea, height: Math.round(base), beach: !sea && base < 9, wood: wooded(eye.x, eye.y, base), marks: marks.length, names };
    }
    return { draw, ground };
  }

  globalThis.MUMEITO_SKETCH = { sketcher, HAND, FOV };
})();
