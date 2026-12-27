/* 合わせ鏡の床屋: 1年ぶんの部屋と人を、版画のような平らな色で描く。
   部屋は 900×1200。奥の壁に鏡（MIRROR）があり、そこには何も描かない。次の年が見える。 */
(function (root) {
  'use strict';
  const R = 0.56, WALL = { x: 60, y: 84, w: 740, h: 926 }, MIRROR = { x: 90, y: 130, w: 900 * R, h: 1200 * R };
  const EYE = { x: MIRROR.x / (1 - R), y: MIRROR.y / (1 - R) };
  const INK = '#1d2430', PAPER = '#fbf4e4';
  const SKIN = [['#f1c7a0', '#d99a72'], ['#e8b48b', '#c98660'], ['#f6d3b3', '#dfa482'], ['#dca37a', '#b87750']];
  const WALLS = [['#a9cdbb', '#8ab7a3', '#e9f0e2'], ['#efcf8f', '#deb56a', '#faedd0'], ['#e6a99b', '#d18c7e', '#f8ddd2'], ['#9dbcd6', '#7ea2c1', '#e1ebf1'], ['#ece1cb', '#d6c5a4', '#fffaf0'], ['#c3c67f', '#a8ab62', '#eef0cd']];
  const FLOORS = [['#26405a', '#f0e8d5'], ['#8d3b2f', '#f0ddc0'], ['#3e5b45', '#e6e6cd'], ['#2c2c33', '#e4dfd6']];
  const CHAIRS = [['#b23a2c', '#7f241b'], ['#2f5d50', '#1c3c33'], ['#27406f', '#172848'], ['#7a4a26', '#4f2d15']];
  const CAPES = [['#fffdf5', '#d8d6cf', 0], ['#bfd9e6', '#93b6c8', 0], ['#fffdf5', '#d8d6cf', '#3f78a6'], ['#f3d06b', '#d3a93f', 0], ['#fffdf5', '#d8d6cf', '#c4503c']];

  const paths = new Map(), P = (d) => { let p = paths.get(d); if (!p) { if (paths.size > 9000) paths.clear(); paths.set(d, (p = new Path2D(d))); } return p; };
  const mix = (a, b, t) => { const h = (c, i) => parseInt(c.slice(i, i + 2), 16); return '#' + [1, 3, 5].map((i) => Math.round(h(a, i) + (h(b, i) - h(a, i)) * t).toString(16).padStart(2, '0')).join(''); };
  const n = (v) => Math.round(v * 10) / 10;
  const ball = (x, y, a, b = a) => `M${n(x - a)} ${n(y)}a${n(a)} ${n(b)} 0 1 0 ${n(2 * a)} 0a${n(a)} ${n(b)} 0 1 0 ${n(-2 * a)} 0Z`;
  const box = (x, y, w, h) => `M${n(x)} ${n(y)}h${n(w)}v${n(h)}h${n(-w)}Z`;

  /** 描くものの並び。aside は、鏡へ入っていくときに、わきへよける所。[種類, 色, 形, 太さ] */
  function sheet() {
    const list = [];
    return { list, f: (c, d) => list.push([0, c, P(d)]), s: (c, w, d) => list.push([1, c, P(d), w]), in: (x, y, k = 1, kx = k, turn = 0) => list.push([2, x, y, k, kx, turn]), out: () => list.push([3]), live: (fn) => list.push([4, fn]), clip: (d) => list.push([5, P(d)]), aside: (x, y) => list.push([6, x, y]) };
  }
  function play(ctx, list, t, wave, gone = 0) {
    for (const o of list) {
      if (o[0] === 0) { ctx.fillStyle = o[1]; ctx.fill(o[2]); }
      else if (o[0] === 1) { ctx.strokeStyle = o[1]; ctx.lineWidth = o[3]; ctx.stroke(o[2]); }
      else if (o[0] === 2) { ctx.save(); ctx.translate(o[1], o[2]); if (o[5]) ctx.rotate(o[5]); ctx.scale(o[4], o[3]); }
      else if (o[0] === 3) ctx.restore();
      else if (o[0] === 6) { ctx.save(); ctx.translate(o[1] * gone, o[2] * gone); }
      else if (o[0] === 5) { ctx.save(); ctx.clip(o[1]); }
      else o[1](ctx, t, wave);
    }
  }

  const hairColor = (h, age) => h.violet ? '#8f7bb8' : mix(age < 12 ? '#2c211d' : '#211c20', '#e6e3dc', h.gray ?? Math.max(0, Math.min(1, (age - 48) / 22)));
  const bumps = (pts, r) => pts.map(([x, y]) => ball(x, y, r)).join('');
  const arc = (rx, ry, y0, a0, a1, k) => Array.from({ length: k }, (_, i) => { const a = (a0 + ((a1 - a0) * i) / (k - 1)) * Math.PI / 180; return [Math.cos(a) * rx, y0 + Math.sin(a) * ry]; });

  /** 前から見た頭。(0,0) は目と目のあいだの少し下。幅およそ160、あごは 104 */
  function front(o, p, cape) {
    const { face: f, age } = p, kid = age < 13, old = Math.max(0, (age - 48) / 30), [skin, shade] = SKIN[f.skin], h = p.hairs ?? p, col = hairColor(h, age), dark = mix(col, '#0c0d14', 0.35);
    const chin = kid ? 84 + age * 0.6 : 104, jaw = (kid ? 52 : 44) + f.jaw * 14, style = h.style, thin = h.thin ?? 0;
    // うしろに見える髪
    if (style === 'long') o.f(dark, 'M-92 -30C-100 -140 100 -140 92 -30L98 118Q60 134 40 110L-40 110Q-62 134 -98 118Z');
    if (style === 'okappa') o.f(dark, `M-90 -30C-96 -138 96 -138 90 -30L92 ${kid ? 40 : 58}Q0 76 -92 ${kid ? 40 : 58}Z`);
    if (style === 'bun') o.f(dark, ball(0, -126, 34, 28));
    // 首、耳
    o.f(shade, 'M-34 60H34V136H-34Z');
    const ear = 13 + f.ear * 6;
    if (style !== 'long' && style !== 'okappa') { o.f(skin, ball(-80, 4, ear, 24)); o.f(shade, ball(80, 4, ear, 24)); o.s(shade, 4, 'M-84 -6q-6 8 1 18'); }
    // 顔。光は左から。右がわは影の1枚
    const head = `M-77 -26C-80 -112 80 -112 77 -26L73 18C70 56 ${n(jaw)} ${chin - 6} 0 ${chin}C${n(-jaw)} ${chin - 6} -70 56 -73 18Z`;
    o.f(skin, head);
    o.clip(head);
    o.f(shade, `M46 -120C58 -40 60 10 44 46C36 70 ${n(jaw * 0.5)} ${chin - 12} 10 ${chin + 4}H100V-120Z`);
    // ほお
    if (kid) { o.f('#e8836a55', ball(-46, 34, 17, 12)); o.f('#d0685455', ball(46, 34, 17, 12)); }
    o.out();
    // 目
    const ey = kid ? 8 : 0, ex = 33, brow = mix(col, '#1a1518', 0.25), sag = old * 5, bw = 5 + f.brow * 6;
    if (p.mood !== 'cry') o.s(brow, bw, `M${-ex - 17} ${ey - 25 + sag}Q${-ex} ${ey - 35} ${-ex + 15} ${ey - 27}M${ex + 17} ${ey - 25 + sag}Q${ex} ${ey - 35} ${ex - 15} ${ey - 27}`);
    else o.s(brow, bw, `M${-ex - 17} ${ey - 20}L${-ex + 15} ${ey - 32}M${ex + 17} ${ey - 20}L${ex - 15} ${ey - 32}`);
    const lids = (yy) => `M${-ex - 13} ${yy}Q${-ex} ${yy + 7} ${-ex + 13} ${yy}M${ex - 13} ${yy}Q${ex} ${yy + 7} ${ex + 13} ${yy}`;
    const open = (g) => {
      if (f.eye === 0 || kid) { const rr = kid ? 7.5 : 5.6; g.fillStyle = INK; g.fill(P(ball(-ex, ey, rr, rr * 1.15) + ball(ex, ey, rr, rr * 1.15))); }
      else if (f.eye === 1) { g.fillStyle = '#fffaf0'; g.fill(P(`M${-ex - 14} ${ey + 2}Q${-ex} ${ey - 11} ${-ex + 14} ${ey + 2}Q${-ex} ${ey + 8} ${-ex - 14} ${ey + 2}M${ex - 14} ${ey + 2}Q${ex} ${ey - 11} ${ex + 14} ${ey + 2}Q${ex} ${ey + 8} ${ex - 14} ${ey + 2}`)); g.fillStyle = INK; g.fill(P(ball(-ex, ey - 1, 5.4) + ball(ex, ey - 1, 5.4))); g.strokeStyle = INK; g.lineWidth = 3.6; g.stroke(P(`M${-ex - 15} ${ey + 1}Q${-ex} ${ey - 12} ${-ex + 14} ${ey + 1}M${ex - 14} ${ey + 1}Q${ex} ${ey - 12} ${ex + 15} ${ey + 1}`)); }
      else { g.strokeStyle = INK; g.lineWidth = 6; g.stroke(P(`M${-ex - 12} ${ey + 2}Q${-ex} ${ey - 6} ${-ex + 12} ${ey + 1}M${ex - 12} ${ey + 1}Q${ex} ${ey - 6} ${ex + 12} ${ey + 2}`)); }
    };
    const shut = (g) => { g.strokeStyle = INK; g.lineWidth = 4.4; g.stroke(P(lids(ey))); };
    const glad = (g) => { g.strokeStyle = INK; g.lineWidth = 5; g.stroke(P(`M${-ex - 13} ${ey + 5}Q${-ex} ${ey - 9} ${-ex + 13} ${ey + 5}M${ex - 13} ${ey + 5}Q${ex} ${ey - 9} ${ex + 13} ${ey + 5}`)); };
    o.live((g, t, wave) => (wave > 0 && p.mood !== 'cry' ? glad : p.mood === 'sleep' || p.mood === 'cry' || p.down || (t * 0.37 + f.jaw * 9) % 3 < 0.1 ? shut : open)(g));
    // 鼻、口、しわ
    const nl = kid ? 26 : 36 + f.nose * 12, nw = kid ? 7 : 11 + f.nose * 5;
    o.s(kid ? shade : mix(shade, '#5a2a1c', 0.3), kid ? 4 : 5, kid ? `M-6 ${nl}q6 5 12 0` : `M7 ${ey - 8}Q12 ${nl - 16} ${nw} ${nl - 4}Q2 ${nl + 8} ${-nw + 2} ${nl - 2}`);
    const my = kid ? 48 : 64, lip = '#7b2f2a';
    if (p.mood === 'cry') { o.f('#7a2420', `M-28 ${my + 2}Q0 ${my - 20} 28 ${my + 2}Q22 ${my + 28} 0 ${my + 28}Q-22 ${my + 28} -28 ${my + 2}Z`); o.f('#e88c7c', `M-15 ${my + 21}Q0 ${my + 8} 15 ${my + 21}Q0 ${my + 30} -15 ${my + 21}Z`); o.f('#dff1fa', `M-40 12q-12 26 -2 38q12 2 10 -14ZM40 12q12 26 2 38q-12 2 -10 -14Z`); }
    else {
      const flat = p.mood === 'smile' ? `M-23 ${my - 3}Q0 ${my + 15} 23 ${my - 3}` : p.mood === 'pout' ? `M-14 ${my + 5}Q0 ${my - 7} 14 ${my + 5}` : `M-18 ${my + 1}Q0 ${my + 5} 18 ${my}`;
      o.live((g, t, wave) => { g.strokeStyle = lip; g.lineWidth = 5; g.stroke(P(wave > 0 ? `M-25 ${my - 4}Q0 ${my + 18} 25 ${my - 4}` : flat)); });
    }
    const line = mix(shade, '#6b3a26', 0.42);
    if (age > 42) o.s(line, 3.2, `M-30 42Q-40 54 -36 ${66 + old * 6}M30 42Q40 54 36 ${66 + old * 6}`);
    if (age > 54) o.s(line, 3, `M-46 17q13 8 25 1M46 17q-13 8 -25 1M-60 -4l-10 -6M-60 3l-11 2M60 -4l10 -6M60 3l11 2`);
    if (age > 62) o.s(line, 3, 'M-36 -56Q0 -64 36 -56M-28 -70Q0 -76 28 -70');
    if (f.mole && age > 9) o.f('#5a3326', ball(f.mole * 30, 44, 4));
    // 髪
    const side = `M-80 14C-88 -30 -84 -70 -66 -88L-60 -36Q-70 -20 -72 14ZM80 14C88 -30 84 -70 66 -88L60 -36Q70 -20 72 14Z`;
    const up = thin * 44;
    if (style === 'buzz') { o.f(mix(col, skin, 0.38 + thin * 0.3), `M-79 -10C-88 -122 88 -122 79 -10Q74 -${n(50 + up * 0.6)} 52 -${n(60 + up * 0.7)}Q0 -${n(74 + up * 0.7)} -52 -${n(60 + up * 0.7)}Q-74 -${n(50 + up * 0.6)} -79 -10Z`); }
    else if (style === 'bowl') { o.f(col, 'M-86 6C-98 -136 98 -136 86 6L74 8L70 -22Q0 -34 -70 -22L-74 8Z'); o.s(mix(col, '#ffffff', 0.2), 5, 'M-58 -76Q-30 -104 6 -106'); }
    else if (style === 'okappa') { o.f(col, 'M-90 50C-102 -140 102 -140 90 50L68 54L69 -20Q0 -36 -69 -20L-68 54Z'); o.s(mix(col, '#ffffff', 0.22), 5, 'M-62 -70Q-36 -106 8 -108'); }
    else if (style === 'long') { o.f(col, 'M-92 112C-104 -146 104 -146 92 112L70 116Q78 10 58 -34Q22 -58 4 -84Q-24 -44 -62 -28Q-76 20 -70 116Z'); o.s(mix(col, '#ffffff', 0.2), 4, 'M-80 60Q-84 0 -66 -44M80 66Q84 0 64 -40'); }
    else if (style === 'punch') { o.f(col, side); o.f(col, 'M-82 -30C-88 -128 88 -128 82 -30Q0 -66 -82 -30Z'); o.f(col, bumps(arc(78, 84, -36, 185, 355, 11), 19)); o.f(mix(col, '#ffffff', 0.17), bumps(arc(60, 62, -38, 195, 345, 7), 7) + bumps(arc(34, 38, -44, 200, 340, 4), 7)); }
    else if (style === 'mohawk') { o.f(mix(col, skin, 0.6), side); o.f('#c8452f', 'M-30 -78L-44 -150L-24 -138L-14 -178L2 -146L20 -180L26 -138L46 -148L30 -78Q0 -92 -30 -78Z'); }
    else if (style === 'perm') { o.f(col, 'M-88 26C-104 -132 104 -132 88 26L70 10Q74 -30 40 -46Q0 -60 -40 -46Q-74 -30 -70 10Z'); o.f(col, bumps(arc(88, 96, -28, 160, 380, 15), 23)); o.f(mix(col, '#ffffff', 0.35), bumps(arc(72, 76, -30, 190, 350, 8), 8)); }
    else if (style === 'bun' || style === 'back') { o.f(col, side); o.f(col, `M-82 -20C-92 -128 92 -128 82 -20Q70 -${n(70 + up * 0.7)} 0 -${n(76 + up * 0.7)}Q-70 -${n(70 + up * 0.7)} -82 -20Z`); o.s(mix(col, '#ffffff', 0.22), 4, 'M-44 -76Q-40 -100 -22 -110M-8 -80Q-6 -100 2 -112M34 -78Q32 -98 26 -108'); }
    else { // side（七三）と short
      o.f(col, side);
      if (thin > 0.62) o.s(col, 3.4, 'M-62 -80Q-20 -112 48 -92M-64 -72Q-16 -102 52 -84M-60 -88Q-20 -120 40 -100');
      else if (style === 'side') { o.f(col, `M-82 -24C-96 -138 96 -138 82 -24Q76 -${n(60 + up)} 50 -${n(66 + up)}Q0 -${n(58 + up)} -36 -${n(84 + up * 0.7)}Q-50 -${n(66 + up)} -66 -${n(56 + up)}Q-78 -44 -82 -24Z`); o.s(mix(col, '#ffffff', 0.24), 4, 'M-34 -92Q10 -118 58 -88M-22 -88Q14 -104 52 -78'); }
      else { o.f(col, `M-82 -20C-94 -136 94 -136 82 -20L72 -${n(50 + up)}L54 -${n(40 + up)}L40 -${n(58 + up)}L18 -${n(42 + up)}L2 -${n(60 + up)}L-20 -${n(44 + up)}L-36 -${n(62 + up)}L-56 -${n(42 + up)}L-72 -${n(54 + up)}Z`); o.s(mix(col, '#ffffff', 0.22), 4, 'M-52 -84Q-30 -108 2 -112'); }
    }
    if (age >= f.glass && age > 12 && !p.noGlass) o.s(INK, 4.5, `M-57 ${ey - 13}h46v26q-23 10 -46 0ZM57 ${ey - 13}h-46v26q23 10 46 0ZM-11 ${ey - 6}h22M-57 ${ey - 8}l-20 -3M57 ${ey - 8}l20 -3`);
  }

  /** うしろから見た頭 */
  function behind(o, p) {
    const { face: f, age } = p, h = p.hairs ?? p, col = hairColor(h, age), dark = mix(col, '#0c0d14', 0.35), lite = mix(col, '#ffffff', 0.2), [skin, shade] = SKIN[f.skin], st = h.style, thin = h.thin ?? 0, kid = age < 13;
    o.f(shade, 'M-36 40H36V140H-36Z'); o.f(skin, 'M-36 40H8Q14 90 6 140H-36Z');
    if (age > 50) o.s(mix(shade, '#5a2a1c', 0.3), 3, 'M-26 96Q0 104 28 95M-24 110Q0 117 26 109');
    const ear = 13 + f.ear * 6; if (st !== 'long' && st !== 'okappa') { o.f(skin, ball(-79, 6, ear, 24)); o.f(shade, ball(79, 6, ear, 24)); }
    const skull = 'M-78 -10C-92 -134 92 -134 78 -10Q74 40 40 60Q0 72 -40 60Q-74 40 -78 -10Z';
    if (st === 'buzz') { o.f(mix(col, skin, 0.38 + thin * 0.3), skull); o.clip(skull); o.f(mix(col, shade, 0.3), 'M40 -130Q66 -20 30 80H100V-130Z'); o.out(); }
    else {
      const d = st === 'long' ? 'M-90 -20C-104 -148 104 -148 90 -20Q94 60 84 128Q0 148 -84 128Q-94 60 -90 -20Z' : st === 'okappa' ? `M-90 -20C-104 -146 104 -146 90 -20L92 ${kid ? 46 : 62}Q0 ${kid ? 60 : 78} -92 ${kid ? 46 : 62}Z` : st === 'bowl' ? 'M-84 -10C-98 -142 98 -142 84 -10L80 14Q0 26 -80 14Z' : skull;
      if (st === 'bowl') o.f(mix(col, skin, 0.62), 'M-74 8H74Q66 44 38 58Q0 68 -38 58Q-66 44 -74 8Z');
      if (st === 'mohawk') { o.f(mix(col, skin, 0.6), skull); o.f('#c8452f', 'M-24 56Q-34 -60 -40 -146L-20 -136L-8 -176L6 -142L24 -172L38 -140Q30 -40 22 56Z'); }
      else {
        o.f(col, d); o.clip(d); o.f(dark, 'M44 -150Q74 -20 40 150H120V-150Z'); o.out();
        if (st === 'punch' || st === 'perm') { o.f(col, bumps(arc(st === 'perm' ? 86 : 78, 88, -28, 165, 375, 14), 20)); for (const [a, b, m] of [[62, 66, 9], [40, 42, 7], [16, 16, 4]]) o.f(lite, bumps(arc(a, b, -30, 170, 370, m), 7)); }
        else if (st === 'bun') { o.f(dark, ball(0, -22, 40, 34)); o.s(lite, 4, 'M-26 -30Q0 -54 26 -30M-18 -14Q0 -28 20 -14'); }
        else o.s(lite, 4, 'M-4 -78q14 -8 16 6q-2 16 -20 12q-18 -8 -10 -26M-44 -84Q-62 -40 -56 14M30 -90Q54 -50 48 4M-20 -36Q-26 0 -18 34M18 -38Q22 -4 16 36');
      }
      if (thin > 0.05 && st !== 'long' && st !== 'mohawk') { const a = 8 + thin * 48; o.f(mix(skin, shade, 0.25), ball(0, -72 + thin * 6, a, a * 0.82)); o.f('#fff3df88', ball(-a * 0.35, -80 + thin * 2, a * 0.28, a * 0.2)); }
    }
    if (age >= f.glass && age > 12) o.s(INK, 4.5, 'M-92 -6l10 2M92 -6l-10 2');
  }

  /** お客。(0,0) は首のつけ根のあたり */
  function guest(o, s) {
    const p = s.me, kid = p.age < 11, k = kid ? 0.72 + p.age * 0.017 : 1, [cape, capeS, stripe] = CAPES[s.cape], [ch, chS] = CHAIRS[s.chair], down = kid ? 40 : 0;
    // いすの背
    if (!s.back) { o.f(chS, 'M-150 60Q-156 40 -130 34H130Q156 40 150 60L176 560H-176Z'); o.f(ch, 'M-150 60Q-156 40 -130 34H70Q60 300 80 560H-176Z'); o.f(chS, 'M-62 -34h124q12 0 12 14v54h-148v-54q0 -14 12 -14Z'); }
    if (!s.here) { // 来なかった年。いすだけ
      if (s.back) { o.f(ch, 'M-164 40Q-160 10 -130 6H130Q160 10 164 40L178 560H-178Z'); o.f(chS, 'M70 6H130Q160 10 164 40L178 560H70Q92 260 70 6Z'); o.f(ch, 'M-62 -76h124q14 0 14 14v52h-152v-52q0 -14 14 -14Z'); o.f('#d9d5ca', 'M-40 -10h14v18h-14ZM26 -10h14v18h-14Z'); }
      else { o.f(ch, 'M-180 330Q0 300 180 330L196 400H-196Z'); o.f('#d9d5ca', 'M-212 236h60v20h-60ZM152 236h60v20h-60Z'); o.f(chS, 'M-216 214h68v24h-68ZM148 214h68v24h-68Z'); o.f(cape, 'M-60 262Q0 240 74 268L92 344Q10 366 -76 340Z'); o.f(capeS, 'M20 256Q50 256 74 268L92 344Q60 354 30 354Z'); }
      return;
    }
    if (!s.back) {
      const body = kid ? `M-34 ${down + 14}Q-120 ${down + 40} -146 170Q-196 380 -206 560H206Q196 380 146 170Q120 ${down + 40} 34 ${down + 14}Z` : 'M-38 8Q-156 36 -190 130Q-226 320 -240 560H240Q226 320 190 130Q156 36 38 8Z';
      if (kid) o.f('#a8763f', 'M-226 330H226V372H-226Z');
      o.f(cape, body); o.clip(body); o.f(capeS, 'M96 0Q136 200 88 560H300V0Z'); if (stripe) for (let i = -5; i < 6; i++) o.s(stripe, 7, `M${i * 18} 0Q${i * 44} 200 ${i * 50} 560`); o.s(mix(capeS, '#6a7078', 0.3), 5, 'M-120 160Q-96 300 -120 560M-30 220Q-16 400 -36 560M110 190Q92 330 116 560');
      // 切った髪
      const c = p.style === 'mohawk' ? '#c8452f' : hairColor(p, p.age); o.s(c, 5, 'M-118 128l16 7M-88 196l14 -8M-142 232l12 10M-44 160l15 5M58 150l14 -9M108 236l-15 9M22 238l14 6M-70 300l15 -6M142 176l10 11'); o.out();
      o.f(mix(cape, '#ffffff', 0.5), `M-46 ${down + 2}Q0 ${down + 34} 46 ${down + 2}L50 ${down + 26}Q0 ${down + 58} -50 ${down + 26}Z`);
      o.in(0, down - 98 * k, k); front(o, p); o.out();
    } else {
      const body = kid ? `M-34 ${down + 14}Q-120 ${down + 40} -146 170Q-196 380 -206 560H206Q196 380 146 170Q120 ${down + 40} 34 ${down + 14}Z` : 'M-38 8Q-156 36 -190 130Q-226 320 -240 560H240Q226 320 190 130Q156 36 38 8Z';
      o.f(cape, body); o.clip(body); o.f(capeS, 'M96 0Q136 200 88 560H300V0Z'); if (stripe) for (let i = -5; i < 6; i++) o.s(stripe, 7, `M${i * 18} 0Q${i * 44} 200 ${i * 50} 560`); o.out();
      o.in(0, down - 96 * k, k); behind(o, p); o.out();
      o.f(mix(cape, '#ffffff', 0.5), `M-46 ${down - 2}Q0 ${down + 22} 46 ${down - 2}L50 ${down + 22}Q0 ${down + 44} -50 ${down + 22}Z`); o.f(capeS, ball(0, down + 24, 7));
      o.f(ch, 'M-140 176Q-140 142 -108 138H108Q140 142 140 176L156 560H-156Z'); o.f(chS, 'M62 138H108Q140 142 140 176L156 560H64Q88 300 62 138Z'); o.s('#e0d8c6', 5, 'M-112 172Q-112 160 -98 158H98Q112 160 112 172');
    }
    o.live((g, t, wave) => { // 手をふる
      if (wave <= 0 || p.mood === 'cry') return; const up = Math.min(1, wave * 5, (1 - wave) * 5), [skin, shade] = SKIN[p.face.skin], x = -186 * (kid ? 0.8 : 1);
      g.save(); g.translate(x, 190 - up * 200); g.rotate(-0.12 + Math.sin(t * 11) * 0.2); g.fillStyle = cape; g.fill(P('M-34 210Q-40 70 -24 40H24Q44 90 40 210Z')); g.fillStyle = skin; g.fill(P('M-24 48Q-34 6 -30 -14L-34 -52q2 -10 11 -4l7 30l-2 -44q5 -11 14 0l3 42l9 -44q8 -9 13 2l-5 46l14 -28q9 -6 12 5Q34 -4 24 48Z')); g.fillStyle = shade; g.fill(P('M6 48Q24 16 27 -30l5 -13q9 -6 12 5Q34 -4 24 48Z')); g.restore();
    });
  }

  const COAT = [['#fffdf6', '#cfd6d6'], ['#bcd9d3', '#8fb6b0'], ['#40597a', '#2a3d57']];
  /** 床屋。(0,0) は首のつけ根 */
  function barber(o, s, p, helper) {
    const [coat, shade] = COAT[s.era === 2 ? 2 : s.era], [skin, skinS] = SKIN[p.face.skin], who = { ...p, style: p.hair, hairs: { style: p.hair, thin: p.woman ? 0 : Math.max(0, Math.min(0.9, (p.age - 46) / 30)) }, mood: 'calm', down: !helper && s.k % 4 !== 0 };
    const body = helper ? 'M-36 6Q-116 26 -136 92L-146 400H150L142 92Q116 26 36 6Z' : 'M-36 6Q-116 26 -136 92L-150 760H154L142 92Q116 26 36 6Z';
    if (helper) { o.f('#2b3040', box(-76, 380, 62, 150) + box(16, 380, 62, 150)); o.f('#efeae0', box(-88, 516, 78, 26) + box(12, 516, 78, 26)); }
    o.f(coat, body); o.clip(body); o.f(shade, 'M52 0Q88 200 60 760H200V0Z'); o.out();
    if (!s.back) {
      o.f(mix(shade, '#202733', 0.2), 'M-36 6L0 74L36 6L48 14L4 100L-46 14Z'); o.s(mix(shade, '#202733', 0.3), 4, `M2 100V${helper ? 400 : 760}`); o.f(mix(shade, '#202733', 0.28), 'M46 168h56v6h-56Z'); o.s('#c8452f', 6, 'M62 170v-30'); o.s('#2a3a4a', 6, 'M78 170v-22');
      o.in(0, -90, 0.92); front(o, who); o.out();
    } else { o.s(mix(shade, '#202733', 0.25), 4, 'M0 40V760'); o.in(0, -90, 0.92); behind(o, who); o.out(); }
    if (helper) { // ほうきを持って立っている
      o.s('#a8763f', 11, 'M-118 -40L-96 420'); o.f('#d8a94a', 'M-128 400h64l24 120h-110Z'); o.f(skin, ball(-112, 118, 20)); o.f(skin, ball(-106, 176, 20)); return;
    }
    // はさみの手と、くしの手
    const reach = s.back ? { x: -178, y: 92 } : { x: -140, y: 34 }, small = s.me.age < 11 ? 46 : 0;
    o.live((g, t) => {
      const snip = Math.max(0, Math.sin(t * 7)) * (Math.sin(t * 0.9) > -0.35 ? 1 : 0), bob = Math.sin(t * 1.4) * 5;
      g.save(); g.translate(0, bob + small); g.lineCap = 'round'; g.lineJoin = 'round';
      g.strokeStyle = shade; g.lineWidth = 66; g.stroke(P(`M${s.back ? 96 : 106} 92Q${s.back ? 40 : 30} 246 ${reach.x + 84} ${reach.y + 82}`));
      g.strokeStyle = coat; g.lineWidth = 60; g.stroke(P(`M-96 76Q-138 190 ${reach.x + 26} ${reach.y + 40}`));
      // くし
      g.fillStyle = skinS; g.fill(P(ball(reach.x + 62, reach.y + 72, 25))); g.fillStyle = '#2b2b33'; g.fill(P(`M${reach.x - 30} ${reach.y + 66}h84v11h-84ZM${reach.x - 30} ${reach.y + 77}` + Array.from({ length: 10 }, (_, i) => `M${reach.x - 30 + i * 7} ${reach.y + 76}h4v15h-4Z`).join('')));
      // はさみ
      g.translate(reach.x, reach.y); g.fillStyle = skin; g.fill(P(ball(8, 14, 25))); g.strokeStyle = '#55606b'; g.lineWidth = 7;
      for (const d of [-1, 1]) { g.save(); g.rotate(d * (0.06 + snip * 0.26) - 0.35); g.beginPath(); g.moveTo(0, 0); g.lineTo(-70, d * 2); g.stroke(); g.restore(); } g.fillStyle = skin; g.fill(P(ball(4, 6, 12))); g.restore();
    });
  }

  /** 待合のいすの人。(0,0) は座るところ */
  function waiting(o, p, i) {
    const k = p.age < 13 ? 0.62 + p.age * 0.02 : 1, [skin] = SKIN[p.face.skin], C = p.age > 60 ? ['#7c6a5a', '#5b4c3f'] : [['#d8573f', '#a83f2c'], ['#3f78a6', '#2c587d'], ['#e0a530', '#b27f1d']][Math.floor(p.face.jaw * 3)], hair = p.hair ?? 'short';
    o.in(0, 0, k);
    o.f('#3a4152', 'M-34 -26H34V20H42V104H12V22H-12V104H-42V20Z'); o.f('#20242e', 'M-48 96h38v14h-38ZM10 96h38v14h-38Z');
    o.f(C[0], 'M-18 -112Q-46 -104 -48 -70L-44 -8H44L48 -70Q46 -104 18 -112Z'); o.f(C[1], 'M18 -112Q46 -104 48 -70L44 -8H16Q28 -60 18 -112Z');
    o.in(0, -150, 0.44 / Math.sqrt(k)); front(o, { ...p, style: hair, hairs: { style: p.age < 13 && !p.woman ? 'bowl' : hair, thin: p.woman ? 0 : Math.max(0, Math.min(0.9, (p.age - 46) / 30)) }, mood: 'calm', down: p.does !== 'sit' }); o.out();
    if (p.does === 'news') { o.f('#e9e4d6', 'M-56 -92L-2 -84L54 -92V-26L-2 -18L-56 -26Z'); o.s('#8d8a80', 3, 'M-2 -84V-18M-48 -78l38 5M-48 -66l38 5M-48 -54l38 5M8 -72l38 -5M8 -60l38 -5'); o.f('#54524c', 'M10 -52l36 -5v22l-36 5Z'); }
    if (p.does === 'book') { o.f('#d14c36', 'M-34 -76L0 -70L34 -76V-32L0 -26L-34 -32Z'); o.s('#fff', 3, 'M0 -70V-26'); }
    if (p.does === 'game') o.f('#50596a', 'M-22 -58h44v26h-44Z');
    o.f(skin, ball(-46 + (p.does === 'news' ? -8 : 14), -52, 9) + ball(46 + (p.does === 'news' ? 8 : -14), -52, 9));
    o.out();
  }
  function catOn(o, c) { o.in(0, 0, c.big); const d = mix(c.coat, '#1a1012', 0.35); o.f(c.coat, 'M-62 0Q-70 -44 -20 -48Q44 -54 62 -20Q68 0 52 0Z'); o.f(d, 'M8 -49Q48 -48 62 -20Q68 0 52 0H20Q44 -24 8 -49Z'); o.f(c.coat, 'M-74 -34L-72 -64L-56 -52H-42L-28 -64L-26 -34Q-28 -14 -50 -14Q-72 -14 -74 -34Z'); o.s(mix(c.coat, '#000000', 0.7), 3, 'M-64 -36q5 5 10 0M-46 -36q5 5 10 0M-53 -27l3 3l3 -3'); o.s(c.coat, 13, 'M54 -8Q30 8 -8 -4'); o.out(); }

  /** 壁の高い窓。木とむかいの建物と季節 */
  function windowOn(o, s) {
    const x = 622, y = 118, w = 158, h = 216, m = s.month, snow = m <= 2 || m === 12, sky = snow ? '#c9d6de' : m === 6 ? '#aebfc4' : m >= 9 ? '#a8d0e6' : '#9fd3e8';
    o.f('#6b4a30', box(x - 12, y - 12, w + 24, h + 24)); o.f(sky, box(x, y, w, h)); o.clip(box(x, y, w, h));
    if (s.tower) { o.f('#8b98a8', box(x + 70, y + 40, 100, 190)); o.f('#dfe8ea', [0, 1, 2, 3, 4].map((i) => box(x + 80, y + 54 + i * 32, 18, 16) + box(x + 108, y + 54 + i * 32, 18, 16) + box(x + 136, y + 54 + i * 32, 18, 16)).join('')); }
    o.f(snow ? '#f4f7f7' : '#7a4c3a', `M${x - 8} ${y + 178}L${x + 40} ${y + 146}L${x + 92} ${y + 178}Z`); o.f('#d9c39c', box(x, y + 176, 84, 60));
    if (s.tree) {
      const g = s.tree, tx = x + 104, ty = y + 222, H = 40 + g * 130, c = m === 4 ? '#f2b3c2' : snow ? '#e9eef0' : m >= 10 ? '#d9862f' : '#4f8a4c', d = mix(c, '#22302a', 0.22);
      o.s('#5b3b28', 6 + g * 12, `M${tx} ${ty}Q${tx - 6} ${ty - H * 0.4} ${tx} ${n(ty - H * 0.7)}M${tx - 2} ${n(ty - H * 0.4)}L${n(tx - 30 * g)} ${n(ty - H * 0.75)}M${tx} ${n(ty - H * 0.5)}L${n(tx + 34 * g)} ${n(ty - H * 0.8)}`);
      const a = 16 + g * 38; if (!snow) { o.f(d, ball(tx + a * 0.5, ty - H * 0.82, a * 0.85)); o.f(c, ball(tx - a * 0.5, ty - H * 0.85, a * 0.8) + ball(tx, ty - H * 1.05, a * 0.85)); } else o.s('#f4f7f7', 3 + g * 4, `M${n(tx - 30 * g)} ${n(ty - H * 0.78)}L${tx - 4} ${n(ty - H * 0.45)}M${n(tx + 34 * g)} ${n(ty - H * 0.83)}L${tx + 4} ${n(ty - H * 0.55)}`);
    }
    if (snow) o.f('#ffffff', Array.from({ length: 16 }, (_, i) => ball(x + ((i * 53 + s.year * 17) % w), y + ((i * 71 + s.year * 29) % h), 3.6)).join(''));
    if (m === 6) o.s('#e8f2f4', 2.5, Array.from({ length: 14 }, (_, i) => `M${x + ((i * 47 + s.year * 13) % w)} ${y + ((i * 61) % h)}l-6 24`).join(''));
    o.out(); o.s('#6b4a30', 8, `M${x + w / 2} ${y}v${h}M${x} ${y + 108}h${w}`);
  }
  const DIGIT = ['M0 0h16v28h-16Z', 'M8 0v28', 'M0 0h16v14h-16v14h16', 'M0 0h16v28h-16M3 14h13', 'M0 0v14h16M16 0v28', 'M16 0h-16v14h16v14h-16', 'M16 0h-16v28h16v-14h-16', 'M0 0h16v28', 'M0 0h16v28h-16ZM0 14h16', 'M16 14h-16v-14h16v28h-16'];

  function room(s) {
    const o = sheet(), W = WALL, M = MIRROR, r = W.x + W.w, b = W.y + W.h, [wall, wallS, dado] = WALLS[s.wall], [fa, fb] = FLOORS[s.floor];
    // 天井と左右の壁
    o.f(mix(dado, '#ffffff', 0.35), `M0 0H900L${r} ${W.y}H${W.x}Z`); o.f(wallS, `M0 0L${W.x} ${W.y}V${b}L0 1200Z`); o.f(mix(wallS, '#20303a', 0.12), `M900 0L${r} ${W.y}V${b}L900 1200Z`);
    o.f(mix(dado, '#6c6a5a', 0.25), `M0 840L${W.x} 724V${b}L0 1200Z`);
    // 床の市松
    o.f(fb, `M0 1200L${W.x} ${b}H${r}L900 1200Z`);
    const X = (u, v) => n(W.x + W.w * u + ((u * 900 - W.x - W.w * u)) * v), Y = (v) => n(b + (1200 - b) * v), V = [0, 0.16, 0.38, 0.67, 1.06];
    let dk = ''; for (let i = 0; i < 4; i++) for (let j = 0; j < 9; j++) if ((i + j) % 2) dk += `M${X(j / 9, V[i])} ${Y(V[i])}L${X((j + 1) / 9, V[i])} ${Y(V[i])}L${X((j + 1) / 9, V[i + 1])} ${Y(V[i + 1])}L${X(j / 9, V[i + 1])} ${Y(V[i + 1])}Z`;
    o.f(fa, dk);
    // 奥の壁（鏡の所はあける）
    const mr = M.x + M.w, mb = M.y + M.h;
    if (s.last) o.f(wall, box(W.x, W.y, W.w, W.h)); else o.f(wall, box(W.x, W.y, W.w, M.y - W.y) + box(W.x, M.y - 1, M.x - W.x, M.h + 2) + box(mr, M.y - 1, r - mr, M.h + 2) + box(W.x, mb, W.w, b - mb));
    let stripes = ''; for (let x = mr + 26; x < r; x += 26) stripes += box(x, W.y, 9, W.h); o.f(wallS, stripes); o.f(dado, box(W.x, mb + 26, W.w, b - mb - 26)); o.f(wallS, box(W.x, mb + 26, W.w, 8));
    if (!s.last) { const e = 15; o.f('#7a5230', box(M.x - e, M.y - e, M.w + 2 * e, e) + box(M.x - e, mb, M.w + 2 * e, e) + box(M.x - e, M.y - 1, e, M.h + 2)); o.f('#5a3a20', box(mr, M.y - 1, e, M.h + 2)); o.f('#a87a4a', box(M.x - e, M.y - e, M.w + 2 * e, 4) + box(M.x - e, M.y - e, 4, M.h + 2 * e)); }
    else { // 開店の日。むかいの鏡は、まだ来ていない
      o.f(mix(wall, '#ffffff', 0.2), box(M.x, M.y, M.w, M.h)); o.f('#4a4038', ball(M.x + 60, M.y + 34, 6) + ball(mr - 60, M.y + 34, 6));
      o.f('#c62f2a', box(150, 210, 320, 130)); o.f('#fff6e0', box(162, 222, 296, 106));
      o.live((g) => { g.save(); g.translate(310, 278); g.scale(-1, 1); g.fillStyle = '#c62f2a'; g.font = '800 76px "Hiragino Mincho ProN","Yu Mincho","Noto Serif JP","Noto Sans JP",serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('祝開店', 0, 0, 270); g.restore(); });
      for (let i = 0; i < 9; i++) { const a = i * 0.7; o.f(['#e25d4a', '#f2c14a', '#f4a6b4', '#ffffff'][i % 4], ball(210 + Math.cos(a) * 62, 560 + Math.sin(a) * 62, 26)); } o.f('#4f8a4c', ball(210, 560, 40)); o.f('#fff6e0', ball(210, 560, 28)); o.s('#7a5230', 9, 'M190 620L150 1000M230 620L270 1000');
    }
    if (!s.back) { // 待合のがわ
      windowOn(o, s);
      const [c1, c2] = CHAIRS[(s.chair + 1 + s.era) % 4]; o.f(c2, 'M78 850Q78 834 94 834H440V1012H78Z'); o.f(c1, 'M70 922H446V964H70Z'); o.f(INK, box(90, 964, 14, 48) + box(410, 964, 14, 48));
      o.aside(0, 260); s.sofa.forEach((p, i) => { o.in(s.helper ? 300 : s.sofa.length > 1 ? 146 + i * 122 : 196, 930, 0.98); waiting(o, p, i); o.out(); });
      if (s.helper) { o.in(134, 730, 0.56); barber(o, s, s.helper, true); o.out(); }
      if (s.cat) { o.in(312, 926, 0.9); if (s.sofa.length < (s.helper ? 1 : 2)) catOn(o, s.cat); o.out(); }
      o.out();
    } else { // 鏡のがわ。台と道具
      o.f('#8c5f39', box(W.x, 846, W.w, 24)); o.f('#6b4526', box(W.x, 870, W.w, b - 870)); o.f('#8c5f39', box(76, 886, 150, 104) + box(240, 886, 150, 104)); o.f('#e0d8c6', ball(151, 936, 8) + ball(315, 936, 8));
      o.aside(0, 200); const J = [['#3d8f86', 26, 66], ['#e8b53b', 22, 50], ['#f6f1e4', 30, 40], ['#c8452f', 20, 58]]; let x = 92; for (let i = 0; i < 4; i++) { const [c, w, h] = J[(i + s.era) % 4]; o.f(c, box(x, 846 - h, w, h) + box(x + w / 2 - 5, 846 - h - 12, 10, 12)); o.f('#ffffff66', box(x + 4, 846 - h + 6, 4, h - 14)); x += w + 12; }
      o.f('#bfe0dc', box(232, 786, 40, 60)); o.s('#3a4452', 5, 'M242 790l-8 -34M254 790l2 -42M263 790l10 -30');
      if (s.tv === 0) { o.f('#8a4f2a', 'M300 790h96q8 0 8 8v48h-112v-48q0 -8 8 -8Z'); o.f('#e9d9ae', ball(330, 820, 17)); o.f('#3a2a20', box(356, 808, 36, 6) + box(356, 822, 36, 6)); }
      if (s.tv === 1) { o.f('#5b3b28', box(292, 752, 118, 94)); o.f('#9fc3c9', 'M302 762h76v66h-76Z'); o.f('#e8d9b8', ball(394, 778, 6) + ball(394, 798, 6)); o.s('#3a4452', 4, 'M340 752l-26 -34M350 752l30 -36'); }
      if (s.tv === 2) { o.f(INK, box(288, 760, 128, 76) + box(336, 836, 32, 10)); o.f('#7fb2c4', box(294, 766, 116, 62)); o.f('#e6c25a', ball(352, 806, 16)); }
      o.out();
      // 時計と、年の入った暦
      o.f('#5a3a20', ball(700, 166, 48)); o.f(PAPER, ball(700, 166, 39)); const h = 9 + s.q * 9, a1 = (h % 12) / 12 * Math.PI * 2, a2 = (h % 1) * Math.PI * 2; o.s(INK, 6, `M700 166L${n(700 + Math.sin(a1) * 21)} ${n(166 - Math.cos(a1) * 21)}`); o.s(INK, 4, `M700 166L${n(700 + Math.sin(a2) * 31)} ${n(166 - Math.cos(a2) * 31)}`);
      o.f(PAPER, box(640, 236, 118, 130)); o.f(['#c8452f', '#2f6f8f', '#4f8a4c'][s.year % 3], box(640, 236, 118, 34)); String(s.year).split('').forEach((c, i) => { o.in(650 + i * 26, 287, 0.92); o.s(INK, 5, DIGIT[+c]); o.out(); }); o.f('#b9b2a2', [0, 1].map((j) => [0, 1, 2, 3, 4, 5].map((i) => box(650 + i * 17, 330 + j * 15, 9, 7)).join('')).join(''));
    }
    // 人。前から見るときは床屋がうしろ、うしろから見るときは床屋が手前
    const G = { x: 552, y: 742 }; o.aside(620, 420);
    
    if (!s.back) { if (s.barber) { o.in(772, 548, 0.95); barber(o, s, s.barber); o.out(); } o.in(G.x, G.y); guest(o, s); o.out(); }
    else { o.in(G.x, G.y); guest(o, s); o.out(); if (s.barber) { o.in(800, 530, 1.1); barber(o, s, s.barber); o.out(); } }
    o.out(); return o.list;
  }
  root.TOKOYA_ART = { R, WALL, MIRROR, EYE, room, play, INK };
})(globalThis);
