/*
 * トップページのいちばん上: いまの時刻の雪の道を、はがきをせおった子が歩いていく。
 * この端末の小屋（らくがきが、歩きだす）に、広場で練習した子がいれば、その子が歩く。
 */
import { creature } from './draw.js';
import { slim } from './nenga-code.js';
import { HERD } from './nenga-herd.js';
import { lightAt, paintRoad, parcel } from './nenga-road.js';
import { createWalker, paceOf } from './nenga-walk.js';
import { buildRig } from './rig.js';
import { FPS, geneLength } from './sim.js';

/** 小屋の子のうち、いちばん新しく、ちゃんと前へ歩く子。 */
export function ownPet(raw) {
  try {
    for (const p of (JSON.parse(raw ?? 'null')?.pets ?? []).toReversed()) {
      const strokes = slim(p.strokes);
      const rig = buildRig(strokes);
      const genes = ['stand:hiroba', 'far+stand:hiroba', 'far:hiroba'].map((k) => p.learned?.[k]?.g).find((g) => Array.isArray(g) && rig && g.length === geneLength(rig));
      if (genes && paceOf(rig, genes) > 15) return { name: String(p.name || '').slice(0, 10), strokes, genes };
    }
  } catch {
    /* 記録がなければ、羊が歩く */
  }
  return null;
}
export function createRoadArt(canvas, { pet = null, day = 0, snow = false, calm = false } = {}) {
  const c = canvas.getContext('2d');
  const who = pet || HERD[day % HERD.length];
  const rig = buildRig(who.strokes);
  const walker = createWalker(rig, who.genes);
  // 昼も夜も、同じ所から始まる。家のならぶ所
  const from = 41200;
  let prints = [];
  let cam = null;
  let late = 0;
  for (let i = 0; i < 90; i++) step();
  function step() {
    walker.step();
    const s = walker.sim;
    s.touching.forEach((on, i) => {
      const x = from + walker.base - s.start + s.x[i];
      if (on && !prints.some((p) => Math.abs(p - x) < 16)) prints.push(x);
    });
    prints = prints.slice(-90);
  }
  /** dt 秒ぶん進めて、1まい描く。t は秒。 */
  return function frame(dt, t) {
    late = Math.min(4 / FPS, late + dt);
    while (!calm && late >= 1 / FPS) {
      step();
      late -= 1 / FPS;
    }
    const r = Math.min(2, devicePixelRatio || 1);
    const [w, h] = [canvas.clientWidth, canvas.clientHeight];
    if (!w || !h) return;
    const [pw, ph] = [Math.round(w * r), Math.round(h * r)];
    if (canvas.width !== pw || canvas.height !== ph) Object.assign(canvas, { width: pw, height: ph });
    const wide = w >= 900;
    const low = h * (wide ? 0.6 : 0.56);
    const scale = Math.min(w / (wide ? 1300 : 640), low / 400);
    const mid = w * (wide ? 0.6 : 0.5);
    const x = from + walker.at;
    cam = cam === null ? x : cam + (x - cam) * (1 - Math.exp(-dt * 5));
    c.setTransform(r, 0, 0, r, 0, 0);
    paintRoad(c, { at: cam, w, h, scale, low, mid, light: lightAt(Date.now()), marks: false, prints, t, flakes: snow && !calm ? Math.min(1, w / 1100 + 0.15) : 0 });
    c.save();
    c.translate(mid, low);
    c.scale(scale, scale);
    c.translate(from + walker.base - walker.sim.start - cam, 0);
    creature(c, rig, walker.sim, { blink: t % 3.7 < 0.13 });
    parcel(c, rig, walker.sim);
    c.restore();
  };
}
