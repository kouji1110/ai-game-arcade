/*
 * 知らない町のバス停: who waits, who gets off, and the bus itself.
 * The same people come for the same bus every day: a trip of a line has its regulars.
 */
(() => {
  'use strict';
  const { mix, dark, light, SANS } = globalThis.TEIRYUJO_KIT;
  const { mulberry32 } = globalThis.TEIRYUJO;

  const SKIN = ['#eac3a0', '#dcae88', '#f0cfb0', '#c99770'];
  const COATS = ['#3c4a5e', '#6a4a3e', '#4d5a4c', '#8a3f38', '#7b6a4e', '#36586b', '#5f4a66', '#a07a3c', '#2f3338', '#96867a'];
  const KINDS = {
    work: { h: 1, hair: ['#2a2724', '#3b2f28'] }, student: { h: 0.97, hair: ['#26231f', '#2f2823'] }, child: { h: 0.7, hair: ['#2a2420', '#4a3529'] },
    granny: { h: 0.84, hair: ['#cfcac2', '#a9a49c'] }, grandpa: { h: 0.92, hair: ['#c9c5bd', '#8f8b84'] }, parent: { h: 0.98, hair: ['#2d2622', '#5a4032'] },
    hiker: { h: 0.99, hair: ['#3a3029'] }, helmet: { h: 1, hair: ['#2a2724'] }, music: { h: 0.96, hair: ['#26231f', '#4c3728'] }, flowers: { h: 0.96, hair: ['#2d2622'] }, luggage: { h: 0.98, hair: ['#2d2622', '#5a4032'] },
  };

  /** One person, 148 high at most, feet at (0,0). `step`: 0 stands, else the phase of walking. `wave`: 0, or how far a greeting has got. */
  function person(c, who, x, y, step = 0, dir = 1, wave = 0) {
    const r = mulberry32(who.seed), kind = KINDS[who.kind], H = 148 * kind.h * (0.97 + r() * 0.06);
    const pick = (l) => l[Math.floor(r() * l.length)];
    const skin = pick(SKIN), hair = pick(kind.hair), coat = who.kind === 'student' ? '#232c3f' : pick(COATS), legs = who.kind === 'student' ? '#232c3f' : pick(['#2f3338', '#4a4a4c', '#3c4a5e', '#6b5d4a']), scarf = pick(['#b8412d', '#e0b43a', '#7d9cb8', '#e9e2cf', '#4f7f5d']);
    const skirt = who.kind !== 'grandpa' && who.kind !== 'helmet' && who.kind !== 'child' && r() < 0.45, warm = who.season === 'winter', bare = who.season === 'summer';
    const u = H / 148;
    c.save(); c.translate(x, y); c.scale(dir * u, u); c.lineCap = 'round'; c.lineJoin = 'round';
    c.fillStyle = 'rgba(20,24,34,0.28)'; c.beginPath(); c.ellipse(0, 1, 23, 4, 0, 0, 7); c.fill();
    const s = Math.sin(step) * 13, line = (col, w, ...p) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); for (let i = 0; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.stroke(); };
    const stoop = who.kind === 'granny' ? 9 : who.kind === 'grandpa' ? 4 : 0;
    // legs and shoes
    const legCol = skirt ? (bare ? skin : '#33302f') : legs;
    for (const [d, q] of [[-6, s], [6, -s]]) { line(dark(legCol, d < 0 ? 0.14 : 0), skirt ? 8 : 11.5, d, -56, d + q * 0.5, -30, d + q, -5); c.fillStyle = '#26282b'; c.beginPath(); c.roundRect(d + q - 6, -7, 16, 7, 3); c.fill(); }
    // what is carried on the back
    if (who.kind === 'child') { c.fillStyle = pick(['#b7382c', '#2d3542', '#7a4a86', '#3b6d78']); c.beginPath(); c.roundRect(-25, -100, 17, 34, 5); c.fill(); }
    if (who.kind === 'hiker') { c.fillStyle = pick(['#c9722f', '#4f7f5d', '#3f6c9a']); c.beginPath(); c.roundRect(-33, -114, 26, 52, 8); c.fill(); c.fillStyle = '#d9d2b8'; c.beginPath(); c.roundRect(-33, -122, 24, 10, 5); c.fill(); }
    if (who.kind === 'music') { c.fillStyle = '#26282b'; c.beginPath(); c.moveTo(-14, -128); c.lineTo(-24, -124); c.lineTo(-33, -62); c.lineTo(-25, -46); c.lineTo(-10, -52); c.closePath(); c.fill(); }
    // coat
    const long = warm && who.kind !== 'student' && who.kind !== 'child';
    c.fillStyle = coat; c.beginPath(); c.moveTo(-14 + stoop, -112); c.quadraticCurveTo(stoop, -119, 14 + stoop, -112); c.lineTo(18, -70); c.lineTo(long ? 19 : 16, long ? -44 : -56); c.lineTo(long ? -19 : -16, long ? -44 : -56); c.lineTo(-18, -70); c.closePath(); c.fill();
    if (skirt && !long) { c.fillStyle = dark(coat, 0.25); c.beginPath(); c.moveTo(-15, -60); c.lineTo(15, -60); c.lineTo(20, -36); c.lineTo(-20, -36); c.closePath(); c.fill(); }
    c.fillStyle = 'rgba(16,20,32,0.16)'; c.beginPath(); c.moveTo(-14 + stoop, -112); c.lineTo(-4 + stoop, -115); c.lineTo(-5, long ? -44 : -56); c.lineTo(long ? -19 : -16, long ? -44 : -56); c.lineTo(-18, -70); c.closePath(); c.fill();
    if (who.kind === 'student') { c.fillStyle = '#f1efe6'; c.beginPath(); c.moveTo(-3, -115); c.lineTo(7, -115); c.lineTo(3, -98); c.closePath(); c.fill(); line('#b7382c', 3, 2.5, -112, 2.5, -96); }
    if (who.kind === 'helmet') { c.fillStyle = '#e0b43a'; c.fillRect(-17, -92, 35, 6); c.fillRect(-6, -112, 5, 22); c.fillRect(8, -112, 5, 22); }
    // arms and what the hands hold
    const arm = dark(coat, 0.1), hand = (hx, hy) => { c.fillStyle = warm ? dark(scarf, 0.1) : skin; c.beginPath(); c.arc(hx, hy, 4, 0, 7); c.fill(); };
    if (who.kind === 'work') { line(arm, 8.5, 11, -106, 17 - s * 0.4, -82, 14 - s * 0.6, -62); hand(14 - s * 0.6, -60); c.fillStyle = '#4a392d'; c.beginPath(); c.roundRect(2 - s * 0.6, -58, 27, 20, 3); c.fill(); }
    else if (who.kind === 'granny') { line(arm, 8.5, 14, -104, 28, -84, 38, -72); hand(39, -71); line('#6d7275', 2.4, 40, -76, 50, -6); c.fillStyle = pick(['#7a4a86', '#3b6d78', '#a8402f']); c.beginPath(); c.roundRect(40, -52, 27, 40, 4); c.fill(); c.fillStyle = '#26282b'; for (const w of [46, 62]) { c.beginPath(); c.arc(w, -5, 5, 0, 7); c.fill(); } }
    else if (who.kind === 'grandpa') { line(arm, 8.5, 12, -106, 22, -84, 27, -68); hand(27, -67); line('#7d5c3c', 3.4, 27, -70, 29, 0); }
    else if (who.kind === 'parent') { line(arm, 8.5, -11, -106, -20, -86, -25, -66); hand(-26, -64); line(arm, 8.5, 11, -106, 18, -86, 13, -70); }
    else if (who.kind === 'flowers') { line(arm, 8.5, 11, -106, 22, -92, 16, -80); c.fillStyle = '#f1ede0'; c.beginPath(); c.moveTo(10, -72); c.lineTo(8, -98); c.lineTo(32, -104); c.lineTo(20, -72); c.closePath(); c.fill(); for (let i = 0; i < 7; i++) { c.fillStyle = pick(['#e07a86', '#f0d062', '#f4f0e6', '#c9546a']); c.beginPath(); c.arc(10 + i * 3.6, -101 - (i % 3) * 5, 4.6, 0, 7); c.fill(); } hand(17, -80); }
    else if (who.kind === 'luggage') { line(arm, 8.5, -11, -106, -21, -86, -27, -66); hand(-28, -65); line('#8d9294', 2.4, -29, -66, -33, -44); c.fillStyle = pick(['#c9a43a', '#3f6c9a', '#8a3f38']); c.beginPath(); c.roundRect(-49, -46, 30, 42, 5); c.fill(); c.fillStyle = '#26282b'; c.fillRect(-46, -4, 5, 4); c.fillRect(-28, -4, 5, 4); }
    else { line(arm, 8.5, 11, -106, 17 - s * 0.5, -84, 13 - s * 0.8, -64); hand(13 - s * 0.8, -62); if (who.kind === 'student') { c.fillStyle = '#54382c'; c.beginPath(); c.roundRect(4 - s * 0.6, -60, 25, 18, 3); c.fill(); } }
    if (wave) { const a = Math.sin(wave) * 7; line(arm, 8.5, -11, -106, -25, -122, -23 + a, -146); hand(-23 + a * 1.2, -150); }
    // neck, scarf, head
    const hx = stoop * 1.5;
    c.fillStyle = skin; c.fillRect(hx - 4, -120, 8, 9); if (warm) { c.fillStyle = scarf; c.beginPath(); c.roundRect(hx - 11, -119, 22, 9, 4); c.fill(); if (r() < 0.6) c.fillRect(hx - 9, -114, 7, 19); }
    c.fillStyle = skin; c.beginPath(); c.ellipse(hx, -130, 10.5, 12, 0, 0, 7); c.fill();
    c.fillStyle = hair; c.beginPath(); c.ellipse(hx - 1.5, -133.5, 12, 11.5, 0, Math.PI * 0.94, Math.PI * 2.02); c.lineTo(hx + 7, -134); c.quadraticCurveTo(hx, -137, hx - 6, -130); c.lineTo(hx - 12.5, -124); c.closePath(); c.fill();
    if (skirt && who.kind !== 'granny') { c.beginPath(); c.roundRect(hx - 13, -136, 9, r() < 0.5 ? 27 : 17, 4); c.fill(); } if (who.kind === 'granny') { c.beginPath(); c.arc(hx - 9, -141, 5.4, 0, 7); c.fill(); }
    c.fillStyle = '#26231f'; c.beginPath(); c.arc(hx + 6.4, -130, 1.3, 0, 7); c.fill(); c.fillStyle = 'rgba(205,96,74,0.35)'; c.beginPath(); c.arc(hx + 4.6, -125.6, 2.8, 0, 7); c.fill();
    if (who.kind === 'child') { c.fillStyle = '#f0c83a'; c.beginPath(); c.ellipse(hx, -138, 12.5, 8, 0, Math.PI, 0); c.fill(); c.fillRect(hx - 13, -139, 28, 3.4); }
    if (who.kind === 'grandpa') { c.fillStyle = '#5d5548'; c.beginPath(); c.ellipse(hx, -138, 12, 7, 0, Math.PI, 0); c.fill(); c.fillRect(hx - 2, -139.4, 17, 3.2); }
    if (who.kind === 'helmet') { c.fillStyle = '#f2efe4'; c.beginPath(); c.ellipse(hx, -136, 13, 10.5, 0, Math.PI, 0); c.fill(); c.fillRect(hx - 13, -137, 29, 3.4); }
    if (who.kind === 'hiker') { c.fillStyle = '#6a7b52'; c.beginPath(); c.ellipse(hx, -139, 10, 7, 0, Math.PI, 0); c.fill(); c.fillRect(hx - 16, -140, 32, 3.4); }
    if (warm && who.kind === 'music') { c.fillStyle = scarf; c.beginPath(); c.ellipse(hx - 1, -137, 12.4, 9, 0, Math.PI, 0); c.fill(); c.beginPath(); c.arc(hx - 1, -148, 4, 0, 7); c.fill(); }
    c.restore();
    if (who.kind === 'parent' && !who.alone) person(c, { kind: 'child', seed: who.seed + 9, season: who.season }, x - dir * 34, y, step ? step * 1.3 : 0, dir);
  }

  /** Who gets on and who gets off here, for one trip of a line. */
  function callOf(stop, trip, bus, season, zone, place) {
    const r = mulberry32(stop.line.seed + stop.at * 977 + trip * 131 + (bus.day === 'weekday' ? 0 : bus.day === 'sat' ? 5000 : 9000));
    const h = bus.t / 60, busy = zone === 'town' ? 3 : zone === 'suburb' ? 2 : 1, far = zone === 'forest' || zone === 'field';
    const many = (m) => { let n = 0; for (let i = 0; i < m; i++) if (r() < 0.5) n++; return n; };
    const kinds = () => {
      const q = r();
      if (/学校|分校前/.test(place) && bus.day === 'weekday' && ((h > 6.8 && h < 8.6) || (h > 15 && h < 18.5)) && q < 0.75) return stop.name.includes('小学校') || place === '分校前' ? 'child' : 'student';
      if (/病院|診療所/.test(stop.name) && h > 7.5 && h < 16 && q < 0.6) return q < 0.35 ? 'granny' : q < 0.5 ? 'grandpa' : 'flowers';
      if (/峠|奥|登山|ダム/.test(stop.name) && bus.day !== 'weekday' && q < 0.7) return 'hiker';
      if (/駅|温泉/.test(stop.name) && q < 0.28) return 'luggage';
      if (/製材所|発電所|工業/.test(stop.name) && q < 0.5) return 'helmet';
      if (bus.day === 'weekday' && (h < 8.5 || h > 17.5)) return q < 0.55 ? 'work' : q < 0.85 ? 'student' : 'music';
      if (h > 20) return q < 0.8 ? 'work' : 'music';
      return q < (far ? 0.4 : 0.24) ? 'granny' : q < (far ? 0.68 : 0.42) ? 'grandpa' : q < 0.62 ? 'parent' : q < 0.7 ? 'flowers' : q < 0.78 ? 'music' : q < 0.88 ? 'student' : 'work';
    };
    const make = (n) => Array.from({ length: n }, () => ({ kind: kinds(), seed: Math.floor(r() * 1e8), season, early: 1.5 + r() * 7.5, side: r() < 0.5 ? -1 : 1, look: r() < 0.72 ? -1 : 1 }));
    const school = bus.mark === 'school' && /学校|分校/.test(stop.name);
    // Towards the end of the line fewer get on and the last ones get off.
    const u = stop.at / stop.line.count;
    let on = stop.last ? 0 : many(Math.round((busy + 1.4) * (1.35 - u))) + (stop.first ? 1 : 0);
    let off = stop.first ? 0 : many(Math.round((busy + 0.6) * (0.5 + u))) + (stop.last ? (r() < 0.75 ? 1 : 0) : 0);
    if (school) { if (h < 12) off = Math.max(off, 3 + many(3)); else on = Math.max(on, 3 + many(3)); }
    return { on: make(Math.min(6, on)), off: make(Math.min(5, off)), riders: stop.first ? 0 : Math.max(0, Math.min(9, many(busy * 3 + 1) + off)), driver: Math.floor(r() * 1e6) };
  }

  /** The bus, from its right side: it drives to the right, its doors are on the far side. */
  const SIZE = { big: { w: 720, h: 268, wheels: [150, 560] }, small: { w: 500, h: 236, wheels: [106, 398] } };
  function bus(c, stop, x, y, o) {
    const small = stop.line.kind === 'mountain', { w, h, wheels } = small ? SIZE.small : SIZE.big, col = stop.line.city.color, old = stop.line.revised < 2010;
    const body = old ? '#efe6cf' : '#f1f1ec';
    c.save(); c.translate(x, y);
    c.fillStyle = 'rgba(16,20,30,0.34)'; c.beginPath(); c.ellipse(w / 2, 2, w * 0.52, 11, 0, 0, 7); c.fill();
    c.fillStyle = body; c.beginPath(); c.roundRect(0, -h, w, h - 20, [18, old ? 26 : 20, 8, 8]); c.fill();
    c.fillStyle = col; c.fillRect(0, -92, w, old ? 26 : 34); if (old) { c.fillRect(0, -h + 26, w, 7); } else { c.beginPath(); c.moveTo(w * 0.62, -92); c.lineTo(w * 0.8, -h + 20); c.lineTo(w, -h + 20); c.lineTo(w, -92); c.closePath(); c.globalAlpha = 0.9; c.fill(); c.globalAlpha = 1; }
    c.fillStyle = 'rgba(255,255,255,0.35)'; c.fillRect(10, -h + 6, w - 30, 5); c.fillStyle = 'rgba(30,34,44,0.12)'; c.fillRect(0, -48, w, 28); c.strokeStyle = 'rgba(30,34,44,0.22)'; c.lineWidth = 1.5; for (const q of [0.2, 0.42, 0.66, 0.86]) { c.beginPath(); c.moveTo(w * q, -92); c.lineTo(w * q, -22); c.stroke(); }
    // windows and who sits there
    const top = -h + 40, wh = h - 150, n = small ? 5 : 7, right = w - 74, gw = (right - 22) / n;
    for (let i = 0; i < n; i++) { c.fillStyle = '#2b3338'; c.fillRect(20 + i * gw, top - 4, gw - 4, wh + 8); }
    c.fillStyle = '#2b3338'; c.beginPath(); c.moveTo(right + 6, top - 4); c.lineTo(w - 12, top - 4); c.lineTo(w - 3, top + wh * 0.6); c.lineTo(w - 3, top + wh + 14); c.lineTo(right + 6, top + wh + 14); c.closePath(); c.fill();
    const glass = o.night > 0.35 ? '#f6e7b4' : mix('#8fa9b2', '#f6e7b4', o.night);
    for (let i = 0; i < n; i++) { c.fillStyle = glass; c.fillRect(24 + i * gw, top, gw - 12, wh); }
    c.fillStyle = glass; c.beginPath(); c.moveTo(right + 11, top); c.lineTo(w - 16, top); c.lineTo(w - 8, top + wh * 0.62); c.lineTo(w - 8, top + wh + 8); c.lineTo(right + 11, top + wh + 8); c.closePath(); c.fill();
    c.save(); c.beginPath(); for (let i = 0; i < n; i++) c.rect(24 + i * gw, top, gw - 12, wh); c.rect(right + 11, top, 54, wh + 8); c.clip();
    c.fillStyle = 'rgba(70,84,90,0.55)'; for (let i = 0; i < n * 2; i++) { c.beginPath(); c.roundRect(34 + i * gw * 0.5, top + wh - 24, gw * 0.3, 40, 6); c.fill(); } c.strokeStyle = 'rgba(224,180,58,0.9)'; c.lineWidth = 3; for (let i = 1; i < n; i += 2) { c.beginPath(); c.moveTo(20 + i * gw + gw * 0.5, top); c.lineTo(20 + i * gw + gw * 0.5, top + wh); c.stroke(); }
    const seat = (i) => 24 + (((i * 5 + 2) % (n * 2)) + 0.62) * gw * 0.5;
    for (let i = 0; i < o.riders.length; i++) { const p = o.riders[i], r = mulberry32(p.seed), px = seat(i) + (p.shift ?? 0), hy = top + wh - 30 - (p.kind === 'child' ? -10 : 0); if (px > right - 20) continue; r(); const hair = KINDS[p.kind].hair[0]; c.fillStyle = COATS[Math.floor(r() * COATS.length)]; c.beginPath(); c.roundRect(px - 15, hy + 9, 30, 44, 10); c.fill(); c.fillStyle = SKIN[Math.floor(r() * SKIN.length)]; c.beginPath(); c.ellipse(px, hy, 9.5, 11, 0, 0, 7); c.fill(); c.fillStyle = hair; c.beginPath(); c.ellipse(px - 1.5, hy - 3.5, 11, 10, 0, Math.PI * 0.92, Math.PI * 2.02); c.fill(); if (p.kind === 'child') { c.fillStyle = '#f0c83a'; c.beginPath(); c.ellipse(px, hy - 7, 12, 7, 0, Math.PI, 0); c.fill(); } }
    // the driver sits on this side
    const dx = w - 42, dy = top + wh - 34; c.fillStyle = '#2f3f5a'; c.beginPath(); c.roundRect(dx - 15, dy + 10, 30, 50, 9); c.fill(); c.fillStyle = SKIN[o.driver % 4]; c.beginPath(); c.ellipse(dx, dy, 9.5, 11, 0, 0, 7); c.fill(); c.fillStyle = '#2f3f5a'; c.beginPath(); c.ellipse(dx, dy - 6, 12, 7, 0, Math.PI, 0); c.fill(); c.fillRect(dx - 2, dy - 8, 18, 3.4); if (o.wave) { c.strokeStyle = '#2f3f5a'; c.lineWidth = 7; c.lineCap = 'round'; c.beginPath(); c.moveTo(dx + 8, dy + 20); c.lineTo(dx + 16, dy + 2 + Math.sin(o.wave) * 3); c.stroke(); c.fillStyle = '#f4f1e6'; c.beginPath(); c.arc(dx + 16, dy - 3 + Math.sin(o.wave) * 3, 4.6, 0, 7); c.fill(); }
    c.fillStyle = 'rgba(255,255,255,0.2)'; for (let i = 0; i < n; i++) { c.beginPath(); c.moveTo(24 + i * gw + gw * 0.1, top + wh); c.lineTo(24 + i * gw + gw * 0.46, top); c.lineTo(24 + i * gw + gw * 0.62, top); c.lineTo(24 + i * gw + gw * 0.26, top + wh); c.fill(); }
    c.restore();
    // where it goes
    const sx = small ? 118 : 196; c.fillStyle = '#17191c'; c.beginPath(); c.roundRect(sx, -h + 8, 250, 28, 4); c.fill(); c.fillStyle = old ? '#f4f1e6' : '#ffb84a'; c.font = `800 20px ${SANS}`; c.textBaseline = 'alphabetic'; c.textAlign = 'left'; c.fillText(String(stop.line.no), sx + 10, -h + 29); c.fillText(o.sign, sx + 48, -h + 29, 194);
    c.fillStyle = dark(col, 0.1); c.font = `800 17px ${SANS}`; c.fillText(stop.line.city.operator, wheels[0] + 62, -37, 170); c.fillStyle = '#b7382c'; c.font = `700 11px ${SANS}`; if (!small) c.fillText('非常口', w * 0.44, -100);
    // wheels, lamps
    for (const q of wheels) { c.fillStyle = '#33383b'; c.beginPath(); c.arc(q, -30, 41, Math.PI, 0); c.lineTo(q + 41, -20); c.lineTo(q - 41, -20); c.fill(); c.fillStyle = '#1b1d1f'; c.beginPath(); c.arc(q, -29, 30, 0, 7); c.fill(); c.fillStyle = '#a9aeb0'; c.beginPath(); c.arc(q, -29, 15, 0, 7); c.fill(); c.fillStyle = '#5d6366'; for (let k = 0; k < 5; k++) { const a = o.turn + (k * Math.PI * 2) / 5; c.beginPath(); c.arc(q + Math.cos(a) * 9, -29 + Math.sin(a) * 9, 2.4, 0, 7); c.fill(); } }
    c.fillStyle = '#f7efcf'; c.beginPath(); c.roundRect(w - 13, -66, 13, 20, 4); c.fill(); c.fillStyle = '#c5372b'; c.fillRect(0, -72, 8, 24); c.fillStyle = '#26282b'; c.beginPath(); c.roundRect(w - 6, top + 6, 13, 34, 4); c.fill();
    c.restore();
  }

  globalThis.TEIRYUJO_PEOPLE = { person, callOf, bus, SIZE, KINDS };
})();
