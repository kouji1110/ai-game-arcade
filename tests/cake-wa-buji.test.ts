import { describe, expect, it } from 'vitest';
import * as L from '../public/play/cake-wa-buji/logic.js';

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
const careful = { ease: 150, top: 95, look: 330 };
const rough = { ease: 9999, top: 150, look: 150 };

describe('ケーキは無事か', () => {
  it('a careful walker brings every cake home, a rough one none', () => {
    for (const n of L.NIGHTS) {
      const a = L.judge(goHome(n, careful));
      const b = L.judge(goHome(n, rough));
      if (process.env.SHOW) console.log(n.id, a.score, a.lost, '|', b.score);
      expect(a.score, n.id).toBeGreaterThanOrEqual(L.PASS);
      expect(b.score, n.id).toBeLessThan(L.PASS);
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
