/*
 * 知らない町のバス停: the ride. The window of a bus that goes on to the next stop, and the one after that.
 * Three sheets of road pass by (the stop left behind, what lies between, the stop ahead), the mountains
 * behind them slower and the poles before them faster. Every sheet is painted while the bus stands.
 */
(() => {
  'use strict';
  const { stopOf, catAt, mulberry32 } = globalThis.TEIRYUJO;
  const { kit, mix, dark, light, SANS } = globalThis.TEIRYUJO_KIT;
  const { trees, parts, placeOf } = globalThis.TEIRYUJO_PLACES;
  const { build, sheet, ridgesPast, corner, seaAt, zoneOf, W, H, FEET, POLE } = globalThis.TEIRYUJO_SCENE;
  const { person, callOf } = globalThis.TEIRYUJO_PEOPLE;
  const { painter, hills, smooth } = globalThis.TEIRYUJO_LIGHT;
  const { calendar } = globalThis.TEIRYUJO_BOARD;
  const { adOf, fareOf } = globalThis.TEIRYUJO_WORDS;
  const MIN = 60000, REST = 3600, DRIVE = 8200, STEP = 860, LEG = STEP * 2, LOOK = 92;
  const WIN = { x: 40, y: 178, w: 820, h: 614, r: 46 }, ZOOM = WIN.w / 700, DROP = 772 - FEET * ZOOM;

  /** What is seen from the bus and from no stop: one thing between two stops, and always the same one at that hour. */
  function sightOf(from, zone, sea, snowy, ms) {
    const d = calendar.date(ms), h = d.getUTCHours(), md = (d.getUTCMonth() + 1) * 100 + d.getUTCDate(), r = mulberry32(from.number * 613 + h + d.getUTCDate() * 31), night = h < 6 || h >= 18, far = zone === 'field' || zone === 'forest', list = [];
    if (!night) { list.push('runner', 'dog'); if (md >= 101 && md <= 107 && zone !== 'forest') list.push('kites', 'kites'); if (snowy) list.push('snowman', 'snowman'); else if (zone === 'field' && !sea) list.push('scarecrows', 'scarecrows', 'train'); if (sea) list.push('gulls', 'gulls'); }
    else { if (far) list.push('eyes', 'eyes'); if (zone === 'field' && !sea) list.push('train'); if (!far) list.push('dog'); if (md >= 720 && md <= 831) list.push('fireworks', 'fireworks'); }
    list.push('cyclist'); if (!night) list.push('umbrella'); if (far) list.push('sofa'); if (far && night) list.push('bath'); if (!far) list.push('cats');
    return { kind: list[Math.floor(r() * list.length)], seed: Math.floor(r() * 1e8), at: 0.2 + r() * 0.5 };
  }

  /**
   * @param c the picture, 900 wide @param first the number of the stop where one got on @param bus the run
   * @param calm nothing slides past: one stop fades into the next
   */
  function ride(c, scale, first, bus, start, calm = false) {
    const SC = Math.min(1.3, scale), paint = painter(SC), sky = sheet(SC), live = sheet(SC), room = sheet(scale), base = mulberry32(first * 17 + bus.trip);
    const land = {}, line = stopOf(first).line, origin = stopOf(first), depart = bus.at - line.offsets[origin.at] * MIN;
    let a = null, b = null, leg = 0, legStart = start, season, tone = null, zoneAB, sight, poles = [], jobs = [], lit = '', ad = '', wants = false, swing = 0, speed = 0, last = start;
    /** The last stop of the line, or of this bus: some turn round half way. */
    const ends = (s) => s.last || (bus.mark === 'short' && s.at >= line.shortTurn);
    const at = (stop) => depart + line.offsets[stop.at] * MIN;
    const said = new Set(), calls = new Map(), call = (s) => { if (!calls.has(s.number)) calls.set(s.number, callOf(s, bus.trip, bus, season, zoneOf(s), s.name)); return calls.get(s.number); };
    const riders = [], seated = () => riders.filter((q) => q.to > (b ?? a).at || q.to === (b ?? a).at)[0];

    // ---- the sheets, one piece of work at a time ----
    function bake(name, scene, ms) {
      tone = paint.relight(scene, season, ms, line.seed, 'land');
      const s = (land[name] ??= sheet(SC)); s.c.clearRect(0, 0, W, H); s.c.drawImage(paint.under.el, 0, 0, W, H); s.snowy = scene.snowy;
      for (const q of [...Object.values(scene.S).flat()]) if (q?.el) q.el.width = 0; // phones count every sheet
    }
    const between = (from) => ({ ...from, number: from.number + 20011, notes: [], last: false });
    function plain(name, ms) {
      // The tall things that hide where one sheet ends and the next begins: a scene with nothing else in it.
      const S = { ground: sheet(SC), thing: sheet(SC), stop: sheet(SC), fore: sheet(SC) }, L = [sheet(SC), sheet(SC)], K = kit(S.thing.c, L.map((q) => q.c), mulberry32(a.number * 71 + 5)); K.season = season; K.clocks = [];
      const T = trees(K, season), za = zoneOf(a), zb = zoneOf(b);
      corner(K, T, parts(K, T, { season, name: a.name }), za, seaAt(a), 100); corner(K, T, parts(K, T, { season, name: b.name }), zb, seaAt(b), 400);
      if (land.a.snowy) globalThis.TEIRYUJO_SCENE.snowOn(S.thing, SC, 9);
      S.lamp = L; bake(name, { S, pools: [], clocks: [], ridges: [], town: za === 'town' || za === 'suburb', sea: false, snowy: false }, ms);
    }
    function paintSky(ms) { lit = Math.floor(ms / (2 * MIN)); const t = paint.relight(null, season, ms, line.seed, 'sky'); sky.c.drawImage(paint.under.el, 0, 0, W, H); sky.air = t.air; sky.night = t.night; }
    function prepare(ms) {
      const to = at(b);
      jobs = [
        () => { const q = between(a); bake('f', build(q, season, SC, null, true), to - MIN); },
        () => bake('b', build(b, season, SC, catAt(b.number)), to),
        () => plain('k', to - MIN),
      ];
      zoneAB = zoneOf(a); sight = sightOf(a, zoneAB, seaAt(a), !!land.a.snowy, ms);
      const r = mulberry32(a.number * 37 + 3), far = zoneAB === 'field' || zoneAB === 'forest'; poles = [];
      // Nothing may stand before the stop while the bus is standing there.
      for (let x = 1050; x < LEG * 1.45 - 200; x += 330 + r() * 260) poles.push({ x, kind: r() < 0.55 ? 'pole' : far ? 'bush' : r() < 0.5 ? 'sign' : 'tree', tint: r() });
      const plc = placeOf(b, zoneOf(b), seaAt(b)); ad = adOf(b, plc.place, plc.base, said);
    }
    function board(stop) {
      for (let i = riders.length - 1; i >= 0; i--) if (riders[i].to <= stop.at) riders.splice(i, 1);
      if (stop.number !== first) for (const who of call(stop).on) riders.push({ who, to: Math.min(line.count - 1, stop.at + 2 + (who.seed % 5)) });
    }

    // ---- the first stop ----
    season = calendar.season(start); a = origin; bake('a', build(a, season, SC, catAt(a.number)), bus.at); paintSky(start);
    for (let i = 0; i < 3; i++) riders.push({ who: { kind: ['work', 'granny', 'student', 'music', 'grandpa'][Math.floor(base() * 5)], seed: Math.floor(base() * 1e8), season, alone: true }, to: a.at + 1 + Math.floor(base() * 4) });
    b = stopOf(first + 1); prepare(start);
    drawRoom();

    /** How far along the leg, and how fast: the bus gathers speed, runs, brakes. */
    function run(t) {
      const q = Math.min(1, Math.max(0, (t - REST) / DRIVE)), up = 0.26, down = 0.3, v = 1 / (1 - up / 2 - down / 2);
      if (q < up) return [(v * q * q) / (2 * up), v * (q / up)];
      if (q < 1 - down) return [v * (q - up / 2), v];
      const z = 1 - q; return [1 - (v * z * z) / (2 * down), v * (z / down)];
    }

    const out = {
      get next() { return b; }, get wants() { return wants; }, get ad() { return ad; }, get resting() { return !!b && last - legStart < REST; }, get end() { return ends(b); },
      get fare() { return fareOf(line, origin.at, b ? b.at : a.at); }, get minutes() { return line.offsets[(b ?? a).at] - line.offsets[origin.at]; }, get night() { return sky.night; },
      ask() { wants = true; }, frame, clockAt, free() { paint.free(); for (const q of [sky, live, tinted, room, ...Object.values(land)]) q.el.width = 0; }, still: () => paintAt(last), get arrival() { return at(b); }, sight: () => sight, get speed() { return speed; },
    };
    /** The hour in the bus: the minutes between two stops go by while it drives. */
    function clockAt(real) {
      const [p] = run(real - legStart), from = Math.max(at(a), leg ? 0 : start), to = at(b);
      return from + (to - from) * p + Math.min(REST, real - legStart) * 0.4;
    }

    /** @param real a clock that only runs forward. Says 'arrived' when the doors open for somebody who has asked. */
    function frame(real) {
      let t = real - legStart; const dt = Math.min(60, real - last); last = real;
      if (t > REST + DRIVE) {
        if (wants || ends(b)) { return 'arrived'; }
        const old = land.a; land.a = land.b; land.b = old; a = b; b = stopOf(a.number + 1); leg++; legStart = real; t = 0; board(a); prepare(at(a)); drawRoom();
      }
      // Heavy work is done while the bus stands. If a phone is slow, the bus waits for it.
      if (jobs.length && t > 500) { jobs.shift()(); if (jobs.length || t > REST) legStart = Math.max(legStart, real - Math.min(t, REST - 300)); if (!jobs.length) tone = null; }
      paintAt(real, dt); return '';
    }
    function paintAt(real, dt = 0) {
      const t = real - legStart, ms = clockAt(real), [p, v] = run(t), cam = calm ? 0 : p * LEG, was = speed; speed = calm ? 0 : v;
      swing += ((was - speed) * 9 - swing * 0.09) * Math.min(1, dt / 16) * 0.5;
      if (Math.floor(ms / (2 * MIN)) !== lit && (t < REST || p > 0.45)) paintSky(ms);
      const bump = calm ? 0 : v * (Math.sin(real * 0.021) * 0.9 + Math.sin(real * 0.0083) * 1.3 + (Math.sin(real * 0.0019) > 0.97 ? 3 : 0));
      c.save(); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
      c.beginPath(); c.roundRect(WIN.x, WIN.y, WIN.w, WIN.h, WIN.r); c.clip();
      c.translate(WIN.x, DROP + bump); c.scale(ZOOM, ZOOM); c.translate(-LOOK, 0);
      c.drawImage(sky.el, 0, 0, W, H); hills(c, ridgesPast(a, b, calm ? (p > 0.5 ? 1 : 0) : p), season, false, sky.air);
      const lay = (s, x, soft) => { if (!s || cam + LOOK > x + W || cam + LOOK + 700 < x) return; if (!soft) { c.drawImage(s.el, x - cam, 0, W, H); return; } feather(s); c.drawImage(s.el, x - cam, 0, W, H); };
      if (calm) c.drawImage((p > 0.5 ? land.b : land.a).el, 0, 0, W, H);
      else {
        if (sight?.kind === 'train' || sight?.kind === 'fireworks' || sight?.kind === 'kites') behind(real, cam, p);
        lay(land.a, 0); if (land.k) post(0, STEP - cam - 74); if (jobs.length < 3) lay(land.f, STEP, true); if (land.k) post(1, LEG - cam - 74); if (jobs.length < 2) lay(land.b, LEG, true);
      }
      alive(real, t, cam, p); if (land.a.snowy && sky.air.grey > 0.3) flakes(real, v);
      // the light of the bus lies on the edge of the road
      if (sky.night > 0.3) { const g = c.createLinearGradient(0, 610, 0, 720); g.addColorStop(0, 'rgba(255,214,140,0)'); g.addColorStop(1, 'rgba(255,214,140,0.42)'); c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = sky.night * 0.6; c.fillStyle = g; c.fillRect(LOOK, 610, 720, 110); c.restore(); }
      if (!calm) before(cam); if (calm && p > 0 && p < 1) { c.globalAlpha = 1 - Math.min(1, Math.abs(p - 0.5) * 5); c.fillStyle = sky.air.mid; c.fillRect(0, 0, W, H); c.globalAlpha = 1; }
      c.restore(); inside(real);
    }
    /** The left edge of a sheet runs out softly, once. */
    function feather(s) { if (s.soft === a.number) return; s.soft = a.number; const g = s.c.createLinearGradient(0, 0, 40, 0); g.addColorStop(0, '#000'); g.addColorStop(1, 'rgba(0,0,0,0)'); s.c.save(); s.c.globalCompositeOperation = 'destination-out'; s.c.fillStyle = g; s.c.fillRect(0, 0, 40, H); s.c.restore(); }
    /** One of the two tall things: `at` is where its left edge comes to stand. */
    function post(i, x) { if (x < LOOK - 260 || x > LOOK + 760) return; const k = land.k.el.height / H, sx = i * 300 + 40; c.drawImage(land.k.el, sx * k, 0, 240 * k, H * k, x - 60, 0, 240, H); }

    // ---- what lives out there ----
    function alive(real, t, cam, p) {
      const m = live.c; m.globalCompositeOperation = 'source-over'; m.globalAlpha = 1; m.clearRect(0, 0, W, H); let any = false;
      const put = (who, x, step, dir, wave = 0) => { if (x < LOOK - 80 || x > LOOK + 780) return; any = true; person(m, who, x, FEET + 1, step, dir, wave); };
      if (p < 0.5 && (leg > 0 || t > 0)) {
        const q = call(a), from = calm ? 0 : -cam;
        if (leg > 0) q.on.forEach((who, i) => { const go = Math.max(0, t - 500 - i * 260) * 0.085, x = POLE + 54 + i * 45 - go; if (x > 40 && t < REST) put(who, from + x, go ? go * 0.113 : 0, -1); });
        q.off.forEach((who, i) => { const d = Math.max(0, t - 700 - i * 800) * 0.075, x = 690 - i * 18 + who.side * d; if (t > 700 + i * 800) put(who, from + x, d * 0.113, who.side); });
      }
      if (p > 0.5) call(b).on.forEach((who, i) => put(who, (calm ? 0 : LEG - cam) + POLE + 54 + i * 45, 0, p > 0.93 ? -1 : who.look));
      if (!calm && sight) { any = true; seen(m, real, t, cam, p); }
      if (any) c.drawImage(inLight(m.canvas), 0, 0, W, H);
      if ((sight?.kind === 'sofa' || sight?.kind === 'bath') && sky.night > 0.3) { // their own light, over the dark
        const [x, y, q, col] = sight.kind === 'sofa' ? [STEP + 514 - cam, FEET - 128, 150, '255,214,130'] : [STEP + 400 - cam, FEET - 12, 120, '255,140,60'], g = c.createRadialGradient(x, y, 4, x, y, q); g.addColorStop(0, `rgba(${col},0.75)`); g.addColorStop(0.25, `rgba(${col},0.32)`); g.addColorStop(1, `rgba(${col},0)`); c.fillStyle = g; c.fillRect(x - q, y - q, q * 2, q * 2);
      }
      if (sight?.kind === 'eyes') { const x = STEP + 300 - cam; for (const [dx, y, s] of [[0, 612, 1], [64, 622, 0.8], [250, 606, 1.1]]) { const blink = Math.sin(real * 0.004 + dx) > 0.94; if (blink) continue; c.fillStyle = '#e8f7a0'; for (const e of [0, 11 * s]) { c.beginPath(); c.arc(x + dx + e, y, 2.6 * s, 0, 7); c.fill(); } } }
    }
    const tinted = sheet(SC);
    /** The living things in the light of the hour (a little brighter than the road: somebody has a lamp). */
    function inLight(el) {
      const q = tinted.c; q.globalCompositeOperation = 'copy'; q.drawImage(el, 0, 0, W, H); q.globalCompositeOperation = 'multiply'; q.fillStyle = mix(sky.air.mul, '#ffe9b4', 0.3 * sky.night); q.fillRect(0, 380, W, 400); q.globalCompositeOperation = 'destination-in'; q.drawImage(el, 0, 0, W, H); return tinted.el;
    }
    function seen(m, real, t, cam, p) {
      const s = sight.seed, base2 = -cam;
      if (sight.kind === 'runner' || sight.kind === 'dog') {
        // Somebody runs along from the stop, as long as the legs can keep up.
        const go = Math.max(0, t - REST - 250), far = Math.min(1080, go * 0.21 + Math.min(go, 2600) ** 2 * 0.00002), x = base2 + 560 + far, on = far < 1080 && go > 0;
        if (x < LOOK - 60 || x > LOOK + 800) return;
        if (sight.kind === 'runner') person(m, { kind: 'child', seed: s, season }, x, FEET + 1, on ? go * 0.021 : 0, 1, go ? real * 0.012 : 0); else dog(m, x, FEET + 2, go ? go * 0.028 : 0, on, s);
      } else if (sight.kind === 'cyclist') { const x = base2 + STEP + 200 + Math.max(0, t - REST) * 0.075; bicycle(m, x, FEET + 3, t * 0.012, s); }
      else if (sight.kind === 'scarecrows') for (let i = 0; i < 4; i++) scarecrow(m, base2 + STEP + 170 + i * 150, 640, i, s);
      else if (sight.kind === 'snowman') { const x = base2 + STEP + 420, y = FEET - 4; m.fillStyle = '#eef3f8'; for (const [dy, r] of [[-24, 28], [-66, 20]]) { m.beginPath(); m.arc(x, y + dy, r, 0, 7); m.fill(); } m.fillStyle = '#2b2a2d'; for (const d of [2, 12]) { m.beginPath(); m.arc(x - 8 + d, y - 70, 2.2, 0, 7); m.fill(); } m.fillStyle = '#c9722f'; m.beginPath(); m.moveTo(x - 1, y - 66); m.lineTo(x - 20, y - 62); m.lineTo(x - 1, y - 61); m.fill(); m.fillStyle = ['#c5372b', '#3f6c9a', '#e0b43a'][s % 3]; m.fillRect(x - 18, y - 52, 36, 7); m.fillRect(x + 6, y - 50, 8, 22); m.strokeStyle = '#6d5443'; m.lineWidth = 3; const w = Math.sin(real * 0.006) * 7; m.beginPath(); m.moveTo(x + 24, y - 34); m.lineTo(x + 46, y - 58 + (p > 0.3 ? w : 0)); m.moveTo(x - 24, y - 34); m.lineTo(x - 44, y - 40); m.stroke(); }
      else if (sight.kind === 'gulls') for (let i = 0; i < 6; i++) { const x = LOOK + 120 + i * 96 + Math.sin(real * 0.0009 + i) * 46 - (cam * 0.12) % 90, y = 400 + (i % 3) * 38 + Math.sin(real * 0.0017 + i * 2) * 16, f = Math.sin(real * 0.012 + i * 1.7) * 9; m.strokeStyle = '#f6f6f2'; m.lineWidth = 4; m.lineCap = 'round'; m.beginPath(); m.moveTo(x - 20, y - f); m.quadraticCurveTo(x - 8, y - 8, x, y); m.quadraticCurveTo(x + 8, y - 8, x + 20, y - f); m.stroke(); }
      else if (sight.kind === 'umbrella') { const x = base2 + STEP + 260 + p * 520, y = FEET - 26 - Math.abs(Math.sin(real * 0.0021)) * 34, spin = real * 0.0026; m.save(); m.translate(x, y); m.rotate(spin); m.fillStyle = ['#c5372b', '#e0b43a', '#3f6c9a'][s % 3]; m.beginPath(); m.arc(0, 0, 38, Math.PI, 0); for (let i = 0; i < 4; i++) m.quadraticCurveTo(28.5 - i * 19, -9, 19 - i * 19, 0); m.fill(); m.strokeStyle = dark(['#c5372b', '#e0b43a', '#3f6c9a'][s % 3], 0.25); m.lineWidth = 2; for (const k of [-17, 0, 17]) { m.beginPath(); m.moveTo(0, -38); m.quadraticCurveTo(k * 0.9, -26, k, -5); m.stroke(); } m.strokeStyle = '#4a4038'; m.lineWidth = 3.5; m.lineCap = 'round'; m.beginPath(); m.moveTo(0, -44); m.lineTo(0, 36); m.arc(-6, 36, 6, 0, Math.PI); m.stroke(); m.restore(); person(m, { kind: 'grandpa', seed: s, season }, x - 190, FEET + 1, real * 0.012, 1); }
      else if (sight.kind === 'sofa') {
        // A sofa out in the open, with its lamp on, and somebody at home there.
        const x = base2 + STEP + 420, y = FEET - 2, col = ['#a8402f', '#4f7f5d', '#8a6a9a'][s % 3]; m.fillStyle = '#4a3a30'; for (const d of [-58, 52]) m.fillRect(x + d, y - 8, 7, 9); m.fillStyle = dark(col, 0.14); m.beginPath(); m.roundRect(x - 66, y - 78, 132, 60, 16); m.fill(); m.fillStyle = col; m.beginPath(); m.roundRect(x - 60, y - 40, 120, 32, 9); m.fill();
        m.fillStyle = '#3c4a5e'; m.beginPath(); m.roundRect(x - 34, y - 48, 50, 15, 7); m.fill(); m.fillRect(x + 4, y - 40, 11, 38); m.fillStyle = '#e8e1cf'; m.beginPath(); m.roundRect(x - 40, y - 84, 27, 42, 9); m.fill(); m.fillStyle = '#e6bd98'; m.beginPath(); m.ellipse(x - 25, y - 96, 11, 12, 0, 0, 7); m.fill(); m.fillStyle = '#5b5148'; m.beginPath(); m.arc(x - 26, y - 99, 12, Math.PI, 0); m.fill(); m.fillStyle = '#f5f1e4'; m.beginPath(); m.moveTo(x - 16, y - 76); m.lineTo(x + 2, y - 84); m.lineTo(x + 6, y - 58); m.lineTo(x - 12, y - 52); m.fill();
        for (const d of [-72, 56]) { m.fillStyle = dark(col, 0.06); m.beginPath(); m.roundRect(x + d, y - 54, 18, 48, 8); m.fill(); } m.fillStyle = '#4a4038'; m.fillRect(x + 92, y - 122, 4, 122); m.fillRect(x + 80, y - 3, 28, 5); m.fillStyle = '#ffdf8c'; m.beginPath(); m.moveTo(x + 82, y - 146); m.lineTo(x + 106, y - 146); m.lineTo(x + 118, y - 114); m.lineTo(x + 70, y - 114); m.fill();
      } else if (sight.kind === 'bath') {
        const x = base2 + STEP + 400, y = FEET - 2; m.fillStyle = '#e07a35'; for (const d of [-14, 0, 13]) { m.beginPath(); m.moveTo(x + d - 8, y); m.quadraticCurveTo(x + d - 6, y - 14, x + d + Math.sin(real * 0.01 + d) * 3, y - 22); m.quadraticCurveTo(x + d + 7, y - 12, x + d + 8, y); m.fill(); } m.fillStyle = '#8d8a84'; for (const d of [-36, 24]) m.fillRect(x + d, y - 16, 13, 17);
        m.fillStyle = '#e6bd98'; m.beginPath(); m.ellipse(x, y - 98, 14, 15, 0, 0, 7); m.fill(); m.fillStyle = '#f7f4ea'; m.beginPath(); m.roundRect(x - 13, y - 119, 26, 9, 4); m.fill(); m.strokeStyle = '#3a2f2a'; m.lineWidth = 2; m.beginPath(); m.arc(x - 5, y - 98, 3, 0, Math.PI); m.moveTo(x + 9, y - 98); m.arc(x + 6, y - 98, 3, 0, Math.PI); m.stroke(); m.fillStyle = '#5c7180'; m.fillRect(x - 36, y - 88, 72, 72); m.fillStyle = '#465965'; for (const d of [-88, -64, -40]) m.fillRect(x - 39, y + d, 78, 5);
        for (let i = 0; i < 5; i++) { const q = (real * 0.00022 + i / 5) % 1; m.globalAlpha = 0.34 * (1 - q); m.fillStyle = '#fff'; m.beginPath(); m.arc(x - 22 + i * 11 + Math.sin(q * 6 + i) * 9, y - 104 - q * 96, 9 + q * 17, 0, 7); m.fill(); } m.globalAlpha = 1;
      } else if (sight.kind === 'cats') for (let i = 0; i < 5; i++) {
        // Five cats wait at the kerb as people do; one of them turns its head after the bus.
        const x = base2 + STEP + 220 + i * 74, y = FEET + 1, col = ['#c8803e', '#f0ebe0', '#3a3a40', '#8a8580', '#c9a878'][(i + s) % 5], turn = i === s % 5 ? Math.max(-6, Math.min(6, (LOOK + 400 - x) * 0.03)) : 0, w = Math.sin(real * 0.003 + i * 2) * 8; m.strokeStyle = col; m.lineWidth = 6; m.lineCap = 'round'; m.beginPath(); m.moveTo(x + 12, y - 6); m.quadraticCurveTo(x + 32, y - 6, x + 28 + w, y - 26); m.stroke(); m.fillStyle = col; m.beginPath(); m.ellipse(x, y - 18, 15, 19, 0, 0, 7); m.fill(); m.beginPath(); m.ellipse(x + turn, y - 42, 13, 11, 0, 0, 7); m.fill(); for (const d of [-1, 1]) { m.beginPath(); m.moveTo(x + turn + d * 12, y - 45); m.lineTo(x + turn + d * 11, y - 60); m.lineTo(x + turn + d * 2, y - 51); m.fill(); } m.fillStyle = col === '#3a3a40' ? '#ffe06a' : '#26231f'; for (const d of [-5, 5]) { m.beginPath(); m.arc(x + turn * 1.4 + d, y - 43, 2, 0, 7); m.fill(); } }
      else if (sight.kind === 'kites') { const x = base2 + STEP + 400; person(m, { kind: 'child', seed: s, season }, x, FEET + 1, 0, 1, 0.4); person(m, { kind: 'grandpa', seed: s + 5, season }, x - 60, FEET + 1, 0, 1); }
    }
    function dog(m, x, y, step, runs, s) {
      const col = ['#c89a5e', '#f0e6d2', '#5a4634', '#d9b27c'][s % 4], q = Math.sin(step) * 11, up = runs ? -Math.abs(Math.sin(step)) * 7 : 0; m.save(); m.translate(x, y + up); m.strokeStyle = dark(col, 0.15); m.lineWidth = 6; m.lineCap = 'round';
      for (const [px, d] of [[-20, q], [-14, -q], [16, -q], [22, q]]) { m.beginPath(); m.moveTo(px, -22); m.lineTo(px + d, -2 - up); m.stroke(); }
      m.fillStyle = col; m.beginPath(); m.ellipse(0, -30, 29, 13, 0, 0, 7); m.fill(); m.beginPath(); m.ellipse(32, -44, 13, 11, 0, 0, 7); m.fill(); m.beginPath(); m.roundRect(38, -44, 16, 9, 4); m.fill(); m.fillStyle = dark(col, 0.3); m.beginPath(); m.moveTo(24, -52); m.lineTo(27, -64); m.lineTo(34, -53); m.fill(); m.fillStyle = '#26231f'; m.beginPath(); m.arc(37, -47, 1.9, 0, 7); m.arc(54, -42, 2.6, 0, 7); m.fill(); if (runs) { m.fillStyle = '#d8707a'; m.beginPath(); m.roundRect(42, -36, 6, 9, 3); m.fill(); }
      m.strokeStyle = col; m.lineWidth = 7; m.beginPath(); m.moveTo(-26, -34); m.quadraticCurveTo(-40, -44, -37 + Math.sin(step * 1.3) * 5, -58); m.stroke(); m.fillStyle = '#b7382c'; m.fillRect(19, -40, 5, 13); m.restore();
    }
    function bicycle(m, x, y, turn, s) {
      m.save(); m.translate(x, y); m.lineCap = 'round'; const col = ['#8b3d34', '#3e5d7a', '#406b55'][s % 3]; m.strokeStyle = '#2f3338'; m.lineWidth = 3.4; for (const w of [-36, 36]) { m.beginPath(); m.arc(w, -26, 24, 0, 7); m.stroke(); }
      const foot = [Math.cos(turn) * 9 - 2, -26 + Math.sin(turn) * 9]; m.strokeStyle = col; m.lineWidth = 5; m.beginPath(); m.moveTo(-36, -26); m.lineTo(-14, -62); m.lineTo(26, -62); m.lineTo(36, -26); m.moveTo(-14, -62); m.lineTo(-2, -26); m.lineTo(26, -62); m.moveTo(26, -62); m.lineTo(24, -78); m.lineTo(34, -80); m.stroke();
      m.strokeStyle = '#3c4a5e'; m.lineWidth = 11; m.beginPath(); m.moveTo(-14, -74); m.lineTo(8, -56); m.lineTo(...foot); m.stroke(); m.fillStyle = ['#a07a3c', '#6a4a3e', '#4d5a4c'][s % 3]; m.beginPath(); m.moveTo(-24, -72); m.lineTo(-2, -122); m.lineTo(14, -116); m.lineTo(0, -68); m.fill(); m.strokeStyle = dark(['#a07a3c', '#6a4a3e', '#4d5a4c'][s % 3], 0.15); m.lineWidth = 8; m.beginPath(); m.moveTo(6, -112); m.lineTo(18, -92); m.lineTo(32, -82); m.stroke();
      m.fillStyle = '#e6bd98'; m.beginPath(); m.ellipse(12, -134, 11, 12, 0, 0, 7); m.fill(); m.fillStyle = '#5d5548'; m.beginPath(); m.ellipse(11, -140, 13, 8, 0, Math.PI, 0); m.fill(); m.fillRect(10, -141, 18, 3.5); m.strokeStyle = ['#b8412d', '#e0b43a', '#e9e2cf'][s % 3]; m.lineWidth = 7; m.beginPath(); m.moveTo(2, -121); m.quadraticCurveTo(-16, -122, -34, -116 + Math.sin(turn * 2) * 5); m.stroke();
      m.fillStyle = '#a98a63'; m.fillRect(-52, -70, 30, 6); m.fillStyle = '#e9e6da'; m.save(); m.translate(-38, -70); m.rotate(-0.08); m.fillRect(-9, -30, 7, 30); m.fillRect(1, -34, 7, 34); m.fillStyle = '#6c8f4e'; m.fillRect(-11, -42, 11, 13); m.fillRect(-1, -47, 11, 14); m.restore(); m.restore();
    }
    /** Four in a row, and the last one looks after the bus. */
    function scarecrow(m, x, y, i, s) {
      m.strokeStyle = '#7d5c3c'; m.lineWidth = 5; m.lineCap = 'round'; m.beginPath(); m.moveTo(x, y); m.lineTo(x, y - 74); m.moveTo(x - 34, y - 58 - (i === 3 ? 18 : 0)); m.lineTo(x, y - 56); m.lineTo(x + 34, y - 58 - (i > 1 ? 16 : 0)); m.stroke(); const col = ['#3f6c9a', '#a8402f', '#e0b43a', '#4f7f5d'][(i + s) % 4]; m.fillStyle = col; m.beginPath(); m.moveTo(x - 24, y - 66); m.lineTo(x + 24, y - 66); m.lineTo(x + 17, y - 22); m.lineTo(x - 17, y - 22); m.fill();
      m.fillStyle = '#efe6d2'; m.beginPath(); m.arc(x, y - 82, 14, 0, 7); m.fill(); m.fillStyle = '#26231f'; for (const d of [-5, 5]) { m.beginPath(); m.arc(x + d + (i === 3 ? 4 : 0), y - 83, 1.8, 0, 7); m.fill(); } m.strokeStyle = '#26231f'; m.lineWidth = 1.8; m.beginPath(); m.moveTo(x - 4 + (i === 3 ? 4 : 0), y - 76); m.lineTo(x + 4 + (i === 3 ? 4 : 0), y - 76); m.stroke(); m.fillStyle = '#c9a45c'; m.beginPath(); m.moveTo(x - 23, y - 88); m.lineTo(x, y - 108); m.lineTo(x + 23, y - 88); m.fill();
    }
    /** Far away: over the fields, under the sky. */
    function behind(real, cam, p) {
      if (sight.kind === 'train') {
        const x = LOOK - 260 + (p * 2.1 - 0.35) * 760, n = 4; c.fillStyle = mix('#7d7a6e', sky.air.mul, 0.55); c.fillRect(0, 546, W, 26);
        for (let i = 0; i < n; i++) { c.fillStyle = mix(['#e9e4d2', '#d2dcdc'][sight.seed % 2], sky.air.mul, 0.45); c.beginPath(); c.roundRect(x + i * 88, 518, 85, 28, 3); c.fill(); c.fillStyle = line.city.color; c.fillRect(x + i * 88, 538, 85, 5); c.fillStyle = sky.night > 0.35 ? '#ffe6a0' : '#5a6d78'; for (let k = 0; k < 6; k++) c.fillRect(x + i * 88 + 6 + k * 13, 523, 9, 9); }
      } else if (sight.kind === 'kites') {
        const x0 = STEP + 400 - cam; [[150, 300, '#c5372b'], [60, 350, '#3f6c9a'], [250, 370, '#e0b43a']].forEach(([dx, y0, col], i) => { const x = x0 + dx + Math.sin(real * 0.0012 + i * 2) * 14, y = y0 + Math.cos(real * 0.0016 + i) * 12; c.strokeStyle = 'rgba(60,64,74,0.55)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x - dx * 0.3, 560, x0 + 14, 600); c.stroke(); c.save(); c.translate(x, y); c.rotate(0.2 + Math.sin(real * 0.002 + i) * 0.1); c.fillStyle = '#f6f1e2'; c.fillRect(-19, -25, 38, 50); c.fillStyle = col; c.beginPath(); c.arc(0, -4, 11, 0, 7); c.fill(); c.strokeStyle = '#f6f1e2'; c.lineWidth = 4; c.beginPath(); c.moveTo(-10, 25); c.quadraticCurveTo(-18, 50, -8 + Math.sin(real * 0.006 + i) * 8, 76); c.moveTo(10, 25); c.quadraticCurveTo(6, 52, 14 + Math.sin(real * 0.006 + i) * 8, 76); c.stroke(); c.restore(); });
      } else { const k = Math.floor(real / 1900), q = (real % 1900) / 1900, r = mulberry32(k), x = LOOK + 140 + r() * 420, y = 330 + r() * 70, col = ['#ffb86a', '#ff8fa3', '#a9d8ff', '#ffe98a'][Math.floor(r() * 4)]; c.fillStyle = col; for (let i = 0; i < 40; i++) { const an = i * 0.7854 / 1.25, d = (i % 2 ? 42 : 24) * Math.sqrt(q) * 1.6; c.globalAlpha = Math.max(0, 1 - q * 1.15); c.beginPath(); c.arc(x + Math.cos(an) * d, y + Math.sin(an) * d + q * q * 22, 2.4, 0, 7); c.fill(); } c.globalAlpha = 1; }
    }
    /** Close to the glass: gone as soon as they come. */
    function before(cam) {
      for (const q of poles) {
        const x = LOOK + q.x - cam * 1.45 - LOOK; if (x < LOOK - 120 || x > LOOK + 860) continue; const night = 1 - sky.night * 0.78, tint = (col) => mix('#0d1428', col, night);
        if (q.kind === 'pole') { c.fillStyle = tint('#7d766b'); c.fillRect(x - 9, 0, 18, 760); c.fillStyle = tint('#655f56'); c.fillRect(x + 3, 0, 6, 760); if (q.tint < 0.5) { c.fillStyle = tint('#e9dfc4'); c.fillRect(x - 15, 470, 30, 104); c.fillStyle = tint('#a8402f'); c.fillRect(x - 10, 480, 20, 40); } }
        else if (q.kind === 'sign') { c.fillStyle = tint('#9da3a4'); c.fillRect(x - 4, 420, 8, 340); c.fillStyle = tint(q.tint < 0.5 ? '#2c5c9c' : '#e7e3d8'); c.beginPath(); c.arc(x, 410, 34, 0, 7); c.fill(); c.strokeStyle = tint('#c33b2c'); c.lineWidth = 9; c.beginPath(); c.arc(x, 410, 29, 0, 7); c.stroke(); }
        else if (q.kind === 'tree') { c.fillStyle = tint('#5d4d40'); c.fillRect(x - 13, 330, 26, 430); const col = season === 'winter' ? '#4c6350' : season === 'autumn' ? '#c08a3a' : '#5f8a4c'; for (const [dx, dy, r] of [[0, 300, 100], [-68, 350, 66], [64, 344, 74], [16, 226, 74]]) { c.fillStyle = tint(dx < 0 ? dark(col, 0.12) : col); c.beginPath(); c.arc(x + dx, dy, r, 0, 7); c.fill(); } }
        else { const col = land.a.snowy ? '#dfe7ef' : season === 'winter' ? '#9a8d62' : '#5f7d47'; for (const [dx, r] of [[-54, 40], [0, 58], [56, 44]]) { c.fillStyle = tint(dx ? dark(col, 0.14) : col); c.beginPath(); c.arc(x + dx, 742, r, 0, 7); c.fill(); } }
      }
    }
    function flakes(real, v) { const r = mulberry32(5); c.fillStyle = mix('#ffffff', '#aab4d6', sky.night * 0.6); c.globalAlpha = 0.85; for (let i = 0; i < 70; i++) { const s = 0.5 + r() * 0.8, x = LOOK + ((((r() * 760 - real * (0.02 + v * 0.34) * s) % 760) + 760) % 760), y = 180 + ((r() * 620 + real * 0.05 * s) % 620); c.beginPath(); c.ellipse(x, y, 1.4 + s * 1.9 + v * 5, 1.4 + s * 1.6, 0, 0, 7); c.fill(); } c.globalAlpha = 1; }

    // ---- this side of the glass ----
    /** What does not move: walls, frame, the seat in front and who sits in it. */
    function drawRoom() {
      const q = room.c, old = line.revised < 2010, wall = old ? '#d8ccb0' : '#d5d8d4', col = line.city.color; q.globalCompositeOperation = 'source-over'; q.clearRect(0, 0, W, H);
      const g = q.createLinearGradient(0, 0, 0, H); g.addColorStop(0, light(wall, 0.35)); g.addColorStop(0.2, wall); g.addColorStop(1, dark(wall, 0.2)); q.fillStyle = g; q.fillRect(0, 0, W, H);
      q.fillStyle = dark(wall, 0.14); for (const x of [13, 881]) q.fillRect(x, 160, 3, 640);
      q.fillStyle = dark(wall, 0.62); q.beginPath(); q.roundRect(WIN.x - 13, WIN.y - 13, WIN.w + 26, WIN.h + 26, WIN.r + 12); q.fill(); q.fillStyle = '#23282c'; q.beginPath(); q.roundRect(WIN.x - 7, WIN.y - 7, WIN.w + 14, WIN.h + 14, WIN.r + 7); q.fill();
      q.fillStyle = light(wall, 0.42); q.fillRect(0, 818, W, 13); q.fillStyle = dark(wall, 0.34); q.fillRect(0, 831, W, 5);
      q.globalCompositeOperation = 'destination-out'; q.beginPath(); q.roundRect(WIN.x, WIN.y, WIN.w, WIN.h, WIN.r); q.fill(); q.globalCompositeOperation = 'source-over';
      // after dark the lamps in the ceiling are yellow
      if (sky.night > 0.2) { q.globalCompositeOperation = 'source-atop'; q.globalAlpha = 0.4 * sky.night; q.fillStyle = '#a8763a'; q.fillRect(0, 0, W, H); q.globalAlpha = 1; q.globalCompositeOperation = 'source-over'; }
      // the upper pane slides open, and has been open a finger wide since the summer
      q.fillStyle = '#23282c'; q.fillRect(WIN.x, 292, WIN.w, 9); q.fillRect(WIN.x + 404, WIN.y, 11, 118); q.fillStyle = 'rgba(255,255,255,0.3)'; q.fillRect(WIN.x, 292, WIN.w, 2); q.fillStyle = '#9ba2a4'; q.beginPath(); q.roundRect(WIN.x + 380, 250, 14, 30, 4); q.fill();
      q.save(); q.beginPath(); q.roundRect(WIN.x, WIN.y, WIN.w, WIN.h, WIN.r); q.clip(); q.fillStyle = 'rgba(255,255,255,0.055)'; for (const [x, w] of [[150, 84], [262, 26], [620, 130]]) { q.beginPath(); q.moveTo(x, 800); q.lineTo(x + 250, 170); q.lineTo(x + 250 + w, 170); q.lineTo(x + w, 800); q.fill(); } q.restore();
      // whoever sits in front
      const s = seated(); if (s) { q.save(); q.beginPath(); q.rect(0, 150, W, H); q.clip(); person(q, { ...s.who, alone: true }, 742, 1112, 0, 1); q.restore(); q.save(); q.beginPath(); q.rect(0, 560, W, 400); q.clip(); q.translate(742, 1130); q.scale(2.75, 2.75); person(q, { ...s.who, alone: true }, 0, 0, 0, 1); q.restore(); }
      const cloth = mix(col, '#4a4d58', 0.35); const back = (x, w, y) => { q.fillStyle = dark(cloth, 0.42); q.beginPath(); q.roundRect(x - 7, y - 5, w + 14, H, 36); q.fill(); q.fillStyle = cloth; q.beginPath(); q.roundRect(x, y, w, H, 32); q.fill(); q.save(); q.clip(); q.fillStyle = light(cloth, 0.16); for (let i = 0; i < 40; i++) { const px = x + ((i * 53) % w), py = y + 20 + ((i * 37) % 170); q.fillRect(px, py, 12, 4); q.fillRect(px + 4, py + 9, 12, 4); } q.restore(); q.fillStyle = '#d9b13c'; q.beginPath(); q.roundRect(x + w * 0.16, y - 17, w * 0.68, 13, 6); q.fill(); };
      back(520, 172, 848); back(18, 236, 878);
      // the button, on the wall between the seats
      q.fillStyle = '#2b2e33'; q.beginPath(); q.roundRect(284, 850, 206, 92, 18); q.fill();
    }
    function inside(real) {
      const n = sky.night; c.drawImage(room.el, 0, 0, W, H);
      if (n > 0.2) { c.globalAlpha = 0.13 * n; c.fillStyle = '#ffe2a4'; c.save(); c.beginPath(); c.roundRect(WIN.x, WIN.y, WIN.w, WIN.h, WIN.r); c.clip(); c.fillRect(WIN.x, WIN.y, WIN.w, 26); for (const x of [180, 520]) { c.beginPath(); c.moveTo(x, 330); c.lineTo(x + 190, 330); c.lineTo(x + 176, 350); c.lineTo(x + 10, 350); c.fill(); } c.restore(); c.globalAlpha = 1; }
      // the button: dark, or somebody has pressed it
      c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.fillStyle = wants ? '#ff5b4a' : '#6a3a3c'; if (wants) { c.shadowColor = '#ff5b4a'; c.shadowBlur = 34; } c.beginPath(); c.roundRect(296, 862, 134, 68, 12); c.fill(); c.shadowBlur = 0; c.fillStyle = wants ? '#fff' : 'rgba(255,255,255,0.72)'; c.font = `800 24px ${SANS}`; c.fillText('とまります', 363, 905, 124); c.fillStyle = '#e8e4d8'; c.beginPath(); c.arc(460, 896, 20, 0, 7); c.fill(); c.fillStyle = '#c9c4b4'; c.beginPath(); c.arc(460, 896, 13, 0, 7); c.fill();
      // the straps lean the way everybody leans
      c.strokeStyle = '#a7adae'; c.lineWidth = 9; c.lineCap = 'round'; c.beginPath(); c.moveTo(0, 158); c.lineTo(W, 158); c.stroke(); c.lineWidth = 2;
      [110, 262, 590, 742].forEach((x, i) => { c.save(); c.translate(x, 160); c.rotate(Math.max(-0.4, Math.min(0.4, swing * 1.2)) + (calm ? 0 : Math.sin(real * 0.0034 + i * 1.3) * 0.022 * (0.25 + speed))); c.fillStyle = '#e4dfd0'; c.fillRect(-6, -8, 12, 74); c.strokeStyle = '#f3efe2'; c.lineWidth = 10; c.beginPath(); c.moveTo(0, 66); c.lineTo(-25, 108); c.quadraticCurveTo(0, 116, 25, 108); c.closePath(); c.lineJoin = 'round'; c.stroke(); c.restore(); });
      // where to
      c.fillStyle = '#16181b'; c.beginPath(); c.roundRect(40, 28, 820, 100, 12); c.fill(); const rest = last - legStart < 2100, name = rest ? a.name : b.name, amber = '#ffb84a'; c.textAlign = 'left'; c.fillStyle = amber; c.font = `700 25px ${SANS}`; c.fillText(rest ? 'ここは' : ends(b) ? 'つぎは終点' : 'つぎは', 64, 62); let z = 46; do c.font = `800 ${z}px ${SANS}`; while (c.measureText(name).width > 520 && (z -= 1) > 20); c.fillText(name, 64, 110);
      c.textAlign = 'right'; c.fillStyle = '#8ef0c4'; c.font = `800 44px ${SANS}`; c.fillText(`${fareOf(line, origin.at, rest ? a.at : b.at)}円`, 836, 108); c.font = `700 23px ${SANS}`; c.fillText('運賃', 836, 60); c.textAlign = 'left';
    }
    return out;
  }

  /** The two leaves of a door: `q` 0 open, 1 shut. */
  function doors(c, col, q) {
    if (q <= 0) return; const w = 450 * q; c.save(); c.globalAlpha = 1;
    for (const s of [-1, 1]) { const x = s < 0 ? w - 450 : 900 - w; c.fillStyle = '#e8e8e2'; c.fillRect(x, 0, 450, H); c.fillStyle = col; c.fillRect(x, 700, 450, 120); c.fillStyle = '#26303a'; c.beginPath(); c.roundRect(x + 62, 90, 326, 520, 26); c.fill(); c.fillStyle = '#7f98a2'; c.beginPath(); c.roundRect(x + 76, 104, 298, 492, 18); c.fill(); c.fillStyle = 'rgba(255,255,255,0.24)'; c.beginPath(); c.moveTo(x + 110, 596); c.lineTo(x + 230, 104); c.lineTo(x + 300, 104); c.lineTo(x + 180, 596); c.fill(); c.fillStyle = '#23282c'; c.fillRect(s < 0 ? x + 438 : x, 0, 12, H); c.fillStyle = '#d9b13c'; c.beginPath(); c.roundRect(s < 0 ? x + 402 : x + 34, 330, 14, 300, 7); c.fill(); }
    c.restore();
  }

  globalThis.TEIRYUJO_RIDE = { ride, doors, sightOf };
})();
