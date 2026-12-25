/* 切手のまん中の絵。どれも白黒のこさで描く（engrave.js が線にする）。p は Plate、w × h が絵の大きさ */
(() => {
  'use strict';
  const { through } = globalThis.HORI;
  const mulberry = (a) => () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const box = (x, y, w, h) => { const q = new Path2D(); q.rect(x, y, w, h); return q; };
  const disc = (x, y, r, s = r, turn = 0) => { const q = new Path2D(); q.ellipse(x, y, r, s, turn, 0, 7); return q; };
  const poly = (...a) => { const q = new Path2D(); a.forEach(([x, y], i) => (i ? q.lineTo(x, y) : q.moveTo(x, y))); q.closePath(); return q; };
  const open = (...a) => { const q = new Path2D(); a.forEach(([x, y], i) => (i ? q.lineTo(x, y) : q.moveTo(x, y))); return q; };
  const curve = (...a) => through(a, false);
  const mix = (a, b, t) => a + (b - a) * t;
  const all = (p) => box(0, 0, p.w, p.h);

  // ---------- 顔。左をむいた横顔。頭のてっぺんが 0、あごが 1 ----------
  function head(p, pic) {
    const f = pic.face, age = pic.age, young = Math.max(0, Math.min(1, (20 - age) / 14)), old = Math.max(0, Math.min(1, (age - 42) / 34));
    const N = mix(0.05 + f.nose * 0.13, 0.035, young) + old * 0.02, C = f.chin, beard = f.beard && age > 24 ? f.beard : 0;
    const low = young * 0.07; // 子どもは、目も鼻も下にある
    const face = [
      [0.52, 0], [0.27, 0.07], [0.15, 0.22], [0.135 - young * 0.02, 0.33 + low], [0.12 - f.brow * 0.025 * (1 - young), 0.385 + low], [0.165, 0.45 + low],
      [0.135 - N * 0.45, 0.545 + low * 0.7], [0.125 - N, 0.615 + low * 0.6 + old * 0.012], [0.118 - N * 0.75, 0.65 + low * 0.55 + old * 0.012], [0.155, 0.672 + low * 0.5, 1],
      [0.128 + old * 0.014, 0.715 + low * 0.4], [0.118 + old * 0.016, 0.742 + low * 0.3], [0.158, 0.76 + low * 0.3, 1], [0.13 + old * 0.012, 0.79 + low * 0.2], [0.165, 0.835 + low * 0.15],
      [0.14 - C * 0.03 + young * 0.03, 0.91], [0.18 - C * 0.02, 0.975], [0.29, 1.005 + old * 0.03], [0.42, 0.97 + old * 0.07], [0.455, 1.1], [0.43, 1.3], [0.95, 1.3], [0.86, 1.02], [0.9, 0.8], [0.98, 0.5], [0.93, 0.22], [0.76, 0.05],
    ];
    const skin = through(face);
    p.fill(skin, p.grad(0.05, 0.4, 1, 0.75, 0.05, 0.12, 0.3, 0.55), 0);
    p.inside(skin, () => {
      p.soft(disc(0.46, 0.9, 0.24, 0.1, -0.35), 0.42, 0.05);
      p.soft(disc(0.62, 1.18, 0.3, 0.2), 0.5, 0.07);
      p.soft(disc(0.215, 0.43 + low, 0.075, 0.035), 0.5, 0.02);
      p.soft(disc(0.33, 0.66 + low * 0.4, 0.05, 0.09, 0.5), 0.2 + old * 0.15, 0.035);
      p.soft(disc(0.17, 0.665 + low * 0.5, 0.03, 0.012), 0.6, 0.01);
      if (young) p.soft(disc(0.3, 0.72, 0.07, 0.055), 0.3, 0.03);
    });
    // 目・まゆ・口・耳
    p.fill(through([[0.185, 0.465 + low], [0.215, 0.445 + low], [0.27, 0.468 + low], [0.225, 0.485 + low]]), 0.05);
    p.fill(disc(0.212, 0.466 + low, 0.015 + young * 0.004, 0.021), 1);
    p.line(curve([0.18, 0.462 + low], [0.215, 0.438 + low], [0.28, 0.468 + low]), 0.014);
    p.line(curve([0.155, 0.405 + low], [0.21, 0.375 + low - f.brow * 0.012], [0.3, 0.4 + low]), 0.016 + f.brow * 0.014 * (1 - young) + old * 0.006, 0.95);
    p.line(curve([0.155, 0.76 + low * 0.3], [0.2, 0.757 + low * 0.3 - young * 0.008], [0.235, 0.768 + low * 0.3 + old * 0.012]), 0.011);
    p.line(curve([0.165, 0.668 + low * 0.5], [0.19, 0.64 + low * 0.5], [0.182, 0.615 + low * 0.5]), 0.009, 0.8);
    const lines = Math.round(old * 6);
    const W = [[[0.29, 0.47], [0.35, 0.455]], [[0.285, 0.49], [0.345, 0.505]], [[0.2, 0.655], [0.255, 0.7], [0.262, 0.77]], [[0.21, 0.5], [0.25, 0.52], [0.29, 0.51]], [[0.2, 0.25], [0.28, 0.235], [0.36, 0.25]], [[0.19, 0.3], [0.27, 0.285], [0.35, 0.3]]];
    for (const l of W.slice(0, lines)) p.line(curve(...l), 0.009, 0.75);
    const ear = through([[0.52, 0.47], [0.585, 0.44], [0.62, 0.5], [0.585, 0.6], [0.54, 0.65], [0.515, 0.58]]);
    p.fill(ear, 0.12, 0); p.line(ear, 0.012, 0.9); p.line(curve([0.545, 0.5], [0.585, 0.485], [0.58, 0.56], [0.55, 0.6]), 0.01, 0.8);
    p.line(through(face.slice(1, 19), false), 0.012, 1);
    // かみ。年をとると、うすく、白くなる
    const grey = 0.92 - old * 0.5 - (f.id % 3) * 0.1, bald = old > 0.45 && f.hair < 2;
    {
      const front = bald ? 0.56 : 0.24, back = f.hair === 3 ? 1.12 : 0.92;
      const hair = bald
        ? [[0.5, 0.42], [0.56, 0.33], [0.72, 0.28], [0.92, 0.27], [1.0, 0.48], [0.95, 0.76], [0.85, 0.9], [0.74, 0.82], [0.66, 0.66], [0.63, 0.46], [0.56, 0.42], [0.53, 0.5]]
        : [[front, 0.27], [0.17 + f.hair * 0.015, 0.16], [0.24, 0.03], [0.5, -0.055], [0.8, -0.01], [1.0, 0.2], [1.04, 0.5], [0.97, 0.8], [0.86 + (f.hair === 3 ? 0.12 : 0), back], [0.72, 0.84], [0.655, 0.66], [0.64, 0.47], [0.54, 0.42], [0.47, 0.44], [0.46, 0.36], [0.42, 0.26]];
      const shape = through(hair);
      p.fill(shape, p.grad(0.2, 0, 1, 0.9, grey * 0.75, grey * 0.45, grey, Math.min(1, grey * 1.2)), 62);
      p.inside(shape, () => { for (let i = 0; i < 11; i++) p.line(curve([0.25 + i * 0.07, -0.05], [0.5 + i * 0.055, 0.2 + i * 0.02], [0.62 + i * 0.05, 0.9]), 0.008, i % 3 ? Math.min(1, grey + 0.2) : 0.1); });
      p.line(shape, 0.01, 0.8);
      if (!bald && f.hair !== 3) p.fill(poly([0.49, 0.42], [0.56, 0.42], [0.535, 0.6 + (age > 24 ? 0.08 : 0)], [0.5, 0.58]), grey, 90);
    }
    if (beard) {
      const g = Math.max(0.35, 0.95 - old * 0.62), long = beard === 1 ? 0 : beard === 2 ? 0.1 : 0.32;
      if (beard > 1) {
        const b = through([[0.53, 0.6], [0.49, 0.74], [0.35, 0.78], [0.24, 0.81], [0.155, 0.83], [0.11, 0.93], [0.14, 1.02 + long * 0.6], [0.24, 1.08 + long], [0.38, 1.05 + long * 0.6], [0.5, 0.93], [0.56, 0.75]]);
        p.fill(b, p.grad(0.1, 0.8, 0.55, 1.1, g * 0.5, g, g * 0.9), 78); p.line(b, 0.01, 0.8);
        p.inside(b, () => { for (let i = 0; i < 9; i++) p.line(curve([0.18 + i * 0.045, 0.78], [0.14 + i * 0.045, 0.95], [0.2 + i * 0.03, 1.3]), 0.007, i % 2 ? 1 : 0.1); });
      }
      const m = through([[0.135, 0.675], [0.2, 0.672], [0.3, 0.72 + (beard === 1 ? -0.02 : 0.02)], [0.36, beard === 1 ? 0.66 : 0.8, 1], [0.27, 0.765], [0.17, 0.745], [0.1, 0.735]]);
      p.fill(m, g, 20); p.line(m, 0.008, 0.9);
    }
  }
  function crown(p, big) {
    const s = big ? 1.42 : 1, y = big ? 0.42 : 0.16;
    p.at(0.56, y, s, -0.08, () => {
      const c = poly([-0.42, 0.02], [-0.47, -0.27], [-0.29, -0.13], [-0.21, -0.34], [-0.06, -0.15], [0.03, -0.39], [0.13, -0.15], [0.28, -0.34], [0.34, -0.13], [0.52, -0.27], [0.46, 0.02]);
      p.fill(c, p.grad(-0.4, 0, 0.5, 0, 0.05, 0.25, 0.1, 0.55), 90); p.line(c, 0.018);
      const band = through([[-0.43, 0], [0, 0.045], [0.47, 0], [0.46, 0.09], [0, 0.14], [-0.41, 0.09]]);
      p.fill(band, p.grad(-0.4, 0, 0.5, 0, 0.15, 0.5, 0.85), 0); p.line(band, 0.014);
      for (const [x, r] of [[-0.25, 0.026], [-0.02, 0.036], [0.24, 0.026]]) { p.fill(disc(x, 0.07 + (x ? 0 : 0.01), r), 0.0); p.line(disc(x, 0.07, r), 0.01); }
      for (const [x, v] of [[-0.47, -0.29], [-0.21, -0.365], [0.03, -0.415], [0.28, -0.365], [0.52, -0.29]]) { p.fill(disc(x, v, 0.03), 0.1); p.line(disc(x, v, 0.03), 0.012); }
    });
  }
  function dress(p, pic) {
    const f = pic.face;
    const body = through([[-0.42, 1.95], [-0.38, 1.6], [-0.1, 1.38], [0.36, 1.22, 1], [0.5, 1.33], [0.9, 1.12, 1], [1.25, 1.32], [1.62, 1.5], [1.78, 1.95]]);
    p.fill(body, p.grad(-0.4, 1.3, 1.6, 1.8, 0.45, 0.78, 0.95), 118); p.line(body, 0.016);
    p.inside(body, () => {
      if (pic.suit || pic.hat === 'none') {
        p.fill(poly([0.3, 1.2], [0.0, 1.95], [0.32, 1.95], [0.5, 1.3]), 0.02); p.fill(poly([0.25, 1.36], [0.36, 1.36], [0.36, 1.95], [0.12, 1.95]), pic.suit ? 0.9 : 0.5, 30);
        p.line(open([0.42, 1.26], [0.62, 1.5], [0.34, 1.95]), 0.014, 0.05); p.line(open([0.26, 1.3], [-0.08, 1.6], [0.02, 1.95]), 0.014, 0.05);
      } else if (pic.hat === 'veil') {
        p.fill(body, p.grad(-0.4, 1.3, 1.6, 1.8, 0.05, 0.2, 0.35), 118); for (let i = 0; i < 9; i++) p.fill(disc(0.2 + i * 0.1, 1.5 + Math.sin(i / 2.6) * 0.09, 0.03), 0.6);
      } else if (pic.hat === 'cook') {
        p.fill(body, p.grad(-0.4, 1.3, 1.6, 1.8, 0.04, 0.12, 0.4), 90); for (let i = 0; i < 3; i++) for (const x of [0.1, 0.38]) p.fill(disc(x - i * 0.03, 1.5 + i * 0.16, 0.028), 0.9);
      } else {
        const sash = poly([0.75, 1.1], [1.0, 1.15], [0.12, 1.95], [-0.2, 1.95]); p.fill(sash, 0.1, 40); p.line(sash, 0.014);
        for (let i = 0; i < 2 + f.dress; i++) { const x = 0.78 + i * 0.2; p.fill(box(x - 0.035, 1.5, 0.07, 0.1), 0.15, 90); p.fill(disc(x, 1.67, 0.062), 0.02); p.line(disc(x, 1.67, 0.062), 0.014); }
        for (let i = 0; i < 7; i++) p.line(open([1.18 + i * 0.055, 1.38 + i * 0.03], [1.24 + i * 0.06, 1.56 + i * 0.03]), 0.022, 0.05);
      }
      const col = through([[0.34, 1.13], [0.6, 1.24], [0.93, 1.06], [0.98, 1.2], [0.64, 1.4], [0.33, 1.27]]);
      p.fill(col, pic.hat === 'veil' ? 0.1 : p.grad(0.3, 1.1, 1, 1.3, 0.0, 0.3)); p.line(col, 0.014);
    });
  }
  function portrait(p, pic, x = p.w * 0.27, y = p.h * 0.24, s = p.h * 0.5) {
    p.at(x, y, s, 0, () => {
      dress(p, pic); head(p, pic);
      if (pic.hat === 'crown') crown(p, false);
      if (pic.hat === 'big') crown(p, true);
      if (pic.hat === 'cook') {
        const c = through([[0.2, 0.14], [0.08, -0.12], [0.24, -0.34], [0.46, -0.3], [0.62, -0.42], [0.84, -0.33], [1.06, -0.24], [1.08, 0], [0.98, 0.16], [0.6, 0.2]]);
        p.fill(c, p.grad(0, 0, 1.1, 0, 0.0, 0.08, 0.4), 90); p.line(c, 0.014);
        for (const a of [0.35, 0.55, 0.78]) p.line(curve([a, 0.1], [a - 0.02, -0.08], [a + 0.02, -0.22]), 0.01, 0.7);
        const b = through([[0.17, 0.12], [0.6, 0.19], [1.0, 0.13], [1.0, 0.27], [0.6, 0.33], [0.17, 0.25]]); p.fill(b, p.grad(0, 0, 1.1, 0, 0.02, 0.35), 0); p.line(b, 0.012);
      }
      if (pic.hat === 'veil') {
        const v = through([[0.34, -0.03], [0.7, -0.1], [1.05, 0.15], [1.2, 0.7], [1.5, 1.5], [1.4, 1.95], [0.95, 1.95], [1.0, 1.2], [0.86, 0.6], [0.62, 0.18]]);
        p.fill(v, p.grad(0.3, 0, 1.5, 0, 0.05, 0.3, 0.12), 80); p.line(v, 0.012, 0.8);
        for (let i = 0; i < 6; i++) { p.fill(disc(0.33 + i * 0.1, -0.01 - Math.sin(i / 1.9) * 0.05, 0.05), 0.02); p.line(disc(0.33 + i * 0.1, -0.01 - Math.sin(i / 1.9) * 0.05, 0.05), 0.01); }
      }
    });
  }
  const backdrop = (p, a = 0.32, b = 0.62) => p.fill(all(p), p.ball(p.w * 0.42, p.h * 0.42, Math.max(p.w, p.h) * 0.75, a, a, b), 0);

  // ---------- 土地 ----------
  function sky(p, to, clouds = 2, seed = 5) {
    p.fill(all(p), p.grad(0, 0, 0, to, 0.42, 0.24, 0.05), 0);
    const r = mulberry(seed);
    for (let i = 0; i < clouds; i++) {
      const x = p.w * (0.15 + 0.7 * ((i + r() * 0.6) / Math.max(1, clouds - 0.4))), y = to * (0.18 + r() * 0.34), s = p.w * (0.07 + r() * 0.04);
      const c = new Path2D(); c.rect(x - s * 1.3, y, s * 2.6, s * 0.3);
      for (const [a, b, q] of [[-1.3, 0, 0.3], [-0.75, -0.18, 0.42], [-0.05, -0.36, 0.58], [0.7, -0.14, 0.44], [1.3, 0.02, 0.28]]) { c.moveTo(x + s * (a + q), y + s * b); c.arc(x + s * a, y + s * b, s * q, 0, 7); }
      p.inside(box(x - s * 2, y - s * 2, s * 4, s * 2.24), () => p.fill(c, p.grad(0, y - s, 0, y + s * 0.3, 0, 0, 0.2)));
    }
  }
  function hills(p, base, seed, v = 0.3) {
    const r = mulberry(seed), a = [];
    for (let i = -1; i <= 7; i++) a.push([(p.w * i) / 6, base - p.h * (0.03 + r() * 0.13)]);
    const q = through([...a, [p.w * 1.2, p.h, 1], [-p.w * 0.2, p.h, 1]]);
    p.fill(q, p.grad(0, base - p.h * 0.15, 0, base + p.h * 0.1, v, v * 0.6), 28); p.line(q, 1.4, 0.7);
  }
  function sea(p, y, seed = 3, foot = p.h) {
    p.fill(box(0, y, p.w, foot - y), p.grad(0, y, 0, foot, 0.3, 0.55, 0.72), 0);
    const r = mulberry(seed);
    for (let i = 0; i < 46; i++) { const t = r(), v = y + 4 + t * t * (foot - y), x = r() * p.w, l = 6 + t * 34; p.line(curve([x - l, v], [x, v - 2 - t * 3], [x + l, v]), 1 + t * 1.8, 0.02); }
    p.line(open([0, y], [p.w, y]), 1.4, 0.9);
  }
  function tree(p, x, y, s) {
    p.fill(poly([x - s * 0.06, y], [x + s * 0.06, y], [x + s * 0.04, y - s * 0.5], [x - s * 0.04, y - s * 0.5]), 0.9, 90);
    const c = through([[x - s * 0.34, y - s * 0.42], [x - s * 0.36, y - s * 0.75], [x - s * 0.1, y - s * 1.08], [x + s * 0.22, y - s * 0.98], [x + s * 0.38, y - s * 0.62], [x + s * 0.18, y - s * 0.38]]);
    p.fill(c, p.ball(x, y - s * 0.7, s * 0.5, 0.25, 0.55, 0.95), 130); p.line(c, 1.2, 0.9);
  }
  function house(p, x, y, s, lit = 0) {
    p.fill(box(x - s * 0.5, y - s * 0.55, s, s * 0.55), p.grad(x - s / 2, 0, x + s / 2, 0, 0.05, 0.3), 90); p.line(box(x - s * 0.5, y - s * 0.55, s, s * 0.55), 1.3);
    const r = poly([x - s * 0.62, y - s * 0.52], [x - s * 0.32, y - s * 0.95], [x + s * 0.32, y - s * 0.95], [x + s * 0.62, y - s * 0.52]); p.fill(r, 0.72, 65); p.line(r, 1.3);
    p.fill(box(x - s * 0.1, y - s * 0.32, s * 0.2, s * 0.32), 0.95); for (const k of [-0.32, 0.24]) p.fill(box(x + s * k, y - s * 0.4, s * 0.13, s * 0.16), lit ? 0 : 0.85);
  }

  // ---------- 塔 ----------
  function towerShape(p, kind, H) {
    // 足もとのまん中が 0,0。H が高さ
    const a = H * 0.13, b = H * 0.085;
    const body = poly([-a, 0], [-b, -H * 0.76], [b, -H * 0.76], [a, 0]);
    p.fill(body, p.grad(-a, 0, a, 0, 0.12, 0.05, 0.4, 0.82), 0); p.line(body, 1.8);
    p.inside(body, () => {
      if (kind === 'todai') for (const y of [0.16, 0.44]) p.fill(poly([-a, -H * y], [a, -H * y], [a, -H * (y + 0.14)], [-a, -H * (y + 0.14)]), p.grad(-a, 0, a, 0, 0.7, 0.55, 1), 0);
      else for (let i = 0; i < 17; i++) { const y = -H * 0.045 * i; p.line(open([-a, y], [a, y]), 0.8, 0.6); for (let k = -3; k < 4; k++) p.line(open([(k + (i % 2) / 2) * a * 0.36, y], [(k + (i % 2) / 2) * a * 0.36, y - H * 0.045]), 0.7, 0.5); }
      for (const y of [0.3, 0.6]) p.fill(box(-H * 0.018, -H * (y + 0.05), H * 0.036, H * 0.07), 1);
      p.fill(through([[-H * 0.035, 0], [-H * 0.035, -H * 0.07], [0, -H * 0.1], [H * 0.035, -H * 0.07], [H * 0.035, 0]]), 1);
    });
    const deck = box(-b * 1.5, -H * 0.79, b * 3, H * 0.03); p.fill(deck, 0.35); p.line(deck, 1.6);
    if (kind === 'tokei') {
      const c = box(-b * 1.2, -H * 0.965, b * 2.4, H * 0.175); p.fill(c, p.grad(-b, 0, b, 0, 0.1, 0.5), 90); p.line(c, 1.7);
      p.fill(disc(0, -H * 0.878, b * 0.84), 0); p.line(disc(0, -H * 0.878, b * 0.84), 2.2); p.line(open([0, -H * 0.878], [0, -H * 0.93]), 2.2); p.line(open([0, -H * 0.878], [b * 0.45, -H * 0.862]), 2.6);
    } else {
      for (const x of [-1, -0.34, 0.34, 1]) p.line(open([x * b * 0.95, -H * 0.79], [x * b * 0.95, -H * 0.93]), 2.6);
      if (kind === 'kane') { const c = through([[-b * 0.55, -H * 0.81, 1], [-b * 0.36, -H * 0.86], [-b * 0.22, -H * 0.91], [b * 0.22, -H * 0.91], [b * 0.36, -H * 0.86], [b * 0.55, -H * 0.81, 1]]); p.fill(c, p.grad(-b, 0, b, 0, 0.3, 0.95), 0); p.fill(disc(0, -H * 0.8, b * 0.12), 1); }
      else { p.fill(box(-b * 0.5, -H * 0.91, b, H * 0.11), 0.02); p.fill(disc(0, -H * 0.86, b * 0.26), 0.8); }
      p.line(box(-b * 1.15, -H * 0.945, b * 2.3, H * 0.018), 2);
    }
    const top = -H * (kind === 'tokei' ? 0.965 : 0.94), roof = poly([-b * 1.4, top], [0, top - H * 0.15], [b * 1.4, top]); p.fill(roof, p.grad(-b, 0, b, 0, 0.5, 0.95), 70); p.line(roof, 1.6); p.line(open([0, top - H * 0.15], [0, top - H * 0.21]), 2);
  }
  function tower(p, pic) {
    const { w, h } = p, ground = h * 0.8;
    sky(p, ground, 3, 11); hills(p, ground, 21, 0.28);
    if (pic.land === 'shima' || pic.land === 'misaki') { sea(p, h * 0.72); const g = through([[-w * 0.1, h * 0.84], [w * 0.2, h * 0.79], [w * 0.5, h * 0.775], [w * 0.86, h * 0.8], [w * 1.1, h * 0.86], [w * 1.1, h * 1.1, 1], [-w * 0.1, h * 1.1, 1]]); p.fill(g, p.grad(0, h * 0.77, 0, h, 0.12, 0.6), 18); p.line(g, 1.6); }
    else { const g = through([[-w * 0.1, h * 0.8], [w * 0.4, h * 0.775], [w * 1.1, h * 0.81], [w * 1.1, h * 1.1, 1], [-w * 0.1, h * 1.1, 1]]); p.fill(g, p.grad(0, h * 0.77, 0, h, 0.12, 0.55), 12); p.line(g, 1.5); tree(p, w * 0.12, h * 0.83, h * 0.16); }
    if (pic.stage === 3) {
      house(p, w * 0.12, h * 0.8, h * 0.17); 
      p.at(w * 0.94, h * 0.83, 1, -Math.PI / 2 - 0.02, () => towerShape(p, pic.tower, w * 0.68));
      folk(p, w * 0.08, h * 0.97, h * 0.14); folk(p, w * 0.15, h * 0.98, h * 0.13, true); return;
    }
    house(p, w * 0.84, h * 0.85, h * 0.12);
    const H = h * 0.64, foot = h * 0.86;
    if (pic.stage === 1) {
      for (const c of p.all) { c.save(); c.beginPath(); c.rect(0, foot - H * 0.38, w, H); c.clip(); }
      p.at(w * 0.48, foot, 1, 0, () => towerShape(p, pic.tower, H)); for (const c of p.all) c.restore();
      const y = foot - H * 0.38; p.fill(box(w * 0.48 - H * 0.115, y - 5, H * 0.23, 6), 0.1); p.line(box(w * 0.48 - H * 0.115, y - 5, H * 0.23, 6), 1.4);
      for (const x of [-0.24, -0.15, 0.15, 0.24]) p.line(open([w * 0.48 + H * x, foot], [w * 0.48 + H * x, y - H * 0.3]), 3);
      for (let i = 0; i < 5; i++) { const v = foot - H * (0.08 + i * 0.14); for (const s of [-1, 1]) { p.line(open([w * 0.48 + s * H * 0.12, v], [w * 0.48 + s * H * 0.27, v]), 3.4); p.line(open([w * 0.48 + s * H * 0.15, v], [w * 0.48 + s * H * 0.24, v - H * 0.14]), 1.5, 0.8); } }
      p.line(open([w * 0.48 + H * 0.15, y - H * 0.28], [w * 0.48 - H * 0.02, y - H * 0.28]), 3); p.line(open([w * 0.48, y - H * 0.28], [w * 0.48, y - H * 0.12]), 1.4); p.fill(box(w * 0.48 - 9, y - H * 0.12, 18, 11), 0.7);
      folk(p, w * 0.48 - H * 0.2, y + H * 0.01 + 6, h * 0.1); folk(p, w * 0.2, h * 0.93, h * 0.13, true);
    } else {
      p.at(w * 0.48, foot, 1, pic.tilt, () => towerShape(p, pic.tower, H));
      p.fill(through([[w * 0.48 - H * 0.2, foot + 5], [w * 0.48 - H * 0.06, foot - 5], [w * 0.48 + H * 0.12, foot - 4], [w * 0.48 + H * 0.24, foot + 7], [w * 0.48, foot + 12]]), 0.55, 10);
      folk(p, w * 0.2, h * 0.94, h * 0.13, true); folk(p, w * 0.28, h * 0.95, h * 0.12);
    }
  }
  /** 小さな人。うしろ姿 */
  function folk(p, x, y, s, hat) {
    const b = through([[x - s * 0.17, y - s * 0.08], [x - s * 0.15, y - s * 0.55], [x, y - s * 0.7], [x + s * 0.15, y - s * 0.55], [x + s * 0.17, y - s * 0.08]]);
    p.fill(b, 0.88, 90); p.line(open([x - s * 0.08, y - s * 0.1], [x - s * 0.08, y]), s * 0.08); p.line(open([x + s * 0.08, y - s * 0.1], [x + s * 0.08, y]), s * 0.08);
    p.fill(disc(x, y - s * 0.82, s * 0.12), 0.35); p.line(disc(x, y - s * 0.82, s * 0.12), 1.2);
    if (hat) { p.fill(box(x - s * 0.2, y - s * 0.92, s * 0.4, s * 0.05), 1); p.fill(box(x - s * 0.12, y - s * 1.06, s * 0.24, s * 0.16), 1); }
  }

  // ---------- 動物 ----------
  const BEASTS = {
    roba(p) {
      for (const [x, v] of [[-0.3, 0.75], [0.36, 0.75], [-0.2, 0.4], [0.27, 0.4]]) { const l = through([[x - 0.06, 0.05], [x - 0.035, 0.32], [x - 0.04, 0.56], [x + 0.045, 0.56], [x + 0.03, 0.32], [x + 0.07, 0.05]]); p.fill(l, v, 90); p.line(l, 0.012); p.fill(box(x - 0.045, 0.53, 0.1, 0.05), 1); }
      const b = through([[-0.42, -0.12], [-0.2, -0.24], [0.1, -0.2], [0.36, -0.22], [0.47, -0.02], [0.4, 0.17], [0.05, 0.22], [-0.3, 0.17]]); p.fill(b, p.ball(0, -0.05, 0.55, 0.1, 0.35, 0.8), 0); p.line(b, 0.014);
      p.line(curve([0.45, -0.1], [0.56, 0.05], [0.53, 0.3]), 0.03); p.fill(disc(0.53, 0.33, 0.035, 0.07), 1);
      const n = through([[-0.2, -0.2], [-0.42, -0.55], [-0.58, -0.66], [-0.66, -0.5], [-0.52, -0.2], [-0.4, 0.06]]); p.fill(n, p.grad(-0.6, 0, -0.2, 0, 0.2, 0.55), 40); p.line(n, 0.014);
      for (const [x, a] of [[-0.5, 0.25], [-0.58, -0.12]]) p.at(x, -0.68, 1, a, () => { const e = through([[-0.05, 0.04], [-0.07, -0.17], [0, -0.36, 1], [0.06, -0.16], [0.05, 0.04]]); p.fill(e, 0.35, 90); p.line(e, 0.012); p.fill(through([[-0.02, 0], [-0.025, -0.15], [0, -0.27, 1], [0.02, -0.14], [0.02, 0]]), 0.9); });
      const h = through([[-0.46, -0.66], [-0.62, -0.7], [-0.78, -0.54], [-0.95, -0.36], [-0.97, -0.26], [-0.88, -0.2], [-0.72, -0.3], [-0.54, -0.4]]); p.fill(h, p.grad(-1, 0, -0.5, 0, 0.02, 0.15, 0.4), 40); p.line(h, 0.014);
      p.fill(disc(-0.69, -0.52, 0.028), 1); p.fill(disc(-0.92, -0.31, 0.014, 0.02), 1); p.line(curve([-0.94, -0.23], [-0.86, -0.25], [-0.8, -0.28]), 0.01);
      for (let i = 0; i < 9; i++) p.line(open([-0.5 + i * 0.035, -0.62 + i * 0.05], [-0.42 + i * 0.035, -0.68 + i * 0.05]), 0.022);
    },
    hitsuji(p) {
      for (const [x, v] of [[-0.24, 0.95], [0.3, 0.95], [-0.12, 0.7], [0.2, 0.7]]) p.fill(poly([x - 0.035, 0.15], [x + 0.035, 0.15], [x + 0.03, 0.55], [x - 0.03, 0.55]), v, 90);
      const a = []; for (let i = 0; i < 26; i++) { const t = (i / 26) * Math.PI * 2, r = i % 2 ? 1 : 0.9; a.push([0.06 + Math.cos(t) * 0.52 * r, -0.08 + Math.sin(t) * 0.36 * r]); }
      const b = through(a); p.fill(b, p.ball(0, -0.12, 0.62, 0, 0.08, 0.45), 0); p.line(b, 0.014);
      const r = mulberry(4); for (let i = 0; i < 26; i++) { const x = -0.36 + r() * 0.84, y = -0.34 + r() * 0.52; if (((x - 0.06) / 0.5) ** 2 + ((y + 0.08) / 0.32) ** 2 < 0.85) p.line(curve([x - 0.05, y], [x - 0.02, y - 0.05], [x + 0.03, y - 0.03], [x + 0.02, y + 0.02]), 0.012, 0.85); }
      const h = through([[-0.4, -0.42], [-0.56, -0.38], [-0.72, -0.16], [-0.68, -0.05], [-0.54, -0.06], [-0.4, -0.18]]); p.fill(h, p.grad(-0.7, 0, -0.4, 0, 0.6, 0.95), 50); p.line(h, 0.012);
      p.fill(disc(-0.56, -0.25, 0.028), 0); p.fill(disc(-0.565, -0.25, 0.014), 1); const e = through([[-0.4, -0.34], [-0.3, -0.3], [-0.24, -0.2], [-0.36, -0.24]]); p.fill(e, 0.8); p.line(e, 0.01);
      const t = through([[-0.52, -0.4], [-0.5, -0.53], [-0.38, -0.54], [-0.3, -0.42], [-0.4, -0.36]]); p.fill(t, 0.05); p.line(t, 0.012);
    },
    kani(p) {
      for (const s of [-1, 1]) {
        for (let i = 0; i < 4; i++) p.line(curve([s * 0.3, 0.05 + i * 0.04], [s * (0.56 + i * 0.02), -0.06 + i * 0.09], [s * (0.68 - i * 0.03), 0.28 + i * 0.07]), 0.05 - i * 0.004, 0.85);
        p.line(curve([s * 0.3, -0.06], [s * 0.52, -0.14], [s * 0.54, -0.32]), 0.075, 0.8);
        const c = through([[s * 0.52, -0.3], [s * 0.4, -0.44], [s * 0.42, -0.66, 1], [s * 0.54, -0.5], [s * 0.66, -0.7, 1], [s * 0.72, -0.46], [s * 0.62, -0.32]]); p.fill(c, p.ball(s * 0.55, -0.45, 0.24, 0.1, 0.5, 0.9), 40); p.line(c, 0.014);
        p.line(open([s * 0.1, -0.2], [s * 0.12, -0.34]), 0.025); p.fill(disc(s * 0.12, -0.36, 0.045), 0); p.line(disc(s * 0.12, -0.36, 0.045), 0.012); p.fill(disc(s * 0.115, -0.36, 0.02), 1);
      }
      const b = through([[-0.38, -0.05], [-0.26, -0.22], [0, -0.26], [0.26, -0.22], [0.38, -0.05], [0.26, 0.2], [0, 0.26], [-0.26, 0.2]]); p.fill(b, p.ball(0, -0.05, 0.42, 0.08, 0.4, 0.9), 0); p.line(b, 0.016);
      p.line(curve([-0.1, 0.1], [0, 0.14], [0.1, 0.1]), 0.014); for (const [x, y] of [[-0.18, -0.08], [0.16, -0.1], [0.02, -0.14]]) p.fill(disc(x, y, 0.025), 0.8);
    },
    tori(p) {
      p.line(curve([-1, 0.46], [-0.2, 0.36], [0.4, 0.44], [1.05, 0.34]), 0.07, 0.85); for (const [x, y, a] of [[0.72, 0.3, -0.6], [-0.75, 0.33, 0.5]]) p.at(x, y, 1, a, () => { const l = through([[0, 0.05, 1], [-0.07, -0.1], [0, -0.26, 1], [0.07, -0.1]]); p.fill(l, 0.45, 90); p.line(l, 0.01); });
      const t = poly([0.24, 0.02], [0.82, 0.3], [0.74, 0.44], [0.12, 0.24]); p.fill(t, 0.85, 25); p.line(t, 0.012);
      const b = through([[-0.42, -0.36], [-0.32, -0.56], [-0.12, -0.56], [0, -0.36], [0.24, -0.14], [0.34, 0.12], [0.1, 0.3], [-0.2, 0.26], [-0.4, 0.02]]); p.fill(b, p.ball(-0.12, -0.08, 0.6, 0, 0.18, 0.6), 0); p.line(b, 0.014);
      const w = through([[-0.12, -0.18], [0.12, -0.16], [0.36, 0.08], [0.58, 0.24, 1], [0.2, 0.22], [-0.08, 0.06]]); p.fill(w, p.grad(-0.1, -0.2, 0.5, 0.2, 0.45, 0.9), 35); p.line(w, 0.012); for (let i = 0; i < 4; i++) p.line(curve([-0.04 + i * 0.06, -0.06 + i * 0.05], [0.16 + i * 0.06, 0.05 + i * 0.03], [0.4 + i * 0.03, 0.18 + i * 0.01]), 0.012, 0.05);
      p.fill(poly([-0.4, -0.45], [-0.62, -0.36], [-0.38, -0.34]), 0.9); p.fill(disc(-0.25, -0.44, 0.035), 0); p.fill(disc(-0.255, -0.44, 0.022), 1);
      for (const [x, y] of [[-0.3, -0.62], [-0.22, -0.68], [-0.12, -0.66]]) p.line(curve([-0.22, -0.54], [x, y], [x + 0.06, y - 0.08]), 0.016);
      for (const x of [-0.12, 0.04]) p.line(open([x, 0.26], [x, 0.4]), 0.022);
    },
  };
  function animal(p, pic) {
    const { w, h } = p, y = h * 0.74, bird = pic.animal === 'tori';
    if (pic.animal === 'kani') { sky(p, h * 0.42, 2, 8); sea(p, h * 0.42, 6, h * 0.66); const g = through([[-20, h * 0.66], [w * 0.5, h * 0.61], [w * 1.1, h * 0.67], [w * 1.1, h * 1.1, 1], [-20, h * 1.1, 1]]); p.fill(g, p.grad(0, h * 0.6, 0, h, 0.05, 0.3), 0); p.line(g, 1.2, 0.7); }
    else { sky(p, y, 3, 31); hills(p, y, 9, 0.25); if (!bird) { p.fill(box(0, y, w, h - y), p.grad(0, y, 0, h, 0.15, 0.5), 8); const r = mulberry(2); for (let i = 0; i < 40; i++) { const gx = r() * w, gy = y + 8 + r() * (h - y); p.line(open([gx - 3, gy - 9], [gx, gy], [gx + 4, gy - 10]), 1.3, 0.85); } } }
    if (pic.many) {
      const r = mulberry(7);
      const list = []; for (let i = 0; i < 15; i++) list.push([((i * 0.382 + r() * 0.12) % 1) * w * 1.05, h * (0.5 + 0.42 * (i / 14))]);
      for (const [x, v] of list) { const s = h * mix(0.13, 0.34, (v / h - 0.5) / 0.42); p.fill(disc(x, v + s * 0.55, s * 0.6, s * 0.06), 0.6, 0); p.at(x, v, r() < 0.5 ? s : -s, 0, () => BEASTS[pic.animal](p)); }
      return;
    }
    const s = h * (bird ? 0.56 : 0.5), cy = bird ? h * 0.56 : h * 0.62;
    if (!bird) p.fill(disc(w * 0.52, cy + s * 0.57, s * 0.8, s * 0.07), 0.65, 0);
    p.at(w * (pic.animal === 'kani' || bird ? 0.5 : 0.57), cy, s, 0, () => BEASTS[pic.animal](p));
  }

  // ---------- そのほか ----------
  function train(p, pic) {
    const { w, h } = p, g = h * 0.8;
    sky(p, g, 2, 14); hills(p, g, 33, 0.3); p.fill(box(0, g, w, h), p.grad(0, g, 0, h, 0.15, 0.45), 0);
    for (let x = -10; x < w; x += 21) p.fill(poly([x, g + 14], [x + 11, g + 14], [x + 7, g + 24], [x - 5, g + 24]), 0.85); p.line(open([0, g + 13], [w, g + 13]), 3.4); p.line(open([0, g + 22], [w, g + 22]), 2.4, 0.8);
    for (const x of [w * 0.09, w * 0.93]) { p.line(open([x, g + 10], [x, g - h * 0.27]), 3.4); const b = box(x - w * 0.06, g - h * 0.34, w * 0.12, h * 0.1); p.fill(b, 0.02); p.line(b, 2); p.line(open([x - w * 0.035, g - h * 0.29], [x + w * 0.035, g - h * 0.29]), 3); }
    const u = h * 0.0105 * (pic.cars > 1 ? 0.82 : 1), x0 = w * (pic.cars > 1 ? 0.62 : 0.54), y0 = g + 12;
    // けむり
    const r = mulberry(17); for (let i = 7; i >= 0; i--) { const s = u * (4 + i * 1.7), x = x0 - u * (21 - i * 7.4), y = y0 - u * (37 + i * 2.6 + r() * 3); p.fill(disc(x, y, s, s * 0.8), p.ball(x, y, s, 0, 0.05, 0.4)); }
    const wheel = (x, s) => { p.fill(disc(x, y0 - s, s), 0.8, 45); p.line(disc(x, y0 - s, s), 2.6); p.fill(disc(x, y0 - s, s * 0.62), 0.1); for (let i = 0; i < 4; i++) p.line(open([x - Math.cos(i * 0.785) * s * 0.7, y0 - s - Math.sin(i * 0.785) * s * 0.7], [x + Math.cos(i * 0.785) * s * 0.7, y0 - s + Math.sin(i * 0.785) * s * 0.7]), 1.6); };
    for (let c = 1; c < pic.cars; c++) { const x = x0 + u * 19; const b = box(x, y0 - u * 23, u * 28, u * 17); p.fill(b, p.grad(0, y0 - u * 23, 0, y0, 0.25, 0.7), 90); p.line(b, 2); p.fill(poly([x - u, y0 - u * 23], [x + u * 29, y0 - u * 23], [x + u * 27, y0 - u * 26], [x + u, y0 - u * 26]), 0.9); for (let i = 0; i < 4; i++) p.fill(box(x + u * (2.5 + i * 6.4), y0 - u * 20, u * 4.2, u * 5.6), 0); wheel(x + u * 6, u * 3.4); wheel(x + u * 22, u * 3.4); }
    p.fill(poly([x0 - u * 22, y0 - u * 38], [x0 - u * 17, y0 - u * 38], [x0 - u * 18, y0 - u * 24], [x0 - u * 21, y0 - u * 24]), 0.9, 90); p.fill(box(x0 - u * 23, y0 - u * 39, u * 7, u * 2.4), 1);
    const boiler = through([[x0 - u * 25, y0 - u * 21], [x0 - u * 23, y0 - u * 26], [x0 + u * 2, y0 - u * 26, 1], [x0 + u * 2, y0 - u * 9, 1], [x0 - u * 23, y0 - u * 9]]); p.fill(boiler, p.grad(0, y0 - u * 26, 0, y0 - u * 9, 0.7, 0.12, 0.6, 1), 0); p.line(boiler, 2);
    for (const x of [-17, -9]) p.line(open([x0 + u * x, y0 - u * 26], [x0 + u * x, y0 - u * 9]), 2); p.fill(through([[x0 - u * 10, y0 - u * 25.6, 1], [x0 - u * 9, y0 - u * 30], [x0 - u * 5, y0 - u * 30], [x0 - u * 4, y0 - u * 25.6, 1]]), 0.5, 90);
    const cab = box(x0 + u * 2, y0 - u * 33, u * 15, u * 25); p.fill(cab, p.grad(x0, 0, x0 + u * 16, 0, 0.45, 0.8), 90); p.line(cab, 2); p.fill(box(x0 + u * 5, y0 - u * 29, u * 8, u * 8), 0); p.fill(box(x0, y0 - u * 35.5, u * 19, u * 3), 1);
    p.fill(box(x0 - u * 26, y0 - u * 9, u * 44, u * 3), 0.95); p.fill(poly([x0 - u * 26, y0 - u * 8], [x0 - u * 32, y0 - u], [x0 - u * 24, y0 - u]), 0.9); wheel(x0 - u * 18, u * 4); wheel(x0 - u * 6, u * 6); wheel(x0 + u * 8, u * 6); p.line(open([x0 - u * 16, y0 - u * 4], [x0 + u * 8, y0 - u * 5]), 3.4);
    p.fill(disc(x0 - u * 25, y0 - u * 19, u * 1.6, u * 2.6), 0); p.line(disc(x0 - u * 25, y0 - u * 19, u * 1.6, u * 2.6), 1.6);
    if (pic.garland) { p.line(curve([w * 0.09, g - h * 0.34], [w * 0.3, g - h * 0.5], [w * 0.5, g - h * 0.62], [w * 0.72, g - h * 0.55], [w * 0.93, g - h * 0.34]), 1.6); for (let i = 1; i < 12; i++) { const t = i / 12, x = w * mix(0.09, 0.93, t), y = g - h * (0.34 + 0.28 * Math.sin(Math.PI * t)); p.fill(poly([x - 8, y], [x + 8, y], [x, y + 17]), i % 2 ? 0.95 : 0.1, 90); p.line(poly([x - 8, y], [x + 8, y], [x, y + 17]), 1.2); } }
  }
  function map(p, pic) {
    const { w, h } = p, r = mulberry(pic.id * 31 + 7), cx = w * 0.5, cy = h * 0.5, water = pic.land === 'shima' || pic.land === 'misaki';
    if (pic.land === 'hashi') { bridge(p, true); return; }
    const a = [], n = 15; for (let i = 0; i < n; i++) { const t = (i / n) * Math.PI * 2, k = 0.72 + r() * 0.42; a.push([cx + Math.cos(t) * w * 0.33 * k, cy + Math.sin(t) * h * 0.34 * k]); }
    if (pic.land === 'misaki') { a[3] = [w * 0.62, h * 1.1]; a[4] = [w * 0.4, h * 1.1]; }
    const land = through(a);
    if (water) { p.fill(all(p), 0.4, 0); for (let i = 7; i > 0; i--) p.line(land, i * 13, i % 2 ? 0.34 : 0.14); }
    else { p.fill(all(p), 0.12, 0); p.inside(all(p), () => { for (let i = 0; i < 26; i++) { const x = r() * w, y = r() * h; p.line(open([x - 9, y + 4], [x, y - 8], [x + 9, y + 4]), 1.3, 0.55); } }); }
    p.fill(land, water ? 0.03 : 0.42, 125); p.line(land, water ? 3 : 2);
    if (!water) { for (const c of p.all) c.setLineDash([12, 7]); p.line(land, 5); for (const c of p.all) c.setLineDash([]); }
    p.inside(land, () => {
      const ridge = []; for (let i = 0; i < 6; i++) ridge.push([w * (0.26 + i * 0.095), h * (0.38 + r() * 0.16)]);
      for (const [x, y] of ridge) for (let j = -7; j <= 7; j++) { const t = (j / 7) * 1.3 + Math.PI / 2; p.line(open([x + Math.cos(t) * 5, y + Math.sin(t) * 5], [x + Math.cos(t) * 23, y + Math.sin(t) * 20]), 2, 0.85); p.line(open([x - Math.cos(t) * 4, y - Math.sin(t) * 4], [x - Math.cos(t) * 13, y - Math.sin(t) * 12]), 1.3, 0.7); }
      p.line(curve([w * 0.5, h * 0.44], [w * 0.46, h * 0.56], [w * 0.58, h * 0.66], [w * 0.52, h * 0.95]), 9, 0); p.line(curve([w * 0.5, h * 0.44], [w * 0.46, h * 0.56], [w * 0.58, h * 0.66], [w * 0.52, h * 0.95]), 3);
    });
    p.fill(disc(w * 0.42, h * 0.66, 9), 0); p.line(disc(w * 0.42, h * 0.66, 9), 3); p.fill(disc(w * 0.42, h * 0.66, 3.5), 1);
    // 方位
    const x = w * 0.14, y = h * 0.87; p.fill(disc(x, y, 25), 0); p.line(disc(x, y, 25), 1.6); p.fill(poly([x - 7, y + 4], [x, y - 31], [x + 7, y + 4]), 1); p.line(poly([x - 7, y - 3], [x, y + 27], [x + 7, y - 3]), 1.6);
  }
  function bridge(p, water, folks = true) {
    const { w, h } = p, y = h * 0.52;
    sky(p, h * 0.6, 2, 41); hills(p, h * 0.62, 12, 0.3);
    if (water) sea(p, h * 0.62, 9); else { p.fill(box(0, h * 0.62, w, h), p.grad(0, h * 0.62, 0, h, 0.1, 0.45), 6); const r = mulberry(5); for (let i = 0; i < 70; i++) { const x = r() * w, v = h * 0.64 + r() * h * 0.36, s = 5 + ((v / h - 0.6) * 26); p.line(curve([x, v], [x + 2, v - s * 0.7], [x + s * 0.4, v - s]), 1.4, 0.85); } }
    for (const [x, s] of [[-0.06, 1], [1.06, -1]]) { const b = through([[w * x, h * 0.5], [w * (x + s * 0.13), h * 0.52], [w * (x + s * 0.17), h * 0.72], [w * (x + s * 0.12), h * 1.1, 1], [w * x, h * 1.1, 1]]); p.fill(b, 0.5, 80); p.line(b, 1.8); }
    const deck = through([[-w * 0.05, y + 6], [w * 0.25, y - h * 0.03], [w * 0.5, y - h * 0.05], [w * 0.75, y - h * 0.03], [w * 1.05, y + 6], [w * 1.05, h * 0.84, 1], [-w * 0.05, h * 0.84, 1]]);
    const body = new Path2D(); body.addPath(deck);
    for (const c of [0.22, 0.5, 0.78]) { const r = w * 0.115; const q = new Path2D(); q.moveTo(w * c - r, h * 0.9); q.lineTo(w * c - r, h * 0.72); q.arc(w * c, h * 0.72, r, Math.PI, 0); q.lineTo(w * c + r, h * 0.9); q.closePath(); body.addPath(q); }
    p.t.fillStyle = p.grad(0, y, 0, h * 0.84, 0.05, 0.35, 0.7); p.t.fill(body, 'evenodd'); p.d.fillStyle = p.way(0); p.d.fill(body, 'evenodd'); p.l.globalCompositeOperation = 'destination-out'; p.l.fill(body, 'evenodd'); p.l.globalCompositeOperation = 'source-over';
    for (const c of [0.22, 0.5, 0.78]) { const r = w * 0.115, q = new Path2D(); q.moveTo(w * c - r, h * 0.84); q.lineTo(w * c - r, h * 0.72); q.arc(w * c, h * 0.72, r, Math.PI, 0); q.lineTo(w * c + r, h * 0.84); p.line(q, 3); for (let i = 1; i < 8; i++) { const t = Math.PI * (i / 8); p.line(open([w * c - Math.cos(t) * r, h * 0.72 - Math.sin(t) * r], [w * c - Math.cos(t) * r * 1.16, h * 0.72 - Math.sin(t) * r * 1.16]), 1.4); } }
    p.line(curve([-w * 0.05, y + 6], [w * 0.25, y - h * 0.03], [w * 0.5, y - h * 0.05], [w * 0.75, y - h * 0.03], [w * 1.05, y + 6]), 4.4);
    if (folks) { const x = w * 0.5, q = y - h * 0.05; house(p, x + 34, q + 2, h * 0.15); p.line(open([x - 24, q], [x - 24, q - h * 0.27]), 2.6); const f = through([[x - 24, q - h * 0.27, 1], [x, q - h * 0.29], [x + 26, q - h * 0.25, 1], [x + 24, q - h * 0.17, 1], [x, q - h * 0.2], [x - 24, q - h * 0.17, 1]]); p.fill(f, 0.7, 90); p.line(f, 1.5); }
  }
  function good(p, pic) {
    const { w, h } = p; backdrop(p, 0.05, 0.34); const g = pic.good, cx = w / 2, cy = h * 0.5, R = w * 0.3;
    p.soft(disc(cx + 14, h * 0.8, R * 1.1, 16), 0.7, 8);
    if (g === 'tamanegi') { const b = through([[cx, h * 0.2, 1], [cx + R * 0.24, h * 0.31], [cx + R * 1.05, h * 0.5], [cx + R * 0.9, h * 0.7], [cx, h * 0.79], [cx - R * 0.9, h * 0.7], [cx - R * 1.05, h * 0.5], [cx - R * 0.24, h * 0.31]]); p.fill(b, p.ball(cx, cy + 22, R * 1.25, 0.03, 0.25, 0.85), 90); p.line(b, 2.4); for (const k of [-0.78, -0.45, -0.15, 0.18, 0.5, 0.82]) p.line(curve([cx + k * 7, h * 0.26], [cx + R * k * 1.18, h * 0.52], [cx + k * 24, h * 0.78]), 1.8, 0.85); for (const k of [-20, -7, 6, 18]) p.line(curve([cx + k * 0.6, h * 0.785], [cx + k, h * 0.82], [cx + k * 1.7, h * 0.85]), 1.8); }
    else if (g === 'sakuranbo') { p.line(curve([cx - R * 0.55, h * 0.56], [cx - 8, h * 0.36], [cx + 22, h * 0.17]), 4); p.line(curve([cx + R * 0.62, h * 0.63], [cx + R * 0.5, h * 0.38], [cx + 22, h * 0.17]), 4); const l = through([[cx + 22, h * 0.18, 1], [cx + R * 0.8, h * 0.14], [cx + R * 1.35, h * 0.27, 1], [cx + R * 0.7, h * 0.31]]); p.fill(l, 0.5, 20); p.line(l, 2); p.line(curve([cx + 22, h * 0.18], [cx + R * 0.8, h * 0.22], [cx + R * 1.35, h * 0.27]), 1.6, 0); for (const [x, y] of [[cx - R * 0.55, h * 0.65], [cx + R * 0.62, h * 0.71]]) { p.fill(disc(x, y, R * 0.55), p.ball(x, y, R * 0.6, 0, 0.55, 0.95), 0); p.line(disc(x, y, R * 0.55), 2.2); } }
    else if (g === 'shio') { const b = through([[cx - R * 0.9, h * 0.78, 1], [cx - R * 1.05, h * 0.55], [cx - R * 0.5, h * 0.37], [cx - R * 0.62, h * 0.24, 1], [cx + R * 0.62, h * 0.24, 1], [cx + R * 0.5, h * 0.37], [cx + R * 1.05, h * 0.55], [cx + R * 0.9, h * 0.78, 1]]); p.fill(b, p.grad(cx - R, 0, cx + R, 0, 0.12, 0.08, 0.6), 35); p.line(b, 2.4); p.line(curve([cx - R * 0.52, h * 0.37], [cx, h * 0.4], [cx + R * 0.52, h * 0.37]), 6); const m = through([[cx - R * 0.6, h * 0.245, 1], [cx - R * 0.2, h * 0.15], [cx + R * 0.2, h * 0.14], [cx + R * 0.6, h * 0.245, 1]]); p.fill(m, 0); p.line(m, 2); p.fill(disc(cx, h * 0.58, R * 0.42), 0); p.line(disc(cx, h * 0.58, R * 0.42), 2.4); p.text('塩', cx, h * 0.585, `700 ${R * 0.52}px KuniMin`); }
    else { for (const k of [-0.86, 0.86, -0.48, 0.48, 0]) { const x = cx + R * k * 0.72, q = disc(x, h * 0.56, R * 0.48, R * 0.76); p.fill(q, p.ball(x, h * 0.54, R * 0.85, 0.05 + Math.max(0, k) * 0.35, 0.35 + Math.max(0, k) * 0.3, 0.95), 90); p.line(q, 2.2); } const s = through([[cx - 13, h * 0.39, 1], [cx - 8, h * 0.29], [cx + 14, h * 0.24, 1], [cx + 26, h * 0.28, 1], [cx + 11, h * 0.32], [cx + 14, h * 0.39, 1]]); p.fill(s, 0.7, 90); p.line(s, 2); }
  }
  function letters(p) {
    const { w, h } = p; backdrop(p, 0.1, 0.45);
    for (const [x, y, a, s] of [[0.36, 0.55, -0.16, 1], [0.64, 0.52, 0.14, -1]]) p.at(w * x, h * y, 1, a, () => { const W = w * 0.42, H = h * 0.44, b = box(-W / 2, -H / 2, W, H); p.soft(box(-W / 2 + 7, -H / 2 + 9, W, H), 0.7, 5); p.fill(b, p.grad(-W / 2, -H / 2, W / 2, H / 2, 0, 0.14)); p.line(b, 2.4); p.line(open([-W / 2, -H / 2], [0, H * 0.1], [W / 2, -H / 2]), 2.4); p.line(open([-W / 2, H / 2], [-W * 0.1, H * 0.02]), 1.6, 0.8); p.line(open([W / 2, H / 2], [W * 0.1, H * 0.02]), 1.6, 0.8); const c = through(Array.from({ length: 14 }, (_, i) => [Math.cos((i / 14) * 6.283) * h * (0.075 + (i % 3) * 0.006), H * 0.1 + Math.sin((i / 14) * 6.283) * h * (0.075 + (i % 2) * 0.008)])); p.fill(c, 0.85, s > 0 ? 45 : 135); p.line(c, 1.8); p.line(disc(0, H * 0.1, h * 0.045), 2, 0.05); });
    const l = curve([w * 0.06, h * 0.16], [w * 0.3, h * 0.1], [w * 0.5, h * 0.17], [w * 0.7, h * 0.1], [w * 0.94, h * 0.16]); p.line(l, 13, 1); p.line(l, 9, 0.05); for (const s of [-1, 1]) { p.line(disc(w * 0.5 + s * 22, h * 0.165, 19, 11, s * 0.35), 7); p.line(disc(w * 0.5 + s * 22, h * 0.165, 19, 11, s * 0.35), 3, 0.05); }
  }
  function medal(p) {
    const { w, h } = p; backdrop(p, 0.04, 0.3); const cx = w / 2, cy = h * 0.6, R = w * 0.29;
    for (const s of [-1, 1]) { const r = poly([cx + s * 6, cy - R * 0.8], [cx + s * 46, cy - R * 0.72], [cx + s * w * 0.4, 0], [cx + s * w * 0.18, 0]); p.fill(r, 0.75, s > 0 ? 70 : 110); p.line(r, 2); p.line(open([cx + s * 26, cy - R * 0.76], [cx + s * w * 0.29, 0]), 9, 0.05); }
    p.fill(disc(cx, cy, R), p.ball(cx, cy, R * 1.2, 0.05, 0.3, 0.85), 0); p.line(disc(cx, cy, R), 3); p.fill(disc(cx, cy, R * 0.78), p.ball(cx, cy, R, 0, 0.12, 0.4), 45); p.line(disc(cx, cy, R * 0.78), 2.4);
    for (let i = 0; i < 40; i++) { const t = (i / 40) * 6.283; p.fill(disc(cx + Math.cos(t) * R * 0.89, cy + Math.sin(t) * R * 0.89, 3.2), 0.95); }
    p.text('4', cx, cy + R * 0.02, `700 ${R * 1.02}px KuniMin`);
  }
  function number(p, pic) {
    const { w, h } = p, cx = w / 2, cy = h * 0.5; p.fill(all(p), 0.05);
    // 紙のお金にあるような、線のもよう
    for (let k = 0; k < 7; k++) { const q = new Path2D(); for (let i = 0; i <= 360; i++) { const t = (i / 360) * Math.PI * 2, r = w * (0.36 + 0.075 * Math.sin(t * 14 + k * 0.9) + 0.014 * k); const x = cx + Math.cos(t) * r, y = cy + Math.sin(t) * r * 1.12; i ? q.lineTo(x, y) : q.moveTo(x, y); } p.line(q, 1.5, 0.9); }
    p.fill(disc(cx, cy, w * 0.3, w * 0.33), 0); p.line(disc(cx, cy, w * 0.3, w * 0.33), 2.4); p.line(disc(cx, cy, w * 0.275, w * 0.305), 1.2);
    p.text(pic.text, cx, cy - h * 0.02, `700 ${pic.text.length > 2 ? w * 0.25 : w * 0.44}px KuniMin`);
    p.text(pic.small, cx, cy + h * 0.17, `700 ${w * 0.085}px KuniMin`); if (pic.small.length > 2) p.line(open([cx - w * 0.15, cy + h * 0.168], [cx + w * 0.15, cy + h * 0.168]), 5);
  }
  function arms(p, pic) {
    const { w, h } = p; backdrop(p, 0.08, 0.36); const cx = w / 2;
    const s = through([[cx - w * 0.31, h * 0.2, 1], [cx, h * 0.17], [cx + w * 0.31, h * 0.2, 1], [cx + w * 0.3, h * 0.52], [cx, h * 0.82, 1], [cx - w * 0.3, h * 0.52]]); p.fill(s, 0.04); p.line(s, 5);
    p.inside(s, () => { p.fill(box(cx, 0, w, h * 0.5), 0.22, 0); p.fill(box(0, h * 0.5, cx, h), 0.6, 0); p.at(cx - w * 0.14, h * 0.37, w * 0.15, 0, () => BEASTS[pic.animal](p)); p.at(cx + w * 0.15, h * 0.48, 1, 0, () => towerShape(p, pic.tower, h * 0.22)); p.fill(disc(cx - w * 0.13, h * 0.6, w * 0.06), 0); for (let i = 0; i < 4; i++) p.line(curve([cx, h * (0.55 + i * 0.05)], [cx + w * 0.08, h * (0.535 + i * 0.05)], [cx + w * 0.16, h * (0.555 + i * 0.05)], [cx + w * 0.3, h * (0.54 + i * 0.05)]), 3); });
    p.line(open([cx, h * 0.18], [cx, h * 0.82]), 3); p.line(open([cx - w * 0.31, h * 0.5], [cx + w * 0.31, h * 0.5]), 3); p.line(s, 5);
    const r = through([[cx - w * 0.4, h * 0.83, 1], [cx - w * 0.2, h * 0.87], [cx, h * 0.855], [cx + w * 0.2, h * 0.87], [cx + w * 0.4, h * 0.83, 1], [cx + w * 0.4, h * 0.91, 1], [cx, h * 0.93], [cx - w * 0.4, h * 0.91, 1]]); p.fill(r, 0); p.line(r, 2);
  }
  /** 子どもの絵。線にせず、クレヨンのまま（index.html の stamp が、ほらずに刷る） */
  function child(p, pic) {
    const c = p.t, { w, h } = p, r = mulberry(12), j = () => (r() - 0.5) * 7;
    const wob = (pts, width, v = 1) => { for (let k = 0; k < 2; k++) p.line(curve(...pts.map(([x, y]) => [x + j(), y + j()])), width, v); };
    c.fillStyle = '#fff'; c.fillRect(0, 0, w, h);
    const g = h * 0.82; for (let i = 0; i < 34; i++) p.line(open([i * (w / 33) + j(), g + j()], [i * (w / 33) + 9 + j(), h - 4 + j()]), 4, 0.55); wob([[0, g], [w * 0.5, g - 4], [w, g]], 5);
    wob([[w * 0.86, h * 0.1], [w * 0.95, h * 0.2], [w * 0.86, h * 0.31], [w * 0.76, h * 0.21], [w * 0.86, h * 0.1]], 5); for (let i = 0; i < 9; i++) { const t = i * 0.7; wob([[w * 0.86 + Math.cos(t) * 50, h * 0.205 + Math.sin(t) * 50], [w * 0.86 + Math.cos(t) * 72, h * 0.205 + Math.sin(t) * 72]], 4); }
    // 動物のほうが、家より大きい
    const x = w * 0.33, y = h * 0.56, S = h * 0.24; wob([[x - S, y], [x - S * 0.3, y - S * 0.55], [x + S * 0.7, y - S * 0.5], [x + S, y + S * 0.1], [x + S * 0.3, y + S * 0.5], [x - S * 0.7, y + S * 0.45], [x - S, y]], 6); for (let i = 0; i < 16; i++) p.line(open([x - S * 0.7 + i * S * 0.1 + j(), y - S * 0.35 + j()], [x - S * 0.75 + i * S * 0.1 + j(), y + S * 0.35 + j()]), 4, 0.45);
    for (const k of pic.animal === 'tori' ? [-0.2, 0.2] : [-0.6, -0.2, 0.25, 0.6]) wob([[x + S * k, y + S * 0.42], [x + S * k, g]], 6); wob([[x - S * 0.95, y - S * 0.1], [x - S * 1.35, y - S * 0.75], [x - S * 0.75, y - S * 1.15], [x - S * 0.4, y - S * 0.5]], 6); p.fill(disc(x - S * 0.9, y - S * 0.7, 6), 1); wob([[x - S * 1.15, y - S * 0.45], [x - S * 0.95, y - S * 0.35], [x - S * 0.8, y - S * 0.42]], 4);
    if (pic.animal === 'roba') for (const k of [-0.95, -0.7]) wob([[x + S * k, y - S * 1.05], [x + S * (k - 0.02), y - S * 1.7], [x + S * (k + 0.14), y - S * 1.08]], 5); else if (pic.animal === 'tori') wob([[x - S * 1.25, y - S * 0.75], [x - S * 1.65, y - S * 0.62], [x - S * 1.2, y - S * 0.52]], 5); else if (pic.animal === 'kani') for (const k of [-1.3, 0.9]) wob([[x + S * k * 0.8, y - S * 0.4], [x + S * k, y - S * 1.3], [x + S * (k + 0.25), y - S * 1.05], [x + S * (k + 0.45), y - S * 1.35], [x + S * (k * 0.8 + 0.2), y - S * 0.5]], 5); else for (let i = 0; i < 6; i++) wob([[x - S * 0.5 + i * S * 0.24, y - S * 0.1], [x - S * 0.4 + i * S * 0.24, y - S * 0.25], [x - S * 0.3 + i * S * 0.24, y - S * 0.05]], 4);
    const q = w * 0.68; wob([[q, g], [q, h * 0.62], [q + 62, h * 0.62], [q + 62, g]], 5); wob([[q - 14, h * 0.62], [q + 31, h * 0.46], [q + 76, h * 0.62], [q - 14, h * 0.62]], 5); if (pic.tower) { const t = w * 0.9; wob([[t - 14, g], [t + 5, h * 0.46], [t + 30, h * 0.47], [t + 17, g]], 5); wob([[t, h * 0.46], [t + 20, h * 0.36], [t + 38, h * 0.47]], 5); }
    wob([[w * 0.57, g - 34], [w * 0.57, g - 10]], 5); wob([[w * 0.57 - 10, g - 44], [w * 0.57, g - 56], [w * 0.57 + 10, g - 44], [w * 0.57, g - 34], [w * 0.57 - 10, g - 44]], 4); wob([[w * 0.57 - 14, g - 24], [w * 0.57 + 14, g - 24]], 4); wob([[w * 0.57, g - 10], [w * 0.57 - 9, g]], 4); wob([[w * 0.57, g - 10], [w * 0.57 + 9, g]], 4);
  }
  /** 局長が、自分でほった切手。まっすぐな線がない */
  function lino(p) {
    const { w, h } = p, c = p.t; c.fillStyle = p.ink(1); c.fillRect(0, 0, w, h); const r = mulberry(3), white = (q, width) => p.line(q, width, 0);
    for (let i = 0; i < 46; i++) { const x = r() * w, y = r() * h * 0.36; white(open([x, y], [x + 10 + r() * 16, y + r() * 5]), 2.5 + r() * 2); }
    p.fill(disc(w * 0.76, h * 0.17, 26), 0);
    p.fill(poly([w * 0.13, h * 0.5], [w * 0.36, h * 0.33], [w * 0.6, h * 0.48], [w * 0.57, h * 0.51], [w * 0.17, h * 0.53]), 0); p.fill(poly([w * 0.19, h * 0.55], [w * 0.55, h * 0.53], [w * 0.56, h * 0.79], [w * 0.2, h * 0.8]), 0); p.fill(poly([w * 0.32, h * 0.62], [w * 0.44, h * 0.61], [w * 0.45, h * 0.8], [w * 0.32, h * 0.8]), 1); for (let i = 0; i < 5; i++) p.line(open([w * 0.2 + i * 26, h * 0.42 + Math.abs(i - 2) * 9], [w * 0.22 + i * 26, h * 0.5]), 3, 1);
    // ひとりの人と、手紙
    const x = w * 0.75, y = h * 0.82; p.fill(disc(x, y - h * 0.27, 17), 0); p.fill(poly([x - 23, y - h * 0.215], [x + 21, y - h * 0.22], [x + 27, y - h * 0.04], [x - 25, y - h * 0.03]), 0); white(open([x - 10, y - h * 0.04], [x - 12, y + 4]), 11); white(open([x + 11, y - h * 0.04], [x + 13, y + 4]), 11); p.fill(box(x - 21, y - h * 0.315, 42, 7), 0); white(open([x - 20, y - h * 0.18], [x - 42, y - h * 0.13]), 10); p.fill(poly([x - 66, y - h * 0.16], [x - 36, y - h * 0.17], [x - 35, y - h * 0.115], [x - 65, y - h * 0.105]), 0); p.line(open([x - 65, y - h * 0.158], [x - 50, y - h * 0.133], [x - 37, y - h * 0.166]), 2, 1);
    for (let i = 0; i < 40; i++) { const gx = r() * w, gy = h * 0.85 + r() * h * 0.13; white(open([gx, gy], [gx + 12 + r() * 20, gy + (r() - 0.5) * 5]), 2.5 + r() * 2.5); }
  }
  function sunk(p, pic) {
    const { w, h } = p, y = h * 0.6; sky(p, y, 3, 52); sea(p, y, 13);
    if (pic.tower) { for (const c of p.all) { c.save(); c.beginPath(); c.rect(0, 0, w, y + 9); c.clip(); } p.at(w * 0.36, h * 1.12, 1, pic.tilt, () => towerShape(p, pic.tower, h * 0.86)); for (const c of p.all) c.restore(); for (let i = 0; i < 4; i++) p.line(disc(w * 0.36, y + 11, 42 + i * 24, 5 + i * 3.6), 2, 0.02); }
    else { const r = poly([w * 0.24, y + 7], [w * 0.29, y - h * 0.13], [w * 0.43, y - h * 0.13], [w * 0.48, y + 7]); p.fill(r, 0.75, 65); p.line(r, 2); p.fill(box(w * 0.39, y - h * 0.2, 14, h * 0.09), 0.8); for (let i = 0; i < 3; i++) p.line(disc(w * 0.36, y + 11, 76 + i * 22, 5 + i * 3.6), 2, 0.02); }
    const x = w * 0.72, b = through([[x - 62, h * 0.71, 1], [x + 62, h * 0.71, 1], [x + 44, h * 0.8], [x - 40, h * 0.8]]); for (let i = 0; i < 5; i++) folk(p, x - 42 + i * 21, h * 0.735, h * 0.13, i % 2 === 0); p.fill(b, 0.85, 0); p.line(b, 2); p.line(open([x - 58, h * 0.725], [x + 58, h * 0.725]), 3, 0.05); p.line(curve([x - 70, h * 0.81], [x, h * 0.795], [x + 72, h * 0.81]), 3, 0.02);
  }
  function empty(p, pic) {
    const { w, h } = p, g = h * 0.7; sky(p, g, 2, 61); hills(p, g, 71, 0.25); p.fill(box(0, g, w, h), p.grad(0, g, 0, h, 0.12, 0.4), 6);
    const road = through([[w * 0.44, g, 1], [w * 0.5, g, 1], [w * 0.56, h * 0.82], [w * 0.8, h * 1.05, 1], [w * 0.24, h * 1.05, 1], [w * 0.4, h * 0.84]]); p.fill(road, 0.02); p.line(road, 1.6); house(p, w * 0.15, h * 0.8, h * 0.27); house(p, w * 0.33, g + 6, h * 0.16); house(p, w * 0.9, h * 0.78, h * 0.24);
    for (let i = 0; i < 6; i++) { const x = w * (0.44 + i * 0.018 + (i % 2) * 0.01), y = g + 6 + i * 8; folk(p, x, y + 4, h * (0.05 + i * 0.008), i % 3 === 0); }
    p.at(w * 0.66, h * 0.74, h * 0.2, 0, () => BEASTS[pic.animal](p));
  }
  function card(p, pic) {
    const { w, h } = p; p.fill(all(p), 0.62, 45); p.at(w / 2, h / 2, 1, -0.07, () => {
      const W = w * 0.74, H = h * 0.88, b = new Path2D(); b.roundRect(-W / 2, -H / 2, W, H, 20); p.soft(b, 0.9, 6); p.fill(b, 0); p.line(b, 2.6);
      for (const turn of [0, Math.PI]) p.at(0, 0, 1, turn, () => { const half = box(-W * 0.36, -H * 0.42, W * 0.72, H * 0.415); p.inside(half, () => { p.fill(half, 0.18, 0); portrait(p, pic.face, -W * 0.17, -H * 0.3, H * 0.215); }); p.line(half, 2); p.text('K', -W * 0.425, -H * 0.42, `700 ${W * 0.12}px KuniMin`); const d = through([[-W * 0.425, -H * 0.37, 1], [-W * 0.39, -H * 0.345, 1], [-W * 0.425, -H * 0.32, 1], [-W * 0.46, -H * 0.345, 1]]); p.fill(d, 1); });
    });
  }
  function pair(p, pic) {
    backdrop(p, 0.1, 0.5); const { w, h } = p;
    p.at(w * 0.53, 0, 1, 0, () => portrait(p, pic.a, w * 0.055, h * 0.24, h * 0.5)); p.at(w * 0.47, 0, -1, 0, () => portrait(p, pic.b, w * 0.055, h * 0.29, h * 0.46));
  }
  // ---------- 暮らしのできごと（第354回） ----------
  const ground = (p, g, seed) => { p.fill(box(0, g, p.w, p.h), p.grad(0, g, 0, p.h, 0.1, 0.42), 6); const r = mulberry(seed); for (let i = 0; i < 46; i++) { const x = r() * p.w, y = g + 6 + r() * (p.h - g), s = 4 + ((y - g) / p.h) * 34; p.line(curve([x, y], [x + 2, y - s * 0.6], [x + s * 0.4, y - s]), 1.3, 0.85); } };
  /** ほしてある物のとなりに、同じように風をうける旗 */
  function flag(p, pic) {
    const { w, h } = p, g = h * 0.78; sky(p, g, 2, 23); hills(p, g, 17, 0.26); ground(p, g, 4);
    const pole = w * 0.3, top = h * 0.08; p.fill(box(pole - 5, top, 10, h * 0.8), p.grad(pole - 5, 0, pole + 5, 0, 0.1, 0.9), 0); p.line(box(pole - 5, top, 10, h * 0.8), 1.4); p.fill(disc(pole, top - 5, 9), 0.8);
    const L = pole + 6, k = pic.small ? 0.36 : 1, W = w * 0.44 * k, H = h * 0.36 * k, y = top + 8, wave = (v) => [[L, v, 1], [L + W * 0.27, v - 11], [L + W * 0.6, v + 9], [L + W, v - 5, 1]];
    const cloth = through([...wave(y), ...wave(y + H).reverse()]);
    p.fill(cloth, p.grad(L, 0, L + W, 0, 0.32, 0.04, 0.34, 0.06), 80); p.line(cloth, 2.4);
    const cx = L + W * 0.5, cy = y + H * 0.5; p.fill(disc(cx, cy, H * 0.33), 0); p.line(disc(cx, cy, H * 0.33), 2.2);
    if (pic.text) p.text(pic.text, cx, cy + 2, `700 ${H * 0.5}px KuniMin`);
    // 洗たく物。右のはしの家から、旗のさおまで
    const a = [pole, h * 0.56], b = [w * 1.02, h * 0.54]; p.line(curve(a, [w * 0.66, h * 0.61], b), 2);
    [[0.42, 0], [0.56, 1], [0.7, 0], [0.84, 1]].forEach(([x, k]) => {
      const X = w * x, Y = h * (0.575 + 0.028 * Math.sin(((x - 0.3) / 0.7) * Math.PI)), s = w * 0.045;
      const q = k ? poly([X - s, Y], [X + s, Y], [X + s * 1.1, Y + s * 0.8], [X + s * 0.6, Y + s * 0.7], [X + s * 0.6, Y + s * 2.3], [X - s * 0.6, Y + s * 2.3], [X - s * 0.6, Y + s * 0.7], [X - s * 1.1, Y + s * 0.8]) : poly([X - s * 1.2, Y], [X + s * 1.2, Y], [X + s * 1.1, Y + s * 2.1], [X - s * 1.25, Y + s * 2]);
      p.fill(q, p.grad(X - s, 0, X + s, 0, 0.02, 0.24), 80); p.line(q, 1.8);
    });
    folk(p, w * 0.14, h * 0.95, h * 0.3, true);
  }
  /** 歌う人。口をあけて、楽譜を持つ。譜は下へ、どこまでも長い */
  function song(p, pic) {
    const { w, h } = p, g = h * 0.84;
    if (pic.moon) { p.fill(all(p), p.grad(0, 0, 0, g, 0.9, 0.7, 0.35), 0); p.fill(disc(w * 0.8, h * 0.13, w * 0.075), 0); p.fill(disc(w * 0.765, h * 0.12, w * 0.066), 0.88, 0); } else backdrop(p, 0.04, 0.32);
    p.fill(box(0, g, w, h), p.grad(0, g, 0, h, 0.2, 0.55), 0); p.line(open([0, g], [w, g]), 1.8);
    const n = pic.people, S = n > 1 ? h * 0.44 : h * 0.62;
    for (let i = 0; i < n; i++) {
      const x = w * (n > 1 ? 0.2 + i * 0.2 : 0.36), y = g + (n > 1 ? h * (i % 2 ? 0.02 : 0.08) : h * 0.07);
      const b = through([[x - S * 0.17, y, 1], [x - S * 0.16, y - S * 0.5], [x, y - S * 0.66], [x + S * 0.16, y - S * 0.5], [x + S * 0.17, y, 1]]); p.fill(b, p.grad(x - S * 0.17, 0, x + S * 0.17, 0, 0.55, 0.98), 90); p.line(b, 1.6);
      const head = disc(x, y - S * 0.79, S * 0.135, S * 0.15); p.fill(head, p.ball(x, y - S * 0.8, S * 0.18, 0, 0.1, 0.5), 0); p.line(head, 1.8);
      const hair = through([[x - S * 0.14, y - S * 0.8, 1], [x - S * 0.13, y - S * 0.95], [x, y - S * 0.98], [x + S * 0.14, y - S * 0.93], [x + S * 0.14, y - S * 0.78, 1], [x + S * 0.06, y - S * 0.87], [x - S * 0.05, y - S * 0.86]]); p.fill(hair, 0.4 + (i % 3) * 0.28, 60);
      p.fill(disc(x, y - S * 0.72, S * 0.035, S * (pic.moon && i % 2 ? 0.02 : 0.05)), 1);
      for (const k of [-1, 1]) p.line(pic.moon ? open([x + k * S * 0.075, y - S * 0.8], [x + k * S * 0.03, y - S * 0.795]) : curve([x + k * S * 0.08, y - S * 0.8], [x + k * S * 0.055, y - S * 0.825], [x + k * S * 0.03, y - S * 0.8]), 2);
    }
    const x = w * (n > 1 ? 0.06 : 0.22), W = n > 1 ? w * 0.88 : w * 0.3, y = g - S * (n > 1 ? 0.3 : 0.42), low = h * 1.02;
    const sheet = n > 1 ? through([[x, y + 8, 1], [x + W * 0.3, y - 4], [x + W * 0.7, y + 8], [x + W, y - 4, 1], [x + W, y + h * 0.17, 1], [x + W * 0.7, y + h * 0.19], [x + W * 0.3, y + h * 0.17], [x, y + h * 0.19, 1]]) : through([[x, y, 1], [x + W, y - 6, 1], [x + W * 1.02, y + (low - y) * 0.5], [x + W * 1.5, h * 0.9], [w * 1.05, h * 0.92, 1], [w * 1.05, h * 1.05, 1], [x + W * 0.4, h * 1.05, 1], [x - 4, y + (low - y) * 0.5]]);
    p.fill(sheet, 0.02); p.line(sheet, 2.2);
    p.inside(sheet, () => { const r = mulberry(8); for (let k = 0; k < 12; k++) { const v = y + 14 + k * h * 0.062; for (let j = 0; j < 3; j++) p.line(open([x + 6, v + j * 5], [x + W - 6, v + j * 5]), 0.9, 0.7); for (let q = 0; q < (n > 1 ? 16 : 5); q++) { const nx = x + 14 + ((q + r() * 0.5) * (W - 26)) / (n > 1 ? 16 : 5), ny = v + r() * 11; p.fill(disc(nx, ny, 4, 3, -0.4), 1); p.line(open([nx + 3.4, ny], [nx + 3.4, ny - 12]), 1.4); } } });
    if (n === 1) for (const [a, b] of [[0.66, 0.2], [0.8, 0.11], [0.76, 0.33]]) { p.fill(disc(w * a, h * b, 9, 7, -0.4), 1); p.line(open([w * a + 8, h * b], [w * a + 8, h * b - 34], [w * a + 21, h * b - 24]), 3); }
  }
  /** 国ざかいの両がわの時計。針は、ほんとうに m 分ちがう */
  function clocks(p, pic) {
    const { w, h } = p, g = h * 0.86; backdrop(p, 0.03, 0.28); ground(p, g, 9);
    const face = (x, y, R, min) => {
      p.fill(box(x - 8, y, 16, g - y + 8), p.grad(x - 8, 0, x + 8, 0, 0.3, 0.95), 0); p.line(box(x - 8, y, 16, g - y + 8), 1.4);
      p.fill(disc(x, y, R), p.ball(x, y, R * 1.2, 0.35, 0.7, 0.98), 0); p.line(disc(x, y, R), 2.4); p.fill(disc(x, y, R * 0.83), 0); p.line(disc(x, y, R * 0.83), 1.8);
      for (let i = 0; i < 12; i++) { const t = (i * Math.PI) / 6; p.line(open([x + Math.cos(t) * R * 0.78, y + Math.sin(t) * R * 0.78], [x + Math.cos(t) * R * (i % 3 ? 0.68 : 0.6), y + Math.sin(t) * R * (i % 3 ? 0.68 : 0.6)]), i % 3 ? 2.4 : 5); }
      const hand = (t, l, k) => p.line(open([x - Math.sin(t) * R * 0.12, y + Math.cos(t) * R * 0.12], [x + Math.sin(t) * R * l, y - Math.cos(t) * R * l]), k); hand((min / 60) * Math.PI * 2, 0.64, 4.5); hand(((10 + min / 60) / 12) * Math.PI * 2, 0.42, 8); p.fill(disc(x, y, R * 0.07), 1);
    };
    face(w * 0.27, h * 0.27, w * 0.215, 8); face(w * 0.73, h * 0.27, w * 0.215, 8 + pic.m);
    if (pic.m) for (let i = 0; i < 8; i++) p.line(open([w * 0.5, h * (0.06 + i * 0.118)], [w * 0.5, h * (0.12 + i * 0.118)]), 4.5);
    folk(p, w * 0.39, h * 0.95, h * 0.27, true); folk(p, w * 0.62, h * 0.95, h * 0.27, false);
  }
  /** 黒板と、たくさんの空いた机。生徒は1人か、いない */
  function school(p, pic) {
    const { w, h } = p, g = h * 0.62; p.fill(all(p), p.grad(0, 0, w, 0, 0.05, 0.3), 0); p.fill(box(0, g, w, h), p.grad(0, g, 0, h, 0.25, 0.5), 0); p.line(open([0, g], [w, g]), 2);
    const b = box(w * 0.2, h * 0.1, w * 0.46, h * 0.36); p.fill(b, 0.93, 0); p.line(b, 6, 0.55); p.line(box(w * 0.2 - 4, h * 0.1 - 4, w * 0.46 + 8, h * 0.36 + 8), 1.8);
    p.text(pic.pupils ? '1＋1' : '休み', w * 0.43, h * 0.285, `700 ${h * 0.17}px KuniMin`, 0);
    const win = box(w * 0.75, h * 0.1, w * 0.18, h * 0.34); p.fill(win, 0); p.line(win, 4); p.line(open([w * 0.84, h * 0.1], [w * 0.84, h * 0.44]), 3); p.line(open([w * 0.75, h * 0.27], [w * 0.93, h * 0.27]), 3);
    folk(p, w * 0.12, h * 0.72, h * 0.44, true);
    const desk = (x, y, s, who) => {
      if (who) { p.fill(disc(x, y - s * 0.72, s * 0.24, s * 0.27), p.grad(x - s * 0.2, 0, x + s * 0.2, 0, 0.75, 1), 60); const c = through([[x - s * 0.36, y, 1], [x - s * 0.32, y - s * 0.36], [x, y - s * 0.5], [x + s * 0.32, y - s * 0.36], [x + s * 0.36, y, 1]]); p.fill(c, 0.3, 90); p.line(c, 1.8); p.line(open([x + s * 0.28, y - s * 0.35], [x + s * 0.44, y - s * 1.12]), s * 0.13, 0.9); p.fill(disc(x + s * 0.45, y - s * 1.16, s * 0.08), 0.1); p.line(disc(x + s * 0.45, y - s * 1.16, s * 0.08), 1.4); }
      const t = poly([x - s * 0.62, y], [x + s * 0.62, y], [x + s * 0.72, y + s * 0.24], [x - s * 0.72, y + s * 0.24]); p.fill(t, p.grad(x - s, 0, x + s, 0, 0.02, 0.22), 0); p.line(t, 2); for (const k of [-0.6, 0.6]) p.line(open([x + s * k, y + s * 0.26], [x + s * k, y + s * 0.85]), 3.4);
    };
    desk(w * 0.5, h * 0.76, h * 0.19, pic.pupils);
    if (!pic.pupils) { const x = w * 0.5, y = h * 0.745; const c = through([[x - 13, y, 1], [x - 11, y - 25, 1], [x + 11, y - 25, 1], [x + 13, y, 1]]); p.line(curve([x, y - 24], [x - 3, y - 46], [x, y - 56]), 2); for (let i = 0; i < 6; i++) { const t = i * 1.047, q = disc(x + Math.cos(t) * 10, y - 60 + Math.sin(t) * 10, 7); p.fill(q, 0.1); p.line(q, 1.8); } p.fill(disc(x, y - 60, 6), 0.9); p.fill(disc(x + 9, y - 36, 8, 4, -0.5), 0.8); p.fill(c, 0.6, 0); p.line(c, 1.8); }
  }
  /** 雪にうまった、さかいのさく。足あとが、線をこえて家まで */
  function snow(p, pic) {
    const { w, h } = p, g = h * 0.46; p.fill(all(p), p.grad(0, 0, 0, g, 0.62, 0.48), 0); hills(p, g, 31, 0.12);
    const land = through([[-w * 0.1, g, 1], [w * 0.3, g + h * 0.02], [w * 0.7, g - h * 0.02], [w * 1.1, g + h * 0.02, 1], [w * 1.1, h * 1.1, 1], [-w * 0.1, h * 1.1, 1]]); p.fill(land, p.grad(0, g, 0, h, 0.02, 0.12), 0); p.line(land, 1.5);
    for (const [x, y, s] of [[0.2, 0.66, 0.2], [0.73, 0.6, 0.15], [0.88, 0.66, 0.19]]) { const X = w * x, Y = h * y, S = w * s; house(p, X, Y, S, true); const c = through([[X - S * 0.68, Y - S * 0.5, 1], [X - S * 0.36, Y - S * 1.06], [X, Y - S * 1.14], [X + S * 0.36, Y - S * 1.06], [X + S * 0.68, Y - S * 0.5, 1], [X, Y - S * 0.62]]); p.fill(c, 0); p.line(c, 1.8); const d = through([[X - S * 0.75, Y + 6, 1], [X - S * 0.3, Y - S * 0.16], [X + S * 0.3, Y - S * 0.12], [X + S * 0.75, Y + 6, 1]]); p.fill(d, 0.01); p.line(d, 1.4); }
    // 雪どけには、さかいの杭が、どこにもない。さがす人だけ
    if (pic.thaw) { ground(p, h * 0.7, 21); folk(p, w * 0.42, h * 0.92, h * 0.3, true); folk(p, w * 0.6, h * 0.9, h * 0.28, false); return; }
    for (let i = 0; i < 6; i++) { const t = i / 5, x = w * (0.52 + t * 0.06 - 0.03), y = h * (0.52 + t * 0.42), s = 7 + t * 17; p.fill(box(x - s * 0.28, y - s, s * 0.56, s), 0.85, 90); p.fill(disc(x, y - s, s * 0.5, s * 0.26), 0); p.line(disc(x, y - s, s * 0.5, s * 0.26), 1.2); }
    for (let i = 0; i < 9; i++) p.fill(disc(w * (0.8 - i * 0.063), h * (0.86 - 0.018 * i + (i % 2) * 0.022), 6.500, 3.600, 0.2), 0.8, 0);
    folk(p, w * 0.86, h * 0.95, h * 0.27, false);
    const r = mulberry(6); for (let i = 0; i < 70; i++) p.fill(disc(r() * w, r() * h * 0.95, 1.8 + r() * 3), 0, 0);
  }
  /** 目と鼻の先に、2つのポスト */
  function posts(p) {
    const { w, h } = p, g = h * 0.6; sky(p, g, 2, 77); hills(p, g, 44, 0.24); ground(p, g, 12);
    const one = (x, y, s) => {
      const b = box(x - s * 0.24, y - s * 0.86, s * 0.48, s * 0.86); p.fill(b, p.grad(x - s * 0.24, 0, x + s * 0.24, 0, 0.35, 0.2, 0.65, 0.98), 0); p.line(b, 2);
      const t = through([[x - s * 0.3, y - s * 0.85, 1], [x - s * 0.27, y - s * 0.96], [x, y - s * 1.04], [x + s * 0.27, y - s * 0.96], [x + s * 0.3, y - s * 0.85, 1]]); p.fill(t, p.grad(x - s * 0.3, 0, x + s * 0.3, 0, 0.4, 0.98), 0); p.line(t, 2);
      const f = box(x - s * 0.29, y - s * 0.07, s * 0.58, s * 0.09); p.fill(f, 0.9, 0); p.fill(box(x - s * 0.15, y - s * 0.72, s * 0.3, s * 0.045), 1); p.line(box(x - s * 0.16, y - s * 0.73, s * 0.32, s * 0.065), 1.5, 0); const c = box(x - s * 0.13, y - s * 0.56, s * 0.26, s * 0.19); p.fill(c, 0); p.line(c, 1.5); for (let k = 0; k < 3; k++) p.line(open([x - s * 0.09, y - s * (0.52 - k * 0.05)], [x + s * 0.09, y - s * (0.52 - k * 0.05)]), 1.5);
    };
    one(w * 0.3, h * 0.93, h * 0.52); one(w * 0.77, h * 0.8, h * 0.36); folk(p, w * 0.56, h * 0.9, h * 0.34, true);
    const x = w * 0.605, y = h * 0.665; p.fill(poly([x, y], [x + 32, y - 7], [x + 36, y + 13], [x + 4, y + 20]), 0); p.line(open([x, y], [x + 32, y - 7], [x + 36, y + 13], [x + 4, y + 20], [x, y], [x + 20, y + 9], [x + 32, y - 7]), 1.7);
  }
  /** 夜空の花火。0 発のときは、けむりだけ */
  function fireworks(p, pic) {
    const { w, h } = p, g = h * 0.82; p.fill(all(p), p.grad(0, 0, 0, g, 0.97, 0.88, 0.66), 0); const r = mulberry(19); for (let i = 0; i < 26; i++) p.fill(disc(r() * w, r() * g * 0.8, 1.2 + r() * 1.3), 0, 0);
    if (pic.n) {
      const x = w * 0.52, y = h * 0.31; p.line(curve([w * 0.44, g], [w * 0.47, h * 0.6], [x, y]), 1.8, 0.35);
      for (const [n, a, b, k] of [[22, 0.1, 0.42, 3], [22, 0.06, 0.28, 2.4], [12, 0.03, 0.14, 2.2]]) for (let i = 0; i < n; i++) { const t = ((i + (n === 22 && b < 0.3 ? 0.5 : 0)) / n) * 6.283, c = Math.cos(t), q = Math.sin(t); p.line(curve([x + c * w * a, y + q * w * a], [x + c * w * (a + b) * 0.5, y + q * w * (a + b) * 0.5 + 1], [x + c * w * b, y + q * w * b + w * 0.035]), k, 0); p.fill(disc(x + c * w * b, y + q * w * b + w * 0.035, k * 1.7), 0, 0); }
    } else for (const [x, y, s] of [[0.34, 0.36, 1], [0.7, 0.24, 0.8]]) { for (const [a, b, q] of [[-0.05, 0.02, 0.05], [0.02, -0.02, 0.065], [0.08, 0.02, 0.045], [0.02, 0.045, 0.05]]) p.soft(disc(w * (x + a * s), h * (y + b * s), w * q * s), 0.38, 9, 0); p.line(curve([w * x, g], [w * (x + 0.05), h * (y + 0.28)], [w * (x + 0.015), h * (y + 0.06)]), 1.6, 0.45); }
    p.fill(box(0, g, w, h), 1); for (let i = 0; i < 6; i++) { const x = w * (0.11 + i * 0.155), s = h * (0.15 + (i % 3) * 0.018); const b = through([[x - s * 0.24, h * 1.02, 1], [x - s * 0.22, h * 0.94 - s * 0.32], [x, h * 0.94 - s * 0.48], [x + s * 0.22, h * 0.94 - s * 0.32], [x + s * 0.24, h * 1.02, 1]]); p.fill(b, 0.75, 90); p.line(b, 1.6, 0.1); p.fill(disc(x, h * 0.94 - s * 0.66, s * 0.17), 0.6, 0); p.line(disc(x, h * 0.94 - s * 0.66, s * 0.17), 1.6, 0.1); }
  }
  const DRAW = { face: (p, pic) => { backdrop(p); portrait(p, pic, p.w * 0.27, p.h * (pic.hat === 'cook' || pic.hat === 'big' ? 0.3 : 0.25), p.h * (pic.hat === 'cook' ? 0.46 : 0.49)); }, tower, animal, train, map, good, letters, medal, number, arms, child, lino, sunk, empty, card, pair, flag, song, clocks, school, snow, posts, fireworks, drybridge: (p) => bridge(p, false, false) };
  globalThis.KESHIKI = { draw: (p, pic) => DRAW[pic.kind](p, pic) };
})();
