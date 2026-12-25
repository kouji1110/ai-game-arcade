/** 「キリのいい日さがし」の、フロントガラスの向こう。季節の道と、看板の柱を描く（看板の字は HTML）。 */
import { STOP, seasonAt } from '../lib/kiriban-meter';

/** 看板の大きさ（m）と、下のふちの高さ、目の高さ。 */
const SIGN = { w: 9, h: 4.2, low: 5, eye: 1.3 };
const FAR = 520;

export interface View {
  w: number;
  h: number;
  /** 地平線の高さ（px）と、止まった看板の 1m が何 px か。 */
  horizon: number;
  scale: number;
}
export function viewOf(w: number, h: number, topBar: number): View {
  const horizon = Math.round(h * (w < 640 ? 0.77 : 0.74));
  const scale = Math.min((w * 0.88) / SIGN.w, (horizon - topBar) / (SIGN.low + SIGN.h - SIGN.eye), 62);
  return { w, h, horizon, scale };
}
/** z m 先の看板: 左上の場所と、幅（px）。 */
export function signBox(v: View, z: number) {
  const s = (v.scale * STOP) / z;
  return { x: v.w / 2 - (SIGN.w / 2) * s, y: v.horizon - (SIGN.low + SIGN.h - SIGN.eye) * s, w: SIGN.w * s };
}

/** いつも同じ並びの、ちいさなばらつき。 */
const vary = (i: number) => {
  const x = (i * 7919 + 13) % 101;
  return x / 100;
};

export function drawRoad(ctx: CanvasRenderingContext2D, v: View, at: number, season: number, signs: readonly number[]) {
  const c = seasonAt(season);
  const { w, h, horizon } = v;
  const f = v.scale * STOP;
  const mid = w / 2;
  const X = (x: number, z: number) => mid + (x * f) / z;
  const Y = (y: number, z: number) => horizon - ((y - SIGN.eye) * f) / z;

  ctx.fillStyle = c.sky;
  ctx.fillRect(0, 0, w, horizon + 2);
  // 遠い山は、走ってもほとんど動かない
  const hills = (color: string, tall: number, step: number, seed: number, slip: number) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(-step, horizon + 2);
    const off = (at * slip) % step;
    const first = Math.floor((at * slip) / step);
    for (let i = -1; i * step < w + 2 * step; i++) {
      const top = horizon - tall * (0.45 + 0.55 * vary(first + i + seed));
      ctx.lineTo(i * step - off + step * 0.5, top);
      ctx.lineTo(i * step - off + step, horizon - tall * 0.3);
    }
    ctx.lineTo(w + step * 2, horizon + 2);
    ctx.fill();
  };
  hills(c.far, Math.min(h * 0.2, 130), Math.max(150, w * 0.22), 3, 0.05);
  hills(c.near, Math.min(h * 0.1, 64), Math.max(90, w * 0.12), 40, 0.12);

  ctx.fillStyle = c.ground;
  ctx.fillRect(0, horizon, w, h - horizon);

  // 道
  const near = Math.max(2.2, (SIGN.eye * f) / (h - horizon) - 0.4);
  const strip = (x0: number, x1: number, z0: number, z1: number, color: string) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(X(x0, z0), Y(0, z0));
    ctx.lineTo(X(x1, z0), Y(0, z0));
    ctx.lineTo(X(x1, z1), Y(0, z1));
    ctx.lineTo(X(x0, z1), Y(0, z1));
    ctx.fill();
  };
  strip(-5.4, 5.4, near, FAR * 4, '#4b4f58');
  strip(-4.75, -4.5, near, FAR, '#f4f4f0');
  strip(4.5, 4.75, near, FAR, '#f4f4f0');
  for (let z = 20 - (at % 20); z < 260; z += 20) if (z + 8 > near) strip(-0.12, 0.12, Math.max(near, z), z + 8, '#f4f4f0');

  // 木は奥から順に
  const every = 14;
  for (let i = Math.floor((at + 300) / every); i * every > at + 1.5; i--) {
    const z = i * every - at;
    for (const side of [-1, 1]) {
      const r = vary(i * 2 + (side + 1) / 2);
      const x = side * (9.5 + r * 7);
      const tall = 4.2 + r * 3;
      const s = f / z;
      const px = X(x, z);
      if (px < -5 * s || px > w + 5 * s) continue;
      const foot = Y(0, z);
      ctx.fillStyle = '#5d4a42';
      ctx.fillRect(px - 0.17 * s, foot - tall * 0.55 * s, 0.34 * s, tall * 0.55 * s);
      const ball = (dx: number, y: number, rad: number, color: string) => {
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(px + dx * s, foot - y * s, rad * s, 0, Math.PI * 2);
        ctx.fill();
      };
      ball(0, tall * 0.68, 1.75, c.tree2);
      ball(-1.1, tall * 0.58, 1.25, c.tree2);
      ball(0.35, tall * 0.76, 1.45, c.tree);
      ball(-0.8, tall * 0.68, 1, c.tree);
    }
  }

  // 看板の門（奥から）
  for (const sign of [...signs].sort((a, b) => b - a)) {
    const z = sign - at;
    if (z < 1.6 || z > FAR) continue;
    const s = f / z;
    ctx.fillStyle = '#8d949c';
    for (const x of [-5.7, 5.4]) ctx.fillRect(X(x, z), Y(SIGN.low + SIGN.h - 0.4, z), 0.32 * s, (SIGN.low + SIGN.h - 0.4) * s);
    ctx.fillRect(X(-5.7, z), Y(SIGN.low + 3.1, z), 11.4 * s, 0.24 * s);
    ctx.fillRect(X(-5.7, z), Y(SIGN.low + 1.1, z), 11.4 * s, 0.24 * s);
  }
}
