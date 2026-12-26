// Those who answer in the town itself: whoever lives under the roof, the bath house, and what comes down the shopping street.
// The same shape as callers.js: `done(c, u, dawn, puff, fall)` draws the picture `u` seconds after, over the night.
(() => {
  'use strict';
  const { KEY, TAU, inks, unit, soft, pen, turned } = window.CALLERS.tools;
  /** Dice of their own: the picture of a number must stay what it was. */
  const wild = (seed) => { let q = 0; return () => { const v = Math.sin((seed + ++q) * 127.1) * 43758.5453; return v - Math.floor(v); }; };

  // ---------- the house by the road: whoever lives there has heard somebody on the roof ----------
  /** `win` is the wide window [x, y, w, h], `roof` its part, `edge` where the roof ends on the right, `bank` the snow in front. */
  function upstairs(S, { win: [wx, wy, ww, wh], roof, edge, eave, ridge, ground, bank }) {
    const KNOCK = [1.7, 2.2, 2.7], GO = 2.95, LAND = 3.6, r = wild(edge), cx = wx + ww * 0.42;
    const crumbs = KNOCK.flatMap((t, k) => Array.from({ length: 9 + k * 5 }, () => ({ t: t + r() * 0.12, x: 10 + r() * (edge - 10), s: 3 + r() * 7 })));
    let slid = false, landed = false;
    const head = (c, x, y, s, up, bun) => { c.save(); c.translate(x, y); c.rotate(up); c.scale(s, s); c.beginPath(); c.arc(0, 0, 25, 0, TAU); c.fill(); c.beginPath(); c.moveTo(20, -14); c.lineTo(34, 3); c.lineTo(21, 9); c.fill(); if (bun) { c.beginPath(); c.arc(-24, -19, 12, 0, TAU); c.fill(); } else { c.beginPath(); c.moveTo(-6, -22); c.lineTo(-1, -36); c.lineTo(6, -22); c.fill(); } c.restore(); };
    const done = (c, u, dawn, puff) => {
      if (u > GO && !slid) { slid = true; S.slid(roof); }
      if (u > LAND && !landed) { landed = true; S.heap(bank, edge * 0.45, edge * 0.62, 58); }
      if (u > LAND) puff(S.flip ? 900 - edge * 0.45 : edge * 0.45, ground - 40);
      S.onPane(c, roof, (k) => {
        const rise = soft((u - 0.2) / 0.7), up = -0.75 * soft((u - 0.9) / 0.4) * (1 - soft((u - 5) / 0.6)), jolt = KNOCK.reduce((n, t) => n + (u > t - 0.12 && u < t + 0.22 ? Math.sin(((u - t + 0.12) / 0.34) * Math.PI) : 0), 0);
        const down = soft((u - 5) / 0.7), kid = soft((u - 6.2) / 0.5), hop = u > 6.7 && u < 7.7 ? Math.abs(Math.sin((u - 6.7) * TAU)) * 13 : 0, spade = soft((u - 8) / 0.7), breath = 1.2 * Math.sin(u * 1.6);
        k.fillStyle = `rgba(84,40,12,${0.86 - 0.5 * dawn})`; k.strokeStyle = k.fillStyle; k.lineCap = k.lineJoin = 'round';
        const y = wy + 82 + (1 - rise) * 170 - jolt * 9 + breath, hy = y + 34 - jolt * 30;
        // one shape, so that the shadow is one tone: shoulders, arms, what is held
        const m = k; m.beginPath(); m.moveTo(cx - 46, wy + wh + 20); m.quadraticCurveTo(cx - 48, y + 34, cx - 16, y + 26); m.lineTo(cx + 16, y + 26); m.quadraticCurveTo(cx + 46, y + 34, cx + 44, wy + wh + 20); m.fill();
        head(k, cx, y, 1, up, true);
        if (down < 1 && spade <= 0) { const bx = cx + 62, tip = wy + 46 + (1 - rise) * 170 - jolt * 52 + down * 190; k.lineWidth = 15; k.beginPath(); k.moveTo(cx + 34, y + 48); k.lineTo(bx, hy + 20 + down * 60); k.stroke(); k.lineWidth = 6; k.beginPath(); k.moveTo(bx, tip); k.lineTo(bx, tip + 260); k.stroke(); k.beginPath(); k.moveTo(bx - 9, tip + 26); k.lineTo(bx - 21, tip - 22); k.lineTo(bx + 21, tip - 22); k.lineTo(bx + 9, tip + 26); k.fill(); }
        if (spade > 0) { const up2 = (1 - spade) * 150; k.lineWidth = 15; k.beginPath(); k.moveTo(cx + 34, y + 48); k.lineTo(cx + 58, y + 26 + up2); k.stroke(); k.lineWidth = 6; k.beginPath(); k.moveTo(cx + 66, y + 80 + up2); k.lineTo(cx + 44, y - 34 + up2); k.stroke(); k.save(); k.translate(cx + 43, y - 40 + up2); k.rotate(-0.19); k.beginPath(); k.roundRect(-20, -42, 40, 46, 6); k.fill(); k.restore(); }
        if (kid > 0) { const x = wx + ww * 0.86, ky = wy + 118 + (1 - kid) * 90 - hop; k.beginPath(); k.moveTo(x - 30, wy + wh + 20); k.quadraticCurveTo(x - 28, ky + 18, x, ky + 17); k.quadraticCurveTo(x + 28, ky + 18, x + 30, wy + wh + 20); k.fill(); k.save(); k.translate(x, 0); k.scale(-1, 1); head(k, 0, ky, 0.8, -0.12, false); k.restore(); }
      });
      turned(S, c, () => {
        const tone = inks(0.8 + 0.2 * dawn); c.fillStyle = tone('#f3eef4'); c.beginPath();
        for (const b of crumbs) { const v = u - b.t, y = eave + 12 + 700 * v * v; if (v < 0 || y > ground - 10) continue; c.moveTo(b.x + b.s, y); c.arc(b.x, y, b.s, 0, TAU); } c.fill();
        const v = (u - GO) / (LAND - GO); if (v <= 0 || v >= 1) return;
        const e = v * v, late = unit((v - 0.12) / 0.88) ** 2, top = ridge + (ground - 110 - ridge) * late, low = eave + 10 + (ground + 20 - eave) * e, right = edge + 40;
        c.beginPath(); c.moveTo(-60, top); for (let x = -60; x <= edge - 62; x += 24) c.lineTo(x, top + 7 * Math.sin(x * 0.07)); c.lineTo(right, low); for (let x = right; x > -60; x -= 40) c.quadraticCurveTo(x - 20, low + 26 + 9 * Math.sin(x * 0.13), x - 40, low); c.closePath(); const g = c.createLinearGradient(0, top, 0, low + 30); g.addColorStop(0, tone('#e4e3ee')); g.addColorStop(0.72, tone('#f8f4f6')); g.addColorStop(1, tone('#b9c0d8')); c.fillStyle = g; c.fill(); c.strokeStyle = 'rgba(27,34,51,.5)'; c.lineWidth = 2; c.stroke();
      });
    };
    return [done, () => { slid = landed = false; S.slid(roof, false); }];
  }

  // ---------- the bath house: the chimney says what they say in the water ----------
  /** One voice from each side of the wall between the two baths. */
  const TALK = [[0, 'あ゛〜'], [0, 'こ゛くらく'], [0, 'もう', '出るよー'], [1, 'はーい'], [1, 'やっぱり', 'また゛ー'], [0, 'えー']], EACH = 8;
  function chimney(S, { x, y }) {
    const [soften, p] = S.sheet(64, 64, 1), side = S.flip ? -1 : 1, mx = S.flip ? 900 - x : x, r = wild(x);
    const g = p.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(0.45, 'rgba(255,255,255,.42)'); g.addColorStop(1, 'rgba(255,255,255,0)'); p.fillStyle = g; p.fillRect(0, 0, 64, 64);
    const dyed = ['#ffeedd', '#dbe6ff'].map((col) => { const [m, k] = S.sheet(64, 64, 1); k.fillStyle = col; k.fillRect(0, 0, 64, 64); k.globalCompositeOperation = 'destination-in'; k.drawImage(soften, 0, 0); return m; });
    /** The dots a letter is made of, 0…1 each way. */
    const known = new Map();
    const dots = (ch) => { if (known.has(ch)) return known.get(ch); const N = 16, [m, k] = S.sheet(64, 64, 1); k.font = '900 54px "Hiragino Sans","Hiragino Kaku Gothic ProN","Noto Sans JP",sans-serif'; k.textAlign = 'center'; k.textBaseline = 'middle'; k.fillText(ch, 32, 34); const a = k.getImageData(0, 0, m.width, m.height).data, out = []; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) if (a[((j * 4 + 2) * m.width + i * 4 + 2) * 4 + 3] > 110) out.push([(i + 0.5) / N - 0.5, (j + 0.5) / N - 0.5, r() * TAU, r()]); known.set(ch, out); return out; };
    const letters = (s) => [...s].reduce((l, ch) => (ch === '゛' ? [...l.slice(0, -1), l.at(-1) + ch] : [...l, ch]), []);
    return (c, u, dawn) => {
      // 99 is what somebody with reduced movement gets: one word, standing still
      const all = TALK.length * EACH + 10, now = u === 99 ? 12.5 : u % all, i = Math.floor(now / EACH);
      for (const n of [i - 1, i]) {
        if (!TALK[n]) continue; const [who, ...lines] = TALK[n], age = now - n * EACH; if (age > EACH + 3) continue;
        const long = Math.max(...lines.map((l) => letters(l).length)), size = Math.min(150, 560 / long), mid = mx - side * 390; let q = 0;
        lines.forEach((line, row) => letters(line).forEach((ch, j, l) => {
          const t = age - 0.3 - q++ * 0.34; if (t <= 0) return;
          const e = 1 - (1 - unit(t / 2)) ** 3, gone = unit((age - 6) / 4.6), sx = mid + (j - (l.length - 1) / 2) * size * 0.98 - side * 9 * age, sy = (S.flip ? 290 : 250) + (row - (lines.length - 1) / 2) * size * 1.08 - 5 * age, k = size * (0.16 + 0.84 * e);
          const px = mx + (sx - mx) * e, py = y - 14 + (sy - y + 14) * e - Math.sin(e * Math.PI) * 60, mark = ch.length > 1;
          for (const [dx, dy, a, z] of dots(ch[0])) { const f = k * (0.2 + 0.05 * Math.sin(u * 1.1 + a)) * (1 + 1.5 * gone), wx = 3 * Math.sin(u * 0.9 + a) + gone * (40 * Math.cos(a) - side * 60 * z), wy = 2.4 * Math.cos(u * 0.8 + a) - gone * 60 * z; c.globalAlpha = (1 - gone) * (0.72 - 0.5 * dawn) * unit(t * 4); c.drawImage(dyed[who], px + dx * k + wx - f / 2, py + dy * k + wy - f / 2, f, f); }
          if (mark) for (const d of [0, 1]) for (let m = 0; m < 3; m++) { const f = k * 0.19; c.globalAlpha = (1 - gone) * 0.72 * unit(t * 4); c.drawImage(dyed[who], px + k * (0.44 + d * 0.15 + m * 0.03) - f / 2, py - k * (0.52 - m * 0.07) - f / 2, f, f); }
        }));
      }
      c.globalAlpha = 1;
    };
  }

  // ---------- the shopping street: a ball of snow, and who was in it ----------
  /** `at(x, y, z)` is the street seen from the window; `floor` its height; `end` [x, z] where the ball comes to rest, on the boot. */
  function snowball(S, { at, floor, end: [ex, ez], hide, boot }) {
    const ROLL = 5, EARS = 5.9, OPEN = 7.4, FAR = 22;
    const stuck = [{ id: 'leek', from: 0.22, a: 0.4, x: -0.45 }, { id: 'bread', from: 0.4, a: 2.3, x: 0.4 }, { id: 'fish', from: 0.55, a: 3.7, x: -0.1 }, { id: 'leek', from: 0.7, a: 5.2, x: 0.55 }];
    const things = {
      leek(ink) { ink('#eef1e2', 2, (k) => k.roundRect(-34, -5, 34, 10, 4)); ink('#4f9a4a', 2, (k) => { k.moveTo(0, -5); k.lineTo(36, -15); k.lineTo(28, -3); k.lineTo(40, 4); k.lineTo(0, 5); k.closePath(); }); },
      bread(ink) { ink('#d9964a', 2.2, (k) => k.ellipse(0, 0, 27, 14, 0, 0, TAU)); ink(null, 1.8, (k) => { for (const d of [-11, 0, 11]) { k.moveTo(d - 4, -7); k.lineTo(d + 4, 6); } }); },
      fish(ink) { ink('#7fa6c9', 2.2, (k) => { k.moveTo(-28, 0); k.quadraticCurveTo(-4, -19, 18, 0); k.lineTo(34, -11); k.lineTo(31, 11); k.lineTo(18, 0); k.quadraticCurveTo(-4, 19, -28, 0); }); ink(KEY, 0, (k) => k.arc(-17, -3, 2.6, 0, TAU)); },
    };
    /** Sitting, seen from the front, 200 high. It has carried its fish all the way. */
    function cat(c, tone, u, low) {
      const ink = pen(c, tone), FUR = '#dc8d3c', WHITE = '#f6efe2', sway = Math.sin(u * 1.5) * 12, shut = u % 4.6 > 4.45;
      ink(null, 21, (k) => { k.moveTo(38, -14); k.bezierCurveTo(98, -8, 92, -66, 82 + sway, -88); }); c.strokeStyle = tone(FUR); c.lineWidth = 16; c.stroke();
      c.save(); c.scale(1 + low * 0.2, 1 - low * 0.3);
      ink(FUR, 2.8, (k) => { k.moveTo(-34, -112); k.bezierCurveTo(-66, -62, -62, -4, -46, 0); k.lineTo(46, 0); k.bezierCurveTo(62, -4, 66, -62, 34, -112); k.closePath(); });
      ink(WHITE, 0, (k) => k.ellipse(0, -56, 24, 42, 0, 0, TAU)); for (const d of [-1, 1]) ink(WHITE, 2.4, (k) => k.ellipse(d * 19, -6, 17, 10, 0, 0, TAU));
      ink('#3f8f86', 2.2, (k) => k.roundRect(-33, -112, 66, 13, 6));
      for (const d of [-1, 1]) { ink(FUR, 2.8, (k) => { k.moveTo(d * 12, -186); k.lineTo(d * 48, -214); k.lineTo(d * 55, -158); k.closePath(); }); ink('#f0b9a0', 0, (k) => { k.moveTo(d * 24, -184); k.lineTo(d * 43, -200); k.lineTo(d * 47, -170); k.closePath(); }); }
      ink(FUR, 2.8, (k) => k.ellipse(0, -148, 58, 47, 0, 0, TAU)); ink('#b0641f', 0, (k) => { for (const d of [-13, 0, 13]) k.roundRect(d - 3.4, -193 + Math.abs(d) * 0.3, 6.8, 19, 3); });
      ink(WHITE, 0, (k) => k.ellipse(0, -130, 27, 19, 0, 0, TAU));
      for (const d of [-1, 1]) { if (shut) ink(null, 3, (k) => { k.moveTo(d * 26 - 8, -152); k.lineTo(d * 26 + 8, -152); }); else { ink('#f4d35a', 2, (k) => k.ellipse(d * 26, -153, 11, 12, 0, 0, TAU)); ink(KEY, 0, (k) => k.ellipse(d * 26, -153, 5, 9, 0, 0, TAU)); } ink(null, 1.6, (k) => { for (const w of [-3, 5]) { k.moveTo(d * 32, -132 + w * 0.4); k.lineTo(d * 68, -134 + w * 1.6); } }); }
      ink('#c4625a', 1.4, (k) => { k.moveTo(-6, -139); k.lineTo(6, -139); k.lineTo(0, -132); k.closePath(); });
      c.save(); c.translate(3, -119); c.scale(1.12, 1.12); things.fish(pen(c, tone)); c.restore();
      ink('#faf0ec', 1.8, (k) => { k.moveTo(-30, -188); k.quadraticCurveTo(-20, -210, 2, -206); k.quadraticCurveTo(24, -208, 29, -189); k.quadraticCurveTo(12, -183, 2, -187); k.quadraticCurveTo(-14, -182, -30, -188); }); // what is left of the ball
      c.restore();
    }
    let hid = false;
    const done = (c, u, dawn, puff) => turned(S, c, () => {
      const tone = inks(0.86 + 0.14 * dawn), v = unit(u / ROLL), e = 1 - (1 - v) ** 1.5, z = FAR * (ez / FAR) ** e, big = (54 + 230 * e) * 1, wx = ex + 150 * Math.sin(v * 10) * (1 - v) ** 0.8, [x, y] = at(wx, floor, z), R = big / z, ink = pen(c, tone);
      if (u > ROLL * 0.93 && !hid) { hid = true; hide(true); }
      // the way it came
      const trail = u > ROLL ? unit(1 - (u - ROLL) / 14) : 1; if (trail > 0) { c.globalAlpha = 0.3 * trail; c.fillStyle = '#5c6a9a'; c.beginPath(); const pts = []; for (let i = 0; i <= 40; i++) { const w = (v * i) / 40, f = 1 - (1 - w) ** 1.5, q = FAR * (ez / FAR) ** f; const [a, b] = at(ex + 150 * Math.sin(w * 10) * (1 - w) ** 0.8, floor, q); pts.push([a, b, ((54 + 230 * f) * 0.6) / q]); } pts.forEach(([a, b, w], i) => (i ? c.lineTo(a - w, b) : c.moveTo(a - w, b))); pts.reverse().forEach(([a, b, w]) => c.lineTo(a + w, b)); c.fill(); c.globalAlpha = 1; }
      const [gx, gy] = at(ex, floor, ez), s = 1.02;
      if (u < OPEN) {
        const sit = u > ROLL ? Math.sin((u - ROLL) * 13) * 0.07 * Math.exp(-(u - ROLL) * 2.6) : 0, itch = u > OPEN - 0.75 ? Math.sin(u * 46) * 5 : 0, spin = -13 * (1 - e) ** 0.8;
        c.fillStyle = 'rgba(40,34,80,.34)'; c.beginPath(); c.ellipse(x, y + 1, R * 1.05, R * 0.2, 0, 0, TAU); c.fill();
        c.save(); c.translate(x + itch, y - R * 0.94); c.rotate(sit);
        const ears = u > EARS ? 1 + 0.25 * Math.sin(unit((u - EARS) / 0.4) * Math.PI) : 0; if (ears) for (const d of [-1, 1]) { const up = unit((u - EARS - (d > 0 ? 0.22 : 0)) / 0.16) * ears, tw = d > 0 && u > EARS + 0.7 && u < EARS + 1 ? 7 : 0; ink('#dc8d3c', 2.8, (k) => { k.moveTo(d * 14, -R * 0.93); k.lineTo(d * 42 + tw, -R * 0.86 - 44 * up); k.lineTo(d * 58, -R * 0.78); k.closePath(); }); }
        ink('#faf0ec', Math.max(1.4, R / 42), (k) => k.arc(0, 0, R, 0, TAU));
        c.save(); c.beginPath(); c.arc(0, 0, R * 0.985, 0, TAU); c.clip(); c.fillStyle = tone('#c3cbe2'); c.beginPath(); c.arc(0, 0, R * 1.02, 0, TAU); c.arc(-R * 0.2, -R * 0.24, R * 1.02, 0, TAU, true); c.fill('evenodd');
        // it turns towards us: what is stuck to it comes over the top and goes under
        for (let i = 0; i < 9; i++) { const a = i * 0.7 + spin, h = Math.sin(a), f = Math.cos(a); if (f < 0.1) continue; c.strokeStyle = tone('#a9b6d2'); c.lineWidth = Math.max(1, R * 0.035); c.lineCap = 'round'; c.beginPath(); const q = ((i * 37) % 11) / 11 - 0.5; c.moveTo(R * (q - 0.16) * 1.3, R * h); c.quadraticCurveTo(R * q * 1.3, R * h + R * 0.09 * f, R * (q + 0.16) * 1.3, R * h); c.stroke(); }
        for (const o of stuck) { if (e < o.from) continue; const a = o.a + spin, f = Math.cos(a); if (f < 0.12) continue; c.save(); c.translate(R * o.x, R * Math.sin(a) * 0.9); c.scale(R / 92, (R / 92) * (0.35 + 0.65 * f)); c.rotate(o.a); things[o.id](pen(c, tone)); c.restore(); }
        c.restore(); c.restore(); return;
      }
      const w = u - OPEN, low = Math.exp(-w * 5) * Math.cos(w * 17), RR = 284 / ez;
      c.fillStyle = 'rgba(40,34,80,.34)'; c.beginPath(); c.ellipse(gx, gy + 1, 88, 15, 0, 0, TAU); c.fill();
      // what the ball leaves: heaps on both sides, the things it had gathered, and the boot, upright again
      ink('#faf0ec', 2.2, (k) => { k.moveTo(gx - 132, gy + 6); k.quadraticCurveTo(gx - 118, gy - 34, gx - 86, gy - 26); k.quadraticCurveTo(gx - 60, gy - 44, gx - 40, gy + 4); k.closePath(); }); ink('#faf0ec', 2.2, (k) => { k.moveTo(gx + 46, gy + 8); k.quadraticCurveTo(gx + 66, gy - 30, gx + 98, gy - 18); k.quadraticCurveTo(gx + 130, gy - 22, gx + 142, gy + 8); k.closePath(); });
      c.save(); c.translate(gx - 92, gy - 24); c.rotate(-0.5); things.leek(ink); c.restore(); c.save(); c.translate(gx + 106, gy - 18); c.rotate(0.2); things.bread(ink); c.restore();
      c.save(); c.translate(gx, gy + 2); c.scale(s, s); cat(c, tone, w, Math.max(0, low)); c.restore();
      c.save(); c.translate(gx - 126, gy + 26); boot(c, tone); c.restore();
      if (w < 0.9) { c.fillStyle = tone('#faf0ec'); c.beginPath(); for (let i = 0; i < 44; i++) { const a = -Math.PI * (i / 43), q = 210 + (i % 7) * 58, X = gx + Math.cos(a) * (RR * 0.6 + q * w * 1.5), Y = gy - RR + Math.sin(a) * (RR * 0.5 + q * w * 1.5) + 820 * w * w, f = (19 - (i % 6) * 2.3) * (1 - w * 0.8); if (Y > gy + 20) continue; c.moveTo(X + f, Y); c.arc(X, Y, f, 0, TAU); } c.fill(); }
      puff(S.flip ? 900 - gx : gx, gy - 10);
    });
    return [done, () => { hid = false; hide(false); }];
  }
  Object.assign(window.CALLERS, { upstairs, chimney, snowball });
})();
