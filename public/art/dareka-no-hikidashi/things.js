// The things a person can keep in a drawer. Every size is in centimetres; every picture is
// drawn once, flat, around its own middle. `p` is the owner's limited palette.
(() => {
  'use strict';
  const TAU = Math.PI * 2;
  const METAL = { hi: '#e6e8e6', mid: '#b9bdbc', lo: '#83898a', dk: '#565b5e' };
  const BRASS = { hi: '#ead595', mid: '#c2a25a', lo: '#8e7337' };
  const DARK = '#2e2c2b', INK = '#3f3a37', PAPER = '#f4efe2', PAPER2 = '#e6dcc4', KRAFT = '#c2a47b', WOOD = '#d8b684', WOOD2 = '#b28a58', WHITE = '#fbf9f4';

  const shade = (hex, f) => {
    const v = parseInt(hex.slice(1), 16), t = f < 0 ? 0 : 255, k = Math.abs(f);
    return '#' + [v >> 16, (v >> 8) & 255, v & 255].map((c) => Math.round(c + (t - c) * k).toString(16).padStart(2, '0')).join('');
  };

  // ---------- brush ----------
  function brush(g) {
    const b = {
      rect(x, y, w, h, c, r = 0) {
        g.fillStyle = c; g.beginPath();
        if (r) g.roundRect(x, y, w, h, Math.min(r, w / 2, h / 2)); else g.rect(x, y, w, h);
        g.fill();
      },
      box(w, h, c, r) { b.rect(-w / 2, -h / 2, w, h, c, r); },
      disc(x, y, r, c) { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); },
      oval(x, y, rx, ry, c, a = 0) { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, rx, ry, a, 0, TAU); g.fill(); },
      ring(x, y, r, lw, c) { g.strokeStyle = c; g.lineWidth = lw; g.beginPath(); g.arc(x, y, r, 0, TAU); g.stroke(); },
      poly(pts, c) { g.fillStyle = c; g.beginPath(); pts.forEach((q, i) => (i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]))); g.closePath(); g.fill(); },
      line(pts, lw, c, cap = 'round') {
        g.strokeStyle = c; g.lineWidth = lw; g.lineCap = cap; g.lineJoin = 'round'; g.beginPath();
        pts.forEach((q, i) => (i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]))); g.stroke();
      },
      path(d, c, lw) {
        const p = new Path2D(d);
        if (lw) { g.strokeStyle = c; g.lineWidth = lw; g.lineCap = 'round'; g.lineJoin = 'round'; g.stroke(p); }
        else { g.fillStyle = c; g.fill(p); }
      },
      // A line of somebody's handwriting: joined loops and waves that are not words.
      scrawl(x, y, len, size, c, r) {
        g.strokeStyle = c; g.lineWidth = size * 0.11; g.lineCap = 'round'; g.lineJoin = 'round';
        let at = x;
        while (at < x + len - size * 0.6) {
          const end = Math.min(x + len, at + size * (1.5 + r() * 2.2));
          g.beginPath(); g.moveTo(at, y + size * 0.2);
          while (at < end) {
            const w = size * (0.28 + r() * 0.3), up = r() < 0.16 ? 0.85 : 0.2 + r() * 0.28;
            g.bezierCurveTo(at + w * 1.2, y - size * up, at - w * 0.1, y - size * up, at + w * 0.6, y + size * 0.12);
            g.quadraticCurveTo(at + w * 0.8, y + size * 0.3, at + w, y + size * 0.15);
            at += w;
          }
          g.stroke(); at += size * 0.55;
        }
      },
      at(x, y, a, fn) { g.save(); g.translate(x, y); g.rotate(a); fn(); g.restore(); },
      g,
    };
    return b;
  }

  // ---------- catalogue ----------
  // w, h: size in cm. z: how thick (for the contact shade). lay: 0 flat sheet, 1 ordinary, 2 small.
  // round: footprint is an ellipse. cover: can hide something under it.
  const T = {};
  const def = (name, w, h, z, lay, draw, more) => { T[name] = { name, w, h, z, lay, draw, ...more }; };
  const pickC = (p, r) => p.c[Math.floor(r() * p.c.length)];

  def('scissors', 9, 19, 0.5, 1, (b, p, r, o) => {
    const c = o.color || pickC(p, r), m = o.left ? -1 : 1;
    b.g.scale(m, 1);
    b.poly([[-0.25, 0.8], [1.25, -8.9], [1.45, -9.3], [1.55, -8.6], [0.8, 1]], METAL.mid);
    b.poly([[0.25, 0.8], [-1.25, -8.9], [-1.45, -9.3], [-1.55, -8.6], [-0.8, 1]], METAL.hi);
    b.line([[-0.5, 0.5], [1.4, 4]], 1, c); b.line([[0.5, 0.5], [-1.4, 3.6]], 1, c);
    const eye = (x, y, rx, ry, a) => { b.g.strokeStyle = c; b.g.lineWidth = 0.85; b.g.beginPath(); b.g.ellipse(x, y, rx, ry, a, 0, TAU); b.g.stroke(); };
    eye(2.3, 6, 1.35, 2.2, -0.45); eye(-2.3, 5.4, 1.45, 1.65, 0.6);
    b.disc(0, 0.3, 0.45, METAL.dk); b.disc(0, 0.3, 0.18, METAL.hi);
  });

  def('stapler', 3.6, 12, 2.5, 1, (b, p, r) => {
    const c = pickC(p, r);
    b.box(3.6, 12, METAL.lo, 1.1);
    b.rect(-1.65, -5.6, 3.3, 11, c, 1.4);
    b.rect(-1.65, 2.2, 3.3, 3.2, shade(c, -0.18), 1.4);
    b.rect(-0.45, -4.8, 0.9, 6.2, shade(c, 0.28), 0.45);
    b.disc(0, -5.1, 0.35, METAL.hi);
  });

  def('tapeMeasure', 7.6, 6.4, 2.6, 1, (b, p, r) => {
    const c = pickC(p, r);
    b.rect(1.2, 1.3, 2.6, 1.6, '#e9c85a');
    for (let x = 1.5; x < 3.8; x += 0.35) b.line([[x, 2.9], [x, 2.35]], 0.08, INK, 'butt');
    b.rect(3.45, 1.1, 0.35, 2, METAL.lo);
    b.rect(-3.8, -3.2, 6.4, 6.3, c, 2);
    b.disc(-0.6, -0.05, 2.1, shade(c, -0.22)); b.disc(-0.6, -0.05, 1.5, shade(c, 0.35)); b.disc(-0.6, -0.05, 0.35, METAL.lo);
    b.rect(-2.2, -3.2, 2.6, 0.55, DARK, 0.25);
  });

  const cell = (b, x, c, len = 5) => {
    b.rect(x - 0.72, -len / 2, 1.44, len, METAL.mid, 0.25);
    b.rect(x - 0.24, -len / 2 - 0.22, 0.48, 0.3, METAL.lo, 0.1);
    b.rect(x - 0.72, -len / 2 + 0.3, 1.44, len * 0.62, c);
    b.rect(x - 0.72, -len / 2 + 0.3 + len * 0.62, 1.44, len * 0.22, DARK);
    b.rect(x - 0.45, -len / 2 + 0.4, 0.28, len - 0.9, 'rgba(255,255,255,0.35)', 0.14);
  };
  def('batteries', 6, 5.6, 1.4, 1, (b, p, r) => {
    const c = pickC(p, r);
    [-2.2, -0.73, 0.73, 2.2].forEach((x, i) => b.at(0, (r() - 0.5) * 0.35, 0, () => cell(b, x, i === 3 && r() < 0.6 ? pickC(p, r) : c)));
    b.line([[-3, 0.3], [-1.4, 0.55], [0.4, 0.15], [3, 0.4]], 0.3, '#b5744a');
  });
  def('battery', 1.5, 5.4, 1.4, 2, (b, p, r) => cell(b, 0, pickC(p, r)));

  def('foreignCoin', 2.8, 2.8, 0.25, 2, (b) => {
    b.poly(Array.from({ length: 11 }, (_, i) => [Math.cos((i * TAU) / 11) * 1.4, Math.sin((i * TAU) / 11) * 1.4]), BRASS.mid);
    b.disc(0, 0, 1.05, METAL.mid); b.disc(0, 0, 0.8, METAL.hi);
    b.path('M-0.55 0.1 Q-0.2 -0.45 0 0.05 Q0.2 -0.45 0.55 0.1 M0 0.05 L0 0.45 M-0.25 0.5 L0.25 0.5', METAL.lo, 0.13);
  }, { round: true });

  def('coins', 5.6, 4.6, 0.5, 2, (b, p, r) => {
    const one = (x, y, rad, c, hole) => {
      b.disc(x + 0.08, y + 0.14, rad, shade(c, -0.35)); b.disc(x, y, rad, c);
      b.ring(x, y, rad * 0.74, 0.1, shade(c, -0.2));
      if (hole) b.disc(x, y, rad * 0.22, shade(c, -0.55));
    };
    one(-1.5, -0.9, 1.17, '#d7d9d6'); one(1.1, -1.1, 1.1, BRASS.mid, true); one(-0.3, 0.9, 1.3, '#b8805a'); one(1.6, 0.8, 1, '#d7d9d6', true);
  });

  const key = (b, c, len, r) => {
    b.ring(0, 0, 0.85, 0.55, c);
    b.rect(-0.28, 0.7, 0.56, len, c, 0.15);
    for (let y = len * 0.45; y < len + 0.3; y += 0.42) b.rect(0.2, y, 0.2 + r() * 0.45, 0.34, c);
    b.line([[-0.05, 1.1], [-0.05, len]], 0.1, shade(c, -0.25));
  };
  def('keys', 7.5, 8, 0.6, 1, (b, p, r) => {
    b.ring(0, -2.4, 1.35, 0.25, METAL.lo);
    b.at(-0.6, -1.3, 0.62, () => key(b, BRASS.mid, 3.8, r));
    b.at(0.7, -1.3, -0.5, () => key(b, METAL.mid, 4.3, r));
    b.at(0, -0.9, 0.05, () => key(b, METAL.lo, 4.8, r));
  });
  def('tagKey', 5.4, 9.2, 0.5, 1, (b, p, r, o) => {
    b.line([[0.2, -3.5], [-1.1, -2], [-1.3, -0.4]], 0.14, p.c[0]);
    b.at(0.9, -3.5, -0.25, () => key(b, BRASS.lo, 5.6, r));
    b.at(-1.3, 2, 0.14, () => {
      b.poly([[-1.2, -1.7], [-0.5, -2.5], [0.5, -2.5], [1.2, -1.7], [1.2, 2.3], [-1.2, 2.3]], PAPER2);
      b.disc(0, -1.75, 0.28, INK);
      window.DRAWER.words(b.g, 'o', 1, o.words, 0, 0.9, INK, 'center');
    });
  });

  def('buttonBag', 5.4, 6.6, 0.3, 1, (b, p, r) => {
    b.box(5.4, 6.6, 'rgba(232,240,240,0.62)', 0.35);
    b.rect(-2.7, -2.5, 5.4, 0.25, p.c[1]); b.rect(-2.7, -2.1, 5.4, 0.12, 'rgba(120,140,145,0.6)');
    const c = pickC(p, r);
    b.disc(0.2, 1.08, 1.45, shade(c, -0.35)); b.disc(0.1, 0.9, 1.45, c); b.ring(0.1, 0.9, 1.05, 0.18, shade(c, -0.15));
    for (const [x, y] of [[-0.3, 0.55], [0.5, 0.55], [-0.3, 1.25], [0.5, 1.25]]) b.disc(x, y, 0.2, shade(c, -0.55));
    b.line([[-0.3, 0.55], [0.5, 1.25]], 0.13, PAPER);
    b.poly([[-2.4, 3.1], [-1.4, 3.1], [2.4, -1.6], [1.8, -1.9]], 'rgba(255,255,255,0.34)');
  });

  def('manual', 10, 14.5, 0.4, 0, (b, p, r) => {
    b.box(10, 14.5, PAPER, 0.1);
    b.rect(-5, -7.25, 5, 14.5, '#ece6d6');
    b.rect(-4.3, -6.4, 3.6, 0.7, INK);
    b.ring(-2.5, -3, 1.5, 0.14, INK); b.line([[-2.5, -3], [-1.4, -4]], 0.14, INK); b.line([[-1, -1.8], [-0.4, -1]], 0.14, INK);
    for (let y = 0; y < 6; y += 0.7) b.rect(-4.3, y, 2 + r() * 1.7, 0.2, '#9d968a');
    b.rect(0.8, -6.2, 3.4, 3.4, '#d9d3c4'); b.rect(1.5, -5.5, 2, 2, INK); b.rect(1.9, -5.1, 1.2, 1.2, PAPER);
    for (let y = -1.8; y < 6.4; y += 0.65) b.rect(0.8, y, 2.4 + r() * 1.6, 0.18, '#9d968a');
    b.line([[0, -7.2], [0, 7.2]], 0.1, '#c5bca8');
  }, { cover: true });

  def('phone', 5, 11.4, 1.8, 1, (b, p, r) => {
    const c = r() < 0.5 ? METAL.mid : pickC(p, r);
    b.rect(-2.2, -6.5, 0.7, 1.6, DARK, 0.3);
    b.box(5, 11.4, c, 1.5);
    b.rect(-1.8, -4.3, 3.6, 3.9, DARK, 0.3); b.rect(-1.5, -4, 3, 3.3, '#8fa393', 0.15);
    b.rect(-0.9, -5.15, 1.8, 0.28, DARK, 0.14);
    b.rect(-1.7, 0.1, 1, 0.6, shade(c, -0.3), 0.3); b.rect(0.7, 0.1, 1, 0.6, shade(c, -0.3), 0.3); b.disc(0, 0.55, 0.55, shade(c, -0.3));
    for (let y = 0; y < 4; y++) for (let x = -1; x <= 1; x++) b.rect(x * 1.35 - 0.52, 1.4 + y * 0.92, 1.04, 0.62, shade(c, 0.45), 0.3);
  });

  def('charger', 8.6, 9, 1.6, 1, (b, p) => {
    for (let i = 0; i < 4; i++) {
      b.g.strokeStyle = i % 2 ? '#3d3a39' : DARK; b.g.lineWidth = 0.34; b.g.beginPath();
      b.g.ellipse(-0.3 + i * 0.18, 1 - i * 0.1, 3.7 - i * 0.22, 2.9 - i * 0.1, i * 0.13 - 0.2, 0, TAU); b.g.stroke();
    }
    b.line([[-3.6, 1.2], [-3.9, -1.6], [-1.6, -2.8]], 0.34, DARK);
    b.rect(-2.2, -4.5, 3.6, 3, '#45423f', 0.5); b.rect(-1.5, -3.8, 2.2, 1.6, DARK, 0.3);
    b.line([[1.4, -3], [3, -2.4], [3.2, -0.6]], 0.34, DARK);
    b.rect(2.75, -0.9, 0.9, 1.4, DARK, 0.2); b.rect(2.98, 0.4, 0.44, 0.7, METAL.mid);
    b.rect(-0.9, 3.5, 2.2, 0.55, p.c[0], 0.2);
  });

  def('drawing', 17, 13, 0.08, 0, (b, p, r) => {
    b.box(17, 13, r() < 0.25 ? '#f6ecd2' : WHITE);
    const kind = Math.floor(r() * 4), red = '#d2554a', blue = '#4a6ea8', green = '#5f9c5a', sun = '#e8a13a';
    const person = (x, h) => {
      const hy = 4.4 - 4.4 * h;
      b.ring(x, hy, 0.85 * h + 0.1, 0.2, INK); b.line([[x, hy + h], [x, hy + 2.8 * h], [x - 0.8 * h, 4.4]], 0.2, INK);
      b.line([[x, hy + 2.8 * h], [x + 0.8 * h, 4.4]], 0.2, INK); b.line([[x - 1.1 * h, hy + 1.3], [x, hy + 1.8 * h], [x + 1.1 * h, hy + 1.3]], 0.2, INK);
      b.disc(x - 0.28 * h, hy - 0.1, 0.1, INK); b.disc(x + 0.28 * h, hy - 0.1, 0.1, INK);
    };
    const sunAt = (x, y) => { b.disc(x, y, 1.3, sun); for (let i = 0; i < 9; i++) b.at(x, y, (i * TAU) / 9, () => b.line([[1.7, 0], [2.4, 0]], 0.22, sun)); };
    const ground = () => b.line([[-7.8, 4.6], [-3, 4.3], [1, 4.8], [7.6, 4.4]], 0.3, green);
    if (kind === 0) {
      sunAt(-5.6, -3.8); ground();
      b.line([[-0.8, 4.4], [-0.6, 0.2], [2.3, -2.6], [5.6, 0], [5.5, 4.4]], 0.28, red);
      b.line([[-0.6, 0.2], [5.6, 0]], 0.28, red); b.line([[1.5, 4.5], [1.6, 2], [3.2, 2], [3.1, 4.5]], 0.22, blue);
      person(-5.4, 1); person(-3, 0.65);
    } else if (kind === 1) {
      // a very large cat
      b.line([[-3.6, -0.6], [-3.9, -4], [-1.8, -2.4], [1, -2.5], [3.2, -4.1], [2.9, -0.5]], 0.3, sun);
      b.ring(-0.3, 0.2, 3.5, 0.3, sun); b.disc(-1.6, -0.6, 0.35, INK); b.disc(1, -0.6, 0.35, INK); b.poly([[-0.7, 0.5], [0.1, 0.5], [-0.3, 1]], red);
      for (const k of [-1, 1]) for (const dy of [0.5, 1.3]) b.line([[-0.3 + k * 1.3, 0.9], [-0.3 + k * 5, dy]], 0.14, INK);
      person(5.8, 0.6); ground();
    } else if (kind === 2) {
      b.line([[-5.5, 1.8], [-5.5, -0.4], [-2.8, -0.6], [-1.4, -2.8], [2.8, -2.7], [4, -0.5], [6, -0.2], [6, 1.9], [-5.5, 1.8]], 0.3, blue);
      for (const x of [-3, 3.4]) { b.ring(x, 2.5, 1.2, 0.3, INK); b.disc(x, 2.5, 0.25, INK); }
      b.line([[-0.6, -2.6], [-0.6, -0.5], [2.6, -0.5]], 0.2, blue); sunAt(5.4, -4); b.line([[-7.6, 4], [7.6, 3.8]], 0.3, INK);
    } else {
      for (const [x, y, c] of [[-4.5, -1.5, red], [0.2, 0.2, sun], [4.8, -2.2, '#c2607a']]) {
        b.line([[x, y], [x - 0.3, 4.4]], 0.25, green); for (let i = 0; i < 6; i++) b.ring(x + Math.cos(i * TAU / 6) * 1.2, y + Math.sin(i * TAU / 6) * 1.2, 0.75, 0.26, c); b.disc(x, y, 0.6, c);
      }
      ground();
    }
    b.at(-7.6, -5.7, -0.7, () => b.box(3, 1.1, 'rgba(214,196,120,0.6)'));
    b.scrawl(2.4, -5.3, 4.6, 0.9, blue, r);
  }, { cover: true });

  def('toothCase', 3.2, 3.2, 1, 2, (b, p) => {
    b.disc(0, 0, 1.6, WOOD2); b.disc(0, 0, 1.35, WOOD); b.disc(0, 0, 1.05, p.c[1]);
    b.path('M-0.45 -0.4 Q0 -0.65 0.45 -0.4 Q0.55 0.1 0.28 0.55 Q0.18 0.62 0.1 0.2 Q0 0.05 -0.1 0.2 Q-0.18 0.62 -0.28 0.55 Q-0.55 0.1 -0.45 -0.4', WHITE);
  }, { round: true });

  def('bobbin', 2.3, 2.3, 1.1, 2, (b, p, r, o) => {
    b.disc(0, 0, 1.15, METAL.mid); b.disc(0, 0, 0.95, o.color || pickC(p, r));
    b.ring(0, 0, 0.7, 0.07, 'rgba(0,0,0,0.18)'); b.disc(0, 0, 0.5, METAL.hi); b.disc(0, 0, 0.18, METAL.dk);
    for (let i = 0; i < 4; i++) b.disc(Math.cos(i * TAU / 4 + 0.7) * 0.33, Math.sin(i * TAU / 4 + 0.7) * 0.33, 0.07, METAL.lo);
  }, { round: true });

  def('spool', 3.4, 4.6, 2.8, 1, (b, p, r) => {
    const c = pickC(p, r);
    b.rect(-1.4, -1.9, 2.8, 3.8, c, 0.4);
    for (let y = -1.6; y < 1.8; y += 0.3) b.line([[-1.35, y + 0.15], [1.35, y - 0.05]], 0.06, shade(c, -0.22), 'butt');
    b.rect(-1.7, -2.3, 3.4, 0.6, WOOD, 0.25); b.rect(-1.7, 1.7, 3.4, 0.6, WOOD2, 0.25);
    b.line([[0.9, 0.2], [1.55, 1.1], [1.2, 2.25]], 0.07, shade(c, -0.1));
  });

  def('harmonica', 12.4, 3, 1.8, 1, (b, p, r) => {
    b.box(12.4, 3, METAL.mid, 0.6);
    b.rect(-6.2, -0.35, 12.4, 1.1, p.c[0]);
    for (let x = -5.2; x < 5; x += 1.05) b.rect(x, -0.18, 0.66, 0.75, DARK, 0.1);
    b.rect(-5.4, -1.2, 10.8, 0.45, METAL.hi, 0.2);
    b.disc(-5.7, -0.95, 0.2, METAL.dk); b.disc(5.7, -0.95, 0.2, METAL.dk);
    b.rect(-5.4, 0.95, 10.8, 0.25, METAL.lo, 0.1);
  });

  def('float', 1.8, 17, 1.2, 1, (b) => {
    b.line([[0, -8.3], [0, -3.4]], 0.24, '#e26a3c'); b.line([[0, -7.4], [0, -6.4]], 0.24, '#f0cf4e', 'butt'); b.line([[0, -5.4], [0, -4.4]], 0.24, '#8fb75a', 'butt');
    b.path('M0 -3.8 C1.1 -2.6 1 1.6 0 3.6 C-1 1.6 -1.1 -2.6 0 -3.8', WOOD);
    b.path('M0 -3.8 C1.1 -2.6 1 -1.4 0.85 -0.8 L-0.85 -0.8 C-1 -1.4 -1.1 -2.6 0 -3.8', '#d8563a');
    b.line([[0, 3.5], [0, 7.8]], 0.2, DARK); b.ring(0, 8.1, 0.25, 0.1, METAL.lo);
    b.line([[-0.4, -2.4], [-0.45, 0.6]], 0.16, 'rgba(255,255,255,0.45)');
  });

  def('chess', 3.4, 7.6, 2.8, 1, (b, p, r) => {
    const dark = r() < 0.5, c = dark ? '#3b302b' : '#e6d3ae', hi = dark ? '#5a4a41' : '#f4e7c8';
    b.oval(0, 3.1, 1.65, 0.7, c); b.oval(0, 2.5, 1.45, 0.6, hi);
    b.path('M-1.1 2.4 C-0.3 1.2 -0.55 -0.2 -0.6 -1 L0.6 -1 C0.55 -0.2 0.3 1.2 1.1 2.4 Z', c);
    b.oval(0, -1.1, 1.15, 0.38, hi); b.disc(0, -2.4, 1.15, c); b.disc(-0.35, -2.75, 0.32, hi); b.disc(0, -3.55, 0.3, c);
  });

  def('shogi', 2.6, 3, 0.8, 2, (b, p, r) => {
    b.poly([[0, -1.5], [0.95, -1], [1.3, 1.5], [-1.3, 1.5], [-0.95, -1]], '#e3c088');
    b.line([[-1.2, 1.35], [1.2, 1.35]], 0.18, '#b99256', 'butt');
    b.path('M-0.45 -0.55 L0.45 -0.6 M0 -0.85 L0 0.1 M-0.55 0.15 Q0 -0.05 0.55 0.2 M-0.3 0.4 L-0.55 0.95 M0.15 0.4 Q0.3 0.9 0.65 0.9', DARK, 0.17);
  });

  def('goStones', 5.4, 4.2, 0.9, 2, (b) => {
    for (const [x, y, c, h] of [[-1.5, -0.7, DARK, '#55504d'], [0.8, -0.9, '#efeadd', WHITE], [-0.2, 0.85, '#efeadd', WHITE], [1.6, 0.7, DARK, '#55504d']]) {
      b.disc(x, y, 1.1, c); b.oval(x - 0.3, y - 0.35, 0.42, 0.28, h, -0.6);
    }
  });

  def('ginkgo', 6.2, 7.6, 0.08, 2, (b, p, r) => {
    const c = r() < 0.5 ? '#c9a44a' : '#b98f45';
    b.path('M0 1.2 C-1.2 1 -3.2 -0.2 -3.1 -1.8 C-2.5 -3 -1 -3.8 -0.4 -3.3 L0 -1.6 L0.4 -3.4 C1.2 -3.8 2.7 -2.9 3.1 -1.6 C3 -0.1 1.2 1 0 1.2', c);
    for (let i = -4; i <= 4; i++) b.line([[0, 1], [i * 0.62, -2.2 + Math.abs(i) * 0.25]], 0.05, shade(c, -0.22));
    b.path('M0 1.1 Q-0.1 2.6 0.7 3.7', shade(c, -0.3), 0.18);
  });

  def('pencils', 6.2, 11.5, 0.8, 1, (b, p, r) => {
    const c = p.c[2];
    [11.4, 8.2, 9.6, 5.3, 6.8].forEach((len, i) => {
      const x = -2.4 + i * 1.18, l = len * (0.9 + r() * 0.1), top = 5.7 - l;
      b.rect(x - 0.4, top + 1.3, 0.8, l - 1.3, c);
      b.rect(x - 0.13, top + 1.3, 0.26, l - 1.3, shade(c, 0.25));
      b.poly([[x - 0.4, top + 1.35], [x, top], [x + 0.4, top + 1.35]], '#e2bd8a');
      b.poly([[x - 0.13, top + 0.45], [x, top], [x + 0.13, top + 0.45]], DARK);
      b.rect(x - 0.4, 4.5, 0.8, 0.35, BRASS.hi);
    });
  });

  def('stamps', 6.6, 5.6, 0.05, 2, (b, p, r) => {
    const one = (x, y, a, c, kind) => b.at(x, y, a, () => {
      b.box(2.4, 2.9, WHITE);
      for (let t = -1.2; t <= 1.21; t += 0.4) for (const [px, py] of [[t, -1.45], [t, 1.45]]) b.g.clearRect(px - 0.11, py - 0.11, 0.22, 0.22);
      for (let t = -1.45; t <= 1.46; t += 0.414) for (const px of [-1.2, 1.2]) b.g.clearRect(px - 0.11, t - 0.11, 0.22, 0.22);
      b.box(1.8, 2.3, c);
      if (kind === 0) { b.poly([[-0.9, 0.8], [-0.1, -0.5], [0.3, 0.1], [0.55, -0.2], [0.9, 0.8]], PAPER); b.disc(0.4, -0.65, 0.22, PAPER); }
      else if (kind === 1) { for (let i = 0; i < 5; i++) b.disc(Math.cos(i * TAU / 5) * 0.4, -0.1 + Math.sin(i * TAU / 5) * 0.4, 0.3, PAPER); b.disc(0, -0.1, 0.2, BRASS.mid); }
      else { b.oval(-0.1, 0.1, 0.55, 0.36, PAPER); b.disc(0.4, -0.25, 0.25, PAPER); b.poly([[-0.5, 0], [-0.9, -0.35], [-0.6, 0.3]], PAPER); }
    });
    const k = Math.floor(r() * 3);
    one(-1.7, -0.5, -0.16, p.c[0], k); one(1.7, -0.9, 0.12, p.c[1], (k + 1) % 3); one(0.3, 1.05, 0.04, p.c[3], (k + 2) % 3);
  });

  def('wristband', 8.4, 8.4, 0.3, 1, (b, p, r) => {
    const g = b.g;
    g.lineCap = 'butt'; g.strokeStyle = '#e9eef0'; g.lineWidth = 1.7; g.beginPath(); g.arc(0, 0, 3.3, 0.35, TAU - 0.25); g.stroke();
    g.strokeStyle = 'rgba(110,130,140,0.5)'; g.lineWidth = 0.1;
    for (const rr of [2.45, 4.15]) { g.beginPath(); g.arc(0, 0, rr, 0.35, TAU - 0.25); g.stroke(); }
    b.at(0, 0, -2.3, () => { b.at(0, -3.3, 0, () => { b.box(3.4, 1.35, WHITE, 0.2); b.scrawl(-1.4, -0.2, 2.8, 0.42, INK, r); for (let x = -1.4; x < 0.6; x += 0.18) b.line([[x, 0.15], [x, 0.55]], r() < 0.5 ? 0.05 : 0.1, DARK, 'butt'); }); });
    b.disc(Math.cos(0.45) * 3.3, Math.sin(0.45) * 3.3, 0.32, p.c[0]);
    for (const a of [5.4, 5.65, 5.9]) b.disc(Math.cos(a) * 3.3, Math.sin(a) * 3.3, 0.18, '#aebbc0');
  });

  def('photo', 9, 13, 0.1, 0, (b, p, r) => {
    b.box(9, 13, '#efeade', 0.15);
    b.box(8.2, 12.2, '#e9e3d3');
    if (r() < 0.45) {
      // face up: a day somewhere, two people too far off to know
      b.box(8.2, 12.2, '#b9cbd0'); b.rect(-4.1, 0.6, 8.2, 5.5, pickC(p, r));
      b.path('M-4.1 1 Q-1.5 -2.6 1 0.4 Q2.6 -1 4.1 0.2 L4.1 1.4 L-4.1 1.4 Z', '#8fa592');
      b.disc(2.2, -3.6, 0.9, PAPER);
      for (const [x, h, c] of [[-1.4, 1, DARK], [0.3, 0.72, '#7b4b45']]) { b.disc(x, 4.2 - 2.9 * h, 0.55 * h, '#e8c8a4'); b.path(`M${x - 0.75 * h} 4.4 L${x - 0.45 * h} ${4.2 - 2.2 * h} L${x + 0.45 * h} ${4.2 - 2.2 * h} L${x + 0.75 * h} 4.4 Z`, c); }
    } else {
      // face down, a few words on the back
      for (let y = -4.5; y < 5; y += 2.4) b.at(-1.4, y, -0.5, () => b.rect(0, 0, 2.6, 0.12, '#c9c2ae'));
      b.at(0, -3.6, -0.04, () => { b.scrawl(-3.2, 0, 4.6, 0.85, '#4b5a7c', r); b.scrawl(-3.2, 1.5, 3, 0.85, '#4b5a7c', r); });
    }
  }, { cover: true });

  def('matchbox', 5.6, 3.8, 1.8, 2, (b, p, r) => {
    const c = pickC(p, r);
    b.box(5.6, 3.8, '#6b4f3c', 0.2); b.box(4.8, 3.8, c, 0.15);
    b.box(3.6, 2.7, PAPER, 0.15);
    const kind = Math.floor(r() * 3);
    if (kind === 0) { b.disc(0, -0.15, 0.75, p.c[0]); b.poly([[-1.1, 0.9], [0, -0.3], [1.1, 0.9]], p.c[2]); }
    else if (kind === 1) { for (let i = 0; i < 6; i++) b.at(0, 0, (i * TAU) / 6, () => b.oval(0.6, 0, 0.55, 0.28, p.c[0])); b.disc(0, 0, 0.28, BRASS.mid); }
    else { b.oval(-0.2, 0.1, 1, 0.55, p.c[2]); b.poly([[0.6, 0.1], [1.45, -0.55], [1.45, 0.7]], p.c[2]); b.disc(-0.7, -0.05, 0.13, PAPER); }
    b.rect(-2.4, 1.5, 4.8, 0.3, '#5a4233');
  });

  def('bulb', 6.2, 10.8, 5, 1, (b) => {
    b.disc(0, -2.3, 3.05, 'rgba(244,240,220,0.88)');
    b.path('M-3 -1.8 C-2.8 0.6 -1.6 1.2 -1.4 2.6 L1.4 2.6 C1.6 1.2 2.8 0.6 3 -1.8 Z', 'rgba(244,240,220,0.88)');
    b.rect(-1.4, 2.5, 2.8, 2.4, METAL.mid, 0.3);
    for (const y of [3, 3.65, 4.3]) b.line([[-1.45, y + 0.2], [1.45, y - 0.15]], 0.2, METAL.lo);
    b.rect(-0.6, 4.8, 1.2, 0.55, METAL.dk, 0.2);
    b.path('M-0.7 2.5 L-0.9 -1.6 L-0.45 -2.2 L0 -1.5 L0.45 -2.2 L0.9 -1.6 L0.7 2.5', '#8c7f5e', 0.12);
    b.path('M-2.1 -3.2 Q-1.5 -4.5 -0.2 -4.7', WHITE, 0.45);
  });

  const screw = (b, x, y, a, c) => b.at(x, y, a, () => {
    b.line([[0, 0], [1.7, 0]], 0.3, c);
    for (let t = 0.45; t < 1.6; t += 0.3) b.line([[t, -0.25], [t + 0.12, 0.25]], 0.1, shade(c, -0.25));
    b.disc(0, 0, 0.48, shade(c, 0.2)); b.path('M-0.28 0 L0.28 0 M0 -0.28 L0 0.28', METAL.dk, 0.11);
  });
  def('screwLid', 7.6, 7.6, 1.5, 1, (b, p, r) => {
    const c = pickC(p, r);
    b.disc(0, 0, 3.8, shade(c, -0.15)); b.disc(0, 0, 3.5, c); b.disc(0, 0, 3, METAL.mid); b.disc(0, 0, 2.8, METAL.hi);
    for (let i = 0; i < 9; i++) { const a = r() * TAU, d = r() * 1.5; screw(b, Math.cos(a) * d - 0.5, Math.sin(a) * d, r() * TAU, r() < 0.3 ? BRASS.mid : METAL.lo); }
    b.ring(1.4, 1.2, 0.45, 0.28, METAL.dk); b.ring(-1.6, -1, 0.35, 0.22, BRASS.lo);
  }, { round: true });
  def('screws', 5, 4, 0.4, 2, (b, p, r) => { screw(b, -2, -1.2, 0.3, METAL.lo); screw(b, 1.8, -0.4, 2.6, METAL.mid); screw(b, -1, 1.3, -0.2, BRASS.mid); });

  def('candles', 5, 7, 0.7, 2, (b, p, r) => {
    [-1.6, -0.5, 0.6, 1.7].forEach((x, i) => b.at(x, (r() - 0.5) * 1.2, (r() - 0.5) * 0.3, () => {
      const c = p.c[i % p.c.length], len = 3.8 + r() * 1.6;
      b.rect(-0.35, -len / 2, 0.7, len, c, 0.2);
      for (let y = -len / 2 + 0.3; y < len / 2 - 0.3; y += 0.85) b.poly([[-0.35, y + 0.4], [0.35, y], [0.35, y + 0.28], [-0.35, y + 0.68]], WHITE);
      b.oval(0.05, -len / 2, 0.42, 0.22, WHITE);
      b.path(`M0 ${-len / 2} q0.05 -0.4 0.3 -0.55`, DARK, 0.14);
    }));
  });

  def('soySauce', 5.4, 5.4, 0.9, 2, (b, p) => {
    const fish = (x, y, a) => b.at(x, y, a, () => {
      b.path('M-2 0 C-1.6 -1.3 0.6 -1.2 1.4 -0.3 L2 -0.7 L2 0.7 L1.4 0.3 C0.6 1.2 -1.6 1.3 -2 0 Z', 'rgba(235,235,225,0.9)');
      b.path('M-1.7 0.1 C-1.3 -0.7 0.3 -0.8 1.1 -0.1 C0.3 0.9 -1.2 0.9 -1.7 0.1 Z', '#5a2f22');
      b.rect(-2.55, -0.38, 0.65, 0.76, '#c8463a', 0.18); b.disc(-1.15, -0.4, 0.17, WHITE);
    });
    fish(0.1, -1.2, -0.25); fish(-0.1, 1.3, 0.12);
  });

  def('chopsticks', 2.6, 21, 0.6, 1, (b, p, r) => {
    b.poly([[-0.85, -10.5], [-0.08, -10.5], [-0.12, -6], [-0.95, -6]], WOOD); b.poly([[0.85, -10.5], [0.08, -10.5], [0.12, -6], [0.95, -6]], WOOD);
    b.rect(-1.3, -8, 2.6, 18.5, PAPER2, 0.2);
    b.poly([[-1.3, -8], [0, -7], [1.3, -8], [1.3, -7.4], [0, -6.4], [-1.3, -7.4]], '#cbbd9a');
    const c = pickC(p, r), y = r() < 0.5 ? 2.6 : -5.6;
    if (r() < 0.7) { b.rect(-1.3, y, 2.6, y > 0 ? 4.4 : 2.2, c); b.disc(0, y > 0 ? 4.8 : -4.5, 0.7, PAPER2); b.disc(0, y > 0 ? 4.8 : -4.5, 0.3, c); }
    b.at(0, -2, Math.PI / 2, () => b.scrawl(-3.2, 0, 6.4, 0.8, INK, r));
  });

  def('whistle', 5.4, 3.6, 1.8, 2, (b, p, r) => {
    const c = r() < 0.5 ? METAL.mid : pickC(p, r);
    b.ring(-2.1, -1.15, 0.6, 0.22, METAL.lo);
    b.rect(-0.6, -0.8, 3.3, 1.3, c, 0.3); b.disc(-0.7, 0.2, 1.55, c);
    b.rect(2.25, -0.8, 0.45, 1.3, shade(c, -0.2));
    b.rect(-0.1, -0.8, 0.9, 0.5, DARK); b.disc(-0.8, 0.3, 0.7, shade(c, -0.2)); b.disc(-1.05, -0.05, 0.25, shade(c, 0.45));
  });

  def('compass', 5.6, 5.6, 1.4, 2, (b, p, r) => {
    b.ring(0, -2.55, 0.35, 0.25, BRASS.lo);
    b.disc(0, 0.2, 2.6, BRASS.lo); b.disc(0, 0.2, 2.35, BRASS.mid); b.disc(0, 0.2, 1.95, PAPER);
    for (let i = 0; i < 16; i++) b.at(0, 0.2, (i * TAU) / 16, () => b.line([[0, -1.85], [0, i % 4 ? -1.6 : -1.3]], 0.09, INK, 'butt'));
    b.at(0, 0.2, -0.5 + r(), () => { b.poly([[0, -1.5], [0.33, 0], [-0.33, 0]], '#cc4b3c'); b.poly([[0, 1.5], [0.33, 0], [-0.33, 0]], '#4a5560'); b.disc(0, 0, 0.22, BRASS.hi); });
    b.path('M-1.5 -0.6 Q-1 -1.5 0 -1.75', 'rgba(255,255,255,0.8)', 0.2);
  }, { round: true });

  def('glasses', 14, 5.6, 1.4, 1, (b, p, r) => {
    const c = r() < 0.5 ? '#6b4a37' : pickC(p, r);
    b.line([[-6.6, -0.6], [-6.1, -2.4], [3.2, -1.5]], 0.34, shade(c, -0.25));
    b.line([[6.6, -0.6], [6.3, -2.6], [-3, -2.1]], 0.34, c);
    for (const x of [-3.6, 3.6]) {
      b.rect(x - 3, -1.2, 6, 3.8, 'rgba(205,225,230,0.45)', 1.6);
      b.g.strokeStyle = c; b.g.lineWidth = 0.45; b.g.beginPath(); b.g.roundRect(x - 3, -1.2, 6, 3.8, 1.6); b.g.stroke();
      b.line([[x - 1.9, 1], [x - 0.4, -0.5]], 0.22, 'rgba(255,255,255,0.8)');
    }
    b.path('M-0.6 -0.2 Q0 -0.9 0.6 -0.2', c, 0.4);
  });

  def('hanko', 6.8, 3, 1.6, 1, (b, p) => {
    b.box(6.8, 3, shade(p.c[0], -0.2), 0.5);
    b.rect(-3.1, -1.2, 4.4, 2.4, DARK, 0.4);
    b.rect(-2.9, -0.62, 4.1, 1.24, '#d9c49a', 0.55); b.rect(-2.9, -0.62, 0.8, 1.24, '#a8432f', 0.4);
    b.disc(2.3, 0, 0.9, '#b5402f'); b.ring(2.3, 0, 0.55, 0.1, '#8e2f22');
  });

  def('inkPad', 5.4, 4, 1.2, 2, (b, p) => { b.box(5.4, 4, DARK, 0.6); b.box(4.6, 3.2, METAL.mid, 0.4); b.box(3.8, 2.4, '#a93a2e', 0.2); b.oval(-0.5, -0.3, 0.9, 0.5, '#8d2e24'); });

  def('seedPacket', 8, 11.6, 0.3, 0, (b, p, r) => {
    const kind = Math.floor(r() * 4), band = pickC(p, r);
    b.box(8, 11.6, r() < 0.3 ? '#d9c39a' : PAPER, 0.15);
    b.rect(-4, -5.8, 8, 1.1, band); b.line([[-3.9, -4.3], [3.9, -4.3]], 0.08, '#b9ae95');
    b.rect(-3.3, -3.6, 6.6, 6.2, shade(pickC(p, r), 0.4), 0.2);
    const leaf = () => { b.oval(-1.3, 1.3, 1.3, 0.55, '#6c9a57', 0.5); b.oval(1.3, 0.8, 1.3, 0.55, '#6c9a57', -0.5); };
    if (kind === 0) {
      const c = pickC(p, r);
      b.line([[0, 2.6], [0, -0.5]], 0.35, '#5d8a4c'); leaf();
      for (let i = 0; i < 8; i++) b.at(0, -1.2, (i * TAU) / 8, () => b.oval(1.15, 0, 0.95, 0.5, c));
      b.disc(0, -1.2, 0.7, BRASS.mid);
    } else if (kind === 1) {
      b.path('M-1.3 -1.4 C-1.2 -2.3 1.2 -2.3 1.3 -1.4 C0.9 0.6 0.3 1.8 0 2.5 C-0.3 1.8 -0.9 0.6 -1.3 -1.4 Z', '#e07a35');
      for (const x of [-0.9, 0, 0.9]) b.path(`M0 -2 Q${x} -2.5 ${x * 1.6} -3.3`, '#5d8a4c', 0.45);
      b.path('M-0.9 -0.6 h0.8 M0.1 0.4 h0.6', '#b85a20', 0.18);
    } else if (kind === 2) {
      b.disc(-0.8, 0.5, 1.55, '#c94a3a'); b.disc(1.2, -1.2, 1.35, '#d9604a'); for (const [x, y] of [[-0.8, -0.7], [1.2, -2.3]]) b.path(`M${x - 0.7} ${y} L${x} ${y - 0.2} L${x + 0.7} ${y} M${x} ${y - 0.2} v-0.6`, '#4f7c40', 0.28);
      b.disc(-1.3, 0, 0.35, '#e8877a');
    } else {
      b.line([[0, 2.6], [0, -2]], 0.3, '#5d8a4c');
      for (let y = -2.4; y < 1.8; y += 1.1) { b.oval(-1, y + 0.5, 1.1, 0.48, '#7aa862', 0.45); b.oval(1, y, 1.1, 0.48, '#5d8a4c', -0.45); }
    }
    b.scrawl(-3, 3.7, 6, 1, INK, r); b.rect(-3, 4.9, 2 + r() * 3, 0.16, '#9d968a');
  }, { cover: true });

  def('picks', 6, 5.4, 0.15, 2, (b, p) => {
    const one = (x, y, a, c) => b.at(x, y, a, () => { b.path('M-1.3 -0.9 C-0.9 -1.7 0.9 -1.7 1.3 -0.9 C1.4 0 0.5 1.3 0 1.6 C-0.5 1.3 -1.4 0 -1.3 -0.9 Z', c); b.disc(0, -0.4, 0.45, shade(c, 0.3)); });
    one(-1.5, -0.9, -0.4, p.c[0]); one(1.3, -0.7, 0.7, p.c[3]); one(-0.1, 1.1, 0.1, p.c[1]);
  });

  def('feather', 4, 17, 0.06, 2, (b, p, r) => {
    const c = ['#8d8478', '#5e7f96', '#9b6b4a', '#55504d'][Math.floor(r() * 4)];
    b.path('M0 -8.3 C1.9 -6 2.1 0 0.3 4.6 C-1.2 3 -2 -1 -1.6 -4 C-1.3 -6 -0.7 -7.4 0 -8.3 Z', c);
    for (let y = -6; y < 3; y += 2) { b.path(`M0 ${y + 0.8} L1.7 ${y - 0.5}`, shade(c, 0.45), 0.3); b.path(`M0 ${y + 1.2} L-1.5 ${y - 0.1}`, shade(c, -0.25), 0.3); }
    b.path('M0 -8 Q0.35 -1 -0.1 8.3', PAPER, 0.2);
    b.path('M0 4 q-0.9 0 -1.3 -0.6 M0.1 4.6 q0.8 -0.1 1.1 -0.8', shade(c, 0.3), 0.14);
  });

  def('tape', 6.6, 6.6, 1.8, 1, (b, p, r) => {
    const c = r() < 0.5 ? '#c8a866' : pickC(p, r), g = b.g;
    g.fillStyle = c; g.beginPath(); g.arc(0, 0, 3.3, 0, TAU); g.arc(0, 0, 1.7, 0, TAU, true); g.fill();
    b.ring(0, 0, 1.85, 0.32, KRAFT); b.ring(0, 0, 2.6, 0.06, shade(c, -0.2));
    b.path('M-2.5 -1.2 A2.8 2.8 0 0 1 -0.9 -2.65', shade(c, 0.4), 0.35);
  }, { round: true });

  def('glue', 2.8, 9.6, 2.6, 1, (b, p, r) => {
    const c = pickC(p, r);
    b.rect(-1.4, -4.8, 2.8, 2.6, c, 0.5); b.rect(-1.3, -2.3, 2.6, 6.2, PAPER, 0.3); b.rect(-1.3, -0.7, 2.6, 2.8, c);
    b.disc(0, 0.7, 0.75, PAPER); b.rect(-1.2, 3.8, 2.4, 1, shade(c, -0.25), 0.3);
  });

  def('ruler', 2.8, 16.4, 0.3, 1, (b, p, r) => {
    const c = r() < 0.5 ? METAL.mid : '#d9bd84';
    b.box(2.8, 16.4, c, 0.15);
    for (let i = 0; i <= 30; i++) { const y = -7.5 + i * 0.5; b.line([[-1.4, y], [-1.4 + (i % 2 ? 0.45 : i % 10 ? 0.7 : 1.1), y]], 0.06, INK, 'butt'); }
  });

  def('eraser', 2.6, 4.6, 1.2, 2, (b, p, r) => {
    b.box(2.6, 4.6, WHITE, 0.35); b.rect(-1.35, -1.6, 2.7, 3.2, pickC(p, r)); b.rect(-1.35, -0.5, 2.7, 1, PAPER);
    b.rect(-1, 2, 2, 0.3, '#b7b2a8', 0.15);
  });

  def('pen', 1.3, 14, 1.1, 1, (b, p, r, o) => {
    const c = o.color || pickC(p, r);
    b.rect(-0.55, -7, 1.1, 13.4, c, 0.5); b.rect(-0.55, -7, 1.1, 4.4, shade(c, -0.22), 0.5);
    b.rect(0.05, -6.5, 0.28, 4.6, METAL.hi, 0.14); b.rect(-0.55, 2.8, 1.1, 2.4, DARK);
    b.poly([[-0.45, 6.3], [0.45, 6.3], [0, 7.1]], METAL.mid); b.line([[-0.25, -2], [-0.25, 2.4]], 0.14, shade(c, 0.4));
  });

  def('notebook', 10.5, 14.8, 1, 0, (b, p, r) => {
    const c = pickC(p, r);
    b.box(10.5, 14.8, PAPER2, 0.3);
    b.rect(-5.25, -7.4, 10.2, 14.5, c, 0.3); b.rect(-5.25, -7.4, 1.5, 14.5, shade(c, -0.28), 0.2);
    b.rect(-2, -5, 5.8, 3.2, PAPER, 0.2); b.scrawl(-1.5, -3.8, 4.8, 0.75, INK, r); b.line([[-1.4, -2.7], [3.2, -2.7]], 0.07, '#9d968a');
    b.line([[3.4, -7.4], [3.4, 7.1]], 0.4, shade(c, -0.45), 'butt');
  }, { cover: true });

  def('envelope', 17, 9, 0.2, 0, (b, p, r) => {
    const c = r() < 0.5 ? KRAFT : PAPER;
    b.box(17, 9, c, 0.15);
    b.path('M-8.5 -4.5 L0 0.8 L8.5 -4.5', shade(c, -0.18), 0.14);
    b.path('M-8.5 4.5 L-2 -0.4 M8.5 4.5 L2 -0.4', shade(c, -0.1), 0.1);
    b.rect(5.6, 1.4, 2.1, 2.5, p.c[0]); b.disc(6.65, 2.6, 0.6, PAPER);
    b.scrawl(-6.2, 2.2, 7, 0.9, INK, r);
  }, { cover: true });

  def('postcard', 14.8, 10, 0.1, 0, (b, p, r) => {
    const kind = Math.floor(r() * 4), c = p.c[Math.floor(r() * 4)], c2 = p.c[(p.c.indexOf(c) + 1) % 4];
    b.box(14.8, 10, WHITE);
    b.box(13.6, 8.8, shade(c, 0.45));
    if (kind === 0) {
      b.rect(-6.8, 1, 13.6, 3.4, c2); b.disc(3.4, -1.7, 1.3, PAPER);
      b.poly([[-6.8, 1], [-2.4, -2.8], [2, 1]], c); b.poly([[-3.55, -1.8], [-2.4, -2.8], [-1.3, -1.8], [-2, -1.5], [-2.5, -1.9], [-3, -1.5]], PAPER);
    } else if (kind === 1) {
      b.rect(-6.8, 0.6, 13.6, 3.8, c); for (let i = 0; i < 6; i++) b.rect(-5.8 + r() * 9, 1.2 + i * 0.5, 1 + r() * 1.8, 0.14, PAPER);
      b.poly([[1.6, 0.6], [2.2, -3.2], [3, -3.2], [3.6, 0.6]], WHITE); b.rect(2.05, -2, 1.1, 0.7, c2); b.rect(1.9, -4, 1.4, 0.8, c2); b.oval(-3, -2.3, 1.9, 0.6, PAPER);
    } else if (kind === 2) {
      b.rect(-6.8, 2.4, 13.6, 2, c2);
      for (const [x, w, h] of [[-5.8, 2, 3.4], [-3.4, 1.6, 5.2], [-1.4, 3, 2.8], [2, 1.4, 4.4], [3.8, 2.4, 3.2]]) { b.rect(x, 2.4 - h, w, h, c); for (let y = 2.9 - h; y < 1.8; y += 0.9) b.rect(x + 0.35, y, w - 0.7, 0.3, PAPER); }
    } else {
      b.rect(-6.8, -4.4, 13.6, 8.8, c2); b.path('M-6.8 2 Q-2 -1 1 1.5 Q4 3.6 6.8 1 L6.8 4.4 L-6.8 4.4 Z', c);
      for (const [x, y, s] of [[-4, -1.2, 1.2], [-1.6, -2.4, 0.8], [3.6, -1.8, 1]]) { b.disc(x, y, s, shade(c, 0.6)); b.rect(x - 0.12, y, 0.25, s + 1.6, INK); }
    }
  }, { cover: true });

  def('handkerchief', 12.5, 12.5, 0.8, 0, (b, p, r) => {
    const c = pickC(p, r);
    b.box(12.5, 12.5, c, 0.4);
    b.g.globalAlpha = 0.35;
    for (let t = -4.8; t <= 4.9; t += 2.4) { b.rect(t - 0.4, -6.25, 0.8, 12.5, WHITE); b.rect(-6.25, t - 0.4, 12.5, 0.8, WHITE); }
    b.g.globalAlpha = 1;
    b.g.strokeStyle = shade(c, 0.45); b.g.lineWidth = 0.14; b.g.setLineDash([0.45, 0.3]); b.g.strokeRect(-5.7, -5.7, 11.4, 11.4); b.g.setLineDash([]);
    b.poly([[6.25, 1], [6.25, 6.25], [1, 6.25]], shade(c, -0.14));
  }, { cover: true });

  def('rubberBands', 6, 5, 0.2, 2, (b, p, r) => {
    for (let i = 0; i < 6; i++) { b.g.strokeStyle = i % 3 ? '#b9794c' : p.c[0]; b.g.lineWidth = 0.2; b.g.beginPath(); b.g.ellipse((r() - 0.5) * 1.6, (r() - 0.5) * 1.2, 1.6 + r() * 0.4, 0.9 + r() * 0.5, r() * 3, 0, TAU); b.g.stroke(); }
  });

  def('clips', 6, 5, 0.3, 2, (b, p, r) => {
    for (const [x, y] of [[-1.8, -1], [0.3, -0.5], [1.7, 0.9], [-0.9, 1.1], [1.5, -1.4], [-2, 0.8]])
      b.at(x + (r() - 0.5) * 0.5, y, r() * TAU, () => b.path('M0.3 -0.7 L0.3 0.7 A0.3 0.3 0 0 1 -0.3 0.7 L-0.3 -0.8 A0.45 0.45 0 0 1 0.6 -0.8 L0.6 0.9 A0.55 0.55 0 0 1 -0.55 0.9 L-0.55 -0.4', r() < 0.7 ? METAL.lo : p.c[0], 0.14));
  });

  def('safetyPins', 5, 4.8, 0.2, 2, (b) => {
    for (const [x, y, a] of [[-0.3, -1.45, 0.16], [0.3, 0.1, -0.2], [-0.1, 1.55, 0.06]]) b.at(x, y, a, () => {
      b.path('M-1.55 -0.05 C-0.6 -0.55 0.6 -0.5 1.65 -0.42 M-1.55 0.1 C-0.6 0.5 0.6 0.4 1.5 0.12', METAL.lo, 0.13);
      b.ring(-1.72, 0.03, 0.24, 0.13, METAL.lo);
      b.path('M1.25 -0.62 L1.8 -0.62 C2.35 -0.55 2.35 0.25 1.75 0.3 C1.4 0.32 1.25 0.1 1.3 -0.1 Z', METAL.mid);
      b.path('M1.45 -0.45 L1.9 -0.4', METAL.hi, 0.12);
    });
  });

  def('marbles', 5, 4.4, 1.6, 2, (b, p, r) => {
    for (const [x, y] of [[-1.3, -0.8], [0.9, -0.6], [-0.1, 1.1]]) {
      const c = pickC(p, r);
      b.disc(x, y, 0.95, shade(c, 0.35)); b.path(`M${x - 0.6} ${y + 0.2} C${x - 0.2} ${y - 0.7} ${x + 0.2} ${y + 0.8} ${x + 0.6} ${y - 0.2}`, shade(c, -0.15), 0.3);
      b.disc(x - 0.35, y - 0.38, 0.22, WHITE);
    }
  });

  def('dice', 4.2, 3, 1.6, 2, (b, p) => {
    const die = (x, y, a, c, pip, n) => b.at(x, y, a, () => {
      b.box(1.7, 1.7, c, 0.35);
      const at = { 3: [[-0.45, -0.45], [0, 0], [0.45, 0.45]], 5: [[-0.45, -0.45], [0.45, -0.45], [0, 0], [-0.45, 0.45], [0.45, 0.45]] }[n];
      for (const q of at) b.disc(q[0], q[1], 0.17, pip);
    });
    die(-1, -0.3, -0.2, WHITE, DARK, 5); die(1, 0.35, 0.35, p.c[0], WHITE, 3);
  });

  def('card', 6, 8.8, 0.08, 0, (b, p, r) => {
    b.box(6, 8.8, WHITE, 0.45);
    const heart = (x, y, s) => b.at(x, y, 0, () => { b.g.scale(s, s); b.path('M0 0.8 C-1.6 -0.3 -0.8 -1.5 0 -0.6 C0.8 -1.5 1.6 -0.3 0 0.8 Z', '#c14539'); });
    heart(0, 0, 1.6); heart(-2.1, -3.3, 0.55); heart(2.1, 3.3, -0.55);
  });

  def('watch', 4.2, 21, 1.2, 1, (b, p, r) => {
    const c = r() < 0.5 ? '#6b4a37' : DARK;
    b.rect(-1.05, -10.4, 2.1, 9, c, 0.5); b.rect(-1.05, 1.4, 2.1, 9, c, 0.9);
    for (let y = 4.5; y < 9; y += 1) b.disc(0, y, 0.2, shade(c, 0.45));
    b.rect(-1.35, -10.5, 2.7, 1.3, METAL.lo, 0.3); b.rect(-0.8, -10.1, 1.6, 0.5, c);
    b.rect(1.7, -0.45, 0.6, 0.9, METAL.lo, 0.2);
    b.disc(0, 0, 2.05, METAL.mid); b.disc(0, 0, 1.7, PAPER);
    for (let i = 0; i < 12; i++) b.at(0, 0, (i * TAU) / 12, () => b.line([[0, -1.5], [0, -1.2]], 0.11, INK, 'butt'));
    const a = r() * TAU;
    b.line([[0, 0], [Math.cos(a) * 0.85, Math.sin(a) * 0.85]], 0.2, INK); b.line([[0, 0], [Math.cos(a * 3 + 1) * 1.25, Math.sin(a * 3 + 1) * 1.25]], 0.13, INK); b.disc(0, 0, 0.17, p.c[0]);
  });

  def('ringBox', 5.2, 5.2, 3, 2, (b, p, r) => {
    const c = shade(p.c[0], -0.3);
    b.box(5.2, 5.2, c, 1); b.box(4.2, 4.2, shade(p.c[1], 0.3), 0.6);
    b.line([[-1.8, 0.1], [1.8, 0.1]], 0.35, shade(p.c[1], -0.1));
    b.g.strokeStyle = BRASS.mid; b.g.lineWidth = 0.36; b.g.beginPath(); b.g.ellipse(0, -0.15, 1.05, 0.85, 0, 0, TAU); b.g.stroke();
    b.poly([[-0.45, -1.05], [0, -1.6], [0.45, -1.05], [0, -0.65]], '#cfe6ef'); b.disc(-0.08, -1.2, 0.11, WHITE);
  });

  def('blister', 5.4, 9.6, 0.5, 1, (b, p, r) => {
    b.box(5.4, 9.6, METAL.hi, 0.5);
    for (let i = 0; i < 10; i++) {
      const x = i % 2 ? 1.2 : -1.2, y = -3.6 + Math.floor(i / 2) * 1.8;
      if (i < 4 && r() < 0.85) { b.oval(x, y, 0.85, 0.6, METAL.mid); b.poly([[x - 0.6, y - 0.1], [x - 0.15, y - 0.4], [x + 0.1, y - 0.15], [x + 0.6, y - 0.25], [x + 0.35, y + 0.35], [x - 0.3, y + 0.25]], METAL.dk); b.poly([[x - 0.15, y - 0.4], [x + 0.1, y - 0.15], [x - 0.35, y]], METAL.hi); }
      else { b.oval(x, y, 0.9, 0.65, METAL.mid); b.oval(x, y - 0.06, 0.65, 0.42, p.c[1]); b.oval(x - 0.2, y - 0.2, 0.2, 0.1, WHITE); }
    }
  });

  def('bandages', 6.2, 5, 0.3, 2, (b, p, r) => {
    for (const [y, a] of [[-1.3, -0.14], [0.1, 0.08], [1.4, -0.03]]) b.at(0, y, a, () => {
      b.rect(-2.9, -0.65, 5.8, 1.3, '#d9a879', 0.65); b.rect(-0.9, -0.65, 1.8, 1.3, '#e9c9a1');
      for (const x of [-2.2, -1.7, 1.7, 2.2]) for (const dy of [-0.25, 0.25]) b.disc(x, dy, 0.09, '#b98a5e');
    });
  });

  def('thermometer', 2.2, 13, 0.9, 1, (b, p) => {
    b.rect(-1.1, -6.5, 2.2, 7, WHITE, 1.1); b.rect(-0.75, -5.4, 1.5, 2.6, '#8fa393', 0.2); b.rect(-0.55, 0.4, 1.1, 3.4, WHITE, 0.3);
    b.disc(0, -1.6, 0.45, p.c[0]); b.rect(-0.3, 3.6, 0.6, 2.9, METAL.mid, 0.3);
    b.path('M-0.45 -4.6 h0.4 M0.15 -4.6 h0.3 M-0.45 -3.8 h0.9', INK, 0.14);
  });

  def('clippers', 2.4, 8, 1.2, 2, (b) => {
    b.rect(-1.1, -4, 2.2, 8, METAL.mid, 1); b.rect(-1.1, -4, 2.2, 1.1, METAL.lo, 0.5);
    b.rect(-0.65, -3, 1.3, 6.4, METAL.hi, 0.65); b.disc(0, -2.2, 0.45, METAL.lo); b.disc(0, 2.8, 0.3, METAL.lo);
  });

  def('lipBalm', 1.8, 7, 1.7, 2, (b, p, r) => {
    const c = pickC(p, r);
    b.box(1.8, 7, c, 0.7); b.rect(-0.9, -3.5, 1.8, 2, WHITE, 0.7); b.rect(-0.9, -1.6, 1.8, 0.3, METAL.mid); b.rect(-0.5, -0.4, 1, 2.6, PAPER, 0.3);
  });

  def('comb', 4, 15, 0.5, 1, (b, p, r) => {
    const c = r() < 0.5 ? '#8a5a36' : pickC(p, r);
    b.rect(-2, -7.5, 1.6, 15, c, 0.7);
    for (let y = -6.6; y < 7; y += 0.52) b.line([[-0.6, y], [1.9, y]], 0.24, c);
  });

  def('hairClips', 6.4, 5, 0.5, 2, (b, p, r) => {
    b.ring(-1.6, -0.6, 1.3, 0.55, p.c[0]); b.ring(-0.4, 0.9, 1.3, 0.55, p.c[2]);
    for (const [x, a] of [[1.3, 0.2], [2.5, -0.1]]) b.at(x, -0.1, a, () => { b.path('M-0.25 2.2 L-0.25 -1.8 A0.25 0.25 0 0 1 0.25 -1.8 L0.25 -1 q-0.3 0.3 0 0.6 q0.3 0.3 0 0.6 q-0.3 0.3 0 0.6 L0.25 2.2', DARK, 0.18); });
  });

  def('flashlight', 3.8, 13, 3.4, 1, (b, p, r) => {
    const c = pickC(p, r);
    b.rect(-1.25, -3, 2.5, 9.4, c, 0.6); b.poly([[-1.9, -5.6], [1.9, -5.6], [1.25, -2.8], [-1.25, -2.8]], shade(c, -0.15));
    b.rect(-1.9, -6.5, 3.8, 1.1, METAL.mid, 0.3);
    for (let y = 1.6; y < 5.4; y += 0.55) b.line([[-1.2, y], [1.2, y]], 0.16, shade(c, -0.3), 'butt');
    b.rect(-0.55, -1.6, 1.1, 2, DARK, 0.5);
  });

  def('screwdriver', 2.6, 18, 2, 1, (b, p, r) => {
    const c = pickC(p, r);
    b.rect(-0.35, -9, 0.7, 10, METAL.mid); b.rect(-0.5, -9, 1, 0.9, METAL.lo, 0.2); b.rect(-0.1, -8.6, 0.2, 9.4, METAL.hi);
    b.rect(-0.8, 0.6, 1.6, 1.2, METAL.lo, 0.2); b.rect(-1.3, 1.6, 2.6, 7.4, c, 1.1);
    for (const x of [-0.6, 0.6]) b.line([[x, 3], [x, 7.8]], 0.3, shade(c, -0.25));
  });

  def('spanner', 4.4, 15, 0.6, 1, (b) => {
    b.rect(-0.75, -5, 1.5, 10, METAL.mid);
    b.disc(0, -5.4, 2, METAL.mid); b.g.save(); b.g.globalCompositeOperation = 'destination-out'; b.rect(-0.8, -7.5, 1.6, 2.4, '#000', 0.4); b.g.restore();
    b.disc(0, 5.4, 1.9, METAL.mid); b.disc(0, 5.4, 0.95, METAL.lo);
    b.g.save(); b.g.globalCompositeOperation = 'destination-out'; b.poly(Array.from({ length: 6 }, (_, i) => [Math.cos(i * TAU / 6) * 0.85, 5.4 + Math.sin(i * TAU / 6) * 0.85]), '#000'); b.g.restore();
    b.rect(-0.3, -3.2, 0.6, 6.4, METAL.lo, 0.3);
  });

  def('pliers', 6.4, 15, 1.4, 1, (b, p, r) => {
    const c = pickC(p, r);
    b.path('M-0.4 -1 C-1.4 2 -2.6 3.5 -2.2 7', c, 1.25); b.path('M0.4 -1 C1.4 2 2.6 3.5 2.2 7', c, 1.25);
    b.poly([[-1.5, 0.2], [-0.9, -3], [-0.45, -7.4], [-0.08, -7.4], [-0.08, -1], [0.9, 1]], METAL.lo);
    b.poly([[1.5, 0.2], [0.9, -3], [0.45, -7.4], [0.08, -7.4], [0.08, -1], [-0.9, 1]], METAL.dk);
    b.disc(0, -0.2, 0.55, METAL.hi); b.disc(0, -0.2, 0.2, METAL.dk);
  });

  def('paintbrush', 1.8, 19, 0.9, 1, (b, p, r) => {
    const c = pickC(p, r);
    b.path('M-0.35 -2 C-0.75 3 -0.7 7 0 9.5 C0.7 7 0.75 3 0.35 -2 Z', c);
    b.rect(-0.5, -4.6, 1, 2.8, METAL.mid, 0.1); b.line([[-0.5, -2.6], [0.5, -2.6]], 0.12, METAL.lo);
    b.path('M-0.5 -4.5 C-1.1 -6.5 -0.4 -8 0.1 -9.4 C0.2 -8 1.1 -6.6 0.5 -4.5 Z', '#8d6a45'); b.path('M-0.25 -8 C-0.1 -8.8 0.05 -9.1 0.1 -9.4 C0.15 -8.6 0.4 -8 0.5 -7.4 L-0.55 -7 Z', pickC(p, r));
  });

  def('paintTube', 3.4, 9.6, 1.6, 2, (b, p, r, o) => {
    const c = o.color || pickC(p, r);
    b.poly([[-1.7, -4.8], [1.7, -4.8], [1.05, 3.2], [-1.05, 3.2]], METAL.mid);
    b.rect(-1.7, -4.8, 3.4, 0.7, METAL.lo); b.rect(-1.38, -2.3, 2.76, 3, c); b.rect(-0.9, -1.4, 1.8, 0.9, PAPER);
    b.rect(-0.55, 3.1, 1.1, 0.7, METAL.lo); b.rect(-0.8, 3.6, 1.6, 1.2, c, 0.25);
  });

  def('film', 3, 5, 2.8, 2, (b, p, r) => {
    b.rect(-1.25, -2.1, 2.5, 4.2, p.c[2], 0.25); b.rect(-1.5, -2.45, 3, 0.7, DARK, 0.2); b.rect(-1.5, 1.75, 3, 0.7, DARK, 0.2); b.rect(-0.45, -2.9, 0.9, 0.5, DARK);
    b.rect(-1.25, -0.9, 2.5, 1.5, PAPER); b.scrawl(-0.9, -0.15, 1.8, 0.55, INK, r);
  });

  def('cassette', 10.2, 6.4, 1.2, 1, (b, p, r) => {
    b.box(10.2, 6.4, '#4a4644', 0.45); b.rect(-4.5, -2.7, 9, 4.2, PAPER, 0.25); b.rect(-4.5, -1.1, 9, 2, pickC(p, r));
    b.rect(-2.8, -0.9, 5.6, 1.7, DARK, 0.85);
    for (const x of [-1.9, 1.9]) { b.disc(x, -0.05, 0.6, WHITE); for (let i = 0; i < 6; i++) b.disc(x + Math.cos(i) * 0.35, -0.05 + Math.sin(i) * 0.35, 0.1, DARK); }
    b.scrawl(-3.8, -1.9, 6, 0.75, INK, r); b.poly([[-3, 3.2], [-2.3, 1.9], [2.3, 1.9], [3, 3.2]], '#3a3736');
  });

  def('sdCard', 2.4, 3.2, 0.3, 2, (b) => {
    b.poly([[-1.2, -1.6], [0.6, -1.6], [1.2, -1], [1.2, 1.6], [-1.2, 1.6]], '#38404c');
    for (let x = -0.9; x < 0.8; x += 0.34) b.rect(x, -1.4, 0.2, 0.75, BRASS.hi);
    b.rect(-0.9, -0.2, 1.8, 1.4, PAPER, 0.15); b.path('M-0.6 0.3 h1 M-0.6 0.75 h0.6', INK, 0.14);
  });

  def('earphones', 9, 8, 1, 1, (b, p, r) => {
    const c = r() < 0.6 ? WHITE : DARK;
    b.path('M-2 2.4 C-4.6 1 -3.6 -2.8 -0.4 -2.4 C3 -2 3.6 1.8 0.8 2.4 C-2 3 -3 -0.4 -0.6 -1 C2 -1.6 3.4 0.6 1.6 1.6', c, 0.18);
    b.path('M-2 2.4 C-1 3 0.5 3.4 2.4 3 M-0.4 -2.4 C0 -3.4 1.4 -3.2 2.6 -2.8 M1.6 1.6 C2.6 1 3 0 3.4 -0.4', c, 0.18);
    b.disc(2.7, -2.7, 0.75, c); b.disc(3.5, -0.6, 0.75, c); b.disc(2.7, -2.7, 0.3, METAL.lo); b.disc(3.5, -0.6, 0.3, METAL.lo);
    b.rect(2.2, 2.6, 1.5, 0.6, c, 0.2); b.rect(3.6, 2.75, 0.8, 0.3, METAL.mid);
  });

  def('usb', 2, 5.6, 0.9, 2, (b, p, r) => {
    const c = pickC(p, r);
    b.rect(-1, -0.8, 2, 3.6, c, 0.4); b.rect(-0.65, -2.8, 1.3, 2.1, METAL.mid, 0.1); b.rect(-0.4, -2.2, 0.3, 0.45, METAL.dk); b.rect(0.1, -2.2, 0.3, 0.45, METAL.dk); b.ring(0, 2.1, 0.3, 0.16, shade(c, -0.4));
  });

  def('crane', 7, 6, 1.2, 2, (b, p, r) => {
    const c = pickC(p, r);
    b.poly([[-0.2, 0], [-3.4, -2.8], [-1.4, 0.7]], shade(c, 0.2));
    b.poly([[0.2, 0], [1.2, -3], [1.4, 0.6]], shade(c, 0.35));
    b.poly([[-1.6, 0.4], [0, -0.7], [1.7, 0.4], [0, 2.9]], c);
    b.poly([[1, 0], [3.4, -1.3], [1.6, 0.8]], shade(c, -0.15)); b.poly([[3.4, -1.3], [2.6, -1.4], [3, -0.7]], shade(c, -0.35));
    b.poly([[-1.2, 0.2], [-3.5, 1.9], [-0.7, 1.4]], shade(c, -0.1)); b.line([[0, -0.6], [0, 2.7]], 0.08, shade(c, -0.3));
  });

  def('shell', 4.6, 4.2, 1.4, 2, (b) => {
    b.path('M0 2 L-2.2 -0.3 C-2.3 -1.4 -1.4 -1.7 -1.1 -1.5 C-1 -2.3 0 -2.3 0.1 -1.8 C0.4 -2.3 1.3 -2 1.3 -1.4 C1.9 -1.6 2.4 -1 2.2 -0.3 Z', '#efd9c6');
    for (const x of [-1.6, -0.8, 0, 0.8, 1.6]) b.line([[0, 1.7], [x, -1.3 + Math.abs(x) * 0.25]], 0.14, '#cfa68c');
    b.rect(-0.8, 1.6, 1.6, 0.5, '#dcbba3', 0.2);
  });

  def('acorn', 4, 3.4, 1.8, 2, (b, p, r) => {
    for (const [x, y, a] of [[-1, -0.2, -0.5], [1, 0.3, 0.6]]) b.at(x, y, a, () => {
      b.path('M-0.75 -0.3 C-0.9 0.9 -0.2 1.4 0 1.55 C0.2 1.4 0.9 0.9 0.75 -0.3 Z', '#9a6436'); b.path('M-0.9 -0.2 C-0.85 -1.3 0.85 -1.3 0.9 -0.2 Z', '#6d5234');
      b.line([[0, -1], [0.15, -1.45]], 0.16, '#6d5234'); b.line([[-0.35, 0.1], [-0.3, 0.8]], 0.16, '#c28c58');
    });
  });

  def('stone', 4, 3.2, 1.4, 2, (b, p, r) => {
    const c = ['#8f9491', '#b5a292', '#6f7a80'][Math.floor(r() * 3)];
    b.path('M-1.9 0.2 C-2 -1.2 -0.6 -1.7 0.6 -1.5 C2 -1.2 2.1 0.4 1.4 1.1 C0.4 1.8 -1.7 1.5 -1.9 0.2 Z', c);
    b.path('M-1.7 0.5 C-0.3 -0.2 0.6 0.4 1.8 -0.4', PAPER, 0.22); b.oval(-0.7, -0.75, 0.55, 0.28, shade(c, 0.3), -0.3);
  });

  def('toyCar', 3.8, 7, 2.6, 2, (b, p, r) => {
    const c = pickC(p, r);
    for (const y of [-2.2, 2.2]) for (const x of [-1.7, 1.7]) b.rect(x - 0.45, y - 0.8, 0.9, 1.6, DARK, 0.3);
    b.box(3.2, 7, c, 1.2); b.rect(-1.25, -1.2, 2.5, 3.4, shade(c, 0.2), 0.6); b.rect(-1.1, -1.55, 2.2, 1, '#cfe0e6', 0.2); b.rect(-1.1, 2.1, 2.2, 0.6, '#cfe0e6', 0.2);
    b.disc(-0.9, -3, 0.3, BRASS.hi); b.disc(0.9, -3, 0.3, BRASS.hi); b.rect(-0.2, -3.4, 0.4, 2, PAPER);
  });

  def('dinosaur', 9, 6.4, 2, 2, (b) => {
    const c = '#6fae5b';
    b.path('M-4.4 1.6 C-2.6 1.4 -2.2 -0.8 0 -0.9 C1 -1 1.4 -2.6 2.6 -2.9 C3.8 -3.1 4.5 -2.2 4.3 -1.5 L3 -1.3 C2.8 0.5 2.4 1.5 1.6 1.8 L1.8 3 L0.8 3 L0.5 1.9 L-0.6 1.9 L-0.7 3 L-1.7 3 L-1.6 1.6 C-2.6 1.9 -3.6 2 -4.4 1.6 Z', c);
    for (const [x, y] of [[-1.6, -0.2], [-0.5, -0.9], [0.6, -1.1], [1.4, -2.1]]) b.poly([[x - 0.45, y + 0.2], [x, y - 0.65], [x + 0.45, y]], '#e2a13f');
    b.disc(3.2, -2.3, 0.26, DARK); b.disc(0, 0.5, 0.35, shade(c, -0.18)); b.disc(-1.1, 0.7, 0.25, shade(c, -0.18));
  });

  def('clownNose', 3.6, 3.6, 2.8, 2, (b) => { b.disc(0, 0, 1.8, '#cf3f34'); b.disc(-0.55, -0.6, 0.45, '#f08478'); b.path('M1.1 0.8 Q0.6 1.4 -0.3 1.45', '#a52e26', 0.3); }, { round: true });

  def('moustache', 8.4, 3, 0.5, 2, (b) => {
    b.path('M0 -0.6 C1.2 -1.6 2.4 -0.6 2.8 0 C3.3 0.6 4 0.4 4.2 -0.5 C4.3 1.2 2.8 1.6 1.7 1.2 C1 1 0.4 0.4 0 0.5 C-0.4 0.4 -1 1 -1.7 1.2 C-2.8 1.6 -4.3 1.2 -4.2 -0.5 C-4 0.4 -3.3 0.6 -2.8 0 C-2.4 -0.6 -1.2 -1.6 0 -0.6 Z', '#3a2a22');
    b.path('M0.6 -0.5 C1.6 -0.6 2 0.2 2.6 0.7 M-0.6 -0.5 C-1.6 -0.6 -2 0.2 -2.6 0.7', '#5d463a', 0.12);
  });

  def('medal', 4.6, 9, 0.6, 2, (b, p) => {
    b.poly([[-2.1, -4.5], [-0.5, -4.5], [1.2, -0.6], [-0.2, 0]], '#c2483c'); b.poly([[2.1, -4.5], [0.5, -4.5], [-1.2, -0.6], [0.2, 0]], '#3f679c');
    b.disc(0, 2.1, 2.3, BRASS.lo); b.disc(0, 2.1, 1.9, BRASS.mid); b.ring(0, -0.3, 0.4, 0.2, BRASS.lo);
    b.poly(Array.from({ length: 10 }, (_, i) => { const a = -Math.PI / 2 + (i * Math.PI) / 5, d = i % 2 ? 0.5 : 1.2; return [Math.cos(a) * d, 2.1 + Math.sin(a) * d]; }), BRASS.hi);
  });

  def('tickets', 8, 6.6, 0.15, 2, (b, p, r) => {
    for (const [x, y, a, c] of [[-0.5, -1.4, -0.16, p.c[1]], [0.4, 0.2, 0.08, PAPER2], [-0.2, 1.6, -0.03, '#e3c4b4']]) b.at(x, y, a, () => {
      b.box(7, 2.8, c, 0.2); b.line([[1.7, -1.3], [1.7, 1.3]], 0.09, INK, 'butt'); b.scrawl(-3, -0.4, 3.6, 0.6, INK, r); b.rect(-3, 0.45, 3 + r(), 0.18, INK); b.disc(2.6, 0, 0.45, shade(c, -0.3));
    });
  });

  def('charm', 4, 7.4, 0.9, 2, (b, p, r, o) => {
    const c = pickC(p, r);
    b.line([[-0.7, -3.6], [0, -2.4], [0.7, -3.6], [-0.7, -3.6]], 0.18, PAPER);
    b.poly([[-1.3, -2.7], [1.3, -2.7], [2, -1.7], [2, 3.7], [-2, 3.7], [-2, -1.7]], c);
    b.rect(-0.8, -0.9, 1.6, 3.6, PAPER, 0.15); [...o.words].forEach((c, i) => window.DRAWER.words(b.g, 'o', 1.15, c, 0, 0.62 + i * 1.5, INK, 'center'));
    for (let i = 0; i < 5; i++) b.disc(Math.cos((i * TAU) / 5) * 0.45, 3.2 + Math.sin((i * TAU) / 5) * 0.4, 0.22, PAPER);
    b.disc(0, -2, 0.35, '#c2483c');
  });

  def('magnifier', 7, 14, 1.2, 1, (b, p, r) => {
    b.rect(-0.75, 0.4, 1.5, 6.6, '#5b3f2e', 0.7); b.rect(-0.9, 0.2, 1.8, 1.1, BRASS.mid, 0.2);
    b.disc(0, -3.3, 3.5, BRASS.mid); b.disc(0, -3.3, 2.95, 'rgba(214,232,236,0.6)'); b.path('M-2.1 -3.6 A2.2 2.2 0 0 1 -0.4 -5.5', WHITE, 0.45);
  });

  def('yarn', 8.4, 8, 5, 1, (b, p, r, o) => {
    const c = o.color || pickC(p, r);
    b.disc(-0.4, -0.2, 3.6, c);
    b.g.save(); b.g.beginPath(); b.g.arc(-0.4, -0.2, 3.6, 0, TAU); b.g.clip();
    for (let k = 0; k < 4; k++) b.at(-0.4, -0.2, k * 0.85 + r() * 0.4, () => { for (let y = -2.4; y <= 2.4; y += 0.55) b.path(`M-3.8 ${y - 0.5 + k * 0.3} Q0 ${y + 1.3} 3.8 ${y - 0.3}`, k % 2 ? shade(c, 0.18) : shade(c, -0.16), 0.16); if (k < 3) b.g.translate(1.1, 0.4); });
    b.g.restore();
    b.path('M2 2.2 C3.6 3.6 4.2 1.6 3.4 0.4', c, 0.22);
  }, { round: true });

  def('needles', 3, 24, 0.5, 1, (b, p) => {
    for (const [x, t] of [[-0.55, -0.035], [0.55, 0.045]]) b.at(x, 0, t, () => {
      b.line([[0, -11], [0, 11]], 0.42, WOOD); b.poly([[-0.21, -10.9], [0, -12], [0.21, -10.9]], WOOD); b.disc(0, 11.2, 0.55, p.c[0]);
    });
  });

  def('pincushion', 5.6, 5.6, 3, 2, (b, p, r) => {
    const c = pickC(p, r);
    b.disc(0, 0, 2.5, c);
    for (let i = 0; i < 6; i++) b.at(0, 0, (i * TAU) / 6, () => b.path('M0 0 Q0.7 -1.2 0 -2.5', shade(c, -0.22), 0.16));
    b.disc(0, 0, 0.45, '#6b8f52');
    for (let i = 0; i < 7; i++) { const a = r() * TAU, d = 0.6 + r() * 1.3, x = Math.cos(a) * d, y = Math.sin(a) * d, hx = x * 1.45, hy = y * 1.45; b.line([[x, y], [hx, hy]], 0.09, METAL.dk); b.disc(hx, hy, 0.24, r() < 0.5 ? WHITE : p.c[i % p.c.length]); }
  }, { round: true });

  def('thimble', 2, 2.4, 1.8, 2, (b) => {
    b.path('M-1 1.2 L-0.75 -0.5 C-0.7 -1.4 0.7 -1.4 0.75 -0.5 L1 1.2 Z', METAL.mid); b.rect(-1.05, 0.75, 2.1, 0.45, METAL.lo, 0.1);
    for (let y = -0.6; y < 0.6; y += 0.38) for (let x = -0.45; x <= 0.46; x += 0.3) b.disc(x, y, 0.07, METAL.dk);
  });

  def('spoons', 7, 11, 0.6, 1, (b) => {
    b.ring(0, 4.6, 0.75, 0.18, METAL.lo);
    for (const [a, rad, len] of [[-0.42, 1.55, 6.6], [0, 1.15, 6.2], [0.45, 0.8, 5.6]]) b.at(0, 4.4, a, () => { b.rect(-0.35, -len, 0.7, len, METAL.mid, 0.3); b.disc(0, -len - 0.4, rad, METAL.mid); b.disc(0, -len - 0.4, rad * 0.7, METAL.lo); b.disc(-rad * 0.2, -len - 0.6, rad * 0.25, METAL.hi); });
  });

  def('recipe', 10, 12, 0.08, 0, (b, p, r) => {
    b.box(10, 12, '#f1e8d0', 0.1);
    b.scrawl(-4, -4.6, 6, 1.1, '#a2432f', r);
    for (let y = -2.6; y < 5; y += 1.25) { b.line([[-4.4, y + 0.55], [4.4, y + 0.55]], 0.05, '#b9c6cc'); b.scrawl(-4, y, 2.5 + r() * 5, 0.65, INK, r); }
    b.disc(2.8, 3.6, 1.2, 'rgba(176,128,62,0.28)'); b.disc(3.9, 2.4, 0.4, 'rgba(176,128,62,0.28)');
  }, { cover: true });

  def('hookBox', 9, 6, 1.6, 1, (b, p) => {
    b.box(9, 6, 'rgba(196,214,214,0.85)', 0.6);
    for (let i = 0; i < 6; i++) {
      const x = -2.85 + (i % 3) * 2.85, y = i < 3 ? -1.4 : 1.4;
      b.rect(x - 1.3, y - 1.25, 2.6, 2.5, 'rgba(250,252,250,0.8)', 0.3);
      if (i === 4) { b.disc(x - 0.4, y, 0.35, METAL.dk); b.disc(x + 0.4, y + 0.3, 0.3, METAL.dk); b.disc(x, y - 0.5, 0.25, METAL.dk); }
      else if (i === 5) { b.ring(x, y, 0.7, 0.2, p.c[0]); b.ring(x + 0.2, y + 0.2, 0.5, 0.18, p.c[2]); }
      else for (const dx of [-0.45, 0.45]) b.path(`M${x + dx} ${y - 0.8} v1.1 a0.35 0.35 0 0 1 -0.7 0 v-0.3`, METAL.dk, 0.14);
    }
  });

  def('lure', 2.6, 8.4, 1.4, 2, (b, p, r) => {
    const c = pickC(p, r);
    b.path('M0 -3.6 C1.4 -2.6 1.1 1 0.3 2.2 L1 3.3 L-1 3.3 L-0.3 2.2 C-1.1 1 -1.4 -2.6 0 -3.6 Z', c);
    b.path('M0 -3.4 C-0.9 -2.4 -0.9 0.6 -0.2 2 L0.2 2 C0 0 0.3 -2 0 -3.4', shade(c, 0.45)); b.disc(0.4, -2.3, 0.3, WHITE); b.disc(0.4, -2.3, 0.14, DARK);
    for (const y of [-0.8, 0.3, 1.3]) b.line([[0.2, y], [0.85, y - 0.3]], 0.14, shade(c, -0.3));
    b.ring(0, -3.9, 0.3, 0.12, METAL.lo); b.path('M0 3.3 v0.4 M0 3.6 q-1 1 -0.9 -0.2 M0 3.6 q1 1 0.9 -0.2', METAL.dk, 0.15);
  });

  def('tuningFork', 2.6, 12.5, 0.8, 2, (b) => {
    b.path('M-0.85 -5.9 L-0.85 0 C-0.85 1.6 0.85 1.6 0.85 0 L0.85 -5.9', METAL.mid, 0.6);
    b.rect(-0.3, 1, 0.6, 4.4, METAL.mid); b.disc(0, 5.5, 0.6, METAL.lo); b.line([[-0.85, -5.6], [-0.85, -0.2]], 0.15, METAL.hi);
  });

  def('bell', 5.6, 5.6, 3, 2, (b, p) => {
    b.rect(-0.55, 1.8, 1.1, 1, DARK, 0.2);
    b.disc(0, -0.1, 2.6, METAL.lo); b.disc(0, -0.1, 2.3, METAL.mid); b.disc(0, -0.1, 1.2, METAL.hi); b.disc(0, -0.1, 0.45, METAL.lo);
    b.path('M-1.7 -0.7 A1.8 1.8 0 0 1 -0.4 -1.9', WHITE, 0.35); b.rect(1.7, 0.9, 1.1, 0.55, DARK, 0.25);
  });

  def('shears', 7, 17, 1.4, 1, (b, p, r) => {
    const c = pickC(p, r);
    b.path('M-0.3 -0.5 C-2.4 2 -2.8 5 -1.8 8', c, 1.4); b.path('M0.3 -0.5 C2.4 2 2.8 5 1.8 8', DARK, 1.2);
    b.path('M0.9 0.4 C-2.2 -1 -1.8 -6 0.6 -8.4 C0 -5.6 0.4 -3 0.9 -1.4 Z', METAL.mid);
    b.path('M-0.9 0.4 C1.4 -0.6 2.2 -4 1.2 -7 C1 -6 0.2 -4.4 -0.6 -3 Z', METAL.lo);
    b.disc(0, -0.2, 0.55, BRASS.mid); b.path('M-0.6 1.6 l1.2 0.5 l-1.2 0.6 l1.2 0.6 l-1.1 0.5', METAL.dk, 0.16);
  });

  def('chalk', 4.4, 7, 1, 2, (b, p, r) => {
    [[-1.4, 6.4, WHITE], [0, 4.2, '#f0c9bf'], [1.4, 5.3, '#f2e3a0']].forEach(([x, len, c]) => b.at(x, (r() - 0.5), (r() - 0.5) * 0.2, () => { b.rect(-0.55, -len / 2, 1.1, len, c, 0.3); b.rect(-0.55, len / 2 - 0.5, 1.1, 0.5, shade(c, -0.14), 0.25); }));
  });

  def('leaflet', 9, 12, 0.1, 0, (b, p, r) => {
    const c = pickC(p, r), kind = Math.floor(r() * 3);
    b.box(9, 12, r() < 0.5 ? PAPER : shade(c, 0.7), 0.1); b.rect(-4.5, -6, 9, 3, c); b.scrawl(-3.4, -4.5, 6.4, 1.1, PAPER, r);
    if (kind === 0) { b.disc(0, 0.2, 2.2, shade(c, 0.45)); b.path('M-2 1.4 L-0.4 -0.6 L0.5 0.5 L1.2 -0.1 L2 1.4 Z', shade(c, -0.2)); }
    else if (kind === 1) { for (let i = 0; i < 9; i++) b.at(0, 0.2, (i * TAU) / 9, () => b.line([[0.7, 0], [2.5, 0]], 0.3, pickC(p, r))); b.disc(0, 0.2, 0.55, BRASS.mid); }
    else { for (let y = -2; y < 2.6; y += 1.1) { b.rect(-3.5, y, 0.6, 0.6, c); b.scrawl(-2.4, y + 0.35, 5.6, 0.6, INK, r); } }
    for (let y = 3.2; y < 5.4; y += 0.6) b.rect(-3.5, y, 4 + r() * 3, 0.2, '#9d968a');
  }, { cover: true });

  def('badge', 3.8, 3.8, 0.7, 2, (b, p, r) => {
    const c = pickC(p, r);
    b.disc(0, 0, 1.9, METAL.mid); b.disc(0, 0, 1.7, c);
    b.disc(-0.55, -0.2, 0.22, DARK); b.disc(0.55, -0.2, 0.22, DARK); b.path('M-0.7 0.45 Q0 1.1 0.7 0.45', DARK, 0.2);
    b.path('M-1.25 -0.5 A1.35 1.35 0 0 1 -0.3 -1.35', 'rgba(255,255,255,0.6)', 0.28);
  }, { round: true });

  def('tiara', 9, 5.4, 1, 2, (b) => {
    b.poly([[-4.3, 2.2], [-3.8, -0.8], [-2.2, 0.8], [0, -2.4], [2.2, 0.8], [3.8, -0.8], [4.3, 2.2]], '#d9b84f');
    b.rect(-4.4, 1.6, 8.8, 1, '#b8953a', 0.4);
    for (const [x, y, c] of [[-3.8, -0.9, '#e58aa6'], [0, -2.4, '#6fb6d8'], [3.8, -0.9, '#e58aa6']]) b.disc(x, y, 0.5, c);
    b.disc(0, 0.6, 0.65, '#e58aa6'); b.disc(-2, 2.1, 0.3, '#6fb6d8'); b.disc(2, 2.1, 0.3, '#6fb6d8');
  });

  def('duck', 5.6, 5, 3, 2, (b) => {
    b.path('M-2.7 0 C-2.4 2.4 1.6 2.8 2.5 0.6 C2.8 -0.2 2.2 -0.9 1.2 -0.4 C0.6 -0.1 0.2 -0.4 0.3 -0.8 C-1 -1 -2 -0.8 -2.7 0 Z', '#f0c43c');
    b.disc(1.1, -1.1, 1.3, '#f4cd45'); b.path('M2.2 -1.2 C3 -1.3 3.2 -0.7 2.6 -0.5 L2 -0.6 Z', '#e07a2e'); b.disc(1.4, -1.45, 0.22, DARK); b.path('M-1.5 0.4 Q-0.4 1.5 0.9 0.6', '#d3a524', 0.25);
  });

  def('crayons', 8.6, 7.4, 0.9, 2, (b, p, r) => {
    ['#cc4b3c', '#e8a13a', '#5f9c5a', '#4a6ea8', '#7d5a9c'].forEach((c, i) => b.at(-3 + i * 1.5, (r() - 0.5) * 1, (r() - 0.5) * 0.2, () => {
      const len = 4 + r() * 2.6; b.rect(-0.55, -len / 2, 1.1, len, c, 0.15); b.poly([[-0.55, -len / 2], [-0.22, -len / 2 - 0.8], [0.22, -len / 2 - 0.8], [0.55, -len / 2]], c);
      b.rect(-0.55, -len / 2 + 0.6, 1.1, len - 1.3, shade(c, 0.35)); b.line([[-0.55, -len / 2 + 1.1], [0.55, -len / 2 + 1.1]], 0.13, shade(c, -0.3), 'butt');
    }));
  });

  window.DRAWER = { T, brush, shade, METAL };
})();
