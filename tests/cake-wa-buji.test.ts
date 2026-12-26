import { describe, expect, it } from 'vitest';
import * as L from '../public/play/cake-wa-buji/logic.js';
import { moment } from '../public/play/cake-wa-buji/words.js';

type G = any;
type Way = { ease: number; top: number; look: number };
/** Walks home. `ease`: cm/s² by which the wish changes (a careful finger), `look`: how far ahead it sees things. */
export function goHome(night: G, way: Way) {
  const g: G = L.open(night);
  const want = { x: 0, y: 0 };
  const dt = 1 / 60;
  while (!g.over && g.t < 200) {
    let ty = way.top;
    let tx = 0;
    for (const b of g.bands) {
      const gap = b.y - 60 - g.y;
      const light = L.lightOf(b, g.t);
      const reach = gap / Math.max(60, g.vy);
      if (gap > -12 && gap < way.look && (light.red ? light.left > reach : light.left < reach + 0.4)) ty = Math.min(ty, Math.max(0, gap * 0.8));
    }
    // of a few ways to go on, the one that touches nobody for the next two seconds
    const near = [...g.things, ...g.people].filter((o: G) => o.y > g.y - 60 && o.y - g.y < way.look + 80);
    if (near.length) {
      let best = -1e9;
      const cap = ty;
      for (const vy of [cap, cap * 0.45, 0])
        for (let vx = -75; vx <= 75; vx += 25) {
          const m = { x: g.x, y: g.y, vx: g.vx, vy: g.vy, wx: want.x, wy: want.y };
          let s = vy * 0.5 - Math.abs(vx) * 0.12 - Math.abs(m.x + vx) * 0.04;
          for (let t = 0.1; t < 2.1; t += 0.1) {
            const e = Math.hypot(vx - m.wx, vy - m.wy) || 1;
            const q = Math.min(1, (way.ease * 0.1) / e);
            m.wx += (vx - m.wx) * q;
            m.wy += (vy - m.wy) * q;
            m.vx += (m.wx - m.vx) * 0.34;
            m.vy += (m.wy - m.vy) * 0.34;
            m.x += m.vx * 0.1;
            m.y += m.vy * 0.1;
            if (Math.abs(m.x) > 120) s -= 8;
            for (const o of near) {
              const gap = Math.min(Math.hypot(o.x + (o.vx ?? 0) * t - m.x, o.y + (o.vy ?? 0) * t - m.y) - 20, Math.hypot(o.x + (o.vx ?? 0) * t - m.x, o.y + (o.vy ?? 0) * t - m.y - 30) - 17) - o.r;
              if (gap < 12) s -= (12 - gap) * (2.4 - t);
            }
          }
          if (s > best) { best = s; tx = vx; ty = vy; }
        }
    }
    const dx = tx - want.x;
    const dy = ty - want.y;
    const d = Math.hypot(dx, dy);
    const m = way.ease * dt;
    want.x += d > m ? (dx / d) * m : dx;
    want.y += d > m ? (dy / d) * m : dy;
    L.walk(g, want, dt);
  }
  return g;
}
/**
 * Somebody playing for the first time: the finger held far, deciding on what was seen 0.3–0.5 s ago,
 * lifting the finger suddenly now and then, and not seeing one in five of the people and things.
 */
function beginner(night: G, seed: number) {
  const r = L.lottery(seed * 7717 + 5);
  const g: G = L.open(night);
  const dt = 1 / 60;
  const top = 92 + r() * 40;         // how far the finger is held
  const delay = 0.3 + r() * 0.2;
  const blind = new Set([...g.things, ...g.people].filter(() => r() < 0.18));
  const queue: { at: number; x: number; y: number }[] = [];
  let want = { x: 0, y: 0 }, aim = { x: 0, y: 0 };
  let nextDecide = r() * 0.5, brakeAt = 5 + r() * 9, brakeTill = 0;
  while (!g.over && g.t < 200) {
    if (g.t >= nextDecide) {
      nextDecide = g.t + 0.2;
      let ty = top, tx = 0;
      for (const b of g.bands) {
        const gap = b.y - 60 - g.y; const light = L.lightOf(b, g.t); const reach = gap / Math.max(60, g.vy);
        if (gap > -12 && gap < 230 && (light.red ? light.left > reach : light.left < reach)) ty = Math.min(ty, Math.max(0, gap * 1.1));
      }
      let worst = 0;
      for (const o of [...g.things, ...g.people]) {
        if (blind.has(o)) continue;
        const gy = o.y - g.y; if (gy < -10 || gy > 190) continue;
        const t = Math.max(0, (gy - 40) / Math.max(40, g.vy - (o.vy ?? 0)));
        const ox = o.x + (o.vx ?? 0) * Math.min(t, 1);
        const dx = g.x - ox; const room = o.r + 26;
        if (Math.abs(dx) < room) {
          const u = 1 - gy / 220; if (u > worst) { worst = u; let s = Math.sign(dx) || (ox > 0 ? -1 : 1); if (Math.abs(ox + s * room) > 118) s = -s; tx = s * 70; if (gy < 90) ty = Math.min(ty, top * 0.55); }
        }
      }
      if (!worst && Math.abs(g.x) > 40) tx = -Math.sign(g.x) * 30;
      queue.push({ at: g.t + delay, x: tx, y: ty });
    }
    while (queue.length && queue[0].at <= g.t) aim = queue.shift()!;
    if (g.t >= brakeAt) { brakeTill = g.t + 0.3 + r() * 0.4; brakeAt = brakeTill + 7 + r() * 9; }
    if (g.t < brakeTill) want = { x: 0, y: 0 };
    else {
      // a finger slides, it does not jump (except when lifted)
      const dx = aim.x - want.x, dy = aim.y - want.y, d = Math.hypot(dx, dy), m = 330 * dt;
      want = d > m ? { x: want.x + dx / d * m, y: want.y + dy / d * m } : { x: aim.x, y: aim.y };
    }
    L.walk(g, want, dt);
  }
  return g;
}
const careful = { ease: 150, top: 95, look: 330 };
const rough = { ease: 9999, top: 150, look: 150 };

describe('ケーキは無事か', () => {
  it('a careful walker brings every cake home, a rough one none', { timeout: 30_000 }, () => {
    for (const n of L.NIGHTS) {
      const a = L.judge(goHome(n, careful));
      const b = L.judge(goHome(n, rough));
      if (process.env.SHOW) console.log(n.id, a.score, a.lost, '|', b.score);
      expect(a.score, n.id).toBeGreaterThanOrEqual(L.PASS);
      expect(b.score, n.id).toBeLessThan(L.PASS);
    }
  });
  it('a beginner finds each box a little harder than the one before', () => {
    // about 72, 52, 28, 20, 17 of a hundred: harder since 2026-12-26, when what stands in the way began to count
    // (2026-12-24: three testers could not get past the second box, at 0)
    const rate = L.NIGHTS.map((n: G) => {
      let won = 0;
      for (let seed = 1; seed <= 40; seed++) if (L.judge(beginner(n, seed)).score >= L.PASS) won++;
      return won / 40;
    });
    if (process.env.SHOW) console.log('beginner', rate);
    const near = [0.72, 0.52, 0.28, 0.2, 0.17];
    rate.forEach((v: number, i: number) => expect(Math.abs(v - near[i]), `${L.NIGHTS[i].id} ${v}`).toBeLessThanOrEqual(0.11));
    for (let i = 1; i < rate.length; i++) expect(rate[i]).toBeLessThan(rate[i - 1] + 0.05); // the last two are alike
  }, 60_000);
  it('a finger that only stays where it is does not bring a cake home', () => {
    // until 2026-12-26 it did, in all five nights: a tester got 100, 88 and 100 without once going round anything
    for (const n of L.NIGHTS as G[])
      for (const v of [90, 105, 120]) {
        const g: G = L.open(n);
        for (let y = 0; !g.over && g.t < 120; ) L.walk(g, { x: 0, y: (y = Math.min(v, y + 3.3)) }, 1 / 60);
        const score = g.over ? L.judge(g).score : 0;
        if (process.env.SHOW) console.log('hold', n.id, v, score);
        expect(score, `${n.id} ${v}`).toBeLessThan(L.PASS);
      }
  });
  it('a damaged box points to the moment that did the most, on the way', () => {
    for (const n of L.NIGHTS) {
      const g = goHome(n, rough);
      const s = L.worst(g);
      expect(s.y, n.id).toBeGreaterThanOrEqual(0);
      expect(s.y, n.id).toBeLessThanOrEqual(n.len);
      expect(Math.max(...g.spans.map((q: G) => q.harm)), n.id).toBe(s.harm);
      expect(moment(g, L.judge(g).score).text.length, n.id).toBeGreaterThan(0);
    }
  });
  it('nothing in the box moves while the box moves gently, and everything stays inside whatever happens', () => {
    for (const n of L.NIGHTS) {
      const g: G = L.open(n);
      for (let i = 0; i < 60; i++) L.walk(g, { x: 0, y: i }, 1 / 60);
      expect(L.judge(g).score, n.id).toBe(100);
      for (let i = 0; i < 900; i++) L.walk(g, { x: i % 80 < 40 ? 150 : -150, y: i % 50 < 25 ? 150 : 0 }, 1 / 60);
      for (const p of g.parts) for (const v of [p.x, p.y]) expect(Math.abs(v)).toBeLessThanOrEqual(L.HALF + 1);
      expect(L.judge(g).score).toBeLessThan(60);
    }
  });
  it('too slow costs too: the cold pack runs out', () => {
    const g = goHome(L.NIGHTS[3], { ease: 60, top: 40, look: 330 });
    expect(L.judge(g).lost.map((l: G) => l[0])).toContain('warm');
  });
  it('the roads after the fifth can be walked as well', () => {
    let won = 0;
    for (let no = 1; no <= 12; no++) if (L.judge(goHome(L.anyNight(no), careful)).score >= L.PASS) won++;
    if (process.env.SHOW) console.log('any', won);
    expect(won).toBeGreaterThanOrEqual(9);
  }, 30_000); // twelve whole walks: more than five seconds on a busy machine
});

describe('the gentle start shown in the first metre', () => {
  it('moves nothing in any cake, even pressed all at once, and a finger far away does', () => {
    for (const night of L.NIGHTS as G[]) {
      const first = (speed: number) => {
        const g: G = L.open(night);
        while (g.y < 100) L.walk(g, { x: 0, y: speed }, 1 / 60);
        return g.log.length;
      };
      expect(first(0.9 * L.FOOT * L.slips(night.cake)), night.id).toBe(0);
      expect(first(L.TOP), night.id).toBeGreaterThan(0);
    }
  });
});
