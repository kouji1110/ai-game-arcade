/*
 * 知らない町のバス停: the sun and the moon where they really stand (35.5 degrees north, looking south),
 * and what their light does to a sheet of daylight.
 */
(() => {
  'use strict';
  const { mix } = globalThis.TEIRYUJO_KIT;
  const { sheet, W, H, HORIZON } = globalThis.TEIRYUJO_SCENE;
  const { mulberry32 } = globalThis.TEIRYUJO;
  const RAD = Math.PI / 180, DAY = 86400000, JST = 9 * 3600000, LAT = 35.5 * RAD;
  const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

  function place(decl, ha) {
    const alt = Math.asin(Math.sin(LAT) * Math.sin(decl) + Math.cos(LAT) * Math.cos(decl) * Math.cos(ha));
    const az = Math.atan2(Math.sin(ha), Math.cos(ha) * Math.sin(LAT) - Math.tan(decl) * Math.cos(LAT));
    return { alt: alt / RAD, az: az / RAD };
  }
  function heavens(ms) {
    const n = ms / DAY + 2440587.5 - 2451545, lon = (280.46 + 0.9856474 * n) * RAD;
    const hour = (((ms + JST) % DAY) + DAY) % DAY / 3600000, ha = (hour - 11.75) * 15 * RAD;
    const e = ((((n + 2451545 - 2451550.1) / 29.530588853) % 1) + 1) % 1 * Math.PI * 2;
    return { sun: place(23.44 * RAD * Math.sin(lon), ha), moon: { ...place(23.44 * RAD * Math.sin(lon + e), ha - e), phase: e }, hour };
  }

  // Height of the sun → top, middle and foot of the sky, and what everything on the ground is multiplied by.
  const KEYS = [
    [-90, '#0a1022', '#111a33', '#1c2846', '#2b3661'],
    [-13, '#0d1530', '#17223f', '#28365a', '#313d6b'],
    [-7, '#1c2c56', '#3e4a7a', '#8b6a7f', '#454f7d'],
    [-2.5, '#31508a', '#8d7c9c', '#ee9a6c', '#75709a'],
    [1.5, '#5681b4', '#d3b2a4', '#ffc782', '#b59aa0'],
    [8, '#6a9dcb', '#b4d0da', '#f5e0b4', '#ead6c2'],
    [20, '#5c99cf', '#a3cbe2', '#e2eeec', '#fdf6ea'],
    [90, '#4a8ecb', '#93c2e2', '#d8eaf2', '#ffffff'],
  ];
  function tone(alt) {
    let i = 0; while (i < KEYS.length - 2 && alt > KEYS[i + 1][0]) i++;
    const a = KEYS[i], b = KEYS[i + 1], t = Math.min(1, Math.max(0, (alt - a[0]) / (b[0] - a[0])));
    return [1, 2, 3, 4].map((k) => mix(a[k], b[k], t));
  }

  /** The mountains, each further one more of the sky's colour. */
  function hills(c, ridges, season, sea, { top, mid, low, night, grey }) {
    const green = { winter: '#6f7862', spring: '#7f9a68', summer: '#547a52', autumn: '#a07a4c' }[season];
    for (const q of ridges) {
      const near = mix(mix(green, '#5a6f86', 0.3), mix(top, '#141c30', 0.45), night * 0.9), haze = mix(mix(low, mid, 0.55), '#8fa3bd', 0.3 * (1 - night)), col = mix(haze, near, 0.24 + q.depth * 0.68 * (1 - grey * 0.35));
      const f = c.createLinearGradient(0, HORIZON - 240, 0, HORIZON); f.addColorStop(0, col); f.addColorStop(1, mix(col, haze, 0.35)); c.fillStyle = f; c.beginPath(); c.moveTo(-10, HORIZON + 14); for (const [x, y] of q.pts) c.lineTo(x, y); c.lineTo(W + 10, HORIZON + 14); c.fill();
      if (season === 'winter' && q.depth < 0.5 && !sea) { c.save(); c.clip(); c.fillStyle = mix('#ffffff', low, 0.25 + night * 0.35); c.globalAlpha = 0.75 * (1 - night * 0.6); c.beginPath(); const line = Math.min(...q.pts.map((p) => p[1])); q.pts.forEach(([x, y], i) => c.lineTo(x, Math.max(y, line + 40 + q.snow[i]))); c.lineTo(W + 10, 0); c.lineTo(-10, 0); c.fill(); c.restore(); c.globalAlpha = 1; }
    }
  }

  /** A painter that keeps its own sheets: what is laid under the people (`under`) and over them (`over`). */
  function painter(scale) {
    const under = sheet(scale), over = sheet(scale), a = sheet(scale), tint = sheet(0.25), shade = [sheet(0.5), sheet(0.5)];
    let shaded = null;

    function shades(scene) {
      if (shaded === scene) return; shaded = scene;
      [scene.S.thing, scene.S.stop].forEach((s, i) => { const c = shade[i].c; c.globalCompositeOperation = 'source-over'; c.clearRect(0, 0, W, H); c.drawImage(s.el, 0, 0, W, H); c.globalCompositeOperation = 'source-in'; c.fillStyle = '#141a2c'; c.fillRect(0, 0, W, H); });
    }

    /** `only`: 'sky' stops before the mountains, 'land' leaves them and the sky out (the window of the bus moves the two apart). */
    function relight(scene, season, ms, luck, only = '') {
      if (only !== 'sky') shades(scene);
      const sky = heavens(ms), { sun, moon, hour } = sky, day = Math.floor((ms + JST) / DAY), r = mulberry32((luck % 90000) + day * 13);
      const cloud = r(), grey = smooth(0.68, 0.95, cloud), night = 1 - smooth(-7, 3, sun.alt), morning = hour < 12;
      let [top, mid, low, mul] = tone(sun.alt);
      if (morning && sun.alt > -9 && sun.alt < 10) { low = mix(low, '#f3b4ae', 0.4); mid = mix(mid, '#a9b2d6', 0.3); }
      if (grey > 0) { const g = mix('#c9d0d4', '#1f2740', night), k = grey * 0.8; top = mix(top, mix(g, '#8a97a3', 0.3 * (1 - night)), k); mid = mix(mid, g, k); low = mix(low, g, k); mul = mix(mul, mix('#d6dade', '#262f50', night), grey * 0.7); }
      const direct = smooth(-0.5, 7, sun.alt) * (1 - grey);

      // ---- the sky ----
      const c = under.c; c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1;
      const at = (o) => [W / 2 + (o.az / 90) * 540, HORIZON - 470 * (o.alt > 0 ? 1 - Math.exp(-o.alt / 38) : o.alt / 38)], air = { top, mid, low, night, grey, mul };
      if (only === 'land') c.clearRect(0, 0, W, H);
      else {
      const g = c.createLinearGradient(0, 0, 0, HORIZON + 10); g.addColorStop(0, top); g.addColorStop(0.55, mid); g.addColorStop(1, low); c.fillStyle = g; c.fillRect(0, 0, W, H);
      const dim = smooth(-5, -13, sun.alt) * (1 - grey);
      if (dim > 0.02) { const s = mulberry32(77); for (let i = 0; i < 230; i++) { const x = s() * W, y = Math.pow(s(), 1.3) * 520, m = Math.pow(s(), 3); c.globalAlpha = dim * (0.25 + m * 0.75); c.fillStyle = s() < 0.2 ? '#ffe9c9' : '#eef3ff'; c.beginPath(); c.arc(x, y, 0.7 + m * 1.5, 0, 7); c.fill(); } c.globalAlpha = 1; }
      if (sun.alt > -6 && Math.abs(sun.az) < 120) {
        const [x, y] = at(sun), low2 = 1 - smooth(4, 30, sun.alt), q = c.createRadialGradient(x, y, 0, x, y, 420), hot = mix('#fff6dc', '#ffb066', low2);
        q.addColorStop(0, hot); q.addColorStop(0.16, hot + '88'); q.addColorStop(1, hot + '00'); c.globalAlpha = (0.35 + low2 * 0.4) * (1 - grey) * smooth(-6, 0, sun.alt); c.fillStyle = q; c.fillRect(0, 0, W, H); c.globalAlpha = 1 - grey * 0.85; c.fillStyle = mix('#fffdf2', '#ffdf9e', low2); c.beginPath(); c.arc(x, y, 23, 0, 7); c.fill(); c.globalAlpha = 1;
      }
      if (moon.alt > -2 && Math.abs(moon.az) < 110) {
        const [x, y] = at(moon), k = (0.25 + 0.75 * smooth(4, -6, sun.alt)) * (1 - grey * 0.9), lit = (1 - Math.cos(moon.phase)) / 2;
        if (night > 0.5 && !grey) { const q = c.createRadialGradient(x, y, 10, x, y, 190); q.addColorStop(0, 'rgba(210,224,255,0.4)'); q.addColorStop(1, 'rgba(210,224,255,0)'); c.globalAlpha = lit * night; c.fillStyle = q; c.fillRect(x - 200, y - 200, 400, 400); }
        c.globalAlpha = k; c.save(); c.translate(x, y); c.rotate((moon.az / 90) * 0.8); const wax = moon.phase < Math.PI ? 1 : -1, bulge = Math.cos(moon.phase) * 20;
        c.fillStyle = '#fbf6e2'; c.beginPath(); c.arc(0, 0, 20, -Math.PI / 2, Math.PI / 2, wax < 0); c.ellipse(0, 0, Math.abs(bulge), 20, 0, Math.PI / 2, -Math.PI / 2, wax < 0 ? bulge < 0 : bulge > 0); c.fill(); c.restore(); c.globalAlpha = 1;
      }
      // clouds
      const many = cloud < 0.2 ? 0 : cloud < 0.68 ? 2 + Math.floor(r() * 4) : 9, face = mix(mix('#ffffff', low, 0.35), mix(top, '#4a5478', 0.4), night * 0.85), belly = mix(mix(mid, '#a9b6c4', 0.5), top, 0.35 + night * 0.4);
      for (let i = 0; i < many; i++) {
        const y = 70 + r() * 330, size = 0.55 + r() * 0.9, x = ((r() * 1300 + hour * 22 * size) % 1300) - 200, n = 7 + Math.floor(r() * 6), bits = Array.from({ length: n }, (_, k) => [(k - n / 2) * 27 + r() * 16, -r() * 22 * Math.sin(((k + 0.5) / n) * Math.PI) - 4, 22 + r() * 17 * Math.sin(((k + 0.5) / n) * Math.PI)]);
        c.globalAlpha = 0.5 + (y < 260 ? 0.3 : 0.14); for (const [col, dy] of [[belly, 5], [face, -3]]) { c.fillStyle = col; c.save(); c.translate(x, y + dy); c.scale(size, size * 0.62); c.beginPath(); for (const [bx, by, br] of bits) { c.moveTo(bx + br, by); c.arc(bx, by, br, 0, 7); } c.rect((-n / 2) * 27 - 10, -8, n * 27 + 10, 14); c.fill(); c.restore(); }
      }
      c.globalAlpha = 1;
      }
      if (only === 'sky') return { night, grey, air };
      if (!only) hills(c, scene.ridges, season, scene.sea, air);

      // ---- the light on the ground ----
      const t = tint.c; t.globalCompositeOperation = 'source-over'; t.globalAlpha = 1; t.fillStyle = mul; t.fillRect(0, 0, W, H);
      if (scene.snowy && night > 0.4) { t.globalAlpha = 0.25 * night; t.fillStyle = '#7f90c4'; t.fillRect(0, 0, W, H); t.globalAlpha = 1; }
      t.globalCompositeOperation = 'lighter';
      const lamp = smooth(3, -3, sun.alt);
      if (lamp > 0) for (const [x, y, rad, col, a] of scene.pools) { const q = t.createRadialGradient(x, y, 0, x, y, rad); for (let i = 0; i <= 6; i++) q.addColorStop(i / 6, col + Math.round(255 * Math.pow(1 - i / 6, 1.7)).toString(16).padStart(2, '0')); t.globalAlpha = a * lamp * 0.82; t.fillStyle = q; t.save(); t.translate(0, y * 0.08); t.scale(1, 0.92); t.fillRect(x - rad, y - rad, rad * 2, rad * 2); t.restore(); }
      t.globalAlpha = 1;

      const w = a.c, S = scene.S; w.globalCompositeOperation = 'source-over'; w.globalAlpha = 1; w.clearRect(0, 0, W, H); w.drawImage(S.ground.el, 0, 0, W, H);
      const who = direct > 0.03 ? sun : night > 0.9 && moon.alt > 6 && !grey ? moon : null, cot = who ? 1 / Math.tan(Math.max(6, who.alt) * RAD) : 0, ky = who ? cot * Math.cos(who.az * RAD) * 0.36 : 0, kx = who ? -cot * Math.sin(who.az * RAD) : 0;
      if (ky > 0.04) [[shade[0], scene.town ? 652 : 644, 0.8], [shade[1], 690, 1]].forEach(([s, yb, k]) => { const x = Math.max(-2.6, Math.min(2.6, kx)), y = Math.min(1.5, ky); w.save(); w.beginPath(); w.rect(0, yb - 2, W, H); w.clip(); w.globalAlpha = (who === sun ? 0.4 * direct : 0.2) * k; w.transform(1, 0, -x, -y, x * yb, yb * (1 + y)); w.drawImage(s.el, 0, 0, W, H); w.restore(); });
      w.drawImage(S.thing.el, 0, 0, W, H); w.drawImage(S.stop.el, 0, 0, W, H);
      const d = new Date(ms + JST), hh = d.getUTCHours() % 12 + d.getUTCMinutes() / 60, mm = d.getUTCMinutes();
      for (const [x, y, rad] of scene.clocks) for (const [ang, len, wd] of [[hh * 30, 0.55, 3], [mm * 6, 0.86, 2.2]]) { w.strokeStyle = '#26231f'; w.lineWidth = wd * (rad / 14); w.lineCap = 'round'; w.beginPath(); w.moveTo(x, y); w.lineTo(x + Math.sin(ang * RAD) * rad * len, y - Math.cos(ang * RAD) * rad * len); w.stroke(); }
      lay(a, c);
      // lamps and windows: the evening goes to bed at half past eleven
      const late = hour > 12 ? smooth(24, 23, hour) : smooth(4.6, 6.2, hour) * 0.7;
      c.globalAlpha = lamp * late; c.drawImage(S.lamp[0].el, 0, 0, W, H); c.globalAlpha = lamp * (1 - late * 0.999); c.drawImage(S.lamp[1].el, 0, 0, W, H); if (late > 0.01) { c.globalAlpha = lamp * late; c.drawImage(S.lamp[1].el, 0, 0, W, H); } c.globalAlpha = 1;
      // air between us and a low sun
      if (!only && direct > 0 && sun.alt < 16 && Math.abs(sun.az) < 100) { const [x, y] = at(sun), q = c.createRadialGradient(x, y, 0, x, y, 620); q.addColorStop(0, '#ffc27a'); q.addColorStop(1, '#ffc27a00'); c.globalCompositeOperation = 'screen'; c.globalAlpha = 0.34 * smooth(16, 3, sun.alt) * direct; c.fillStyle = q; c.fillRect(0, 0, W, H); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; }

      over.c.globalCompositeOperation = 'source-over'; over.c.clearRect(0, 0, W, H); w.globalCompositeOperation = 'source-over'; w.clearRect(0, 0, W, H); w.drawImage(S.fore.el, 0, 0, W, H); lay(a, over.c);
      return { night, lamp, low, mid, air, direct, kx: Math.max(-2.6, Math.min(2.6, kx)), ky: Math.min(1.5, Math.max(0, ky)), sun, grey };
    }

    const b = sheet(scale);
    /** Multiplies a sheet by the light and lays it on another; empty places stay empty. Only from `y` on, `h` high. */
    function lay(from, onto, y = 0, h = H) {
      const c = b.c, part = (to, s) => { const k = s.el.height / H; to.drawImage(s.el, 0, y * k, s.el.width, h * k, 0, y, W, h); };
      c.globalCompositeOperation = 'source-over'; c.clearRect(0, y, W, h); part(c, from); c.globalCompositeOperation = 'multiply'; part(c, tint); c.globalCompositeOperation = 'destination-in';
      // Outside the strip this rule would wipe the sheet too, and nobody looks there.
      c.save(); c.beginPath(); c.rect(0, y, W, h); c.clip(); part(c, from); c.restore(); part(onto, b);
    }
    /** Phones count every sheet until somebody makes it empty. */
    function free() { for (const q of [under, over, a, b, tint, ...shade]) q.el.width = 0; shaded = null; }
    return { under, over, relight, lay, free };
  }

  globalThis.TEIRYUJO_LIGHT = { painter, heavens, hills, smooth };
})();
