/**
 * The land under the window: a strip of LONG metres that joins at its ends, FAR metres deep, worked out from the number.
 * No screen in it. Every light has a place, a kind, a colour, a size and the minutes at which it goes on and off.
 */
(() => {
  'use strict';
  const LONG = 36000, NEAR = 2300, LIVE = 9000, FAR = 42000;
  const TAU = Math.PI * 2;
  const KINDS = ['h', 't', 's', 'b', 'c', 'r'];
  // window, sodium, street LED, shop, green tube, red, squid boat, cold window
  const INKS = ['#ffc873', '#ff9d42', '#e9f0ff', '#fff6dc', '#c9f5d2', '#ff5a48', '#d8fff0', '#cfdcff'];
  const SORTS = ['shima', 'wan', 'heiya', 'yamaai', 'kaikyo'];

  const random = (a) => () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

  /** Soft hills: a sum of waves that all fit into the strip, so its ends meet. */
  function waves(r, sizes) {
    const list = sizes.flatMap(([size, tall]) => Array.from({ length: 4 }, () => {
      const a = r() * Math.PI, k = Math.round((LONG / size) * Math.cos(a));
      return [(k * TAU) / LONG, (Math.sin(a) * TAU) / size, r() * TAU, tall / 2];
    }));
    return (x, d) => { let s = 0; for (const [a, b, c, t] of list) s += t * Math.sin(a * x + b * d + c); return s; };
  }
  const round = (x) => ((x % LONG) + LONG) % LONG;
  const apart = (a, b) => { const d = Math.abs(round(a) - round(b)); return Math.min(d, LONG - d); };

  function make(seed) {
    const r = random(seed * 7919 + 13), range = (a, b) => a + r() * (b - a);
    const sort = SORTS[(seed - 1) % SORTS.length];
    const big = waves(r, [[15000, 1], [6500, 0.5]]), small = waves(r, [[2600, 0.28], [900, 0.12]]);
    const bendA = r() * TAU, bendB = r() * TAU;
    const bend = (x, k = 1) => Math.sin((TAU * 2 * x) / LONG + bendA) * 900 * k + Math.sin((TAU * 5 * x) / LONG + bendB) * 420 * k;

    /** Above zero is land. */
    const height = {
      heiya: (x, d) => 0.5 + 0.35 * big(x, d) + Math.max(0, (d - 11000) / 9000) + 0.1 * small(x, d),
      yamaai: (x, d) => 0.25 + Math.abs(d - 4700 - bend(x)) / 2600 + 0.35 * big(x, d) + 0.35 * small(x, d),
      wan: (x, d) => (d - 4300 - bend(x, 1.5)) / 2200 + 0.45 * big(x, d) + 0.4 * small(x, d),
      kaikyo: (x, d) => Math.abs(d - 5200 - bend(x)) / 1500 - 0.75 + 0.25 * big(x, d) + 0.4 * small(x, d),
      shima: (x, d) => big(x, d) * 1.1 + 0.5 * small(x, d) - 0.12 + Math.max(0, (d - 15000) / 9000),
    }[sort];
    /** Too steep to live on. */
    const steep = sort === 'yamaai' ? 0.95 : sort === 'heiya' ? 1.25 : 1.5;
    const river = (sort === 'heiya' || sort === 'wan') ? { x: r() * LONG, w: range(60, 110), sway: range(300, 800), phase: r() * TAU } : null;
    const riverAt = (d) => river.x + Math.sin(d / 1500 + river.phase) * river.sway + Math.sin(d / 520) * 130;
    const wet = (x, d) => height(x, d) < 0 || Boolean(river && apart(x, riverAt(d)) < river.w);
    const lives = (x, d) => { const h = height(x, d); return h > 0.02 && h < steep && !(river && apart(x, riverAt(d)) < river.w + 25); };

    const X = [], D = [], kind = [], ink = [], size = [], off = [], on = [];
    const put = (x, d, k, c, s, until = 9999, from = 0) => { X.push(round(x)); D.push(d); kind.push(KINDS.indexOf(k)); ink.push(c); size.push(s); off.push(until); on.push(from); return X.length - 1; };

    // ---------- towns: where people live thickly ----------
    const towns = [];
    for (let i = 0, tries = 0; i < 20 && tries < 1500; tries++) {
      const x = r() * LONG, d = i < 10 ? range(3000, 7600) : range(8500, 26000), reach = i < 10 ? range(800, 2100) : range(1400, 3600);
      if (!lives(x, d) || towns.some((t) => apart(t.x, x) < 2000 && Math.abs(t.d - d) < 2300)) continue;
      towns.push({ x, d, reach, turn: range(-0.6, 0.6), full: range(0.55, 1) }); i++;
    }
    const bedtime = () => { const a = r(); return a < 0.07 ? 9999 : a < 0.2 ? 1500 + r() * 160 : 1290 + (r() + r()) * 95; };
    for (const t of towns) {
      const cos = Math.cos(t.turn), sin = Math.sin(t.turn), far = t.d > 8200, step = far ? 120 : 66, m = Math.ceil((t.reach * 2.1) / step);
      const at = (u, v) => [t.x + u * cos - v * sin, t.d + u * sin + v * cos];
      for (let i = -m; i <= m; i++) for (let j = -m; j <= m; j++) {
        const u = i * step, v = j * step * 1.35, q = Math.hypot(u, v) / t.reach, thick = t.full * Math.exp(-(q ** 1.7) * 1.6);
        if (thick < 0.02) continue;
        const main = i === 0 || j === 0 || i % 7 === 0 || j % 6 === 0;
        // the lamps of the larger streets stand in rows: from up here it is they that draw a town
        if (main && !far) for (let n = 0; n < 4; n++) {
          const go = r(), side = n % 2, k = ((n >> 1) + 0.5) / 2;
          if ((side ? !(i === 0 || i % 7 === 0) : !(j === 0 || j % 6 === 0)) || go > thick * 2.2) continue;
          const [x, d] = side ? at(u, v + k * step * 1.35) : at(u + k * step, v);
          if (d > NEAR && lives(x, d)) put(x, d, 's', i === 0 || j === 0 ? 1 : i % 7 === 0 ? 2 : 1, i === 0 || j === 0 ? 1.25 : 0.95);
        }
        const many = far ? 2 : 4;
        for (let n = 0; n < many; n++) {
          if (r() > thick * (main ? 1.25 : 0.85)) continue;
          const luck = r(), pick = r(), wide = r(), late = bedtime();
          // along the edges of the block: that is what draws the streets
          const along = luck * step, [x, d] = n % 2 ? at(u + along, v + (wide - 0.5) * 12) : at(u + (wide - 0.5) * 12, v + along * 1.35);
          if (d < NEAR || d > FAR || !lives(x, d)) continue;
          if (q < 0.42 && pick < 0.3) put(x, d, 't', [3, 0, 1, 4, 3, 7][Math.floor(wide * 6)], luck < 0.12 ? 2 + wide : 1 + wide * 0.5, pick < 0.12 ? 9999 : late + 40);
          else if (pick > 0.86) put(x, d, 's', wide < 0.6 ? 2 : 4, 0.8 + wide * 0.4);
          else put(x, d, 'h', wide < 0.45 ? 0 : wide < 0.6 ? 1 : wide < 0.75 ? 0 : wide < 0.88 ? 7 : 3, 0.55 + wide ** 3 * 1.05, late, wide > 0.55 && late < 1470 ? 1690 + luck * 90 : 0);
        }
      }
      // tall buildings: a red lamp on the roof for whoever flies here
      if (t.full > 0.7 && !far) for (let i = 0; i < 3; i++) { const x = t.x + range(-0.2, 0.2) * t.reach, d = t.d + range(-0.2, 0.2) * t.reach; if (d > NEAR && lives(x, d)) put(x, d, 't', 5, 2.1); }
    }

    // ---------- the roads between them, with a lamp every so often ----------
    const roads = [], near = towns.filter((t) => t.d < 8200).sort((a, b) => a.x - b.x);
    near.forEach((a, i) => {
      const b = near[(i + 1) % near.length], w = b.x - a.x + (i + 1 === near.length ? LONG : 0), long = Math.hypot(w, b.d - a.d), n = Math.ceil(long / 60), s1 = range(-700, 700), s2 = range(-300, 300), way = [];
      for (let k = 0; k <= n; k++) { const f = k / n; way.push([a.x + w * f, a.d + (b.d - a.d) * f + Math.sin(f * Math.PI) * s1 + Math.sin(f * TAU) * s2]); }
      const dry = way.filter(([x, d]) => d > NEAR && !wet(x, d)).length / way.length;
      const bridge = sort === 'kaikyo' || sort === 'shima' || sort === 'heiya';
      if (!bridge && dry < 0.75) return;
      roads.push({ way, long });
      way.forEach(([x, d], k) => { if (d < NEAR || d > LIVE + 2000) return; const over = wet(x, d); if (over ? k % 2 === 0 : k % 3 === 0 || r() < 0.12) put(x, d, 's', over ? 2 : 1, over ? 1.5 : 1.05); });
    });
    /** Trains run on a line of their own through the whole strip. */
    const railBase = near.length ? near[Math.floor(r() * near.length)].d : 5000;
    const rail = (x) => Math.max(NEAR + 300, railBase + bend(x, 0.45) - bend(near[0]?.x ?? 0, 0.45));

    // ---------- the lonely ones, and those on the water ----------
    for (let i = 0; i < 2600; i++) {
      const x = r() * LONG, d = NEAR + (r() ** 1.4) * 26000, late = bedtime(), pick = r(), wide = r();
      if (lives(x, d)) { if (pick < 0.55) put(x, d, 'h', wide < 0.8 ? 0 : 7, 0.8 + wide * 0.6, late); else if (pick < 0.75) put(x, d, 's', wide < 0.4 ? 1 : 2, 0.9 + wide * 0.4); }
      else if (height(x, d) < -0.12 && pick < 0.17) { const squid = wide < 0.35; put(x, d, 'b', squid ? 6 : 3, squid ? 3.4 : 1.4 + wide * 0.6); }
    }
    const lighthouse = [];
    for (let i = 0, t = 0; i < 4 && t < 4000; t++) {
      const x = r() * LONG, d = range(2700, 8000);
      if (height(x, d) > 0.03 && height(x, d) < 0.12 && height(x, d - 160) < -0.02 && lighthouse.every((l) => apart(X[l], x) > 5000)) { lighthouse.push(put(x, d, 'b', 3, 2.6)); i++; }
    }
    // the light that is meant for this seat stands alone on a dark spot
    let torch = -1; const cells = new Map(), cell = (x, d) => Math.floor(round(x) / 130) * 1000 + Math.floor(d / 200);
    for (let i = 0; i < X.length; i++) if (D[i] < 4800) cells.set(cell(X[i], D[i]), (cells.get(cell(X[i], D[i])) ?? 0) + 1);
    for (let t = 0; t < 4000 && torch < 0; t++) {
      const x = (near.length ? [...near].sort((a, b) => b.full * b.reach - a.full * a.reach)[0].x : 0) + 3000 + r() * 1500 + t * 0.6, d = range(3400, 4700);
      if (!lives(x, d)) continue;
      let crowd = 0; for (const a of [-130, 0, 130]) for (const b of [-200, 0, 200]) crowd += cells.get(cell(x + a, d + b)) ?? 0;
      if (crowd <= 2 + t / 300) torch = put(x, d, 'h', 3, 2.4);
    }
    if (torch < 0) torch = put(3900, 3300, 'h', 3, 2.4);
    const first = [...near].sort((a, b) => b.full * b.reach - a.full * a.reach)[0];
    return {
      start: first ? round(first.x - 350) : 0, seed, sort, height, wet, steep, river, riverAt, towns, roads, rail, lighthouse, torch, count: X.length,
      x: Float32Array.from(X), d: Float32Array.from(D), kind: Uint8Array.from(kind), ink: Uint8Array.from(ink), size: Float32Array.from(size), off: Float32Array.from(off), on: Float32Array.from(on),
    };
  }
  window.LAND = { LONG, NEAR, LIVE, FAR, KINDS, INKS, SORTS, make, round, apart, random };
})();
