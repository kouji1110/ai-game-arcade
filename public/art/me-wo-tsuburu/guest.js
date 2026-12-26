/* 窓から来た雪だるまと、雪。toys.js と同じく、足もとのまん中が (0, 0)。 */
(() => {
  'use strict';
  const Y = globalThis.MABUTA_TOYS, { rng } = globalThis.MABUTA, { brushed, oval, round, shine, sheet, SUMI } = Y;
  const GOLD = '#d9a441';
  /** melt: 0 でまるい2つの玉、1 で水たまりの中の小さなかたまり */
  function guest(g, o, look) {
    const m = Math.min(1, o.melt), q = 1 - m * 0.62, a = 94 + m * 26, b = 80 * q, c = 68 * (1 - m * 0.42), c2 = 63 * (1 - m * 0.5), y0 = -b + 4, y1 = y0 - b - c2 + 26 + m * 18, r = rng(71), lop = m * 16;
    const low = new Path2D(`M${-a} ${y0 + b * 0.5}C${-a * 1.06} ${y0 - b * 0.7} ${-a * 0.5} ${y0 - b} 0 ${y0 - b}C${a * 0.5} ${y0 - b} ${a * 1.06} ${y0 - b * 0.7} ${a} ${y0 + b * 0.5}C${a * 0.9} ${b * 0.06} ${-a * 0.9} ${b * 0.06} ${-a} ${y0 + b * 0.5}Z`);
    round(g, low, '#c9dcf6', [-a - 6, y0 - b, a * 2 + 12, b * 2 + 6], r, { gloss: 1, dark: 0.36, grit: 150 });
    const top = oval(lop, y1, c, c2, m * 0.16); round(g, top, '#d8e7fb', [lop - c, y1 - c2, c * 2, c2 * 2], r, { gloss: 1, dark: 0.3, grit: 90 });
    g.save(); g.clip(low); g.fillStyle = 'rgba(70,80,120,.22)'; g.fill(oval(lop, y0 - b + 5, c * 0.86, 10)); g.restore();
    // とけた所は、つるりと光る
    if (m > 0.1) { shine(g, -a * 0.6, y0 - b * 0.2, 9, 22 * q, 0.2, 0.5); shine(g, a * 0.5, y0 + b * 0.1, 6, 14 * q, -0.2, 0.35); }
    // 炭の目と、小枝の口。とけると、ずれていく
    const ex = look[0] * 7, ey = look[1] * 5, slide = m * 13;
    for (const s of [-1, 1]) { g.save(); g.translate(lop + s * 25 + ex, y1 - 6 + ey + slide * (s > 0 ? 1.5 : 0.7)); g.rotate(s * 0.3); g.fillStyle = '#1a1718'; g.fill(new Path2D('M-9 -7L3 -10L10 -2L8 8L-3 10L-10 3Z')); g.fillStyle = 'rgba(200,215,235,.6)'; g.fillRect(-4, -6, 5, 3); g.restore(); }
    brushed(g, [[lop - 17 + ex, y1 + 27 + slide], [lop + ex, y1 + 32 + slide * 1.2], [lop + 19 + ex, y1 + 25 + slide * 1.6]], 6, '#5a3a22', 0.7);
    if (o.paint > 0) { // だるまの、まゆとひげと、腹の金のもよう
      const run = slide * 1.1; g.save(); g.beginPath(); g.rect(-130, -300, 262 * o.paint, 320); g.clip(); g.translate(lop, y1);
      for (const s of [-1, 1]) {
        brushed(g, [[s * 8, -24 + run * 0.5], [s * 30, -39 + run * 0.6], [s * 52, -26 + run]], 15); brushed(g, [[s * 8, 14 + run], [s * 30, 20 + run], [s * 56, 9 + run * 1.4]], 11);
        if (m > 0.4) brushed(g, [[s * 47, -24 + run], [s * 48, -10 + run + m * 18], [s * 46, 2 + run + m * 34]], 4, 'rgba(27,22,20,.62)', 0.5); // 墨がたれる
      }
      g.translate(-lop, -y1 + y0); for (const s of [-1, 1]) for (const [x, h] of [[72, 0.5], [46, 0.62], [22, 0.7]]) brushed(g, [[s * (x + 12), -b * h], [s * (x - 6), 0], [s * x, b * 0.62]], 6, GOLD);
      g.restore();
    }
  }
  const bucket = (s) => sheet(120, 90, 60, 78, s, (g) => { const r = rng(72); g.strokeStyle = '#8a8f98'; g.lineWidth = 3; g.beginPath(); g.arc(0, -8, 44, 0.2, Math.PI - 0.2); g.stroke(); round(g, new Path2D('M-46 0L-34 -58L34 -58L46 0Q0 12 -46 0Z'), '#3f7d8c', [-48, -60, 96, 72], r, { gloss: 1 }); g.fillStyle = '#7fb0b8'; g.fill(oval(0, -58, 34, 6)); g.strokeStyle = 'rgba(230,244,244,.6)'; g.lineWidth = 3; g.beginPath(); g.moveTo(-46, 0); g.quadraticCurveTo(0, 12, 46, 0); g.stroke(); });
  function puddle(g, x, y, k) {
    if (k <= 0) return; const w = 70 + k * 92; g.fillStyle = 'rgba(96,132,176,.55)'; g.fill(oval(x + 4, y, w, w * 0.15)); g.fill(oval(x + w * 0.72, y + 7, w * 0.3, w * 0.07)); g.fillStyle = 'rgba(236,246,255,.75)'; g.fill(oval(x - w * 0.3, y - w * 0.03, w * 0.42, w * 0.03));
  }
  /** とけたしずくだけは、見ていても落ちる */
  function drips(g, o, clock, calm) {
    if (calm) return; const m = Math.min(1, o.melt), y0 = o.y - 100 * (1 - m * 0.5);
    for (let i = 0; i < 3; i++) { const k = (clock * (0.34 + m * 0.3) + i * 0.37) % 1, x = o.x + [-72, 64, -30][i] * (1 + m * 0.2), y = y0 + k * k * (o.y - y0); g.fillStyle = `rgba(150,180,205,${0.9 * Math.min(1, k * 5)})`; g.beginPath(); g.moveTo(x, y - 14); g.quadraticCurveTo(x + 8, y, x, y + 5); g.quadraticCurveTo(x - 8, y, x, y - 14); g.fill(); }
  }
  function drift(g, x, y, k) {
    const w = 60 + k * 74, h = 30 * k; g.fillStyle = 'rgba(20,12,30,.3)'; g.fill(oval(x + 8, y + 4, w, 6)); const p = new Path2D(`M${x - w} ${y + 3}C${x - w * 0.8} ${y - h * 0.3} ${x - w * 0.62} ${y - h * 0.75} ${x - w * 0.4} ${y - h * 0.6}S${x - w * 0.1} ${y - h * 1.25} ${x + w * 0.12} ${y - h * 0.9}S${x + w * 0.4} ${y - h * 0.3} ${x + w * 0.56} ${y - h * 0.42}S${x + w * 0.9} ${y - h * 0.1} ${x + w} ${y + 3}Q${x} ${y + 12} ${x - w} ${y + 3}Z`); round(g, p, '#cfe0f5', [x - w, y - h * 1.2, w * 2, h * 1.2 + 10], rng(73), { gloss: 1, dark: 0.3, grit: 40 });
  }
  /** 吹きこむ雪 */
  function flurry(g, flakes, clock, k) {
    for (const [a, b, c, d] of flakes) { const u = (b + clock * (0.12 + c * 0.1)) % 1, x = 240 + a * 170 + u * (60 + d * 230), y = 70 + b * 120 + u * 380; if (y > 482) continue; g.fillStyle = `rgba(240,244,250,${k * 0.85 * (1 - u * 0.6)})`; g.fill(oval(x, y, 2 + d * 3, 2 + d * 3)); }
  }
  function cap(g, k, hat) {
    const h = 26 * k; g.fillStyle = '#eef3f9'; if (hat) { g.fill(new Path2D(`M-26 -294C-24 ${-300 - h} 40 ${-302 - h} 46 -286Q10 -278 -26 -294Z`)); }
    for (const m of [-1, 1]) g.fill(new Path2D(`M${m * 62} -232C${m * 84} ${-232 - h * 0.6} ${m * 116} ${-190 - h * 0.6} ${m * 119} -150C${m * 106} -176 ${m * 90} -206 ${m * 62} -232Z`));
  }
  Object.assign(Y, { guest, bucket, puddle, drips, drift, flurry, cap });
})();
