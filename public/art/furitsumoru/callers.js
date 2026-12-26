// Those who come when somebody has brushed the snow off in the right spot: the river under the bridge, the bare tree, the park.
// Each is made with what the place knows and gives back `done(c, u, dawn, puff, fall)`: the picture `u` seconds after. They are
// drawn over the night, so their colours are darkened by hand. Coordinates are those of the place before it is turned over.
(() => {
  'use strict';
  const KEY = '#1b2233', TAU = Math.PI * 2;
  const inks = (k) => (hex) => `rgb(${[1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * (k + (1 - k) * [-0.12, 0.06, 0.55][(i - 1) / 2]))).join(',')})`;
  const unit = (v) => Math.max(0, Math.min(1, v));
  const soft = (v) => { v = unit(v); return v * v * (3 - 2 * v); };
  /** A pen that knows how dark it is. */
  const pen = (c, tone) => (fill, w, draw) => { c.beginPath(); draw(c); if (fill) { c.fillStyle = tone(fill); c.fill(); } if (w) { c.strokeStyle = KEY; c.lineWidth = w; c.lineCap = c.lineJoin = 'round'; c.stroke(); } };
  const turned = (S, c, draw) => { c.save(); if (S.flip) { c.translate(900, 0); c.scale(-1, 1); } draw(); c.restore(); };

  // ---------- the bare tree: sparrows, as round as they get in the cold ----------
  function sparrow(c, tone, x, y, s, { look = 1, wing = 0, squash = 1 } = {}) {
    const ink = pen(c, tone); c.save(); c.translate(x, y); c.scale(s * look, s);
    ink('#7a5238', 2, (k) => { k.moveTo(-15, -10); k.lineTo(-37, -4); k.lineTo(-34, 3); k.lineTo(-13, -2); k.closePath(); }); // tail
    c.scale(2 - squash, squash);
    ink('#efe3cf', 2.4, (k) => k.ellipse(0, -21, 24, 22, 0, 0, TAU));
    ink('#8a5a3c', 0, (k) => { k.moveTo(-23.4, -25); k.bezierCurveTo(-20, -48, 19, -48, 22, -29); k.quadraticCurveTo(4, -35, -8, -28); k.quadraticCurveTo(-12, -14, -20, -11); k.quadraticCurveTo(-24, -17, -23.4, -25); });
    ink('#3a2a26', 0, (k) => k.ellipse(5, -21, 4.6, 4, 0, 0, TAU)); ink('#3a2a26', 0, (k) => k.arc(13, -28, 2.8, 0, TAU));
    ink('#55453c', 1.2, (k) => { k.moveTo(20, -28); k.lineTo(31, -24); k.lineTo(20, -20.5); k.closePath(); });
    ink(null, 2.4, (k) => { k.ellipse(0, -21, 24, 22, 0, 0, TAU); });
    if (wing) for (const d of [-1, 1]) ink('#7a5238', 2.2, (k) => { k.moveTo(-10, -30); k.quadraticCurveTo(-18 + d * 5, -30 - wing * 40, -38 + d * 9, -28 - wing * 46); k.quadraticCurveTo(-34, -16 - wing * 12, 4, -20); k.closePath(); });
    else ink('#7a5238', 2, (k) => { k.moveTo(-18, -30); k.quadraticCurveTo(2, -30, 1, -13); k.quadraticCurveTo(-14, -4, -25, -12); k.closePath(); });
    c.restore();
  }
  /** `perches`: where a bird may sit, [x, y]. The last one to come is the largest, and when it lands everybody goes up a little. */
  function sparrows(S, perches) {
    let q = 0; const dice = () => { const v = Math.sin((perches[0][0] + ++q) * 127.1) * 43758.5453; return v - Math.floor(v); }; // its own, so that the picture of a number stays what it was
    const birds = perches.map(([x, y], i) => ({ x, y: y + 2, at: 0.5 + i * 0.17 + dice() * 0.25, s: 0.86 + dice() * 0.24, look: dice() < 0.5 ? -1 : 1, up: 60 + dice() * 130, p: dice() * 9 }));
    const big = birds.at(-1), HOP = 1.25; big.at = birds.length * 0.17 + 2.1; big.s = 1.9; big.look = 1; const boom = big.at + HOP;
    return (c, u, dawn, puff) => turned(S, c, () => {
      const tone = inks(0.7 + 0.3 * dawn); if (u > boom) puff(S.flip ? 900 - big.x : big.x, big.y);
      for (const b of birds) {
        const v = (u - b.at) / HOP; if (v <= 0) continue;
        if (v < 1) { const e = 1 - (1 - v) ** 2, x = 980 + (b.x - 980) * e, y = b.y - 210 + 210 * e ** 3 - Math.sin(v * Math.PI) * b.up; sparrow(c, tone, x, y, b.s, { look: -1, wing: 0.5 + 0.5 * Math.sin(u * 34 + b.p) }); continue; }
        const w = u - boom - Math.abs(b.x - big.x) * 0.0012, hop = b !== big && w > 0 && w < 0.5 ? Math.sin((w / 0.5) * Math.PI) * 34 : 0;
        const land = u - b.at - HOP, look = Math.sin(u * 0.23 + b.p) > 0.72 ? -b.look : b.look;
        sparrow(c, tone, b.x, b.y - hop, b.s, { look, wing: hop > 5 ? 0.6 : 0, squash: land < 0.34 ? 1 - 0.16 * Math.sin((land / 0.34) * Math.PI) : 1 + 0.018 * Math.sin(u * 1.7 + b.p) });
      }
    });
  }

  // ---------- the park: the whale on a spring ----------
  /** Its shape, looking to the left, round its own middle. */
  function whale(c, tone, open = 0) {
    const ink = pen(c, tone), w = (k) => { k.moveTo(-74, 2); k.bezierCurveTo(-74, -38, 10, -42, 44, -2); k.quadraticCurveTo(58, 0, 62, -22); k.quadraticCurveTo(54, -38, 46, -46); k.quadraticCurveTo(66, -48, 72, -34); k.quadraticCurveTo(80, -48, 96, -40); k.quadraticCurveTo(84, -28, 80, -14); k.bezierCurveTo(74, 32, 20, 44, -24, 38); k.bezierCurveTo(-60, 34, -74, 22, -74, 2); };
    ink('#4a90c8', 0, w); c.save(); c.beginPath(); w(c); c.clip(); ink('#e8eef0', 0, (k) => { k.moveTo(-80, 12); k.quadraticCurveTo(-10, 28, 60, 16); k.lineTo(60, 50); k.lineTo(-80, 50); }); ink(null, 1.8, (k) => { for (let i = 0; i < 4; i++) { k.moveTo(-60 + i * 20, 20); k.lineTo(-56 + i * 20, 32); } }); c.restore();
    ink(null, 2.6, w); if (open) ink('#b8463a', 2, (k) => { k.moveTo(-74, 6); k.quadraticCurveTo(-52, 6 + open * 8, -44, 14); k.quadraticCurveTo(-58, 24, -72, 16); k.closePath(); });
    ink(KEY, 0, (k) => k.arc(-46, -2, 4.4, 0, TAU)); ink('#3f7fb4', 2.2, (k) => { k.moveTo(-16, 16); k.quadraticCurveTo(-6, 40, 16, 40); k.quadraticCurveTo(14, 24, 4, 14); k.closePath(); });
  }
  /**
   * It goes down into the snow as if that were the sea, breathes twice on the way, comes out over the climbing frame and is back
   * on its spring, looking the other way. `surf(x, fall)` is where the snow ends.
   */
  function swimmer(S, { x: wx, y: wy, surf, leave }) {
    const T = [0.9, 1.9, 5.1, 7.2], FAR = 130, seat = wy - 90;
    const hop = (v, a, b, up) => [a[0] + (b[0] - a[0]) * v, a[1] + (b[1] - a[1]) * v - 4 * up * v * (1 - v)];
    const at = (u, fall) => {
      const s = (x) => surf(x, fall), home = [wx, Math.min(seat, s(wx) - 36)];
      if (u < T[0]) return [wx, home[1], Math.sin(u * 21) * 0.2 * u, -1];
      if (u < T[1]) { const v = (u - T[0]) / (T[1] - T[0]); return [...hop(v, home, [wx - 230, s(wx - 230) + 84], 190), null, -1]; }
      if (u < T[2]) { const v = (u - T[1]) / (T[2] - T[1]), x = wx - 230 + (FAR - wx + 230) * v; return [x, s(x) + 26 + 58 * Math.cos(v * 2 * TAU), null, -1]; }
      if (u < T[3]) return [...hop((u - T[2]) / (T[3] - T[2]), [FAR, s(FAR) + 84], home, 500), null, 1];
      const w = u - T[3]; return [wx, home[1] + 15 * Math.exp(-w * 1.6) * Math.sin(w * 15), 0.24 * Math.exp(-w * 0.9) * Math.sin(w * 9), 1];
    };
    return (c, u, dawn, puff, fall) => {
      leave();
      turned(S, c, () => {
        const tone = inks(0.68 + 0.32 * dawn), ink = pen(c, tone), s = (x) => surf(x, fall), still = u > 90;
        const [x, y, tilt, face] = at(u, fall), [px, py] = at(Math.max(0, u - 0.03), fall), dir = Math.atan2(y - py, x - px);
        const air = u > T[2] && u < T[3] ? Math.sin(((u - T[2]) / (T[3] - T[2])) * Math.PI) : 0, size = 1 + 0.75 * air;
        c.save(); c.beginPath(); c.moveTo(-10, -10); c.lineTo(-10, s(0)); for (let i = 0; i <= 900; i += 15) c.lineTo(i, s(i)); c.lineTo(910, -10); c.closePath(); c.clip(); // nothing is seen below the snow
        // the spring stays behind, trembling
        const sway = u > T[0] && u < T[3] ? Math.sin((u - T[0]) * 24) * 12 * Math.exp(-(u - T[0]) * 1.4) : u >= T[3] ? (x - wx) : 0;
        ink(null, 15, (k) => { k.moveTo(wx, wy - 4); k.quadraticCurveTo(wx, wy - 30, wx + sway, wy - 54); }); c.strokeStyle = tone('#c3c8cc'); c.lineWidth = 10; c.stroke(); ink(null, 2, (k) => { for (let i = 0; i < 6; i++) { k.moveTo(wx - 8, wy - 8 - i * 8); k.lineTo(wx + 8, wy - 13 - i * 8); } });
        c.save(); c.translate(x, y); if (face < 0) c.rotate(tilt ?? dir - Math.PI); else { c.rotate(tilt ?? dir); c.scale(-1, 1); } c.scale(size, size); whale(c, tone, air > 0.2 ? 1 : 0); c.restore(); c.restore();
        // breath: snow, thrown up out of the hole
        const blow = (t0, bx, by) => { const v = u - t0; if (v < 0 || v > 1.5) return; c.fillStyle = tone('#f3f6f8'); c.beginPath(); for (let i = 0; i < 34; i++) { const t = v - i * 0.014; if (t < 0) continue; const X = bx + ((i % 7) - 3) * 26 * t, Y = by - (330 + (i % 5) * 34) * t + 390 * t * t, R = (9 - (i % 4)) * (1 - v / 1.6); if (Y > by + 6 || R < 0.5) continue; c.moveTo(X + R, Y); c.arc(X, Y, R, 0, TAU); } c.fill(); };
        for (const t0 of [2.7, 4.3]) { const [bx, by] = at(t0, fall); blow(t0, bx, Math.min(by - 34, s(bx))); }
        blow(T[3] + 1.1, wx + 4, seat < s(wx) - 36 ? seat - 40 : s(wx) - 76);
        // snow it pushes aside where it goes in, along the way and where it comes out
        const splash = (t0, bx) => { const v = u - t0; if (v < 0 || v > 1) return; const by = s(bx); c.fillStyle = tone('#f3f6f8'); c.beginPath(); for (let i = 0; i < 30; i++) { const a = -Math.PI * (0.12 + 0.76 * (i / 29)), q = 170 + (i % 6) * 46, X = bx + Math.cos(a) * q * v * 0.8, Y = by + Math.sin(a) * q * v * 1.3 + 420 * v * v, R = (12 - (i % 5) * 1.7) * (1 - v * 0.7); if (Y > by + 14) continue; c.moveTo(X + R, Y); c.arc(X, Y, R, 0, TAU); } c.fill(); };
        splash(T[1] - 0.1, wx - 220); splash(T[2] + 0.02, FAR);
        if (u > T[1] && !still) { const old = u - T[2], a = old > 0 ? Math.max(0, 1 - old / 9) : 1, to = Math.max(FAR, Math.min(wx - 230, x)), end = old > 0 ? FAR : to; if (a > 0) { c.globalAlpha = 0.55 * a; c.strokeStyle = tone('#8aa5c0'); c.lineWidth = 7; c.lineCap = 'round'; for (const d of [0, 16]) { c.beginPath(); for (let i = end; i <= wx - 230; i += 12) { const q = s(i) + 13 + d + 4 * Math.sin(i * 0.06 + d); if (i === end) c.moveTo(i, q); else c.lineTo(i, q); } c.stroke(); } c.globalAlpha = 1; } }
      });
      if (u > T[3]) puff(S.flip ? 900 - wx : wx, Math.min(wy, surf(wx, fall)));
    };
  }

  // ---------- the river: somebody who has been keeping something ----------
  /** `boot(c, tone)` draws the boot lying in the boat; the one that is brought is its other one. */
  function river(S, { x, y, rim, to, boot }) {
    const UP = 1.3, GIVE = 2.6, THROW = 0.8, BOW = 4.2, DOWN = 6.4;
    const other = (c, tone, bx, by, a = 0) => { c.save(); c.translate(bx, by); c.rotate(a); c.scale(-0.86, 0.86); boot(c, tone); c.restore(); };
    return (c, u, dawn, puff) => {
      const tone = inks(0.7 + 0.3 * dawn), ink = pen(c, tone);
      const rings = (t0, a) => { for (let i = 0; i < 3; i++) { const v = (u - t0 - i * 0.35) / 1.9; if (v <= 0 || v >= 1) continue; c.strokeStyle = `rgba(190,212,238,${a * (1 - v)})`; c.lineWidth = 3; c.beginPath(); c.ellipse(x, y, 40 + 150 * v, (40 + 150 * v) * 0.17, 0, 0, TAU); c.stroke(); } };
      rings(0, 0.8); rings(DOWN + 0.3, 0.8);
      const fly = (u - GIVE) / THROW;
      // in the boat: beside the left one, for good. The side of the boat hides its sole.
      if (fly >= 1) { c.save(); c.beginPath(); c.rect(0, 0, 900, rim); c.clip(); other(c, tone, to[0], to[1]); c.restore(); if (u < 90) puff(to[0], to[1] - 6); }
      const rise = soft(u / UP) * (1 - soft((u - DOWN) / 0.9)); if (rise <= 0 || u > DOWN + 1) return;
      const bow = u > BOW ? Math.sin(unit((u - BOW) / 1.7) * Math.PI) : 0, hx = x, hy = y - 34 + (1 - rise) * 150 + bow * 22, arm = soft((u - UP) / 0.6) * (1 - soft((u - GIVE - 0.3) / 0.6));
      c.save(); c.beginPath(); c.rect(0, 0, 900, y); c.clip();
      // the arm with what it holds
      const ax = hx + 74, ay = hy - 30 - arm * 118; if (arm > 0.02) { ink(null, 19, (k) => { k.moveTo(hx + 44, hy + 6); k.quadraticCurveTo(hx + 86, hy - 20, ax, ay); }); c.strokeStyle = tone('#6f9a54'); c.lineWidth = 13; c.stroke(); if (fly < 0) other(c, tone, ax + 4, ay + 8, -0.16); ink('#8cb868', 2.4, (k) => k.ellipse(ax, ay, 13, 11, 0, 0, TAU)); }
      ink('#6f9a54', 2.8, (k) => k.ellipse(hx, hy + 34, 62, 40, 0, 0, TAU)); // shoulders
      c.translate(hx, hy - 34 + bow * 20);
      // hair, a face, a beak; the dish on top has frozen over, so for once a bow costs nothing
      ink('#2f4038', 2.6, (k) => { k.moveTo(-60, 14); for (let i = 0; i <= 8; i++) { const a = Math.PI + (i / 8) * Math.PI, q = i % 2 ? 54 : 62; k.lineTo(Math.cos(a) * q, Math.sin(a) * q * 0.86); } k.lineTo(60, 14); k.lineTo(48, 6); k.lineTo(-48, 6); k.closePath(); });
      ink('#8cb868', 2.8, (k) => k.ellipse(0, 6 + bow * 10, 49, 43 - bow * 8, 0, 0, TAU));
      ink('#2f4038', 0, (k) => { k.moveTo(-50, -4); for (let i = 0; i <= 10; i++) k.lineTo(-50 + i * 10, (i % 2 ? -7 : -20) + bow * 14); k.lineTo(47, -28); k.quadraticCurveTo(0, -54, -47, -28); k.closePath(); });
      const eye = 1 - bow; for (const d of [-1, 1]) { if (eye > 0.4) ink('#1b2233', 0, (k) => k.ellipse(d * 21, 2, 4.4, 6.2, 0, 0, TAU)); else ink(null, 2.6, (k) => { k.moveTo(d * 21 - 7, 14); k.quadraticCurveTo(d * 21, 19, d * 21 + 7, 14); }); }
      ink('#e6b84a', 2.4, (k) => { k.moveTo(-20, 17 + bow * 11); k.quadraticCurveTo(0, 7 + bow * 11, 20, 17 + bow * 11); k.quadraticCurveTo(10, 32 + bow * 8, 0, 32 + bow * 8); k.quadraticCurveTo(-10, 32 + bow * 8, -20, 17 + bow * 11); }); ink(null, 1.8, (k) => { k.moveTo(-18, 18 + bow * 11); k.quadraticCurveTo(0, 23 + bow * 11, 18, 18 + bow * 11); });
      const dy = -42 + bow * 14, ry = 9 + bow * 11; ink('#dfe6df', 2.6, (k) => k.ellipse(0, dy, 34, ry, 0, 0, TAU)); ink('#a9d2e6', 1.8, (k) => k.ellipse(0, dy - 1, 26, ry * 0.68, 0, 0, TAU)); c.strokeStyle = tone('#f6fbff'); c.lineWidth = 2; c.beginPath(); c.moveTo(-13, dy - 1); c.lineTo(-3, dy + ry * 0.3); c.lineTo(5, dy - ry * 0.3); c.lineTo(15, dy + 1); c.stroke();
      c.restore();
      if (u > 0.4 && u < DOWN + 0.6) { c.strokeStyle = 'rgba(190,212,238,.6)'; c.lineWidth = 3; c.beginPath(); c.ellipse(x, y, 68 + 3 * Math.sin(u * 3), 9, 0, 0, TAU); c.stroke(); }
      if (fly >= 0 && fly < 1) { const a = [ax + 4, y - 174]; other(c, tone, a[0] + (to[0] - a[0]) * fly, a[1] + (to[1] - a[1]) * fly - 4 * 90 * fly * (1 - fly), -0.16 + fly * (TAU + 0.16)); }
    };
  }
  window.CALLERS = { sparrows, swimmer, river, tools: { KEY, TAU, inks, unit, soft, pen, turned } };
})();
