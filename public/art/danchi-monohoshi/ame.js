// A day of rain or snow, at five in the afternoon: life has moved behind the glass.
// Nothing here touches the thirty courses of life (`world` in index.html) or a fine day. Who is at home, what dries on the line
// across the room, whose umbrella stands on the balcony: all of it follows from who lives there and how old they are that day.
// What is left to chance has two streams of its own: `ways` (the habits of a home, the same every wet day) and `luck` (this day).
(() => {
  'use strict';
  const mul = (hex, [r, g, b]) => { const v = parseInt(hex.slice(1), 16); return `rgb(${Math.round((v >> 16) * r)},${Math.round(((v >> 8) & 255) * g)},${Math.round((v & 255) * b)})`; };
  const YELLOW = '#f2c230', M = 51; // pixels of one metre on the front of the building

  /** Small pictures used many times over, made once: the folds of a curtain with a lamp behind it, and the glow of a window. */
  const made = {};
  const once = (name, w, h, draw) => { if (!made[name]) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')); made[name] = c; } return made[name]; };
  const folds = () => once('folds', 42, 2, (c) => { for (let k = 0; k < 42; k += 7) { const f = c.createLinearGradient(k, 0, k + 7, 0); f.addColorStop(0, 'rgba(60,34,22,.36)'); f.addColorStop(0.5, 'rgba(255,240,206,.2)'); f.addColorStop(1, 'rgba(60,34,22,.1)'); c.fillStyle = f; c.fillRect(k, 0, 7, 2); } });
  const glow = (col) => once(col, 104, 104, (c) => { const s = c.createRadialGradient(52, 52, 12, 52, 52, 52); s.addColorStop(0, `rgba(${col},1)`); s.addColorStop(1, `rgba(${col},0)`); c.fillStyle = s; c.fillRect(0, 0, 104, 104); });

  const lamp = (screen) => once(screen ? 'screen' : 'lamp', 110, 110, (c) => { const g = c.createRadialGradient(55, 55, 0, 55, 55, 55); g.addColorStop(0, screen ? 'rgba(214,232,255,.55)' : 'rgba(255,252,232,.9)'); g.addColorStop(0.4, screen ? 'rgba(170,200,240,.2)' : 'rgba(255,240,196,.34)'); g.addColorStop(1, 'rgba(255,240,196,0)'); c.fillStyle = g; c.fillRect(0, 0, 110, 110); });

  window.AME = (K) => {
    const { DAY, MONTH, DATE, WEEKDAY, holiday, snow, KEY, mulberry32, units, tenantOn, itemsFor, drawItem, area, slab, stripe, wash, pen, tint, box } = K;
    const { W, H, UW, FH, GROUND } = box, Y = 365;
    // the first days of January and the middle of August: some go home to their parents, and some are the parents
    const homecoming = (MONTH === 1 && DATE <= 3) || (MONTH === 12 && DATE >= 30) || (MONTH === 8 && DATE >= 13 && DATE <= 16);
    // how dark it is at five
    const dark = [0.9, 0.78, 0.56, 0.42, 0.32, 0.27, 0.28, 0.36, 0.5, 0.7, 0.86, 0.94][MONTH - 1];
    // the outings of the school and of the nursery: the second Friday of May, the third Wednesday of October, the last Saturday of September
    const nth = (month, weekday, n) => { const y = K.year, first = new Date(Date.UTC(y, month - 1, 1)).getUTCDay(); return 1 + ((weekday - first + 7) % 7) + (n - 1) * 7; };
    const outing = [[5, nth(5, 5, 2)], [10, nth(10, 3, 3)], [9, nth(9, 6, 4)]].some(([m, d]) => m === MONTH && d - DATE >= 1 && d - DATE <= 3);

    // ---- who is at home at five ----
    const homes = units.map((_, u) => {
      const ten = tenantOn(u, DAY); if (!ten) return null;
      const luck = mulberry32(DAY * 337 + u * 1913 + 41), ways = mulberry32(u * 7717 + ten.start * 31 + 3);
      const own = { side: ways() < 0.5 ? -1 : 1, lamp: ways(), table: ways() < 0.42, lace: ways() < 0.2, shelf: ways(), spot: ways(), tall: ways() };
      const all = ten.people.map((p, i) => ({ p, i, age: (DAY - p.born) / Y, here: DAY >= p.born && DAY < p.until, chance: luck() }));
      const live = all.filter((q) => q.here); if (!live.length) return null;
      const grown = live.filter((q) => q.age >= 18), away = homecoming && ten.kind !== 'old' && luck() < 0.45, trip = holiday && luck() < 0.24;
      const minder = grown.some((q) => q.age >= 64 || !q.p.worker);
      for (const q of live) q.home = away || (trip && ten.kind !== 'old') ? false : q.age < 6 ? holiday || homecoming || minder : q.age < 13 ? true : q.age < 18 ? holiday || q.chance < 0.55 : q.age >= 64 ? q.chance < 0.95 : holiday || homecoming ? q.chance < 0.85 : q.p.worker ? q.chance < 0.16 : q.chance < 0.9;
      // a small child is not left alone
      if (!live.some((q) => q.home && q.age >= 10)) for (const q of live) if (q.age < 7) q.home = false;
      const home = live.filter((q) => q.home), lit = home.length > 0, kids = live.filter((q) => q.age < 13);
      const guests = homecoming && ten.kind === 'old' && lit && own.tall < 0.62;
      const last = ten.people.filter((p) => p.until <= DAY).reduce((a, p) => Math.max(a, p.until), 0); // when the last child left
      return { u, ten, own, luck, live, home, lit, kids, guests, left: ten.kind !== 'old' && last && !kids.length && !live.some((q) => q.age < 18) && DAY - last < 4 * Y, forgot: !lit && !away && luck() < (snow ? 0.4 : ten.kind === 'young' ? 0.62 : 0.3) + ten.lazy };
    });

    // ---- people seen against the light ----
    const DARK = [0.27, 0.2, 0.2], CLOTH = [0.6, 0.44, 0.36];
    function figure(x, floor, q, sit = false, faint = 0) {
      const { age, p } = q, tall = (age < 18 ? 0.78 + 0.053 * age : age >= 68 ? 1.55 : 1.6 + (Math.abs(p.born) % 5) * 0.035) * M, s = Math.min(1, 0.45 + tall / M / 2.9);
      const top = floor - tall * (sit ? 0.79 : 1), r = age < 13 ? 6.1 : 6.6, cy = top + r, look = Math.abs(p.born) % 4, c = pen(), hair = '#2c1b1a', grey = age >= 68 ? '#4a3a38' : hair;
      const body = (k) => { k.moveTo(x - 3, cy + r * 0.8); k.quadraticCurveTo(x - 11 * s, cy + r + 2, x - 12.5 * s, cy + r + 11); k.lineTo(x - 13.5 * s, floor); k.lineTo(x + 13.5 * s, floor); k.lineTo(x + 12.5 * s, cy + r + 11); k.quadraticCurveTo(x + 11 * s, cy + r + 2, x + 3, cy + r * 0.8); k.closePath(); };
      c.save(); c.globalAlpha = 1 - faint;
      if (look === 3) area(hair, (k) => k.ellipse(x, cy + r * 0.9, r * 1.02, r * 1.5, 0, 0, 7), 0);
      area(mul(p.colors[0], [0.34, 0.24, 0.23]), body, 0);
      area('#3a2421', (k) => k.ellipse(x, cy, r * 0.9, r * 1.04, 0, 0, 7), 0);
      area(grey, (k) => { k.arc(x, cy - 0.6, r * 1.06, Math.PI * 0.94, Math.PI * 0.06); k.quadraticCurveTo(x, cy - r * 0.5, x - r, cy); k.closePath(); }, 0);
      if (look === 1) area(hair, (k) => { k.rect(x - r * 1.08, cy - 1, r * 0.5, r * 1.1); k.rect(x + r * 0.58, cy - 1, r * 0.5, r * 1.1); }, 0);
      if (look === 2) area(grey, (k) => k.arc(x, cy - r * 1.15, r * 0.46, 0, 7), 0);
      c.restore(); return { top, cy, r, floor };
    }

    /** The room itself, drawn behind everything that stands outside. */
    function room(h, gx, gy, gw, gh) {
      const c = pen(), { own, ten, home } = h, floor = gy + 117, side = own.side, alone = ten.kind === 'young';
      const screen = alone && own.lamp < 0.62, [hi, lo, warm] = screen ? ['#7f9cc4', '#3d5480', false] : own.lamp < 0.55 ? ['#ffe0a0', '#eaa254', true] : own.lamp < 0.82 ? ['#fff0c8', '#e6bd7c', true] : ['#f3f5e2', '#c2cfb4', false];
      const table = !alone && (own.table || ten.kind === 'old'), lx = gx + gw * (0.5 - side * 0.17), cw = gw * (0.1 + 0.09 * own.spot);
      c.save(); c.beginPath(); c.rect(gx, gy, gw, gh); c.clip();
      wash(gx, gy, gw, gh, [0, hi], [1, lo]);
      const lr = gw * 0.75; c.drawImage(lamp(screen), lx - lr, gy + 16 - lr, lr * 2, lr * 2);
      // what stands against the far wall
      const far = 'rgba(96,52,30,.3)', wx = gx + gw * (0.5 + side * 0.24);
      if (own.shelf < 0.4) { slab(wx - 17, gy + 26, 34, 90, far, 0); for (let k = 0; k < 3; k++) stripe(wx - 17, gy + 42 + k * 15, wx + 17, gy + 42 + k * 15, 'rgba(255,226,170,.55)', 1.6); } else if (own.shelf < 0.7) { slab(wx - 12, gy + 20, 24, 96, far, 0); } else { slab(wx - 14, gy + 24, 28, 19, far, 0); slab(wx - 11.5, gy + 26.5, 23, 14, 'rgba(255,236,196,.5)', 0); }
      // the lamp
      if (!screen) { if (table || own.tall < 0.5) { stripe(lx, gy, lx, gy + 10, '#5a382a', 1.4); area(own.lamp < 0.55 ? '#fff6dc' : '#fffdf2', (k) => { k.moveTo(lx - 5, gy + 9); k.lineTo(lx + 5, gy + 9); k.lineTo(lx + 14, gy + 19); k.lineTo(lx - 14, gy + 19); k.closePath(); }, 1.1); } else area('#fffef4', (k) => k.ellipse(lx, gy + 5, 17, 4.4, 0, 0, 7), 1); }
      // December and the first week of July, where there is a child
      if (h.kids.some((q) => q.age > 1.5) && MONTH === 12 && DATE >= 8 && DATE <= 25 && own.spot < 0.8) { const tx = gx + gw * (0.5 + side * 0.3); area('#2c4a34', (k) => { k.moveTo(tx, gy + 27); k.lineTo(tx + 9, gy + 45); k.lineTo(tx + 5, gy + 45); k.lineTo(tx + 14, gy + 62); k.lineTo(tx + 8, gy + 62); k.lineTo(tx + 18, gy + 84); k.lineTo(tx - 18, gy + 84); k.lineTo(tx - 8, gy + 62); k.lineTo(tx - 14, gy + 62); k.lineTo(tx - 5, gy + 45); k.lineTo(tx - 9, gy + 45); k.closePath(); }, 0); area('#ffe500', (k) => k.arc(tx, gy + 26, 3.2, 0, 7), 0); [[-3, 38], [4, 44], [-7, 52], [2, 55], [9, 59], [-10, 66], [-1, 67], [7, 70]].forEach(([a, b], i) => area(['#ff6a4a', '#ffd84a', '#6ac8ff', '#ff9ad0'][i % 4], (k) => k.arc(tx + a, gy + b, 1.9, 0, 7), 0)); }
      if (h.kids.some((q) => q.age > 2) && MONTH === 7 && DATE <= 7) { const tx = gx + gw * (0.5 + side * 0.34); stripe(tx, gy + 100, tx - side * 6, gy + 12, '#3f6a3a', 2); stripe(tx - side * 6, gy + 12, tx - side * 22, gy + 20, '#3f6a3a', 1.4); ['#e8604a', '#f2c230', '#5aa0d0', '#f3a0b8', '#7ab860'].forEach((col, i) => slab(tx - side * (3 + i * 4.4) - 2, gy + 17 + ((i * 13) % 22), 4.6, 13, col, 0)); }

      // everybody has a place of their own; when it stays empty, it stays empty
      const c13 = home.filter((q) => q.age >= 2 && q.age < 13), baby = home.find((q) => q.age < 2), adults = home.filter((q) => q.age >= 13);
      const seat = (i) => lx + [-23, 23, 0, 40, -40][i % 5];
      if (table) {
        if (ten.kind === 'old') for (const i of [0, 1]) slab(seat(i) - 9 + (i ? 2 : -2), floor - 53, 18, 60, 'rgba(74,42,28,.5)', 0); // two chairs
        for (const q of adults) if (q.age >= 64 || q.chance > 0.2 || holiday) figure(seat(q.i), floor, q, true);
        stripe(lx - 5, gy + 62, lx - 3, gy + 54, 'rgba(255,255,255,.55)', 1.6); stripe(lx - 3, gy + 54, lx - 6, gy + 47, 'rgba(255,255,255,.35)', 1.4);
      } else if (alone) { const q = home[0]; if (screen) { const sx = lx - side * 26; slab(sx - 15, gy + 46, 30, 20, '#e6f3ff', 1.6); figure(lx + side * 6, floor, q, true); } else figure(lx + side * 4, floor, q, q.chance > 0.5); }
      else adults.slice(0, 2).forEach((q, k) => { const f = figure(lx + (k ? 21 : -7) * side, floor + 3, q, false, 0.12); if (baby && k === 0) { area('#3a2421', (e) => e.arc(lx + (-7 - 9) * side, f.cy + 13, 4.6, 0, 7), 0); area(mul('#f4d9de', CLOTH), (e) => e.ellipse(lx + (-7 - 5) * side, f.cy + 21, 6, 8, 0.5 * side, 0, 7), 0); } });
      if (h.guests) { const kin = (born, col) => ({ age: (DAY - born) / Y, p: { born, colors: [col] } }); figure(seat(2) + 3, floor + 4, kin(ten.start - 9000, '#6b7d8f'), false, 0.1); for (const [dx, a, col] of [[50, 6.2, '#e2a33a'], [66, 9.1, '#6fa8c8']]) figure(lx + side * dx, floor - 4, kin(DAY - a * Y, col)); }

      // the washing, on a line from wall to wall
      const dries = !h.forgot && home.some((q) => q.age >= 13) && (baby || h.luck() < 0.94 - ten.lazy);
      if (dries) {
        const all = itemsFor(h.u, ten), small = all.filter((it) => it.kind === 'small').map((it) => it.color), big = all.filter((it) => it.kind !== 'small' && it.kind !== 'sheet');
        for (let i = big.length - 1; i > 0; i--) { const j = Math.floor(h.luck() * (i + 1)); [big[i], big[j]] = [big[j], big[i]]; }
        if (small.length) big.splice(1, 0, { kind: 'pinch', w: Math.min(50, 20 + small.length * 8), smalls: small.slice(0, 5) });
        const k = 0.86, from = side > 0 ? gx + gw * 0.47 : gx + cw * 0.7, to = side > 0 ? gx + gw - cw * 0.7 : gx + gw * 0.53, ly = gy + 21;
        stripe(gx, ly - 4, gx + gw, ly - 4, 'rgba(70,40,30,.75)', 1.3);
        let x = from; tint((col) => mul(col[0] === '#' ? col : '#b9bdc3', screen ? [0.34, 0.4, 0.52] : CLOTH));
        for (const it of big) { const w = it.w * k; if (x + w > to + 6) continue; c.save(); c.translate(x + w / 2 + 1, ly); c.scale(k, k); drawItem(it, 0, 0); c.restore(); x += w + 5; }
        tint(null);
      }
      // curtains, with the light behind them
      for (const px of [gx, gx + gw - cw]) { c.fillStyle = ten.curtain; c.fillRect(px, gy, cw, gh); c.drawImage(folds(), 0, 0, cw, 2, px, gy, cw, gh); c.fillStyle = screen ? 'rgba(60,84,128,.5)' : warm ? 'rgba(240,166,84,.36)' : 'rgba(180,196,150,.3)'; c.fillRect(px, gy, cw, gh); }
      if (own.lace && !c13.length) { c.fillStyle = 'rgba(255,240,212,.3)'; c.fillRect(gx + cw, gy, gw - 2 * cw, gh); for (let k = 0; k < gw - 2 * cw; k += 6) { c.fillStyle = k % 12 ? 'rgba(255,248,230,.16)' : 'rgba(120,74,44,.09)'; c.fillRect(gx + cw + k, gy, 3, gh); } }
      // children stand with their noses to the glass
      c13.slice(0, 3).forEach((q, k) => { if (q.age < 2.4 || q.chance < 0.22) return; const x = gx + gw * (0.5 - side * 0.2) + side * (k * 23 - 5), f = figure(x, floor - 7 - (q.age < 5 ? 9 : 0), q); for (const s of [-1, 1]) { stripe(x + s * 7.5, f.cy + 13, x + s * 9.4, f.cy + 5, '#33201d', 3.4); area('#3a2421', (e) => e.arc(x + s * 9.4, f.cy + 3.6, 2.2, 0, 7), 0); } });
      c.restore();
    }

    // ---- on the balcony ----
    function umbrella(x, y, r, col) {
      const c = pen(), clear = col === 'clear', dome = (k) => { k.moveTo(x - r, y); k.bezierCurveTo(x - r * 0.94, y - r * 0.98, x + r * 0.94, y - r * 0.98, x + r, y); for (let i = 3; i >= 0; i--) { const a = x - r + (i * r) / 2; k.quadraticCurveTo(a + r * 0.25, y - r * 0.13, a, y); } k.closePath(); };
      stripe(x, y - r * 0.72, x, y - r * 0.92, KEY, 2.2);
      area(clear ? 'rgba(226,238,242,.62)' : col, dome, 1.5);
      c.strokeStyle = clear ? 'rgba(255,255,255,.9)' : 'rgba(24,18,30,.4)'; c.lineWidth = 1; c.beginPath(); for (const k of [-0.5, 0, 0.5]) { c.moveTo(x, y - r * 0.73); c.quadraticCurveTo(x + r * k * 0.9, y - r * 0.6, x + r * k, y); } c.stroke();
      c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(x - r * 0.74, y - r * 0.3); c.quadraticCurveTo(x - r * 0.55, y - r * 0.58, x - r * 0.2, y - r * 0.66); c.stroke();
    }
    const own = (q) => (q.age < 9.5 ? YELLOW : q.age < 13 ? q.p.colors[2] : (Math.abs(q.p.born) % 3 === 0 ? 'clear' : q.p.colors[1]));
    function balcony(h, x, y) {
      const { home, luck, own: o } = h, py = y + FH - 50, side = o.side;
      // whoever has come home through it has put the umbrella out to dry
      const back = home.filter((q) => (q.age >= 6 && q.age < 18 && !holiday ? true : q.age >= 3 && q.chance > 0.52)).slice(0, 3); if (h.guests) back.push({ age: 6, chance: 0, p: { born: 3, colors: [YELLOW, YELLOW, YELLOW] } }, { age: 40, p: { born: 4, colors: ['#8a3b2e', '#8a3b2e', '#8a3b2e'] } });
      let ux = side > 0 ? x + UW - 30 : x + 30; back.forEach((q) => { const r = q.age < 9.5 ? 17 : 24; umbrella(ux, py - 3, r, own(q)); ux -= side * (q.age < 9.5 ? 34 : 42); });
      // a small raincoat
      const wee = home.find((q) => q.age >= 2.5 && q.age < 7.5); if (wee && luck() < 0.7) { const cx = side > 0 ? x + 34 : x + UW - 34, top = y + 28; K.hanger(cx, top, 22); area(wee.age < 5 ? YELLOW : wee.p.colors[1], (c) => { c.moveTo(cx - 5, top + 3); c.quadraticCurveTo(cx, top - 3, cx + 5, top + 3); c.lineTo(cx + 13, top + 10); c.lineTo(cx + 17, top + 25); c.lineTo(cx + 11, top + 27); c.lineTo(cx + 14, top + 40); c.lineTo(cx - 14, top + 40); c.lineTo(cx - 11, top + 27); c.lineTo(cx - 17, top + 25); c.lineTo(cx - 13, top + 10); c.closePath(); }, 1.3); stripe(cx, top + 7, cx, top + 39, 'rgba(255,255,255,.6)', 1.2); for (const d of [-9, 1, 10]) stripe(cx + d, top + 43, cx + d, top + 46, 'rgba(226,240,248,.9)', 1.3); }
      // てるてる坊主: one for every child who is waiting for something
      const hope = h.kids.filter((q) => q.age >= 3.2 && q.age < 12.5); if (!snow && hope.length && home.length && (outing || (WEEKDAY === 5 && luck() < 0.4))) hope.slice(0, 3).forEach((q, k) => { const cx = x + UW / 2 + (k - (Math.min(3, hope.length) - 1) / 2) * 17, b = y + 24 + (k % 2) * 4, c = pen(); stripe(cx, y + 2, cx, b - 6, KEY, 1); area('#fbfaf4', (e) => { e.moveTo(cx - 3, b + 4); e.quadraticCurveTo(cx - 9, b + 14, cx - 10, b + 21); e.quadraticCurveTo(cx - 5, b + 18, cx - 2, b + 22); e.quadraticCurveTo(cx + 3, b + 18, cx + 10, b + 21); e.quadraticCurveTo(cx + 9, b + 13, cx + 3, b + 4); e.closePath(); }, 1.2); area('#ffffff', (e) => e.arc(cx, b, 7, 0, 7), 1.2); slab(cx - 4.5, b + 5, 9, 2.6, q.p.colors[0], 0); area(KEY, (e) => { e.arc(cx - 2.5, b - 0.5, 1, 0, 7); e.moveTo(cx + 3.5, b - 0.5); e.arc(cx + 2.5, b - 0.5, 1, 0, 7); }, 0); c.strokeStyle = KEY; c.lineWidth = 0.9; c.beginPath(); c.arc(cx, b + 1.4, 2.2, 0.3, 2.84); c.stroke(); });
    }
    /** On top of the rail. */
    function rail(h, x, py) {
      const { home, luck, own: o } = h, side = o.side, at = side > 0 ? x + 20 : x + UW - 20;
      if (!snow) { // boots, upside down
        home.filter((q) => q.age >= 2 && q.age < 9.5).slice(0, 2).forEach((q, k) => { if (q.chance < 0.3) return; const s = 0.56 + q.age * 0.035, bx = at + side * k * 30; for (const d of [0, 15 * s]) { const cx = bx + d * side, b = py - 5; area(q.p.colors[k ? 1 : 0], (c) => { c.moveTo(cx - 3.6 * s * side, b); c.lineTo(cx - 4.4 * s * side, b - 17 * s); c.quadraticCurveTo(cx - 4 * s * side, b - 20 * s, cx, b - 20 * s); c.lineTo(cx + 6 * s * side, b - 20 * s); c.quadraticCurveTo(cx + 10.5 * s * side, b - 19 * s, cx + 9.5 * s * side, b - 14.5 * s); c.quadraticCurveTo(cx + 6 * s * side, b - 12.5 * s, cx + 4 * s * side, b - 11.5 * s); c.lineTo(cx + 3.6 * s * side, b); c.closePath(); }, 1.1); stripe(cx - 4 * s * side, b - 20.4 * s, cx + 8.6 * s * side, b - 20.4 * s, '#f3ead2', 2.2); stripe(cx - 3.6 * s, b - 2.4, cx + 3.6 * s, b - 2.4, 'rgba(255,255,255,.7)', 1.4); } });
        return;
      }
      const man = (cx, s, col) => { const b = py - 9; area('#ffffff', (c) => c.arc(cx, b - 8 * s, 9.4 * s, 0, 7), 1.3); area('#ffffff', (c) => c.arc(cx, b - 21 * s, 6.8 * s, 0, 7), 1.3); area(col, (c) => { c.moveTo(cx - 6 * s, b - 25.5 * s); c.lineTo(cx - 4.4 * s, b - 34 * s); c.lineTo(cx + 4.4 * s, b - 34 * s); c.lineTo(cx + 6 * s, b - 25.5 * s); c.closePath(); }, 1.2); area(KEY, (c) => { c.arc(cx - 2.4 * s, b - 21.5 * s, 1.1, 0, 7); c.moveTo(cx + 3.4 * s, b - 21.5 * s); c.arc(cx + 2.4 * s, b - 21.5 * s, 1.1, 0, 7); }, 0); stripe(cx, b - 19.5 * s, cx + 4 * s, b - 18.6 * s, '#e8862e', 2); };
      const makers = home.filter((q) => q.age >= 2.5 && q.age < 13); let k = 0;
      for (const q of makers.slice(0, 3)) man(at + side * k++ * 27, 0.66 + q.age * 0.035, q.p.colors[0]);
      if (h.guests) man(at + side * k++ * 27, 0.95, '#6fa8c8');
      if (!makers.length && home.length && h.left && luck() < 0.6) man(at, 0.8, '#d9d2c3'); // nobody asked for it this year
      if (h.ten.kind === 'old' && !h.guests && home.length && luck() < 0.55) { const b = py - 8; area('#ffffff', (c) => { c.moveTo(at - 13, b); c.bezierCurveTo(at - 13, b - 15, at + 11, b - 15, at + 13, b); c.closePath(); }, 1.3); for (const d of [-5, -1]) area('#4a7a40', (c) => c.ellipse(at + d, b - 13, 2, 5.4, -0.7, 0, 7), 0.9); area('#d2442f', (c) => c.arc(at - 9, b - 5, 1.4, 0, 7), 0); } // a rabbit, with leaves for ears
    }

    // ---- down on the path ----
    function walker(x, y, q, dir, child = null) {
      const c = pen(), age = q.age, tall = (age < 18 ? 0.78 + 0.053 * age : 1.63) * M, s = tall / (1.63 * M), top = y - tall, coat = q.p.colors[0];
      c.fillStyle = 'rgba(20,24,34,.3)'; c.beginPath(); c.ellipse(x, y + 1, 20 * s, 3.6, 0, 0, 7); c.fill();
      stripe(x - 4 * s, y - 36 * s, x - 9 * s, y - 1, '#23242e', 5.4 * s); stripe(x + 3 * s, y - 36 * s, x + 8 * s, y - 2, '#2f313d', 5.4 * s);
      area(coat, (k) => { k.moveTo(x - 7 * s, top + 17 * s); k.lineTo(x + 7 * s, top + 17 * s); k.quadraticCurveTo(x + 13 * s, top + 34 * s, x + 11 * s, top + 54 * s); k.lineTo(x - 11 * s, top + 54 * s); k.quadraticCurveTo(x - 13 * s, top + 34 * s, x - 7 * s, top + 17 * s); }, 1.4);
      area('#e6bf9c', (k) => k.arc(x + dir * 1.5 * s, top + 10 * s, 6.4 * s, 0, 7), 1.2); area('#2e2422', (k) => k.arc(x, top + 8.6 * s, 6.8 * s, Math.PI, 0), 0);
      if (age >= 18) slab(x - dir * 15 * s - 6, y - 40 * s, 13, 14, '#6b4a34', 1.2); else slab(x - dir * 13 * s - 5 * s, top + 20 * s, 11 * s, 17 * s, age < 13 ? '#b5342a' : '#2c3a56', 1.2);
      stripe(x + dir * 9 * s, top + 34 * s, x + dir * 8 * s, top - 14 * s, KEY, 1.8); umbrella(x + dir * 5 * s, top + 5 * s, (age < 13 ? 25 : 33) * (age < 13 ? 1 : s), own(q));
      if (child) walker(x + dir * 31, y + 3, child, dir);
    }
    function street() {
      const luck = mulberry32(DAY * 59 + 17), c = pen(), out = [];
      for (const h of homes) if (h && !homecoming) { const tots = h.live.filter((q) => !q.home && q.age >= 2.5 && q.age < 6), up = h.live.filter((q) => !q.home && q.age >= 13); if (up.length) out.push({ q: up.find((q) => q.age >= 18) ?? up[0], tot: tots.length ? tots[0] : null, key: h.luck() - (tots.length ? 0.5 : 0) }); }
      out.sort((a, b) => a.key - b.key);
      if (snow) { // all the children of the building have made one together: the more of them there are, the bigger it is
        const n = homes.reduce((a, h) => a + (h ? h.live.filter((q) => q.age >= 4 && q.age < 13).length : 0), 0), s = 0.34 + n * 0.045, x = 440, y = 872;
        if (n) { c.fillStyle = 'rgba(40,52,84,.2)'; c.beginPath(); c.ellipse(x + 8, y, 44 * s, 6, 0, 0, 7); c.fill(); for (const [d, rad] of [[30, 33], [78, 25]]) { area('#ffffff', (k) => k.arc(x, y - d * s, rad * s, 0, 7), 2); c.fillStyle = 'rgba(120,146,190,.28)'; c.beginPath(); c.ellipse(x + rad * s * 0.35, y - (d - rad * 0.3) * s, rad * s * 0.6, rad * s * 0.7, 0.5, 0, 7); c.fill(); } area('#3f6fa3', (k) => { k.moveTo(x - 21 * s, y - 95 * s); k.lineTo(x - 15 * s, y - 126 * s); k.lineTo(x + 15 * s, y - 126 * s); k.lineTo(x + 21 * s, y - 95 * s); k.closePath(); }, 1.8); for (const d of [-9, 9]) area(KEY, (k) => k.arc(x + d * s, y - 82 * s, 2.8 * s, 0, 7), 0); area('#e8862e', (k) => { k.moveTo(x - 1, y - 77 * s); k.lineTo(x + 19 * s, y - 72 * s); k.lineTo(x - 1, y - 70 * s); k.closePath(); }, 1.2); for (const d of [-1, 1]) stripe(x + d * 29 * s, y - 36 * s, x + d * 58 * s, y - 56 * s, '#5d4634', 3); slab(x - 19 * s, y - 60 * s, 38 * s, 8 * s, '#c9442f', 1.4); }
      }
      const places = snow ? [[150, 1], [560, -1], [748, -1]] : [[136, 1], [420, 1], [512, -1]];
      out.slice(0, holiday ? 2 : 3).forEach(({ q, tot }, i) => { const [x, dir] = places[i]; walker(x + (luck() - 0.5) * 26, 868 + luck() * 6 - (x > 520 ? 26 : 0), q, dir, tot); });
    }

    /** The dusk, over everything that stands outside: `front` is that sheet, with holes where a lamp burns behind it. */
    function dusk(c, front, f) {
      const mixed = (a) => a.map((k) => Math.round(255 + (k - 255) * dark)), top = mixed(snow ? [92, 104, 150] : [70, 84, 124]), low = mixed(snow ? [128, 136, 178] : [96, 104, 140]), windows = homes.filter((h) => h?.lit).map((h) => [box.BX0 + (h.u % 6) * UW + 16, box.FTOP + (4 - Math.floor(h.u / 6)) * FH + 14]);
      const g = f.createLinearGradient(0, 0, 0, H); g.addColorStop(0, `rgb(${top})`); g.addColorStop(1, `rgb(${low})`);
      f.globalCompositeOperation = 'multiply'; f.fillStyle = g; f.beginPath(); f.rect(0, 0, W, H); for (const [x, y] of windows) f.rect(x, y, UW - 32, 74); f.fill('evenodd');
      // before a lit window the same darkness, but it must not fill the hole
      const m = top.map((v, i) => (v + low[i]) / 510), least = Math.min(...m); f.globalCompositeOperation = 'source-atop'; f.fillStyle = `rgba(${m.map((v) => Math.round((255 * (v - least)) / Math.max(0.01, 1 - least) * (snow ? 1 : 0.5))).join()},${1 - least})`; f.beginPath(); for (const [x, y] of windows) f.rect(x, y, UW - 32, 74); f.fill(); f.globalCompositeOperation = 'source-over';
      c.drawImage(front, 0, 0); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.05 + 0.12 * dark;
      if (dark > 0.35) for (const h of homes) if (h?.lit) { const x = box.BX0 + (h.u % 6) * UW + UW / 2, y = box.FTOP + (4 - Math.floor(h.u / 6)) * FH + 50; c.drawImage(glow(h.ten.kind === 'young' && h.own.lamp < 0.62 ? '120,160,220' : '255,186,100'), x - 104, y - 104, 208, 208); }
      c.globalAlpha = 1;
      if (!snow) for (const [x, y, w] of [[300, 872, 80], [640, 858, 110], [470, 886, 52]]) { c.fillStyle = `rgba(255,190,104,${0.1 + 0.2 * dark})`; for (let k = 0; k < 4; k++) c.fillRect(x - w * 0.6 + k * w * 0.36, y - 5 + (k % 2) * 3, w * 0.22, 3); }
      c.globalCompositeOperation = 'source-over';
    }
    /** Rain and snow, in front of all of it. */
    function fall(c) {
      if (snow) { const r = mulberry32(DAY * 3 + 5); c.fillStyle = 'rgba(255,255,255,.95)'; c.beginPath(); for (let i = 0; i < 300; i++) { const s = 1.2 + r() ** 2 * 4.4, x = r() * W, y = r() * H, a = r() * 3; c.moveTo(x + s * Math.cos(a), y + s * Math.sin(a)); c.ellipse(x, y, s, s * 0.8, a, 0, Math.PI * 2); } c.fill(); return; }
      const r = mulberry32(DAY * 3 + 2), lines = [[], []]; for (let i = 0; i < 320; i++) lines[i % 3 ? 0 : 1].push([r() * W, r() * H, 16 + r() * 22]);
      for (const [k, col, w] of [[0, 'rgba(226,236,246,.34)', 1], [1, 'rgba(24,32,48,.3)', 1.3]]) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); for (const [x, y, l] of lines[k]) { c.moveTo(x, y); c.lineTo(x - l * (0.12 + K.WIND), y + l); } c.stroke(); }
    }
    return { homes, room, balcony, rail, street, dusk, fall, soaked: (col) => (col[0] === '#' ? mul(col, [0.62, 0.66, 0.74]) : col), lights: homes.filter((h) => h?.lit).length };
  };
})();
