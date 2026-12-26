/*
 * 知らない町のバス停: the street in front of a stop, painted at any moment: light, people, the bus, a car now and then.
 * 「くもりガラス」 looks out on the same street.
 */
(() => {
  'use strict';
  const { mulberry32 } = globalThis.TEIRYUJO;
  const { mix, dark } = globalThis.TEIRYUJO_KIT;
  const { build, sheet, W, FEET, POLE } = globalThis.TEIRYUJO_SCENE;
  const { person, callOf, bus, SIZE } = globalThis.TEIRYUJO_PEOPLE;
  const { painter, smooth } = globalThis.TEIRYUJO_LIGHT;
  const { calendar, plan } = globalThis.TEIRYUJO_BOARD;
  const SCENE = 960, MIN = 60000;

  /** @param ctx where it is painted, 900 wide @param greet says whether somebody at the stop waves (0 = no) */
  function street(stop, cat, SCALE, ctx, greet = null) {
    const out = { frame, free, fresh: true, plain, coarser, forget, timetable: null };
    // While the sun races, a slow device gets a coarser sheet: five times less to paint.
    const fine = painter(SCALE);
    let scene, season, paint = fine, coarse = null, tone = null, litAt = 0;
    function look(ms) {
      const s = calendar.season(ms);
      if (s !== season) { season = s; scene = build(stop, season, SCALE, cat); litAt = 0; }
    }
    function light(ms, force) {
      look(ms);
      if (!force && Math.abs(ms - litAt) < MIN && Math.floor(ms / MIN) === Math.floor(litAt / MIN)) return;
      litAt = ms; tone = paint.relight(scene, season, ms, stop.line.seed);
    }
    /** Back to the fine sheet, or on to the coarse one. */
    function plain() { if (paint !== fine) { paint = fine; litAt = 0; } }
    function coarser() { if (paint === fine) paint = coarse ??= painter(0.6); }
    function forget() { drawn = ''; }
    /** Nobody looks at this street any more. */
    function free() { fine.free(); coarse?.free(); moving.el.width = 0; for (const q of scene ? Object.values(scene.S).flat() : []) if (q?.el) q.el.width = 0; }

    // ---- the buses ----
    const timetable = plan(stop); out.timetable = timetable;
    const calls = new Map();
    function call(b) {
      const key = b.at; if (!calls.has(key)) { if (calls.size > 40) calls.clear(); calls.set(key, callOf(stop, b.trip, b, season, scene.zone, stop.name)); }
      return calls.get(key);
    }
    const COME = 6500, STAND = 7000, GO = 6000;
    const small = stop.line.kind === 'mountain', size = small ? SIZE.small : SIZE.big, X0 = small ? POLE - 160 : POLE - 285;
    const sign = stop.line.kind === 'city' ? `${stop.line.city.town}循環` : stop.line.terminus;

    function people(ms, near) {
      const out = [];
      for (const b of near) {
        const c = call(b), t = ms - b.at;
        c.on.forEach((p, i) => {
          const spot = POLE + 54 + i * 45, start = -p.early * MIN, from = p.side < 0 ? -60 : W + 60, need = Math.abs(spot - from) / 0.075;
          if (t < start || t > 2200) return;
          const walked = Math.min(1, (t - start) / need), x = from + (spot - from) * walked;
          out.push({ who: p, x, step: walked < 1 ? (t - start) * 0.0085 : 0, dir: walked < 1 ? -p.side : t > -14000 ? -1 : p.look });
        });
        c.off.forEach((p, i) => {
          if (t < 3000) return;
          const spot = X0 + size.w * 0.42 + i * 34, wait = COME * 0 + STAND + 900 + i * 700, d = Math.max(0, t - wait) * 0.075, x = spot + p.side * d;
          if (x < -70 || x > W + 70) return;
          out.push({ who: p, x, step: d ? d * 0.113 : 0, dir: p.side });
        });
      }
      return out;
    }

    // ---- a car now and then: the same ones for everybody who looks at that minute ----
    const busy = () => (scene.zone === 'town' ? 0.62 : scene.zone === 'suburb' ? 0.36 : scene.zone === 'field' ? 0.2 : 0.09);
    function traffic(ms, here) {
      const list = [], slot = 9000, k0 = Math.floor(ms / slot), hour = calendar.date(ms).getUTCHours(), quiet = hour < 5 ? 0.12 : hour < 7 || hour > 21 ? 0.45 : 1;
      for (let k = k0 - 1; k <= k0; k++) {
        const r = mulberry32(k + stop.number * 7), dir = r() < 0.5 ? 1 : -1; if (r() > busy() * quiet) continue;
        const speed = 0.19 + r() * 0.06, t = ms - k * slot - r() * 3000, x = dir > 0 ? -260 + t * speed : W + 30 - t * speed; if (t < 0 || x < -270 || x > W + 40) continue;
        // Nobody drives into the back of a bus.
        if (dir > 0 && (here || timetable.around(ms).some((b) => Math.abs(b.at - ms) < 22000))) continue;
        list.push({ dir, x, y: dir > 0 ? 772 : 850, kind: r() < 0.3 ? 'kei' : r() < 0.4 ? 'van' : 'car', col: ['#d9dbd8', '#b9bfc4', '#33383d', '#8d2f2a', '#3b5470', '#e6e0cf', '#5f6f5a'][Math.floor(r() * 7)], seed: k });
      }
      return list;
    }
    function car(c, q) {
      const w = q.kind === 'kei' ? 188 : q.kind === 'van' ? 262 : 246, h = q.kind === 'van' ? 118 : q.kind === 'kei' ? 104 : 82; c.save(); c.translate(q.dir > 0 ? q.x : q.x + w, q.y); c.scale(q.dir, 1);
      c.fillStyle = 'rgba(16,20,30,0.34)'; c.beginPath(); c.ellipse(w / 2, 1, w * 0.52, 8, 0, 0, 7); c.fill(); const glass = '#4a5c66', roof = q.kind === 'car' ? [0.2, 0.32, 0.66, 0.84] : q.kind === 'van' ? [0.02, 0.05, 0.76, 0.93] : [0.04, 0.12, 0.7, 0.88];
      c.fillStyle = q.col; c.beginPath(); c.moveTo(w * roof[0], -h * 0.52); c.lineTo(w * roof[1], -h); c.lineTo(w * roof[2], -h); c.lineTo(w * roof[3], -h * 0.52); c.closePath(); c.fill(); c.beginPath(); c.roundRect(0, -h * 0.56, w, h * 0.44, [q.kind === 'car' ? 14 : 8, 18, 8, 8]); c.fill();
      c.fillStyle = glass; c.beginPath(); c.moveTo(w * (roof[0] + 0.045), -h * 0.55); c.lineTo(w * (roof[1] + 0.015), -h * 0.93); c.lineTo(w * (roof[2] - 0.01), -h * 0.93); c.lineTo(w * (roof[3] - 0.045), -h * 0.55); c.closePath(); c.fill(); c.fillStyle = q.col; c.fillRect(w * 0.47, -h, 6, h * 0.5);
      c.fillStyle = '#26282b'; c.beginPath(); c.arc(w * 0.59, -h * 0.66, 8, 0, 7); c.fill(); c.fillRect(w * 0.59 - 11, -h * 0.6, 22, h * 0.08); c.fillStyle = 'rgba(20,24,34,0.2)'; c.fillRect(0, -h * 0.26, w, h * 0.12); c.strokeStyle = 'rgba(20,24,34,0.35)'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(w * 0.47, -h * 0.54); c.lineTo(w * 0.47, -h * 0.16); c.stroke();
      for (const p of [0.2, 0.8]) { c.fillStyle = '#1b1d1f'; c.beginPath(); c.arc(w * p, -15, 17, 0, 7); c.fill(); c.fillStyle = '#a9aeb0'; c.beginPath(); c.arc(w * p, -15, 8.5, 0, 7); c.fill(); } c.fillStyle = '#f7efcf'; c.fillRect(w - 9, -h * 0.46, 9, 9); c.fillStyle = '#c5372b'; c.fillRect(0, -h * 0.48, 7, 11); c.restore(); q.w = w; q.h = h;
    }
    function beams(q) {
      const front = q.dir > 0 ? q.x + q.w : q.x, back = q.dir > 0 ? q.x : q.x + q.w, y = q.y - q.h * 0.42; ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = smooth(0.25, 0.8, tone.night);
      const spot = (x, r, col, a) => { const g = ctx.createRadialGradient(x, y, 1, x, y, r); g.addColorStop(0, `rgba(${col},${a})`); g.addColorStop(0.25, `rgba(${col},${a * 0.4})`); g.addColorStop(1, `rgba(${col},0)`); ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2); }; spot(front, 52, '255,244,210', 1); spot(back, 34, '255,60,40', 0.8);
      ctx.translate(front + q.dir * 130, q.y + 2); ctx.scale(1, 0.18); const g = ctx.createRadialGradient(-q.dir * 90, 0, 6, 0, 0, 210); g.addColorStop(0, 'rgba(255,240,196,0.55)'); g.addColorStop(1, 'rgba(255,240,196,0)'); ctx.fillStyle = g; ctx.fillRect(-220, -220, 440, 440); ctx.restore();
    }

    const moving = sheet(SCALE), BAND = [440, 420];
    let drawn = '';
    /** Paints the street at a moment. `racing`: the sun is flying; `veil`: how far the picture is covered. Says whether anything moves. */
    function frame(ms, racing = false, veil = 0) {
      light(ms, racing);
      // Where only a bus and people move, only their strip of the picture is painted again.
      const key = `${litAt}|${season}`, strip = !racing && drawn === key && !scene.smoke && !(scene.snowy && tone.grey > 0.3); drawn = racing ? '' : key;
      ctx.save(); if (strip) { ctx.beginPath(); ctx.rect(0, BAND[0], W, BAND[1] + 40); ctx.clip(); }
      ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
      ctx.drawImage(paint.under.el, 0, 0, W, SCENE);
      if (scene.smoke) puffs(ms);
      const near = timetable.around(ms), folk = people(ms, near), m = moving.c;
      let here = null;
      for (const b of near) { const t = ms - b.at; if (t > -COME && t < STAND + GO) here = { b, t }; }
      const cars = traffic(ms, here);
      if (folk.length || here || cars.length) {
        m.clearRect(0, BAND[0], W, BAND[1]);
        if (tone.direct > 0.05 && tone.ky > 0.05) for (const p of folk) { m.save(); m.globalAlpha = 0.3 * tone.direct; m.transform(1, 0, -tone.kx, -tone.ky, tone.kx * FEET, FEET * (1 + tone.ky)); m.fillStyle = '#141a2c'; m.beginPath(); m.ellipse(p.x, FEET - 66, 15, 66, 0, 0, 7); m.fill(); m.restore(); }
        folk.sort((a, b) => a.x - b.x).forEach((p) => person(m, p.who, p.x, FEET + 1, p.step, p.dir, greet ? greet(p) : 0));
        for (const c of cars) if (c.dir > 0) car(m, c);
        let x = 0;
        if (here) {
          const { b, t } = here, c = call(b), rest = Array.from({ length: c.riders }, (_, i) => c.off[i] ?? { kind: ['work', 'granny', 'student', 'parent', 'music'][(b.trip + i * 3) % 5], seed: stop.line.seed + b.trip * 91 + i * 17 });
          if (t < 0) { const q = 1 + t / COME; x = X0 - (X0 + size.w + 70) * (1 - q) * (1 - q); } else if (t < STAND) x = X0; else { const q = (t - STAND) / GO; x = X0 + (W - X0 + 90) * q * q; }
          const inside = rest.filter((p) => !(c.off.includes(p) && t > 2400)); if (t > 2600) c.on.forEach((p, i) => { if (t > 2600 + i * 420) inside.push(p); });
          // At the end of the line everybody gets off, and only then the sign changes.
          if (stop.last && t > 2400) inside.length = 0;
          bus(m, stop, x, 768, { riders: inside, driver: c.driver, night: tone.night, sign: stop.last && t > 2400 ? '回送' : sign, turn: x / 30, wave: t > STAND - 1800 ? t / 130 : 0 });
        }
        for (const c of cars) if (c.dir < 0) car(m, c);
        paint.lay(moving, ctx, ...BAND);
        if (cars.length && tone.night > 0.25) for (const c of cars) beams(c);
        if (here && tone.night > 0.25) {
          const a = smooth(0.25, 0.8, tone.night), top = 768 - size.h + 40, wh = size.h - 150, n = small ? 5 : 7, right = size.w - 74, gw = (right - 22) / n;
          ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = a * 0.62; ctx.fillStyle = '#c9a565'; for (let i = 0; i < n; i++) ctx.fillRect(x + 24 + i * gw, top, gw - 12, wh); ctx.fillRect(x + right + 11, top, 48, wh); ctx.globalAlpha = a; ctx.fillStyle = '#8a4e10'; ctx.fillRect(x + (small ? 118 : 196), 768 - size.h + 8, 250, 28);
          const beam = x + size.w; ctx.save(); ctx.translate(beam + 150, 772); ctx.scale(1, 0.2); const q = ctx.createRadialGradient(-110, 0, 6, 20, 0, 290); q.addColorStop(0, 'rgba(255,240,196,0.8)'); q.addColorStop(0.5, 'rgba(255,240,196,0.26)'); q.addColorStop(1, 'rgba(255,240,196,0)'); ctx.fillStyle = q; ctx.fillRect(-300, -300, 640, 600); ctx.restore(); const h = ctx.createRadialGradient(beam - 4, 712, 1, beam - 4, 712, 60); h.addColorStop(0, 'rgba(255,246,214,1)'); h.addColorStop(0.2, 'rgba(255,240,196,0.4)'); h.addColorStop(1, 'rgba(255,240,196,0)'); ctx.fillStyle = h; ctx.fillRect(beam - 64, 652, 120, 120);
          const f = ctx.createRadialGradient(x + 2, 708, 1, x + 2, 708, 46); f.addColorStop(0, 'rgba(255,60,40,0.9)'); f.addColorStop(1, 'rgba(255,60,40,0)'); ctx.fillStyle = f; ctx.fillRect(x - 46, 660, 94, 96); ctx.restore();
        }
      }
      if (scene.snowy && tone.grey > 0.3) flakes(ms);
      ctx.drawImage(paint.over.el, 0, 0, W, SCENE);
      if (veil) { ctx.globalAlpha = veil; ctx.fillStyle = mix('#dfe6e8', '#1b2747', tone.night); ctx.fillRect(0, 0, W, SCENE); ctx.globalAlpha = 1; }
      ctx.restore(); out.fresh = !strip;
      return !!here || cars.length > 0 || folk.some((p) => p.step);
    }

    function puffs(ms) {
      const { at: [x, y], wide } = scene.smoke, t = ms / 1000;
      for (let i = 0; i < 9; i++) { const q = ((t * 0.09 + i / 9) % 1 + 1) % 1; ctx.globalAlpha = (1 - q) * (wide ? 0.42 : 0.3) * smooth(0, 0.12, q); ctx.fillStyle = mix('#f4f4f0', '#3a4468', tone.night * 0.8); ctx.beginPath(); ctx.arc(x + q * 74 + Math.sin(i * 2.1 + q * 4) * 11, y - q * 150, (wide ? 15 : 8) + q * 34, 0, 7); ctx.fill(); }
      ctx.globalAlpha = 1;
    }
    function flakes(ms) {
      const r = mulberry32(5), t = ms / 1000; ctx.fillStyle = mix('#ffffff', '#aab4d6', tone.night * 0.6);
      for (let i = 0; i < 90; i++) { const s = 0.5 + r() * 0.8, x = (r() * W + Math.sin(t * 0.6 + i) * 18 + t * 9 * s) % W, y = (r() * SCENE + t * 62 * s) % SCENE; ctx.globalAlpha = 0.85; ctx.beginPath(); ctx.arc(x, y, 1.4 + s * 1.9, 0, 7); ctx.fill(); } ctx.globalAlpha = 1;
    }

    Object.defineProperties(out, { tone: { get: () => tone }, scene: { get: () => scene }, season: { get: () => season } });
    return out;
  }

  globalThis.TEIRYUJO_STREET = { street };
})();
