/*
 * 知らない町のバス停: the road, the stop and the country round it, as sheets of daylight.
 * 900 wide and 960 high; the horizon lies at 560, people stand at 690, the bus runs at 768.
 */
(() => {
  'use strict';
  const { kit, mix, dark, light, SANS } = globalThis.TEIRYUJO_KIT;
  const { PLACES, trees, parts, placeOf } = globalThis.TEIRYUJO_PLACES;
  const { mulberry32 } = globalThis.TEIRYUJO;
  const W = 900, H = 960, HORIZON = 560, FEET = 690, ROAD = 708, NEAR = 880, POLE = 262;

  function zoneOf(stop) {
    const u = stop.at / stop.line.count;
    if (stop.line.kind === 'city') return 'town';
    if (stop.line.kind === 'suburb') return u < 0.35 ? 'town' : u < 0.72 ? 'suburb' : 'field';
    return u < 0.18 ? 'town' : u < 0.36 ? 'suburb' : u < 0.68 ? 'field' : 'forest';
  }

  const noise = (seed) => {
    const p = Array.from({ length: 5 }, (_, i) => mulberry32(seed + i * 31)() * 6.28);
    return (x) => Math.sin(x * 0.0031 + p[0]) * 0.5 + Math.sin(x * 0.0074 + p[1]) * 0.26 + Math.sin(x * 0.0163 + p[2]) * 0.13 + Math.sin(x * 0.041 + p[3]) * 0.05 + Math.sin(x * 0.093 + p[4]) * 0.022;
  };

  /** The mountains, far to near. The next stop sees the same ones, a little further along. */
  function ridgesOf(stop, zone, sea) {
    const along = stop.line.offsets[stop.at] * 46, out = [];
    const tall = { town: [70, 46], suburb: [104, 66], field: [170, 104], forest: [250, 215] }[zone];
    const set = sea ? [[0.12, 34]] : [[0.12, tall[0] * 1.25], [0.3, tall[0]], [0.62, tall[1]]];
    set.forEach(([speed, h], i) => {
      const f = noise(stop.line.seed % 100000 + i * 777), pts = [];
      for (let x = -10; x <= W + 10; x += 6) pts.push([x, HORIZON + 6 - Math.max(sea ? 0 : 10, h * (0.72 + f(x * (1.5 - i * 0.2) + along * speed * 3) * 0.75) - (sea ? h * 0.42 : 0))]);
      const rough = mulberry32(stop.line.seed % 9973 + i); let k = 0; const snow = pts.map(() => (k = k * 0.62 + (rough() - 0.5) * 26));
      out.push({ pts, snow, depth: sea ? 0.25 : [0.12, 0.38, 0.72][i] });
    });
    return out;
  }

  function sheet(scale, h = H) {
    const el = document.createElement('canvas'); el.width = W * scale; el.height = h * scale;
    const c = el.getContext('2d'); c.scale(scale, scale); return { el, c };
  }

  /** Snow lies on whatever looks up at the sky. */
  function snowOn(s, scale, depth) {
    const { width: w, height: h } = s.el, d = s.c.getImageData(0, 0, w, h), a = d.data, top = new Int32Array(w).fill(-1);
    for (let x = 0; x < w; x++) for (let y = 0; y < h; y++) if (a[(y * w + x) * 4 + 3] > 200 && a[(Math.min(h - 1, y + Math.round(4 * scale)) * w + x) * 4 + 3] > 200) { top[x] = y; break; } // a wire is too thin to hold any
    for (let x = 0; x < w; x++) {
      if (top[x] < 0) continue;
      const l = top[Math.max(0, x - 4)], q = top[Math.min(w - 1, x + 4)], slope = Math.min(l < 0 ? 99 : Math.abs(top[x] - l), q < 0 ? 99 : Math.abs(q - top[x])) / 4;
      const deep = Math.round(depth * scale * Math.max(0.25, 1 - slope * 0.55) * (0.86 + 0.14 * Math.sin(x * 0.07)));
      for (let k = -Math.round(deep * 0.35); k < deep; k++) { const y = top[x] + k; if (y < 0 || y >= h) continue; const i = (y * w + x) * 4, v = k > deep * 0.72 ? 0.86 : 1; a[i] = 240 * v; a[i + 1] = 245 * v; a[i + 2] = 251 * v; a[i + 3] = 255; }
    }
    s.c.putImageData(d, 0, 0);
  }

  /** The same mountains for somebody who rides past them: `u` of the way from one stop to the next. */
  const TALL = { town: [87, 70, 46], suburb: [130, 104, 66], field: [212, 170, 104], forest: [312, 250, 215], sea: [34, 0, 0] };
  function ridgesPast(a, b, u) {
    const { line } = a, m = line.offsets[a.at] + (line.offsets[b.at] - line.offsets[a.at]) * u, of = (s) => (seaAt(s) ? 'sea' : zoneOf(s)), za = of(a), zb = of(b), wet = (za === 'sea' ? 1 - u : 0) + (zb === 'sea' ? u : 0);
    return [0.12, 0.3, 0.62].map((speed, i) => {
      const f = noise(line.seed % 100000 + i * 777), jag = noise(line.seed % 9973 + i), k = 1.5 - i * 0.2, shift = m * 46 * speed * 3, h = TALL[za][i] * (1 - u) + TALL[zb][i] * u, pts = [], snow = [];
      for (let x = -12 - ((shift / k) % 6); x <= W + 12; x += 6) { const q = x * k + shift; pts.push([x, HORIZON + 6 - Math.max(10 * (1 - wet), h * (0.72 + f(q) * 0.75) - h * 0.42 * wet)]); snow.push(jag(q * 9) * 46); }
      return { pts, snow, depth: [0.12, 0.38, 0.72][i] };
    });
  }
  const seaAt = (stop) => /[浦島舟]/.test(stop.name.slice(0, 3)) && zoneOf(stop) !== 'forest';

  /** What stands along the road where no bus stops. */
  function roadside(K, T, P, zone, sea, base) {
    const { r } = K, some = (list) => list[Math.floor(r() * list.length)];
    if (sea) { for (const x of [330, 520, 690]) T.matsu(x + r() * 40, 640, 150 + r() * 70); for (let i = 0; i < 2; i++) { const x = 230 + i * 330 + r() * 60, y = 592 + i * 9; K.poly('#e9e4d6', x - 34, y - 9, x + 38, y - 9, x + 26, y, x - 26, y); K.box(x - 12, y - 21, 20, 12, some(['#3f6c9a', '#a8402f', '#4f7f5d'])); K.line('#6d675c', 1.5, x + 14, y - 9, x + 14, y - 34); } return; }
    if (zone === 'town') { let x = 270; while (x < 700) { const q = r(); if (q < 0.6) { const w = 130 + r() * 40; P.shop(x + w / 2, base, w); x += w + 6; } else if (q < 0.85) { P.block(x + 84, base, 160, 170 + r() * 90, some(['#d9d3c5', '#c3cbc9', '#e0cdb0']), { rows: 3, cols: 4, lit: 0.5 }); x += 176; } else { T.wide(x + 50, base, 170, 'icho'); P.bikes(x + 20, base, 4); x += 110; } } return; }
    if (zone === 'suburb') { for (const x of [300, 500, 700]) if (r() < 0.78) P.house(x, base, 150 + r() * 26); else { T.wide(x, base, 200, some(['sakura', 'evergreen', 'keyaki'])); K.box(x - 70, base - 26, 140, 5, '#8f9496'); K.ribs(x - 70, base - 26, 140, 26, 8, '#8f9496'); } T.hedge(388, base, 54, 24); T.hedge(590, base, 50, 24); return; }
    if (zone === 'field') { const x = 330 + r() * 160; if (r() < 0.5) for (let i = 0; i < 3; i++) { K.c.fillStyle = 'rgba(232,240,240,0.9)'; K.c.beginPath(); K.c.ellipse(x + i * 92, 622, 44, 40, 0, Math.PI, 0); K.c.fill(); K.c.strokeStyle = '#9fb0b0'; K.c.lineWidth = 1.5; for (const q of [14, 28, 44]) { K.c.beginPath(); K.c.ellipse(x + i * 92, 622, q, 40, 0, Math.PI, 0); K.c.stroke(); } } else { K.c.save(); K.c.translate(x + 60, 612); K.c.scale(0.62, 0.62); P.house(0, 0, 200); T.wide(150, 0, 170, 'evergreen'); K.c.restore(); } if (r() < 0.6) P.jizo(690, 650, 1.1); return; }
    if (r() < 0.6) { P.jizo(420, 650, 1.2); P.jizo(452, 650, 1); } for (let i = 0; i < 5; i++) K.dot(560 + i * 24, 640 - (i % 2) * 3, 13, 13, '#8a6a4a'); for (let i = 0; i < 4; i++) K.dot(572 + i * 24, 620, 13, 13, '#9a7851'); for (let i = 0; i < 5; i++) K.dot(560 + i * 24, 640 - (i % 2) * 3, 8, 8, '#d8b283');
  }
  /** A tall thing 110 wide, its foot at 652, that stands where one sheet of the road ends and the next begins. */
  function corner(K, T, P, zone, sea, x) {
    const { r } = K;
    if (sea) T.matsu(x + 50, 652, 230); else if (zone === 'town') P.block(x + 54, 652, 106, 200 + r() * 60, ['#cdbfa6', '#b9c0bd', '#d8c3b0'][Math.floor(r() * 3)], { rows: 3, cols: 2, lit: 0.6 });
    else if (zone === 'forest') for (const d of [0, 38, 72, 104]) T.sugi(x + d, 652, 230 + r() * 120); else { T.wide(x + 54, 652, 236, 'evergreen'); T.hedge(x + 4, 654, 104, 34); }
  }

  /** @param bare the road between two stops: nobody has put up a pole there */
  function build(stop, season, scale, cat, bare = false) {
    const zone = zoneOf(stop), sea = seaAt(stop);
    const where = placeOf(stop, zone, sea), r = mulberry32(stop.number * 7907 + 11);
    const snowy = season === 'winter' && stop.line.winterCut > 0 && (zone === 'forest' || zone === 'field');
    const S = { ground: sheet(scale), thing: sheet(scale), stop: sheet(scale), fore: sheet(scale) };
    // Every layer has lamps of its own: what stands in front hides the ones behind it.
    const pair = () => [sheet(scale), sheet(scale)], lamps = { ground: pair(), thing: pair(), stop: pair() };
    const hand = (name) => { const K = kit(S[name].c, (lamps[name] ?? lamps.stop).map((q) => q.c), r); K.season = season; K.clocks = []; return K; };
    const G = hand('ground'), M = hand('thing'), P = hand('stop'), F = hand('fore');
    const info = { ...where, name: stop.name, season, zone, no: stop.line.no, color: stop.line.city.color, operator: stop.line.city.operator, hall: '公民館' };
    const TG = trees(G, season), TM = trees(M, season), TP = trees(P, season), TF = trees(F, season), PG = parts(G, TG, info), PM = parts(M, TM, info);
    const town = zone === 'town' || zone === 'suburb', grassy = { winter: '#a3996f', spring: '#93ab62', summer: '#6b9450', autumn: '#aa9a58' }[season], pools = [];

    // ---- the ground ----
    if (sea) {
      const c = G.c, q = c.createLinearGradient(0, HORIZON - 4, 0, 640); q.addColorStop(0, '#8fb0b8'); q.addColorStop(1, '#4f8391'); c.fillStyle = q; c.fillRect(0, HORIZON - 4, W, 90);
      for (let i = 0; i < 110; i++) { const t = r(), x = r() * W; G.line(`rgba(238,246,246,${0.18 + t * 0.35})`, 0.8 + t * 1.2, x, 559 + t * t * 62, x + 12 + t * 46, 559 + t * t * 62); }
      G.box(0, 616, W, 40, '#b9b5a8'); G.wear(0, 616, W, 40, '#5f5b50', 60); G.box(0, 612, W, 6, '#d2cec1');
    } else if (zone === 'field') PG.paddies(640);
    else if (zone === 'forest') { G.box(0, HORIZON, W, 100, mix(grassy, '#5a5a3e', 0.35)); for (let i = 0; i < 40; i++) G.dot(r() * W, 566 + r() * 70, 30 + r() * 50, 8 + r() * 8, mix(grassy, '#4b5236', r() * 0.6)); }
    else {
      G.box(0, HORIZON, W, 96, zone === 'suburb' ? mix(grassy, '#b9b09a', 0.45) : '#b4ae9e');
      // roofs of the town beyond
      const far = hand('ground'); let x = -20; while (x < W) { const w = 26 + r() * 54, h = 14 + r() * (zone === 'town' ? 46 : 24), col = mix(far.pick(['#a7a79f', '#b7ad9d', '#97a0a3', '#a99a90']), '#b9c8cc', 0.42); far.box(x, HORIZON + 14 - h, w, h + 4, col); if (h < 40) far.poly(dark(col, 0.2), x - 4, HORIZON + 14 - h, x + w * 0.2, HORIZON + 4 - h, x + w * 0.8, HORIZON + 4 - h, x + w + 4, HORIZON + 14 - h); for (let k = 0; k < 3; k++) if (r() < 0.4) { const px = x + 5 + k * w * 0.28, py = HORIZON + 20 - h; far.lamp(1, (g) => { g.fillStyle = '#ffd98a'; g.fillRect(px, py, 4, 5); }); } x += w + r() * 10; }
    }
    if (town) {
      const tile = '#c9c3b5'; G.box(0, 650, W, 50, tile); G.c.save(); G.c.globalAlpha = 0.4; for (let y = 658; y < 700; y += 11) G.line('#9c9687', 1, 0, y, W, y); for (let i = -6; i < 60; i++) G.line('#9c9687', 1, 450 + (i * 20 - 450) * 0.96, 650, 450 + (i * 20 - 450) * 1.03, 700); G.c.restore();
      for (let i = 0; i < 30; i++) G.box(r() * W, 652 + r() * 44, 18, 10, mix(tile, '#8f897b', r() * 0.3));
      G.box(0, 676, W, 9, '#e0b43a'); for (let i = 0; i < W / 10; i++) G.dot(i * 10 + 4, 680.5, 1.8, 1.3, '#c59a28'); G.box(POLE - 62, 668, 60, 24, '#e0b43a'); for (let i = 0; i < 6; i++) for (let k = 0; k < 3; k++) G.dot(POLE - 57 + i * 10, 672 + k * 8, 2, 1.5, '#c59a28');
      G.box(0, 700, W, 9, '#dcd8cc'); for (let i = 0; i < 15; i++) G.box(i * 62 + 10, 700, 1.5, 9, '#a5a092');
    } else {
      G.box(0, 640, W, 70, zone === 'forest' ? '#938a72' : mix(grassy, '#a39a82', 0.4)); for (let i = 0; i < 160; i++) G.dot(r() * W, 642 + r() * 64, 2 + r() * 9, 1 + r() * 2.4, G.pick([mix(grassy, '#6d6a50', 0.4), '#b7ae98', '#857d68'])); TG.grass(0, 656, W, 13, 260); G.c.fillStyle = 'rgba(196,188,168,0.8)'; G.c.beginPath(); G.c.ellipse(POLE + 60, 684, 250, 17, 0, 0, 7); G.c.fill(); TG.grass(520, 706, 380, 12, 90); TG.grass(0, 706, 60, 12, 24);
    }
    // ---- the road ----
    const asphalt = town ? '#74777a' : '#7f8180'; G.box(0, ROAD, W, NEAR - ROAD, asphalt); for (let i = 0; i < 900; i++) { const y = ROAD + r() * (NEAR - ROAD); G.box(r() * W, y, 1 + r() * 2.6, 1.1, r() < 0.5 ? 'rgba(255,255,255,0.13)' : 'rgba(20,24,30,0.16)'); }
    for (let i = 0; i < 4; i++) { const x = r() * W, y = ROAD + 14 + r() * 120, w = 60 + r() * 150; G.poly(dark(asphalt, 0.1 + r() * 0.12), x, y, x + w, y, x + w + 12, y + 20 + r() * 20, x - 6, y + 24); } for (const y of [752, 778, 832, 856]) G.box(0, y, W, 9, 'rgba(30,32,38,0.07)');
    for (let i = 0; i < 6; i++) { let x = r() * W, y = ROAD + r() * 150; const p = [x, y]; for (let k = 0; k < 6; k++) { x += 14 + r() * 26; y += (r() - 0.5) * 18; p.push(x, Math.min(NEAR - 6, Math.max(ROAD + 6, y))); } G.line('rgba(34,36,42,0.35)', 1.3, ...p); }
    G.box(0, 718, W, 5, '#e4e1d6'); for (let x = -30; x < W; x += 118) G.poly('#e9e6da', x + 6, 796, x + 70, 796, x + 72, 803, x + 5, 803); G.box(0, 866, W, 5, '#e4e1d6');
    if (zone === 'town' && !bare) { G.c.save(); G.c.translate(POLE + 150, 772); G.c.scale(1.9, 0.62); G.text('バス停', 0, 0, 44, 'rgba(226,170,62,0.85)', { weight: 800 }); G.c.restore(); G.c.strokeStyle = 'rgba(226,170,62,0.85)'; G.c.lineWidth = 4; G.c.setLineDash([22, 14]); G.c.strokeRect(POLE - 160, 728, 640, 56); G.c.setLineDash([]); }
    if (where.place === '橋' && !bare) G.box(0, 640, W, 14, '#b7b1a2');

    // ---- what stands behind ----
    const m = M.c, depth = town ? 1 : 0.92, base = town ? 652 : 644;
    if (zone === 'forest' && !['林', '峠', '発電所前', 'ダム', '橋'].includes(where.place)) for (let i = 0; i < 17; i++) TM.sugi(i * 56 + (r() - 0.5) * 30, 628, 190 + r() * 170);
    if (zone === 'forest' && ['発電所前', 'ダム'].includes(where.place)) for (const x of [20, 70, 130, 180, 860, 905]) TM.sugi(x, 636, 220 + r() * 130);
    if (zone === 'field') { for (let i = 0; i < 5; i++) TM.wide(r() * W, 590 + r() * 8, 40 + r() * 34, 'evergreen'); m.save(); m.translate(110 + r() * 60, 600); m.scale(0.42, 0.42); PM.house(0, 0, 190); m.restore(); }
    if (town && !sea) { const q = r(); if (zone === 'town' && q < 0.6) PM.shop(104, base, 160); else PM.house(100, base, 176); if (r() < 0.7) PM.house(914, base, 176); else TM.wide(890, base, 220); if (zone === 'town') PM.shop(-46, base, 130); else TM.hedge(190, base, 70, 22); }
    if (town && sea) TM.matsu(120, 640, 210);
    if (!town && zone === 'field' && where.place !== '農家') TM.wide(70, 640, 170);
    // In the snow the building gets a sheet of its own: its roof catches as much as the trees behind it.
    if (snowy) { snowOn(S.thing, scale, 9); S.mark = sheet(scale); lamps.mark = lamps.thing; }
    const B = snowy ? hand('mark') : M, TB = snowy ? trees(B, season) : TM; B.c.save(); B.c.translate(town ? 580 : 590, base); B.c.scale(depth, depth); if (bare) { B.c.restore(); B.c.save(); roadside(B, TB, snowy ? parts(B, TB, info) : PM, zone, sea, base); } else PLACES[where.place](B, TB, snowy ? parts(B, TB, info) : PM, info); B.at = B.c.getTransform(); B.c.restore();
    if (snowy) { snowOn(S.mark, scale, 11); m.drawImage(S.mark.el, 0, 0, W, H); delete S.mark; }
    const toView = (q, y) => { const t = B.at, k = scale; return [(t.a * q + t.e) / k, (t.d * y + t.f) / k]; };
    const clocks = B.clocks.map(([x, y, rad]) => [...toView(x, y), rad * depth]);
    const smoke = B.smoke ? { at: toView(B.smoke[0], B.smoke[1]), wide: !!B.smokeWide } : null;
    // wires on poles along the street
    const px = town ? 800 : 842; M.poly('#8d8578', px - 6, 672, px + 6, 672, px + 4, 128, px - 4, 128); M.box(px - 44, 150, 88, 6, '#6d675c'); M.box(px - 34, 182, 68, 5, '#6d675c'); for (const d of [-38, -14, 14, 38]) M.box(px + d - 3, 141, 6, 10, '#d9d6cb'); if (r() < 0.6) { M.round(px + 8, 206, 27, 46, 6, '#9aa0a0'); M.box(px + 14, 198, 3, 9, '#54595a'); }
    M.box(px - 6, 560, 12, 60, town ? '#e0b43a' : '#8d8578'); if (town) for (let i = 0; i < 3; i++) M.poly('#33383b', px - 6, 566 + i * 20, px + 6, 560 + i * 20, px + 6, 570 + i * 20, px - 6, 576 + i * 20);
    for (const [y0, sag] of [[142, 64], [142, 74], [184, 60], [150, 88]]) { m.strokeStyle = 'rgba(48,50,56,0.72)'; m.lineWidth = 1.5; m.beginPath(); m.moveTo(-20, y0 + 26); m.quadraticCurveTo(px * 0.5, y0 + sag + 26, px, y0); m.quadraticCurveTo(px + 60, y0 + 20, W + 40, y0 + 18); m.stroke(); }

    // ---- the stop itself ----
    const c = P.c, col = stop.line.city.color, old = stop.line.revised < 2010, hut = !town && r() < 0.72, roofed = town && !old && r() < 0.62;
    let seat = null;
    if (!bare) {
    if (hut) {
      const wood = P.pick(['#8c7355', '#7d6a55', '#94806a']); P.box(34, FEET - 168, 186, 164, dark(wood, 0.45)); P.ribs(34, FEET - 168, 186, 164, 13, dark(wood, 0.62)); P.box(46, FEET - 122, 60, 34, '#8fa9ae'); P.box(75, FEET - 122, 3, 34, wood); P.box(46, FEET - 106, 60, 3, wood);
      P.box(120, FEET - 132, 40, 52, '#e9e2cd'); for (let i = 0; i < 6; i++) P.box(125, FEET - 124 + i * 7, 24 + r() * 6, 2, '#8d8677'); P.box(168, FEET - 126, 30, 38, P.pick(['#c9d9dc', '#f0dca0', '#ecc9bd']));
      P.box(48, FEET - 44, 158, 9, light(wood, 0.25)); for (const x of [56, 122, 192]) P.box(x, FEET - 36, 7, 34, wood); P.box(26, FEET - 170, 13, 170, wood); P.box(214, FEET - 170, 13, 170, wood); P.poly('#6b7a7c', 8, FEET - 160, 22, FEET - 196, 236, FEET - 208, 250, FEET - 172); P.ribs(18, FEET - 204, 224, 36, 9, '#4b5759'); P.box(6, FEET - 172, 246, 7, '#4b5759');
      P.lamp(2, (g) => { g.fillStyle = '#fff1c4'; g.fillRect(110, FEET - 164, 38, 5); }); pools.push([128, FEET - 80, 170, '#ffe2a4', 0.95, 2]); P.glow(128, FEET - 150, 130, '#ffe2a4', 2, 0.35); seat = [66, FEET - 44];
      if (r() < 0.6) { P.round(62, FEET - 52, 34, 8, 3, P.pick(['#a8402f', '#4f7f5d', '#5a6fa0'])); P.round(130, FEET - 52, 34, 8, 3, P.pick(['#c9a43a', '#7a4a86', '#a8402f'])); }
    } else if (roofed) {
      for (const x of [34, 128, 222]) P.box(x - 3, FEET - 206, 6, 206, '#b9bfc1'); c.fillStyle = 'rgba(190,214,218,0.42)'; c.fillRect(37, FEET - 176, 88, 118); c.fillRect(131, FEET - 176, 88, 118); P.line('#d5dadb', 2, 37, FEET - 117, 219, FEET - 117); P.poly('#8d9698', 12, FEET - 204, 24, FEET - 216, 238, FEET - 216, 250, FEET - 204); P.box(12, FEET - 206, 238, 6, col);
      P.box(52, FEET - 46, 132, 8, '#a98a63'); P.box(52, FEET - 34, 132, 4, '#8d7350'); for (const x of [60, 170]) P.box(x, FEET - 40, 6, 40, '#8d9698'); P.lamp(2, (g) => { g.fillStyle = '#f6fbff'; g.fillRect(40, FEET - 202, 170, 4); }); pools.push([130, FEET - 90, 190, '#eaf2ff', 0.95, 2]); P.glow(128, FEET - 190, 130, '#eaf2ff', 2, 0.35); seat = [96, FEET - 46];
    } else {
      const chair = stop.notes.some((n) => n.lines[0] === 'ベンチを置きました。'); if (chair || r() < 0.7) { const x = 96; if (chair) { P.box(x, FEET - 40, 40, 7, '#a8402f'); P.box(x - 2, FEET - 84, 7, 84, '#7d5c3c'); P.box(x + 32, FEET - 40, 6, 40, '#7d5c3c'); P.round(x - 3, FEET - 86, 9, 34, 3, '#a8402f'); P.box(x + 62, FEET - 34, 38, 6, '#c9a43a'); P.box(x + 66, FEET - 30, 5, 30, '#8b6a48'); P.box(x + 90, FEET - 30, 5, 30, '#8b6a48'); } else { P.box(x - 26, FEET - 74, 128, 26, P.pick(['#3f6c9a', '#a8402f', '#4f7f5d'])); P.text(P.pick(['家具の サカエ', '印かん 名入れ', '学習塾 のびのび', 'そろばん教室']), x + 38, FEET - 55, 15, '#f6f0df', { weight: 800 }); P.box(x - 26, FEET - 42, 128, 7, '#d9d2bd'); for (const q of [x - 18, x + 90]) P.box(q, FEET - 74, 6, 74, '#7c8083'); } seat = [x + 10, FEET - (chair ? 40 : 42)]; }
      P.box(POLE + 132, 372, 7, FEET - 380, '#8d9294'); P.line('#8d9294', 5, POLE + 135, 376, POLE + 120, 356, POLE + 74, 352); P.poly('#d9dcd9', POLE + 88, 350, POLE + 46, 350, POLE + 52, 360, POLE + 86, 360); P.lamp(2, (g) => { g.fillStyle = '#fff3c8'; g.fillRect(POLE + 52, 358, 34, 5); }); P.glow(POLE + 68, 362, 90, '#fff0c0', 2, 0.6); pools.push([POLE + 56, FEET - 84, 320, '#ffe9b4', 1, 2]);
    }
    if (hut || roofed) pools.push([POLE + 70, FEET - 70, 290, hut ? '#ffe2a4' : '#eaf2ff', 0.7, 2]);
    // the pole
    const board = (x, y, w, h) => {
      P.box(x, y, w, h, '#f1eee2'); c.strokeStyle = '#6d7275'; c.lineWidth = 2; c.strokeRect(x, y, w, h); P.box(x, y, w, h * 0.2, col); const n = Math.min(9, Math.max(3, stop.here('weekday').length)); for (let i = 0; i < n; i++) { const ty = y + h * 0.29 + (i * h * 0.66) / n; for (let k = 0; k < 3; k++) P.box(x + 5 + (k * (w - 8)) / 3, ty, (w / 3 - 6) * (0.4 + r() * 0.6), 2.2, i === n - 1 ? '#c43c22' : '#5b574d'); }
      stop.notes.slice(0, 2).forEach((q, i) => { c.save(); c.translate(x + w * 0.5 + i * 6, y + h * (0.42 + i * 0.26)); c.rotate(0.06 - i * 0.13); P.box(-w * 0.32, 0, w * 0.62, h * 0.24, q.color ?? '#fbf8ef'); for (let k = 0; k < 3; k++) P.box(-w * 0.27, 5 + k * 5, w * (0.3 + r() * 0.2), 1.6, q.ink ?? '#4b473e'); c.restore(); });
    };
    if (old) {
      P.poly('#b3ada0', POLE - 26, FEET + 2, POLE + 26, FEET + 2, POLE + 17, FEET - 20, POLE - 17, FEET - 20); P.dot(POLE, FEET - 20, 17, 5, '#c9c4b8'); P.box(POLE - 3.5, FEET - 246, 7, 228, '#8d9294'); P.dot(POLE, FEET - 238, 35, 35, dark(col, 0.25)); P.dot(POLE, FEET - 238, 33, 33, '#f4f1e6'); P.dot(POLE, FEET - 238, 33, 33, 'rgba(0,0,0,0)'); c.save(); c.beginPath(); c.arc(POLE, FEET - 238, 32, 0, 7); c.clip(); P.box(POLE - 34, FEET - 250, 68, 24, col); c.restore(); P.text('バス', POLE, FEET - 231, 18, '#fff', { weight: 800 });
      P.box(POLE - 48, FEET - 198, 96, 28, '#f4f1e6'); c.strokeStyle = dark(col, 0.2); c.lineWidth = 2; c.strokeRect(POLE - 48, FEET - 198, 96, 28); P.text(stop.name, POLE, FEET - 178, 17, '#26231f', { weight: 800, max: 88 }); board(POLE - 36, FEET - 162, 72, 92); for (let i = 0; i < 9; i++) P.dot(POLE + (r() - 0.5) * 60, FEET - 262 + r() * 50, 1 + r() * 2.4, 1 + r() * 2, 'rgba(122,62,24,0.5)');
    } else {
      P.box(POLE - 40, FEET - 6, 80, 8, '#8d9294'); P.box(POLE - 38, FEET - 240, 5, 236, '#8d9698'); P.box(POLE + 33, FEET - 240, 5, 236, '#8d9698'); P.box(POLE - 46, FEET - 250, 92, 70, col); P.text(stop.name, POLE, FEET - 212, 19, '#fff', { weight: 800, max: 84 }); P.box(POLE - 40, FEET - 202, 26, 16, '#fff'); P.text(String(stop.line.no), POLE - 27, FEET - 189, 13, col, { weight: 800 }); P.text(`${stop.line.terminus} 行`, POLE - 10, FEET - 189, 10, '#fff', { align: 'left', max: 52 }); board(POLE - 40, FEET - 174, 80, 106);
      P.lamp(2, (g) => { g.fillStyle = light(col, 0.25); g.fillRect(POLE - 46, FEET - 250, 92, 70); g.fillStyle = '#fff'; g.font = `800 19px ${SANS}`; g.textAlign = 'center'; g.fillText(stop.name, POLE, FEET - 212, 84); });
    }
    // what somebody left behind hangs where it can be found
    const left = stop.notes.find((n) => n.title === '落とし物')?.lines[0] ?? '';
    const topY = FEET - (old ? 274 : 252);
    if (left.includes('手袋')) { P.round(POLE - 7, topY - 18, 15, 20, 6, '#c5372b'); P.round(POLE + 5, topY - 10, 7, 11, 3, '#c5372b'); P.box(POLE - 7, topY, 15, 5, '#8f2018'); } else if (left.includes('帽子')) { P.dot(POLE, topY - 1, 16, 13, '#7a4a86'); P.box(POLE - 16, topY - 2, 32, 7, '#5c3566'); P.dot(POLE, topY - 15, 5, 5, '#e9e2cf'); } else if (left.includes('長ぐつ')) { P.round(POLE + 44, FEET - 26, 11, 26, 3, '#3f7ab0'); P.round(POLE + 44, FEET - 10, 22, 11, 4, '#3f7ab0'); P.box(POLE + 44, FEET - 26, 11, 4, '#f4f1e6'); } else if (left.includes('傘')) { P.line('#2b3a5c', 6, POLE + 50, FEET - 6, POLE + 42, FEET - 74); P.line('#8b6a48', 3, POLE + 42, FEET - 74, POLE + 41, FEET - 88, POLE + 49, FEET - 90); } else if (left.includes('毛糸')) P.dot(POLE, topY, 14, 10, '#4f7f5d');
    // the cat somebody is looking for
    if (cat) {
      const fur = { 茶トラ: ['#cf8a42', '#9c5f28'], 黒: ['#2b2a2d', '#1b1a1d'], サバトラ: ['#8f9290', '#54585a'], 三毛: ['#efe8da', '#c9803a'] }[cat]; const [sx, sy] = seat ? [seat[0] + 14, seat[1]] : [POLE + 76, FEET];
      c.fillStyle = fur[0]; c.beginPath(); c.ellipse(sx, sy - 11, 12, 12, 0, 0, 7); c.fill(); c.beginPath(); c.ellipse(sx + 8, sy - 26, 8.6, 7.8, 0, 0, 7); c.fill(); P.poly(fur[0], sx + 1, sy - 30, sx + 3, sy - 39, sx + 8, sy - 32); P.poly(fur[0], sx + 9, sy - 32, sx + 14, sy - 39, sx + 16, sy - 29); P.line(fur[0], 5, sx - 10, sy - 5, sx - 16, sy - 7); for (let i = 0; i < 3; i++) P.line(fur[1], 2.6, sx - 9 + i * 6, sy - 21 + i, sx - 11 + i * 6, sy - 12); P.dot(sx + 6, sy - 26, 1.3, 1.6, '#f2e6a8'); P.dot(sx + 12, sy - 26, 1.3, 1.6, '#f2e6a8'); if (cat === '三毛') P.dot(sx + 4, sy - 30, 4, 3, '#33302e');
    }
    if (town && where.place !== '駅' && r() < 0.42) { const x = 700; P.round(x, FEET - 152, 74, 146, 4, P.pick(['#c5372b', '#2f5482', '#e9e6dc'])); P.box(x + 6, FEET - 144, 62, 66, '#dfe6e6'); for (let a = 0; a < 3; a++) for (let b = 0; b < 6; b++) { P.round(x + 9 + b * 10, FEET - 140 + a * 22, 7, 15, 2, P.pick(['#c5372b', '#4f7f5d', '#e0b43a', '#3f6c9a', '#6b4a35', '#f4f1e6'])); } P.box(x + 14, FEET - 38, 46, 15, '#26282b'); P.box(x + 56, FEET - 72, 8, 24, '#26282b'); P.lamp(2, (g) => { g.fillStyle = 'rgba(240,248,255,0.82)'; g.fillRect(x + 6, FEET - 144, 62, 66); for (let a = 0; a < 3; a++) for (let b = 0; b < 6; b++) { g.fillStyle = ['#c5372b', '#4f7f5d', '#e0b43a', '#3f6c9a', '#6b4a35'][(a * 2 + b) % 5]; g.fillRect(x + 9 + b * 10, FEET - 140 + a * 22, 7, 15); } }); pools.push([x + 37, FEET - 60, 130, '#dfeaff', 0.7, 2]); P.glow(x + 37, FEET - 110, 100, '#dfeaff', 2, 0.35); }

    }

    // ---- this side of the road ----
    if (town) { F.box(0, 880, W, 10, '#c9c5b9'); F.box(0, 890, W, 70, '#a9a496'); for (let i = 0; i < 12; i++) F.box(i * 84 + 20, 880, 2, 10, '#8f8b7f'); F.c.save(); F.c.globalAlpha = 0.35; for (let i = -4; i < 30; i++) F.line('#7d7869', 1.4, 450 + (i * 36 - 450), 890, 450 + (i * 36 - 450) * 1.12, 960); F.line('#7d7869', 1.4, 0, 918, W, 918); F.c.restore(); for (let x = 30; x < W; x += 174) { F.box(x, 850, 9, 64, '#d9d6cb'); F.box(x, 850, 3, 64, '#f4f2ea'); } F.box(0, 862, W, 7, '#e4e1d6'); F.box(0, 884, W, 6, '#e4e1d6'); }
    else { F.box(0, 884, W, 76, mix(grassy, '#4b4a36', 0.42)); for (let i = 0; i < 40; i++) F.dot(r() * W, 890 + r() * 60, 20 + r() * 40, 5 + r() * 9, mix(grassy, '#3f4230', r() * 0.6)); TF.grass(0, 900, W, 26, 340, mix(grassy, '#5a5a3e', 0.25)); TF.grass(0, 958, W, 54, 300, mix(grassy, '#4b4a36', 0.35)); if (season === 'autumn' || season === 'winter') { TF.susuki(810, 958, 150); TF.susuki(850, 960, 170); TF.susuki(40, 958, 120); } else for (let i = 0; i < 26; i++) F.dot(r() * W, 900 + r() * 40, 3.4, 3.4, F.pick(['#f4f0e0', '#e7c94a', '#d98aa6'])); }

    S.lamp = lamps.ground;
    S.lamp.forEach((low, i) => { for (const name of ['thing', 'stop']) { const c2 = low.c; c2.globalCompositeOperation = 'destination-out'; c2.drawImage(S[name].el, 0, 0, W, H); c2.globalCompositeOperation = 'source-over'; c2.drawImage(lamps[name][i].el, 0, 0, W, H); } });

    if (snowy) { snowOn(S.stop, scale, 9); const g = G.c; g.save(); g.globalAlpha = 0.86; G.box(0, HORIZON, W, 150, '#e9eef4'); g.globalAlpha = 0.5; for (let i = 0; i < 50; i++) G.dot(r() * W, 570 + r() * 130, 30 + r() * 60, 3 + r() * 5, r() < 0.5 ? '#cdd8e6' : '#ffffff'); g.globalAlpha = 0.72; for (let i = 0; i < 70; i++) { const y = ROAD + r() * 170; if (Math.abs(y - 757) > 12 && Math.abs(y - 837) > 12) G.dot(r() * W, y, 30 + r() * 80, 3 + r() * 5, '#e2e8f0'); } g.globalAlpha = 1; for (let x = 0; x < W; x += 14) G.dot(x, 706 + r() * 5, 16, 9 + r() * 4, '#e9eef4'); g.restore(); F.c.save(); F.c.globalCompositeOperation = 'source-atop'; F.c.globalAlpha = 0.82; F.box(0, 850, W, 110, '#e2e8f0'); F.c.restore(); for (let x = 0; x < W; x += 16) F.dot(x, 888 + r() * 5, 20, 10 + r() * 5, '#eef2f7'); }
    return { S, zone, sea, where, snowy, clocks, smoke, pools, ridges: ridgesOf(stop, zone, sea), town, hut, roofed };
  }

  globalThis.TEIRYUJO_SCENE = { build, sheet, ridgesPast, corner, seaAt, snowOn, zoneOf, W, H, HORIZON, FEET, ROAD, NEAR, POLE };
})();
