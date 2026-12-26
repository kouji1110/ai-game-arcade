/* 置き物の絵。どれも足もとのまん中が (0, 0)。木と張り子とうるしなので、線でかこまず、塗りと光で形を出す。 */
(() => {
  'use strict';
  const { rng } = globalThis.MABUTA, TAU = Math.PI * 2;
  const SUMI = '#1b1614';
  /** 1度だけかく絵。w, h は大きさ、ox, oy は足もとの位置 */
  function sheet(w, h, ox, oy, s, draw) {
    const pic = document.createElement('canvas'); pic.width = Math.ceil(w * s); pic.height = Math.ceil(h * s);
    const g = pic.getContext('2d'); g.scale(s, s); g.translate(ox, oy); g.lineCap = g.lineJoin = 'round'; draw(g);
    return { pic, w, h, ox, oy };
  }
  const put = (g, s) => g.drawImage(s.pic, -s.ox, -s.oy, s.w, s.h);
  /** まるみ。path を塗って、左上の明かりと右下の影、ざらつきを中に入れる */
  function round(g, path, color, [x, y, w, h], r, { gloss = 0.35, dark = 0.5, grit = 260 } = {}) {
    g.save(); g.fillStyle = color; g.fill(path); g.clip(path);
    let k = g.createRadialGradient(x + w * 0.36, y + h * 0.28, 0, x + w * 0.45, y + h * 0.45, Math.max(w, h) * 0.72);
    k.addColorStop(0, `rgba(255,236,200,${gloss * 0.55})`); k.addColorStop(0.45, 'rgba(255,230,190,0)'); k.addColorStop(0.62, 'rgba(40,10,20,0)'); k.addColorStop(1, `rgba(34,8,22,${dark})`);
    g.fillStyle = k; g.fillRect(x, y, w, h);
    for (let i = 0; i < grit; i++) { g.fillStyle = r() < 0.5 ? 'rgba(255,240,214,.10)' : 'rgba(30,8,10,.10)'; g.fillRect(x + r() * w, y + r() * h, 1 + r() * 3, 1 + r() * 1.6); }
    g.restore();
  }
  /** 筆の線。まん中が太く、端がぬける */
  function brushed(g, pts, wide, color = SUMI, thin = 0.18) {
    const n = 26, P = []; // Catmull-Rom
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[i - 1] ?? pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] ?? p2;
      for (let k = 0; k < n; k++) { const t = k / n, f = (a, b, c, d) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t); P.push([f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])]); }
    }
    P.push(pts[pts.length - 1]); g.fillStyle = color;
    for (let i = 0; i < P.length; i++) { const u = i / (P.length - 1), w = wide * (thin + (1 - thin) * Math.sin(Math.PI * Math.min(1, u * 0.86 + 0.1))); g.beginPath(); g.arc(P[i][0], P[i][1], w / 2, 0, TAU); g.fill(); }
  }
  const oval = (x, y, a, b, rot = 0) => { const p = new Path2D(); p.ellipse(x, y, a, b, rot, 0, TAU); return p; };
  const shine = (g, x, y, a, b, rot, k = 0.5) => { g.fillStyle = `rgba(255,248,230,${k})`; g.fill(oval(x, y, a, b, rot)); };

  /* ---------- だるま ---------- */
  const DARUMA = [['#b3231f', '#d9a441'], ['#a81f2c', '#e0b35a'], ['#c23a1e', '#e8c46a'], ['#8f1d26', '#cf9b3f']];
  function daruma(kind, s) {
    const r = rng(41), [red, gold] = DARUMA[kind.daruma];
    return sheet(300, 300, 150, 280, s, (g) => {
      const p = new Path2D('M-70 -2C-120 -14 -126 -80 -116 -132C-104 -206 -62 -252 0 -252C62 -252 104 -206 116 -132C126 -80 120 -14 70 -2C40 6 -40 6 -70 -2Z');
      round(g, p, red, [-126, -254, 252, 260], r, { gloss: 0.6, dark: 0.62 });
      g.save(); g.clip(p);
      // 顔のくぼみ
      const f = new Path2D('M0 -218C54 -222 92 -190 90 -148C88 -112 52 -98 0 -98C-52 -98 -88 -112 -90 -148C-92 -190 -54 -222 0 -218Z');
      g.strokeStyle = gold; g.lineWidth = 9; g.stroke(f); round(g, f, '#e9c9a2', [-92, -222, 184, 126], r, { gloss: 0.5, dark: 0.3, grit: 120 });
      // 腹の金のもよう
      for (const m of [-1, 1]) { brushed(g, [[m * 104, -108], [m * 78, -70], [m * 84, -24]], 7, gold); brushed(g, [[m * 84, -98], [m * 56, -58], [m * 60, -14]], 6, gold); brushed(g, [[m * 62, -92], [m * 36, -52], [m * 38, -10]], 5, gold); }
      g.restore();
      // まゆ（鶴）とひげ（亀）
      for (const m of [-1, 1]) {
        brushed(g, [[m * 14, -186], [m * 40, -204], [m * 72, -196], [m * 84, -172]], 19); brushed(g, [[m * 26, -192], [m * 50, -192], [m * 72, -180]], 10);
        brushed(g, [[m * 8, -126], [m * 34, -120], [m * 58, -128], [m * 80, -118]], 13); brushed(g, [[m * 12, -118], [m * 32, -110], [m * 48, -112]], 8);
      }
      g.fillStyle = '#c98f68'; g.fill(oval(0, -143, 13, 9)); brushed(g, [[-13, -108], [0, -112], [13, -108]], 7, '#a3202a');
      for (const m of [-1, 1]) { g.fillStyle = SUMI; g.fill(oval(m * 41, -156, 27, 25)); g.fillStyle = '#f7f0df'; g.fill(oval(m * 41, -156, 23, 21)); }
      shine(g, -58, -226, 26, 9, -0.5, 0.42); shine(g, -96, -120, 6, 26, 0.14, 0.22);
      // 塗りのはげた所
      for (const [x, y, w] of [[66, -30, 7], [-46, -20, 5], [92, -70, 4]]) { g.fillStyle = '#d8b48a'; g.fill(oval(x, y, w, w * 0.6, 0.4)); }
    });
  }
  /** 目玉と、かき足した線。look: 見ている向き -1〜1 */
  function darumaFace(g, st, look) {
    g.fillStyle = SUMI; g.fill(oval(-41 + look[0] * 9, -156 + look[1] * 7, 12, 12)); shine(g, -45 + look[0] * 9, -161 + look[1] * 7, 3.4, 3, 0, 0.9);
    if (st.scribble > 0) { g.save(); g.beginPath(); g.rect(-100, -260, 210 * st.scribble, 260); g.clip(); brushed(g, [[-62, -92], [-20, -84], [30, -92], [64, -116], [96, -108]], 10); g.restore(); }
    if (st.eye > 0) {
      const k = st.eye, e = st.kind.eye; g.save(); g.translate(41, -156); g.scale(k, k);
      if (e === 0) { g.fillStyle = SUMI; g.fill(oval(look[0] * 4, look[1] * 3, 20, 18)); shine(g, -6, -6, 4, 3, 0, 0.9); } // 大きすぎる
      else if (e === 1) { brushed(g, [[-19, 4], [0, -10], [19, 4]], 9); } // 笑っている
      else if (e === 2) { g.fillStyle = SUMI; g.fill(oval(look[0] * 8 + 3, look[1] * 6 - 2, 6, 6)); for (const x of [-14, 0, 14]) brushed(g, [[x, -20], [x * 1.4, -34]], 5); } // まつ毛つき
      else { g.strokeStyle = SUMI; g.lineWidth = 5; g.beginPath(); for (let a = 0; a < 15; a += 0.3) g.lineTo(Math.cos(a) * a * 1.25, Math.sin(a) * a * 1.15); g.stroke(); } // ぐるぐる
      g.restore();
    }
  }

  /* ---------- 張り子の虎 ---------- */
  const YEL = '#dfa224';
  const tigerBody = (s) => sheet(330, 250, 150, 230, s, (g) => {
    const r = rng(77);
    // しっぽ
    brushed(g, [[104, -112], [146, -122], [156, -164], [132, -194], [140, -214]], 21, '#c98d1c', 0.75);
    for (const [x, y, a] of [[142, -126, 0.7], [156, -152, 0], [146, -178, -0.6], [134, -200, 0.1]]) { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = SUMI; g.fillRect(-11, -4, 22, 8); g.restore(); }
    for (const [x, d] of [[-44, 1], [84, 1], [-82, 0], [48, 0]]) {
      const p = new Path2D(); p.roundRect(x - 21, -88, 42, 88, [10, 10, 14, 14]); round(g, p, d ? '#b87f18' : YEL, [x - 22, -88, 44, 90], r, { grit: 50 });
      g.strokeStyle = SUMI; g.lineWidth = 2.6; for (const o of [-7, 3]) { g.beginPath(); g.moveTo(x + o, -2); g.lineTo(x + o - 1, -12); g.stroke(); }
      if (!d) for (const y of [-58, -38]) brushed(g, [[x + 19, y], [x + 3, y + 4], [x - 6, y + 1]], 8);
    }
    const b = new Path2D('M-112 -112C-112 -152 -70 -166 0 -160C70 -166 122 -152 122 -104C122 -66 84 -54 10 -56C-70 -52 -112 -68 -112 -112Z');
    round(g, b, YEL, [-114, -168, 238, 118], r, { gloss: 0.7 });
    g.save(); g.clip(b); g.fillStyle = 'rgba(250,238,206,.85)'; g.fill(oval(4, -50, 92, 20));
    for (const [x, l] of [[-56, 48], [-24, 58], [8, 50], [40, 60], [72, 50], [100, 38]]) { brushed(g, [[x, -166], [x + 9, -166 + l * 0.5], [x + 1, -166 + l]], 14); brushed(g, [[x + 13, -56], [x + 17, -74], [x + 12, -88]], 9); }
    g.restore(); shine(g, -20, -148, 60, 5, 0, 0.28);
    brushed(g, [[-108, -136], [-84, -96], [-92, -62]], 13, '#b3231f', 0.8); g.fillStyle = '#d9a441'; g.fill(oval(-96, -66, 12, 12)); g.fillStyle = SUMI; g.fillRect(-103, -65, 14, 3);
  });
  /** 頭。首のつけ根が (0, 0)、顔はその左 */
  const tigerHead = (s) => sheet(260, 230, 170, 120, s, (g) => {
    const r = rng(78); g.translate(-24, 6);
    for (const m of [-1, 1]) { round(g, oval(m * 60, -72, 24, 24), YEL, [m * 60 - 24, -96, 48, 48], r, { grit: 30 }); g.fillStyle = '#a3202a'; g.fill(oval(m * 60, -70, 12, 12)); }
    const p = new Path2D('M0 -92C52 -92 88 -60 88 -8C88 42 52 70 0 70C-52 70 -88 42 -88 -8C-88 -60 -52 -92 0 -92Z');
    round(g, p, YEL, [-90, -94, 180, 166], r, { gloss: 0.7 });
    g.fillStyle = '#f3e6c4'; g.fill(oval(-27, 24, 34, 25)); g.fill(oval(27, 24, 34, 25)); g.fill(oval(0, 44, 32, 18));
    // ひたいの三本と、ほおのしま
    for (const [y, w] of [[-76, 30], [-60, 40], [-45, 28]]) brushed(g, [[-w, y + 5], [0, y - 3], [w, y + 5]], 10);
    brushed(g, [[0, -80], [0, -42]], 8);
    for (const m of [-1, 1]) { for (const [y, l] of [[-24, 22], [-4, 26], [18, 20]]) brushed(g, [[m * 87, y], [m * (87 - l), y + 4]], 9); }
    // 目: つり上がった金の目
    for (const m of [-1, 1]) { g.save(); g.translate(m * 36, -16); g.rotate(m * -0.24); g.fillStyle = SUMI; g.fill(oval(0, 0, 25, 17)); g.fillStyle = '#f4ead0'; g.fill(oval(0, 1, 21, 13)); g.restore(); brushed(g, [[m * 10, -30], [m * 36, -42], [m * 64, -34]], 9); }
    g.fillStyle = '#7d2a22'; g.fill(new Path2D('M-15 4Q0 -4 15 4Q9 18 0 19Q-9 18 -15 4Z'));
    brushed(g, [[0, 18], [0, 30]], 5); brushed(g, [[-40, 30], [-22, 41], [0, 31], [22, 41], [40, 30]], 6);
    const m2 = new Path2D('M-24 41Q0 34 24 41Q17 60 0 61Q-17 60 -24 41Z'); g.fillStyle = '#8f1d26'; g.fill(m2); g.fillStyle = '#f7f0df'; for (const x of [-17, 13]) { g.beginPath(); g.moveTo(x, 39); g.lineTo(x + 5, 50); g.lineTo(x + 9, 39); g.fill(); }
    g.strokeStyle = 'rgba(250,244,224,.9)'; g.lineWidth = 2; for (const m of [-1, 1]) for (const [y, e] of [[16, 4], [24, 18], [32, 34]]) { g.beginPath(); g.moveTo(m * 38, y); g.quadraticCurveTo(m * 76, y - 4, m * 108, e); g.stroke(); }
    shine(g, -36, -72, 20, 7, -0.4, 0.4);
  });
  function tigerEyes(g, look) { for (const m of [-1, 1]) { g.fillStyle = SUMI; g.fill(oval(-24 + m * 35 + look[0] * 8, -9 + look[1] * 4, 8, 9)); shine(g, -27 + m * 35 + look[0] * 8, -13 + look[1] * 4, 2.4, 2.4, 0, 0.9); } }

  /* ---------- こけし ---------- */
  const KIKU = [['#b3231f', '#3f6a3a'], ['#8d2f6a', '#4a6a34'], ['#c4552a', '#2f5e58'], ['#a32038', '#6a6a2a']];
  function flower(g, x, y, z, [red, leaf]) {
    for (const m of [-1, 1]) { brushed(g, [[x + m * z * 0.4, y + z * 0.5], [x + m * z * 1.1, y + z * 0.7], [x + m * z * 1.25, y + z * 0.15]], z * 0.3, leaf); }
    for (let i = 0; i < 9; i++) { const a = Math.PI + (i / 8) * Math.PI; brushed(g, [[x, y + z * 0.35], [x + Math.cos(a) * z * 0.62, y + Math.sin(a) * z * 0.62], [x + Math.cos(a) * z * 0.96, y + Math.sin(a) * z * 0.74]], z * 0.24, red, 0.3); }
  }
  function kokeshi(h, w, colors, s, seed) {
    const r = rng(seed);
    return sheet(w * 2 + 40, h + 30, w + 20, h + 14, s, (g) => {
      const p = new Path2D(`M${-w * 0.74} ${-h}C${-w * 0.98} ${-h * 0.86} ${-w * 0.62} ${-h * 0.5} ${-w * 0.92} -4Q0 12 ${w * 0.92} -4C${w * 0.62} ${-h * 0.5} ${w * 0.98} ${-h * 0.86} ${w * 0.74} ${-h}Q0 ${-h - 12} ${-w * 0.74} ${-h}Z`);
      round(g, p, '#dcb27c', [-w, -h - 8, w * 2, h + 14], r, { gloss: 0.5 }); g.save(); g.clip(p);
      g.strokeStyle = 'rgba(120,70,30,.16)'; g.lineWidth = 1.4; for (let i = 0; i < 9; i++) { const x = -w + (i * w) / 4.4; g.beginPath(); g.moveTo(x, -h - 10); g.quadraticCurveTo(x + r() * 9 - 4, -h / 2, x + 2, 6); g.stroke(); }
      for (const [y, t, c] of [[-h + 9, 7, colors[0]], [-h + 21, 4, SUMI], [-22, 6, colors[1]], [-10, 10, colors[0]]]) { g.strokeStyle = c; g.lineWidth = t; g.beginPath(); g.moveTo(-w, y - 3); g.quadraticCurveTo(0, y + 8, w, y - 3); g.stroke(); }
      flower(g, 0, -h * 0.62, w * 0.62, colors); if (h > 140) flower(g, 0, -h * 0.33, w * 0.5, colors);
      g.restore(); shine(g, -w * 0.5, -h * 0.55, 4, h * 0.3, 0, 0.25);
    });
  }
  /** 頭は、まるいので回る。turn は向き（0 で正面） */
  function kokeshiHead(g, R, turn, kind) {
    const face = oval(0, 0, R, R * 0.93), at = (a, wide, draw) => { const c = Math.cos(turn + a); if (c < 0.08) return; g.save(); g.translate(Math.sin(turn + a) * R * wide, 0); g.scale(c, 1); draw(); g.restore(); };
    round(g, face, '#e6c08c', [-R, -R, R * 2, R * 2], rng(5), { gloss: 0.6, grit: 40 });
    g.save(); g.clip(face);
    // うしろの髪は、向きにあわせて回りこむ
    const c = Math.cos(turn), sn = Math.sin(turn); g.fillStyle = SUMI;
    if (c < 0.35) { const k = Math.min(1, (0.35 - c) / 0.9); g.fill(oval(-sn * R * (1.25 - k * 1.1), -R * 0.12, R * (0.5 + k * 0.5), R * (0.7 + k * 0.12))); }
    g.fill(oval(0, -R * 0.98, R * 0.8, R * 0.36));
    at(0, 0.8, () => { brushed(g, [[-R * 0.3, -R * 0.86], [-R * 0.2, -R * 0.5]], R * 0.2); brushed(g, [[0, -R * 0.86], [0, -R * 0.42]], R * 0.22); brushed(g, [[R * 0.3, -R * 0.86], [R * 0.2, -R * 0.5]], R * 0.2); });
    for (const m of [-1, 1]) at(m * 1.05, 0.98, () => { brushed(g, [[m * -4, -R * 0.62], [m * 5, -R * 0.1], [m * -2, R * 0.34]], R * 0.3); });
    for (const m of [-1, 1]) at(m * 0.72, 0.96, () => { brushed(g, [[0, -R * 0.66], [m * 7, -R * 0.46]], 6, kind ? '#8d2f6a' : '#b3231f'); });
    // 顔: 筆の細い線だけ
    for (const m of [-1, 1]) at(m * 0.4, 0.95, () => { brushed(g, [[-R * 0.17, R * 0.02], [0, -R * 0.06], [R * 0.17, R * 0.02]], kind ? 4.4 : 5); if (kind) brushed(g, [[-R * 0.14, R * 0.08], [0, R * 0.12], [R * 0.14, R * 0.08]], 3); brushed(g, [[-R * 0.16, -R * 0.2], [R * 0.12, -R * 0.24]], 3.4); });
    at(0, 0.97, () => { brushed(g, [[R * 0.03, R * 0.04], [-R * 0.05, R * 0.25], [R * 0.05, R * 0.26]], 3.4); brushed(g, [[-R * 0.1, R * 0.47], [0, R * 0.5], [R * 0.1, R * 0.47]], kind ? 7 : 5, '#b3231f'); });
    g.restore(); shine(g, -R * 0.42, -R * 0.62, R * 0.2, R * 0.08, -0.6, 0.45);
  }

  /* ---------- 木ぼりのくま ---------- */
  const bear = (s) => sheet(330, 230, 175, 215, s, (g) => {
    const r = rng(19);
    const base = new Path2D('M-118 -2L-122 -22L-96 -28L104 -27L126 -18L120 0Z'); round(g, base, '#5e3a20', [-124, -30, 252, 32], r, { dark: 0.6 });
    for (const [x, w, d] of [[-34, 40, 1], [72, 44, 1]]) { const p = new Path2D(`M${x - w / 2} -96L${x + w / 2} -100L${x + w / 2 - 4} -24L${x - w / 2 + 2} -24Z`); round(g, p, '#2a170d', [x - w / 2, -100, w, 80], r); }
    const body = new Path2D('M-60 -160C-40 -186 -6 -190 14 -176C52 -186 98 -172 114 -132C124 -104 118 -66 110 -24L62 -24L58 -66C30 -58 -6 -60 -18 -68L-24 -24L-74 -24L-74 -84C-96 -94 -92 -138 -60 -160Z');
    round(g, body, '#432616', [-96, -192, 220, 172], r, { gloss: 0.7, dark: 0.7 });
    const head = new Path2D('M-52 -170C-62 -186 -82 -188 -88 -170C-116 -166 -126 -146 -132 -128C-150 -122 -158 -110 -152 -98C-140 -84 -112 -80 -92 -84C-62 -82 -40 -110 -42 -140Z');
    round(g, head, '#4c2c19', [-160, -190, 120, 112], r, { gloss: 0.8, dark: 0.55 });
    // のみのあと
    g.save(); const all = new Path2D(); all.addPath(body); all.addPath(head); g.clip(all); g.lineCap = 'butt';
    for (let i = 0; i < 520; i++) { const x = -158 + r() * 280, y = -192 + r() * 170, a = 1.1 + Math.sin(x * 0.018) * 0.7 + (y + 100) * 0.004, l = 8 + r() * 12; g.strokeStyle = r() < 0.56 ? `rgba(196,132,78,${0.1 + r() * 0.24})` : `rgba(14,5,2,${0.18 + r() * 0.3})`; g.lineWidth = 1.6 + r() * 2.6; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
    g.restore(); g.lineCap = 'round';
    g.fillStyle = '#1b0d06'; g.fill(oval(-70, -172, 9, 9)); g.fill(oval(-149, -110, 9, 7)); brushed(g, [[-146, -94], [-126, -92], [-108, -98]], 5, '#120804');
    g.fillStyle = '#c79a5c'; g.fill(oval(-106, -138, 8, 8));
    for (const x of [-66, -52, -38, 74, 88, 102]) { g.fillStyle = '#d8c6a0'; g.fill(oval(x, -26, 3, 6)); }
  });
  const bearEye = (g, look) => { g.fillStyle = '#0d0604'; g.fill(oval(-106 + look[0] * 3, -138 + look[1] * 3, 5, 5)); shine(g, -108 + look[0] * 3, -140 + look[1] * 3, 1.8, 1.8, 0, 0.95); };
  const MOUTH = [-132, -92];

  const salmon = (s) => sheet(200, 90, 100, 45, s, (g) => {
    const r = rng(23), p = new Path2D('M-88 2C-70 -24 -20 -30 34 -14L62 -8L88 -28C84 -10 84 8 90 26L62 6C20 28 -52 30 -88 2Z');
    round(g, p, '#a8683a', [-90, -32, 182, 64], r, { gloss: 0.7 }); g.save(); g.clip(p); g.fillStyle = 'rgba(236,206,160,.6)'; g.fill(oval(-16, 24, 74, 12)); g.strokeStyle = 'rgba(60,26,10,.5)'; g.lineWidth = 2; for (let x = -40; x < 60; x += 13) for (let y = -16; y < 14; y += 10) { g.beginPath(); g.arc(x + (y % 20 ? 6 : 0), y, 6, -1.1, 1.1); g.stroke(); } g.restore();
    brushed(g, [[-60, -18], [-54, 0], [-60, 17]], 4, '#4a2412'); g.fillStyle = '#f0e2c0'; g.fill(oval(-72, -4, 6, 6)); g.fillStyle = SUMI; g.fill(oval(-72, -4, 3, 3));
  });

  /* ---------- 鏡もち ---------- */
  const stand = (s) => sheet(280, 130, 140, 116, s, (g) => {
    const r = rng(31), box = new Path2D('M-70 0L-64 -64L64 -64L70 0Z'); round(g, box, '#d9b27a', [-72, -66, 144, 68], r); g.fillStyle = '#5a3920'; g.fill(oval(0, -30, 17, 17)); g.fill(new Path2D('M-9 -44L0 -56L9 -44Z'));
    const tray = new Path2D('M-112 -90L-104 -62L104 -62L112 -90Z'); round(g, tray, '#e2bd86', [-114, -92, 228, 32], r);
    g.fillStyle = '#f4eee0'; g.fill(new Path2D('M-98 -90L98 -90L88 -58L52 -76L22 -46L0 -70L-22 -46L-52 -76L-88 -58Z')); g.strokeStyle = '#b3231f'; g.lineWidth = 5; g.stroke(new Path2D('M-88 -58L-52 -76L-22 -46L0 -70L22 -46L52 -76L88 -58'));
  });
  /** もち2つ。squash で、つぶれる */
  function mochi(g, st, look, blink) {
    const q = st.squash, r = rng(32), low = 50 * (1 - q), hi = 34 * (1 - q * 0.6), a = 104 * (1 + q * 0.4), b = 73 * (1 + q * 0.3), y0 = -88 - low + 4, y1 = y0 - low - hi + 14;
    const lowP = oval(0, y0, a, low), hiP = oval(0, y1, b, hi);
    round(g, lowP, '#f2ead8', [-a, y0 - low, a * 2, low * 2], r, { gloss: 0.8, dark: 0.34, grit: 90 });
    g.save(); g.clip(lowP); g.fillStyle = 'rgba(90,60,60,.22)'; g.fill(oval(4, y0 - low + 6, b, 12)); g.restore();
    round(g, hiP, '#f6efdf', [-b, y1 - hi, b * 2, hi * 2], r, { gloss: 0.8, dark: 0.3, grit: 60 });
    // 筆でついた顔
    const ex = look[0] * 8, ey = look[1] * 5;
    if (st.eyes > 0) { const eye = (x, w) => { if (blink) brushed(g, [[x - 11, y0 + 1], [x, y0 + 4], [x + 11, y0]], 6); else { g.fillStyle = SUMI; g.fill(oval(x + (st.alive ? ex : 0), y0 - 2 + (st.alive ? ey : 0), w, w * 1.15, 0.2)); } }; eye(-29, 9); if (st.eyes > 1) eye(27, 12); }
    if (st.mouth > 0) { const k = st.mouth, m = st.kind.mouth, y = y0 + 24; g.save(); g.beginPath(); g.rect(-60, y - 30, 120 * k, 60); g.clip();
      if (m === 0) brushed(g, [[-30, y - 5], [-4, y + 7], [36, y - 10]], 7); else if (m === 1) { g.strokeStyle = SUMI; g.lineWidth = 6; g.stroke(oval(2, y, 9, 8)); } else if (m === 2) brushed(g, [[-32, y - 2], [-12, y + 6], [4, y - 5], [20, y + 5], [38, y - 6]], 6); else brushed(g, [[-24, y + 6], [0, y - 4], [34, y + 3]], 7);
      g.restore(); }
    return y1 - hi;
  }
  const mikan = (s) => sheet(100, 90, 50, 74, s, (g) => { const r = rng(33); round(g, oval(0, -30, 37, 30), '#e07b1c', [-38, -62, 76, 64], r, { gloss: 0.9 }); g.fillStyle = 'rgba(150,60,0,.35)'; for (let i = 0; i < 46; i++) g.fill(oval(-32 + r() * 64, -54 + r() * 48, 1.2, 1)); g.fillStyle = '#3e6a34'; g.fill(oval(17, -62, 19, 8, -0.4)); g.strokeStyle = '#8fae6a'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(1, -58); g.lineTo(32, -68); g.stroke(); g.fillStyle = '#4c5a2a'; g.fillRect(-4, -65, 6, 8); shine(g, -14, -46, 9, 5, -0.5, 0.45); });
  /** 筆。穂先が (0, 0)、軸は上へ */
  const brush = (s) => sheet(30, 190, 15, 175, s, (g) => { const r = rng(34); g.fillStyle = SUMI; g.fill(new Path2D('M0 0C-9 -12 -10 -26 -7 -38L7 -38C10 -26 9 -12 0 0Z')); g.fillStyle = '#efe6d2'; g.fillRect(-7, -44, 14, 7); round(g, new Path2D('M-6 -44L6 -44L6 -166L-6 -166Z'), '#a88446', [-7, -168, 14, 126], r, { grit: 20 }); g.fillStyle = '#6b4c22'; for (const y of [-80, -122]) g.fillRect(-6.6, y, 13.2, 2.6); g.fillStyle = '#b3231f'; g.fillRect(-6, -168, 12, 8); });
  const pot = (s) => sheet(110, 100, 55, 90, s, (g) => { const r = rng(35); round(g, new Path2D('M-30 0C-38 -30 -34 -60 -29 -76L29 -76C34 -60 38 -30 30 0Z'), '#2f5a66', [-38, -78, 76, 80], r, { gloss: 0.9 }); g.fillStyle = '#12252b'; g.fill(oval(0, -76, 29, 7)); brushed(g, [[-26, -40], [-8, -48], [8, -38], [27, -46]], 5, 'rgba(230,238,226,.75)'); });

  globalThis.MABUTA_TOYS = { sheet, put, round, brushed, oval, shine, SUMI, TAU, daruma, darumaFace, tigerBody, tigerHead, tigerEyes, kokeshi, kokeshiHead, KIKU, bear, bearEye, MOUTH, salmon, stand, mochi, mikan, brush, pot };
})();
