/* 歩きかた集めの壁: 同じ絵が、ますごとにちがう動きで、いっせいに歩く。 */
import { INKS, creature } from './draw.js';
import { COURSES, FPS, RUN, createSim } from './sim.js';
import { WAYS } from './ways.js';

const GAP = 6;
const FONT = "'Hiragino Sans','Noto Sans JP','Yu Gothic UI',sans-serif";
export const metres = (m) => `${m < 0 ? 'うしろへ ' : ''}${Math.abs(m).toFixed(1)}m`;

/** たて長なら 3×5（姿勢ごとに1段）、横長なら 5×3（姿勢ごとに1列）。i 番めのますの場所。 */
export function boxOf(i, w, h, tall) {
  const [cols, rows] = tall ? [3, 5] : [5, 3];
  const [bw, bh] = [(w - GAP * (cols - 1)) / cols, (h - GAP * (rows - 1)) / rows];
  const [col, row] = tall ? [i % 3, Math.floor(i / 3)] : [Math.floor(i / 3), i % 3];
  return { x: col * (bw + GAP), y: row * (bh + GAP), w: bw, h: bh };
}

export function createWall(rig) {
  const here = new Map(); // ますの id → { g, m, sim, cam, at }
  const mid = rig.nodes.reduce((s, p) => [s[0] + p.x * p.m, s[1] + p.m], [0, 0]);
  const off = mid[0] / mid[1] - (rig.box.x0 + rig.box.x1) / 2; // 絵のまん中と、重さのまん中のずれ
  const start = (q) => {
    q.sim = createSim(rig, q.g, COURSES[0]);
    q.cam = q.sim.center() - off;
  };
  /** 止めて見せるときは、歩きはじめて2秒ほどの形。 */
  const pose = (q, frames = 130) => {
    for (let k = 0; k < frames; k++) q.sim.step();
    q.cam = q.sim.center() - off;
  };
  let aimed = '';
  return {
    aim(id) {
      aimed = id;
    },
    put(id, way, now, still = false) {
      const q = { ...way, at: now };
      start(q);
      if (still) pose(q);
      here.set(id, q);
    },
    step() {
      for (const q of here.values()) {
        if (q.sim.frame >= RUN * FPS) start(q);
        q.sim.step();
        q.cam += (q.sim.center() - off - q.cam) * 0.2;
      }
    },
    paint(c, w, h, tall, now, blink = false) {
      WAYS.forEach((way, i) => {
        const b = boxOf(i, w, h, tall);
        const q = here.get(way.id);
        const floor = b.h - Math.max(22, b.h * 0.2);
        // 小さいますでは、名前とぶつからないように、右へ寄せる
        const small = b.h < 116;
        const mid = b.w * (small ? 0.7 : 0.5);
        const room = small ? 0.42 : 0.56;
        c.save();
        c.translate(b.x, b.y);
        c.beginPath();
        c.roundRect(0, 0, b.w, b.h, 14);
        c.clip();
        c.fillStyle = !q ? '#f28d66' : now - q.at < 900 ? '#ffe500' : '#ffc3a8';
        c.fillRect(0, 0, b.w, b.h);
        c.fillStyle = q ? '#e9744c' : '#e27f5b';
        c.fillRect(0, floor, b.w, b.h - floor);
        if (q) {
          const k = Math.min((b.w * room) / Math.max(70, rig.box.x1 - rig.box.x0), (floor * (small ? 0.74 : 0.62)) / Math.max(70, rig.box.y1 - rig.box.y0));
          // 地面の目もり（1m ごと）が流れるので、進んでいることが見える
          c.fillStyle = '#a9452a';
          const span = mid / k;
          for (let m = Math.ceil((q.cam - span) / 100); m * 100 < q.cam + (b.w - mid) / k; m++) c.fillRect(mid + (m * 100 - q.cam) * k - 1.5, floor, 3, 6);
          c.save();
          c.translate(mid, floor);
          c.scale(k, k);
          c.translate(-q.cam, 0);
          creature(c, rig, q.sim, { blink });
          c.restore();
        }
        c.fillStyle = INKS[0];
        c.globalAlpha = q ? 1 : 0.75;
        c.textAlign = 'left';
        c.textBaseline = 'top';
        c.font = `800 13px ${FONT}`;
        c.fillText(way.pose.name, 8, 7);
        c.fillText((small && way.step.short) || way.step.name, 8, 23);
        if (q) {
          c.textAlign = 'right';
          c.textBaseline = 'bottom';
          c.font = `900 14px ${FONT}`;
          c.fillText(`${Math.abs(q.m).toFixed(1)}m`, b.w - 8, b.h - 4);
        }
        if (way.id === aimed) {
          c.beginPath();
          c.roundRect(2, 2, b.w - 4, b.h - 4, 12);
          c.lineWidth = 4;
          c.globalAlpha = 1;
          c.strokeStyle = INKS[0];
          c.stroke();
        }
        c.restore();
      });
    },
  };
}
