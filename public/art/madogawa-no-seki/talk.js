/** Who is told of when a light is pressed. The same light keeps its person for as long as the window is open. */
(() => {
  'use strict';
  const hourOf = (m) => (m < 1470 ? 'e' : m < 1700 ? 'n' : 'm');
  const YELLOW = '#ffe27a';

  window.TALK = ({ land, KINDS, seed, minute, isOn, sxOf, SY, inPane, live, wing }) => {
    const { WHO, PAIRS, SEASON, TORCH, FIRST } = window.WHO;
    const jst = new Date(Date.now() + 9 * 3600e3).toISOString().slice(5, 10);
    const today = SEASON.find((s) => s.days.includes(jst))?.who ?? [];
    const hash = (i, k = 0) => { let t = Math.imul((i + 1) * 2654435761 + seed * 97 + k * 7919, 1597334677); t ^= t >>> 15; t = Math.imul(t, 2246822519); return ((t ^ (t >>> 13)) >>> 0) / 4294967296; };
    const person = new Map(), used = new Set(), moving = [];
    let now = { where: FIRST[0], text: FIRST[1] }, at = null, tie = null, hover = null, taps = 0, since = 0, answered = 0, quiet = 0;

    const placeOf = (o) => (typeof o === 'number' ? { x: sxOf(o), y: SY[o] } : moving.find((q) => q.of === o));
    /** Can it be seen now, and pressed? */
    const seen = (i, o = 26) => { const x = sxOf(i), y = SY[i]; return isOn(i) && inPane(x, y, o) && !(wing && x > wing[0] - 26 && y > wing[1] - 60 + (x - wing[0]) * 0.72 - 40); };
    const pick = (list, h) => { const free = list.filter((l) => !used.has(l)), from = free.length ? free : list, l = from[Math.floor(h * from.length)]; used.add(l); return l; };

    function partner(i, how) {
      const x = sxOf(i), y = SY[i], ok = [];
      for (const j of live) {
        const k = KINDS[land.kind[j]]; if (j === i || j === land.torch || person.has(j) || (how === 'sea' ? k !== 'b' : k !== 'h') || !seen(j, 40)) continue;
        const dx = sxOf(j) - x, away = Math.hypot(dx, SY[j] - y);
        if (how === 'near' ? away > 24 && away < 70 : how === 'sea' ? away > 70 : away > 110 && away < 420 && sxOf(j) > 250) ok.push([hash(j, i), j]);
      }
      return ok.length ? ok.reduce((a, b) => (b[0] < a[0] ? b : a))[1] : -1;
    }
    function stay(i) { land.off[i] = Math.max(land.off[i], minute() + 70); }

    function meet(o) {
      if (o === land.torch) return { where: TORCH[0][0], text: TORCH[0][1], torch: true };
      const k = typeof o === 'number' ? KINDS[land.kind[o]] : o.road ? 'c' : 'r', h = typeof o === 'number' ? hash(o) : hash(used.size, 3), hour = hourOf(minute());
      if (k === 'h' && (taps === 2 || h < 0.42)) {
        const free = PAIRS.filter((p) => !used.has(p) && (p[0] === 'a' || p[0] === hour)), from = Math.floor(hash(o, 1) * free.length);
        for (let n = 0; n < free.length; n++) {
          const p = free[(from + n) % free.length], j = partner(o, p[1]); if (j < 0) continue;
          used.add(p); stay(o); stay(j);
          person.set(j, { where: p[4], text: p[5], tie: [o, j] });
          return { where: p[2], text: p[3], tie: [o, j] };
        }
      }
      const fits = (l) => l[0] === k && (l[1] === 'a' || l[1] === hour), special = today.filter((l) => fits(l) && !used.has(l));
      const l = special.length && hash(typeof o === 'number' ? o : 1, 2) < 0.4 ? pick(special, h) : pick(WHO.filter(fits), h);
      return { where: l[2], text: l[3] };
    }

    function open(o, t) {
      if (o === at && now.torch && !answered) { answered = t || 0.001; now = { where: TORCH[1][0], text: TORCH[1][1], torch: true }; person.set(o, now); quiet = 0; return true; }
      taps++; at = o; since = t; quiet = 0;
      if (!person.has(o)) person.set(o, meet(o));
      now = person.get(o); if (now.tie) { tie = { ends: now.tie, t: tie && tie.ends === now.tie ? tie.t : t, both: Boolean(tie && tie.ends === now.tie) }; } else tie = null;
      return true;
    }
    function find(x, y, reach) {
      let best = null, least = reach;
      for (const i of live) { if (!seen(i, 4)) continue; const d = Math.hypot(sxOf(i) - x, SY[i] - y) - land.size[i] * 2 - (i === land.torch ? 14 : 0) - (person.has(i) ? 10 : 0); if (d < least) { least = d; best = i; } }
      for (const q of moving) { const d = Math.hypot(q.x - x, q.y - y); if (d < least) { least = d; best = q.of; } }
      return best;
    }
    const ring = (c, o, t, rad, a = 1) => { const p = placeOf(o); if (!p) return; c.globalAlpha = a; c.strokeStyle = YELLOW; c.lineWidth = 2.6; c.beginPath(); c.arc(p.x, p.y, rad, 0, 7); c.stroke(); c.globalAlpha = 1; };

    return {
      moving,
      press(x, y, reach, t) { const o = find(x, y, reach); return o === null ? false : open(o, t); },
      /** For the keyboard: the other end of a story first, then the next bright one. */
      next(t) { const other = tie?.ends.find((e) => e !== at && person.has(e) && !tie.both && seen(e)); const o = other ?? (at === land.torch && !answered ? at : live.filter((i) => seen(i, 60) && !person.has(i)).sort((a, b) => land.size[b] + hash(b) * 2 - land.size[a] - hash(a) * 2)[0]); return o === undefined ? false : open(o, t); },
      over(x, y) { hover = inPane(x, y) ? find(x, y, 26) : null; },
      hovers: () => hover !== null,
      busy: () => at !== null && Boolean(placeOf(at)) && quiet < 260,
      card: () => ({ where: now.where, text: now.text, again: now.torch && !answered ? 'もう1回押すと、返事をする' : '' }),
      lamp: (t) => { const d = t - answered; return answered > 0 && ((d > 0.1 && d < 0.6) || (d > 1 && d < 1.5)); },
      draw(c, t, puff) {
        quiet++;
        // the torch: slow and hopeful, then beside itself
        const p = placeOf(land.torch), gone = answered ? t - answered : 0, wave = answered && gone > 1.6 ? (t * 5) % 1 < 0.5 : (t % 2.6 < 0.28 || (t % 2.6 > 0.5 && t % 2.6 < 0.78));
        if (p && isOn(land.torch) && inPane(p.x, p.y) && wave) { c.save(); c.globalCompositeOperation = 'lighter'; c.drawImage(puff, p.x - 36, p.y - 36, 72, 72); c.fillStyle = '#fff'; c.fillRect(p.x - 3, p.y - 3, 6, 6); c.restore(); }
        if (tie) {
          const [a, b] = tie.ends.map(placeOf), f = Math.min(1, (t - tie.t) / 0.9), mx = (a.x + b.x) / 2, my = Math.min(a.y, b.y) - Math.hypot(a.x - b.x, a.y - b.y) * 0.28;
          c.save(); c.fillStyle = `rgba(5,8,18,${0.42 * f})`; c.fillRect(0, 0, 900, 900); c.strokeStyle = YELLOW; c.lineCap = 'round'; c.lineWidth = tie.both ? 4 : 3.4; if (!tie.both) c.setLineDash([1, 10]);
          for (const e of tie.ends) { const p = placeOf(e); c.drawImage(puff, p.x - 34, p.y - 34, 68, 68); }
          c.beginPath(); c.moveTo(a.x, a.y); for (let k = 1; k <= 24 * f; k++) { const u = k / 24, v = 1 - u; c.lineTo(v * v * a.x + 2 * v * u * mx + u * u * b.x, v * v * a.y + 2 * v * u * my + u * u * b.y); } c.stroke(); c.restore();
          if (f >= 1) for (const e of tie.ends) if (e !== at) { const w = (t * 0.9) % 1; ring(c, e, t, tie.both ? 13 : 13 + w * 20, tie.both ? 0.6 : 1 - w); if (!tie.both) ring(c, e, t, 13); }
        }
        if (at !== null) ring(c, at, t, 15 + 18 * Math.max(0, 1 - (t - since) * 4));
        else { // nobody has pressed yet: one light asks to be
          const i = live.find((j) => land.kind[j] === 0 && land.size[j] > 1.2 && seen(j, 130) && SY[j] > 520 && sxOf(j) > 330 && sxOf(j) < 560); if (i !== undefined) { const w = (t * 0.7) % 1; ring(c, i, t, 14 + w * 22, 1 - w); ring(c, i, t, 14); }
        }
        if (hover !== null && hover !== at) ring(c, hover, t, 12, 0.6);
      },
    };
  };
})();
