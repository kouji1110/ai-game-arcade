// The same land half a year later. The sun climbs, the shadows creep back to the feet of things, and what the shadow
// decides now is not where the snow stays but what comes into flower: hydrangeas where it is dim, sunflowers where it is not.
(() => {
  'use strict';
  const { KEY, cast, ink, dot, ring } = window.TOWN;
  const clamp = (v) => Math.max(0, Math.min(1, v)), mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  const rgb = (a) => `rgb(${a.map(Math.round)})`;

  /** `year` runs from one shortest day (0) to the next (1); the longest is 0.5. */
  const YEAR = {
    dec: (year) => -23.44 * Math.cos(year * 2 * Math.PI),
    date: (year) => { const d = new Date(Date.UTC(2026, 11, 22) + Math.round(year * 365) * 864e5); return year === 0.5 ? '6月21日' : `${d.getUTCMonth() + 1}月${d.getUTCDate()}日`; },
    snow: (year) => Math.max(clamp(1 - year / 0.13), clamp((year - 0.94) / 0.05)),
    leaf: (year) => Math.min(clamp((year - 0.24) / 0.06), clamp((0.93 - year) / 0.08)),
    green: (year) => Math.min(clamp((year - 0.17) / 0.2), clamp((0.9 - year) / 0.22)),
  };
  const PINK = [246, 196, 212], YOUNG = [150, 190, 92], FULL = [70, 122, 66], GOLD = [222, 160, 52], RED = [186, 82, 44];
  function leafColour(year, blossoms) {
    if (year < 0.32) return blossoms ? PINK : YOUNG;
    if (year < 0.36) return mix(blossoms ? PINK : YOUNG, YOUNG, (year - 0.32) / 0.04);
    if (year < 0.47) return mix(YOUNG, FULL, (year - 0.36) / 0.11);
    if (year < 0.78) return FULL;
    if (year < 0.84) return mix(FULL, GOLD, (year - 0.78) / 0.06);
    return mix(GOLD, RED, clamp((year - 0.84) / 0.06));
  }

  /**
   * `sunAt(hour)` is the sun of the longest day. `step()` does one of `STEPS` pieces of the sum of light, so that it can be
   * done while the year is running past; `ready()` says when it is finished.
   */
  function summer({ town, W, H, SW, SH, seed, ground, bare, noise, spots, sunAt, from, to }) {
    let n = (seed * 2654435761) >>> 0; const r = () => { n = (n + 0x6d2b79f5) | 0; let t = Math.imul(n ^ (n >>> 15), 1 | n); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    const K = SW / W, STEPS = 36, M = town.M, sheet = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d', { willReadFrequently: true })]; };
    const at = (x, y) => Math.floor(y * K) * SW + Math.floor(x * K);

    // ---------- bare trees put on their leaves ----------
    const trees = town.trees.map((t) => {
      const tips = t.boughs.filter((b) => b[6] <= 2), far = Math.max(...tips.map((b) => Math.hypot(b[3] - t.x, b[4] - t.y)));
      const dots = []; for (const b of tips) for (let k = 0; k < 3; k++) dots.push([b[3] + (r() - 0.5) * far * 0.3, b[4] + (r() - 0.5) * far * 0.3, far * (0.11 + r() * 0.08), r()]);
      for (let i = 0; i < 26; i++) { const a = r() * 6.2832, d = Math.sqrt(r()) * far * 0.6; dots.push([t.x + Math.cos(a) * d, t.y + Math.sin(a) * d, far * (0.12 + r() * 0.07), r()]); }
      return { ...t, far, dots, z: tips.reduce((a, b) => a + b[5], 0) / tips.length };
    });
    /** What throws a shadow when the leaves are out by this much. */
    const crowns = (leaf) => (leaf < 0.05 ? [] : trees.map((t) => ({ tall: false, pts: [...ring(t.x, t.y, t.far * 1.02 * leaf, 14).map((q) => [...q, t.z * 0.86]), ...ring(t.x, t.y, t.far * 0.6 * leaf, 10).map((q) => [...q, t.z * 1.15])] })));
    const [leafC, lc] = sheet(W, H); let leafAt = -1;
    function leaves(c, year) {
      const leaf = YEAR.leaf(year); if (leaf <= 0 || !trees.length) return;
      if (Math.abs(year - leafAt) > 0.004) {
        leafAt = year; lc.clearRect(0, 0, W, H);
        for (const t of trees) {
          const base = leafColour(year, !t.fruit), on = t.dots.filter((d) => d[3] < leaf * 1.02), blob = (grow) => { lc.beginPath(); for (const [x, y, a] of on) { lc.moveTo(x + a + grow, y); lc.arc(x, y, a + grow, 0, 7); } };
          blob(2.2); lc.fillStyle = KEY; lc.fill(); blob(0); lc.fillStyle = rgb(mix(base, [24, 40, 40], 0.3)); lc.fill();
          for (const [x, y, a, k] of on) { lc.beginPath(); lc.arc(x - a * 0.22, y - a * 0.26, a * 0.6, 0, 7); lc.fillStyle = rgb(k < 0.5 ? base : mix(base, [255, 250, 210], 0.22)); lc.fill(); }
        }
      }
      c.drawImage(leafC, 0, 0);
    }

    // ---------- where anything can grow: earth, not asphalt, water or a roof ----------
    const [, sc] = sheet(SW, SH); sc.drawImage(ground, 0, 0, SW, SH); const px = sc.getImageData(0, 0, SW, SH).data;
    const yardOnly = town.name === '学校', soft = new Uint8Array(SW * SH);
    const paved = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
    // roofs, and the square in front of the station, whose stones have the colour of earth
    paved.canvas.width = SW; paved.canvas.height = SH; paved.scale(K, K); paved.lineJoin = 'round';
    for (const t of town.roofs) { paved.beginPath(); t.p.forEach(([x, y], i) => (i ? paved.lineTo(x, y) : paved.moveTo(x, y))); paved.closePath(); paved.fill(); paved.lineWidth = 2 * (t.eave ?? 0) + 8; paved.stroke(); }
    if (town.dial) paved.fillRect(town.dial.x - 340, 380, 680, 420);
    const hard = paved.getImageData(0, 0, SW, SH).data;
    for (let p = 0; p < soft.length; p++) {
      const [a, b, d] = [px[p * 4], px[p * 4 + 1], px[p * 4 + 2]];
      if (a - d < 26 || b - d < 10 || bare[p] < 0 || hard[p * 4 + 3] > 60) continue;
      soft[p] = 1;
    }
    const [greenC, gc] = sheet(SW, SH);
    { const pic = gc.createImageData(SW, SH), d = pic.data; for (let p = 0; p < soft.length; p++) if (soft[p]) { const k = clamp((noise[p] - 0.3) * 2.2), c = mix([84, 126, 56], [146, 172, 78], k), o = p * 4; d[o] = c[0]; d[o + 1] = c[1]; d[o + 2] = c[2]; d[o + 3] = yardOnly ? 46 : 168; } gc.putImageData(pic, 0, 0); }

    // ---------- how much sun every spot has had by which step ----------
    const [, m] = sheet(SW, SH), light = new Float32Array(SW * SH), solids = [...town.solids, ...crowns(1)];
    const beds = []; // places where a flower might stand, a hand's breadth apart
    for (let i = 0; i < 6000 && beds.length < 1500; i++) { const x = 14 + r() * (W - 28), y = 14 + r() * (H - 28), p = at(x, y); if (!soft[p] || !soft[at(x + 8, y)] || !soft[at(x - 8, y)] || !soft[at(x, y - 8)] || !soft[at(x, y + 8)]) continue; if (yardOnly && x > town.yard[0] - 90 && x < town.yard[0] + town.yard[2] + 90 && y > town.yard[1] - 60 && y < town.yard[1] + town.yard[3] + 60) continue; if (town.stems.some(([u, v, a]) => Math.hypot(u - x, v - y) < a + 12)) continue; if (town.crops?.some((f) => x > f.x - 6 && x < f.x + f.w + 6 && y > f.y - 6 && y < f.y + f.h + 6)) continue; beds.push({ x, y, p, sum: new Float32Array(STEPS + 1), turn: r() * 6, k: r() }); }
    let done = 0, flowers = [], pool = null, cat = null;
    function step() {
      if (done >= STEPS) return;
      const s = sunAt(from + ((done + 0.5) / STEPS) * (to - from)), gain = Math.sin(s.alt);
      m.setTransform(1, 0, 0, 1, 0, 0); m.clearRect(0, 0, SW, SH); m.setTransform(K, 0, 0, K, 0, 0); m.fillStyle = '#000'; cast(m, solids, s.vx, s.vy, 0, 12);
      const a = m.getImageData(0, 0, SW, SH).data; for (let p = 0; p < light.length; p++) light[p] += gain * (1 - a[p * 4 + 3] / 255);
      done++; for (const b of beds) b.sum[done] = light[b.p];
      if (done === STEPS) plant();
    }
    function plant() {
      const most = Math.max(...beds.map((b) => b.sum[STEPS]), 1e-6), size = Math.max(0.72, Math.min(1.1, M / 22)), apart = (list, b, d) => list.every((q) => Math.hypot(q.x - b.x, q.y - b.y) > d);
      for (const b of beds) b.share = b.sum[STEPS] / most;
      // one bed in the sun for the pool and one in the shade for the cat, as near as can be to where the snowmen stood
      const stands = town.solids.map((q) => { const xs = q.pts ? q.pts.map((v) => v[0]) : [q.line[0], q.line[3]], ys = q.pts ? q.pts.map((v) => v[1]) : [q.line[1], q.line[4]]; return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]; });
      const open = (b, d) => stands.every(([x, y, u, v]) => b.x < x - d || b.x > u + d || b.y < y - d || b.y > v + d) && trees.every((t) => Math.hypot(t.x - b.x, t.y - b.y) > t.far * 1.2 + d) && town.stems.every(([x, y]) => Math.hypot(x - b.x, y - b.y) > d + 6) && b.x > 60 && b.x < W - 60 && b.y > 60 && b.y < H - 190 && [[-1, 0], [1, 0], [0, 1], [0, -1]].every(([u, v]) => soft[at(b.x + u * d, b.y + v * d)]);
      const best2 = (list, d, say) => { let top = null, most2 = -1e9; for (const b of list) if (open(b, d)) { const v = say(b); if (v > most2) { most2 = v; top = b; } } return top; };
      if (spots.length) {
        const [cold, warm] = spots, big = 36 * Math.max(0.7, M / 26);
        pool = best2(beds, big, (b) => 3 * b.share - Math.hypot(b.x - warm.x, b.y - warm.y) / 400) ?? warm;
        cat = best2(beds.filter((b) => Math.hypot(b.x - pool.x, b.y - pool.y) > big * 2.4), big * 0.6, (b) => -5 * b.share - Math.hypot(b.x - cold.x, b.y - cold.y) / 400) ?? cold;
      }
      const free = (b) => [[pool, 56], [cat, 44]].every(([q, d]) => !q || Math.hypot(q.x - b.x, q.y - b.y) > d);
      const dim = [], sunny = [];
      for (const b of beds.slice().sort((a, c) => a.share - c.share)) if (b.share < 0.62 && free(b) && dim.length < 46 && apart(dim, b, 34 * size)) dim.push(b);
      // sunflowers keep together: a few heads of a bed, then their neighbours in the sun
      const best = beds.filter((b) => b.share > 0.93 && free(b)), heads = []; for (const b of best) if (heads.length < 6 && apart(heads, b, 210)) heads.push(b);
      for (const h of heads) for (const b of best.filter((q) => Math.hypot((q.x - h.x) * 0.6, q.y - h.y) < 62).slice(0, 14)) if (apart(sunny, b, 23 * size)) sunny.push(b);
      // it opens in the hour in which it has had its share: of sun, or of shade
      const opens = (b, dark) => { const want = 0.25 + 0.5 * b.k; for (let i = 1; i <= STEPS; i++) { const had = dark ? i / STEPS : b.sum[i] / b.sum[STEPS]; if (had >= want) return i / STEPS; } return 1; };
      flowers = [...dim.map((b) => ({ ...b, dim: true, size, open: opens(b, true) })), ...sunny.map((b) => ({ ...b, size, open: opens(b, false) }))].sort((a, b) => a.y - b.y);
    }
    function hydrangea(c, f, o) {
      const s = f.size * 1.12; c.save(); c.translate(f.x, f.y); c.rotate(f.turn);
      for (let i = 0; i < 5; i++) { c.save(); c.rotate(i * 1.257); c.beginPath(); c.ellipse(13 * s, 0, 9 * s, 5.4 * s, 0, 0, 7); c.fillStyle = i % 2 ? '#2f6a45' : '#3b7a4c'; c.fill(); ink(c, 1.2); c.restore(); }
      if (o > 0) { const [a, b] = f.k < 0.45 ? ['#6f86d6', '#a9bbf0'] : f.k < 0.8 ? ['#8d74c8', '#c4b1ea'] : ['#cf7fae', '#f0bdd6'], q = 11.5 * s * o; dot(c, 0, 0, q, a, 1.6); c.fillStyle = b; for (let i = 0; i < 11; i++) { const d = i ? q * (i < 5 ? 0.36 : 0.72) : 0, t = i * (i < 5 ? 1.57 : 1.05); c.beginPath(); c.arc(Math.cos(t) * d, Math.sin(t) * d, 2.1 * s * o, 0, 7); c.fill(); } }
      c.restore();
    }
    function sunflower(c, f, o, s) {
      const z = f.size, l = Math.hypot(s.vx, s.vy) || 1, lean = 3.4 * z * Math.min(1, l / M / 1.2), dx = (-s.vx / l) * lean, dy = (-s.vy / l) * lean;
      c.save(); c.translate(f.x, f.y);
      for (let i = 0; i < 3; i++) { c.save(); c.rotate(f.turn + i * 2.1); c.beginPath(); c.ellipse(11 * z, 0, 8 * z, 5 * z, 0, 0, 7); c.fillStyle = '#5d9142'; c.fill(); ink(c, 1.2); c.restore(); }
      if (o > 0) { const q = 12.5 * z * o; c.beginPath(); for (let i = 0; i <= 26; i++) { const t = f.turn + (i / 26) * 6.2832, d = q * (i % 2 ? 0.74 : 1); c.lineTo(Math.cos(t) * d + dx, Math.sin(t) * d + dy); } c.closePath(); c.fillStyle = '#f5b91f'; c.fill(); ink(c, 1.3); dot(c, dx * 1.7, dy * 1.7, q * 0.46, '#6b4327', 1); dot(c, dx * 1.9, dy * 1.9, q * 0.22, '#8a5a34', 0); }
      else dot(c, dx, dy, 5 * z, '#7fae4e', 1.2);
      c.restore();
    }
    /** The two spots where the snowmen stood: in the dimmest a cat sleeps, in the sunniest there is a paddling pool. */
    function guests(c, time) {
      if (!cat || !pool) return; const cold = cat, warm = pool, z = Math.max(0.7, M / 26);
      c.save(); c.translate(warm.x, warm.y); c.scale(z, z); c.beginPath(); c.ellipse(5, 6, 35, 33, 0, 0, 7); c.fillStyle = 'rgba(38,53,110,.34)'; c.fill();
      if (town.name === '鎮守の森') { // nobody bathes there: a paper umbrella over a bench
        c.beginPath(); c.rect(-44, -9, 88, 18); c.fillStyle = '#cf3d33'; c.fill(); ink(c, 2); dot(c, 0, 0, 32, '#d8473a', 2.2); c.strokeStyle = 'rgba(80,20,20,.5)'; c.lineWidth = 1.2; c.beginPath(); for (let i = 0; i < 20; i++) { c.moveTo(0, 0); c.lineTo(Math.cos(i * 0.314) * 31, Math.sin(i * 0.314) * 31); } c.stroke(); c.beginPath(); c.arc(0, 0, 22, 0, 7); c.strokeStyle = '#f6ead2'; c.lineWidth = 4; c.stroke(); dot(c, 0, 0, 4, '#f6ead2', 1.4); c.restore();
      } else {
      dot(c, 0, 0, 33, '#e8604c', 2.2); c.save(); c.beginPath(); c.arc(0, 0, 32, 0, 7); c.clip(); c.fillStyle = '#fff4e2'; for (let i = 0; i < 8; i += 2) { c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, 33, (i * 6.2832) / 8, ((i + 1) * 6.2832) / 8); c.fill(); } c.restore(); dot(c, 0, 0, 25, '#6fc3dd', 2);
      c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 2; for (const q of [9, 17]) { c.beginPath(); c.arc(0, 0, q + 2 * Math.sin(time * 1.3 + q), time * 0.4 + q, time * 0.4 + q + 2.2); c.stroke(); }
      const a = time * 0.35; c.translate(Math.cos(a) * 11, Math.sin(a) * 11); c.rotate(a + 1.57); c.beginPath(); c.ellipse(0, 0, 9, 6.4, 0, 0, 7); c.fillStyle = '#ffd83a'; c.fill(); ink(c, 1.5); dot(c, 8, 0, 4.8, '#ffd83a', 1.5); c.beginPath(); c.moveTo(12, -2); c.lineTo(17, 0); c.lineTo(12, 2); c.closePath(); c.fillStyle = '#ee7c2a'; c.fill(); ink(c, 1); c.restore(); }
      const b = 1 + 0.025 * Math.sin(time * 1.7); c.save(); c.translate(cold.x, cold.y); c.scale(z * 1.05, z * 1.05); c.rotate((cold.turn % 1) - 0.5); c.beginPath(); c.ellipse(3, 4, 23, 17, 0, 0, 7); c.fillStyle = 'rgba(38,53,110,.3)'; c.fill();
      const tail = (w, col) => { c.beginPath(); c.moveTo(18, 7); c.bezierCurveTo(30, 16, 8, 27, -8, 17); c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.stroke(); }; c.beginPath(); c.ellipse(0, 0, 22 * b, 16 * b, 0, 0, 7); c.fillStyle = '#e39a4a'; c.fill(); ink(c, 2); c.strokeStyle = '#b9702c'; c.lineWidth = 3; for (const u of [-3, 4, 11]) { c.beginPath(); c.moveTo(u, -13); c.quadraticCurveTo(u + 4, -7, u + 2, -2); c.stroke(); } tail(9, KEY); tail(6, '#e39a4a');
      for (const d of [-1, 1]) { c.beginPath(); c.moveTo(-20 + d * 4 - 3, 2 + d * 8 - 6); c.lineTo(-27, 2 + d * 13 - 3); c.lineTo(-12, 2 + d * 8); c.closePath(); c.fillStyle = '#e39a4a'; c.fill(); ink(c, 1.8); } dot(c, -17, 2, 10.5, '#eda95a', 2); c.strokeStyle = KEY; c.lineWidth = 1.6; for (const d of [-1, 1]) { c.beginPath(); c.arc(-20, 2 + d * 4.6, 2.1, 0.4, 2.8); c.stroke(); } dot(c, -25, 2, 1.7, '#c85a5a', 0); c.restore();
    }
    return {
      step, ready: () => done >= STEPS, leaves, crowns, guests, flowers: () => flowers,
      earth(c, year) { const g = YEAR.green(year); if (g <= 0) return; c.globalAlpha = g; c.drawImage(greenC, 0, 0, W, H); c.globalAlpha = 1; },
      grown(c, day, s, all = 1, leaf = 1) { if (leaf <= 0) return; c.save(); c.globalAlpha = leaf; for (const f of flowers) { const o = all * clamp((day - f.open) / 0.03 + 0.02); (f.dim ? hydrangea : sunflower)(c, f, o <= 0.02 ? 0 : 0.4 + 0.6 * o, s); } c.restore(); },
    };
  }
  window.SUMMER = { summer, YEAR };
})();
